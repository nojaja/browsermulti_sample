import { describe, expect, it } from 'vitest';
import type { ProceduralBuildingDescriptor } from '../../src/domain/index';
import {
  buildingShadowCasters,
  computeSunLightPosition,
  createShadowField,
  fillOrientedBoxShadowPositions,
  type ShadowSunLike,
} from '../../src/domain/placement/projectedShadow';

/** 影が +X へ、高さ 1m あたり 1m 伸びる太陽 */
const EASTWARD: ShadowSunLike = { dirX: 1, dirY: 0, lengthPerMeter: 1 };

/**
 * 全長 6m・幅 5m の箱の影の頂点を求める
 * @param angle 向き [rad]
 * @param bottom 下端の高さ [m]
 * @param top 上端の高さ [m]
 * @param sun 影の向きと長さ
 * @returns 実頂点
 */
function boxShadow(angle: number, bottom: number, top: number, sun: ShadowSunLike): Array<[number, number]> {
  const xs = new Float64Array(8);
  const ys = new Float64Array(8);
  const count = fillOrientedBoxShadowPositions(xs, ys, 10, 20, angle, 6, 5, bottom, top, sun);
  return Array.from({ length: count }, (_, i) => [xs[i], ys[i]]);
}

/**
 * 頂点の並びが期待どおりか確かめる
 * @param actual 実際の頂点
 * @param expected 期待する頂点
 */
function expectPoints(actual: Array<[number, number]>, expected: Array<[number, number]>): void {
  expect(actual).toHaveLength(expected.length);
  for (const [i, [x, y]] of expected.entries()) {
    expect(actual[i][0]).toBeCloseTo(x, 9);
    expect(actual[i][1]).toBeCloseTo(y, 9);
  }
}

describe('向き付きの箱の影の形', () => {
  it('影と同じ向きの箱は、前の角だけが上端の影の長さまで伸びる', () => {
    expectPoints(boxShadow(0, 1, 4, EASTWARD), [
      [17, 22.5],
      [8, 22.5],
      [8, 17.5],
      [17, 17.5],
    ]);
  });

  it('斜めを向いた箱でも、長さと幅を向きに合わせて並べる', () => {
    const [c, s] = [Math.cos(0.5), Math.sin(0.5)];
    /**
     * 箱の角を、影の長さだけ +X へずらした点
     * @param along 前（+1）か後ろ（−1）
     * @param across 左右のどちら側か
     * @param slide 影の長さ [m]
     * @returns 点
     */
    const corner = (along: number, across: number, slide: number): [number, number] => [
      10 + c * 3 * along - s * 2.5 * across + slide,
      20 + s * 3 * along + c * 2.5 * across,
    ];
    expectPoints(boxShadow(0.5, 1, 3, EASTWARD), [
      corner(1, 1, 3),
      corner(1, 1, 1),
      corner(-1, 1, 1),
      corner(-1, -1, 1),
      corner(-1, -1, 3),
      corner(1, -1, 3),
    ]);
  });

  it('斜めの影では、向きの切り替わる 2 つの角で下端と上端の両方を通る', () => {
    const diagonal = { dirX: 0.6, dirY: 0.8, lengthPerMeter: 1 };
    expectPoints(boxShadow(0, 0, 5, diagonal), [
      [16, 26.5],
      [10, 26.5],
      [7, 22.5],
      [7, 17.5],
      [13, 17.5],
      [16, 21.5],
    ]);
  });

  it('下端と上端が同じ高さなら、ずらした矩形そのものになる', () => {
    const diagonal = { dirX: 0.6, dirY: 0.8, lengthPerMeter: 1 };
    expectPoints(boxShadow(0, 5, 5, diagonal), [
      [16, 26.5],
      [10, 26.5],
      [10, 21.5],
      [16, 21.5],
    ]);
  });
});

describe('建物の影を落とす形', () => {
  it('凹んだ輪郭の建物は、へこみを埋めた形で影を落とす', () => {
    const ell: Array<[number, number]> = [
      [0, 0],
      [10, 0],
      [10, 4],
      [4, 4],
      [4, 10],
      [0, 10],
    ];
    const building = {
      footprintPolygon: ell,
      layers: [{ role: 'mid', moduleId: 'm', zBottom: 0, height: 12, repeatY: 1, insetMeters: 0 }],
      collisionParts: [],
    } as unknown as ProceduralBuildingDescriptor;
    const [caster, ...rest] = buildingShadowCasters(building);
    expect(rest).toEqual([]);
    expect(caster.height).toBeCloseTo(12, 9);
    expect(caster).not.toHaveProperty('baseHeight');
    expect(caster.polygon).toHaveLength(5);
    expect(caster.polygon).not.toContainEqual([4, 4]);
  });
});

describe('太陽光の位置', () => {
  it('影と反対の南東の上空へ、指定した距離だけ離して置く', () => {
    const p = computeSunLightPosition(200);
    expect(Math.hypot(p.x, p.y, p.z)).toBeCloseTo(200, 6);
    expect(p.x / p.y).toBeCloseTo(0.55 * Math.SQRT1_2, 9);
    expect(p.z / p.y).toBeCloseTo(0.55 * Math.SQRT1_2, 9);
    expect(p.y).toBeGreaterThan(0);
  });
});

describe('影の場', () => {
  it('頂点が 3 つに満たない影は数えない', () => {
    const field = createShadowField([
      [
        [0, 0],
        [5, 5],
      ],
      [
        [0, 0],
        [10, 0],
        [0, 10],
      ],
    ]);
    expect(field.polygonCount).toBe(1);
    expect(field.isShadowedAt(2, 3)).toBe(true);
    expect(field.isShadowedAt(8, 8)).toBe(false);
  });
});
