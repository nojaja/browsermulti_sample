/**
 * 歩いて回り込めないときに、車体を飛び越えて扉の前へ行くジャンプ（player_controls.md §3.1・§5.5）
 */

/** ジャンプの初速 [m/s] */
export const JUMP_SPEED = 10.8;
/** ジャンプ中の重力加速度 [m/s²] */
export const JUMP_GRAVITY = 18.0;
/** ジャンプの滞空時間 [s] */
export const JUMP_AIR_SEC = (2 * JUMP_SPEED) / JUMP_GRAVITY;
/** 障害物の上を横切れる最大の速さ [m/s] */
const JUMP_MAX_CROSS_SPEED = 7;
/** 障害物の手前で踏み切り、越えた先で着地するまでの余裕 [m] */
const JUMP_LEAD = 0.4;

/** 経路の途中のジャンプ（距離はすべて経路の始点から） */
export interface PathJump {
  /** 踏み切る距離 [m] */
  from: number;
  /** 着地する距離 [m] */
  to: number;
  /** 障害物の上に入る距離 [m] */
  crossFrom: number;
  /** 障害物の上から出る距離 [m] */
  crossTo: number;
  /** 踏み切ってから、障害物を越える高さに達するまでの時間 [s] */
  clearSec: number;
}

/**
 * 障害物を飛び越えるジャンプを決める。障害物より高い間に横切れる場合だけ成り立つ。
 * @param total 経路の長さ [m]
 * @param crossFrom 障害物の上に入る距離 [m]
 * @param crossTo 障害物の上から出る距離 [m]
 * @param height 越える高さ [m]
 * @returns ジャンプ。高すぎる・幅が広すぎて越えられなければ null
 */
export function planPathJump(total: number, crossFrom: number, crossTo: number, height: number): PathJump | null {
  const disc = JUMP_SPEED ** 2 - 2 * JUMP_GRAVITY * Math.max(0, height);
  if (disc <= 0) return null;
  const aboveSec = (2 * Math.sqrt(disc)) / JUMP_GRAVITY;
  if (crossTo - crossFrom > aboveSec * JUMP_MAX_CROSS_SPEED) return null;
  return {
    from: Math.max(0, crossFrom - JUMP_LEAD),
    to: Math.min(total, crossTo + JUMP_LEAD),
    crossFrom,
    crossTo,
    clearSec: (JUMP_AIR_SEC - aboveSec) / 2,
  };
}

/**
 * 踏み切ってからの時間に対する、地面からの高さ。
 * @param sec 踏み切ってからの時間 [s]
 * @returns 高さ [m]（踏み切り前・着地後は 0）
 */
export function jumpRise(sec: number): number {
  if (sec <= 0 || sec >= JUMP_AIR_SEC) return 0;
  return JUMP_SPEED * sec - (JUMP_GRAVITY / 2) * sec * sec;
}

/**
 * 踏み切ってからの時間に対する、経路上の距離。障害物の上は、越える高さにいる間に横切る。
 * @param j ジャンプ
 * @param sec 踏み切ってからの時間 [s]
 * @returns 経路の始点からの距離 [m]
 */
export function jumpDistance(j: PathJump, sec: number): number {
  const leaveSec = JUMP_AIR_SEC - j.clearSec;
  if (sec < j.clearSec) return j.from + (j.crossFrom - j.from) * (sec / j.clearSec);
  if (sec < leaveSec) {
    return j.crossFrom + (j.crossTo - j.crossFrom) * ((sec - j.clearSec) / (leaveSec - j.clearSec));
  }
  return j.crossTo + (j.to - j.crossTo) * Math.min(1, (sec - leaveSec) / j.clearSec);
}
