import { parkingLocalToWorld } from '../../../domain/placement/parkingLots';
import { getProjectParkingLots } from '../../../domain/placement/streetFront';
import { type BusStopPlacement, planBusStops } from '../../../domain/road/busStops';
import type { LaneNetwork } from '../../../domain/road/laneNetwork';
import type { RoadSurfaceQuery } from '../../../domain/road/walkSurface';
import {
  CHUNK_METERS,
  type MapProject,
  type PlayableWorldBounds,
  projectPlayableBounds,
} from '../../../domain/schema/mapSchema';
import { boardingWorldToLocal } from '../../../domain/vfx/vehicleBoardingMotion';
import { resolveVehicleDoors } from '../../../domain/vfx/vehicleDoors';
import { type CityMapData, TileType } from '../../../map/MapData';
import { NpcPedestrianActor } from '../CharacterActor';
import { PED_SPAWN_MAX_DIST, SPAWN_MIN_DIST } from '../config/npcConfig';
import { VEHICLES, type VehicleCategory, type VehicleSpec } from '../constants';
import type { GameRandom } from '../GameRandom';
import type { VehicleActor } from '../VehicleActor';
import {
  passengerCapacityOf,
  passengerRoomOf,
  placeOutside,
  removePedestrian,
  seatNpcDriver,
  seatPassenger,
  takePassengers,
} from '../VehicleOccupants';
import type { HudNoticeEvent, NpcPedestrian, PlayerEntity, ScorePopupEvent } from '../WorldTypes';
import {
  isAtMissionDestination,
  MISSION_MARKER_SIZE_METERS,
  type MissionMarkerFrame,
  missionVehicleLength,
  resolveMissionMarkerFrame,
} from './MissionMarkerFrame';
import { findOffRoadSpot, findSidewalkSpot, type WaitingSpotQuery } from './MissionWaitingSpot';
import { beginEnter, beginExit, stepBoarding } from './vehicle/VehicleBoarding';
import { vehicleObbSurfaceDist } from './vehicle/VehicleObbGeometry';

/** 通常車両の目的地到達とみなす判定半径（m） */
export const MISSION_ARRIVAL_RADIUS_METERS = 5.5;

/** タクシーの目的地停車判定半径（m） */
export const TAXI_ARRIVAL_RADIUS_METERS = 6.5;

/** ADトラックの通過判定半径（m） */
export const ADTRUCK_PASS_RADIUS_METERS = 7.5;

/** タクシー・停車とみなす速度上限（m/s） */
export const TAXI_STOP_SPEED_MPS = 1.2;

/** バス停での停車判定半径（m） */
export const BUS_STOP_STOP_RADIUS_METERS = 10.0;

/** バス乗車時にスポーン／合流させる乗客数の最小・最大 */
export const BUS_BOARDING_MIN_COUNT = 2;
export const BUS_BOARDING_MAX_COUNT = 4;

/** 同一車線の進行方向停留所とみなす最大横方向ズレ（m） */
const BUS_SAME_LANE_MAX_LATERAL_METERS = 6.5;

/** バス乗客探索半径（m） */
const BUS_NEARBY_NPC_RADIUS_METERS = 18.0;

/** バス停の次停留所候補の最小・最大距離（m） */
const BUS_NEXT_STOP_MIN_DIST_METERS = 40.0;
const BUS_NEXT_STOP_MAX_DIST_METERS = 420.0;

/** 乗車マーカーを出している間に、もっと近い停留所が無いかを調べ直す間隔（秒） */
const BUS_PICKUP_SEARCH_INTERVAL_SEC = 0.5;

/** 乗客を降ろす地点が見つからなかったときに選び直すまでの秒数 */
const DROPOFF_RETRY_SEC = 1.0;

/** 乗客を降ろす地点までの最小距離の候補（m）。狭いマップで見つからなければ順に縮める */
const PASSENGER_DESTINATION_MIN_DISTANCES_METERS = [CHUNK_METERS, CHUNK_METERS / 2, CHUNK_METERS / 4, 20] as const;

/** 一度巡回した停留所をしばらく目的地にしない履歴件数 */
export const BUS_RECENT_STOP_COOLDOWN_COUNT = 5;

/** 同一進行方向の停留所とみなす方向ベクトル内積の最小値（約±60°以内） */
const BUS_SAME_DIR_COS_MIN = 0.5;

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
/** 車体の表面からこの距離まで近づいたら乗り込む動作を始める（m） */
const MISSION_NPC_BOARD_SURFACE_DISTANCE = 0.9;
/** 複数の乗客が順に乗り込む・降りる間隔（秒） */
const MISSION_NPC_BOARD_INTERVAL_SEC = 0.3;

/** NPC乗り込み/乗客迎車の安全タイムアウト（秒） */
const MISSION_NPC_BOARD_TIMEOUT_SEC = 4.5;

/** タクシー乗客の降車完了所要時間（秒） */
const TAXI_ALIGHT_DURATION_SEC = 1.2;

/** タクシーの乗車地点が見つからなかったときに選び直すまでの秒数 */
const TAXI_PICKUP_RETRY_SEC = 1.0;

/** 乗車地点で待つ乗客が居なくなってから、次の乗車地点を選ぶまでの待機時間（秒） */
const TAXI_PASSENGER_LOST_COOLDOWN_SEC = 2.0;

/** タクシー降車完了後、次の乗車地点を選ぶまでの待機時間（秒） */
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
  proto_bike: 1.4,
  ae86: 1.35,
  retro_coupe: 1.35,
  taxi: 1.3,
  bus: 1.35,
  truck: 1.25,
  adtruck: 1.0,
  postvan: 1.15,
  crossover_suv: 1.15,
  van: 1.1,
  compact: 1.0,
  hatchback: 1.0,
  kei_truck: 1.0,
};

/** ミッション種別 */
export type VehicleMissionMode = 'delivery' | 'taxi' | 'adtruck' | 'bus';

/** 目的地種別 */
export type MissionDestinationKind = 'parking' | 'road' | 'sidewalk';

/** ミッション状態フェーズ */
export type VehicleMissionPhase = 'driving' | 'boarding' | 'idle_taxi' | 'pickup' | 'waiting_passenger' | 'alighting';

/** ミッション目的地候補 */
export interface MissionDestinationCandidate {
  x: number;
  y: number;
  yaw: number;
  kind: MissionDestinationKind;
}

/** バスの乗車マーカーを置く停留所 */
export interface BusPickupStop {
  /** 停留所キー */
  key: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** マーカーの枠 */
  marker: MissionMarkerFrame;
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
  /** 目的地マーカーの枠（目的地の無い間と、古いリプレイには無い） */
  marker?: MissionMarkerFrame;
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
  /** バス乗降中の複数NPC IDリスト */
  passengerNpcIds?: string[];
  /** バスに現在乗車しているNPC人数（運転者を除く） */
  onboardPassengerCount?: number;
  /** バスの乗客の定員（運転者を除く） */
  passengerCapacity?: number;
  /** バスの乗車マーカーを置く停留所（満員・見つからない間は無い） */
  pickupStop?: BusPickupStop;
  /** バスの目的地（destX 等）が、乗客を降ろす地点として決まっているか */
  hasDropoff?: boolean;
  /** バスの乗車マーカーを調べ直すまでの秒数 */
  pickupSearchSec?: number;
  /** バスの降車地点を選び直すまでの秒数 */
  dropoffRetrySec?: number;
  /** 現在の停留所キー */
  currentBusStopKey?: string;
  /** 直近に巡回した停留所キー履歴（しばらく目的地から除外する） */
  recentBusStopKeys?: string[];
  /** 今回降車しているNPC人数（報酬計算用） */
  alightCount?: number;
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
  /** 描画と同じ車道・歩道の範囲（地形の無いマップでは null） */
  readonly roadSurfaces?: RoadSurfaceQuery | null;
  readonly random: GameRandom;
  readonly players: Map<string, PlayerEntity>;
  readonly vehicles: Map<string, VehicleActor>;
  readonly pedestrians: NpcPedestrian[];
  readonly recentScorePopups: ScorePopupEvent[];
  readonly recentHudNotices: HudNoticeEvent[];
  getGroundElevationAt(x: number, y: number, refZ?: number): number;
  isPointBlocked(x: number, y: number, radius: number, refZ?: number): boolean;
  /** 全プレイヤーの視界外か（タクシーの乗車地点を通常の歩行者と同じ規則で選ぶため。省略時は視界を考慮しない） */
  isOutsideAllPlayersVisibility?(x: number, y: number): boolean;
  addActionPoints(playerId: string, points: number): void;
  nextEntityId(prefix: string): string;
  /** 乗客・受取人の同期用の番号を発行する（通りの歩行者と重ならない） */
  nextPedestrianNumericId(): number;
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
  if (category === 'bus') return 'bus';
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
  return isVehicleSpecEligibleForMission(spec);
}

