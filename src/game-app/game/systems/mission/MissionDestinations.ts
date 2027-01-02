import { parkingLocalToWorld } from '../../../../domain/placement/parkingLots';
import { getProjectParkingLots } from '../../../../domain/placement/streetFront';
import type { LaneNetwork } from '../../../../domain/road/laneNetwork';
import {
  CHUNK_METERS,
  type MapProject,
  type PlayableWorldBounds,
  projectPlayableBounds,
} from '../../../../domain/schema/mapSchema';
import { type CityMapData, TileType } from '../../../../map/MapData';
import { PED_SPAWN_MAX_DIST, SPAWN_MIN_DIST } from '../../config/npcConfig';
import { MISSION_MARKER_SIZE_METERS } from './MissionMarkerFrame';
import type { MissionDestinationCandidate, MissionWorldPort } from './MissionTypes';

/** 目的地が乗車地点から離れているべき最小距離（1チャンク = 200m） */
export const MISSION_MIN_DISTANCE_METERS = CHUNK_METERS;

/** ADトラックの進行方向チェックポイントの最小距離（m） */
const ADTRUCK_MIN_DIST_METERS = 110;

/** ADトラックの進行方向チェックポイントの最大距離（m） */
const ADTRUCK_MAX_DIST_METERS = 380;

/** プレイ可能境界（セーフエリア）の内側マージン（マーカー＋待機NPCがはみ出さない余白） */
const MISSION_BOUNDARY_MARGIN_METERS = MISSION_MARKER_SIZE_METERS * 0.5 + 3.0;

/**
 * マップのプレイ可能エリア（セーフエリア）境界を取得する。
 * @param port ワールド読み取りポート
 * @returns プレイ可能エリア境界（未定義時は null）
 */
export function resolvePlayableBounds(port: MissionWorldPort): PlayableWorldBounds | null {
  if (port.project) return projectPlayableBounds(port.project);
  return port.map.playableBounds ?? null;
}

/**
 * 指定座標がプレイ可能エリア（セーフエリア）内に収まっているか判定する。
 * @param x ワールドX座標
 * @param y ワールドY座標
 * @param bounds プレイ可能エリア境界
 * @param margin 境界から内側への余白（m）
 * @returns セーフエリア内なら true
 */
export function isInsidePlayableArea(x: number, y: number, bounds: PlayableWorldBounds | null, margin = 0): boolean {
  if (!bounds) return true;
  // NaN との比較は常に false、±Infinity は有限の境界を必ず越えるため、非有限座標は外側と判定される
  return (
    x >= bounds.minX + margin && x <= bounds.maxX - margin && y >= bounds.minY + margin && y <= bounds.maxY - margin
  );
}

/**
 * 目的地を置いてよい範囲（プレイ可能エリアと、その内側の余白）を返す。
 * @param port ワールド読み取りポート
 * @returns 境界と余白（m）。境界の無いマップでは余白 0
 */
export function resolveMissionArea(port: MissionWorldPort): { bounds: PlayableWorldBounds | null; margin: number } {
  const bounds = resolvePlayableBounds(port);
  return { bounds, margin: bounds?.hasBorder ? MISSION_BOUNDARY_MARGIN_METERS : 0 };
}

/**
 * 0 以上 n 未満の整数を stride 間隔で列挙する。
 * 回数を先に確定させるため、stride が 1 未満でも n 回以内で必ず終わる。
 * @param n 列挙する範囲の上限（含まない）
 * @param stride 間隔
 * @returns 列挙した整数
 */
function stridedIndices(n: number, stride: number): number[] {
  const count = Math.min(n, Math.ceil(n / stride));
  const out: number[] = [];
  for (let k = 0; k < count; k++) out.push(k * stride);
  return out;
}

/**
 * タイル候補を走査する間引き間隔（マップの長辺を約 40 分割）を返す。
 * @param map マップデータ
 * @returns 間引き間隔（1 以上）
 */
function tileSampleStride(map: CityMapData): number {
  return Math.max(1, Math.floor(Math.max(map.width, map.height) / 40));
}

/**
 * パーキングの駐車枠から目的地候補を追加する。
 * @param project v3 マッププロジェクト
 * @param out 追加先候補配列
 */
function appendParkingCandidates(project: MapProject | null, out: MissionDestinationCandidate[]): void {
  if (!project) return;
  for (const lot of getProjectParkingLots(project)) {
    const centerX = lot.x + lot.w / 2;
    const centerY = lot.y + lot.d / 2;
    for (const stall of lot.stalls) {
      const [wx, wy] = parkingLocalToWorld(centerX, centerY, lot.facingRad, stall.localX, stall.localY);
      out.push({ x: wx, y: wy, yaw: lot.facingRad, kind: 'parking' });
    }
  }
}

