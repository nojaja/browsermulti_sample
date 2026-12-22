/**
 * 接地高さ・当たり判定の高速化で導入した密な空間インデックス
 * （denseCellIndex / triangleGrid / BuildingBucketGrid）の境界条件を検証する。
 * いずれも元の Map 版と同じ結果（範囲外・NaN は「該当なし」、同一セルは登録順）を返すこと。
 */
import { describe, expect, it } from 'vitest';
import { buildDenseCellIndex, denseCellAt } from '../src/domain/math/denseCellIndex';
import {
  TRIANGLE_GRID_METERS,
  TriangleGridBuilder,
  triangleGridContains,
  triangleGridHeightAt,
} from '../src/domain/road/triangleGrid';
import { BOX_BUCKET_METERS, BuildingBucketGrid, toBucketCoord } from '../src/game-app/game/systems/BuildingBucketGrid';
import type { BuildingCollisionBox } from '../src/map/MapData';

/**
 * セル番号 cell に載っている要素番号を登録順に返す
 * @param index 空間インデックス
 * @param cell セル番号
 * @returns 要素番号の配列
 */
function itemsAt(index: ReturnType<typeof buildDenseCellIndex>, cell: number): number[] {
  return Array.from(index.cellItems.subarray(index.cellStart[cell], index.cellStart[cell + 1]));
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

  it('格子の外と NaN は -1、要素なしは空の格子になる', () => {
    const index = buildDenseCellIndex([{ gx0: 0, gx1: 1, gy0: 0, gy1: 1 }]);
    expect(denseCellAt(index, -1, 0)).toBe(-1);
    expect(denseCellAt(index, 2, 0)).toBe(-1);
    expect(denseCellAt(index, 0, 2)).toBe(-1);
    expect(denseCellAt(index, Number.NaN, 0)).toBe(-1);
    expect(denseCellAt(index, 0, Number.NaN)).toBe(-1);
    const empty = buildDenseCellIndex([]);
    expect(empty.spanX * empty.spanY).toBe(0);
    expect(denseCellAt(empty, 0, 0)).toBe(-1);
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
  });

  it('三角形を 1 枚も持たない格子はどこも該当なし', () => {
    const grid = new TriangleGridBuilder().build();
    expect(triangleGridHeightAt(grid, 0, 0)).toBeNull();
    expect(triangleGridContains(grid, 0, 0)).toBe(false);
  });
});

describe('BuildingBucketGrid', () => {
  /**
   * 建物矩形を作る
   * @param minX 最小 X
   * @param maxX 最大 X
   * @param minY 最小 Y
   * @param maxY 最大 Y
   * @returns 建物矩形
   */
  const box = (minX: number, maxX: number, minY: number, maxY: number): BuildingCollisionBox =>
    ({ minX, maxX, minY, maxY }) as BuildingCollisionBox;

  it('矩形が重なる全バケットへ登録順に入り、範囲外・NaN・空のバケットは undefined', () => {
    const a = box(-5, 5, 0, 10);
    const b = box(1, 30, 1, 2);
    const grid = BuildingBucketGrid.build([a, b]);
    expect(grid.get(-1, 0)).toEqual([a]);
    expect(grid.get(0, 0)).toEqual([a, b]);
    expect(grid.get(1, 0)).toEqual([b]);
    expect(grid.get(2, 0)).toBeUndefined();
    expect(grid.get(0, 1)).toBeUndefined();
    expect(grid.get(Number.NaN, 0)).toBeUndefined();
    expect(BuildingBucketGrid.build([]).get(0, 0)).toBeUndefined();
  });

  it('矩形検索は重なる空でないバケットを by → bx の順に集め、出力先を詰め直す', () => {
    const a = box(-5, 5, 0, 10);
    const b = box(1, 30, 1, 2);
    const c = box(0, 1, 25, 26);
    const grid = BuildingBucketGrid.build([a, b, c]);
    const out: BuildingCollisionBox[][] = [[a], [b], [c], [a]];
    expect(grid.listsInRect(-1, 21, 0, 21, out)).toBe(out);
    expect(out).toEqual([[a], [a, b], [b], [c]]);
    expect(grid.listsInRect(0, 0, 0, 0, out)).toEqual([[a, b]]);
    expect(grid.listsInRect(40, 60, 0, 30, out)).toEqual([]);
    expect(grid.listsInRect(-100, -50, -100, 100, out)).toEqual([]);
  });

  it('矩形検索は格子の外へはみ出た範囲・無限大・NaN でも格子の中だけを調べて終わる', () => {
    const a = box(-5, 5, 0, 10);
    const b = box(1, 30, 1, 2);
    const grid = BuildingBucketGrid.build([a, b]);
    const out: BuildingCollisionBox[][] = [];
    const inf = Number.POSITIVE_INFINITY;
    expect(grid.listsInRect(-inf, inf, -inf, inf, out)).toEqual([[a], [a, b], [b]]);
    expect(grid.listsInRect(inf, inf, 0, 1, out)).toEqual([]);
    expect(grid.listsInRect(-inf, -inf, 0, 1, out)).toEqual([]);
    expect(grid.listsInRect(0, 1, inf, inf, out)).toEqual([]);
    expect(grid.listsInRect(Number.NaN, Number.NaN, 0, 1, out)).toEqual([]);
    expect(grid.listsInRect(0, 1, Number.NaN, Number.NaN, out)).toEqual([]);
    expect(BuildingBucketGrid.build([]).listsInRect(-inf, inf, -inf, inf, out)).toEqual([]);
  });

  it('検索側のバケット座標は BOX_BUCKET_METERS 刻みの切り捨て', () => {
    expect(toBucketCoord(0)).toBe(0);
    expect(toBucketCoord(BOX_BUCKET_METERS - 0.001)).toBe(0);
    expect(toBucketCoord(BOX_BUCKET_METERS)).toBe(1);
    expect(toBucketCoord(-0.001)).toBe(-1);
  });
});
