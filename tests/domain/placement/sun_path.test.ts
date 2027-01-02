import { describe, expect, it } from 'vitest';
import { computeSunLightPosition, SHADOW_DIR, SHADOW_LENGTH_PER_METER } from '../../../src/domain/placement/projectedShadow';
import {
  FIXED_SUN,
  MAX_SHADOW_LENGTH_PER_METER,
  SUN_MAX_ELEVATION_DEG,
  type SunState,
  sunLightPosition,
  sunStateAt,
} from '../../../src/domain/vfx/sunPath';

/**
 * 書き込み先の太陽
 * @returns 太陽
 */
function blankSun(): SunState {
  return { dirX: 0, dirY: 0, lengthPerMeter: 0, strength: 0 };
}

describe('太陽の動き（visual_update_daytime_tokyo_spec §10.6）', () => {
  it('影の向きは朝が西・正午が北・夕方が東（+X = 東、+Y = 南）', () => {
    const s = blankSun();
    expect(sunStateAt(7, s)).toBe(s);
    expect(s.dirX).toBeLessThan(-0.9);
    sunStateAt(12, s);
    expect(s.dirX).toBeCloseTo(0, 6);
    expect(s.dirY).toBeCloseTo(-1, 6);
    sunStateAt(17, s);
    expect(s.dirX).toBeGreaterThan(0.9);
    expect(Math.hypot(s.dirX, s.dirY)).toBeCloseTo(1, 9);
    sunStateAt(9, s);
    expect(s.dirX).toBeCloseTo(-Math.SQRT1_2, 9);
    expect(s.dirY).toBeCloseTo(-Math.SQRT1_2, 9);
  });

  it('影の長さは 1 / tan(仰角)。正午が最短（仰角 62°）で、低い太陽では上限 2.5', () => {
    const s = blankSun();
    sunStateAt(12, s);
    expect(SUN_MAX_ELEVATION_DEG).toBe(62);
    expect(s.lengthPerMeter).toBeCloseTo(1 / Math.tan((62 * Math.PI) / 180), 6);
    sunStateAt(9, s);
    const elev9 = 62 * Math.sin((Math.PI * 3) / 12);
    expect(s.lengthPerMeter).toBeCloseTo(1 / Math.tan((elev9 * Math.PI) / 180), 6);
    sunStateAt(6.2, s);
    expect(s.lengthPerMeter).toBe(MAX_SHADOW_LENGTH_PER_METER);
    expect(MAX_SHADOW_LENGTH_PER_METER).toBe(2.5);
  });

  it('影の濃さは日の出・日の入りで 0、仰角 12° 以上で 1、夜は 0', () => {
    const s = blankSun();
    sunStateAt(12, s);
    expect(s.strength).toBe(1);
    sunStateAt(6, s);
    expect(s.strength).toBe(0);
    sunStateAt(18, s);
    expect(s.strength).toBe(0);
    sunStateAt(23, s);
    expect(s.strength).toBe(0);
    sunStateAt(2, s);
    expect(s.strength).toBe(0);
    sunStateAt(6.5, s);
    const t = (62 * Math.sin(Math.PI / 24)) / 12;
    expect(s.strength).toBeCloseTo(t * t * (3 - 2 * t), 9);
  });

  it('固定の太陽は §3.2 の影（北西へ高さ × 0.55・濃さ 1）', () => {
    expect(FIXED_SUN).toEqual({
      dirX: SHADOW_DIR.x,
      dirY: SHADOW_DIR.y,
      lengthPerMeter: SHADOW_LENGTH_PER_METER,
      strength: 1,
    });
  });

  it('太陽光の位置は影の向きの反対側・仰角どおりで、固定の太陽では computeSunLightPosition と同じ', () => {
    const out = { x: 0, y: 0, z: 0 };
    expect(sunLightPosition(FIXED_SUN, 100, out)).toBe(out);
    const ref = computeSunLightPosition(100);
    expect(out.x).toBeCloseTo(ref.x, 9);
    expect(out.y).toBeCloseTo(ref.y, 9);
    expect(out.z).toBeCloseTo(ref.z, 9);
    const s = blankSun();
    sunStateAt(8, s);
    sunLightPosition(s, 50, out);
    expect(Math.hypot(out.x, out.y, out.z)).toBeCloseTo(50, 6);
    // 朝の太陽は東（+X）の空、影は西へ
    expect(out.x).toBeGreaterThan(0);
    expect(out.z).toBeGreaterThan(0);
    expect(Math.hypot(out.x, out.z) / out.y).toBeCloseTo(s.lengthPerMeter, 6);
  });
});
