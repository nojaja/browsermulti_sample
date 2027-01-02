import { describe, expect, it } from 'vitest';
import { cellSpan, evenPositions, insertIntoCells, packCellKey, pushToCell } from '../../../src/domain/math/cellGrid';

describe('平面を区切るマス', () => {
  it('列と行の組ごとに違うキーになる（負の番号も含む）', () => {
    expect(packCellKey(3, -2)).toBe(-2 * 65536 + 3);
    const range = [-32768, -1, 0, 1, 32767];
    const keys = range.flatMap((x) => range.map((y) => packCellKey(x, y)));
    expect(new Set(keys).size).toBe(25);
  });

  it('行 ±16383 までのキーは 31bit の小整数に収まる', () => {
    const keys = [-16383, 0, 16383].flatMap((y) => [-32768, 0, 32767].map((x) => packCellKey(x, y)));
    expect(keys.filter((key) => Math.abs(key) >= 2 ** 30)).toEqual([]);
  });

  it('2 つの座標がまたがるマスを、両端を含めて小さい順に返す', () => {
    expect(cellSpan(5, 45, 20)).toEqual([0, 1, 2]);
    expect(cellSpan(45, 5, 20)).toEqual([0, 1, 2]);
    expect(cellSpan(-21, 20, 20)).toEqual([-2, -1, 0, 1]);
    expect(cellSpan(7, 7, 20)).toEqual([0]);
  });

  it('要素は範囲が重なるすべてのマスに、登録した順に入る', () => {
    const cells = new Map<number, string[]>();
    insertIntoCells(cells, { minX: -5, minY: 3, maxX: 5, maxY: 12 }, 10, 'a');
    insertIntoCells(cells, { minX: 1, minY: 1, maxX: 2, maxY: 2 }, 10, 'b');
    expect([...cells]).toEqual([
      [packCellKey(-1, 0), ['a']],
      [packCellKey(0, 0), ['a', 'b']],
      [packCellKey(-1, 1), ['a']],
      [packCellKey(0, 1), ['a']],
    ]);
  });

  it('マスの一覧へ、無ければ作って足す', () => {
    const cells = new Map([['x', [1]]]);
    pushToCell(cells, 'x', 2);
    pushToCell(cells, 'y', 3);
    expect([...cells]).toEqual([
      ['x', [1, 2]],
      ['y', [3]],
    ]);
  });
});

describe('一定間隔の位置', () => {
  it('始点から終点まで並び、終点ちょうどを含む', () => {
    expect(evenPositions(2, 10, 4)).toEqual([2, 6, 10]);
    expect(evenPositions(2, 9.9, 4)).toEqual([2, 6]);
    expect(evenPositions(5, 5, 4)).toEqual([5]);
  });

  it('負の間隔では減っていく', () => {
    expect(evenPositions(9, 4, -2)).toEqual([9, 7, 5]);
    expect(evenPositions(3, 4, -2)).toEqual([]);
  });

  it('小数の間隔でも終点を落とさない', () => {
    // 0.3 / 0.1 は 2.9999…96 になる
    expect(evenPositions(0, 0.3, 0.1)).toHaveLength(4);
  });

  it('終点が始点より手前なら空', () => {
    expect(evenPositions(5, 4.9, 4)).toEqual([]);
    expect(evenPositions(50, 0, 4)).toEqual([]);
  });
});
