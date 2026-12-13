/**
 * 車両の煤・焦げ（visual_update_daytime_tokyo_spec §8.2）
 *
 * 車体のスライスのローカル座標から作るノイズマスクで、黒ずみと艶消しを加える。
 * 量は損傷段階（getVehicleDamageStage）と炎上状態から導く。GPU のシェーダはここの定数と同じ式を使う。
 */

/** 損傷段階 0〜5 ごとの煤の量（5 = 爆発済み） */
export const SOOT_BY_STAGE: readonly number[] = [0, 0.12, 0.3, 0.5, 0.75, 1];
/** 炎上中の煤の量の下限 */
export const SOOT_ON_FIRE_MIN = 0.6;
/** 煤の広がり（マスクの smoothstep の下端 = 1 − 量 × 1.15） */
export const SOOT_SPREAD = 1.15;
/** 煤のマスクの縁の幅 */
export const SOOT_EDGE = 0.25;
/** 煤の最大の黒ずみ（色 × (1 − 0.8 × マスク)） */
export const SOOT_DARKEN = 0.8;
/** 艶消し（明るい部分を量 × 0.45 だけ抑える） */
export const SOOT_MATTE = 0.45;
/** 車体のローカル座標 [m] からノイズの UV への倍率（塊が 0.6m 前後） */
export const SOOT_NOISE_UV_PER_METER = 0.2;

/**
 * 損傷段階と炎上状態から煤の量を求める
 * @param stage 損傷段階（0〜5。範囲外は端へ丸める）
 * @param onFire 炎上中か
 * @returns 煤の量（0〜1）
 */
export function computeVehicleSootAmount(stage: number, onFire: boolean): number {
  const idx = Number.isFinite(stage) ? Math.min(SOOT_BY_STAGE.length - 1, Math.max(0, Math.round(stage))) : 0;
  const base = SOOT_BY_STAGE[idx];
  return onFire ? Math.max(base, SOOT_ON_FIRE_MIN) : base;
}

/**
 * 煤のマスク（ノイズ値が高いところから煤が広がる）
 * @param noise ノイズ値（0〜1）
 * @param soot 煤の量（0〜1）
 * @returns マスク（0〜1）
 */
export function sootMaskAt(noise: number, soot: number): number {
  if (soot <= 0) return 0;
  const e0 = 1 - soot * SOOT_SPREAD;
  const t = Math.min(1, Math.max(0, (noise - e0) / SOOT_EDGE));
  return t * t * (3 - 2 * t);
}
