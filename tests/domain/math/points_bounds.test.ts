import { describe, expect, it } from 'vitest';
import {
  boundsOverlap,
  isBeyondSegmentBounds,
  isOutsidePackedBounds,
  pointBounds,
  pointsBounds,
  signedArea,
  isWithinBounds,
} from '../../../src/domain/math/bounds';

describe('pointsBounds: 点列の外接矩形', () => {
  it('負の座標を含む点の並び順によらず、軸ごとの最小と最大を返す', () => {
    expect(
      pointsBounds([
        [3, -7],
        [-2, 5],
        [9, 1],
      ]),
    ).toEqual({ minX: -2, maxX: 9, minY: -7, maxY: 5 });
  });

  it('点が無ければ、どの範囲とも重ならない矩形を返す', () => {
    expect(pointsBounds([])).toEqual({ minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity });
  });
});

describe('signedArea: 多角形の符号付き面積', () => {
  const quad: Array<[number, number]> = [
    [1, 1],
    [5, 2],
    [4, 6],
    [2, 5],
  ];

  it('+X から +Y の向きに回る多角形は正、逆回りは負になる', () => {
    // 頂点の外積の和: (2−5) + (30−8) + (20−12) + (2−5) = 24
    expect(signedArea(quad)).toBe(12);
    expect(signedArea([...quad].reverse())).toBe(-12);
  });

  it('面積を持たない形は 0', () => {
    expect(signedArea([])).toBe(0);
    expect(signedArea(quad.slice(0, 2))).toBe(0);
  });
});

describe('2 つの外接矩形の重なり', () => {
  const base = { minX: 0, maxX: 10, minY: 0, maxY: 10 };

  it.each([
    ['右で触れる', 10, 0, true],
    ['右に離れる', 10.5, 0, false],
    ['左で触れる', -5, 0, true],
    ['左に離れる', -5.5, 0, false],
    ['下で触れる', 0, 10, true],
    ['下に離れる', 0, 10.5, false],
    ['上で触れる', 0, -5, true],
    ['上に離れる', 0, -5.5, false],
  ])('一辺 5m の矩形が%sとき', (_, x, y, expected) => {
    expect(boundsOverlap(base, { minX: x, maxX: x + 5, minY: y, maxY: y + 5 })).toBe(expected);
  });
});

describe('矩形と線分の隙間', () => {
  const box = { minX: 10, maxX: 20, minY: -5, maxY: 5 };

  it.each([
    ['右', [24, 0, 30, 2], 4],
    ['左', [-9, 0, 7, 2], 3],
    ['下', [12, 11, 18, 40], 6],
    ['上', [12, -40, 18, -7], 2],
    ['右下（大きい方の軸）', [24, 14, 30, 40], 9],
    ['触れている', [20, 0, 30, 0], 0],
    ['X だけ重なる斜めの線', [0, 8, 40, 20], 3],
    ['横切る', [0, -20, 40, 20], -20],
  ])('%sにある線分では、離れている軸の距離になる', (_label, [x0, y0, x1, y1], expected) => {
    for (const seg of [
      { x0, y0, x1, y1 },
      { x0: x1, y0: y1, x1: x0, y1: y0 },
    ]) {
      expect(isBeyondSegmentBounds(box, seg, expected - 0.01)).toBe(true);
      expect(isBeyondSegmentBounds(box, seg, expected)).toBe(false);
    }
  });
});

describe('点と矩形', () => {
  it('1 点だけの矩形は、その点だけを囲む', () => {
    expect(pointBounds(3, -4)).toEqual({ minX: 3, maxX: 3, minY: -4, maxY: -4 });
  });

  it('詰めた配列の矩形を広げた範囲の外にある点を見分ける（縁の上は中）', () => {
    const packed = new Float64Array([0, 0, 0, 0, 10, -5, 20, 5]);
    /**
     * 2 つ目の矩形を 2 広げた範囲の外か
     * @param x X
     * @param y Y
     * @returns 外なら true
     */
    const isOutside = (x: number, y: number): boolean => isOutsidePackedBounds(packed, 4, x, y, 2);
    expect([isOutside(8, 0), isOutside(22, 0), isOutside(15, -7), isOutside(15, 7)]).toEqual([
      false,
      false,
      false,
      false,
    ]);
    expect([isOutside(7.9, 0), isOutside(22.1, 0), isOutside(15, -7.1), isOutside(15, 7.1)]).toEqual([
      true,
      true,
      true,
      true,
    ]);
  });
});

describe('isWithinBounds', () => {
  const box = { minX: 10, maxX: 20, minY: 40, maxY: 60 };

  it.each([
    [15, 50, true],
    [7, 50, true],
    [6.9, 50, false],
    [23, 50, true],
    [23.1, 50, false],
    [15, 37, true],
    [15, 36.9, false],
    [15, 63, true],
    [15, 63.1, false],
  ])('矩形を 3 広げた範囲に (%s, %s) が入るか: %s', (x, y, expected) => {
    expect(isWithinBounds(box, x, y, 3)).toBe(expected);
  });
});
