import { vectorLength } from '../../../../../domain/math/scalar';
import { findLowerBoundX } from '../../../../../domain/math/sortedSearch';
import { type LaneNetwork, type LanePath, lanePointAt } from '../../../../../domain/road/laneNetwork';
import { VEHICLES } from '../../../constants';
import { isOtherLevel } from '../../../systems/vehicle/VehicleLevels';
import type { VehicleActor } from '../../../VehicleActor';

/**
 * 右折時の対向直進車両優先（npc_vehicle_ai.md §7.4）
 * 右折接続路を走る通常 NPC 車両が、反対車線から交差点へ接近・通過する直進/左折車両を優先して
 * 交差点内の右折待機位置で減速・停止するための判定と目標速度を提供する。
 */

/** 右折接続路上の待機停止位置の割合（接続路長に対する比率） */
const YIELD_POS_RATIO = 0.35;
/** 待機位置をこの距離以上越えていれば対向車線横断中とみなし抜け切る [m] */
const COMMIT_PAST_YIELD = 1.5;
/** 待機位置の手前の余裕 [m] */
const YIELD_STOP_MARGIN = 0.5;
/** 減速度 [m/s²] */
const YIELD_DECEL = 9;
/** 交差予定点（接続路長に対する比率） */
const CROSS_POINT_RATIO = 0.55;
/** 対向直進車を探索する、交差予定点からの X・Y それぞれの範囲 [m]（前方 30m・横 12m の範囲を必ず含む） */
const ONCOMING_SCAN_RADIUS = 34;
/** 対向向きとみなす角度差の余弦（±40°） */
const ONCOMING_COS_MIN = Math.cos((40 * Math.PI) / 180);
/** 交差予定点に対する対向車の前方・後方・横距離の判定範囲 [m] */
const ONCOMING_MIN_ALONG = -2.5;
const ONCOMING_MAX_ALONG = 30;
const ONCOMING_MAX_LATERAL = 12;
/** 交差点直前・内部の通過中とみなす距離 [m] と最低速度 [m/s] */
const IN_JUNCTION_ALONG = 6;
const IN_JUNCTION_MIN_SPEED = 0.2;
/** 接近中とみなす到達予測時間の上限 [s] */
const APPROACHING_MAX_TTC = 4.0;

/**
 * 対象車両が同じ交差点で右折しようとしている（または右折中）か判定する
 * 対向右折車同士が互いに譲り合って膠着するのを防ぐために使用する。
 * @param other 他車両
 * @param net 車線ネットワーク
 * @param nodeId 交差点ノード ID
 * @returns 同じ交差点で右折中・右折予定なら true
 */
function isTurningRightAtNode(other: VehicleActor, net: LaneNetwork, nodeId: string | null): boolean {
  const ai = other.aiDriver;
  if (!ai) return false;
  const cur = ai.laneId ? net.paths.get(ai.laneId) : undefined;
  if (cur?.kind === 'connector' && cur.turn === 'right') {
    return nodeId === null || cur.nodeId === nodeId;
  }
  if (ai.laneRouteTurn !== 'right') return false;
  if (nodeId === null) return true;
  if (cur?.kind === 'lane' && cur.toNodeId === nodeId) return true;
  const next = ai.laneNextId ? net.paths.get(ai.laneNextId) : undefined;
  return next?.kind === 'connector' && next.turn === 'right' && next.nodeId === nodeId;
}

/**
 * 単一の他車両が右折時に優先すべき反対車線の直進・左折車両か判定する
 * @param self 右折車両
 * @param other 候補車両
 * @param net 車線ネットワーク
 * @param nodeId 交差点ノード ID
 * @param crossX 交差予定点 X
 * @param crossY 交差予定点 Y
 * @param oncomingHeading 対向車の進行方向 [rad]
 * @returns 優先すべき対向直進車なら true
 */
