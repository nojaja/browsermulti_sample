/**
 * 公園と広場の境の形（env_water_grass_and_emergency_vfx_spec §3.5）
 *
 * 水域と同じ表示格子のセルで、公園の隅の重みの割合を求め、場所ごとにゆらぐしきい値と比べる。
 * しきい値は必ず半分より公園側にあるので、公園の角は斜めに切れ、まっすぐな辺も公園の側へ不規則に入り込む。
 */

import { smoothstep } from '../math/scalar';

/** 表示格子のセルと、4 隅の地表の種別 */
export interface GroundCell {
  /** セルの中心 [m] */
  cellX: number;
  cellY: number;
  /** 公園の隅のビット（並びは dualGridWater と同じ） */
  parkMask: number;
  /** 水の隅のビット */
  waterMask: number;
}

/** セルの半分の長さ [m] */
export const GROUND_CELL_HALF = 5;

/** 芝になる公園の割合の、下限と上限 */
export const PARK_EDGE_RANGE = [0.52, 0.88] as const;

/** しきい値をゆらす波の、向きごとの波数 [rad/m] と位相（GLSL 版と共有する） */
const WAVES = [
  { x: 0.23, y: 0.11, phase: 0, weight: 0.42 },
  { x: -0.13, y: 0.27, phase: 2.1, weight: 0.38 },
  { x: 0.71, y: -0.63, phase: 4.4, weight: 0.2 },
] as const;

const EDGE_MIDDLE = (PARK_EDGE_RANGE[0] + PARK_EDGE_RANGE[1]) / 2;
const EDGE_SWING = (PARK_EDGE_RANGE[1] - PARK_EDGE_RANGE[0]) / 2;

/**
 * 芝になる公園の割合のしきい値（場所ごとになめらかにゆらぐ）
 * @param x X 座標 [m]
 * @param y Y 座標 [m]
 * @returns しきい値
 */
export function parkEdgeThreshold(x: number, y: number): number {
  let wave = 0;
  for (const w of WAVES) wave += w.weight * Math.sin(x * w.x + y * w.y + w.phase);
  return EDGE_MIDDLE + EDGE_SWING * wave;
}

/**
 * セルの中の位置の、終わりの側の重み。両端で傾きが 0 になり、隣のセルとの境で縁が折れない
 * @param t セル内座標（-1..1）
 * @returns 重み（0..1）
 */
function easedWeight(t: number): number {
  return smoothstep(-1, 1, t);
}

/**
 * 陸の隅の重みのうち、公園の割合。水の隅は数えないので、隣のセルとの共有辺で値が一致する
 * @param parkMask 公園の隅のビット
 * @param waterMask 水の隅のビット
 * @param u セル内 X（-1..1）
 * @param v セル内 Y（-1..1）
 * @returns 割合（陸の隅が無ければ 0）
 */
export function parkShare(parkMask: number, waterMask: number, u: number, v: number): number {
  const east = easedWeight(u);
  const south = easedWeight(v);
  let park = 0;
  let land = 0;
  // 隅は北西・北東・南西・南東の順（植栽の候補の点ごとに呼ぶため、配列を作らない）
  for (let i = 0; i < 4; i++) {
    if ((waterMask >> i) & 1) continue;
    const weight = (i & 1 ? east : 1 - east) * (i & 2 ? south : 1 - south);
    land += weight;
    if ((parkMask >> i) & 1) park += weight;
  }
  return land > 1e-6 ? park / land : 0;
}

/**
 * 芝か舗装か
 * @param cell セル
 * @param x X 座標 [m]
 * @param y Y 座標 [m]
 * @returns 正なら芝、負なら舗装
 */
export function parkEdgeField(cell: GroundCell, x: number, y: number): number {
  const [u, v] = [(x - cell.cellX) / GROUND_CELL_HALF, (y - cell.cellY) / GROUND_CELL_HALF];
  return parkShare(cell.parkMask, cell.waterMask, u, v) - parkEdgeThreshold(x, y);
}

/**
 * GLSL の小数
 * @param value 値
 * @returns 小数点を含む表記
 */
const glsl = (value: number): string => value.toFixed(4);

/** parkEdgeField の GLSL 版（dualGridBit を使うので、DUAL_GRID_SDF_GLSL の後に置く） */
export const PARK_EDGE_GLSL = `
float parkEdgeField(vec2 p, vec2 world, float parkMask, float waterMask) {
  vec2 far = smoothstep(vec2(-1.0), vec2(1.0), p);
  vec4 weight = vec4((1.0 - far.x) * (1.0 - far.y), far.x * (1.0 - far.y), (1.0 - far.x) * far.y, far.x * far.y);
  vec4 park = vec4(dualGridBit(parkMask, 1.0), dualGridBit(parkMask, 2.0), dualGridBit(parkMask, 4.0), dualGridBit(parkMask, 8.0));
  vec4 water = vec4(dualGridBit(waterMask, 1.0), dualGridBit(waterMask, 2.0), dualGridBit(waterMask, 4.0), dualGridBit(waterMask, 8.0));
  float land = dot(weight, 1.0 - water);
  float share = land > 1e-6 ? dot(weight, park) / land : 0.0;
  float wave = ${WAVES.map((w) => `${glsl(w.weight)} * sin(dot(world, vec2(${glsl(w.x)}, ${glsl(w.y)})) + ${glsl(w.phase)})`).join(' + ')};
  return share - (${glsl(EDGE_MIDDLE)} + ${glsl(EDGE_SWING)} * wave);
}
`;
