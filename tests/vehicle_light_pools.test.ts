import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HEADLIGHT_POOL_LENGTH, VEHICLE_LIGHT_RANGE } from '../domain/vfx/nightLights';
import { type LightPoolVehicle, VehicleLightPoolRenderer } from '../src/engine/VehicleLightPoolRenderer';

/**
 * 車両
 * @param x X
 * @param y Y
 * @param alive 走れるか
 * @returns 車両
 */
function car(x: number, y: number, alive = true): LightPoolVehicle {
  return { x, y, z: 1, angle: 0, isAlive: alive, spec: { lengthMeters: 4.4 } };
}

describe('ヘッドライト・テールランプの路面照射（visual_update_daytime_tokyo_spec §10.4）', () => {
  it('前方の扇形と後方の赤い楕円を 2 つのインスタンス描画（2 ドローコール）で、加算合成で描く', () => {
    const r = new VehicleLightPoolRenderer(8);
    expect(r.group.children).toHaveLength(2);
    for (const m of [r.headMesh, r.tailMesh]) {
      const mat = m.material as THREE.MeshBasicMaterial;
      expect(mat.blending).toBe(THREE.AdditiveBlending);
      expect(mat.depthWrite).toBe(false);
      expect(mat.fog).toBe(false);
    }
    expect((r.tailMesh.material as THREE.MeshBasicMaterial).color.r).toBeGreaterThan(
      (r.tailMesh.material as THREE.MeshBasicMaterial).color.g,
    );
    r.dispose();
  });

  it('夕方・夜だけ、注視点の近くの走れる車両に置く（昼・遠い車両・爆発した車両には置かない）', () => {
    const r = new VehicleLightPoolRenderer(8);
    const vehicles = [car(0, 0), car(10, 0), car(VEHICLE_LIGHT_RANGE + 20, 0), car(5, 5, false)];
    r.update(vehicles, 0, 0, 0);
    expect(r.group.visible).toBe(false);
    r.update(vehicles, 0.8, 0, 0);
    expect(r.group.visible).toBe(true);
    expect(r.headMesh.count).toBe(2);
    expect(r.tailMesh.count).toBe(2);
    expect((r.headMesh.material as THREE.MeshBasicMaterial).opacity).toBeGreaterThan(0);
    // 扇形は車両の前方（+X）、長さ 12m、路面のすぐ上
    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    r.headMesh.getMatrixAt(0, m);
    m.decompose(p, q, s);
    expect(p.x).toBeCloseTo(2.2 + HEADLIGHT_POOL_LENGTH / 2, 6);
    expect(p.y).toBeGreaterThan(1);
    expect(p.y).toBeLessThan(1.2);
    expect(s.x).toBeCloseTo(HEADLIGHT_POOL_LENGTH, 6);
    r.dispose();
  });

  it('上限を超える車両は置かない（インスタンスの数を超えない）', () => {
    const r = new VehicleLightPoolRenderer(2);
    r.update([car(0, 0), car(1, 0), car(2, 0)], 1, 0, 0);
    expect(r.headMesh.count).toBe(2);
    r.dispose();
  });
});
