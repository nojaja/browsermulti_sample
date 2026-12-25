import * as THREE from 'three';

/** 接地面の高さ (x, y, 基準の高さ) → z */
export type GroundHeightFn = (x: number, y: number, refZ?: number) => number;

/** 路面の傾きとして扱う勾配の上限（これより急なら崖や段差の縁とみなして傾けない） */
const MAX_GROUND_SLOPE = 0.6;

/** 地点の周囲の接地面を近似した平面 */
export interface GroundSlope {
  /** X 方向の勾配（1m あたりの高さの変化） */
  slopeX: number;
  /** Y 方向の勾配（1m あたりの高さの変化） */
  slopeY: number;
}

const UP = new THREE.Vector3(0, 1, 0);
const normalTmp = new THREE.Vector3();

/**
 * 地点の前後左右の高さの差から、接地面の勾配を求める
 * 平らな板で描く痕や印を坂に沿わせるため。崖・段差の縁では傾けない。
 * @param groundAt 接地面の高さ
 * @param x ワールド X
 * @param y ワールド Y
 * @param half 高さを調べる中心からの距離 [m]
 * @param refZ 基準の高さ（高架の上と下を区別する）
 * @returns 接地面の勾配
 */
export function sampleGroundSlope(
  groundAt: GroundHeightFn,
  x: number,
  y: number,
  half: number,
  refZ?: number,
): GroundSlope {
  const slopeX = (groundAt(x + half, y, refZ) - groundAt(x - half, y, refZ)) / (2 * half);
  const slopeY = (groundAt(x, y + half, refZ) - groundAt(x, y - half, refZ)) / (2 * half);
  return Math.hypot(slopeX, slopeY) > MAX_GROUND_SLOPE ? { slopeX: 0, slopeY: 0 } : { slopeX, slopeY };
}

/**
 * 水平の板を勾配に沿わせる回転を求める
 * @param slope 接地面の勾配
 * @param out 書き込み先
 * @returns out
 */
export function groundTiltQuaternion(slope: GroundSlope, out: THREE.Quaternion): THREE.Quaternion {
  normalTmp.set(-slope.slopeX, 1, -slope.slopeY).normalize();
  return out.setFromUnitVectors(UP, normalTmp);
}
