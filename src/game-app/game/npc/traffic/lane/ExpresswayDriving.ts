import { vectorLength } from '../../../../../domain/math/scalar';
import { type LaneHit, type LaneNetwork, type LanePath, projectOnLane } from '../../../../../domain/road/laneNetwork';
import { VEHICLES } from '../../../constants';
import type { VehicleCategory } from '../../../GameTypes';
import { isAboveStreet } from '../../../systems/vehicle/VehicleLevels';
import type { VehicleActor } from '../../../VehicleActor';
import type { IWorldState } from '../../../WorldTypes';

/**
 * 高速道路（高架）を走る一般車の決まり（npc_vehicle_ai.md §7.7）
 */

/** 高速道路の巡航速度・逃げる車の速度 [m/s] */
const CRUISE_SPEED = 18;
const PANIC_SPEED = 22;
/** 取付道路の低い所（地面からの高さ [m] まで）で落とす速度 [m/s] */
const RAMP_FOOT_LIFT = 5;
const RAMP_FOOT_SPEED = 11;
/** 合流点の何 m 手前から順番を決めるか */
const MERGE_ZONE = 45;
/** 合流で前に入る車との車間 [m] */
const MERGE_GAP = 3;

type DrivingWorld = Pick<IWorldState, 'expresswayLanes' | 'laneNetwork' | 'getGroundElevationAt'>;

/**
 * 一般車の走行に使う車線網（高速道路のあるマップでは、一般道と出入口でつないだもの）
 * @param world ワールド
 * @returns 車線網（無ければ null）
 */
export function drivingNetwork(world: DrivingWorld): LaneNetwork | null {
  return world.expresswayLanes?.driving ?? world.laneNetwork;
}

/**
 * 高速道路の車線・接続路を走っている車か
 * @param world ワールド
 * @param v 車両
 * @returns 走っていれば true
 */
export function isDrivingExpressway(world: DrivingWorld, v: VehicleActor): boolean {
  const id = v.aiDriver?.laneId;
  return Boolean(id && world.expresswayLanes?.deck.paths.has(id));
}

/**
 * 高速道路の上にいる車か（車線から外れて止まっている車も含む）
 * @param world ワールド
 * @param v 車両
 * @returns 高速道路の上なら true
 */
export function isOnExpressway(world: DrivingWorld, v: VehicleActor): boolean {
  if (!world.expresswayLanes) return false;
  return isDrivingExpressway(world, v) || isAboveStreet(world, v);
}

/**
 * 高速道路に入れる一般車か（路肩を走る乗り物・路線バス・荷台を引く車・緊急車両は入らない）
 * @param category 車種
 * @returns 入れるなら true
 */
export function canUseExpressway(category: VehicleCategory): boolean {
  const spec = VEHICLES[category];
  if (spec.keepLeftEdge || spec.trailer || spec.isTrailer || spec.isLawEnforcement) return false;
  return spec.trafficBucket === 'good_car' || spec.trafficBucket === 'bad_car';
}

/**
 * 高速道路での目標の速度（街へ下りる手前では落とす）
 * @param world ワールド
 * @param v 車両
 * @returns 速度 [m/s]
 */
export function expresswaySpeed(world: DrivingWorld, v: VehicleActor): number {
  const { maxSpeed, aiMaxSpeed } = VEHICLES[v.category];
  if (v.z - world.getGroundElevationAt(v.x, v.y) < RAMP_FOOT_LIFT) return RAMP_FOOT_SPEED;
  return Math.min(aiMaxSpeed ?? maxSpeed, v.aiDriver?.aggression ? PANIC_SPEED : CRUISE_SPEED);
}

/**
 * 車のいる段の、最寄りの車線
 * @param world ワールド
 * @param net 走行に使う車線網
 * @param v 車両
 * @returns 最寄りの車線（無ければ null）
 */
export function nearestDrivingLane(world: DrivingWorld, net: LaneNetwork, v: VehicleActor): LaneHit | null {
  const express = world.expresswayLanes;
  if (express && isAboveStreet(world, v)) return express.deck.nearestLane(v.x, v.y, v.angle, true);
  const hit = net.nearestLane(v.x, v.y, v.angle);
  // 入口へ進める車線は、一般道の車線網とは別の写しになっている
  return hit && { ...hit, path: net.paths.get(hit.path.id) ?? hit.path };
}

/**
 * 合流点までの残りが自分より短い（先に入る）車か
 * @param other 相手の残り [m]
 * @param otherId 相手の ID
 * @param mine 自分の残り [m]
 * @param myId 自分の ID
 * @returns 相手が先なら true
 */
function goesFirst(other: number, otherId: string, mine: number, myId: string): boolean {
  return other < mine || (other === mine && otherId < myId);
}

/**
 * 合流で、先に入る車の後ろへ付く速度（1 台ずつ順番に入る）
 * @param v 車両
 * @param net 走行に使う車線網
 * @param path 走っている経路
 * @param s 経路上の位置 [m]
 * @param vehicles 車両
 * @returns 速度の上限 [m/s]
 */
export function mergeYieldSpeed(
  v: VehicleActor,
  net: LaneNetwork,
  path: LanePath,
  s: number,
  vehicles: Iterable<VehicleActor>,
): number {
  const remaining = path.length - s;
  if (!path.mergeIds || remaining > MERGE_ZONE) return Infinity;
  let limit = Infinity;
  for (const other of vehicles) {
    const otherPath =
      other.aiDriver?.laneId && path.mergeIds.includes(other.aiDriver.laneId)
        ? net.paths.get(other.aiDriver.laneId)
        : undefined;
    if (!otherPath || other === v || other.exploded) continue;
    const otherRemaining = otherPath.length - projectOnLane(otherPath, other.x, other.y).s;
    if (!goesFirst(otherRemaining, other.id, remaining, v.id)) continue;
    const halves = (VEHICLES[v.category].lengthMeters + VEHICLES[other.category].lengthMeters) / 2;
    const gap = remaining - otherRemaining - halves - MERGE_GAP;
    limit = Math.min(limit, Math.max(0, vectorLength(other.vx, other.vy) + gap));
  }
  return limit;
}
