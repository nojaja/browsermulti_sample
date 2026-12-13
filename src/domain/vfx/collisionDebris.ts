/**
 * 衝突時の破片（visual_update_daytime_tokyo_spec §8.3）
 *
 * 車両同士・車両と建物の衝突で、衝突の強さに応じた数の破片（車体色の小片）を衝突の向きへ扇形に散らす。
 * 描画は既存のパーティクルプールを使う。
 */

import { latticeHash } from '../math/valueNoise';

/** 破片を出す最低の衝突速度 [m/秒] */
export const CRASH_DEBRIS_MIN_SPEED = 5;
/** 1 回の衝突で出す破片の上限 */
export const CRASH_DEBRIS_MAX_PIECES = 6;
/** 破片を 1 個増やす衝突速度の幅 [m/秒] */
const CRASH_DEBRIS_SPEED_STEP = 4;
/** 衝突の向きを中心に散らす扇形の半角 [rad]（70°） */
const DEBRIS_SPREAD_HALF = (70 * Math.PI) / 180;
/** 散らす向きの揺らぎの半幅 [rad]（7°） */
const DEBRIS_JITTER = (7 * Math.PI) / 180;

/** 破片の飛ぶ向き（単位ベクトルの書き込み先） */
export interface DebrisDirection {
  x: number;
  y: number;
}

/**
 * 衝突の強さから破片の数を求める
 * @param impactSpeed 衝突速度 [m/秒]
 * @returns 破片の数（0 〜 CRASH_DEBRIS_MAX_PIECES）
 */
export function crashDebrisCount(impactSpeed: number): number {
  if (!Number.isFinite(impactSpeed) || impactSpeed < CRASH_DEBRIS_MIN_SPEED) return 0;
  const extra = Math.floor((impactSpeed - CRASH_DEBRIS_MIN_SPEED) / CRASH_DEBRIS_SPEED_STEP);
  return Math.min(CRASH_DEBRIS_MAX_PIECES, 2 + extra);
}

/**
 * i 番目の破片の飛ぶ向き（衝突の向きを中心に扇形に等分し、決定論的に少し揺らす）
 * @param i 破片の番号（0 〜 count − 1）
 * @param count 破片の数
 * @param dirX 衝突の向き X（大きさは問わない。0 なら全方向へ散る）
 * @param dirY 衝突の向き Y
 * @param seed 揺らぎの種
 * @param out 単位ベクトルの書き込み先
 */
export function debrisScatter(
  i: number,
  count: number,
  dirX: number,
  dirY: number,
  seed: number,
  out: DebrisDirection,
): void {
  const hasDir = Math.hypot(dirX, dirY) > 1e-6;
  const base = hasDir ? Math.atan2(dirY, dirX) : 0;
  const half = hasDir ? DEBRIS_SPREAD_HALF : Math.PI;
  const t = (i + 0.5) / Math.max(1, count);
  const jitter = (latticeHash(i, 17, seed | 0) - 0.5) * 2 * DEBRIS_JITTER;
  const angle = base + (2 * t - 1) * half + jitter;
  out.x = Math.cos(angle);
  out.y = Math.sin(angle);
}

/**
 * i 番目の破片の速さの倍率（0.45〜1。決定論的にばらつかせ、破片が円に並ばないようにする）
 * @param i 破片の番号
 * @param seed 種
 * @returns 速さの倍率
 */
export function debrisSpeedFactor(i: number, seed: number): number {
  return 0.45 + 0.55 * latticeHash(i, 29, seed | 0);
}
