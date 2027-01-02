import { TileType } from '../../../../../map/MapData';
import { SPAWN_MIN_DIST } from '../../../config/npcConfig';
import { VEHICLES } from '../../../constants';
import type { VehicleCategory } from '../../../GameTypes';
import { steerNpcByFrontWheel } from '../../../systems/vehicle/FrontWheelSteering';
import type { VehicleActor } from '../../../VehicleActor';
import type { INpcVehicleManager, IWorldState } from '../../../WorldTypes';
import type { NpcDriverRole } from '../../NpcTypes';
import { isRestrictedRoadArea } from '../../police/PoliceDispatchSystem';
import { angleDiff, isTunnelBlockedForVehicle } from '../../RoadNavigation';

/** このファイルの処理がワールドに求めるもの（直接使う項目） */
export type TrafficSteeringWorld = Pick<IWorldState, 'getTileAtWorld' | 'isPointBlocked' | 'map'>;

/** 車両カテゴリごとの既定 AI ドライバーロール */
export const CATEGORY_DEFAULT_DRIVER_ROLE: Partial<Record<VehicleCategory, NpcDriverRole>> = {
  police: 'police',
  swat: 'swat',
  agent_car: 'agent',
  ambulance: 'paramedic',
  firetruck: 'firefighter',
  bus: 'bus_driver',
  taxi: 'taxi_driver',
  tv_van: 'tv_crew',
  hansya_car: 'hansya',
};

/** 警察・治安維持ロール集合 */
export const POLICE_DRIVER_ROLES = new Set<NpcDriverRole>(['police', 'swat', 'agent', 'military']);

/** 警察・治安維持車両カテゴリ集合 */
export const POLICE_VEHICLE_CATEGORIES = new Set<VehicleCategory>(['police', 'swat', 'agent_car']);

/** 危険イベント時にパニック反応する一般ドライバーロール集合 */
export const CIVILIAN_PANIC_DRIVER_ROLES = new Set<NpcDriverRole>(['civilian', 'taxi_driver', 'tv_crew', 'bus_driver']);

/**
 * 1フレーム分の X 座標ソート済みアクターキャッシュ
 */
export interface TrafficFrameCaches {
  readonly sirenVehiclesBuf: VehicleActor[];
  readonly sortedVehiclesBuf: VehicleActor[];
  readonly sortedPedsBuf: Array<INpcVehicleManager['pedestrians'][number]>;
  frameCachesReady: boolean;
}

/**
 * 車両の実効最高速度を取得する
 * @param v - 対象車両エンティティ
 * @returns 実効最高速度
 */
export function getEffectiveMaxSpeed(v: VehicleActor): number {
  const spec = VEHICLES[v.category];
  let maxSpd = spec.maxSpeed;
  if (v.isNpc && v.aiDriver) {
    if (spec.aiMaxSpeed !== undefined) {
      maxSpd = spec.aiMaxSpeed;
    }
    if (v.aiDriver.maxDriveSpeed !== null) {
      maxSpd = Math.min(maxSpd, v.aiDriver.maxDriveSpeed);
    }
    if (!v.aiDriver.aggression && v.aiDriver.state === 'patrol') {
      maxSpd = Math.min(maxSpd, 14);
    }
  }
  return maxSpd;
}

/**
 * AI操舵による車両旋回と前進駆動
 * @param v - 対象車両エンティティ
 * @param desiredAngle - 目標進行方向角（ラジアン）
 * @param speed - 目標走行速度
 * @param dt - 経過時間（秒）
 * @param turnBoost - 旋回速度倍率
 * @param fastGain - 追跡・緊急操舵用の高ゲイン追従を有効にするか
 */