/**
 * 車線ネットワークから道路の目的地候補を追加する。
 * @param laneNetwork 車線ネットワーク
 * @param out 追加先候補配列
 */
function appendLaneCandidates(laneNetwork: LaneNetwork | null, out: MissionDestinationCandidate[]): void {
  if (!laneNetwork) return;
  for (const lane of laneNetwork.paths.values()) {
    if (lane.kind !== 'lane' || lane.points.length < 2) continue;
    appendSampledLanePoints(lane, out);
  }
}

/**
 * タイルマップの道路・歩道から目的地候補を追加する。
 * @param map マップデータ
 * @param out 追加先候補配列
 */
function appendTileCandidates(map: CityMapData, out: MissionDestinationCandidate[]): void {
  const ts = map.tileSize;
  const stride = tileSampleStride(map);
  const columns = stridedIndices(map.width, stride);
  for (const ty of stridedIndices(map.height, stride)) {
    for (const tx of columns) {
      const tile = map.tiles[ty * map.width + tx];
      if (tile !== TileType.ROAD && tile !== TileType.SIDEWALK) continue;
      out.push({
        x: (tx + 0.5) * ts,
        y: (ty + 0.5) * ts,
        yaw: 0,
        kind: tile === TileType.ROAD ? 'road' : 'sidewalk',
      });
    }
  }
}

/**
 * パーキング・道路・歩道から目的地候補を収集する。
 * @param port ワールド読み取りポート
 * @returns 候補リスト
 */
function collectDestinationCandidates(port: MissionWorldPort): MissionDestinationCandidate[] {
  const out: MissionDestinationCandidate[] = [];
  appendParkingCandidates(port.project, out);
  appendLaneCandidates(port.laneNetwork, out);
  appendTileCandidates(port.map, out);
  return out;
}

/**
 * 乗車地点から1チャンク以上離れた、セーフエリア内のランダムなパーキング・道路・歩道の目的地を選定する。
 * @param port ワールド読み取りポート
 * @param startX 乗車地点X座標
 * @param startY 乗車地点Y座標
 * @param minDistanceMeters 最小距離（既定: 1チャンク = 200m）
 * @returns 選定された目的地候補（見つからなければ null）
 */
export function pickMissionDestination(
  port: MissionWorldPort,
  startX: number,
  startY: number,
  minDistanceMeters = MISSION_MIN_DISTANCE_METERS,
): MissionDestinationCandidate | null {
  const candidates = collectDestinationCandidates(port);
  const { bounds, margin } = resolveMissionArea(port);
  const minDistSq = minDistanceMeters * minDistanceMeters;
  const farCandidates: MissionDestinationCandidate[] = [];
  for (const c of candidates) {
    if (!isInsidePlayableArea(c.x, c.y, bounds, margin)) continue;
    const dx = c.x - startX;
    const dy = c.y - startY;
    if (dx * dx + dy * dy >= minDistSq && !port.isPointBlocked(c.x, c.y, 1.5)) {
      farCandidates.push(c);
    }
  }

  if (farCandidates.length === 0) return null;
  const idx = Math.floor(port.random.next() * farCandidates.length);
  return farCandidates[Math.min(farCandidates.length - 1, idx)];
}

/**
 * タクシーの乗車地点を、通常の歩行者のスポーンと同じ規則で選ぶ（game_rules_and_master_data §4.5）。
 * タクシーから SPAWN_MIN_DIST〜PED_SPAWN_MAX_DIST の道路上の地点で、ふさがっておらずセーフエリア内のもの。
 * 全プレイヤーの視界外の候補があればそこから、無ければ視界内も含めて選ぶ。
 * @param port ワールド読み取りポート
 * @param x タクシーのX座標
 * @param y タクシーのY座標
 * @returns 乗車地点（候補が無ければ null）
 */
export function pickTaxiPickupPoint(port: MissionWorldPort, x: number, y: number): MissionDestinationCandidate | null {
  const { bounds, margin } = resolveMissionArea(port);
  const inBand: MissionDestinationCandidate[] = [];
  for (const c of collectDestinationCandidates(port)) {
    if (c.kind !== 'road' || !isInsidePlayableArea(c.x, c.y, bounds, margin)) continue;
    const d = Math.hypot(c.x - x, c.y - y);
    if (d >= SPAWN_MIN_DIST && d <= PED_SPAWN_MAX_DIST && !port.isPointBlocked(c.x, c.y, 1.5)) inBand.push(c);
  }
  const hidden = inBand.filter((c) => port.isOutsideAllPlayersVisibility?.(c.x, c.y) ?? false);
  const pool = hidden.length > 0 ? hidden : inBand;
  if (pool.length === 0) return null;
  return pool[Math.min(pool.length - 1, Math.floor(port.random.next() * pool.length))];
}

