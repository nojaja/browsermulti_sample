/**
 * 配置ブロックが建物を建てられない急斜面かどうかを、チャンクごとに 1 度だけ求める
 */
import { PLACEMENT_BLOCKS_PER_CHUNK, PLACEMENT_BLOCK_METERS } from '../../schema/mapSchema';
import type { TerrainSurface } from '../../terrain/terrainSurface';
import { blockCenter } from '../placement';
import { createChunkMemo } from './chunkMemo';
import { sampleRectTerrainMinMax } from './SurfacePads';

/** これより急な傾き [rad] は急斜面 */
const STEEP_SLOPE_RADIANS = 0.25;
/** ブロック内の高低差がこれ以上 [m] なら急斜面 */
const STEEP_RISE_METERS = 1.5;
/** 高低差を調べる範囲の一辺 [m] */
const SAMPLE_SIZE = PLACEMENT_BLOCK_METERS * 0.9;

const slopesOf = createChunkMemo<TerrainSurface, Uint8Array>();

/**
 * 指定ブロックが建物の建てられない急傾斜か判定する
 * @param surface 地形表面
 * @param wx 中心 X
 * @param wy 中心 Y
 * @returns 急傾斜なら true
 */
function isBlockSteepSlope(surface: TerrainSurface, wx: number, wy: number): boolean {
  if (surface.evaluate(wx, wy).slopeRadians > STEEP_SLOPE_RADIANS) return true;
  const { minZ, maxZ } = sampleRectTerrainMinMax(surface, wx, wy, SAMPLE_SIZE, SAMPLE_SIZE);
  return maxZ - minZ >= STEEP_RISE_METERS;
}

/**
 * チャンク内の全ブロックの急斜面の印（行優先。急斜面なら 1）。同じ地形なら同じ配列を返すので書き換えない
 * @param surface 地形表面（無ければすべて平地）
 * @param cx チャンク X
 * @param cy チャンク Y
 * @returns 急斜面の印
 */
export function getChunkSteepSlopes(surface: TerrainSurface | undefined, cx: number, cy: number): Uint8Array {
  const N = PLACEMENT_BLOCKS_PER_CHUNK;
  if (!surface) return new Uint8Array(N * N);
  return slopesOf(surface, cx, cy, () =>
    Uint8Array.from({ length: N * N }, (_, i) =>
      isBlockSteepSlope(surface, ...blockCenter(cx, cy, i % N, Math.floor(i / N))) ? 1 : 0,
    ),
  );
}
