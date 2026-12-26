import { vectorLength } from '../../../../domain/math/scalar';
import { VEHICLES } from '../../constants';
import type { VehicleActor } from '../../VehicleActor';

/** バンク角が目標値へ追従する応答速度係数 [1/s] */
const LEAN_RESPONSE_RATE = 10;
/** 停車〜低速時の左右操作バランス傾き下限比率 */
const LEAN_MIN_STEER_RATIO = 0.35;
/** フルバンク角へ達する基準速度（プレイヤー操舵時） [m/s] */
const LEAN_FULL_SPEED_MPS = 12;
/** NPC 旋回時にフルバンクへ達する基準速度 [m/s] */
const LEAN_NPC_FULL_SPEED_MPS = 6;
/** ゼロ復帰時の微小角スナップ閾値 [rad] */
const LEAN_ZERO_EPSILON = 1e-4;

/**
 * 角度差を [-PI, PI] の範囲へ正規化する。
 * @param delta 角度差 [rad]
 * @returns 正規化後の角度差 [rad]
 */
function normalizeAngleDelta(delta: number): number {
  let d = delta;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * 二輪車等のバランス傾き（ロール角）の目標値を算出する。
 * @param v 対象車両
 * @param leanMaxRad 最大バンク角 [rad]
 * @param dt 経過時間 [s]
 * @returns 目標傾き角 [rad]（正で右傾き、負で左傾き）
 */
function computeTargetLeanAngle(v: VehicleActor, leanMaxRad: number, dt: number): number {
  if (v.exploded || !v.driverId) return 0;
  const speed = vectorLength(v.vx, v.vy);

  if (Math.abs(v.leanSteerInput) > 0.01) {
    const fwdSpeed = v.vx * Math.cos(v.angle) + v.vy * Math.sin(v.angle);
    const dirSign = fwdSpeed < -0.5 ? -1 : 1;
    const speedFactor = LEAN_MIN_STEER_RATIO + (1 - LEAN_MIN_STEER_RATIO) * Math.min(1, speed / LEAN_FULL_SPEED_MPS);
    return dirSign * Math.max(-1, Math.min(1, v.leanSteerInput)) * leanMaxRad * speedFactor;
  }

  if (dt <= 1e-4 || v.prevLeanAngleHeading === undefined) return 0;
  const delta = normalizeAngleDelta(v.angle - v.prevLeanAngleHeading);
  const yawRate = delta / dt;
  const spec = VEHICLES[v.category];
  const turnRatio = Math.max(-1, Math.min(1, yawRate / Math.max(0.5, spec.turnRate * 0.8)));
  const speedFactor = Math.min(1, speed / LEAN_NPC_FULL_SPEED_MPS);
  return turnRatio * leanMaxRad * speedFactor;
}

/**
 * 二輪車等の左右操舵・旋回に応じた車体バランス傾き（leanAngle）を 1 ステップ更新する。
 * @param v 対象車両
 * @param dt 経過時間 [s]
 */
export function stepVehicleLeanAngle(v: VehicleActor, dt: number): void {
  const leanMaxRad = VEHICLES[v.category].leanMaxRad ?? 0;
  if (leanMaxRad <= 0) {
    v.leanAngle = 0;
    v.leanSteerInput = 0;
    v.prevLeanAngleHeading = v.angle;
    return;
  }

  const target = computeTargetLeanAngle(v, leanMaxRad, dt);
  const alpha = 1 - Math.exp(-LEAN_RESPONSE_RATE * Math.max(0, dt));
  v.leanAngle += (target - v.leanAngle) * alpha;
  if (target === 0 && Math.abs(v.leanAngle) < LEAN_ZERO_EPSILON) {
    v.leanAngle = 0;
  }
  v.leanSteerInput = 0;
  v.prevLeanAngleHeading = v.angle;
}