/**
 * 車線の終点からエリア内の別の道路（Uターン以外）へ接続があるかを判定する。
 * エリア外へ出る道路や行き止まりを除外するために使用する。
 * @param lane 判定対象レーン
 * @param lane.fromNodeId 始点ノードID
 * @param lane.toNodeId 終点ノードID
 * @param laneNetwork 車線ネットワーク
 * @param bounds セーフエリア境界
 * @param margin 内側マージン（m）
 * @returns 先にエリア内の他の道が繋がっていれば true
 */
function hasConnectedInAreaNextLane(
  lane: { fromNodeId: string | null; toNodeId: string | null },
  laneNetwork: LaneNetwork,
  bounds: PlayableWorldBounds | null,
  margin: number,
): boolean {
  if (!lane.toNodeId) return false;
  const toNode = laneNetwork.nodes.get(lane.toNodeId);
  if (!toNode || !isInsidePlayableArea(toNode.x, toNode.y, bounds, margin)) return false;

  for (const next of laneNetwork.paths.values()) {
    if (next.kind !== 'lane' || next.fromNodeId !== lane.toNodeId) continue;
    if (next.toNodeId === lane.fromNodeId || !next.toNodeId) continue;
    const nextEnd = laneNetwork.nodes.get(next.toNodeId);
    if (nextEnd && isInsidePlayableArea(nextEnd.x, nextEnd.y, bounds, margin)) {
      return true;
    }
  }
  return false;
}

/**
 * タイルマップ上で対象道路タイルの隣接4方向のうち、セーフエリア内の道路が2つ以上あるか判定する。
 * @param map マップデータ
 * @param tx タイルX
 * @param ty タイルY
 * @param bounds セーフエリア境界
 * @param margin 内側マージン（m）
 * @returns 行き止まりでなくエリア内に接続していれば true
 */
function hasConnectedInAreaRoadTile(
  map: CityMapData,
  tx: number,
  ty: number,
  bounds: PlayableWorldBounds | null,
  margin: number,
): boolean {
  const ts = map.tileSize;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const;
  let connected = 0;
  for (const [dx, dy] of dirs) {
    const nx = tx + dx;
    const ny = ty + dy;
    if (nx < 0 || ny < 0 || nx >= map.width || ny >= map.height) continue;
    if (map.tiles[ny * map.width + nx] !== TileType.ROAD) continue;
    if (isInsidePlayableArea((nx + 0.5) * ts, (ny + 0.5) * ts, bounds, margin)) {
      connected++;
    }
  }
  return connected >= 2;
}

/**
 * 1本の接続済みレーン上のサンプル点をADトラック候補として追加する。
 * @param lane 対象レーン
 * @param lane.points レーン座標列
 * @param out 追加先候補リスト
 */
function appendSampledLanePoints(
  lane: { points: ReadonlyArray<[number, number]> },
  out: MissionDestinationCandidate[],
): void {
  const pts = lane.points;
  const step = Math.max(1, Math.floor(pts.length / 4));
  for (const i of stridedIndices(pts.length, step)) {
    const [px, py] = pts[i];
    const [nx, ny] = pts[Math.min(pts.length - 1, i + 1)];
    const [bx, by] = pts[Math.max(0, i - 1)];
    out.push({ x: px, y: py, yaw: Math.atan2(ny - by, nx - bx), kind: 'road' });
  }
}

/**
 * タイルマップから接続済み道路タイルをADトラック候補として収集する。
 * @param map マップデータ
 * @param bounds セーフエリア境界
 * @param margin 内側マージン（m）
 * @returns 道路上の候補リスト
 */
function collectConnectedTileRoadCandidates(
  map: CityMapData,
  bounds: PlayableWorldBounds | null,
  margin: number,
): MissionDestinationCandidate[] {
  const out: MissionDestinationCandidate[] = [];
  const ts = map.tileSize;
  const stride = tileSampleStride(map);
  const columns = stridedIndices(map.width, stride);
  for (const ty of stridedIndices(map.height, stride)) {
    for (const tx of columns) {
      if (map.tiles[ty * map.width + tx] !== TileType.ROAD) continue;
      if (!hasConnectedInAreaRoadTile(map, tx, ty, bounds, margin)) continue;
      out.push({ x: (tx + 0.5) * ts, y: (ty + 0.5) * ts, yaw: 0, kind: 'road' });
    }
  }
  return out;
}

