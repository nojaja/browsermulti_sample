import { describe, expect, it } from 'vitest';
import { hash2i } from '../../../src/domain/math/scalar';
import { planGuardrails } from '../../../src/domain/placement/streetFurniture';
import type { StreetLightPlacement } from '../../../src/domain/placement/streetLights';

/**
 * 東を向く街灯を作る（防護柵は南北に並ぶ）
 * @param x X 座標 [m]
 * @param y Y 座標 [m]
 * @returns 街灯
 */
function lightAt(x: number, y: number): StreetLightPlacement {
  return { x, y, angle: 0 } as StreetLightPlacement;
}

describe('防護柵の間引き', () => {
  it('街灯の位置（10cm 単位）と順番で決まる約 8% の街灯の前には置かない', () => {
    const lights = Array.from({ length: 400 }, (_, i) => lightAt((i % 20) * 50 + i * 0.37, Math.floor(i / 20) * 50));
    const withRails = new Set(planGuardrails(lights, () => 0).map((g) => Math.round((g.x - 0.2) * 100)));
    const actual = lights.map((l) => withRails.has(Math.round(l.x * 100)));
    const expected = lights.map(
      ({ x, y }, i) => hash2i(Math.round(x * 10), Math.round(y * 10), i + 7, 0x27d4eb2f, 0x165667b1, 15) > 0.08,
    );
    expect(actual).toEqual(expected);
    const skipped = actual.filter((v) => !v).length;
    expect(skipped).toBeGreaterThan(400 * 0.04);
    expect(skipped).toBeLessThan(400 * 0.12);
  });

  it('中心の間隔がちょうど 4.6m なら両方置き、それより近ければ後のものを置かない', () => {
    /**
     * 並べて立つ 2 本の街灯の前に置く数
     * @param x 2 本目の X 座標 [m]（1 本目の柵は X = 0）
     * @returns 防護柵の数
     */
    const count = (x: number) => planGuardrails([lightAt(-0.2, 0), lightAt(x, 0)], () => 0).length;
    expect(count(-4.8)).toBe(8);
    expect(count(-4.79)).toBe(4);
  });
});