export function steerTowards(
  v: VehicleActor,
  desiredAngle: number,
  speed: number,
  dt: number,
  turnBoost = 1.4,
  fastGain = true,
): void {
  const diff = angleDiff(desiredAngle, v.angle);
  const maxTurn = VEHICLES[v.category].turnRate * turnBoost * dt;
  const rawStep = fastGain ? diff * 3.0 : diff;
  steerNpcByFrontWheel(v, Math.max(-maxTurn, Math.min(maxTurn, rawStep)), speed, dt);
  v.braking = false;
  v.throttleActive = true;
  v.vx = Math.cos(v.angle) * speed;
  v.vy = Math.sin(v.angle) * speed;
}

/**
 * 車両への減速ブレーキ適用
 * @param v - 対象車両エンティティ
 * @param dt - 経過時間（秒）
 */
export function applyBrakingStop(v: VehicleActor, dt: number): void {
  v.braking = true;
  v.throttleActive = false;
  v.vx *= Math.max(0, 1 - 10 * dt);
  v.vy *= Math.max(0, 1 - 10 * dt);
  if (Math.hypot(v.vx, v.vy) < 0.25) {
    v.vx = 0;
    v.vy = 0;
  }
}

/**
 * car_thief 暴走中であり車道付随の歩道・反対車線走行が許可されているか判定する
 * @param v - 対象車両
 * @returns 許可されている場合は true
 */
export function canCarThiefUseSidewalk(v: VehicleActor): boolean {
  return v.aiDriver?.role === 'car_thief' && v.aiDriver.state === 'panic_drive';
}

/**
 * 指定座標が道路上の静的障害物（建物・歩道・進入禁止・トンネル遮断）により走行不可か判定する
 * 歩道は救急車が車道から乗り上げる場合だけ走行不可（暴走中の car_thief を含め、他の車両は歩道を走れる）
 * @param world - ワールド状態
 * @param v - 対象車両
 * @param px - ワールド X
 * @param py - ワールド Y
 * @returns 走行不可なら true
 */
export function isStaticRoadBlockedAt(world: TrafficSteeringWorld, v: VehicleActor, px: number, py: number): boolean {
  if (world.isPointBlocked(px, py, 0.9)) return true;
  if (isTunnelBlockedForVehicle(world.map, px, py, v.category)) return true;
  const tile = world.getTileAtWorld(px, py);
  if (v.category === 'ambulance' && (tile === TileType.SIDEWALK || tile === TileType.PARK)) {
    const curTile = world.getTileAtWorld(v.x, v.y);
    if (curTile !== TileType.SIDEWALK && curTile !== TileType.PARK) {
      return true;
    }
  }
  return isRestrictedRoadArea(world.map, px, py);
}

/**
 * アンカー周辺のランダムなタイル座標を選択する
 * @param world - ワールド状態
 * @param anchor - 基準座標
 * @param anchor.x - 基準X座標
 * @param anchor.y - 基準Y座標
 * @param seed - 乱数シード
 * @param attempt - 試行回数
 * @param angleMul - 角度算出用乗数
 * @param distMulSeed - シード側の距離乗数
 * @param distMulAttempt - 試行回数側の距離乗数
 * @param maxDist - 最大スポーン距離
 * @returns タイル座標および配列インデックス（マップ端除外時は null）
 */
export function pickRandomTileAroundAnchor(
  world: TrafficSteeringWorld,
  anchor: { x: number; y: number },
  seed: number,
  attempt: number,
  angleMul: number,
  distMulSeed: number,
  distMulAttempt: number,
  maxDist: number,
): { tx: number; ty: number; idx: number } | null {
  const { map } = world;
  const a = (seed * angleMul) % (Math.PI * 2);
  const dist = SPAWN_MIN_DIST + ((seed * distMulSeed + attempt * distMulAttempt) % (maxDist - SPAWN_MIN_DIST));
  const wx = anchor.x + Math.cos(a) * dist;
  const wy = anchor.y + Math.sin(a) * dist;
  const tx = Math.floor(wx / map.tileSize);
  const ty = Math.floor(wy / map.tileSize);
  if (tx < 3 || ty < 3 || tx >= map.width - 3 || ty >= map.height - 3) return null;
  return { tx, ty, idx: ty * map.width + tx };
}
