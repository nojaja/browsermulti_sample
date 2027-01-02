import { expect, it } from 'vitest';
import { roundAcutePolygonCorners } from '../../../src/domain/placement/proceduralStructures';

/**
 * 多角形の最小内角 [rad] を算出する
 * @param poly 多角形頂点列
 * @returns 最小内角 [rad]
 */
function minInteriorAngleRad(poly: ReadonlyArray<readonly [number, number]>): number {
  let minAngle = Math.PI;
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const prev = poly[(i - 1 + n) % n];
    const curr = poly[i];
    const next = poly[(i + 1) % n];
    const ux = prev[0] - curr[0];
    const uy = prev[1] - curr[1];
    const vx = next[0] - curr[0];
    const vy = next[1] - curr[1];
    const lu = Math.hypot(ux, uy);
    const lv = Math.hypot(vx, vy);
    if (lu < 1e-6 || lv < 1e-6) continue;
    const cos = Math.max(-1, Math.min(1, (ux * vx + uy * vy) / (lu * lv)));
    minAngle = Math.min(minAngle, Math.acos(cos));
  }
  return minAngle;
}

describe('鋭角なビルの角丸', () => {
  it('1. 30度以下の角になるビル多角形は角丸になり、30度以下の鋭角が残らない', () => {
    // 約 20 度（tan = 3.6/10）の鋭角を持つ三角形を丸める
    const sharpTriangle: Array<[number, number]> = [
      [0, 0],
      [10, 0],
      [10, 3.6],
    ];
    const rounded = roundAcutePolygonCorners(sharpTriangle);
    expect(rounded.length).toBeGreaterThan(sharpTriangle.length);
    // 元の30度以下の角が丸められ、最小内角が 30度 (PI/6) より大きくなる
    expect(minInteriorAngleRad(rounded)).toBeGreaterThan(Math.PI / 6);

    // 90度のみの矩形は角丸化されない
    const rect: Array<[number, number]> = [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
    ];
    expect(roundAcutePolygonCorners(rect)).toEqual(rect);
  });
});
