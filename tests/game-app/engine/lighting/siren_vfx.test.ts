import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SIREN_FLASH_RADIUS, SIREN_SWEEP_RADIUS, SIREN_WASH_RADIUS } from '../../../../src/domain/vfx/nightLights';
import { SIREN_FAN_RADIUS } from '../../../../src/game-app/engine/lighting/FanGlare';
import type { VehicleLightPlacement } from '../../../../src/game-app/engine/lighting/VehicleLights';
import {
  createSirenGroundWash,
  createSirenLight,
  SIREN_POOL_NIGHT_FACTOR,
  SIREN_SWEEP_OPACITY,
  sirenOverlapScale,
  updateSirenVfx,
} from '../../../../src/game-app/engine/vfx/SirenVfx';

/**
 * 回転灯の配置
 * @param pattern 点灯パターン
 * @returns 配置
 */
function lamp(pattern: 'rotate' | 'flash'): VehicleLightPlacement {
  return {
    position: new THREE.Vector3(0.2, 1.8, 0),
    size: new THREE.Vector3(0.3, 0.1, 0.8),
    pattern,
  } as VehicleLightPlacement;
}

/**
 * 板の 1 辺の長さ
 * @param m 板
 * @returns 長さ [m]
 */
function planeSize(m: THREE.Mesh): number {
  const g = m.geometry as THREE.PlaneGeometry;
  return g.parameters.width;
}

describe('回転灯の光（env_water_grass_and_emergency_vfx_spec §5.3。ヘッドライトと同じ路面の板）', () => {
  it('回転式: 灯火マスクで決めた灯の位置（高さ）に光束の式を焼いた板（1 辺 20m）を置き、光束の回転で回す（車両自体も照らす）', () => {
    const light = createSirenLight(lamp('rotate'));
    const beam = light.userData.beam as THREE.Object3D;
    const pool = beam.userData.pool as THREE.Mesh;
    expect(pool).toBeInstanceOf(THREE.Mesh);
    expect(planeSize(pool)).toBeCloseTo(SIREN_SWEEP_RADIUS * 2, 9);
    // 路面ではなく灯の高さ
    expect(light.position.y + beam.position.y + pool.position.y).toBeCloseTo(lamp('rotate').position.y, 9);
    const mat = pool.material as THREE.MeshBasicMaterial;
    expect(mat.map).toBeInstanceOf(THREE.DataTexture);
    expect(mat.blending).toBe(THREE.AdditiveBlending);
    expect(mat.depthWrite).toBe(false);
    // 中心のグレアは丸い円板ではなく、対向する 2 枚の扇状のグレア（光束と一緒に回る）
    const glares = beam.userData.glares as THREE.Mesh[];
    expect(glares).toHaveLength(2);
    for (const g of glares) {
      expect(g.parent).toBe(beam);
      expect(g.geometry.getAttribute('color')).toBeDefined();
      g.geometry.computeBoundingSphere();
      expect(g.geometry.boundingSphere?.radius ?? 0).toBeLessThanOrEqual(SIREN_FAN_RADIUS + 1e-6);
    }
    expect(Math.abs(glares[1].rotation.y - glares[0].rotation.y)).toBeCloseTo(Math.PI, 9);
    beam.traverse((o) => expect(o instanceof THREE.Mesh && o.geometry instanceof THREE.CircleGeometry).toBe(false));
    expect(beam.userData.flare).toBeInstanceOf(THREE.Sprite);
  });

  it('点滅式: 半径 6m の円の板。路面照射は半径 8m の板', () => {
    const flash = createSirenLight(lamp('flash'));
    const pool = (flash.userData.beam as THREE.Object3D).userData.pool as THREE.Mesh;
    expect(planeSize(pool)).toBeCloseTo(SIREN_FLASH_RADIUS * 2, 9);
    expect(pool.position.y).toBeCloseTo(0, 9);
    const glares = (flash.userData.beam as THREE.Object3D).userData.glares as THREE.Mesh[];
    expect(glares).toHaveLength(2);
    const wash = createSirenGroundWash();
    expect(planeSize(wash)).toBeCloseTo(SIREN_WASH_RADIUS * 2, 9);
    expect((wash.material as THREE.MeshBasicMaterial).map).toBeInstanceOf(THREE.DataTexture);
  });

  it('灯が重なっても飽和しないよう、灯の数 n に 1/√n を掛ける', () => {
    expect(sirenOverlapScale(0)).toBe(1);
    expect(sirenOverlapScale(1)).toBe(1);
    expect(sirenOverlapScale(4)).toBeCloseTo(0.5, 9);
    const one = createSirenLight(lamp('rotate'));
    updateSirenVfx([one], undefined, 0, 0.1, true, false);
    const single = ((one.userData.beam as THREE.Object3D).userData.pool as THREE.Mesh)
      .material as THREE.MeshBasicMaterial;
    const lights = [0, 1, 2, 3].map(() => createSirenLight(lamp('rotate')));
    updateSirenVfx(lights, undefined, 0, 0.1, true, false);
    const multi = ((lights[0].userData.beam as THREE.Object3D).userData.pool as THREE.Mesh)
      .material as THREE.MeshBasicMaterial;
    expect(multi.opacity).toBeCloseTo(single.opacity * 0.5, 9);
  });

  it('明るさを抑える: 板 0.35・夜 1.3 倍、扇状のグレアは 0.6 以下', () => {
    expect(SIREN_SWEEP_OPACITY).toBeCloseTo(0.35, 9);
    expect(SIREN_POOL_NIGHT_FACTOR).toBeCloseTo(1.3, 9);
    for (const pattern of ['rotate', 'flash'] as const) {
      const glares = (createSirenLight(lamp(pattern)).userData.beam as THREE.Object3D).userData.glares as THREE.Mesh[];
      for (const g of glares) expect((g.material as THREE.Material).opacity).toBeLessThanOrEqual(0.6);
    }
  });

  it('板の不透明度は 0.35 × 発光の強さ（夜間・夕方は 1.3 倍）。停止中は描かない', () => {
    const light = createSirenLight(lamp('rotate'));
    const beam = light.userData.beam as THREE.Object3D;
    const mat = (beam.userData.pool as THREE.Mesh).material as THREE.MeshBasicMaterial;
    updateSirenVfx([light], undefined, 0, 0.1, true, false);
    expect(beam.visible).toBe(true);
    const day = mat.opacity;
    expect(day).toBeGreaterThan(0);
    expect(day).toBeLessThanOrEqual(SIREN_SWEEP_OPACITY + 1e-9);
    updateSirenVfx([light], undefined, 0, 0.1, true, true);
    expect(mat.opacity).toBeCloseTo(day * SIREN_POOL_NIGHT_FACTOR, 9);
    updateSirenVfx([light], undefined, 0, 0.1, false, true);
    expect(beam.visible).toBe(false);
  });
});
