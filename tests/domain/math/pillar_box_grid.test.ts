import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../../src/domain/math/prng';
import type { ViaductPillarBox } from '../../../src/domain/road/viaductStructure';
import { PillarBoxGrid, type PillarHitBox } from '../../../src/game-app/game/systems/collision/PillarBoxGrid';

/**
 * 橋脚を作る
 * @param x 中心 X
 * @param y 中心 Y
 * @param w 幅
 * @param d 奥行き
 * @returns 橋脚
 */
function pillarAt(x: number, y: number, w = 2, d = 4): ViaductPillarBox {
  return { x, y, w, d, zBottom: 1, zTop: 9, kind: 'column' };
}

/**
 * 範囲に重なる橋脚だけを残す
 * @param list 橋脚の一覧
 * @param minX 最小 X
 * @param maxX 最大 X
 * @param minY 最小 Y
 * @param maxY 最大 Y
 * @returns 重なる橋脚
 */
function overlapsIn(list: readonly PillarHitBox[], minX: number, maxX: number, minY: number, maxY: number) {
  return list.filter(({ box }) => maxX > box.minX && minX < box.maxX && maxY > box.minY && minY < box.maxY);
}

describe('高架橋脚の区画ごとの一覧', () => {
  it('中心と大きさから矩形を作り、高さの範囲を持たせる', () => {
    const [hit] = new PillarBoxGrid([pillarAt(100, 50)]).near(98, 102, 48, 52);
    expect(hit).toEqual({ box: { minX: 99, maxX: 101, minY: 48, maxY: 52 }, zBottom: 1, zTop: 9 });
  });

  it('遠い橋脚は一覧に含めず、同じ矩形を使い回す', () => {
    const grid = new PillarBoxGrid([pillarAt(100, 50), pillarAt(400, 50), pillarAt(100, 350)]);
    const near = grid.near(98, 102, 48, 52);
    expect(near).toHaveLength(1);
    expect(grid.near(98, 102, 48, 52)[0]).toBe(near[0]);
    expect(grid.near(248, 252, 198, 202)).toHaveLength(0);
  });

  it('縦横どちらかが 32m を超える範囲では、すべての橋脚を返す', () => {
    const grid = new PillarBoxGrid([pillarAt(100, 50), pillarAt(400, 50)]);
    expect(grid.near(80, 112, 40, 72)).toHaveLength(1);
    expect(grid.near(80, 112.5, 40, 60)).toHaveLength(2);
    expect(grid.near(90, 110, 40, 72.5)).toHaveLength(2);
  });

  it('範囲に重なる橋脚を漏らさず、総当たりと同じ順に 1 度ずつ返す', () => {
    const rand = mulberry32(11);
    const pillars = Array.from({ length: 400 }, () =>
      pillarAt(rand() * 300 - 100, rand() * 300 - 100, 1 + rand() * 6, 1 + rand() * 6),
    );
    const grid = new PillarBoxGrid(pillars);
    const everything = grid.near(-1000, 1000, -1000, 1000);
    expect(everything).toHaveLength(400);
    let hits = 0;
    for (let n = 0; n < 500; n++) {
      const minX = rand() * 300 - 110;
      const minY = rand() * 300 - 110;
      const maxX = minX + rand() * 32;
      const maxY = minY + rand() * 32;
      const overlapping = overlapsIn(everything, minX, maxX, minY, maxY);
      expect(overlapsIn(grid.near(minX, maxX, minY, maxY), minX, maxX, minY, maxY)).toEqual(overlapping);
      hits += overlapping.length;
    }
    expect(hits).toBeGreaterThan(500);
  });
});
