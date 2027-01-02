import { describe, expect, it } from 'vitest';
import {
  BOX_BUCKET_METERS,
  BuildingBucketGrid,
  toBucketCoord,
} from '../../../../../src/game-app/game/systems/collision/BuildingBucketGrid';
import type { BuildingCollisionBox } from '../../../../../src/map/MapData';

/**
 * 当たり判定用の建物矩形を作る
 * @param minX 左端
 * @param minY 上端
 * @param maxX 右端
 * @param maxY 下端
 * @returns 建物矩形
 */
function box(minX: number, minY: number, maxX: number, maxY: number): BuildingCollisionBox {
  return { minX, minY, maxX, maxY } as BuildingCollisionBox;
}

/**
 * 指定のバケットだけに載る建物矩形を作る
 * @param bx バケット X
 * @param by バケット Y
 * @returns 建物矩形
 */
function boxIn(bx: number, by: number): BuildingCollisionBox {
  const [x, y] = [bx * BOX_BUCKET_METERS, by * BOX_BUCKET_METERS];
  return box(x + 1, y + 1, x + 19, y + 19);
}

/**
 * バケットを読む回数に上限を付けた格子を作る（範囲の切り詰めが壊れても、終わらないのではなく失敗させる）
 * @param boxes 建物矩形
 * @returns 格子
 */
function guardedGrid(boxes: BuildingCollisionBox[]): BuildingBucketGrid {
  const grid = BuildingBucketGrid.build(boxes);
  const holder = grid as unknown as { cells: unknown[] };
  let reads = 0;
  holder.cells = new Proxy(holder.cells, {
    /**
     * 読んだ回数を数える
     * @param target 元の配列
     * @param key 添字
     * @returns 要素
     */
    get(target, key) {
      if (++reads > 1000) throw new Error('格子の外まで調べている');
      return Reflect.get(target, key);
    },
  });
  return grid;
}

const INF = Number.POSITIVE_INFINITY;

describe('BuildingBucketGrid.get', () => {
  it('矩形が重なる全バケットへ登録順に入り、空のバケットは undefined', () => {
    const a = box(-5, 0, 5, 10);
    const b = box(1, 1, 30, 2);
    const c = box(1, 25, 2, 26);
    const grid = BuildingBucketGrid.build([a, b, c]);
    expect(grid.get(-1, 0)).toEqual([a]);
    expect(grid.get(0, 0)).toEqual([a, b]);
    expect(grid.get(1, 0)).toEqual([b]);
    expect(grid.get(0, 1)).toEqual([c]);
    expect(grid.get(1, 1)).toBeUndefined();
    expect(BuildingBucketGrid.build([]).get(0, 0)).toBeUndefined();
  });

  it.each([
    [1, 3],
    [1, 4],
    [1, 5],
    [4, 3],
    [4, 4],
    [2, 2],
    [3, 2],
    [2, 5],
    [3, 5],
    [Number.NaN, 3],
    [2, Number.NaN],
  ])('すべて埋まった格子でも、外のバケット (%s, %s) は隣の行を指さず undefined', (bx, by) => {
    const grid = BuildingBucketGrid.build([boxIn(2, 3), boxIn(3, 3), boxIn(2, 4), boxIn(3, 4)]);
    expect(grid.get(bx, by)).toBeUndefined();
  });
});

describe('BuildingBucketGrid.listsInRect', () => {
  const rows = [2, 3, 4].map((by) => [5, 6, 7].map((bx) => boxIn(bx, by)));
  const all = rows.flat().map((b) => [b]);

  it.each([
    ['左上の 1 つ', [101, 119, 41, 59], [[0, 0]]],
    ['右下の 1 つ', [141, 159, 81, 99], [[2, 2]]],
    [
      '境目をまたぐ 4 つ',
      [119, 121, 59, 61],
      [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ],
    ],
    [
      '左上へはみ出す範囲',
      [-500, 121, -500, 41],
      [
        [0, 0],
        [0, 1],
      ],
    ],
    [
      '右下へはみ出す範囲',
      [141, 900, 61, 900],
      [
        [1, 2],
        [2, 2],
      ],
    ],
    ['左の外', [0, 99, 41, 99], []],
    ['右の外', [160, 300, 41, 99], []],
    ['上の外', [101, 159, 0, 39], []],
    ['下の外', [101, 159, 100, 300], []],
  ] as const)('%sに重なるバケットだけを縦→横の順に集める', (_label, [minX, maxX, minY, maxY], cells) => {
    const grid = guardedGrid(rows.flat());
    expect(grid.listsInRect(minX, maxX, minY, maxY, [])).toEqual(cells.map(([r, c]) => [rows[r][c]]));
  });

  it('空のバケットは含めず、出力先を詰め直して返す', () => {
    const grid = guardedGrid([boxIn(2, 3), boxIn(4, 4)]);
    const out: BuildingCollisionBox[][] = [[], [], []];
    expect(grid.listsInRect(0, 200, 0, 200, out)).toBe(out);
    expect(out).toEqual([[boxIn(2, 3)], [boxIn(4, 4)]]);
    expect(grid.listsInRect(60, 79, 60, 79, out)).toEqual([]);
  });

  it('無限大の範囲は格子の中だけを調べて終わり、NaN の範囲は空になる', () => {
    const grid = guardedGrid(rows.flat());
    expect(grid.listsInRect(-INF, INF, -INF, INF, [])).toEqual(all);
    for (const [minX, maxX, minY, maxY] of [
      [INF, INF, 41, 99],
      [-INF, -INF, 41, 99],
      [101, 159, INF, INF],
      [101, 159, -INF, -INF],
      [Number.NaN, 159, 41, 99],
      [101, Number.NaN, 41, 99],
      [101, 159, Number.NaN, 99],
      [101, 159, 41, Number.NaN],
    ]) {
      expect(grid.listsInRect(minX, maxX, minY, maxY, [])).toEqual([]);
    }
    expect(guardedGrid([]).listsInRect(-INF, INF, -INF, INF, [])).toEqual([]);
  });
});

describe('clampBx / clampBy', () => {
  it('格子の中と 1 つ外までの座標に切り詰め、無限大でも有限の範囲になる', () => {
    const grid = BuildingBucketGrid.build([boxIn(2, 3), boxIn(5, 4)]);
    expect([-INF, 0, 1, 2, 5, 6, 7, INF].map((bx) => grid.clampBx(bx))).toEqual([1, 1, 1, 2, 5, 6, 6, 6]);
    expect([-INF, 1, 2, 3, 4, 5, 6, INF].map((by) => grid.clampBy(by))).toEqual([2, 2, 2, 3, 4, 5, 5, 5]);
    expect(grid.clampBx(Number.NaN)).toBeNaN();
  });
});

describe('toBucketCoord', () => {
  it('BOX_BUCKET_METERS 刻みの切り捨て', () => {
    expect([0, BOX_BUCKET_METERS - 0.001, BOX_BUCKET_METERS, -0.001].map(toBucketCoord)).toEqual([0, 0, 1, -1]);
  });
});