/**
 * ADトラック用の接続済み道路候補一覧を収集する（行き止まり・エリア外への道路を除外）。
 * @param port ワールド読み取りポート
 * @returns 道路上の候補リスト
 */
function collectForwardRoadCandidates(port: MissionWorldPort): MissionDestinationCandidate[] {
  const { bounds, margin } = resolveMissionArea(port);
  if (!port.laneNetwork) {
    return collectConnectedTileRoadCandidates(port.map, bounds, margin);
  }
  const roadCandidates: MissionDestinationCandidate[] = [];
  for (const lane of port.laneNetwork.paths.values()) {
    if (lane.kind !== 'lane' || lane.points.length < 2) continue;
    if (!hasConnectedInAreaNextLane(lane, port.laneNetwork, bounds, margin)) continue;
    appendSampledLanePoints(lane, roadCandidates);
  }
  return roadCandidates;
}

/**
 * 指定された道路候補群を進行方向優先候補とフォールバック候補に振り分ける。
 * @param port ワールド読み取りポート
 * @param roadCandidates 道路候補リスト
 * @param startX 現在X座標
 * @param startY 現在Y座標
 * @param headingRad 進行方向角（rad）
 * @returns 前方候補とフォールバック候補
 */
function partitionForwardRoadCandidates(
  port: MissionWorldPort,
  roadCandidates: MissionDestinationCandidate[],
  startX: number,
  startY: number,
  headingRad: number,
): { forward: MissionDestinationCandidate[]; fallback: MissionDestinationCandidate[] } {
  const { bounds, margin } = resolveMissionArea(port);
  const dirX = Math.cos(headingRad);
  const dirY = Math.sin(headingRad);
  const forward: MissionDestinationCandidate[] = [];
  const fallback: MissionDestinationCandidate[] = [];

  for (const c of roadCandidates) {
    if (!isInsidePlayableArea(c.x, c.y, bounds, margin) || port.isPointBlocked(c.x, c.y, 1.5)) continue;
    const dx = c.x - startX;
    const dy = c.y - startY;
    const dist = Math.hypot(dx, dy);
    if (dist < 40) continue;
    fallback.push(c);
    const dot = (dx * dirX + dy * dirY) / dist;
    if (dot >= 0.35 && dist >= ADTRUCK_MIN_DIST_METERS && dist <= ADTRUCK_MAX_DIST_METERS) {
      forward.push(c);
    }
  }
  return { forward, fallback };
}

/**
 * ADトラック用：進行方向の道路の上から次の目的地を選定する。
 * 前方候補が無い場合はセーフエリア内の道路候補へフォールバックする。
 * @param port ワールド読み取りポート
 * @param startX 現在X座標
 * @param startY 現在Y座標
 * @param headingRad 進行方向角（rad）
 * @returns 選定された道路上の目的地候補
 */
export function pickForwardRoadDestination(
  port: MissionWorldPort,
  startX: number,
  startY: number,
  headingRad: number,
): MissionDestinationCandidate | null {
  const roadCandidates = collectForwardRoadCandidates(port);
  const { forward, fallback } = partitionForwardRoadCandidates(port, roadCandidates, startX, startY, headingRad);
  const pool = forward.length > 0 ? forward : fallback;
  if (pool.length === 0) return null;
  const idx = Math.floor(port.random.next() * pool.length);
  return pool[Math.min(pool.length - 1, idx)];
}

/**
 * マーカー脇または車両脇のNPC配置座標を算出する（セーフエリア内を保証）。
 * @param port ワールド読み取りポート
 * @param centerX 中心X座標
 * @param centerY 中心Y座標
 * @param yawRad 基準向き（rad）
 * @param offset 中心からのオフセット距離（m）
 * @returns 配置座標
 */
export function resolveSafeSidePosition(
  port: MissionWorldPort,
  centerX: number,
  centerY: number,
  yawRad: number,
  offset: number,
): { x: number; y: number } {
  const bounds = resolvePlayableBounds(port);
  const npcMargin = bounds?.hasBorder ? 1.5 : 0;
  const angles = [yawRad + Math.PI / 2, yawRad - Math.PI / 2, yawRad, yawRad + Math.PI];
  for (const a of angles) {
    const nx = centerX + Math.cos(a) * offset;
    const ny = centerY + Math.sin(a) * offset;
    if (isInsidePlayableArea(nx, ny, bounds, npcMargin) && !port.isPointBlocked(nx, ny, 0.5)) {
      return { x: nx, y: ny };
    }
  }
  return { x: centerX, y: centerY };
}
