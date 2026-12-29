/**
 * 動く音源のドップラー効果（shadow_sfx_and_casual_controls §2.5）
 */

/** 音速 [m/s] */
const SOUND_SPEED = 340;
/**
 * 音源と耳の高さの差などによる最短距離 [m]。
 * すぐ横をすれ違う瞬間に、高さが階段状に切り替わらず滑らかに下がるようにする。
 */
const CLOSEST_DISTANCE = 3;
/** 計算に使う速さの上限 [m/s]（吹き飛びなどの異常な速度で音が裏返らないようにする） */
const MAX_RADIAL_SPEED = 100;

/** 位置と速度（速度を省くと静止） */
export interface MovingPoint {
  x: number;
  y: number;
  vx?: number;
  vy?: number;
}

/**
 * 近づく速さを上限の範囲に収める
 * @param speed 近づく速さ [m/s]（遠ざかるときは負）
 * @returns 収めた速さ
 */
function clampRadialSpeed(speed: number): number {
  return Math.max(-MAX_RADIAL_SPEED, Math.min(MAX_RADIAL_SPEED, speed));
}

/**
 * ドップラー効果による音の高さの倍率
 * 音源と聞き手のそれぞれの、相手に近づく速さから求める（並んで走れば 1 になる）。
 * @param source 音源
 * @param listener 聞き手
 * @returns 高さの倍率（近づくとき 1 より大きく、遠ざかるとき 1 より小さい）
 */
export function computeDopplerRatio(source: MovingPoint, listener: MovingPoint): number {
  const dx = source.x - listener.x;
  const dy = source.y - listener.y;
  const distance = Math.hypot(dx, dy, CLOSEST_DISTANCE);
  const listenerSpeed = ((listener.vx ?? 0) * dx + (listener.vy ?? 0) * dy) / distance;
  const sourceSpeed = -((source.vx ?? 0) * dx + (source.vy ?? 0) * dy) / distance;
  return (SOUND_SPEED + clampRadialSpeed(listenerSpeed)) / (SOUND_SPEED - clampRadialSpeed(sourceSpeed));
}
