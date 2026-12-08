import { SHADOW_DIR, SHADOW_LENGTH_PER_METER } from '../placement/projectedShadow';

/**
 * 太陽の動きと影（visual_update_daytime_tokyo_spec §10.6）
 *
 * 時計の時刻から太陽の向き・高さを求め、影の向き・長さ・濃さにする。
 * 6 時に東から昇り、12 時に南で最も高く、18 時に西へ沈む。座標は +X = 東、+Y = 南。
 * 毎フレーム呼ぶため、書き込み先を受け取り割り当てをしない。
 */

/** 太陽の状態（影の側から見た値） */
export interface SunState {
  /** 影の伸びる向き（ワールド XY の単位ベクトル） */
  dirX: number;
  dirY: number;
  /** 高さ 1m あたりの影の長さ [m] */
  lengthPerMeter: number;
  /** 影の濃さ（0 = 影なし、1 = 昼の濃さ） */
  strength: number;
}

/** 正午の太陽の仰角 [度] */
export const SUN_MAX_ELEVATION_DEG = 62;
/** 高さ 1m あたりの影の長さの上限（低い太陽で影が際限なく伸びないように） */
export const MAX_SHADOW_LENGTH_PER_METER = 2.5;
/** 影の濃さが 1 になる仰角 [度]（0° で 0） */
const SHADOW_FADE_ELEVATION_DEG = 12;
/** 日の出・日の入りの時刻 [時] */
const SUNRISE_HOURS = 6;
const SUNSET_HOURS = 18;

/** 固定の太陽（開始時間「なし」。§3.2 の北西へ高さ × 0.55 の影） */
export const FIXED_SUN: Readonly<SunState> = Object.freeze({
  dirX: SHADOW_DIR.x,
  dirY: SHADOW_DIR.y,
  lengthPerMeter: SHADOW_LENGTH_PER_METER,
  strength: 1,
});

/**
 * 0〜1 のなめらかな段差
 * @param e0 0 になる値
 * @param e1 1 になる値
 * @param x 値
 * @returns 0〜1
 */
function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/**
 * 時刻の太陽の状態
 * @param hours 時刻 [時]（0〜24）
 * @param out 書き込み先
 * @returns out
 */
export function sunStateAt(hours: number, out: SunState): SunState {
  // 方位: 1 時間に 15°。正午で真南、6 時に真東、18 時に真西（夜も回し続けて向きを連続にする）
  const azimuth = ((hours - 12) * Math.PI) / 12;
  // 太陽の水平の向きは (−sin, cos)、影はその反対
  out.dirX = Math.sin(azimuth);
  out.dirY = -Math.cos(azimuth);
  const day = (hours - SUNRISE_HOURS) / (SUNSET_HOURS - SUNRISE_HOURS);
  const elevationDeg = day > 0 && day < 1 ? SUN_MAX_ELEVATION_DEG * Math.sin(Math.PI * day) : 0;
  const tan = Math.tan((elevationDeg * Math.PI) / 180);
  out.lengthPerMeter = tan > 1 / MAX_SHADOW_LENGTH_PER_METER ? 1 / tan : MAX_SHADOW_LENGTH_PER_METER;
  out.strength = smoothstep(0, SHADOW_FADE_ELEVATION_DEG, elevationDeg);
  return out;
}

/**
 * 太陽光（DirectionalLight）の位置（光の向きを影と一致させる。注視点は原点）
 * 水平 = 影の向きの反対 × 長さ、鉛直 = 1 の向きに distance 離して置く。
 * @param sun 太陽の状態
 * @param distance 光源までの距離 [m]
 * @param out 書き込み先（Three.js 座標: x = ワールド X、y = 高さ、z = ワールド Y）
 * @param out.x ワールド X
 * @param out.y 高さ
 * @param out.z ワールド Y
 * @returns out
 */
export function sunLightPosition(
  sun: Readonly<SunState>,
  distance: number,
  out: { x: number; y: number; z: number },
): { x: number; y: number; z: number } {
  const hx = -sun.dirX * sun.lengthPerMeter;
  const hz = -sun.dirY * sun.lengthPerMeter;
  const k = distance / Math.hypot(hx, 1, hz);
  out.x = hx * k;
  out.y = k;
  out.z = hz * k;
  return out;
}
