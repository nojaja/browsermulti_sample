/**
 * ポストエフェクトの純粋関数（visual_update_daytime_tokyo_spec §6.2）
 *
 * - C5 3D LUT: 時間帯ごとの色調補正を 32³ の LUT（1024×32 の 2D 帯）へ焼く
 * - 陽炎・色収差: 爆発の強さと、発生からの経過時間による減衰
 */
import type { ExplosionClass } from '../game/constants';
import { computeExplosionShakeAmplitude } from './CameraController';
import type { TimeOfDay } from './LightingShadowSystem';

/** LUT の 1 辺の格子数 */
export const COLOR_GRADE_LUT_SIZE = 32;

type Rgb = readonly [number, number, number];

/** 時間帯ごとの色調補正の係数 */
interface GradeParams {
  /** 全体の彩度の倍率 */
  saturation: number;
  /** 緑（新緑）にだけ足す彩度 */
  greenBoost: number;
  /** 暗部へ掛ける色（1 で変化なし） */
  shadowTint: Rgb;
  /** 明部へ掛ける色（1 で変化なし） */
  highlightTint: Rgb;
  /** S 字コントラストの強さ（0 で変化なし。中間の灰色・黒・白は動かない） */
  contrast: number;
}

/** 昼は「初夏の澄んだ空気・新緑を少し鮮やかに・影を青寄り」 */
const GRADE_PARAMS: Readonly<Record<TimeOfDay, GradeParams>> = {
  noon: {
    saturation: 1.04,
    greenBoost: 0.14,
    shadowTint: [0.97, 0.99, 1.04],
    highlightTint: [1, 1, 1],
    contrast: 0.08,
  },
  dusk: {
    saturation: 1.06,
    greenBoost: 0.04,
    shadowTint: [0.95, 0.95, 1.06],
    highlightTint: [1.04, 1, 0.9],
    contrast: 0.06,
  },
  night: {
    saturation: 0.95,
    greenBoost: 0,
    shadowTint: [0.9, 0.97, 1.12],
    highlightTint: [1, 1, 1.02],
    contrast: 0.05,
  },
};

/**
 * 0〜1 へ切り詰める
 * @param v 値
 * @returns 切り詰めた値
 */
function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

/**
 * エルミート補間の smoothstep
 * @param e0 下端
 * @param e1 上端
 * @param x 値
 * @returns 0〜1
 */
function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

/**
 * 時間帯ごとの色調補正（sRGB の 0〜1 → sRGB の 0〜1）
 * @param tod 時間帯
 * @param r 赤
 * @param g 緑
 * @param b 青
 * @returns 補正後の色
 */
export function gradeColor(tod: TimeOfDay, r: number, g: number, b: number): [number, number, number] {
  const p = GRADE_PARAMS[tod];
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // 緑が赤・青より強いほど彩度を足す（新緑・街路樹）
  const greenness = clamp01((g - Math.max(r, b)) * 4);
  const sat = p.saturation + p.greenBoost * greenness;
  const shadowW = 1 - smoothstep(0.05, 0.55, lum);
  const highW = smoothstep(0.4, 1, lum);
  const out: [number, number, number] = [0, 0, 0];
  const src: Rgb = [r, g, b];
  for (let i = 0; i < 3; i++) {
    let c = lum + (src[i] - lum) * sat;
    c *= 1 + (p.shadowTint[i] - 1) * shadowW;
    c *= 1 + (p.highlightTint[i] - 1) * highW;
    c = clamp01(c);
    out[i] = clamp01(c + (smoothstep(0, 1, c) - c) * p.contrast);
  }
  return out;
}

/**
 * 時間帯の LUT を作る。画素 (x = b × N + r, y = g) に gradeColor の結果を RGBA8 で入れる
 * @param tod 時間帯
 * @param out 書き込み先（省略時は新しく確保する）
 * @returns 書き込んだ配列
 */
export function buildColorGradeLut(
  tod: TimeOfDay,
  out: Uint8Array = new Uint8Array(COLOR_GRADE_LUT_SIZE ** 3 * 4),
): Uint8Array {
  const n = COLOR_GRADE_LUT_SIZE;
  const step = 1 / (n - 1);
  for (let gi = 0; gi < n; gi++) {
    for (let bi = 0; bi < n; bi++) {
      for (let ri = 0; ri < n; ri++) {
        const c = gradeColor(tod, ri * step, gi * step, bi * step);
        const i = (gi * n * n + bi * n + ri) * 4;
        out[i] = Math.round(c[0] * 255);
        out[i + 1] = Math.round(c[1] * 255);
        out[i + 2] = Math.round(c[2] * 255);
        out[i + 3] = 255;
      }
    }
  }
  return out;
}

const lutCache = new Map<TimeOfDay, Uint8Array>();

/**
 * 時間帯の LUT（作り置き。時間帯の補間で混ぜる元）
 * @param tod 時間帯
 * @returns LUT（書き換えない）
 */
export function getColorGradeLut(tod: TimeOfDay): Uint8Array {
  let lut = lutCache.get(tod);
  if (!lut) {
    lut = buildColorGradeLut(tod);
    lutCache.set(tod, lut);
  }
  return lut;
}

/**
 * 2 つの時間帯の LUT を混ぜる（visual_update_daytime_tokyo_spec §10.1。色調補正を LUT ごと作り直さず、画素の値を線形に混ぜる）
 * @param a 時間帯 a
 * @param b 時間帯 b
 * @param t 割合（0 = a、1 = b）
 * @param out 書き込み先
 * @returns out
 */
export function blendColorGradeLuts(a: TimeOfDay, b: TimeOfDay, t: number, out: Uint8Array): Uint8Array {
  const la = getColorGradeLut(a);
  const lb = getColorGradeLut(b);
  if (t <= 0 || a === b) {
    out.set(la);
    return out;
  }
  if (t >= 1) {
    out.set(lb);
    return out;
  }
  for (let i = 0; i < out.length; i++) out[i] = Math.round(la[i] + (lb[i] - la[i]) * t);
  return out;
}

/** 陽炎・色収差の持続時間（秒） */
export const SHOCK_DURATION_SEC = 0.45;

/**
 * 爆発の衝撃の強さ（0〜1）。カメラの揺れと同じ距離減衰で、大爆発の中心を 1 とする
 * @param explosionClass 爆発の種類
 * @param distanceMeters 自機から爆発までの距離（m）
 * @returns 強さ
 */
export function computeShockStrength(explosionClass: ExplosionClass, distanceMeters: number): number {
  const max = computeExplosionShakeAmplitude('EXPLODE_LARGE', 0);
  if (max <= 0) return 0;
  return clamp01(computeExplosionShakeAmplitude(explosionClass, distanceMeters) / max);
}

/**
 * 発生からの経過時間による衝撃の減衰（1 → 0、二乗で素早く消える）
 * @param elapsedSec 経過時間（秒）
 * @returns 減衰率
 */
export function shockImpulseAt(elapsedSec: number): number {
  const t = 1 - elapsedSec / SHOCK_DURATION_SEC;
  return t <= 0 ? 0 : t * t;
}
