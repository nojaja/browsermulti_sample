import { afterEach, describe, expect, it, vi } from 'vitest';
import { CoherentXSorter, sortNearlySortedByX } from '../../../src/domain/math/coherentSort';
import { mulberry32 } from '../../../src/domain/math/prng';

/**
 * 1 ティック分の変化を起こす（小さな移動・ときどき増減・ときどき全員の大移動）
 * @param items 今の要素
 * @param tick ティック番号
 * @param rand 乱数
 * @returns 変化後の要素
 */
function moveItems(items: { x: number }[], tick: number, rand: () => number): { x: number }[] {
  const scatter = tick % 50 === 49;
  for (const p of items) p.x = scatter ? Math.floor(rand() * 100) : p.x + Math.floor(rand() * 3) - 1;
  if (tick % 20 === 5) return items.filter(() => rand() < 0.95);
  if (tick % 20 === 15) return [...items, { x: Math.floor(rand() * 100) }, { x: 0 }];
  return items;
}

describe('前回の並びを使う X 座標ソート', () => {
  it('少しずつ動く列の並べ直しは、毎回の安定ソートと同じ順になる（同じ X・増減・大移動を含む）', () => {
    const rand = mulberry32(7);
    const sorter = new CoherentXSorter<{ x: number }>((p) => p.x);
    let items = Array.from({ length: 300 }, () => ({ x: Math.floor(rand() * 100) }));
    for (let tick = 0; tick < 200; tick++) {
      items = moveItems(items, tick, rand);
      const expected = [...items].sort((a, b) => a.x - b.x);
      const actual = [...items];
      sorter.sort(actual);
      expect(actual.every((p, i) => p === expected[i])).toBe(true);
    }
  });

  it('要素が増えて置き場を広げても、前回の並びを失わない', () => {
    const sorter = new CoherentXSorter<number>((v) => v);
    const first = Array.from({ length: 40 }, (_, i) => 40 - i);
    sorter.sort(first);
    for (const size of [64, 65, 300]) {
      const items = Array.from({ length: size }, (_, i) => (i * 37) % size);
      sorter.sort(items);
      expect(items).toEqual(Array.from({ length: size }, (_, i) => i));
    }
  });
});

describe('前回の並びを使う X 座標ソートの手間', () => {
  afterEach(() => vi.restoreAllMocks());

  /**
   * 並べ直しに通常のソートを使った回数
   * @param sorter 並べ替えの部品
   * @param items 並べる値
   * @returns 回数
   */
  function fullSorts(sorter: CoherentXSorter<number>, items: number[]): number {
    const spy = vi.spyOn(Int32Array.prototype, 'sort').mockClear();
    const expected = [...items].sort((a, b) => a - b);
    sorter.sort(items);
    expect(items).toEqual(expected);
    return spy.mock.calls.length;
  }

  it('要素 1 つあたりの移動が 8 回までなら、通常のソートを使わない', () => {
    /**
     * 逆順の列
     * @param n 要素数
     * @returns 移動が n(n-1)/2 回になる列
     */
    const reversed = (n: number): number[] => Array.from({ length: n }, (_, i) => n - i);
    // 17 個の逆順はちょうど 136 = 17 × 8 回、18 個は 153 > 144 回
    expect(fullSorts(new CoherentXSorter((v) => v), reversed(17))).toBe(0);
    expect(fullSorts(new CoherentXSorter((v) => v), reversed(18))).toBe(1);
  });

  it('大きく並べ替えた後は、前回と同じ順なら通常のソートを使わない', () => {
    const sorter = new CoherentXSorter<number>((v) => v);
    const items = Array.from({ length: 200 }, (_, i) => (i * 73) % 200);
    expect(fullSorts(sorter, [...items])).toBe(1);
    expect(fullSorts(sorter, [...items])).toBe(0);
    // 数個が入れ替わっただけ・後ろへ少し増えただけのとき
    const moved = items.map((v) => (v % 50 === 0 ? v + 3.5 : v));
    expect(fullSorts(sorter, [...moved, 500, 501])).toBe(0);
  });
});

describe('ほぼ並んでいる配列の X 座標ソート', () => {
  it('毎回の安定ソートと同じ順になる（同じ X を含む）', () => {
    const rand = mulberry32(11);
    let items = Array.from({ length: 80 }, () => ({ x: Math.floor(rand() * 40) }));
    for (let tick = 0; tick < 60; tick++) {
      items = moveItems(items, tick, rand);
      const expected = [...items].sort((a, b) => a.x - b.x);
      sortNearlySortedByX(items, (p) => p.x);
      expect(items.every((p, i) => p === expected[i])).toBe(true);
    }
  });

  it('並んでいる配列は、要素ごとに隣と 1 回ずつ比べるだけで済む', () => {
    const items = Array.from({ length: 50 }, (_, i) => i);
    const xOf = vi.fn((v: number) => v);
    sortNearlySortedByX(items, xOf);
    expect(xOf).toHaveBeenCalledTimes(98);
    sortNearlySortedByX([], xOf);
    expect(xOf).toHaveBeenCalledTimes(98);
  });
});
