import { describe, expect, it } from 'vitest';
import { planGuardrails } from '../../../src/domain/placement/streetFurniture';
import type { StreetLightPlacement } from '../../../src/domain/placement/streetLights';
import { buildGuardrailMesh } from '../../../src/map/environment/StreetDressingMesh';

/** 東を向く街灯（防護柵は南北に並ぶ） */
const LIGHT = { x: 100, y: 50, angle: 0 } as StreetLightPlacement;

/**
 * 柵のメッシュの頂点を、地面からの高さに直す
 * @param groundAt 地面の高さ
 * @returns 各頂点の地面からの高さ [m]
 */
function heightsAboveGround(groundAt: (x: number, y: number) => number): number[] {
  const pos = buildGuardrailMesh(planGuardrails([LIGHT], groundAt))?.geometry.getAttribute('position');
  if (!pos) throw new Error('柵が無い');
  return Array.from({ length: pos.count }, (_, i) => pos.getY(i) - groundAt(pos.getX(i), pos.getZ(i)));
}

describe('坂道の防護柵', () => {
  it.each([0.25, -0.25])('勾配 %f の坂で、どの部材も地面から平地と同じ高さに保つ', (slope) => {
    const flat = heightsAboveGround(() => 0);
    const tilted = heightsAboveGround((_x, y) => 20 + slope * y);
    expect(tilted).toHaveLength(flat.length);
    tilted.forEach((h, i) => expect(h).toBeCloseTo(flat[i], 3));
  });

  it('一定の勾配では、4.8m の柵 4 枚のまま傾ける', () => {
    const rails = planGuardrails([LIGHT], (_x, y) => 0.2 * y);
    expect(rails).toHaveLength(4);
    for (const r of rails) {
      expect(r.length).toBe(4.8);
      expect(r.z).toBeCloseTo(0.2 * r.y, 6);
      expect(r.slope).toBeCloseTo(0.2, 6);
    }
  });

  it.each([
    ['坂の頂上', -0.2],
    ['坂の谷', 0.2],
  ])('%sでは柵を短く分け、両端を地面に乗せて途中も 6cm 以上離さない', (_name, slope) => {
    /**
     * 柵の中央（Y = 53.2）で折れる坂
     * @param _x X 座標
     * @param y Y 座標
     * @returns 地面の高さ
     */
    const groundAt = (_x: number, y: number): number => slope * Math.abs(y - 53.2);
    const rails = planGuardrails([LIGHT], groundAt);
    expect(rails.length).toBeGreaterThan(4);
    for (const r of rails) {
      for (const k of [-0.5, -0.25, 0, 0.25, 0.5]) {
        const d = r.length * k;
        expect(Math.abs(r.z + r.slope * d - groundAt(r.x, r.y + Math.sin(r.angleRad) * d))).toBeLessThan(0.06);
      }
    }
  });
});
