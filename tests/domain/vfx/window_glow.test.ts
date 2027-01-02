import fs from 'node:fs';
import { PNG } from 'pngjs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { isWindowPixel, WINDOW_LIT_GLSL } from '../../../src/domain/vfx/nightLights';
import { buildProceduralBuildingsMesh } from '../../../src/map/geometry/ProceduralMeshBuilder';
import {
  applyWindowGlow,
  getWindowGlowUniforms,
  setWindowGlowStrength,
  setWindowMaskTexture,
} from '../../../src/map/shaders/WindowGlowShader';

/**
 * 頂点・フラグメントシェーダの雛形（Lambert の差し込み位置を含む）
 * @returns シェーダ
 */
function shaderStub(): { uniforms: Record<string, unknown>; vertexShader: string; fragmentShader: string } {
  return {
    uniforms: {},
    vertexShader: '#include <common>\n#include <project_vertex>',
    fragmentShader: '#include <common>\n#include <emissivemap_fragment>',
  };
}

describe('ビル窓の発光（visual_update_daytime_tokyo_spec §10.2）', () => {
  it('窓マスクの窓の位置に、区画ごとの点灯のハッシュで暖色を足す。強さが 0（昼）なら分岐で何もしない', () => {
    const mat = new THREE.MeshLambertMaterial({ map: new THREE.Texture() });
    applyWindowGlow(mat);
    const shader = shaderStub();
    mat.onBeforeCompile(shader as never, undefined as never);
    expect(shader.uniforms.uWindowGlow).toBe(getWindowGlowUniforms().uWindowGlow);
    expect(shader.uniforms.tWindowMask).toBe(getWindowGlowUniforms().tWindowMask);
    expect(shader.vertexShader).toContain('vWinPos');
    expect(shader.fragmentShader).toContain(WINDOW_LIT_GLSL);
    expect(shader.fragmentShader).toContain('if (uWindowGlow > 0.001)');
    expect(shader.fragmentShader).toContain('texture2D(tWindowMask, vMapUv)');
    expect(mat.customProgramCacheKey()).toContain('windowGlow');
    // 2 回目は差し込まない（共有マテリアル）
    const before = mat.onBeforeCompile;
    applyWindowGlow(mat);
    expect(mat.onBeforeCompile).toBe(before);
  });

  it('強さと窓マスクは共有の uniform（全チャンクの建物で 1 回の更新）', () => {
    setWindowGlowStrength(0.7);
    expect(getWindowGlowUniforms().uWindowGlow.value).toBeCloseTo(0.7, 9);
    const tex = new THREE.Texture();
    setWindowMaskTexture(tex);
    expect(getWindowGlowUniforms().tWindowMask.value).toBe(tex);
    setWindowGlowStrength(0);
    setWindowMaskTexture(null);
  });

  it('建物のメッシュのマテリアルに差し込む', () => {
    const b = {
      kind: 'office_building',
      footprintShape: 'rect',
      x: 0,
      y: 0,
      w: 10,
      d: 10,
      baseZ: 0,
      facingRad: 0,
      colorHex: 0xcccccc,
      roofColorHex: 0x999999,
      collisionParts: [{ x: 0, y: 0, w: 10, d: 10 }],
      layers: [{ moduleId: 'mid_office', zBottom: 0, height: 10, repeatY: 3 }],
    };
    const mesh = buildProceduralBuildingsMesh([b as never], null, new THREE.Texture());
    expect(mesh).not.toBeNull();
    expect((mesh?.material as THREE.Material).customProgramCacheKey()).toContain('windowGlow');
  });

  it('生成済みの窓マスクはアトラスと同じ大きさで、窓は青みのガラスの画素だけ', () => {
    const dir = 'public/assets/buildings';
    if (!fs.existsSync(`${dir}/building_window_mask.png`)) return;
    const atlas = PNG.sync.read(fs.readFileSync(`${dir}/building_atlas.png`));
    const mask = PNG.sync.read(fs.readFileSync(`${dir}/building_window_mask.png`));
    expect(mask.width).toBe(atlas.width);
    expect(mask.height).toBe(atlas.height);
    let windows = 0;
    for (let i = 0; i < mask.data.length; i += 4) {
      if (mask.data[i] === 0) continue;
      windows++;
      expect(isWindowPixel(atlas.data[i], atlas.data[i + 1], atlas.data[i + 2], atlas.data[i + 3])).toBe(true);
    }
    expect(windows).toBeGreaterThan(100);
  });
});
