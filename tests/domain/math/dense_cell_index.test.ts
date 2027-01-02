/**
 * 接地高さ・当たり判定の高速化で導入した密な空間インデックス
 * （denseCellIndex / triangleGrid）の境界条件を検証する。
 * いずれも元の Map 版と同じ結果（範囲外・NaN は「該当なし」、同一セルは登録順）を返すこと。
 */
import { describe, expect, it } from 'vitest';
import { buildDenseCellIndex, cellRangeOf, denseCellAt } from '../../../src/domain/math/denseCellIndex';
import {
  TRIANGLE_GRID_METERS,
  TriangleGridBuilder,
  triangleGridContains,
  triangleGridHeightAt,
} from '../../../src/domain/road/triangleGrid';

/**
 * セル番号 cell に載っている要素番号を登録順に返す
 * @param index 空間インデックス
 * @param cell セル番号
 * @returns 要素番号の配列
 */
function itemsAt(index: ReturnType<typeof buildDenseCellIndex>, cell: number): number[] {
  return Array.from(index.cellItems.subarray(index.cellStart[cell], index.cellEnd[cell]));
}

/**
 * 三角形 1 枚分の頂点 (x, 高さ, y) を作る
 * @param pts 3 頂点 [x, 高さ, y]
 * @returns 頂点配列
 */
function tri(pts: [number, number, number][]): Float32Array {
  return Float32Array.from(pts.flat());
}

describe('buildDenseCellIndex / denseCellAt', () => {
  it('要素の外接範囲だけを覆い、同じセル内は登録順に並ぶ', () => {
    const index = buildDenseCellIndex([
      { gx0: -1, gx1: 0, gy0: 2, gy1: 2 },
      { gx0: 0, gx1: 0, gy0: 2, gy1: 3 },
    ]);
    expect([index.minGx, index.minGy, index.spanX, index.spanY]).toEqual([-1, 2, 2, 2]);
    expect(itemsAt(index, denseCellAt(index, -1, 2))).toEqual([0]);
    expect(itemsAt(index, denseCellAt(index, 0, 2))).toEqual([0, 1]);
    expect(itemsAt(index, denseCellAt(index, 0, 3))).toEqual([1]);
    expect(itemsAt(index, denseCellAt(index, -1, 3))).toEqual([]);
  });

  it('格子の外と NaN は末尾の空のセル、要素なしは空の格子になる', () => {
    const index = buildDenseCellIndex([{ gx0: 0, gx1: 1, gy0: 0, gy1: 1 }]);
    const outside: Array<[number, number]> = [
      [-1, 0],
      [2, 0],
      [0, -1],
      [0, 2],
      [Number.NaN, 0],
      [0, Number.NaN],
    ];
    for (const [gx, gy] of outside) expect(denseCellAt(index, gx, gy)).toBe(4);
    expect([itemsAt(index, 3), itemsAt(index, 4)]).toEqual([[0], []]);
    expect([...index.cellStart]).toEqual([0, 1, 2, 3, 4, 4]);
    expect([...index.cellEnd]).toEqual([1, 2, 3, 4, 4]);
    const empty = buildDenseCellIndex([]);
    expect(empty.spanX * empty.spanY).toBe(0);
    expect(itemsAt(empty, denseCellAt(empty, 0, 0))).toEqual([]);
    expect([[...empty.cellStart], [...empty.cellEnd]]).toEqual([[0], [0]]);
  });

  it('外接範囲の両端が入るセルまでを範囲とする', () => {
    expect(cellRangeOf({ minX: -1, maxX: 8, minY: 4, maxY: 15.9 }, 4)).toEqual({ gx0: -1, gx1: 2, gy0: 1, gy1: 3 });
  });
});

describe('TriangleGrid', () => {
  const lower = tri([
    [0, 1, 0],
    [8, 1, 0],
    [0, 1, 8],
  ]);
  const upper = tri([
    [0, 3, 0],
    [8, 3, 0],
    [0, 3, 8],
  ]);

  it('含む三角形のうち上限以下で最も高い面を返し、外側・NaN・退化三角形は該当なし', () => {
    const builder = new TriangleGridBuilder();
    builder.add(lower, 0);
    builder.add(upper, 0);
    builder.add(
      tri([
        [0, 9, 0],
        [4, 9, 0],
        [8, 9, 0],
      ]),
      0,
    );
    const grid = builder.build();
    expect(grid.coef.length).toBe(20);
    expect(triangleGridHeightAt(grid, 1, 1)).toBeCloseTo(3);
    expect(triangleGridHeightAt(grid, 1, 1, 2)).toBeCloseTo(1);
    expect(triangleGridHeightAt(grid, 1, 1, 0.5)).toBeNull();
    expect(triangleGridHeightAt(grid, 7, 7)).toBeNull();
    expect(triangleGridHeightAt(grid, -TRIANGLE_GRID_METERS, 1)).toBeNull();
    expect(triangleGridHeightAt(grid, Number.NaN, 1)).toBeNull();
    expect(triangleGridContains(grid, 1, 1)).toBe(true);
    expect(triangleGridContains(grid, 7, 7)).toBe(false);
    expect(triangleGridContains(grid, Number.NaN, 1)).toBe(false);
  });

  it('辺上の点は許容誤差の範囲で内側として扱う', () => {
    const builder = new TriangleGridBuilder();
    builder.add(lower, 0);
    const grid = builder.build();
    expect(triangleGridHeightAt(grid, 4, 4)).toBeCloseTo(1);
    expect(triangleGridContains(grid, 4, 4)).toBe(true);
    expect(triangleGridContains(grid, 4.01, 4)).toBe(false);
    // 残る 2 辺（ちょうど x = 0・y = 0）も内側、わずかでも外れれば外側
    for (const [x, y] of [
      [0, 4],
      [4, 0],
    ]) {
      expect(triangleGridHeightAt(grid, x, y)).toBe(1);
      expect(triangleGridContains(grid, x, y)).toBe(true);
    }
    expect(triangleGridContains(grid, 2, -0.01)).toBe(false);
    expect(triangleGridContains(grid, -0.01, 2)).toBe(false);
  });

  it('三角形の外接範囲のセルだけに登録する', () => {
    const builder = new TriangleGridBuilder();
    builder.add(
      tri([
        [-3, 0, 5],
        [9, 0, 6],
        [2, 0, 13],
      ]),
      0,
    );
    // x は -3〜9（セル -1〜2）、y は 5〜13（セル 1〜3）
    const { minGx, minGy, spanX, spanY } = builder.build().index;
    expect([minGx, minGy, spanX, spanY]).toEqual([-1, 1, 4, 3]);
  });

  it('三角形を 1 枚も持たない格子はどこも該当なし', () => {
    const grid = new TriangleGridBuilder().build();
    expect(triangleGridHeightAt(grid, 0, 0)).toBeNull();
    expect(triangleGridContains(grid, 0, 0)).toBe(false);
  });

  it('組み立てた後は登録内容を手放し、先に作った格子はそのまま使える', () => {
    const builder = new TriangleGridBuilder();
    builder.add(lower, 0);
    const grid = builder.build();
    const next = builder.build();
    expect([next.coef.length, next.index.cellItems.length]).toEqual([0, 0]);
    expect(triangleGridHeightAt(next, 1, 1)).toBeNull();
    expect(triangleGridHeightAt(grid, 1, 1)).toBeCloseTo(1);
  });
});
