import { describe, expect, it } from 'vitest';
import { boundsOverlap, pointsBounds, signedArea } from '../src/domain/math/bounds';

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
