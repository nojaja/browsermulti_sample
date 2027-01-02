import { describe, expect, it } from 'vitest';
import { convexHull2D, type ShadowCaster } from '../../../src/domain/placement/projectedShadow';
import { createSunShadowField, elevatedTriangleCasters } from '../../../src/domain/placement/sunShadowField';
import type { SunState } from '../../../src/domain/vfx/sunPath';

type Point = [number, number];

/**
 * 太陽の状態
 * @param dirX 影の伸びる向き X
 * @param dirY 影の伸びる向き Y
 * @param lengthPerMeter 高さ 1m あたりの影の長さ
 * @returns 太陽の状態
 */
const sunOf = (dirX: number, dirY: number, lengthPerMeter: number): SunState => ({
  dirX,
  dirY,
  lengthPerMeter,
  strength: 1,
});

/**
 * 軸に沿った長方形
 * @param x0 左
 * @param y0 上
 * @param x1 右
 * @param y1 下
 * @returns 角の並び
 */
const rect = (x0: number, y0: number, x1: number, y1: number): Point[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

/**
 * 点から影の範囲の縁までの余裕（正 = 内側）。影の範囲は、足元を下端と上端の高さの分だけずらした 2 つの多角形の凸包
 * @param c 影を落とす物体
 * @param s 高さ 1m あたりの影のずれ
 * @param p 点
 * @returns 縁までの余裕 [m]
 */
function shadowMargin(c: ShadowCaster, s: Point, p: Point): number {
  const at = [c.baseHeight ?? 0, c.height];
  const hull = convexHull2D(at.flatMap((h) => c.polygon.map(([x, y]): Point => [x + s[0] * h, y + s[1] * h])));
  const gaps = hull.map((a, i) => {
    const b = hull[(i + 1) % hull.length];
    const [ex, ey] = [b[0] - a[0], b[1] - a[1]];
    return (ex * (p[1] - a[1]) - ey * (p[0] - a[0])) / Math.hypot(ex, ey);
  });
  return Math.min(...gaps);
}

/** 調べる点（±150m をおよそ 3m おき。物体の縁に重ならない端数にする） */
const PROBES = Array.from({ length: 97 * 91 }, (_, i): Point => [
  -150.3 + (i % 97) * 3.1,
  -150.7 + Math.floor(i / 97) * 3.3,
]);

describe('今の太陽の影の場', () => {
  const CASTERS: ShadowCaster[] = [
    { polygon: rect(-50, -45, -30, -35), height: 30 },
    { polygon: rect(5, 5, 12, 25), height: 6 },
    {
      polygon: [
        [38, -20],
        [55, -8],
        [30, 3],
      ],
      height: 45,
      baseHeight: 20,
    },
    { polygon: rect(-15, 40, 65, 44), height: 8, baseHeight: 8 },
  ];

  it.each([
    { name: '東', sun: sunOf(1, 0, 1.5) },
    { name: '西', sun: sunOf(-1, 0, 1.5) },
    { name: '南', sun: sunOf(0, 1, 0.8) },
    { name: '北', sun: sunOf(0, -1, 0.8) },
    { name: '南東', sun: sunOf(0.6, 0.8, 2) },
    { name: '北西', sun: sunOf(-0.8, -0.6, 1) },
    { name: '北東', sun: sunOf(0.28, -0.96, 1.2) },
    { name: '真下（真上の太陽）', sun: sunOf(1, 0, 0) },
  ])('影が$nameへ伸びるとき、足元を高さの分だけずらして掃いた範囲と一致する', ({ sun }) => {
    const field = createSunShadowField(CASTERS, sun);
    const s: Point = [sun.dirX * sun.lengthPerMeter, sun.dirY * sun.lengthPerMeter];
    // 縁の上の点は丸めで内外が変わるので除く
    const probes = PROBES.map((p) => ({ p, margin: Math.max(...CASTERS.map((c) => shadowMargin(c, s, p))) })).filter(
      ({ margin }) => Math.abs(margin) >= 1e-6,
    );
    expect(probes.filter(({ p, margin }) => field.isShadowedAt(...p) !== margin > 0)).toEqual([]);
    expect(probes.filter(({ margin }) => margin > 0).length).toBeGreaterThan(50);
  });

  it('範囲の縁ちょうどの点も影に含める', () => {
    const field = createSunShadowField([{ polygon: rect(0, 0, 4, 4), height: 10 }], sunOf(1, 0, 1));
    const edges: Point[] = [
      [0, 2],
      [14, 2],
      [2, 0],
      [2, 4],
    ];
    expect(edges.map(([x, y]) => field.isShadowedAt(x, y))).toEqual([true, true, true, true]);
    expect([field.isShadowedAt(14.01, 2), field.isShadowedAt(-0.01, 2)]).toEqual([false, false]);
  });

  it('同じ物体の近くを続けて問い合わせても、そのたびに判定し直す', () => {
    const field = createSunShadowField([{ polygon: rect(0, 0, 60, 4), height: 10 }], sunOf(0, 1, 1));
    expect([1, 30, 59].map((x) => field.isShadowedAt(x, 8))).toEqual([true, true, true]);
    expect([field.isShadowedAt(30, 18), field.isShadowedAt(30, 8)]).toEqual([false, true]);
  });

  it('面積の無い足元と高さの無い物体は登録せず、下端が地面より低い物体は地面から始まるとみなす', () => {
    const sun = sunOf(1, 0, 1);
    const flat = createSunShadowField(
      [
        {
          polygon: [
            [0, 0],
            [5, 0],
          ] as Point[],
          height: 10,
        },
        { polygon: rect(0, 0, 5, 5), height: 0 },
      ],
      sun,
    );
    expect([flat.polygonCount, flat.isShadowedAt(2, 0)]).toEqual([0, false]);
    const sunk = createSunShadowField([{ polygon: rect(0, 0, 5, 5), height: 10, baseHeight: -20 }], sun);
    expect([sunk.polygonCount, sunk.isShadowedAt(-3, 2), sunk.isShadowedAt(1, 2)]).toEqual([1, false, true]);
  });
});

describe('高架の三角形から作る影の物体', () => {
  it('3 つの角の高さの平均に浮いた板にし、低い三角形と端数の頂点は除く', () => {
    const high = [0, 10, 1, 8, 11, 2, 3, 12, 9];
    const low = [0, 1, 0, 8, 1, 0, 0, 1, 8];
    /**
     * 地面の高さ
     * @returns 2
     */
    const groundAt = () => 2;
    const casters = elevatedTriangleCasters(Float32Array.from([...low, ...high, 1, 2]), groundAt, 3);
    expect(casters).toEqual([
      {
        polygon: [
          [0, 1],
          [8, 2],
          [3, 9],
        ],
        height: 9,
        baseHeight: 9,
      },
    ]);
  });
});
