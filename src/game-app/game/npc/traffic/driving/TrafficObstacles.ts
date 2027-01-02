import { VEHICLES } from '../../../constants';
import { isOtherLevel } from '../../../systems/vehicle/VehicleLevels';
import { isVehicleObbWithinDist } from '../../../systems/vehicle/VehiclePhysicsSystem';
import type { VehicleActor } from '../../../VehicleActor';
/**
 * 指定座標が車両前方コリドー内（0.5〜maxForward m、左右1.5m以内）にあるか判定する
 * 概要: 車両基準の前方射影距離と横ずれ距離から衝突リスク範囲内かを返す
 * 理由: 前方コリドー判定を共通化し hasActorAhead の複雑度を下げるため
 * @param v - 車両エンティティ
 * @param tx - 対象X座標
 * @param ty - 対象Y座標
 * @param cos - 車両角の cos
 * @param sin - 車両角の sin
 * @param maxForward - 前方先読み距離 [m]
 * @returns コリドー内なら true
 */
export function isPointInVehicleCorridor(
  v: VehicleActor,
  tx: number,
  ty: number,
  cos: number,
  sin: number,
  maxForward = 6.0,
): boolean {
  const dx = tx - v.x;
  const dy = ty - v.y;
  const forward = dx * cos + dy * sin;
  const lateral = -dx * sin + dy * cos;
  return forward > 0.5 && forward < maxForward && Math.abs(lateral) < 1.5;
}

/**
 * 2 台の車両が同一の連結トラクタ・セミトレーラペアか判定する
 * @param v 自車両
 * @param other 他車両
 * @returns 連結ペアなら true
 */
function isOwnTrailerPair(v: VehicleActor, other: VehicleActor): boolean {
  return other.id === v.attachedTrailerId || other.id === v.towingTractorId;
}

/**
 * 指定座標が他車両の車体（OBB）から minDist 相当の近傍にあるか判定する
 * セミトレーラ等の長尺車両でも前後端の車体を正しく認識するため、中心距離に加えて OBB 距離も見る。
 * @param px 判定 X 座標
 * @param py 判定 Y 座標
 * @param other 他車両
 * @param minDist 判定距離閾値
 * @param minDistSq 判定距離の 2 乗
 * @returns 近接していれば true
 */
function isPointNearVehicleBody(
  px: number,
  py: number,
  other: VehicleActor,
  minDist: number,
  minDistSq: number,
): boolean {
  const dx = other.x - px;
  const dy = other.y - py;
  if (dx * dx + dy * dy < minDistSq) return true;
  const spec = VEHICLES[other.category];
  if (!spec || (!spec.isTrailer && spec.lengthMeters <= 6)) return false;
  const margin = Math.max(0.5, minDist * 0.55);
  return isVehicleObbWithinDist(px, py, other, margin);
}

/**
 * 候補車両が指定座標を塞ぐ障害物車両か判定する（自車・除外車両・連結ペアは除外）
 * @param v 自車両
 * @param other 候補車両
 * @param px 判定 X 座標
 * @param py 判定 Y 座標
 * @param minDist 判定距離閾値
 * @param minDistSq 判定距離の 2 乗
 * @param excludeVehicleId 除外車両 ID
 * @returns 障害物車両なら true
 */
export function isBlockingCandidate(
  v: VehicleActor,
  other: VehicleActor,
  px: number,
  py: number,
  minDist: number,
  minDistSq: number,
  excludeVehicleId?: string | null,
): boolean {
  if (other.id === v.id || other.id === excludeVehicleId || isOwnTrailerPair(v, other)) return false;
  return isPointNearVehicleBody(px, py, other, minDist, minDistSq) && !isOtherLevel(v.z, other.z);
}
