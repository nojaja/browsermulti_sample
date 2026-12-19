import { parkingLocalToWorld } from '../../../domain/placement/parkingLots';
import { getProjectParkingLots } from '../../../domain/placement/streetFront';
import type { LaneNetwork } from '../../../domain/road/laneNetwork';
import {
  CHUNK_METERS,
  type MapProject,
  type PlayableWorldBounds,
  projectPlayableBounds,
} from '../../../domain/schema/mapSchema';
import { type CityMapData, TileType } from '../../../map/MapData';
import { NpcPedestrianActor } from '../CharacterActor';
import { VEHICLES, type VehicleCategory } from '../constants';
import type { GameRandom } from '../GameRandom';
import type { VehicleActor } from '../VehicleActor';
import type { HudNoticeEvent, NpcPedestrian, PlayerEntity, ScorePopupEvent } from '../WorldTypes';

/** 目的地マーカーの正方形サイズ（一辺メートル） */
export const MISSION_MARKER_SIZE_METERS = 7.0;

/** 通常車両の目的地到達とみなす判定半径（m） */
export const MISSION_ARRIVAL_RADIUS_METERS = 5.5;

/** タクシーの目的地停車判定半径（m） */
export const TAXI_ARRIVAL_RADIUS_METERS = 6.5;

/** ADトラックの通過判定半径（m） */
export const ADTRUCK_PASS_RADIUS_METERS = 7.5;

/** タクシー・停車とみなす速度上限（m/s） */
export const TAXI_STOP_SPEED_MPS = 1.2;

/** 目的地が乗車地点から離れているべき最小距離（1チャンク = 200m） */
export const MISSION_MIN_DISTANCE_METERS = CHUNK_METERS;

/** ADトラックの進行方向チェックポイントの最小距離（m） */
const ADTRUCK_MIN_DIST_METERS = 110;

/** ADトラックの進行方向チェックポイントの最大距離（m） */
const ADTRUCK_MAX_DIST_METERS = 380;

/** プレイ可能境界（セーフエリア）の内側マージン（マーカー＋待機NPCがはみ出さない余白） */
const MISSION_BOUNDARY_MARGIN_METERS = MISSION_MARKER_SIZE_METERS * 0.5 + 3.0;

/** NPCが車両へ乗り込む/降りる際の歩行速度（m/s） */
const MISSION_NPC_WALK_SPEED = 4.2;

/** NPCが車両へ到着したとみなす距離（m） */
const MISSION_NPC_BOARD_DISTANCE = 1.8;

/** NPC乗り込み/乗客迎車の安全タイムアウト（秒） */
const MISSION_NPC_BOARD_TIMEOUT_SEC = 4.5;

/** タクシー乗客の降車完了所要時間（秒） */
const TAXI_ALIGHT_DURATION_SEC = 1.2;

/** タクシー降車完了後、同じ場所で次の乗客がスポーンするまでの待機時間（秒） */
const TAXI_NEXT_PASSENGER_COOLDOWN_SEC = 3.0;

/** ミッション対象外とする車両カテゴリ（列車・緊急車両・軍用・戦闘車両） */
const EXCLUDED_MISSION_VEHICLE_CATEGORIES: ReadonlySet<VehicleCategory> = new Set<VehicleCategory>([
  'train',
  'police',
  'swat',
  'agent_car',
  'apc',
  'tank',
  'firetruck',
  'ambulance',
]);

/** 車種カテゴリ別の報酬倍率 */
const VEHICLE_CATEGORY_REWARD_MULTIPLIER: Partial<Record<VehicleCategory, number>> = {
  sports: 1.5,
  ae86: 1.35,
  taxi: 1.3,
  bus: 1.35,
  truck: 1.25,
  adtruck: 1.0,
  postvan: 1.15,
  sedan: 1.1,
  compact: 1.0,
  kei_truck: 1.0,
};

/** ミッション種別 */
export type VehicleMissionMode = 'delivery' | 'taxi' | 'adtruck';

/** 目的地種別 */
export type MissionDestinationKind = 'parking' | 'road' | 'sidewalk';

/** ミッション状態フェーズ */
export type VehicleMissionPhase = 'driving' | 'boarding' | 'idle_taxi' | 'waiting_passenger' | 'alighting';

/** ミッション目的地候補 */
export interface MissionDestinationCandidate {
  x: number;
  y: number;
  yaw: number;
  kind: MissionDestinationKind;
}