function isPriorityOncomingCandidate(
  self: VehicleActor,
  other: VehicleActor,
  net: LaneNetwork,
  nodeId: string | null,
  crossX: number,
  crossY: number,
  oncomingHeading: number,
): boolean {
  if (other.id === self.id || other.exploded || isOtherLevel(self.z, other.z)) return false;
  const dx = crossX - other.x;
  const dy = crossY - other.y;
  // X は呼び出し側で絞り済み。Y も離れていれば、三角関数を使う前に外す
  if (Math.abs(dy) > ONCOMING_SCAN_RADIUS) return false;
  if (Math.cos(other.angle - oncomingHeading) < ONCOMING_COS_MIN) return false;
  if (isTurningRightAtNode(other, net, nodeId)) return false;

  const ox = Math.cos(other.angle);
  const oy = Math.sin(other.angle);
  const along = dx * ox + dy * oy;
  if (along < ONCOMING_MIN_ALONG || along > ONCOMING_MAX_ALONG) return false;
  const lateral = Math.abs(-dx * oy + dy * ox);
  if (lateral > ONCOMING_MAX_LATERAL) return false;

  const spd = vectorLength(other.vx, other.vy);
  if (along <= IN_JUNCTION_ALONG) return spd >= IN_JUNCTION_MIN_SPEED;
  return along / spd <= APPROACHING_MAX_TTC;
}

/**
 * X 座標昇順リストから指定範囲の対向直進車両を探す
 * @param self 右折車両
 * @param net 車線ネットワーク
 * @param nodeId 交差点ノード ID
 * @param crossX 交差予定点 X
 * @param crossY 交差予定点 Y
 * @param oncomingHeading 対向車の進行方向 [rad]
 * @param sorted X 座標昇順ソート済み車両リスト
 * @returns 優先すべき対向車がいれば true
 */
function hasPriorityOncomingSorted(
  self: VehicleActor,
  net: LaneNetwork,
  nodeId: string | null,
  crossX: number,
  crossY: number,
  oncomingHeading: number,
  sorted: readonly VehicleActor[],
): boolean {
  const minX = crossX - ONCOMING_SCAN_RADIUS;
  const maxX = crossX + ONCOMING_SCAN_RADIUS;
  for (let i = findLowerBoundX(sorted, minX); i < sorted.length && sorted[i].x <= maxX; i++) {
    if (isPriorityOncomingCandidate(self, sorted[i], net, nodeId, crossX, crossY, oncomingHeading)) return true;
  }
  return false;
}

/**
 * 右折接続路上で、優先すべき反対車線の直進・左折車両が存在するか判定する
 * @param self 右折車両
 * @param net 車線ネットワーク
 * @param path 右折接続路
 * @param vehicles 全車両イテラブル（sorted が無い場合に使用）
 * @param sorted X 座標昇順ソート済み車両リスト（省略可）
 * @returns 優先すべき対向車がいれば true
 */
export function hasPriorityOncomingVehicle(
  self: VehicleActor,
  net: LaneNetwork,
  path: LanePath,
  vehicles: Iterable<VehicleActor>,
  sorted: readonly VehicleActor[] | null,
): boolean {
  const oncomingHeading = lanePointAt(path, 0).heading + Math.PI;
  const cross = lanePointAt(path, path.length * CROSS_POINT_RATIO);
  if (sorted) {
    return hasPriorityOncomingSorted(self, net, path.nodeId, cross.x, cross.y, oncomingHeading, sorted);
  }
  for (const other of vehicles) {
    if (isPriorityOncomingCandidate(self, other, net, path.nodeId, cross.x, cross.y, oncomingHeading)) return true;
  }
  return false;
}

/**
 * 右折時に対向直進車両へ道を譲るための目標上限速度を返す
 * @param self 車両
 * @param net 車線ネットワーク
 * @param path 現在の経路
 * @param s 現在の経路上の弧長
 * @param dt 経過時間 [s]
 * @param vehicles 全車両イテラブル
 * @param sorted X 座標昇順ソート済み車両リスト
 * @returns 速度上限 [m/s]（譲る必要が無ければ Infinity）
 */
export function rightTurnYieldSpeed(
  self: VehicleActor,
  net: LaneNetwork,
  path: LanePath,
  s: number,
  dt: number,
  vehicles: Iterable<VehicleActor>,
  sorted: readonly VehicleActor[] | null,
): number {
  if (path.kind !== 'connector' || path.turn !== 'right') return Infinity;
  const yieldS = path.length * YIELD_POS_RATIO;
  const front = s + VEHICLES[self.category].lengthMeters / 2;
  if (front > yieldS + COMMIT_PAST_YIELD) return Infinity;
  if (!hasPriorityOncomingVehicle(self, net, path, vehicles, sorted)) return Infinity;
  const dist = yieldS - YIELD_STOP_MARGIN - front;
  if (dist <= 0) return 0;
  return Math.min(Math.sqrt(2 * YIELD_DECEL * dist), dist / Math.max(dt, 1e-3));
}
