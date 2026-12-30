import { VEHICLES } from '../../constants';
import type { VehicleSpec } from '../../GameTypes';
import type { VehicleActor } from '../../VehicleActor';

/** 車体中心から前輪軸までの距離（全長に対する比率。タイヤ痕の前輪位置と共通） */
export const FRONT_AXLE_RATIO = 0.32;
/** 車体中心から後輪軸までの距離（全長に対する比率。タイヤ痕の後輪位置と共通） */
export const REAR_AXLE_RATIO = 0.34;

/** 運転操作での前輪の最大舵角の正接（45°） */
const MAX_WHEEL_TAN = 1;
/** NPC の簡易操舵での前輪の最大舵角の正接（60°。交差点を曲がり切れるよう操作車より小回りにする） */
const NPC_MAX_WHEEL_TAN = Math.sqrt(3);

/** 前輪操舵の計算に使う車両諸元 */
type SteeringSpec = Pick<VehicleSpec, 'lengthMeters' | 'turnRate'>;

/**
 * 前輪軸と後輪軸の距離（ホイールベース）を求める
 * @param lengthMeters 車体全長 [m]
 * @returns ホイールベース [m]
 */
export function wheelbaseOf(lengthMeters: number): number {
  return lengthMeters * (FRONT_AXLE_RATIO + REAR_AXLE_RATIO);
}

/**
 * 操舵入力から前輪の舵角を求める
 * 低速では機械的な切れ角、高速では車種の旋回性能（turnRate）を超えない切れ角までに制限する。
 * @param steer 操舵入力（-1〜1）
 * @param rollSpeed 前輪が転がる速さ [m/s]（後退は負）
 * @param spec 車両諸元
 * @param turnMult ハンドブレーキ・ドリフト時の旋回倍率
 * @returns 前輪の舵角 [rad]（車体前方が 0）
 */
export function frontWheelAngle(steer: number, rollSpeed: number, spec: SteeringSpec, turnMult = 1): number {
  const gripTan = (wheelbaseOf(spec.lengthMeters) * spec.turnRate) / Math.max(1e-6, Math.abs(rollSpeed));
  return Math.atan(steer * turnMult * Math.min(MAX_WHEEL_TAN, gripTan));
}

/**
 * 前輪が舵角の向きへ転がった結果、車体の向きが変わる量を求める
 * 前輪軸だけが横へ引かれ、後輪軸は車体の前後方向にしか動かないため、横への移動量をホイールベースで割った角度になる。
 * @param wheelAngle 前輪の舵角 [rad]
 * @param rollSpeed 前輪が転がる速さ [m/s]（後退は負）
 * @param lengthMeters 車体全長 [m]
 * @param dt 経過時間 [s]
 * @returns 車体の向きの変化量 [rad]
 */
export function yawFromFrontWheel(wheelAngle: number, rollSpeed: number, lengthMeters: number, dt: number): number {
  return (rollSpeed * Math.tan(wheelAngle) * dt) / wheelbaseOf(lengthMeters);
}

/**
 * 後輪軸の位置を保ったまま車体の向きを変える（車体中心は前輪に引かれて横へ動く）
 * @param v 対象車両
 * @param yaw 向きの変化量 [rad]
 * @param lengthMeters 車体全長 [m]
 */
export function turnAroundRearAxle(v: VehicleActor, yaw: number, lengthMeters: number): void {
  const rear = lengthMeters * REAR_AXLE_RATIO;
  const next = v.angle + yaw;
  v.x += rear * (Math.cos(next) - Math.cos(v.angle));
  v.y += rear * (Math.sin(next) - Math.sin(v.angle));
  v.angle = next;
}

/**
 * 後輪軸から目標点を見た向きを求める
 * 車体中心は舵を切るだけで横へ動き、狙いが毎フレームぶれるため、動かない後輪軸を基準にする。
 * @param v 対象車両
 * @param targetX 目標点 X
 * @param targetY 目標点 Y
 * @returns 目標の向き [rad]
 */
export function aimFromRearAxle(v: VehicleActor, targetX: number, targetY: number): number {
  const rear = VEHICLES[v.category].lengthMeters * REAR_AXLE_RATIO;
  return Math.atan2(targetY - v.y + rear * Math.sin(v.angle), targetX - v.x + rear * Math.cos(v.angle));
}

/**
 * 前輪の横力が受け持つ分だけ、進行方向を車体の旋回に合わせて曲げる（速さは変えない）
 * 残りは後輪の横グリップ（横滑り減衰）が受け持つ。
 * @param v 対象車両
 * @param yaw 車体の向きの変化量 [rad]
 */
export function pullVelocityByFrontWheel(v: VehicleActor, yaw: number): void {
  const pulled = (yaw * REAR_AXLE_RATIO) / (FRONT_AXLE_RATIO + REAR_AXLE_RATIO);
  const c = Math.cos(pulled);
  const s = Math.sin(pulled);
  const { vx, vy } = v;
  v.vx = vx * c - vy * s;
  v.vy = vx * s + vy * c;
}

/**
 * NPC 車両を前輪操舵で曲げる
 * 走る速さと最大舵角で決まる旋回量を上限とし、止まったまま車体だけが回ることを防ぐ。
 * @param v 対象車両
 * @param yaw AI が求めた向きの変化量 [rad]
 * @param speed 走る速さ [m/s]
 * @param dt 経過時間 [s]
 */
export function steerNpcByFrontWheel(v: VehicleActor, yaw: number, speed: number, dt: number): void {
  const { lengthMeters } = VEHICLES[v.category];
  const limit = (Math.abs(speed) * NPC_MAX_WHEEL_TAN * dt) / wheelbaseOf(lengthMeters);
  turnAroundRearAxle(v, Math.max(-limit, Math.min(limit, yaw)), lengthMeters);
}
