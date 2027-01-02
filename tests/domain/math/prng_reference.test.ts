import { describe, expect, it } from 'vitest';
import { mulberry32, selectBlueprintRendezvous } from '../../../src/domain/math/prng';
import type { BlueprintSlot } from '../../../src/domain/schema/mapSchema';

const MASK = 0xffffffffn;

/**
 * 多倍長整数で計算した Mulberry32（32bit 演算を使う実装とは別の方法）
 * @param seed シード
 * @param count 個数
 * @returns 乱数の列
 */
function referenceMulberry(seed: number, count: number): number[] {
  let state = BigInt(seed) & MASK;
  return Array.from({ length: count }, () => {
    state = (state + 0x6d2b79f5n) & MASK;
    let t = ((state ^ (state >> 15n)) * (state | 1n)) & MASK;
    t = ((t + (((t ^ (t >> 7n)) * (t | 61n)) & MASK)) & MASK) ^ t;
    return Number(t ^ (t >> 14n)) / 2 ** 32;
  });
}

/**
 * 多倍長整数で計算した、座標・シード・ID の 0〜1 のハッシュ
 * @param x ワールド X
 * @param y ワールド Y
 * @param seed シード
 * @param key 候補の ID
 * @returns 0 より大きく 1 より小さい値
 */
function referenceHash(x: number, y: number, seed: number, key: string): number {
  const [xi, yi] = [x, y].map((v) => BigInt.asUintN(32, BigInt(Math.round(v * 100))));
  const parts = [xi & 0xffffn, xi >> 16n, yi & 0xffffn, yi >> 16n, ...[...key].map((c) => BigInt(c.charCodeAt(0)))];
  let h = 2166136261n ^ BigInt(seed);
  for (const part of parts) h = ((h ^ part) * 16777619n) & MASK;
  h = ((h ^ (h >> 16n)) * 0x85ebca6bn) & MASK;
  h ^= h >> 13n;
  return (Number(h) + 0.5) / 2 ** 32;
}

describe('決定論的な乱数', () => {
  it('Mulberry32 の参照計算と同じ列を返す', () => {
    for (const seed of [0, 1, 4242, 0xffffffff]) {
      const rand = mulberry32(seed);
      expect(Array.from({ length: 50 }, () => rand())).toEqual(referenceMulberry(seed, 50));
    }
  });

  it('建物の候補は、重みで割ったハッシュの対数が最も小さいものを選ぶ', () => {
    const slots = [
      { assetId: 'tower_a', weight: 3 },
      { assetId: 'shop_b', weight: 1 },
      { assetId: 'house_c', weight: 0.5 },
      { assetId: 'never', weight: 0 },
    ] as BlueprintSlot[];
    const counts = new Map<string, number>();
    const wrong: string[] = [];
    for (let i = 0; i < 2000; i++) {
      const [x, y] = [(i % 50) * 13.37 - 200, Math.floor(i / 50) * 8.11 - 100];
      const scores = slots.map((s) => -Math.log(referenceHash(x, y, 77, s.assetId)) / Math.max(1e-6, s.weight));
      const expected = slots[scores.indexOf(Math.min(...scores))].assetId;
      const actual = selectBlueprintRendezvous(slots, x, y, 77).assetId;
      counts.set(actual, (counts.get(actual) ?? 0) + 1);
      if (actual !== expected) wrong.push(`${x},${y}`);
    }
    expect(wrong).toEqual([]);
    // 選ばれる割合は重みに比例する（3 : 1 : 0.5）
    expect((counts.get('tower_a') ?? 0) / 2000).toBeCloseTo(3 / 4.5, 1);
    expect((counts.get('house_c') ?? 0) / 2000).toBeCloseTo(0.5 / 4.5, 1);
    expect(counts.get('never')).toBeUndefined();
    expect(() => selectBlueprintRendezvous([], 0, 0, 1)).toThrow('must not be empty');
  });

  it('同じ ID では大きい重みが優先され、下限に丸めた重みが同点なら先頭を維持する', () => {
    const zero: BlueprintSlot = { assetId: 'tower', weight: 0, span: [1, 1], alignToRoad: false };
    const negative = { ...zero, weight: -1 };
    const positive = { ...zero, weight: 1 };
    expect(selectBlueprintRendezvous([zero, negative], 15, -30, 7)).toBe(zero);
    expect(selectBlueprintRendezvous([zero, positive], 15, -30, 7)).toBe(positive);
  });
});