/** 車両ごとのアクティブな車両ミッション状態 */
export interface VehicleMissionState {
  id: string;
  mode: VehicleMissionMode;
  vehicleId: string;
  vehicleCategory: VehicleCategory;
  /** 現在乗車しているプレイヤーID（未乗車時は null） */
  activePlayerId: string | null;
  /** 報酬受取対象のプレイヤーID（通常車両降車後やタクシー降車中などに使用） */
  rewardPlayerId: string | null;
  /** 後方互換: 表示オーナーID */
  ownerId: string;
  startX: number;
  startY: number;
  destX: number;
  destY: number;
  destZ: number;
  destYaw: number;
  destKind: MissionDestinationKind;
  distanceMeters: number;
  /** 待機NPC / 乗り込み中NPC / 降車中NPC のID */
  npcId: string | null;
  phase: VehicleMissionPhase;
  phaseElapsedSec: number;
  /** 報酬計算時に固定する車両耐久度比（0〜1） */
  lockedHpRatio: number | null;
  /** 目的地が有効でマーカー・矢印を表示すべきか */
  hasDestination: boolean;
  /** 降車時に避けるべきプレイヤー座標 */
  avoidPlayerX: number | null;
  avoidPlayerY: number | null;
  /** ADトラック通過回数 */
  checkpointsCleared: number;
  /** タクシー次乗客待ちクールダウン（秒） */
  passengerCooldownSec?: number;
}

/** VFX/HUD連携用ミッションイベント */
export interface VehicleMissionEvent {
  ownerId: string;
  vehicleId: string;
  missionId: string;
  type: 'started' | 'completed' | 'failed' | 'cancelled';
  x: number;
  y: number;
  z: number;
  yaw: number;
  reward?: number;
}

/** 報酬計算入力 */
export interface MissionRewardInput {
  category: VehicleCategory;
  vehicleHpRatio: number;
  distanceMeters: number;
}

/** 目的地探索・NPC運転化に必要なワールドポート */
export interface MissionWorldPort {
  readonly map: CityMapData;
  readonly project: MapProject | null;
  readonly laneNetwork: LaneNetwork | null;
  readonly random: GameRandom;
  readonly players: Map<string, PlayerEntity>;
  readonly vehicles: Map<string, VehicleActor>;
  readonly pedestrians: NpcPedestrian[];
  readonly recentScorePopups: ScorePopupEvent[];
  readonly recentHudNotices: HudNoticeEvent[];
  getGroundElevationAt(x: number, y: number, refZ?: number): number;
  isPointBlocked(x: number, y: number, radius: number, refZ?: number): boolean;
  addActionPoints(playerId: string, points: number): void;
  nextEntityId(prefix: string): string;
  /** NPCが乗り込んだ車両を通常のNPC乗車車両として登録する */
  assignNpcDriver(vehicle: VehicleActor, npcId: string): void;
}

/**
 * 車両カテゴリに対応するミッションモードを返す。
 * @param category 車両カテゴリ
 * @returns ミッションモード（対象外車両は null）
 */
export function resolveMissionModeForVehicle(category: VehicleCategory): VehicleMissionMode | null {
  if (!isVehicleEligibleForMission(category)) return null;
  if (category === 'taxi') return 'taxi';
  if (category === 'adtruck') return 'adtruck';
  return 'delivery';
}

/**
 * 指定の車両カテゴリが車両ミッション対象かどうかを返す。
 * 列車・緊急車両・軍用/武装車両などの一部車両はミッション発生対象外とする。
 * @param category 車両カテゴリ
 * @returns ミッション対象なら true
 */
export function isVehicleEligibleForMission(category: VehicleCategory): boolean {
  if (EXCLUDED_MISSION_VEHICLE_CATEGORIES.has(category)) return false;
  const spec = VEHICLES[category];
  if (!spec) return false;
  if (spec.isLawEnforcement) return false;
  return spec.specialAction !== 'rail' && spec.specialAction !== 'cannon' && spec.specialAction !== 'turret';
}

/**
 * 車両の種類・耐久度・乗車時点から目的地までの距離からミッション報酬を計算する。
 * @param input 報酬計算入力
 * @returns 10ドル単位に丸めた報酬金額
 */
export function computeVehicleMissionReward(input: MissionRewardInput): number {
  const dist = Math.max(0, Number.isFinite(input.distanceMeters) ? input.distanceMeters : 0);
  const hpRatio = Math.max(0, Math.min(1, Number.isFinite(input.vehicleHpRatio) ? input.vehicleHpRatio : 0));
  const spec = VEHICLES[input.category];
  const categoryMul = VEHICLE_CATEGORY_REWARD_MULTIPLIER[input.category] ?? (spec?.maxSpeed >= 40 ? 1.35 : 1.0);
  const distanceBase = Math.max(250, dist * 2.5);
  const baseBonus = spec ? Math.round(spec.maxHp * 0.6) : 150;
  const durabilityMul = 0.25 + 0.75 * hpRatio;
  const raw = (distanceBase + baseBonus) * categoryMul * durabilityMul;
  return Math.max(100, Math.round(raw / 10) * 10);
}

/**
 * マップのプレイ可能エリア（セーフエリア）境界を取得する。
 * @param port ワールド読み取りポート
 * @returns プレイ可能エリア境界（未定義時は null）
 */
