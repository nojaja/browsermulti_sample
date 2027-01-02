import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  createFanGlareGeometry,
  HEADLIGHT_FAN_HALF_ANGLE,
  HEADLIGHT_FAN_RADIUS,
  SIREN_FAN_RADIUS,
} from '../../../../src/game-app/engine/lighting/FanGlare';

describe('扇状のグレア（visual_update_daytime_tokyo_spec §10.4・env_water_grass_and_emergency_vfx_spec §5.3）', () => {
  it('要（原点）から +X へ開く水平な扇形で、要の明るさ 1 から弧で 0 へ頂点の色で減らす', () => {
    expect(HEADLIGHT_FAN_RADIUS).toBeCloseTo(1.4, 12);
    expect(HEADLIGHT_FAN_HALF_ANGLE).toBeCloseTo(Math.PI / 6, 12);
    expect(SIREN_FAN_RADIUS).toBeCloseTo(1.2, 12);
    const geo = createFanGlareGeometry(HEADLIGHT_FAN_RADIUS, HEADLIGHT_FAN_HALF_ANGLE, 6);
    const pos = geo.getAttribute('position');
    const col = geo.getAttribute('color');
    expect(col).toBeDefined();
    // 6 分割 = 6 三角形
    expect(pos.count).toBe(18);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z);
      expect(pos.getY(i)).toBe(0);
      if (r < 1e-9) {
        expect(col.getX(i)).toBe(1);
      } else {
        // 位置は 32bit 浮動小数
        expect(r).toBeCloseTo(HEADLIGHT_FAN_RADIUS, 6);
        expect(col.getX(i)).toBe(0);
        expect(Math.abs(Math.atan2(z, x))).toBeLessThanOrEqual(HEADLIGHT_FAN_HALF_ANGLE + 1e-6);
      }
    }
    expect(geo).not.toBeInstanceOf(THREE.CircleGeometry);
  });
});