/**
 * 車両スペックがミッション対象かどうかを返す（法執行車両と、線路走行・砲撃・銃座を持つ車両は対象外）。
 * @param spec 車両スペック
 * @param spec.isLawEnforcement 法執行車両か
 * @param spec.specialAction 特殊アクション
 * @returns ミッション対象なら true
 */
export function isVehicleSpecEligibleForMission(
  spec: Pick<VehicleSpec, 'isLawEnforcement' | 'specialAction'>,
): boolean {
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
  // NaN との比較は常に false、±Infinity は有限の境界を必ず越えるため、非有限座標は外側と判定される
  return (
    x >= bounds.minX + margin && x <= bounds.maxX - margin && y >= bounds.minY + margin && y <= bounds.maxY - margin
  );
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
 * タクシーの乗車地点を、通常の歩行者のスポーンと同じ規則で選ぶ（game_rules_and_master_data §4.5）。
 * タクシーから SPAWN_MIN_DIST〜PED_SPAWN_MAX_DIST の道路上の地点で、ふさがっておらずセーフエリア内のもの。
 * 全プレイヤーの視界外の候補があればそこから、無ければ視界内も含めて選ぶ。
 * @param port ワールド読み取りポート
 * @param x タクシーのX座標
 * @param y タクシーのY座標
 * @returns 乗車地点（候補が無ければ null）
 */
export function pickTaxiPickupPoint(port: MissionWorldPort, x: number, y: number): MissionDestinationCandidate | null {
  const bounds = resolvePlayableBounds(port);
  const margin = bounds?.hasBorder ? MISSION_BOUNDARY_MARGIN_METERS : 0;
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
 * 停留所を目的地の候補の形にする。
 * @param stop 停留所
 * @returns 停車位置を中心とした目的地
 */
function busStopDestination(stop: BusStopPlacement): MissionDestinationCandidate {
  return { x: stop.bayCenterX, y: stop.bayCenterY, yaw: stop.headingRad, kind: 'road' };
}

/**
 * 車両ごとの乗車ミッションを管理するシステム。
 * - 通常車両（delivery）: 初回乗車で目的地確定・以降は乗り降りしても固定。降車後に脇のNPCが乗り込み、以降はプレイヤーを踏まない通常のNPC乗車車両になる。
 * - タクシー（taxi）: 乗車マーカーで待つ乗客 1 組を乗せ、降車マーカーで降ろすと報酬付与。乗客がいる間は他の人を乗せない。
 * - バス（bus）: 進行方向の最寄りの停留所で定員まで乗せ、次の停留所で降ろすと人数に応じて報酬付与。
 * - ADトラック（adtruck）: 進行方向の道路上に目的地が設定され、通過すると報酬付与＋次の進行方向目的地を連続生成。
 */
export class VehicleMissionSystem {
  /** vehicleId -> ミッション状態 */
  readonly activeMissions = new Map<string, VehicleMissionState>();
  readonly recentEvents: VehicleMissionEvent[] = [];
  /** タクシーで一度降車したNPC ID（再度乗車させない） */
  readonly alightedTaxiNpcIds = new Set<string>();
  /** マップから算出したバス停一覧のキャッシュ */
  private cachedBusStopsProject: MapProject | null = null;
  private cachedBusStops: BusStopPlacement[] = [];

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
    if (!mission?.hasDestination && !mission?.pickupStop) return null;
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
   * 停留所で乗客を待っている間は、そこに留まり続けないよう目的地なしとして返す。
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
      hasDestination: m.hasDestination && m.phase !== 'idle_taxi',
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
      this.createIdlePassengerMission(player, vehicle, 'taxi');
      return;
    }
    if (mode === 'bus') {
      this.createIdlePassengerMission(player, vehicle, 'bus');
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
    if (!isAtMissionDestination(mission, vehicle.x, vehicle.y, MISSION_ARRIVAL_RADIUS_METERS)) return;

    mission.phase = 'boarding';
    mission.phaseElapsedSec = 0;
    mission.rewardPlayerId = player.id;
    // 届けた車両を記録する（Bot は再び乗らない。game_rules_and_master_data §5.2 5.）
    player.deliveredVehicleIds ??= new Set();
    player.deliveredVehicleIds.add(vehicle.id);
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

    this.cleanupMissionNpcs(mission, reason);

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
      } else if (mission.mode === 'bus') {
        this.stepBusMission(mission, vehicle, dt);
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
    const standPos = this.resolveWaitingPosition(vehicle, dest);
    const standZ = this.port.getGroundElevationAt(standPos.x, standPos.y, destZ);
    const npcId = this.port.nextEntityId('mission_npc');
    const npc = new NpcPedestrianActor({
      id: npcId,
      numericId: this.port.nextPedestrianNumericId(),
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

    const mission = this.buildDestinationMission('delivery', player, vehicle, dest, destZ, npcId, null);
    this.activeMissions.set(vehicle.id, mission);
    this.pushEvent('started', mission);
    this.pushNotice(player.id, 'pickup', '目的地へ向かえ！');
  }

  /**
   * タクシー・バスの初期待機ミッションを作成する（目的地なし・停車で乗客待ち）。
   * @param player 乗車プレイヤー
   * @param vehicle 対象車両
   * @param mode ミッションモード（'taxi' または 'bus'）
   */
  private createIdlePassengerMission(player: PlayerEntity, vehicle: VehicleActor, mode: 'taxi' | 'bus'): void {
    const mission: VehicleMissionState = {
      id: this.port.nextEntityId('mission'),
      mode,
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
      ...(mode === 'bus' ? { passengerNpcIds: [], alightCount: 0, recentBusStopKeys: [], hasDropoff: false } : {}),
    };
    this.activeMissions.set(vehicle.id, mission);
    if (mode === 'taxi') {
      this.assignNextTaxiStop(mission, vehicle);
      return;
    }
    this.refreshBusTargets(mission, vehicle, 0);
    if (mission.hasDropoff) {
      this.pushNotice(player.id, 'pickup', '乗客を次の停留所まで運べ！');
    } else if (mission.hasDestination) {
      this.pushEvent('started', mission);
      this.pushNotice(player.id, 'pickup', '最初の停留所へ向かえ！');
    }
  }

  /**
   * 目的地付きミッションの共通状態オブジェクトを生成する。
   * @param mode ミッションモード
   * @param player 乗車プレイヤー
   * @param vehicle 対象車両
   * @param dest 目的地候補
   * @param destZ 目的地高度
   * @param npcId 関連 NPC ID
   * @param rewardPlayerId 報酬対象プレイヤーID
   * @returns 初期化済みミッション状態
   */
  private buildDestinationMission(
    mode: VehicleMissionState['mode'],
    player: PlayerEntity,
    vehicle: VehicleActor,
    dest: MissionDestinationCandidate,
    destZ: number,
    npcId: string | null,
    rewardPlayerId: string | null,
  ): VehicleMissionState {
    return {
      id: this.port.nextEntityId('mission'),
      mode,
      vehicleId: vehicle.id,
      vehicleCategory: vehicle.category,
      activePlayerId: player.id,
      rewardPlayerId,
      ownerId: player.id,
      startX: vehicle.x,
      startY: vehicle.y,
      destX: dest.x,
      destY: dest.y,
      destZ,
      destYaw: dest.yaw,
      destKind: dest.kind,
      marker: this.resolveMarkerFrame(vehicle, dest),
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
  }

  /**
   * 席から外した乗客本人を、車両側方へ降ろしてワールドへ戻す。
   * @param vehicle 対象車両
   * @param npc 降りる乗客
   * @param sideOffset 車両側方オフセット距離（m）
   * @param delaySec 降り始めるまでの待ち時間（秒）
   */
  private letPassengerAlight(vehicle: VehicleActor, npc: NpcPedestrian, sideOffset: number, delaySec = 0): void {
    // 乗り込んだ扉の側（無ければ左側通行の歩道側の左）を優先し、境界の外や障害物に当たるなら反対側へ降ろす
    const door = resolveVehicleDoors(vehicle.spec)[vehicle.passengerDoor ?? -1];
    const yaw = vehicle.angle + (door?.side === 1 ? 0 : Math.PI);
    const exitPos = resolveSafeSidePosition(this.port, vehicle.x, vehicle.y, yaw, sideOffset);
    const exitZ = this.port.getGroundElevationAt(exitPos.x, exitPos.y, vehicle.z);
    placeOutside(npc, {
      x: exitPos.x,
      y: exitPos.y,
      z: exitZ,
      angle: Math.atan2(exitPos.y - vehicle.y, exitPos.x - vehicle.x),
    });
    npc.missionOwnerId = vehicle.id;
    npc.noTaxiBoarding = true;
    this.alightedTaxiNpcIds.add(npc.id);
    this.port.pedestrians.push(npc);
    const lateral = boardingWorldToLocal(vehicle, 1, exitPos.x, exitPos.y).ly;
    // 左右とも降りられず前後へ逃がしたときは、扉からの動作を付けない
    if (Math.abs(lateral) > 0.5) {
      beginExit(this.port, npc, vehicle, { side: lateral < 0 ? -1 : 1, asPassenger: true, hurried: true, delaySec });
    }
  }

  /**
   * 降車完了した NPC を通常市民として解放し再乗車を禁止する（降車済みIDは降ろすときに記録済み）。
   * @param npc 対象 NPC
   */
  private releaseAlightedNpc(npc: NpcPedestrianActor): void {
    npc.missionOwnerId = null;
    npc.noTaxiBoarding = true;
  }

  /**
   * 降車中の NPC を進行方向へ歩かせる。
   * @param npc 対象 NPC
   * @param dt 経過時間（秒）
   */
  private walkAlightingNpcAway(npc: NpcPedestrianActor, dt: number): void {
    if (npc.boarding) return;
    const awayX = npc.x + Math.cos(npc.angle) * 4.0;
    const awayY = npc.y + Math.sin(npc.angle) * 4.0;
    this.walkNpcToward(npc, awayX, awayY, dt, 0.2);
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
    const mission = this.buildDestinationMission('adtruck', player, vehicle, dest, destZ, null, player.id);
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
    if (!this.boardNpc(npc, vehicle, mission, dt, false)) return;

    // NPC乗り込み完了：車両をNPC運転車両へ切り替えて発進させる
    const npcId = mission.npcId;
    this.activeMissions.delete(mission.vehicleId);
    removePedestrian(this.port.pedestrians, npc);
    seatNpcDriver(vehicle, npc);

    const rewardPlayerId = mission.rewardPlayerId ?? mission.activePlayerId ?? mission.ownerId;
    this.grantReward(rewardPlayerId, mission, vehicle, 'ミッションクリア！');
    orientAwayFromPlayer(vehicle, mission.avoidPlayerX, mission.avoidPlayerY);
    this.port.assignNpcDriver(vehicle, npcId);
  }

  /**
   * タクシーの次の地点を選ぶまでのクールダウンを進め、明けたら乗車地点（乗客がいれば降車地点）を選ぶ（運転中のプレイヤーがいるときだけ）。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   * @param dt 経過時間（秒）
   */
  private stepTaxiIdle(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    if ((mission.passengerCooldownSec ?? 0) > 0) {
      mission.passengerCooldownSec = Math.max(0, (mission.passengerCooldownSec ?? 0) - dt);
      return;
    }
    if (mission.activePlayerId) this.assignNextTaxiStop(mission, vehicle);
  }

  /**
   * タクシーの次の地点を決める。乗客が乗っていれば降車地点、空車なら乗車地点を選ぶ。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   */
  private assignNextTaxiStop(mission: VehicleMissionState, vehicle: VehicleActor): void {
    if (vehicle.passengers.length > 0) this.assignTaxiDropoff(mission, vehicle);
    else this.assignTaxiPickup(mission, vehicle);
  }

  /**
   * タクシーを目的地なしの状態に戻し、待ってから次の地点を選ばせる。
   * @param mission ミッション状態
   * @param cooldownSec 次の地点を選ぶまでの秒数
   */
  private resetTaxiToIdle(mission: VehicleMissionState, cooldownSec: number): void {
    mission.npcId = null;
    mission.hasDestination = false;
    mission.phase = 'idle_taxi';
    mission.phaseElapsedSec = 0;
    mission.passengerCooldownSec = cooldownSec;
  }

  /**
   * タクシーの段階が実際の乗客と食い違っていれば、選び直しへ戻す。
   * 迎えに行く途中で別の乗客が乗っていた場合と、運んでいるはずの乗客が居ない場合（NPC が運転して降ろした等）がある。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   * @returns 選び直しへ戻したら true
   */
  private reconcileTaxiPassengers(mission: VehicleMissionState, vehicle: VehicleActor): boolean {
    const hasPassenger = vehicle.passengers.length > 0;
    const isPickingUp = mission.phase === 'pickup' || mission.phase === 'waiting_passenger';
    const isMismatched = hasPassenger ? isPickingUp : mission.phase === 'driving';
    if (!isMismatched) return false;
    if (mission.npcId) this.releaseWaitingNpc(mission.npcId);
    this.resetTaxiToIdle(mission, 0);
    return true;
  }

  /**
   * 乗せないことになった待ち客を、通常の市民へ戻す。
   * @param npcId 待ち客の NPC ID
   */
  private releaseWaitingNpc(npcId: string): void {
    const npc = this.findNpcById(npcId);
    if (!npc) return;
    npc.missionOwnerId = null;
    npc.boarding = null;
  }

  /**
   * タクシーの乗車マーカーへの到着を待つ。乗車マーカー内で停車したら乗客の乗り込みへ進む。
   * 待つ乗客が死亡するなどして居なくなったらマーカーを消し、2 秒後に新しい乗車地点を選ぶ。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   * @param isStopped 停車中かどうか
   */
  private stepTaxiPickup(mission: VehicleMissionState, vehicle: VehicleActor, isStopped: boolean): void {
    if (!this.findWaitingTaxiPassenger(mission)) return;
    if (!mission.activePlayerId || !isStopped) return;
    if (!isAtMissionDestination(mission, vehicle.x, vehicle.y, TAXI_ARRIVAL_RADIUS_METERS)) return;
    mission.phase = 'waiting_passenger';
    mission.phaseElapsedSec = 0;
  }

  /**
   * タクシーを待っている乗客を返す。居なくなっていれば（死亡・消滅）マーカーを消し、2 秒後に選び直させる。
   * @param mission ミッション状態
   * @returns 待っている乗客（居なくなっていれば null）
   */
  private findWaitingTaxiPassenger(mission: VehicleMissionState): NpcPedestrian | null {
    const npc = mission.npcId ? this.findNpcById(mission.npcId) : null;
    if (npc?.alive && npc.state !== 'dead') return npc;
    if (npc) npc.missionOwnerId = null;
    this.resetTaxiToIdle(mission, TAXI_PASSENGER_LOST_COOLDOWN_SEC);
    return null;
  }

  /**
   * タクシーミッションの1ティック更新。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   * @param dt 経過時間（秒）
   */
  private stepTaxiMission(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    if (this.reconcileTaxiPassengers(mission, vehicle)) return;
    const isStopped = Math.hypot(vehicle.vx, vehicle.vy) <= TAXI_STOP_SPEED_MPS;
    switch (mission.phase) {
      case 'idle_taxi':
        this.stepTaxiIdle(mission, vehicle, dt);
        return;
      case 'pickup':
        this.stepTaxiPickup(mission, vehicle, isStopped);
        return;
      case 'waiting_passenger':
        this.stepTaxiWaitingPassenger(mission, vehicle, dt);
        return;
      case 'driving': {
        const arrived = isAtMissionDestination(mission, vehicle.x, vehicle.y, TAXI_ARRIVAL_RADIUS_METERS);
        if (mission.activePlayerId && isStopped && arrived) {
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
   * タクシーの次の乗車地点を選び、そこで乗客 NPC を待たせて乗車マーカーを置く（game_rules_and_master_data §4.5）。
   * 乗車地点が見つからなければ、目的地なしで少し待って選び直す。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   */
  private assignTaxiPickup(mission: VehicleMissionState, vehicle: VehicleActor): void {
    const pick = pickTaxiPickupPoint(this.port, vehicle.x, vehicle.y);
    if (!pick) {
      this.resetTaxiToIdle(mission, TAXI_PICKUP_RETRY_SEC);
      return;
    }
    const destZ = this.port.getGroundElevationAt(pick.x, pick.y);
    const standPos = this.resolveWaitingPosition(vehicle, pick);
    const npcId = this.port.nextEntityId('taxi_passenger');
    this.port.pedestrians.push(
      new NpcPedestrianActor({
        id: npcId,
        numericId: this.port.nextPedestrianNumericId(),
        role: 'civilian',
        state: 'walk',
        x: standPos.x,
        y: standPos.y,
        z: this.port.getGroundElevationAt(standPos.x, standPos.y, destZ),
        angle: Math.atan2(pick.y - standPos.y, pick.x - standPos.x),
        hp: 50,
        maxHp: 50,
        missionOwnerId: vehicle.id,
      }),
    );
    this.setMissionDestination(mission, vehicle, pick, destZ);
    mission.npcId = npcId;
    mission.phase = 'pickup';
    this.pushEvent('started', mission);
    if (mission.activePlayerId) this.pushNotice(mission.activePlayerId, 'pickup', '乗客を迎えに行け！');
  }

  /**
   * 目的地マーカーの枠を決める。
   * @param vehicle 対象車両
   * @param dest 目的地
   * @returns 枠
   */
  private resolveMarkerFrame(vehicle: VehicleActor, dest: MissionDestinationCandidate): MissionMarkerFrame {
    return resolveMissionMarkerFrame(this.port, dest, missionVehicleLength(vehicle, this.port.vehicles));
  }

  /**
   * 待機NPCの立ち位置を決める。車道の目的地では近くの歩道、それ以外は枠のすぐ外にし、車道の上には立たせない。
   * @param vehicle 対象車両
   * @param dest 目的地
   * @returns 立ち位置
   */
  private resolveWaitingPosition(vehicle: VehicleActor, dest: MissionDestinationCandidate): { x: number; y: number } {
    const frame = this.resolveMarkerFrame(vehicle, dest);
    const query = this.waitingSpotQuery();
    if (!query) return this.resolveBesideFrame(frame, dest);
    if (dest.kind !== 'road') {
      const beside = this.resolveBesideFrame(frame, dest);
      if (!query.surfaces.isRoad(beside.x, beside.y)) return beside;
    }
    return (
      findSidewalkSpot(query, frame, dest) ?? findOffRoadSpot(query, frame) ?? this.resolveBesideFrame(frame, dest)
    );
  }

  /**
   * NPC の立ち位置を探すための、路面と障害物の情報を返す。
   * @returns 路面と障害物（路面の情報が無いマップでは null）
   */
  private waitingSpotQuery(): WaitingSpotQuery | null {
    const surfaces = this.port.roadSurfaces;
    if (!surfaces) return null;
    const bounds = resolvePlayableBounds(this.port);
    const margin = bounds?.hasBorder ? 1.5 : 0;
    return {
      surfaces,
      /**
       * プレイ範囲の中で、障害物に当たらない地点か
       * @param x X座標
       * @param y Y座標
       * @returns 立てるなら true
       */
      canStand: (x, y) => isInsidePlayableArea(x, y, bounds, margin) && !this.port.isPointBlocked(x, y, 0.5),
    };
  }

  /**
   * 目的地マーカーの枠のすぐ外（目的地に近い側）の地点を返す。
   * @param frame 枠
   * @param dest 目的地
   * @returns 地点
   */
  private resolveBesideFrame(frame: MissionMarkerFrame, dest: MissionDestinationCandidate): { x: number; y: number } {
    const { x, y, yaw, size } = frame;
    // 車道いっぱいの枠では、目的地の車線がある側の歩道で待たせる（反対側だと車道を渡り切れない）
    const across = (dest.y - y) * Math.cos(yaw) - (dest.x - x) * Math.sin(yaw);
    return resolveSafeSidePosition(this.port, x, y, across < -0.01 ? yaw + Math.PI : yaw, size * 0.5 + 1.2);
  }

  /**
   * ミッションの目的地（マーカー）を設定する。
   * @param mission ミッション状態
   * @param vehicle 対象車両
   * @param dest 目的地
   * @param destZ 目的地の高さ
   */
  private setMissionDestination(
    mission: VehicleMissionState,
    vehicle: VehicleActor,
    dest: MissionDestinationCandidate,
    destZ: number,
  ): void {
    mission.startX = vehicle.x;
    mission.startY = vehicle.y;
    mission.destX = dest.x;
    mission.destY = dest.y;
    mission.destZ = destZ;
    mission.destYaw = dest.yaw;
    mission.destKind = dest.kind;
    mission.marker = this.resolveMarkerFrame(vehicle, dest);
    mission.distanceMeters = Math.hypot(dest.x - vehicle.x, dest.y - vehicle.y);
    mission.phaseElapsedSec = 0;
    mission.hasDestination = true;
  }

  /**
   * タクシー乗客NPCが後部座席に乗り込むまでの更新。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   * @param dt 経過時間（秒）
   */
  private stepTaxiWaitingPassenger(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    const npc = this.findWaitingTaxiPassenger(mission);
    if (!npc) return;

    mission.phaseElapsedSec += dt;
    if (!this.boardNpc(npc, vehicle, mission, dt, true)) return;

    // 乗客乗車完了：目的地を設定・表示する（マーカー脇にNPCは置かない）
    this.seatMissionPassenger(vehicle, npc);
    mission.npcId = null;
    this.assignNextTaxiStop(mission, vehicle);
  }

  /**
   * 乗り込み終えた乗客本人を席に着かせる。定員に達していれば乗せずに通常の市民へ戻す。
   * @param vehicle 対象車両
   * @param npc 乗り込み終えた乗客
   */
  private seatMissionPassenger(vehicle: VehicleActor, npc: NpcPedestrian): void {
    if (seatPassenger(vehicle, npc)) removePedestrian(this.port.pedestrians, npc);
    else this.releaseWaitingNpc(npc.id);
  }

  /**
   * 乗客を降ろす地点を選ぶ。1 チャンク以上離れた地点が無いマップでは、近い地点からも選ぶ。
   * @param vehicle 対象車両
   * @returns 降車地点（候補が無ければ null）
   */
  private pickPassengerDestination(vehicle: VehicleActor): MissionDestinationCandidate | null {
    for (const minDistance of PASSENGER_DESTINATION_MIN_DISTANCES_METERS) {
      const dest = pickMissionDestination(this.port, vehicle.x, vehicle.y, minDistance);
      if (dest) return dest;
    }
    return null;
  }

  /**
   * タクシーの乗客を降ろす地点を選び、降車マーカーを置く。見つからなければ少し待って選び直す。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   */
  private assignTaxiDropoff(mission: VehicleMissionState, vehicle: VehicleActor): void {
    const dest = this.pickPassengerDestination(vehicle);
    if (!dest) {
      this.resetTaxiToIdle(mission, DROPOFF_RETRY_SEC);
      return;
    }

    this.setMissionDestination(mission, vehicle, dest, this.port.getGroundElevationAt(dest.x, dest.y));
    mission.phase = 'driving';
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
  /**
   * 降車フェーズへ遷移し、報酬対象と車両 HP 比率を記録する。
   * @param mission ミッション状態
   * @param vehicle 対象車両
   */
  private enterAlightingPhase(mission: VehicleMissionState, vehicle: VehicleActor): void {
    mission.phase = 'alighting';
    mission.phaseElapsedSec = 0;
    mission.rewardPlayerId = mission.activePlayerId;
    mission.lockedHpRatio = vehicle.maxHp > 0 ? Math.max(0, Math.min(1, vehicle.hp / vehicle.maxHp)) : 0;
  }

  /**
   * タクシー乗客の降車処理を開始する。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   */
  private beginTaxiAlighting(mission: VehicleMissionState, vehicle: VehicleActor): void {
    const [npc] = takePassengers(vehicle, 1);
    this.letPassengerAlight(vehicle, npc, 2.6);
    mission.npcId = npc.id;
    this.enterAlightingPhase(mission, vehicle);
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
    this.walkAlightingNpcAway(npc, dt);

    if (mission.phaseElapsedSec < TAXI_ALIGHT_DURATION_SEC || npc.boarding) return;

    // 降車完了：報酬を付与し、NPCを通常市民へ解放（再乗車不可）、次の乗客待ちへ戻る
    this.releaseAlightedNpc(npc);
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
   * バスミッションの1ティック更新（game_rules_and_master_data §4.7）。
   * - 乗車マーカーは進行方向の最寄りの停留所に置き、そこで停車している間は定員に達するまで市民を乗せ続ける。
   * - 乗客がいる間は降車マーカーも置き、そこで停車するとランダムな人数が降りて報酬が入る。
   * @param mission ミッション状態
   * @param vehicle バス車両
   * @param dt 経過時間（秒）
   */
  private stepBusMission(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    if (mission.phase === 'waiting_passenger') this.stepBusWaitingPassenger(mission, vehicle, dt);
    else if (mission.phase === 'alighting') this.stepBusAlighting(mission, vehicle, dt);
    else this.stepBusCruise(mission, vehicle);
    this.refreshBusTargets(mission, vehicle, dt);
  }

  /**
   * 走行中・待機中のバスの停車を調べ、降車地点なら降車、乗車マーカーの停留所なら乗車を始める。
   * @param mission ミッション状態
   * @param vehicle バス車両
   */
  private stepBusCruise(mission: VehicleMissionState, vehicle: VehicleActor): void {
    if (!mission.activePlayerId || Math.hypot(vehicle.vx, vehicle.vy) > TAXI_STOP_SPEED_MPS) return;
    const canAlight = mission.hasDropoff && vehicle.passengers.length > 0;
    if (canAlight && isAtMissionDestination(mission, vehicle.x, vehicle.y, BUS_STOP_STOP_RADIUS_METERS)) {
      this.beginBusAlighting(mission, vehicle);
      return;
    }
    this.beginBusBoarding(mission, vehicle);
  }

  /**
   * バスの乗車マーカー・降車マーカー・段階を、今の位置と実際の乗客に合わせる。
   * @param mission ミッション状態
   * @param vehicle バス車両
   * @param dt 経過時間（秒）
   */
  private refreshBusTargets(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    const onboard = vehicle.passengers.length;
    mission.passengerCapacity = passengerCapacityOf(vehicle);
    mission.onboardPassengerCount = onboard;
    if (!mission.activePlayerId) return;
    this.refreshBusPickupStop(mission, vehicle, dt);
    // 降車中は、報酬の計算が終わるまで目的地を変えない
    if (mission.phase === 'alighting') return;
    const { phaseElapsedSec } = mission;
    if (onboard > 0) this.ensureBusDropoff(mission, vehicle, dt);
    else this.pointBusToPickupStop(mission, vehicle);
    mission.phaseElapsedSec = phaseElapsedSec;
    if (mission.phase !== 'waiting_passenger') mission.phase = this.resolveBusCruisePhase(mission, vehicle);
  }

  /**
   * 乗り降りしていないバスの段階を返す。空のまま停留所で市民を待っている間と、目的地が無い間は待機とする。
   * @param mission ミッション状態
   * @param vehicle バス車両
   * @returns 段階
   */
  private resolveBusCruisePhase(mission: VehicleMissionState, vehicle: VehicleActor): VehicleMissionPhase {
    if (!mission.hasDestination) return 'idle_taxi';
    const { pickupStop } = mission;
    const hasVisited = pickupStop !== undefined && pickupStop.key === mission.currentBusStopKey;
    const isWaiting = !mission.hasDropoff && hasVisited && this.isAtBusStop(pickupStop, vehicle);
    return isWaiting ? 'idle_taxi' : 'driving';
  }

  /**
   * バスが停留所の停車範囲にいるか。
   * @param stop 停留所
   * @param vehicle バス車両
   * @returns 停車範囲にいれば true
   */
  private isAtBusStop(stop: BusPickupStop, vehicle: VehicleActor): boolean {
    const target = { destX: stop.x, destY: stop.y, destYaw: stop.yaw, marker: stop.marker };
    return isAtMissionDestination(target, vehicle.x, vehicle.y, BUS_STOP_STOP_RADIUS_METERS);
  }

  /**
   * 乗車マーカーの停留所を、進行方向の最寄りの停留所に保つ。
   * 停留所にいる間は変えず、満員なら消す。見つからない間は毎回探し、見つかり次第置く。
   * @param mission ミッション状態
   * @param vehicle バス車両
   * @param dt 経過時間（秒）
   */
  private refreshBusPickupStop(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    if (vehicle.passengers.length >= passengerCapacityOf(vehicle)) {
      mission.pickupStop = undefined;
      return;
    }
    const current = mission.pickupStop;
    if (current && this.isAtBusStop(current, vehicle)) return;
    mission.pickupSearchSec = Math.max(0, (mission.pickupSearchSec ?? 0) - dt);
    if (current && mission.pickupSearchSec > 0 && this.isBusStopAhead(current, vehicle)) return;
    mission.pickupSearchSec = BUS_PICKUP_SEARCH_INTERVAL_SEC;
    const stop = this.findPickupBusStop(vehicle);
    if (stop && this.busStopKey(stop) === current?.key) return;
    mission.pickupStop = stop ? this.toPickupStop(vehicle, stop) : undefined;
  }

  /**
   * 停留所が進行方向の前方にあり、同じ向きか。
   * @param stop 停留所
   * @param vehicle バス車両
   * @returns 前方なら true
   */
  private isBusStopAhead(stop: BusPickupStop, vehicle: VehicleActor): boolean {
    const dirX = Math.cos(vehicle.angle);
    const dirY = Math.sin(vehicle.angle);
    if (Math.cos(stop.yaw) * dirX + Math.sin(stop.yaw) * dirY < BUS_SAME_DIR_COS_MIN) return false;
    return (stop.x - vehicle.x) * dirX + (stop.y - vehicle.y) * dirY >= 0;
  }

  /**
   * 乗車マーカーを置く停留所を探す。今いる停留所を優先し、無ければ進行方向の最寄りの停留所を選ぶ。
   * @param vehicle バス車両
   * @returns 停留所（無ければ null）
   */
  private findPickupBusStop(vehicle: VehicleActor): BusStopPlacement | null {
    const here = this.findNearbyBusStop(vehicle.x, vehicle.y);
    if (here && this.isSameDirectionBusStop(here, Math.cos(vehicle.angle), Math.sin(vehicle.angle))) return here;
    return this.findNextBusStopByFilter(vehicle, () => true, 0);
  }

  /**
   * 停留所を、乗車マーカーを置く形にする。
   * @param vehicle バス車両
   * @param stop 停留所
   * @returns 乗車マーカーの停留所
   */
  private toPickupStop(vehicle: VehicleActor, stop: BusStopPlacement): BusPickupStop {
    const dest = busStopDestination(stop);
    return {
      key: this.busStopKey(stop),
      x: dest.x,
      y: dest.y,
      z: this.port.getGroundElevationAt(dest.x, dest.y),
      yaw: dest.yaw,
      marker: this.resolveMarkerFrame(vehicle, dest),
    };
  }

  /**
   * 空のバスの目的地を、乗車マーカーの停留所に合わせる。
   * @param mission ミッション状態
   * @param vehicle バス車両
   */
  private pointBusToPickupStop(mission: VehicleMissionState, vehicle: VehicleActor): void {
    const stop = mission.pickupStop;
    mission.hasDropoff = false;
    if (!stop) {
      mission.hasDestination = false;
      return;
    }
    if (mission.hasDestination && mission.destX === stop.x && mission.destY === stop.y) return;
    this.setMissionDestination(mission, vehicle, { x: stop.x, y: stop.y, yaw: stop.yaw, kind: 'road' }, stop.z);
  }

  /**
   * 乗客のいるバスの降車地点を決める。進行方向の次の停留所、無ければ最寄りの別の停留所、それも無ければ道路などから選ぶ。
   * @param mission ミッション状態
   * @param vehicle バス車両
   * @param dt 経過時間（秒）
   */
  private ensureBusDropoff(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    if (mission.hasDropoff) return;
    mission.dropoffRetrySec = Math.max(0, (mission.dropoffRetrySec ?? 0) - dt);
    // 空のときの目的地（乗車マーカー）を、降車地点として見せない
    mission.hasDestination = false;
    if (mission.dropoffRetrySec > 0) return;
    const stop =
      this.pickNextBusStop(vehicle, mission.currentBusStopKey, mission.recentBusStopKeys) ??
      this.findNearestOtherBusStop(vehicle, mission.currentBusStopKey);
    const dest = stop ? busStopDestination(stop) : this.pickPassengerDestination(vehicle);
    if (!dest) {
      mission.dropoffRetrySec = DROPOFF_RETRY_SEC;
      return;
    }
    this.setMissionDestination(mission, vehicle, dest, this.port.getGroundElevationAt(dest.x, dest.y));
    mission.hasDropoff = true;
    mission.rewardPlayerId = mission.activePlayerId;
    this.pushEvent('started', mission);
  }

  /**
   * 向きを問わず、今の停留所以外で最も近い停留所を探す（終点で折り返すときの降車地点に使う）。
   * @param vehicle バス車両
   * @param excludeKey 除外する停留所キー
   * @returns 停留所（無ければ null）
   */
  private findNearestOtherBusStop(vehicle: VehicleActor, excludeKey: string | undefined): BusStopPlacement | null {
    const bounds = resolvePlayableBounds(this.port);
    const margin = bounds?.hasBorder ? MISSION_BOUNDARY_MARGIN_METERS : 0;
    let best: { stop: BusStopPlacement; dist: number } | null = null;
    for (const stop of this.getBusStops()) {
      const dist = Math.hypot(stop.bayCenterX - vehicle.x, stop.bayCenterY - vehicle.y);
      if (dist < BUS_NEXT_STOP_MIN_DIST_METERS || this.busStopKey(stop) === excludeKey) continue;
      if (!isInsidePlayableArea(stop.bayCenterX, stop.bayCenterY, bounds, margin)) continue;
      best = this.pickCloserBusStop(best, stop, dist);
    }
    return best?.stop ?? null;
  }

  /**
   * マップ上のバス停一覧をキャッシュ付きで取得する。
   * @returns バス停配置リスト
   */
  private getBusStops(): BusStopPlacement[] {
    if (!this.port.project) return [];
    if (this.cachedBusStopsProject !== this.port.project) {
      this.cachedBusStopsProject = this.port.project;
      this.cachedBusStops = planBusStops(this.port.project, (x, y) => this.port.getGroundElevationAt(x, y));
    }
    return this.cachedBusStops;
  }

  /**
   * バス停の一意キーを返す。
   * @param stop バス停
   * @returns キー文字列
   */
  private busStopKey(stop: BusStopPlacement): string {
    return `${stop.edgeId}:${stop.dir}:${Math.round(stop.zoneCenterS)}`;
  }

  /**
   * 指定座標から停車判定半径内にある最寄りのバス停を探す。
   * @param x X座標
   * @param y Y座標
   * @returns 最寄りバス停（無ければ null）
   */
  private findNearbyBusStop(x: number, y: number): BusStopPlacement | null {
    let best: BusStopPlacement | null = null;
    let bestDistSq = BUS_STOP_STOP_RADIUS_METERS * BUS_STOP_STOP_RADIUS_METERS;
    for (const stop of this.getBusStops()) {
      const dx = stop.bayCenterX - x;
      const dy = stop.bayCenterY - y;
      const d2 = dx * dx + dy * dy;
      if (d2 <= bestDistSq) {
        bestDistSq = d2;
        best = stop;
      }
    }
    return best;
  }

  /**
   * 終了・キャンセルされたミッションに紐づく単一／複数NPCを後始末する。
   * @param mission 対象ミッション
   * @param reason 終了理由
   */
  private cleanupMissionNpcs(mission: VehicleMissionState, reason: 'npc_dead' | 'cancelled'): void {
    const ids = new Set<string>(mission.passengerNpcIds ?? []);
    if (mission.npcId) ids.add(mission.npcId);
    for (const id of ids) {
      if (reason === 'cancelled') this.removeNpcById(id);
      else this.releaseNpcMissionOwner(id);
    }
  }

  /**
   * バス停が進行方向と同じ向きかつ前方候補として適切か判定する。
   * @param dx 相対X
   * @param dy 相対Y
   * @param dist 距離 [m]
   * @param dirX 進行方向X
   * @param dirY 進行方向Y
   * @returns 前方候補なら true
   */
  private isForwardBusStopCandidate(dx: number, dy: number, dist: number, dirX: number, dirY: number): boolean {
    const dot = (dx * dirX + dy * dirY) / dist;
    return dot >= 0.25 && dist <= BUS_NEXT_STOP_MAX_DIST_METERS;
  }

  /**
   * バス停の向きが車両の進行方向と同じ向きかを判定する。
   * @param stop 停留所
   * @param dirX 車両進行方向X
   * @param dirY 車両進行方向Y
   * @returns 同じ進行方向の停留所なら true
   */
  private isSameDirectionBusStop(stop: BusStopPlacement, dirX: number, dirY: number): boolean {
    return Math.cos(stop.headingRad) * dirX + Math.sin(stop.headingRad) * dirY >= BUS_SAME_DIR_COS_MIN;
  }

  /**
   * 距離が短ければ最良候補を差し替える。
   * @param current 現在の最良候補
   * @param stop 候補バス停
   * @param dist 候補までの距離 [m]
   * @returns 更新後の最良候補
   */
  private pickCloserBusStop(
    current: { stop: BusStopPlacement; dist: number } | null,
    stop: BusStopPlacement,
    dist: number,
  ): { stop: BusStopPlacement; dist: number } {
    return !current || dist < current.dist ? { stop, dist } : current;
  }

  /**
   * 巡回した停留所キーを直近履歴へ追加する（重複は末尾へ移動し、上限件数を維持する）。
   * @param mission ミッション状態
   * @param key 停留所キー
   */
  private recordRecentBusStop(mission: VehicleMissionState, key: string): void {
    const history = (mission.recentBusStopKeys ?? []).filter((k) => k !== key);
    history.push(key);
    // 末尾（新しい側）から上限件数だけ残す（ループを使わず件数を確定させる）
    mission.recentBusStopKeys = history.slice(-BUS_RECENT_STOP_COOLDOWN_COUNT);
    mission.currentBusStopKey = key;
  }

  /**
   * 進行方向の次の停留所を選定する（直近巡回済みの停留所を除外し、同じ進行方向かつ前方優先で選ぶ）。
   * すべての停留所が履歴に入って候補が無い場合のみ、現在停留所だけ除外してフォールバックする。
   * @param vehicle バス車両
   * @param excludeKey 除外する現在停留所キー（無ければ undefined）
   * @param recentKeys 直近巡回済み停留所キー配列（無ければ undefined）
   * @returns 次の停留所（無ければ null）
   */
  private pickNextBusStop(
    vehicle: VehicleActor,
    excludeKey: string | undefined,
    recentKeys: readonly string[] | undefined,
  ): BusStopPlacement | null {
    const recentSet = new Set(recentKeys);
    const nonRecent = this.findNextBusStopByFilter(
      vehicle,
      (key) => key !== excludeKey && !recentSet.has(key),
      BUS_NEXT_STOP_MIN_DIST_METERS,
    );
    if (nonRecent) return nonRecent;
    return this.findNextBusStopByFilter(vehicle, (key) => key !== excludeKey, BUS_NEXT_STOP_MIN_DIST_METERS);
  }

  /**
   * 同じ進行方向と判定済みのバス停が、同じ車線かつ進行方向前方に位置するかを判定する。
   * @param stop 停留所（呼び出し側で isSameDirectionBusStop を満たしたもの）
   * @param vehicle バス車両
   * @param dirX 車両進行方向X
   * @param dirY 車両進行方向Y
   * @returns 同じ車線の進行方向停留所なら true
   */
  private isSameLaneForwardBusStop(stop: BusStopPlacement, vehicle: VehicleActor, dirX: number, dirY: number): boolean {
    const dx = stop.bayCenterX - vehicle.x;
    const dy = stop.bayCenterY - vehicle.y;
    const forward = dx * dirX + dy * dirY;
    if (forward < 0) return false;
    const lateral = Math.abs(-dy * dirX + dx * dirY);
    return lateral <= BUS_SAME_LANE_MAX_LATERAL_METERS;
  }

  /**
   * 指定キーフィルタを満たす同じ車線・進行方向の停留所の中から最も近い停留所を探す。
   * @param vehicle バス車両
   * @param allowKey 停留所キー許可述語
   * @param minDist 最小距離 [m]
   * @returns 次の停留所（無ければ null）
   */
  private findNextBusStopByFilter(
    vehicle: VehicleActor,
    allowKey: (key: string) => boolean,
    minDist: number,
  ): BusStopPlacement | null {
    const bounds = resolvePlayableBounds(this.port);
    const margin = bounds?.hasBorder ? MISSION_BOUNDARY_MARGIN_METERS : 0;
    const dirX = Math.cos(vehicle.angle);
    const dirY = Math.sin(vehicle.angle);
    let bestSameLane: { stop: BusStopPlacement; dist: number } | null = null;
    let bestSameDir: { stop: BusStopPlacement; dist: number } | null = null;

    for (const stop of this.getBusStops()) {
      const isValid =
        allowKey(this.busStopKey(stop)) &&
        this.isSameDirectionBusStop(stop, dirX, dirY) &&
        isInsidePlayableArea(stop.bayCenterX, stop.bayCenterY, bounds, margin);
      if (!isValid) continue;
      const dx = stop.bayCenterX - vehicle.x;
      const dy = stop.bayCenterY - vehicle.y;
      const dist = Math.hypot(dx, dy);
      if (dist < minDist) continue;
      if (this.isSameLaneForwardBusStop(stop, vehicle, dirX, dirY)) {
        bestSameLane = this.pickCloserBusStop(bestSameLane, stop, dist);
      } else if (this.isForwardBusStopCandidate(dx, dy, dist, dirX, dirY)) {
        bestSameDir = this.pickCloserBusStop(bestSameDir, stop, dist);
      }
    }
    return bestSameLane?.stop ?? bestSameDir?.stop ?? null;
  }

  /**
   * 歩行NPCがバスへ乗車可能かどうかを判定する。
   * @param ped 対象歩行NPC
   * @param vehicle バス車両
   * @param maxSq 探索半径の2乗
   * @returns 乗車可能なら true
   */
  private isEligibleBusPassenger(ped: NpcPedestrian, vehicle: VehicleActor, maxSq: number): boolean {
    if (!ped.alive || ped.state === 'dead' || ped.role !== 'civilian') return false;
    if (ped.missionOwnerId || ped.noTaxiBoarding || this.alightedTaxiNpcIds.has(ped.id)) return false;
    const dx = ped.x - vehicle.x;
    const dy = ped.y - vehicle.y;
    return dx * dx + dy * dy <= maxSq;
  }

  /**
   * 乗車マーカーの停留所で停車していれば、付近にいる市民を定員の範囲で乗車待ちにする（新しい市民は出さない）。
   * 付近に乗れる市民がいなければ、そのまま待つ。
   * @param mission ミッション状態
   * @param vehicle バス車両
   */
  private beginBusBoarding(mission: VehicleMissionState, vehicle: VehicleActor): void {
    const stop = mission.pickupStop;
    if (!stop || !this.isAtBusStop(stop, vehicle)) return;
    this.recordRecentBusStop(mission, stop.key);

    const limit = Math.min(BUS_BOARDING_MAX_COUNT, passengerRoomOf(vehicle, this.port.pedestrians));
    const maxSq = BUS_NEARBY_NPC_RADIUS_METERS * BUS_NEARBY_NPC_RADIUS_METERS;
    const boarders = this.port.pedestrians
      .filter((ped) => this.isEligibleBusPassenger(ped, vehicle, maxSq))
      .slice(0, limit);
    if (boarders.length === 0) return;

    for (const ped of boarders) ped.missionOwnerId = vehicle.id;
    mission.passengerNpcIds = boarders.map((ped) => ped.id);
    mission.npcId = boarders[0].id;
    mission.phase = 'waiting_passenger';
    mission.phaseElapsedSec = 0;
  }

  /**
   * バス乗車待ちの複数NPCを後部座席へ歩かせ、全員の乗車が済んだら走行へ戻す。
   * @param mission ミッション状態
   * @param vehicle バス車両
   * @param dt 経過時間（秒）
   */
  private stepBusWaitingPassenger(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    mission.phaseElapsedSec += dt;
    const remaining: string[] = [];
    for (const id of mission.passengerNpcIds ?? []) {
      const npc = this.findNpcById(id);
      if (!npc?.alive || npc.state === 'dead') continue;
      if (this.boardNpc(npc, vehicle, mission, dt, true)) this.seatMissionPassenger(vehicle, npc);
      else remaining.push(id);
    }
    mission.passengerNpcIds = remaining;
    if (remaining.length > 0) return;

    mission.npcId = null;
    mission.phase = 'driving';
    const count = vehicle.passengers.length;
    if (count > 0 && mission.activePlayerId) {
      this.pushNotice(mission.activePlayerId, 'pickup', `乗客${count}人乗車！次の停留所へ向かえ！`);
    }
  }

  /**
   * 降車地点に停車したバスから、乗っている乗客のうちランダムな人数を降ろし始める。
   * @param mission ミッション状態
   * @param vehicle バス車両
   */
  private beginBusAlighting(mission: VehicleMissionState, vehicle: VehicleActor): void {
    const stop = this.findNearbyBusStop(mission.destX, mission.destY);
    if (stop) this.recordRecentBusStop(mission, this.busStopKey(stop));

    const alightCount = 1 + Math.floor(this.port.random.next() * vehicle.passengers.length);
    // 人数が多いほど間隔を詰め、停車時間が延びすぎないようにする
    const intervalSec = Math.min(MISSION_NPC_BOARD_INTERVAL_SEC, TAXI_ALIGHT_DURATION_SEC / alightCount);
    const leaving = takePassengers(vehicle, alightCount);
    leaving.forEach((npc, i) => this.letPassengerAlight(vehicle, npc, 2.8 + i * 0.55, i * intervalSec));

    mission.passengerNpcIds = leaving.map((npc) => npc.id);
    mission.npcId = mission.passengerNpcIds[0] ?? null;
    mission.alightCount = leaving.length;
    this.enterAlightingPhase(mission, vehicle);
  }

  /**
   * バス降車完了時に降車人数に応じた報酬を付与し、同じ停留所で新たなNPCを乗車させる。
   * @param mission ミッション状態
   * @param vehicle バス車両
   * @param dt 経過時間（秒）
   */
  private stepBusAlighting(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    mission.phaseElapsedSec += dt;
    const exitIds = mission.passengerNpcIds ?? [];
    let isExiting = false;
    for (const id of exitIds) {
      const npc = this.findNpcById(id);
      if (!npc?.alive || npc.state === 'dead') continue;
      isExiting ||= npc.boarding !== null;
      this.walkAlightingNpcAway(npc, dt);
    }
    if (mission.phaseElapsedSec < TAXI_ALIGHT_DURATION_SEC || isExiting) return;

    for (const id of exitIds) {
      const npc = this.findNpcById(id);
      if (npc) this.releaseAlightedNpc(npc);
    }

    const alightCount = Math.max(1, mission.alightCount ?? exitIds.length);
    const rewardPlayerId = mission.rewardPlayerId ?? mission.activePlayerId ?? mission.ownerId;
    this.grantReward(rewardPlayerId, mission, vehicle, `${alightCount}人降車完了！`, alightCount);

    mission.npcId = null;
    mission.passengerNpcIds = [];
    mission.hasDropoff = false;
    mission.hasDestination = false;
    mission.lockedHpRatio = null;
    mission.alightCount = 0;
    mission.phase = 'driving';

    // 降車完了後、同じ停留所で付近にいる新たなNPCを乗車させる（不在時はスポーンしない）
    if (mission.activePlayerId) this.beginBusBoarding(mission, vehicle);
  }

  /**
   * ADトラックの通過判定と次チェックポイント生成。
   * @param mission ミッション状態
   * @param vehicle ADトラック車両
   */
  private stepAdTruckMission(mission: VehicleMissionState, vehicle: VehicleActor): void {
    if (!mission.activePlayerId) return;
    if (!isAtMissionDestination(mission, vehicle.x, vehicle.y, ADTRUCK_PASS_RADIUS_METERS)) return;

    this.grantReward(mission.activePlayerId, mission, vehicle, '宣伝通過！');
    mission.checkpointsCleared += 1;

    const next = pickForwardRoadDestination(this.port, vehicle.x, vehicle.y, vehicle.angle);
    if (!next) {
      this.activeMissions.delete(mission.vehicleId);
      return;
    }
    mission.id = this.port.nextEntityId('mission');
    this.setMissionDestination(mission, vehicle, next, this.port.getGroundElevationAt(next.x, next.y));
    this.pushEvent('started', mission);
  }

  /**
   * NPCを車両のそばまで歩かせ、扉を開けて乗り込ませる。先に乗り込み中のNPCがいれば少しずつ遅らせて順に乗せる。
   * @param npc 乗り込むNPC
   * @param vehicle 対象車両
   * @param mission ミッション状態
   * @param dt 経過時間（秒）
   * @param asPassenger 乗客として乗るか（false なら運転席）
   * @returns 乗り終えたら true（たどり着けないまま時間切れになった場合も乗ったものとして扱う）
   */
  private boardNpc(
    npc: NpcPedestrian,
    vehicle: VehicleActor,
    mission: VehicleMissionState,
    dt: number,
    asPassenger: boolean,
  ): boolean {
    if (npc.boarding) return stepBoarding(this.port, npc, dt) === 'seated';
    if (mission.phaseElapsedSec >= MISSION_NPC_BOARD_TIMEOUT_SEC) return true;
    const near = vehicleObbSurfaceDist(npc.x, npc.y, vehicle) <= MISSION_NPC_BOARD_SURFACE_DISTANCE;
    if (!near && !this.walkNpcToward(npc, vehicle.x, vehicle.y, dt, MISSION_NPC_BOARD_DISTANCE)) return false;
    const ahead = this.port.pedestrians.filter((p) => p.boarding?.vehicleId === vehicle.id).length;
    const delaySec = ahead * MISSION_NPC_BOARD_INTERVAL_SEC;
    return !beginEnter(this.port, npc, vehicle, { asPassenger, side: asPassenger ? -1 : 1, delaySec });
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
   * @param passengerCountMultiplier 降車人数に応じた報酬倍率（バス以外は 1）
   */
  private grantReward(
    playerId: string,
    mission: VehicleMissionState,
    vehicle: VehicleActor,
    label: string,
    passengerCountMultiplier = 1,
  ): void {
    const hpRatio =
      mission.lockedHpRatio ?? (vehicle.maxHp > 0 ? Math.max(0, Math.min(1, vehicle.hp / vehicle.maxHp)) : 0);
    const baseReward = computeVehicleMissionReward({
      category: mission.vehicleCategory,
      vehicleHpRatio: hpRatio,
      distanceMeters: mission.distanceMeters,
    });
    const mul = Math.max(1, Math.floor(passengerCountMultiplier));
    const reward = Math.max(100, Math.round((baseReward * mul) / 10) * 10);
    this.port.addActionPoints(playerId, reward);
    this.port.recentScorePopups.push({
      x: mission.destX,
      y: mission.destY,
      z: mission.destZ + 1.2,
      amount: reward,
      category: 'mission_complete',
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
