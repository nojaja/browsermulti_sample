import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../../src/domain/math/prng';
import { routeRoofPipe } from '../../../src/domain/placement/roofPipes';
import { AC_AISLE, type RooftopItem, type RooftopPlan, type Vec2 } from '../../../src/domain/placement/rooftopPlan';

/**
 * 屋上の設備（指定が無ければ 2m 角の冷却塔）
 * @param x 中心 X
 * @param y 中心 Y
 * @param patch 上書きする値
 * @returns 設備
 */
function item(x: number, y: number, patch: Partial<RooftopItem> = {}): RooftopItem {
  return { kind: 'cooling_tower', x, y, w: 2, d: 2, z: 10, h: 2, ring: 0, ...patch };
}

/**
 * 塔屋から設備までの配管の、折れ点の列
 * @param half 正方形の屋上の半分の幅 [m]
 * @param source 塔屋
 * @param target 接続先
 * @param obstacles ほかの設備
 * @returns 折れ点（配管を置けなければ空）
 */
function route(half: number, source: RooftopItem, target: RooftopItem, ...obstacles: RooftopItem[]): Vec2[][] {
  const ring: Vec2[] = [
    [-half, -half],
    [half, -half],
    [half, half],
    [-half, half],
  ];
  const plan = { z: 10, rings: [ring], items: [source, ...obstacles, target] } as unknown as RooftopPlan;
  // 帯は、中心線を四方へ 0.24m 広げた範囲
  return routeRoofPipe(plan, source, target).map((r) => [
    [Number((r.x0 + 0.24).toFixed(6)), Number((r.y0 + 0.24).toFixed(6))],
    [Number((r.x1 - 0.24).toFixed(6)), Number((r.y1 - 0.24).toFixed(6))],
  ]);
}

/**
 * 原点を中心とする配管の範囲に、設備か点検用の通路が掛かるか
 * @param other 設備
 * @param reachX 配管の横の半幅 [m]
 * @param reachY 配管の縦の半幅 [m]
 * @returns 掛かるか
 */
function isHit(other: RooftopItem, reachX: number, reachY: number): boolean {
  const aisleX = other.axis === 'y' ? AC_AISLE : 0;
  const aisleY = other.axis === 'x' ? AC_AISLE : 0;
  return (
    Math.abs(other.x + aisleX / 2) < reachX + (other.w + aisleX) / 2 &&
    Math.abs(other.y + aisleY / 2) < reachY + (other.d + aisleY) / 2
  );
}

const tower = item(-5, -5, { kind: 'penthouse' });
const target = item(5, 5);

