import { describe, expect, it } from 'vitest';
import {
  advanceLaneRouteIndex,
  isInsideTurningCircle,
  pickPursuitPoint,
  pursuitLookahead,
  segmentProgress,
} from '../src/game-app/game/systems/bot/BotPursuit';

/**
 * 点が期待位置にあるか調べる
 * @param p 点
 * @param p.x X
 * @param p.y Y
 * @param x 期待する X
 * @param y 期待する Y
 */
function expectPoint(p: { x: number; y: number }, x: number, y: number): void {
  expect(p.x).toBeCloseTo(x, 9);
  expect(p.y).toBeCloseTo(y, 9);
}

/**
 * 向きと距離で点を進める
 * @param p 起点
 * @param p.x X
 * @param p.y Y
 * @param angle 向き [rad]
 * @param dist 距離 [m]
 * @returns 進んだ点
 */
function ahead(p: { x: number; y: number }, angle: number, dist: number): { x: number; y: number } {
  return { x: p.x + Math.cos(angle) * dist, y: p.y + Math.sin(angle) * dist };
}

describe('先読み追従の基本計算（§15-2）', () => {
  it('先読み距離は速度 × 0.6 秒で、6〜16m に収める', () => {
    expect(pursuitLookahead(0)).toBe(6);
    expect(pursuitLookahead(20)).toBeCloseTo(12, 10);
    expect(pursuitLookahead(100)).toBe(16);
  });

  it('線分への射影位置を、範囲外も含めて返し、長さ 0 の線分では 1 を返す', () => {
    expect(segmentProgress(5, 5, { x: 1, y: 2 }, { x: 4, y: 6 })).toBeCloseTo(0.96, 10);
    expect(segmentProgress(-2, -2, { x: 1, y: 2 }, { x: 4, y: 6 })).toBeCloseTo(-1, 10);
    expect(segmentProgress(9, 9, { x: 1, y: 2 }, { x: 1, y: 2 })).toBe(1);
  });
});

describe('最小旋回円の内側判定（§15-3）', () => {
  it.each([
    // 速度 10m/s → 半径 5m
    [10, 3, 4, true],
    [10, 3, -4, true],
    [10, 3, 9.5, false],
    [10, 4.9, 1, false],
    [10, -3, 4, true],
    [10, 0, 7.1, true],
    // 低速では半径 3.5m を下限とする
    [1, 0, 6.9, true],
    [1, 0, 7.1, false],
  ])('速度 %f・前 %fm・横 %fm の点は内側か: %s', (speed, forward, lateral, inside) => {
    for (const angle of [0, 0.6, 2.5]) {
      const p = ahead(ahead({ x: 30, y: -20 }, angle, forward), angle + Math.PI / 2, lateral);
      expect(isInsideTurningCircle(30, -20, angle, speed, p.x, p.y)).toBe(inside);
    }
  });
});

describe('ウェイポイント番号の更新（§15-2）', () => {
  const route = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 20, y: 10 },
  ];

  it('番号 0 は始点を、それ以外は線分の終点を越えたら次へ進む', () => {
    expect(advanceLaneRouteIndex(-1, 0, route, 0)).toBe(0);
    expect(advanceLaneRouteIndex(0, 0, route, 0)).toBe(1);
    expect(advanceLaneRouteIndex(9.9, 0, route, 1)).toBe(1);
    expect(advanceLaneRouteIndex(10, 0, route, 1)).toBe(2);
  });

  it('越えた分をまとめて進めるが、最後の点からは進めない', () => {
    expect(advanceLaneRouteIndex(30, 30, route, 0)).toBe(3);
    expect(advanceLaneRouteIndex(30, 30, route, 3)).toBe(3);
    expect(advanceLaneRouteIndex(30, 30, [{ x: 0, y: 0 }], 0)).toBe(0);
  });
});

describe('先読みの目標点（§15-2）', () => {
  it('経路に射影した位置から、頂点をまたいで先読み距離だけ進んだ点を返す', () => {
    const straight = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 30, y: 0 },
    ];
    expectPoint(pickPursuitPoint(4, 1, straight, 1, 8), 12, 0);
    // 線分の手前・先にいるときは端から測る
    expectPoint(pickPursuitPoint(-5, 0, straight, 1, 8), 8, 0);
    expectPoint(pickPursuitPoint(12, 3, straight, 1, 8), 18, 0);
    const slanted = [
      { x: 0, y: 0 },
      { x: 6, y: 8 },
      { x: 12, y: 16 },
    ];
    expectPoint(pickPursuitPoint(3, 4, slanted, 1, 6), 6.6, 8.8);
  });

  it('番号 0 では自車の位置から測る', () => {
    const route = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
    ];
    expectPoint(pickPursuitPoint(-3, 4, route, 0, 2.5), -1.5, 2);
  });

  it('経路の残りが先読み距離より短ければ最後の点を返す', () => {
    const route = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
    ];
    expectPoint(pickPursuitPoint(4, 0, route, 1, 8), 10, 0);
  });

  it('同じ位置の点が続いていても進める', () => {
    const route = [
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 10, y: 0 },
    ];
    expectPoint(pickPursuitPoint(3, 1, route, 1, 8), 8, 0);
  });

  it('急な折れ点が自車から 6m を超えて先にあれば、角を切り込まず折れ点を返す', () => {
    const corner = [
      { x: 0, y: 0 },
      { x: 20, y: 0 },
      { x: 20, y: 20 },
    ];
    expectPoint(pickPursuitPoint(5, 0, corner, 1, 16), 20, 0);
    expectPoint(pickPursuitPoint(14, 0, corner, 1, 8), 20, 2);
    expectPoint(pickPursuitPoint(15, 0, corner, 1, 8), 20, 3);
    const north = [
      { x: 0, y: 0 },
      { x: 0, y: 20 },
      { x: 20, y: 20 },
    ];
    expectPoint(pickPursuitPoint(0, 5, north, 1, 16), 0, 20);
    expectPoint(pickPursuitPoint(0, 15, north, 1, 8), 3, 20);
  });

  it.each([
    [0.8, 0.8, false],
    [0.8, 1.3, false],
    [0.8, 1.5, true],
    [-0.8, -1.5, true],
    // 向きが ±180° をまたいでも、実際の折れ角で判定する
    [2.97, -2.97, false],
    [2.7, -2.7, true],
  ])('向き %f から %f への折れ点で止まるか: %s', (inAngle, outAngle, stops) => {
    const start = { x: 50, y: 60 };
    const vertex = ahead(start, inAngle, 20);
    const route = [start, vertex, ahead(vertex, outAngle, 20)];
    const car = ahead(start, inAngle, 10);
    const want = stops ? vertex : ahead(vertex, outAngle, 5);
    expectPoint(pickPursuitPoint(car.x, car.y, route, 1, 15), want.x, want.y);
  });
});
