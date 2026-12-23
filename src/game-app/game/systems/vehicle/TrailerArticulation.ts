import { VEHICLES } from '../../constants';
import type { VehicleActor } from '../../WorldTypes';

/** カプラ（第5輪）とキングピンが接触して再接続する距離 [m]（連結時は車体端が 2.1m 重なるため、OBB接触位置でも届く値にする） */
export const TRAILER_REATTACH_DISTANCE_METERS = 2.65;

/** 連結時の最大関節角（これ以上はジャックナイフ制限でクランプ） [rad]（約 82°） */
export const TRAILER_MAX_ARTICULATION_RAD = (82 * Math.PI) / 180;

/**
 * 角度差を [-π, π] 範囲へ正規化する。
 * @param rad 角度 [rad]
 * @returns 正規化された角度 [rad]
 */
export function normalizeAngleRad(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * トラクタヘッドのカプラ（第5輪）のワールド座標を算出する。
 * @param tractor トラクタヘッド車両
 * @returns カプラのワールド座標（未対応車両は null）
 */
export function getTractorCouplerWorldPos(tractor: VehicleActor): { x: number; y: number } | null {
  const trailerSpec = VEHICLES[tractor.category]?.trailer;
  if (!trailerSpec) return null;
  const off = trailerSpec.couplerOffsetMeters;
  return {
    x: tractor.x + Math.cos(tractor.angle) * off,
    y: tractor.y + Math.sin(tractor.angle) * off,
  };
}

/**
 * セミトレーラのキングピン（連結ピン）のワールド座標を算出する。
 * @param trailer セミトレーラ車両
 * @returns キングピンのワールド座標（未対応車両は null）
 */
export function getTrailerKingpinWorldPos(trailer: VehicleActor): { x: number; y: number } | null {
  const spec = VEHICLES[trailer.category];
  if (!spec?.isTrailer || spec.kingpinOffsetMeters === undefined) return null;
  const off = spec.kingpinOffsetMeters;
  return {
    x: trailer.x + Math.cos(trailer.angle) * off,
    y: trailer.y + Math.sin(trailer.angle) * off,
  };
}

/**
 * 連結直進状態におけるトレーラの初期ワールド座標を算出する。
 * @param tractor トラクタヘッド車両
 * @param trailerCategory トレーラの車両カテゴリ
 * @returns トレーラの中心座標（算出不能時は null）
 */
export function computeInitialTrailerPose(
  tractor: VehicleActor,
  trailerCategory: VehicleActor['category'],
): { x: number; y: number; angle: number } | null {
  const coupler = getTractorCouplerWorldPos(tractor);
  const trailerSpec = VEHICLES[trailerCategory];
  if (!coupler || trailerSpec?.kingpinOffsetMeters === undefined) return null;
  const kingpinOff = trailerSpec.kingpinOffsetMeters;
  return {
    x: coupler.x - Math.cos(tractor.angle) * kingpinOff,
    y: coupler.y - Math.sin(tractor.angle) * kingpinOff,
    angle: tractor.angle,
  };
}

/**
 * トラクタとトレーラを連結する。
 * @param tractor トラクタヘッド車両
 * @param trailer セミトレーラ車両
 */
export function attachTrailerPair(tractor: VehicleActor, trailer: VehicleActor): void {
  tractor.attachedTrailerId = trailer.id;
  trailer.towingTractorId = tractor.id;
}

/**
 * トラクタとトレーラの連結を解除する。
 * @param tractor トラクタヘッド車両
 * @param trailer セミトレーラ車両（未指定時はトラクタ側のみ解除）
 */
export function detachTrailerPair(tractor: VehicleActor, trailer?: VehicleActor | null): void {
  tractor.attachedTrailerId = null;
  if (trailer && trailer.towingTractorId === tractor.id) {
    trailer.towingTractorId = null;
  }
}

/**
 * 連結中トレーラの運動学的追従ステップ。
 * トラクタのカプラ位置へトレーラのキングピンを拘束し、後輪軸を支点に自然な軌道と関節角制限を適用する。
 * @param tractor トラクタヘッド車両
 * @param trailer 連結中のセミトレーラ車両
 * @param dt 経過時間 [s]
 * @param getGroundElevation 地面高度取得関数
 */
export function stepAttachedTrailer(
  tractor: VehicleActor,
  trailer: VehicleActor,
  dt: number,
  getGroundElevation: (x: number, y: number, z: number) => number,
): void {
  const coupler = getTractorCouplerWorldPos(tractor);
  const spec = VEHICLES[trailer.category];
  if (!coupler || spec?.kingpinOffsetMeters === undefined || spec.axleOffsetMeters === undefined) return;

  const kingpinOff = spec.kingpinOffsetMeters;
  const axleOff = spec.axleOffsetMeters;
  const axleX = trailer.x + Math.cos(trailer.angle) * axleOff;
  const axleY = trailer.y + Math.sin(trailer.angle) * axleOff;

  const dx = coupler.x - axleX;
  const dy = coupler.y - axleY;
  const rawAngle = Math.hypot(dx, dy) > 1e-5 ? Math.atan2(dy, dx) : trailer.angle;
  const relAngle = normalizeAngleRad(rawAngle - tractor.angle);
  const clampedRel = Math.max(-TRAILER_MAX_ARTICULATION_RAD, Math.min(TRAILER_MAX_ARTICULATION_RAD, relAngle));
  const nextAngle = tractor.angle + clampedRel;

  const prevX = trailer.x;
  const prevY = trailer.y;
  trailer.angle = nextAngle;
  trailer.x = coupler.x - Math.cos(nextAngle) * kingpinOff;
  trailer.y = coupler.y - Math.sin(nextAngle) * kingpinOff;
  trailer.omega = 0;

  if (dt > 1e-6) {
    trailer.vx = (trailer.x - prevX) / dt;
    trailer.vy = (trailer.y - prevY) / dt;
  }
  trailer.z = Math.max(tractor.z, getGroundElevation(trailer.x, trailer.y, trailer.z));
  trailer.vz = tractor.vz;
  trailer.braking = tractor.braking;
  trailer.handbraking = tractor.handbraking;
  trailer.skidding = tractor.skidding;
  trailer.tireCoat = tractor.tireCoat;
}

/**
 * 車両ペアが未連結のトラクタヘッドとセミトレーラである場合、それぞれの役割を返す。
 * @param a 車両A
 * @param b 車両B
 * @returns トラクタとトレーラの組（該当しない場合は null）
 */
export function resolveCouplingPair(
  a: VehicleActor,
  b: VehicleActor,
): { tractor: VehicleActor; trailer: VehicleActor } | null {
  if (a.exploded || b.exploded) return null;
  const aIsTractor = Boolean(VEHICLES[a.category]?.trailer);
  const bIsTrailer = Boolean(VEHICLES[b.category]?.isTrailer);
  if (aIsTractor && bIsTrailer) return { tractor: a, trailer: b };

  const bIsTractor = Boolean(VEHICLES[b.category]?.trailer);
  const aIsTrailer = Boolean(VEHICLES[a.category]?.isTrailer);
  if (bIsTractor && aIsTrailer) return { tractor: b, trailer: a };

  return null;
}

/**
 * 2台の車両（未連結トラクタと未連結トレーラ）が接続部で接触していれば自動連結する。
 * 切り離しキー押下中のトラクタは再接続しない。
 * @param a 車両A
 * @param b 車両B
 * @param maxDist 接触判定距離 [m]（省略時は既定値）
 * @returns 連結を実行した場合は true
 */
export function tryAttachTrailerOnContact(
  a: VehicleActor,
  b: VehicleActor,
  maxDist = TRAILER_REATTACH_DISTANCE_METERS,
): boolean {
  const pair = resolveCouplingPair(a, b);
  if (!pair) return false;
  const { tractor, trailer } = pair;
  if (tractor.detachTrailerHeld || tractor.attachedTrailerId || trailer.towingTractorId) return false;
  const coupler = getTractorCouplerWorldPos(tractor);
  const kingpin = getTrailerKingpinWorldPos(trailer);
  if (!coupler || !kingpin) return false;
  const dx = kingpin.x - coupler.x;
  const dy = kingpin.y - coupler.y;
  if (dx * dx + dy * dy > maxDist * maxDist) return false;
  attachTrailerPair(tractor, trailer);
  return true;
}

/**
 * 未連結トラクタが近傍の未連結トレーラの接続部に接触したか判定し、該当するトレーラを返す。
 * @param tractor トラクタヘッド車両
 * @param vehicles ワールド内の全車両イテラブル
 * @param maxDist 接触判定距離 [m]（省略時は既定値）
 * @returns 再接続可能なトレーラ車両（該当なし時は null）
 */
export function findReattachableTrailer(
  tractor: VehicleActor,
  vehicles: Iterable<VehicleActor>,
  maxDist = TRAILER_REATTACH_DISTANCE_METERS,
): VehicleActor | null {
  if (tractor.exploded || tractor.attachedTrailerId || tractor.detachTrailerHeld) return null;
  const coupler = getTractorCouplerWorldPos(tractor);
  if (!coupler) return null;

  let best: VehicleActor | null = null;
  let bestDistSq = maxDist * maxDist;
  for (const cand of vehicles) {
    if (cand.id === tractor.id || cand.exploded || !VEHICLES[cand.category]?.isTrailer || cand.towingTractorId) {
      continue;
    }
    const kingpin = getTrailerKingpinWorldPos(cand);
    if (!kingpin) continue;
    const dx = kingpin.x - coupler.x;
    const dy = kingpin.y - coupler.y;
    const distSq = dx * dx + dy * dy;
    if (distSq <= bestDistSq) {
      bestDistSq = distSq;
      best = cand;
    }
  }
  return best;
}
