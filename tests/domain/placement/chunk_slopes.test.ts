import { describe, expect, it, vi } from 'vitest';
import { createChunkMemo } from '../../../src/domain/placement/structures/chunkMemo';
import { getChunkSteepSlopes } from '../../../src/domain/placement/structures/ChunkSlopes';
import { PLACEMENT_BLOCK_METERS, PLACEMENT_BLOCKS_PER_CHUNK } from '../../../src/domain/schema/mapSchema';
import type { TerrainSurface } from '../../../src/domain/terrain/terrainSurface';

const N = PLACEMENT_BLOCKS_PER_CHUNK;

/**
 * 高さの式だけで決まる地形
 * @param height 高さの式
 * @param slopeRadians 傾きの式
 * @returns 地形表面
 */
function surfaceOf(height: (x: number, y: number) => number, slopeRadians: (x: number, y: number) => number) {
  return {
    evaluate: vi.fn((x: number, y: number) => ({ slopeRadians: slopeRadians(x, y) })),
    heightAt: height,
    meshHeightAt: height,
  } as unknown as TerrainSurface;
}

/** @returns 平らな傾き */
const level = () => 0;

/**
 * 急斜面のブロック番号の一覧
 * @param slopes 急斜面の印
 * @returns 番号
 */
const steepIndices = (slopes: Uint8Array): number[] => [...slopes.keys()].filter((i) => slopes[i] === 1);

describe('getChunkSteepSlopes: 建物を建てられない急斜面', () => {
  it('地形が無ければ、すべて平地とする', () => {
    const slopes = getChunkSteepSlopes(undefined, 0, 0);
    expect(slopes).toHaveLength(N * N);
    expect(steepIndices(slopes)).toEqual([]);
  });

  it('ブロックの中心の傾きが 0.25 rad を超えるブロックだけを、行優先の番号で示す', () => {
    // チャンク (1, 2) のブロック (3, 1) と (0, 2)。前者は 0.25 を超え、後者はちょうど
    const [ox, oy] = [N * PLACEMENT_BLOCK_METERS, 2 * N * PLACEMENT_BLOCK_METERS];
    /**
     * ブロックの中心か
     * @param x X
     * @param y Y
     * @param bx ブロック X
     * @param by ブロック Y
     * @returns 中心なら true
     */
    const isCenter = (x: number, y: number, bx: number, by: number) =>
      x === ox + (bx + 0.5) * PLACEMENT_BLOCK_METERS && y === oy + (by + 0.5) * PLACEMENT_BLOCK_METERS;
    const surface = surfaceOf(level, (x, y) => (isCenter(x, y, 3, 1) ? 0.26 : isCenter(x, y, 0, 2) ? 0.25 : 0));
    expect(steepIndices(getChunkSteepSlopes(surface, 1, 2))).toEqual([N + 3]);
  });

  it('傾きが緩くても、ブロックの内側 9 割で 1.5m 以上の段差があれば急斜面とする', () => {
    // ブロック (1, 0) の中心より東だけを高くする
    const edge = PLACEMENT_BLOCK_METERS * 1.5;
    /**
     * 段差のある地形
     * @param rise 段差 [m]
     * @returns 地形表面
     */
    const step = (rise: number) => surfaceOf((x) => (x > edge ? rise : 0), level);
    const steep = steepIndices(getChunkSteepSlopes(step(1.5), 0, 0));
    expect(steep).toEqual(Array.from({ length: N }, (_, by) => by * N + 1));
    expect(steepIndices(getChunkSteepSlopes(step(1.49), 0, 0))).toEqual([]);
    // ブロックの端 5% の中だけの段差は数えない
    const rim = surfaceOf(
      (x) => (x > PLACEMENT_BLOCK_METERS * 1.96 && x < PLACEMENT_BLOCK_METERS * 2.04 ? 9 : 0),
      level,
    );
    expect(steepIndices(getChunkSteepSlopes(rim, 0, 0))).toEqual([]);
  });

  it('同じ地形の同じチャンクは調べ直さない', () => {
    const surface = surfaceOf(level, level);
    const first = getChunkSteepSlopes(surface, 0, 0);
    expect(surface.evaluate).toHaveBeenCalledTimes(N * N);
    expect(getChunkSteepSlopes(surface, 0, 0)).toBe(first);
    expect(surface.evaluate).toHaveBeenCalledTimes(N * N);
    expect(getChunkSteepSlopes(surfaceOf(level, level), 0, 0)).not.toBe(first);
  });
});

describe('createChunkMemo: チャンクごとの結果の使い回し', () => {
  it('元のデータとチャンクの組ごとに 1 度だけ計算する', () => {
    const memo = createChunkMemo<object, string>();
    const [a, b] = [{}, {}];
    let calls = 0;
    /**
     * 結果を取り出す
     * @param source 元のデータ
     * @param cx チャンク X
     * @param cy チャンク Y
     * @returns 結果
     */
    const get = (source: object, cx: number, cy: number) => memo(source, cx, cy, () => `${++calls}`);
    expect([get(a, 1, 11), get(a, 11, 1), get(a, 1, 11), get(b, 1, 11), get(a, 11, 1)]).toEqual([
      '1',
      '2',
      '1',
      '3',
      '2',
    ]);
  });
});