describe('屋上の配管の経路', () => {
  it('横・縦の順に直角へ曲げ、ふさがれていれば縦・横の順にする', () => {
    const across: Vec2[][] = [
      [
        [-5, -5],
        [5, -5],
      ],
      [
        [5, -5],
        [5, 5],
      ],
    ];
    const upward: Vec2[][] = [
      [
        [-5, -5],
        [-5, 5],
      ],
      [
        [-5, 5],
        [5, 5],
      ],
    ];
    expect(route(12, tower, target)).toEqual(across);
    expect(route(12, tower, target, item(0, -5))).toEqual(upward);
    expect(route(12, tower, target, item(0, -5), item(0, 5))).toEqual([]);
    // 別の高さの設備は避けない
    expect(route(12, tower, target, item(0, -5, { z: 14 }))).toEqual(across);
    // 同じ高さに並んでいれば 1 本でつなぐ
    expect(route(12, tower, item(5, -5))).toEqual([across[0]]);
    // 折れ点が屋上の端に近すぎる
    expect(route(5.2, tower, target)).toEqual([]);
  });

  it('室外機の列へは、点検用の通路の側からつながない', () => {
    // X 方向に並ぶ列は +Y 側、Y 方向に並ぶ列は +X 側が通路
    const rowX = item(5, -5, { kind: 'ac_row', axis: 'x' });
    const rowY = item(-5, 5, { kind: 'ac_row', axis: 'y' });
    const above = item(-5, 5, { kind: 'penthouse' });
    const right = item(5, -5, { kind: 'penthouse' });
    expect(route(12, above, rowX)[0]).toEqual([
      [-5, -5],
      [-5, 5],
    ]);
    expect(route(12, right, rowY)[0]).toEqual([
      [-5, -5],
      [5, -5],
    ]);
    expect(route(12, tower, item(5, 5, { kind: 'ac_row', axis: 'x' }))).toHaveLength(2);
    // 真横・真上からは、通路の側だけがふさがる
    const ends = [-8, 8].flatMap((d) => [
      route(12, item(0, d), item(0, 0, { kind: 'ac_row', axis: 'x' })).length,
      route(12, item(d, 0), item(0, 0, { kind: 'ac_row', axis: 'y' })).length,
    ]);
    expect(ends).toEqual([1, 1, 0, 0]);
  });

  it('ほかの設備とその点検用の通路に、配管の幅が掛からない所だけに置く', () => {
    const rand = mulberry32(8);
    const counts = [0, 0];
    const wrong: string[] = [];
    for (let i = 0; i < 1200; i++) {
      const axis = ([undefined, 'x', 'y'] as const)[i % 3];
      const size = { w: 1 + rand() * 2, d: 1 + rand() * 2 };
      const other = item(rand() * 14 - 7, rand() * 8 - 4, {
        ...size,
        ...(axis ? { kind: 'ac_row' as const, axis } : {}),
      });
      const isVertical = i % 2 === 0;
      const [from, to] = isVertical ? [item(0, -5), item(0, 5)] : [item(-5, 0), item(5, 0)];
      const [reachX, reachY] = isVertical ? [0.24, 5.24] : [5.24, 0.24];
      const hits = isHit(other, reachX, reachY);
      counts[Number(hits)]++;
      if (route(12, from, to, other).length !== Number(!hits)) wrong.push(JSON.stringify({ isVertical, other }));
    }
    expect(wrong).toEqual([]);
    expect(Math.min(...counts)).toBeGreaterThan(200);
  });

  it('1,000m² 以上の大屋根だけ、設備の背後や脇へ回り込む', () => {
    const blocked = [item(0, -5), item(0, 5)];
    expect(route(15.7, tower, target, ...blocked)).toEqual([]);
    // 設備の端から 0.34m 離れた所を通る
    expect(route(15.9, tower, target, ...blocked)).toEqual([
      [
        [-5, -5],
        [-5, 3.66],
      ],
      [
        [-5, 3.66],
        [5, 3.66],
      ],
      [
        [5, 3.66],
        [5, 5],
      ],
    ]);
    // 縦の経路がふさがれていれば、横から回り込む
    const walls = [item(-5, 0), item(5, 0)];
    expect(route(20, tower, target, ...walls)).toEqual([
      [
        [-5, -5],
        [3.66, -5],
      ],
      [
        [3.66, -5],
        [3.66, 5],
      ],
      [
        [3.66, 5],
        [5, 5],
      ],
    ]);
  });

  it('背後がふさがれた設備へは、左右・上下の脇から、だんだん離れた所を試す', () => {
    /**
     * 通った縦の中心線と横の中心線
     * @param size 接続先の寸法
     * @param obstacles ほかの設備
     * @returns 折れ点の座標
     */
    const legs = (size: Partial<RooftopItem>, ...obstacles: RooftopItem[]): string[] =>
      route(24, tower, item(5, 5, size), ...obstacles).map(([a, b]) => `${a} → ${b}`);
    const small = { w: 0.6, d: 0.6 };
    // 接続先の幅と奥行が違っても、それぞれの端から 0.34m 離れる
    expect(legs({ w: 4, d: 3 }, item(0, -5), item(0, 5))).toEqual([
      '-5,-5 → -5,3.16',
      '-5,3.16 → 5,3.16',
      '5,3.16 → 5,5',
    ]);
    expect(legs({ w: 4, d: 3 }, item(-5, 0), item(5, 0))).toEqual([
      '-5,-5 → 2.66,-5',
      '2.66,-5 → 2.66,5',
      '2.66,5 → 5,5',
    ]);
    // 左脇: 背後へ抜ける手前で折れる
    expect(legs({}, item(-5, 0), item(5, 0), item(3.5, 4.4, small))).toEqual([
      '-5,-5 → 3.66,-5',
      '3.66,-5 → 3.66,3.66',
      '3.66,3.66 → 5,3.66',
      '5,3.66 → 5,5',
    ]);
    // 上脇: 上を通って左から入る
    expect(legs({}, item(3, -5), item(0, 4.2), item(5, 3.5, small))).toEqual([
      '-5,-5 → -5,6.34',
      '-5,6.34 → 3.66,6.34',
      '3.66,5 → 3.66,6.34',
      '3.66,5 → 5,5',
    ]);
    // 背後がふさがれていれば、1.5m 離れた所を通る
    expect(legs({}, item(0, -5), item(0, 5, { w: 2, d: 4 }))).toEqual([
      '-5,-5 → -5,2.16',
      '-5,2.16 → 5,2.16',
      '5,2.16 → 5,5',
    ]);
  });

  it('別の屋上・別の高さ・囲いの中の設備へはつながない', () => {
    expect(route(12, tower, item(5, 5, { ring: 1 }))).toEqual([]);
    expect(route(12, tower, item(5, 5, { z: 14 }))).toEqual([]);
    expect(route(12, tower, item(5, 5, { inYard: true }))).toEqual([]);
  });
});
