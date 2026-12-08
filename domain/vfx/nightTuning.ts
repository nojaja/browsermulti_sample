/**
 * 夜の見え方の調整（visual_update_daytime_tokyo_spec §10.11）
 *
 * 「夜が暗すぎる」への 5 つの対策（窓明かりのこぼれ光・店舗の 1 階の明かり・夜の環境光・夜の色調と露出・夜の霧の色）の
 * 度合いを、設定のスライダーの倍率 k（0〜2、既定 1）で変える。効きの重み w は時間帯の補間で昼 0・夕方 0.4・夜 1。
 * 描画側はこの結果を光・霧・uniform へ写すだけにする。計算は書き込み先を使い回し、割り当てをしない。
 */

import type { DayBlend, DayPhase } from './dayCycle';
import { dayBlendWeight } from './dayCycle';

/** 調整の項目 */
export interface NightTuning {
  /** 窓明かりのこぼれ光（§10.10） */
  windowSpill: number;
  /** 店舗の 1 階の明かり */
  shopFront: number;
  /** 夜の環境光（月明かり・街の明かりの空からの照り返し） */
  ambient: number;
  /** 夜の色調と露出 */
  exposure: number;
  /** 夜の霧の色 */
  fog: number;
}

/** 項目の並び（設定画面の並び） */
export const NIGHT_TUNING_KEYS: ReadonlyArray<keyof NightTuning> = [
  'windowSpill',
  'shopFront',
  'ambient',
  'exposure',
  'fog',
];

/** 倍率の上限 */
export const NIGHT_TUNING_MAX = 2;

/** 既定（すべて 1） */
export const DEFAULT_NIGHT_TUNING: Readonly<NightTuning> = Object.freeze({
  windowSpill: 1,
  shopFront: 1,
  ambient: 1,
  exposure: 1,
  fog: 1,
});

/**
 * 保存された値を調整の項目へ直す（範囲外は 0〜2 へ切り詰め、欠け・数でない値は既定）
 * @param v 保存された値
 * @returns 調整の項目（新しいオブジェクト）
 */
export function normalizeNightTuning(v: unknown): NightTuning {
  const src = (typeof v === 'object' && v !== null ? v : {}) as Record<string, unknown>;
  const out: NightTuning = { ...DEFAULT_NIGHT_TUNING };
  for (const k of NIGHT_TUNING_KEYS) {
    const x = src[k];
    if (typeof x === 'number' && Number.isFinite(x)) out[k] = Math.min(NIGHT_TUNING_MAX, Math.max(0, x));
  }
  return out;
}

/** 時間帯ごとの効きの重み */
const NIGHT_TUNE_WEIGHTS: Readonly<Record<DayPhase, number>> = { noon: 0, dusk: 0.4, night: 1 };

/**
 * 効きの重み（昼 0・夕方 0.4・夜 1）
 * @param blend 時間帯の補間
 * @returns 0〜1
 */
export function nightTuneWeight(blend: DayBlend): number {
  return dayBlendWeight(blend, NIGHT_TUNE_WEIGHTS);
}

/**
 * 2 つの 16 進の色を成分ごとに混ぜる
 * @param a 色 a
 * @param b 色 b
 * @param t 割合（0 = a）
 * @returns 色
 */
function lerpHex(a: number, b: number, t: number): number {
  let out = 0;
  for (const shift of [16, 8, 0]) {
    const ca = (a >> shift) & 0xff;
    const cb = (b >> shift) & 0xff;
    out |= Math.round(ca + (cb - ca) * t) << shift;
  }
  return out;
}

/** 夜の環境光を寄せる淡い青・足す強さ・色を寄せる割合 */
export const NIGHT_SKY_AMBIENT_HEX = 0x9fb6e6;
const NIGHT_AMBIENT_INTENSITY = 0.35;
const NIGHT_AMBIENT_TINT = 0.5;

/**
 * 夜の環境光（半球光の強さに 0.35kw を足し、色を淡い青へ min(1, 0.5kw) 寄せる）
 * @param baseHex パレットの環境光の色
 * @param baseIntensity パレットの環境光の強さ
 * @param k 倍率
 * @param w 効きの重み
 * @param out 書き込み先
 * @param out.hex 色
 * @param out.intensity 強さ
 * @returns out
 */
export function nightAmbient(
  baseHex: number,
  baseIntensity: number,
  k: number,
  w: number,
  out: { hex: number; intensity: number },
): { hex: number; intensity: number } {
  const kw = k * w;
  out.intensity = baseIntensity + NIGHT_AMBIENT_INTENSITY * kw;
  out.hex = kw > 0 ? lerpHex(baseHex, NIGHT_SKY_AMBIENT_HEX, Math.min(1, NIGHT_AMBIENT_TINT * kw)) : baseHex;
  return out;
}

/** 露出・ガンマの係数 */
const NIGHT_EXPOSURE_GAIN = 0.35;
const NIGHT_GAMMA_LIFT = 0.25;

/**
 * 夜の色調と露出（露出 1 + 0.35kw、ガンマ 1 / (1 + 0.25kw)。ガンマ < 1 のべき乗で暗部だけを持ち上げる）
 * @param k 倍率
 * @param w 効きの重み
 * @param out 書き込み先
 * @param out.exposure 露出
 * @param out.gamma べき乗の指数
 * @returns out
 */
export function nightTone(
  k: number,
  w: number,
  out: { exposure: number; gamma: number },
): { exposure: number; gamma: number } {
  const kw = k * w;
  out.exposure = 1 + NIGHT_EXPOSURE_GAIN * kw;
  out.gamma = 1 / (1 + NIGHT_GAMMA_LIFT * kw);
  return out;
}

/** 夜の霧を寄せる明るい紺・寄せる割合 */
export const NIGHT_FOG_GLOW_HEX = 0x2c3f70;
const NIGHT_FOG_TINT = 0.6;

/**
 * 夜の霧の色（街の明かりがにじんだ明るい紺へ min(1, 0.6kw) 寄せる）
 * @param baseHex パレットの霧の色
 * @param k 倍率
 * @param w 効きの重み
 * @returns 色
 */
export function nightFogHex(baseHex: number, k: number, w: number): number {
  const kw = k * w;
  return kw > 0 ? lerpHex(baseHex, NIGHT_FOG_GLOW_HEX, Math.min(1, NIGHT_FOG_TINT * kw)) : baseHex;
}
