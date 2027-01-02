import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SEARCHLIGHT_RADIUS, SEARCHLIGHT_WANDER, searchlightOffset } from '../../../src/domain/vfx/nightLights';
import { SearchlightRenderer } from '../../../src/game-app/engine/lighting/SearchlightRenderer';

describe('警察ヘリのサーチライト（visual_update_daytime_tokyo_spec §10.5）', () => {
  it('地面の円と薄い光の柱の 2 枚だけ（加算合成・深度を書かない）で、ヘリ本体は描かない', () => {
    const r = new SearchlightRenderer();
    expect(r.group.children).toHaveLength(2);
    for (const m of [r.disc, r.beam]) {
      const mat = m.material as THREE.MeshBasicMaterial;
      expect(mat.blending).toBe(THREE.AdditiveBlending);
      expect(mat.depthWrite).toBe(false);
    }
    r.dispose();
  });

  it('手配度 4 以上・夕方か夜だけ出し、自機の周りをさまよう円を地面に置く', () => {
    const r = new SearchlightRenderer();
    r.update(10, 100, 200, 3, 3, 1);
    expect(r.group.visible).toBe(false);
    r.update(10, 100, 200, 3, 5, 0);
    expect(r.group.visible).toBe(false);
    r.update(10, 100, 200, 3, 4, 1);
    expect(r.group.visible).toBe(true);
    const o = searchlightOffset(10, { x: 0, y: 0 });
    expect(r.disc.position.x).toBeCloseTo(100 + o.x, 6);
    expect(r.disc.position.z).toBeCloseTo(200 + o.y, 6);
    expect(r.disc.position.y).toBeGreaterThan(3);
    expect(r.disc.position.y).toBeLessThan(3.3);
    expect(r.disc.scale.x).toBeCloseTo(SEARCHLIGHT_RADIUS * 2, 6);
    expect(Math.hypot(r.disc.position.x - 100, r.disc.position.z - 200)).toBeLessThanOrEqual(SEARCHLIGHT_WANDER * 1.5);
    // 光の柱は円の真上から立つ
    expect(r.beam.position.x).toBeCloseTo(r.disc.position.x, 6);
    expect(r.beam.position.y).toBeGreaterThan(r.disc.position.y);
    expect((r.disc.material as THREE.MeshBasicMaterial).opacity).toBeGreaterThan(0);
    r.dispose();
  });
});
