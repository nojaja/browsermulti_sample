import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SEARCHLIGHT_BEAM_HEIGHT, SEARCHLIGHT_RADIUS, searchlightOffset } from '../../../src/domain/vfx/nightLights';
import { SearchlightRenderer } from '../../../src/game-app/engine/lighting/SearchlightRenderer';
import { countDispose } from '../../helpers/rendering/engineRenderFixture';

describe('サーチライトの描画', () => {
  it('円板は中心ほど明るく、縁の 18% で消える丸い光', () => {
    const r = new SearchlightRenderer();
    const { data, width } = ((r.disc.material as THREE.MeshBasicMaterial).map as THREE.DataTexture).image as {
      data: Uint8Array;
      width: number;
    };
    for (const [px, py] of [
      [32, 32],
      [48, 32],
      [16, 32],
      [32, 50],
      [32, 10],
      [60, 32],
      [32, 61],
      [2, 32],
      [0, 0],
      [63, 63],
      [55, 50],
    ]) {
      const d = Math.hypot(((px + 0.5) / width) * 2 - 1, ((py + 0.5) / width) * 2 - 1);
      const edge = d >= 1 ? 0 : Math.min(1, (1 - d) / 0.18);
      expect(data[(py * width + px) * 4 + 3]).toBe(Math.round(edge * (1 - 0.25 * d) * 255));
    }
    r.dispose();
  });

  it('円板は水平、光の柱は両端の開いた筒で、霧や画面外の判定で消えない', () => {
    const r = new SearchlightRenderer();
    expect(r.group.visible).toBe(false);
    expect(r.group.name).toBe('policeSearchlight');
    const normal = r.disc.geometry.getAttribute('normal');
    expect(normal.getY(0)).toBeCloseTo(1, 6);
    expect(r.disc.scale.toArray()).toEqual([SEARCHLIGHT_RADIUS * 2, 1, SEARCHLIGHT_RADIUS * 2]);
    expect((r.beam.geometry as THREE.CylinderGeometry).parameters.openEnded).toBe(true);
    for (const m of [r.disc, r.beam]) {
      expect(m.frustumCulled).toBe(false);
      expect(m.material).toMatchObject({ transparent: true, fog: false });
    }
    r.dispose();
  });

  it('光の柱の下端を円板に合わせ、灯りの強さに比例した濃さにする。出さない間は動かさない', () => {
    const r = new SearchlightRenderer();
    r.update(10, 100, 200, 3, 4, 0.5);
    const o = searchlightOffset(10, { x: 0, y: 0 });
    expect(r.disc.position.toArray()).toEqual([100 + o.x, 3.1, 200 + o.y]);
    expect(r.beam.position.y).toBeCloseTo(3.1 + SEARCHLIGHT_BEAM_HEIGHT / 2, 6);
    expect((r.disc.material as THREE.Material).opacity).toBeCloseTo(0.275, 6);
    expect((r.beam.material as THREE.Material).opacity).toBeCloseTo(0.06, 6);
    r.update(10, 0, 0, 0, 0, 1);
    expect(r.disc.position.x).toBe(100 + o.x);
  });

  it('破棄で形・材質・減衰のテクスチャを解放する', () => {
    const r = new SearchlightRenderer();
    const map = (r.disc.material as THREE.MeshBasicMaterial).map as THREE.Texture;
    const counts = [
      r.disc.geometry,
      r.beam.geometry,
      r.disc.material as THREE.Material,
      r.beam.material as THREE.Material,
      map,
    ].map((t) => countDispose(t));
    r.dispose();
    expect(counts.map((c) => c())).toEqual([1, 1, 1, 1, 1]);
  });
});