function resolvePlayableBounds(port: MissionWorldPort): PlayableWorldBounds | null {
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
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  return (
    x >= bounds.minX + margin && x <= bounds.maxX - margin && y >= bounds.minY + margin && y <= bounds.maxY - margin
  );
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
    const pts = lane.points;
    const step = Math.max(1, Math.floor(pts.length / 4));
    for (let i = 0; i < pts.length; i += step) {
      const [px, py] = pts[i];
      const [nx, ny] = pts[Math.min(pts.length - 1, i + 1)];
      const [bx, by] = pts[Math.max(0, i - 1)];
      out.push({ x: px, y: py, yaw: Math.atan2(ny - by, nx - bx), kind: 'road' });
    }
  }
}

/**
 * タイルマップの道路・歩道から目的地候補を追加する。
 * @param map マップデータ
 * @param out 追加先候補配列
 */
function appendTileCandidates(map: CityMapData, out: MissionDestinationCandidate[]): void {
  const ts = map.tileSize;
  const stride = Math.max(1, Math.floor(Math.max(map.width, map.height) / 40));
  for (let ty = 0; ty < map.height; ty += stride) {
    for (let tx = 0; tx < map.width; tx += stride) {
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
  if (candidates.length === 0) return null;

  const bounds = resolvePlayableBounds(port);
  const margin = bounds?.hasBorder ? MISSION_BOUNDARY_MARGIN_METERS : 0;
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
  for (let i = 0; i < pts.length; i += step) {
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
  const stride = Math.max(1, Math.floor(Math.max(map.width, map.height) / 40));
  for (let ty = 0; ty < map.height; ty += stride) {
    for (let tx = 0; tx < map.width; tx += stride) {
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
  const bounds = resolvePlayableBounds(port);
  const margin = bounds?.hasBorder ? MISSION_BOUNDARY_MARGIN_METERS : 0;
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
  const bounds = resolvePlayableBounds(port);
  const margin = bounds?.hasBorder ? MISSION_BOUNDARY_MARGIN_METERS : 0;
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
  if (roadCandidates.length === 0) return null;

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
function resolveSafeSidePosition(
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

/**
 * NPCが発進する際、降車したプレイヤーが車両正面にいる場合に踏まない向きへ角度を補正する。
 * @param vehicle 対象車両
 * @param avoidX 避ける対象プレイヤーX座標
 * @param avoidY 避ける対象プレイヤーY座標
 */
function orientAwayFromPlayer(vehicle: VehicleActor, avoidX: number | null, avoidY: number | null): void {
  if (avoidX === null || avoidY === null) return;
  const dx = avoidX - vehicle.x;
  const dy = avoidY - vehicle.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.01 || dist > 8.0) return;
  const toPlayerAngle = Math.atan2(dy, dx);
  const diff = Math.atan2(Math.sin(toPlayerAngle - vehicle.angle), Math.cos(toPlayerAngle - vehicle.angle));
  // プレイヤーが前方±65度以内にいるなら横〜反対方向へ逃がす
  if (Math.abs(diff) < (65 * Math.PI) / 180) {
    const turnSign = diff >= 0 ? -1 : 1;
    vehicle.angle = toPlayerAngle + turnSign * (Math.PI * 0.65);
  }
}

/**
 * 車両ごとの乗車ミッションを管理するシステム。
 * - 通常車両（delivery）: 初回乗車で目的地確定・以降は乗り降りしても固定。降車後に脇のNPCが乗り込み、以降はプレイヤーを踏まない通常のNPC乗車車両になる。
 * - タクシー（taxi）: 乗車時は目的地なし。停車すると乗客NPCが後部座席に乗り込み目的地が表示される。目的地にはNPCはおらず、停車すると降車完了で報酬付与。
 * - ADトラック（adtruck）: 進行方向の道路上に目的地が設定され、通過すると報酬付与＋次の進行方向目的地を連続生成。
 */
export class VehicleMissionSystem {
  /** vehicleId -> ミッション状態 */
  readonly activeMissions = new Map<string, VehicleMissionState>();
  readonly recentEvents: VehicleMissionEvent[] = [];
  /** タクシーで一度降車したNPC ID（再度乗車させない） */
  readonly alightedTaxiNpcIds = new Set<string>();

  /**
   * @param port ワールド状態アクセスポート
   */
  constructor(private readonly port: MissionWorldPort) {}

  /**
   * ティック冒頭で前フレームのミッションイベントをクリアする。
   */
  clearTickEvents(): void {
    this.recentEvents.length = 0;
  }

  /**
   * 指定プレイヤーが現在乗車中で表示すべき目的地ミッションを取得する。
   * 目的地未確定（タクシーの乗客待ち等）は null を返す。
   * @param playerId プレイヤーID
   * @returns 表示対象のミッション（無ければ null）
   */
  getMission(playerId: string): VehicleMissionState | null {
    const player = this.port.players.get(playerId);
    if (!player?.vehicleId) return null;
    const mission = this.activeMissions.get(player.vehicleId);
    if (!mission?.hasDestination) return null;
    return mission;
  }

  /**
   * 指定車両に紐づくミッション状態を取得する（テスト・管理用）。
   * @param vehicleId 車両ID
   * @returns 車両ミッション（無ければ null）
   */
  getMissionByVehicle(vehicleId: string): VehicleMissionState | null {
    return this.activeMissions.get(vehicleId) ?? null;
  }

  /**
   * Bot AI 向けに指定車両のミッション要約を返す。
   * @param vehicleId 車両ID
   * @returns ミッション要約（無ければ null）
   */
  getMissionSummaryForVehicle(vehicleId: string): {
    mode: VehicleMissionMode;
    phase: VehicleMissionPhase;
    hasDestination: boolean;
    destX: number;
    destY: number;
  } | null {
    const m = this.activeMissions.get(vehicleId);
    if (!m) return null;
    return {
      mode: m.mode,
      phase: m.phase,
      hasDestination: m.hasDestination,
      destX: m.destX,
      destY: m.destY,
    };
  }

  /**
   * プレイヤーが車両に乗車した際のミッション処理。
   * 既に車両に目的地が設定済みの場合は変更せず、乗車プレイヤー参照だけを更新する。
   * @param player 乗車したプレイヤー
   * @param vehicle 乗車した車両
   */
  onPlayerEnterVehicle(player: PlayerEntity, vehicle: VehicleActor): void {
    const mode = resolveMissionModeForVehicle(vehicle.category);
    if (!mode) return;

    const existing = this.activeMissions.get(vehicle.id);
    if (existing) {
      existing.activePlayerId = player.id;
      existing.ownerId = player.id;
      if (existing.hasDestination) {
        this.pushNotice(player.id, 'pickup', '目的地へ向かえ！');
      }
      return;
    }

    if (mode === 'taxi') {
      this.createTaxiIdleMission(player, vehicle);
      return;
    }
    if (mode === 'adtruck') {
      this.createAdTruckMission(player, vehicle);
      return;
    }
    this.createDeliveryMission(player, vehicle);
  }

  /**
   * プレイヤーが車両から降車した際の到達判定。
   * @param player 降車したプレイヤー
   * @param vehicle 降車した車両
   */
  onPlayerExitVehicle(player: PlayerEntity, vehicle: VehicleActor): void {
    const mission = this.activeMissions.get(vehicle.id);
    if (!mission) return;
    if (mission.activePlayerId === player.id) {
      mission.activePlayerId = null;
    }

    if (mission.mode !== 'delivery' || mission.phase !== 'driving') return;
    const distToDest = Math.hypot(vehicle.x - mission.destX, vehicle.y - mission.destY);
    if (distToDest > MISSION_ARRIVAL_RADIUS_METERS) return;

    mission.phase = 'boarding';
    mission.phaseElapsedSec = 0;
    mission.rewardPlayerId = player.id;
    mission.avoidPlayerX = player.x;
    mission.avoidPlayerY = player.y;
    mission.lockedHpRatio = vehicle.maxHp > 0 ? Math.max(0, Math.min(1, vehicle.hp / vehicle.maxHp)) : 0;
  }

  /**
   * 車両IDまたはプレイヤーIDから対象ミッションのマップキーを解決する。
   * @param vehicleIdOrPlayerId 車両IDまたはプレイヤーID
   * @returns 該当キーとミッション（無ければ null）
   */
  private resolveMissionEntry(vehicleIdOrPlayerId: string): [string, VehicleMissionState] | null {
    const direct = this.activeMissions.get(vehicleIdOrPlayerId);
    if (direct) return [vehicleIdOrPlayerId, direct];
    for (const [vid, m] of this.activeMissions.entries()) {
      if (m.activePlayerId === vehicleIdOrPlayerId || m.ownerId === vehicleIdOrPlayerId) {
        return [vid, m];
      }
    }
    return null;
  }

  /**
   * 車両ミッションをキャンセルまたは失敗終了する。
   * @param vehicleIdOrPlayerId 車両ID（または旧API互換でプレイヤーID）
   * @param reason 終了理由
   */
  cancelMission(vehicleIdOrPlayerId: string, reason: 'npc_dead' | 'cancelled'): void {
    const entry = this.resolveMissionEntry(vehicleIdOrPlayerId);
    if (!entry) return;
    const [key, mission] = entry;
    this.activeMissions.delete(key);

    if (mission.npcId) {
      if (reason === 'cancelled') this.removeNpcById(mission.npcId);
      else this.releaseNpcMissionOwner(mission.npcId);
    }

    const targetPlayerId = mission.rewardPlayerId ?? mission.activePlayerId ?? mission.ownerId;
    this.recentEvents.push({
      ownerId: targetPlayerId,
      vehicleId: mission.vehicleId,
      missionId: mission.id,
      type: reason === 'npc_dead' ? 'failed' : 'cancelled',
      x: mission.destX,
      y: mission.destY,
      z: mission.destZ,
      yaw: mission.destYaw,
    });
    if (reason === 'npc_dead') {
      this.pushNotice(targetPlayerId, 'busted', 'ミッション失敗！');
    }
  }

  /**
   * 毎ティック更新。
   * @param dt 経過時間（秒）
   */
  step(dt: number): void {
    for (const [vehicleId, mission] of [...this.activeMissions.entries()]) {
      const vehicle = this.port.vehicles.get(vehicleId);
      if (!vehicle || vehicle.exploded) {
        this.cancelMission(vehicleId, 'cancelled');
        continue;
      }
      if (mission.mode === 'delivery') {
        this.stepDeliveryMission(mission, vehicle, dt);
      } else if (mission.mode === 'taxi') {
        this.stepTaxiMission(mission, vehicle, dt);
      } else {
        this.stepAdTruckMission(mission, vehicle);
      }
    }
  }

  /**
   * 通常車両のミッションを作成する（初回乗車時のみ呼ばれる）。
   * @param player 乗車プレイヤー
   * @param vehicle 対象車両
   */
  private createDeliveryMission(player: PlayerEntity, vehicle: VehicleActor): void {
    const dest = pickMissionDestination(this.port, vehicle.x, vehicle.y, MISSION_MIN_DISTANCE_METERS);
    if (!dest) return;

    const destZ = this.port.getGroundElevationAt(dest.x, dest.y);
    const standPos = resolveSafeSidePosition(
      this.port,
      dest.x,
      dest.y,
      dest.yaw,
      MISSION_MARKER_SIZE_METERS * 0.5 + 1.2,
    );
    const standZ = this.port.getGroundElevationAt(standPos.x, standPos.y, destZ);
    const npcId = this.port.nextEntityId('mission_npc');
    const npc = new NpcPedestrianActor({
      id: npcId,
      role: 'civilian',
      state: 'walk',
      x: standPos.x,
      y: standPos.y,
      z: standZ,
      angle: Math.atan2(dest.y - standPos.y, dest.x - standPos.x),
      hp: 50,
      maxHp: 50,
      missionOwnerId: vehicle.id,
    });
    this.port.pedestrians.push(npc);

    const mission: VehicleMissionState = {
      id: this.port.nextEntityId('mission'),
      mode: 'delivery',
      vehicleId: vehicle.id,
      vehicleCategory: vehicle.category,
      activePlayerId: player.id,
      rewardPlayerId: null,
      ownerId: player.id,
      startX: vehicle.x,
      startY: vehicle.y,
      destX: dest.x,
      destY: dest.y,
      destZ,
      destYaw: dest.yaw,
      destKind: dest.kind,
      distanceMeters: Math.hypot(dest.x - vehicle.x, dest.y - vehicle.y),
      npcId,
      phase: 'driving',
      phaseElapsedSec: 0,
      lockedHpRatio: null,
      hasDestination: true,
      avoidPlayerX: null,
      avoidPlayerY: null,
      checkpointsCleared: 0,
    };
    this.activeMissions.set(vehicle.id, mission);
    this.pushEvent('started', mission);
    this.pushNotice(player.id, 'pickup', '目的地へ向かえ！');
  }

  /**
   * タクシーの初期待機ミッションを作成する（目的地なし・停車で乗客待ち）。
   * @param player 乗車プレイヤー
   * @param vehicle タクシー車両
   */
  private createTaxiIdleMission(player: PlayerEntity, vehicle: VehicleActor): void {
    const mission: VehicleMissionState = {
      id: this.port.nextEntityId('mission'),
      mode: 'taxi',
      vehicleId: vehicle.id,
      vehicleCategory: vehicle.category,
      activePlayerId: player.id,
      rewardPlayerId: null,
      ownerId: player.id,
      startX: vehicle.x,
      startY: vehicle.y,
      destX: vehicle.x,
      destY: vehicle.y,
      destZ: vehicle.z,
      destYaw: vehicle.angle,
      destKind: 'road',
      distanceMeters: 0,
      npcId: null,
      phase: 'idle_taxi',
      phaseElapsedSec: 0,
      lockedHpRatio: null,
      hasDestination: false,
      avoidPlayerX: null,
      avoidPlayerY: null,
      checkpointsCleared: 0,
    };
    this.activeMissions.set(vehicle.id, mission);
  }

  /**
   * ADトラックの初期巡回ミッションを作成する。
   * @param player 乗車プレイヤー
   * @param vehicle ADトラック車両
   */
  private createAdTruckMission(player: PlayerEntity, vehicle: VehicleActor): void {
    const dest = pickForwardRoadDestination(this.port, vehicle.x, vehicle.y, vehicle.angle);
    if (!dest) return;
    const destZ = this.port.getGroundElevationAt(dest.x, dest.y);
    const mission: VehicleMissionState = {
      id: this.port.nextEntityId('mission'),
      mode: 'adtruck',
      vehicleId: vehicle.id,
      vehicleCategory: vehicle.category,
      activePlayerId: player.id,
      rewardPlayerId: player.id,
      ownerId: player.id,
      startX: vehicle.x,
      startY: vehicle.y,
      destX: dest.x,
      destY: dest.y,
      destZ,
      destYaw: dest.yaw,
      destKind: dest.kind,
      distanceMeters: Math.hypot(dest.x - vehicle.x, dest.y - vehicle.y),
      npcId: null,
      phase: 'driving',
      phaseElapsedSec: 0,
      lockedHpRatio: null,
      hasDestination: true,
      avoidPlayerX: null,
      avoidPlayerY: null,
      checkpointsCleared: 0,
    };
    this.activeMissions.set(vehicle.id, mission);
    this.pushEvent('started', mission);
    this.pushNotice(player.id, 'pickup', '進行方向のチェックポイントを通過しろ！');
  }

  /**
   * 通常車両ミッションの1ティック更新。
   * @param mission ミッション状態
   * @param vehicle 対象車両
   * @param dt 経過時間（秒）
   */
  private stepDeliveryMission(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    if (!mission.npcId) return;
    const npc = this.findNpcById(mission.npcId);
    if (!npc?.alive || npc.state === 'dead') {
      this.cancelMission(mission.vehicleId, 'npc_dead');
      return;
    }

    if (mission.phase !== 'boarding') return;

    mission.phaseElapsedSec += dt;
    const arrived = this.walkNpcToward(npc, vehicle.x, vehicle.y, dt, MISSION_NPC_BOARD_DISTANCE);
    if (!arrived && mission.phaseElapsedSec < MISSION_NPC_BOARD_TIMEOUT_SEC) return;

    // NPC乗り込み完了：車両をNPC運転車両へ切り替えて発進させる
    const npcId = mission.npcId;
    this.activeMissions.delete(mission.vehicleId);
    this.removeNpcById(npcId);

    const rewardPlayerId = mission.rewardPlayerId ?? mission.activePlayerId ?? mission.ownerId;
    this.grantReward(rewardPlayerId, mission, vehicle, 'ミッションクリア！');
    orientAwayFromPlayer(vehicle, mission.avoidPlayerX, mission.avoidPlayerY);
    this.port.assignNpcDriver(vehicle, npcId);
  }

  /**
   * タクシーの乗客待ち（停車検知＋クールダウン）を更新する。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   * @param isStopped 停車中かどうか
   * @param dt 経過時間（秒）
   */
  private stepTaxiIdle(mission: VehicleMissionState, vehicle: VehicleActor, isStopped: boolean, dt: number): void {
    if ((mission.passengerCooldownSec ?? 0) > 0) {
      mission.passengerCooldownSec = Math.max(0, (mission.passengerCooldownSec ?? 0) - dt);
      return;
    }
    if (mission.activePlayerId && isStopped) {
      this.spawnTaxiPassenger(mission, vehicle);
    }
  }

  /**
   * タクシーミッションの1ティック更新。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   * @param dt 経過時間（秒）
   */
  private stepTaxiMission(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    const isStopped = Math.hypot(vehicle.vx, vehicle.vy) <= TAXI_STOP_SPEED_MPS;
    switch (mission.phase) {
      case 'idle_taxi':
        this.stepTaxiIdle(mission, vehicle, isStopped, dt);
        return;
      case 'waiting_passenger':
        this.stepTaxiWaitingPassenger(mission, vehicle, dt);
        return;
      case 'driving': {
        const dist = Math.hypot(vehicle.x - mission.destX, vehicle.y - mission.destY);
        if (mission.activePlayerId && isStopped && dist <= TAXI_ARRIVAL_RADIUS_METERS) {
          this.beginTaxiAlighting(mission, vehicle);
        }
        return;
      }
      case 'alighting':
        this.stepTaxiAlighting(mission, vehicle, dt);
        return;
      default:
        return;
    }
  }

  /**
   * タクシーの乗客NPCを車両脇にスポーンし、乗り込み待ちへ移行する。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   */
  private spawnTaxiPassenger(mission: VehicleMissionState, vehicle: VehicleActor): void {
    const spawnPos = resolveSafeSidePosition(this.port, vehicle.x, vehicle.y, vehicle.angle, 6.0);
    const spawnZ = this.port.getGroundElevationAt(spawnPos.x, spawnPos.y, vehicle.z);
    const npcId = this.port.nextEntityId('taxi_passenger');
    const npc = new NpcPedestrianActor({
      id: npcId,
      role: 'civilian',
      state: 'walk',
      x: spawnPos.x,
      y: spawnPos.y,
      z: spawnZ,
      angle: Math.atan2(vehicle.y - spawnPos.y, vehicle.x - spawnPos.x),
      hp: 50,
      maxHp: 50,
      missionOwnerId: vehicle.id,
    });
    this.port.pedestrians.push(npc);
    mission.npcId = npcId;
    mission.phase = 'waiting_passenger';
    mission.phaseElapsedSec = 0;
  }

  /**
   * タクシー乗客NPCが後部座席に乗り込むまでの更新。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   * @param dt 経過時間（秒）
   */
  private stepTaxiWaitingPassenger(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    const npc = mission.npcId ? this.findNpcById(mission.npcId) : null;
    if (!npc?.alive || npc.state === 'dead') {
      mission.npcId = null;
      mission.phase = 'idle_taxi';
      return;
    }

    mission.phaseElapsedSec += dt;
    const arrived = this.walkNpcToward(npc, vehicle.x, vehicle.y, dt, MISSION_NPC_BOARD_DISTANCE);
    if (!arrived && mission.phaseElapsedSec < MISSION_NPC_BOARD_TIMEOUT_SEC) return;

    // 乗客乗車完了：目的地を設定・表示する（マーカー脇にNPCは置かない）
    this.removeNpcById(npc.id);
    mission.npcId = null;

    const dest = pickMissionDestination(this.port, vehicle.x, vehicle.y, MISSION_MIN_DISTANCE_METERS);
    if (!dest) {
      mission.phase = 'idle_taxi';
      return;
    }

    const destZ = this.port.getGroundElevationAt(dest.x, dest.y);
    mission.startX = vehicle.x;
    mission.startY = vehicle.y;
    mission.destX = dest.x;
    mission.destY = dest.y;
    mission.destZ = destZ;
    mission.destYaw = dest.yaw;
    mission.destKind = dest.kind;
    mission.distanceMeters = Math.hypot(dest.x - vehicle.x, dest.y - vehicle.y);
    mission.phase = 'driving';
    mission.phaseElapsedSec = 0;
    mission.hasDestination = true;
    mission.rewardPlayerId = mission.activePlayerId;
    this.pushEvent('started', mission);
    if (mission.activePlayerId) {
      this.pushNotice(mission.activePlayerId, 'pickup', '乗客を目的地まで運べ！');
    }
  }

  /**
   * タクシー目的地停車時の乗客降車フェーズ開始。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   */
  private beginTaxiAlighting(mission: VehicleMissionState, vehicle: VehicleActor): void {
    const exitPos = resolveSafeSidePosition(this.port, vehicle.x, vehicle.y, vehicle.angle, 2.6);
    const exitZ = this.port.getGroundElevationAt(exitPos.x, exitPos.y, vehicle.z);
    const npcId = this.port.nextEntityId('taxi_passenger_out');
    const npc = new NpcPedestrianActor({
      id: npcId,
      role: 'civilian',
      state: 'walk',
      x: exitPos.x,
      y: exitPos.y,
      z: exitZ,
      angle: Math.atan2(exitPos.y - vehicle.y, exitPos.x - vehicle.x),
      hp: 50,
      maxHp: 50,
      missionOwnerId: vehicle.id,
    });
    npc.noTaxiBoarding = true;
    this.alightedTaxiNpcIds.add(npcId);
    this.port.pedestrians.push(npc);
    mission.npcId = npcId;
    mission.phase = 'alighting';
    mission.phaseElapsedSec = 0;
    mission.rewardPlayerId = mission.activePlayerId;
    mission.lockedHpRatio = vehicle.maxHp > 0 ? Math.max(0, Math.min(1, vehicle.hp / vehicle.maxHp)) : 0;
  }

  /**
   * タクシー乗客の降車完了判定と報酬付与。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   * @param dt 経過時間（秒）
   */
  private stepTaxiAlighting(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    const npc = mission.npcId ? this.findNpcById(mission.npcId) : null;
    if (!npc?.alive || npc.state === 'dead') {
      mission.npcId = null;
      mission.hasDestination = false;
      mission.phase = 'idle_taxi';
      if (mission.rewardPlayerId) this.pushNotice(mission.rewardPlayerId, 'busted', 'ミッション失敗！');
      return;
    }

    mission.phaseElapsedSec += dt;
    const awayX = npc.x + Math.cos(npc.angle) * 4.0;
    const awayY = npc.y + Math.sin(npc.angle) * 4.0;
    this.walkNpcToward(npc, awayX, awayY, dt, 0.2);

    if (mission.phaseElapsedSec < TAXI_ALIGHT_DURATION_SEC) return;

    // 降車完了：報酬を付与し、NPCを通常市民へ解放（再乗車不可）、次の乗客待ちへ戻る
    npc.missionOwnerId = null;
    npc.noTaxiBoarding = true;
    this.alightedTaxiNpcIds.add(npc.id);
    mission.npcId = null;
    const rewardPlayerId = mission.rewardPlayerId ?? mission.activePlayerId ?? mission.ownerId;
    this.grantReward(rewardPlayerId, mission, vehicle, '降車完了！');

    mission.hasDestination = false;
    mission.phase = 'idle_taxi';
    mission.phaseElapsedSec = 0;
    mission.lockedHpRatio = null;
    mission.passengerCooldownSec = TAXI_NEXT_PASSENGER_COOLDOWN_SEC;
  }

  /**
   * ADトラックの通過判定と次チェックポイント生成。
   * @param mission ミッション状態
   * @param vehicle ADトラック車両
   */
  private stepAdTruckMission(mission: VehicleMissionState, vehicle: VehicleActor): void {
    if (!mission.activePlayerId) return;
    const dist = Math.hypot(vehicle.x - mission.destX, vehicle.y - mission.destY);
    if (dist > ADTRUCK_PASS_RADIUS_METERS) return;

    this.grantReward(mission.activePlayerId, mission, vehicle, '宣伝通過！');
    mission.checkpointsCleared += 1;

    const next = pickForwardRoadDestination(this.port, vehicle.x, vehicle.y, vehicle.angle);
    if (!next) {
      this.activeMissions.delete(mission.vehicleId);
      return;
    }
    mission.id = this.port.nextEntityId('mission');
    mission.startX = vehicle.x;
    mission.startY = vehicle.y;
    mission.destX = next.x;
    mission.destY = next.y;
    mission.destZ = this.port.getGroundElevationAt(next.x, next.y);
    mission.destYaw = next.yaw;
    mission.destKind = next.kind;
    mission.distanceMeters = Math.hypot(next.x - vehicle.x, next.y - vehicle.y);
    this.pushEvent('started', mission);
  }

  /**
   * NPCを目標座標へ向けて歩行させる共通ヘルパー。
   * @param npc 対象NPC
   * @param tx 目標X座標
   * @param ty 目標Y座標
   * @param dt 経過時間（秒）
   * @param arriveDist 到達判定距離（m）
   * @returns 到達したら true
   */
  private walkNpcToward(npc: NpcPedestrian, tx: number, ty: number, dt: number, arriveDist: number): boolean {
    const dx = tx - npc.x;
    const dy = ty - npc.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= arriveDist) return true;

    const stepDist = Math.min(dist, MISSION_NPC_WALK_SPEED * dt);
    const nx = dx / Math.max(1e-6, dist);
    const ny = dy / Math.max(1e-6, dist);
    npc.x += nx * stepDist;
    npc.y += ny * stepDist;
    npc.z = this.port.getGroundElevationAt(npc.x, npc.y, npc.z);
    npc.angle = Math.atan2(dy, dx);
    npc.vx = nx * MISSION_NPC_WALK_SPEED;
    npc.vy = ny * MISSION_NPC_WALK_SPEED;
    return dist - stepDist <= arriveDist;
  }

  /**
   * 報酬計算・加算・ポップアップ・通知・完了イベントを発行する。
   * @param playerId 受取プレイヤーID
   * @param mission 対象ミッション
   * @param vehicle 対象車両
   * @param label 通知見出し
   */
  private grantReward(playerId: string, mission: VehicleMissionState, vehicle: VehicleActor, label: string): void {
    const hpRatio =
      mission.lockedHpRatio ?? (vehicle.maxHp > 0 ? Math.max(0, Math.min(1, vehicle.hp / vehicle.maxHp)) : 0);
    const reward = computeVehicleMissionReward({
      category: mission.vehicleCategory,
      vehicleHpRatio: hpRatio,
      distanceMeters: mission.distanceMeters,
    });
    this.port.addActionPoints(playerId, reward);
    this.port.recentScorePopups.push({
      x: mission.destX,
      y: mission.destY,
      z: mission.destZ + 1.2,
      amount: reward,
      category: 'vehicle_destroy',
    });
    this.pushNotice(playerId, 'pickup', `${label} +$${reward.toLocaleString()}`);
    this.recentEvents.push({
      ownerId: playerId,
      vehicleId: mission.vehicleId,
      missionId: mission.id,
      type: 'completed',
      x: mission.destX,
      y: mission.destY,
      z: mission.destZ,
      yaw: mission.destYaw,
      reward,
    });
  }

  /**
   * HUD通知を積むヘルパー。
   * @param playerId 対象プレイヤーID
   * @param kind 通知種別
   * @param text 表示テキスト
   */
  private pushNotice(playerId: string, kind: HudNoticeEvent['kind'], text: string): void {
    this.port.recentHudNotices.push({ playerId, kind, text });
  }

  /**
   * ミッションイベントを積むヘルパー。
   * @param type イベント種別
   * @param mission ミッション状態
   */
  private pushEvent(type: VehicleMissionEvent['type'], mission: VehicleMissionState): void {
    this.recentEvents.push({
      ownerId: mission.activePlayerId ?? mission.ownerId,
      vehicleId: mission.vehicleId,
      missionId: mission.id,
      type,
      x: mission.destX,
      y: mission.destY,
      z: mission.destZ,
      yaw: mission.destYaw,
    });
  }

  /**
   * 指定IDの歩行NPCを検索する。
   * @param npcId 検索対象NPC ID
   * @returns 該当NPC（無ければ null）
   */
  private findNpcById(npcId: string): NpcPedestrian | null {
    for (const ped of this.port.pedestrians) {
      if (ped.id === npcId) return ped;
    }
    return null;
  }

  /**
   * 指定IDの歩行NPCを配列から削除する。
   * @param npcId 削除対象NPC ID
   */
  private removeNpcById(npcId: string): void {
    const idx = this.port.pedestrians.findIndex((p) => p.id === npcId);
    if (idx >= 0) {
      this.port.pedestrians.splice(idx, 1);
    }
  }

  /**
   * 死亡したミッションNPCの専用フラグを解除する（死体は通常どおり一定時間で消滅させる）。
   * @param npcId 対象NPC ID
   */
  private releaseNpcMissionOwner(npcId: string): void {
    const npc = this.findNpcById(npcId);
    if (npc) {
      npc.missionOwnerId = null;
    }
  }
}
