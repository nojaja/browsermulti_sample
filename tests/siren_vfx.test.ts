import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SIREN_FLASH_RADIUS, SIREN_SWEEP_RADIUS, SIREN_WASH_RADIUS } from '../domain/vfx/nightLights';
import {
  createSirenGroundWash,
  createSirenLight,
  SIREN_POOL_LIFT,
  SIREN_POOL_NIGHT_FACTOR,
  SIREN_SWEEP_OPACITY,
  updateSirenVfx,
} from '../src/engine/SirenVfx';
import type { VehicleLightPlacement } from '../src/engine/VehicleLights';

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
  it('回転式: 灯の真下の路面に光束の式を焼いた板（1 辺 20m）を置き、光束の回転で回す。宙の扇形は描かない', () => {
    const light = createSirenLight(lamp('rotate'));
    const beam = light.userData.beam as THREE.Object3D;
    const pool = beam.userData.pool as THREE.Mesh;
    expect(pool).toBeInstanceOf(THREE.Mesh);
    expect(planeSize(pool)).toBeCloseTo(SIREN_SWEEP_RADIUS * 2, 9);
    // 車両の原点（路面）から少し浮かせた高さ
    expect(light.position.y + beam.position.y + pool.position.y).toBeCloseTo(SIREN_POOL_LIFT, 9);
    const mat = pool.material as THREE.MeshBasicMaterial;
    expect(mat.map).toBeInstanceOf(THREE.DataTexture);
    expect(mat.blending).toBe(THREE.AdditiveBlending);
    expect(mat.depthWrite).toBe(false);
    // 頂点カラーの扇形（宙の光束）は無い
    beam.traverse((o) => {
      if (o instanceof THREE.Mesh) expect(o.geometry.getAttribute('color')).toBeUndefined();
    });
    expect(beam.userData.flare).toBeInstanceOf(THREE.Sprite);
  });

  it('点滅式: 半径 6m の円の板。路面照射は半径 8m の板', () => {
    const flash = createSirenLight(lamp('flash'));
    const pool = (flash.userData.beam as THREE.Object3D).userData.pool as THREE.Mesh;
    expect(planeSize(pool)).toBeCloseTo(SIREN_FLASH_RADIUS * 2, 9);
    const wash = createSirenGroundWash();
    expect(planeSize(wash)).toBeCloseTo(SIREN_WASH_RADIUS * 2, 9);
    expect((wash.material as THREE.MeshBasicMaterial).map).toBeInstanceOf(THREE.DataTexture);
  });

  it('板の不透明度は 0.6 × 発光の強さ（夜間・夕方は 1.6 倍）。停止中は描かない', () => {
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
