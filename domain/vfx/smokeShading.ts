/**
 * 煙のノイズ溶解と片側からの光（visual_update_daytime_tokyo_spec §8.1）
 *
 * タイヤ煙・爆発煙・炎上の煙の板ポリゴンに、寿命に応じたノイズ溶解
 * smoothstep(life × 0.72, life × 0.72 + 0.38, noise) と、板の上の擬似法線（半球）による
 * ハーフランバートの光を加える。ノイズは 64×64 のテクスチャを 1 回だけ読む。
 * GPU のシェーダはここの定数と同じ式を使う（src/engine/SmokeShading.ts）。
 */

import { computeSunLightPosition } from '../placement/projectedShadow';
import { tiledValueNoise } from '../math/valueNoise';

/** ノイズテクスチャの一辺のテクセル数 */
export const SMOKE_NOISE_SIZE = 64;
/** 溶解の始まりを寿命に比例して上げる係数（smoothstep の下端 = life × 0.72） */
export const SMOKE_DISSOLVE_LIFE_SCALE = 0.72;
/** 溶解の幅（smoothstep の上端 = 下端 + 0.38） */
export const SMOKE_DISSOLVE_WIDTH = 0.38;
/** 太陽と反対側の明るさ（ハーフランバート 0 のときの倍率） */
export const SMOKE_DARK_SIDE = 0.5;
/** 板の縁ほどノイズを下げて先に溶かす割合（noise × (1 − 0.9 r²)） */
export const SMOKE_EDGE_FADE = 0.9;
/** 板の座標（−1〜1）からノイズの UV への倍率（板 1 枚にノイズの塊が 3〜4 個） */
export const SMOKE_NOISE_UV_SCALE = 0.22;

/** 値ノイズの格子の大きさ [テクセル]（大きい塊・小さい塊） */
const CELL_COARSE = 8;
const CELL_FINE = 4;
/** 大きい塊の重み（残りが小さい塊） */
const COARSE_WEIGHT = 0.62;
/** 平均した値ノイズの幅を広げる倍率（0.5 を中心に） */
const CONTRAST = 1.7;

/** 太陽光の向き（Three.js 座標の単位ベクトル。x = ワールド X、y = 高さ、z = ワールド Y） */
export const SMOKE_SUN_DIR: Readonly<{ x: number; y: number; z: number }> = Object.freeze(computeSunLightPosition(1));

let cachedNoise: Uint8Array<ArrayBuffer> | null = null;

/**
 * 煙のノイズテクスチャの画素（RGBA8。R = 2 段の値ノイズ、G・B = R、A = 255。上下左右がつながる）
 * 決定論的で、初回だけ生成して以後は同じ配列を返す。
 * @returns 一辺 SMOKE_NOISE_SIZE の RGBA 画素列（行 = Y、列 = X）
 */
export function getSmokeNoiseData(): Uint8Array<ArrayBuffer> {
  if (cachedNoise) return cachedNoise;
  const n = SMOKE_NOISE_SIZE;
  const out = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const raw =
        tiledValueNoise(i, j, CELL_COARSE, n, 41) * COARSE_WEIGHT +
        tiledValueNoise(i, j, CELL_FINE, n, 53) * (1 - COARSE_WEIGHT);
      const v = Math.round(Math.min(1, Math.max(0, 0.5 + (raw - 0.5) * CONTRAST)) * 255);
      const k = (j * n + i) * 4;
      out[k] = v;
      out[k + 1] = v;
      out[k + 2] = v;
      out[k + 3] = 255;
    }
  }
  cachedNoise = out;
  return out;
}

/**
 * GLSL と同じ smoothstep
 * @param e0 下端
 * @param e1 上端
 * @param x 値
 * @returns 0〜1
 */
function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/**
 * 寿命に応じたノイズ溶解の不透明度
 * @param life 寿命の進み（0 = 生まれた直後、1 = 消える）
 * @param noise ノイズ値（0〜1）
 * @returns 不透明度の倍率（0〜1）
 */
export function smokeDissolveAlpha(life: number, noise: number): number {
  const e0 = life * SMOKE_DISSOLVE_LIFE_SCALE;
  return smoothstep(e0, e0 + SMOKE_DISSOLVE_WIDTH, noise);
}

/**
 * 板の上の擬似法線（板を半球とみなす。板の座標 −1〜1、板の外は縁と同じ横向き）
 * @param qx 板の座標 X（−1〜1）
 * @param qy 板の座標 Y（−1〜1）
 * @returns 板のローカル座標の法線 [x, y, z]（z = 板の正面）
 */
export function smokePseudoNormal(qx: number, qy: number): [number, number, number] {
  const z = Math.sqrt(Math.max(0, 1 - qx * qx - qy * qy));
  const len = Math.hypot(qx, qy, z);
  return [qx / len, qy / len, z / len];
}

/**
 * ハーフランバート（dot(n, l) × 0.5 + 0.5）
 * @param nx 法線 X
 * @param ny 法線 Y
 * @param nz 法線 Z
 * @param lx 光の向き X
 * @param ly 光の向き Y
 * @param lz 光の向き Z
 * @returns 0〜1
 */
export function smokeHalfLambert(nx: number, ny: number, nz: number, lx: number, ly: number, lz: number): number {
  return (nx * lx + ny * ly + nz * lz) * 0.5 + 0.5;
}

/**
 * ハーフランバートの値から煙の色の倍率を求める（日なた側 1、反対側 SMOKE_DARK_SIDE）
 * @param halfLambert ハーフランバート（0〜1）
 * @returns 色の倍率
 */
export function smokeLightFactor(halfLambert: number): number {
  return SMOKE_DARK_SIDE + (1 - SMOKE_DARK_SIDE) * halfLambert;
}
