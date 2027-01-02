import { describe, expect, it } from 'vitest';
import { shapeFacadeRing } from '../../../src/map/buildings/Facade';

type Corner = [number, number];

/**
 * 原点から離れた長方形
 * @param w 幅 [m]
 * @param d 奥行 [m]
 * @returns 外周
 */
function box(w: number, d: number): Corner[] {
  return [
    [200, 500],
    [200 + w, 500],
    [200 + w, 500 + d],
    [200, 500 + d],
  ];
}

/**
 * 角から隣の角へ進んだ点
 * @param p 角
 * @param q 隣の角
 * @param distance 距離 [m]
 * @returns 点
 */
function toward(p: Corner, q: Corner, distance: number): Corner {
  const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
  return [p[0] + ((q[0] - p[0]) / length) * distance, p[1] + ((q[1] - p[1]) / length) * distance];
}

/**
 * 1 つの角を切った外周
 * @param ring 外周
 * @param index 角の番号
 * @param width 角から切る距離 [m]
 * @param isCurved 丸めるか（二次ベジェ曲線を 3 等分する）
 * @returns 外周
 */
function cut(ring: Corner[], index: number, width: number, isCurved = false): Corner[] {
  const n = ring.length;
  const corner = ring[index];
  const first = toward(corner, ring[(index + n - 1) % n], width);
  const last = toward(corner, ring[(index + 1) % n], width);
  const mix = [
    [4 / 9, 4 / 9, 1 / 9],
    [1 / 9, 4 / 9, 4 / 9],
  ].map(([p, q, r]): Corner => [
    first[0] * p + corner[0] * q + last[0] * r,
    first[1] * p + corner[1] * q + last[1] * r,
  ]);
  return [...ring.slice(0, index), first, ...(isCurved ? mix : []), last, ...ring.slice(index + 1)];
}

/**
 * 外周がほぼ同じか
 * @param actual 実際の外周
 * @param expected 期待する外周
 */
function expectRing(actual: Corner[], expected: Corner[]): void {
  expect(actual.map((p) => p.map((v) => Number(v.toFixed(6))))).toEqual(
    expected.map((p) => p.map((v) => Number(v.toFixed(6)))),
  );
}

/**
 * 正五角形
 * @param side 1 辺 [m]
 * @returns 外周
 */
function pentagon(side: number): Corner[] {
  const r = side / (2 * Math.sin(Math.PI / 5));
  return [0, 1, 2, 3, 4].map((i) => [
    300 + r * Math.cos((i * 2 * Math.PI) / 5),
    400 + r * Math.sin((i * 2 * Math.PI) / 5),
  ]);
}

describe('外壁の角の形', () => {
  const large = box(40, 30);

  it('棟の種で決まる角を、面取りするか丸める', () => {
    [0, 5, 10, 15].forEach((tint, index) => expectRing(shapeFacadeRing(large, 1, tint), cut(large, index, 2.3)));
    expectRing(shapeFacadeRing(large, 3, 5), cut(large, 1, 3.2));
    for (const [tint, index] of [
      [1, 0],
      [2, 0],
      [6, 1],
      [12, 3],
    ])
      expectRing(shapeFacadeRing(large, 1, tint), cut(large, index, 5.6, true));
    expectRing(shapeFacadeRing(large, 1, 4), large);
  });

  it('種によっては、隣り合う 2 つの角を元の辺を基準に面取りする', () => {
    expectRing(shapeFacadeRing(large, 1, 3), cut(cut(large, 1, 2.3), 0, 2.3));
    expectRing(shapeFacadeRing(large, 1, 13), cut(cut(large, 3, 2.3), 0, 2.3));
  });

  it.each([
    [9, 30],
    [30, 9],
  ])('%d × %d m の細い棟は、短い辺に合わせて小さく切る', (w, d) => {
    const ring = box(w, d);
    expectRing(shapeFacadeRing(ring, 3, 0), cut(ring, 0, 9 * 0.22));
    expectRing(shapeFacadeRing(ring, 3, 1), cut(ring, 0, 9 * 0.34, true));
  });

  it('8m 未満の辺に接する角と、鋭くとがった角は切らない', () => {
    expect(shapeFacadeRing(box(8, 30), 1, 0)).toHaveLength(5);
    expect(shapeFacadeRing(box(7.9, 30), 1, 0)).toEqual(box(7.9, 30));
    expect(shapeFacadeRing(box(30, 7.9), 1, 0)).toEqual(box(30, 7.9));
    // sin 23° = 0.391、sin 24° = 0.407
    const lengths = [23, 24, 156, 157].map((degree) => {
      const [c, s] = [Math.cos((degree * Math.PI) / 180), Math.sin((degree * Math.PI) / 180)];
      const ring: Corner[] = [
        [200, 500],
        [230, 500],
        [230 + 20 * c, 500 + 20 * s],
        [200 + 20 * c, 500 + 20 * s],
      ];
      return shapeFacadeRing(ring, 1, 0).length;
    });
    expect(lengths).toEqual([4, 5, 5, 4]);
  });

  it('五角形は、5m 以上の辺に挟まれた角を、種で決まる所から探して 1 つだけ丸める', () => {
    const ring = pentagon(6);
    [0, 4, 8, 12, 16].forEach((tint, index) =>
      expectRing(shapeFacadeRing(ring, 1, tint), cut(ring, index, 6 * 0.34, true)),
    );
    expect(shapeFacadeRing(pentagon(4.9), 1, 0)).toEqual(pentagon(4.9));
    // 角 0 と 1 の間が 3m なので、0 と 1 を飛ばす
    const clipped: Corner[] = [
      [200, 503],
      [200, 500],
      [230, 500],
      [230, 530],
      [210, 530],
    ];
    expectRing(shapeFacadeRing(clipped, 1, 0), cut(clipped, 2, 5.6, true));
  });

  it('八角形はすべての角を面取りし、ガラスより後の外装は形を変えない', () => {
    const ring = Array.from({ length: 8 }, (_, i): Corner => {
      const a = (i * Math.PI) / 4;
      return [300 + 20 * Math.cos(a), 400 + 20 * Math.sin(a)];
    });
    const expected = ring.flatMap((p, i) => [toward(p, ring[(i + 7) % 8], 2.3), toward(p, ring[(i + 1) % 8], 2.3)]);
    expectRing(shapeFacadeRing(ring, 2, 1), expected);
    expect(shapeFacadeRing(ring, 4, 1)).toBe(ring);
    expect(shapeFacadeRing(large, 4, 0)).toBe(large);
  });
});
