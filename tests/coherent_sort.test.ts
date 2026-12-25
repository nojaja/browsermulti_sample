import { describe, expect, it } from 'vitest';
import { CoherentXSorter } from '../src/domain/math/coherentSort';
import { mulberry32 } from '../src/domain/math/prng';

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
});
