import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { SkidMarkSystem } from '../../../src/game-app/engine/vfx/SkidMarkSystem';
import vehicles from '../../../src/game-app/game/data/vehicles.json';
import { createPreviewSeeThrough } from '../../../src/map/preview/PreviewSeeThrough';
import { applySeeThroughToActors } from '../../../src/map/scene/ActorSeeThrough';
import {
  createSeeThroughUniforms,
  LEVEL_CLEARANCE,
  SEE_THROUGH_FRAGMENT_HEADER,
  SEE_THROUGH_VERTEX_HEADER,
  seeThroughCutout,
} from '../../../src/map/shaders/SeeThroughShader';
import { chainShaderInjection } from '../../../src/map/shaders/ShaderChain';

/**
 * マテリアルの差し込みを通したシェーダ
 * @param material マテリアル
 * @param source 元のシェーダ
 * @param source.vertexShader 頂点シェーダ
 * @param source.fragmentShader フラグメントシェーダ
 * @returns 差し込み後のシェーダ
 */
function compile(material: THREE.Material, source: { vertexShader: string; fragmentShader: string }) {
  const { vertexShader, fragmentShader } = source;
  const shader = { uniforms: {} as Record<string, { value: unknown }>, vertexShader, fragmentShader };
  material.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
  return shader;
}

describe('高架の上の車・タイヤ痕の透かし（graphics_shadow_and_occlusion §2.3）', () => {
  it('タイヤ痕のような独自のシェーダにも、main の最後に抜く処理を入れる', () => {
    const { mesh } = new SkidMarkSystem(4);
    const material = mesh.material as THREE.ShaderMaterial;
    const uniforms = createSeeThroughUniforms();
    applySeeThroughToActors(new THREE.Group().add(mesh), uniforms);
    const shader = compile(material, material);
    expect(shader.vertexShader.indexOf('vSeeThroughWorld = ')).toBeGreaterThan(
      shader.vertexShader.indexOf('gl_Position = '),
    );
    expect(shader.fragmentShader.lastIndexOf('discard')).toBeGreaterThan(
      shader.fragmentShader.indexOf('gl_FragColor = '),
    );
    for (const source of [shader.vertexShader, shader.fragmentShader])
      expect(source.trimEnd().endsWith('}')).toBe(true);
    expect(shader.uniforms.uOccludedFactor).toBe(uniforms.uOccludedFactor);
  });

  it('メッシュ・複数マテリアル・スプライトに 1 回だけ差し込み、対象外の印がある物は除く', () => {
    const [body, lamp, skipped] = [0, 1, 2].map(() => new THREE.MeshLambertMaterial());
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial());
    const excluded = new THREE.Mesh(new THREE.BoxGeometry(), skipped);
    excluded.userData.noSeeThrough = true;
    const group = new THREE.Group().add(new THREE.Mesh(new THREE.BoxGeometry(), [body, lamp]), sprite, excluded);
    const uniforms = createSeeThroughUniforms();
    applySeeThroughToActors(group, uniforms);
    const versions = [body, lamp, sprite.material].map((m) => m.version);
    applySeeThroughToActors(group, uniforms);
    for (const m of [body, lamp, sprite.material]) {
      expect(m.customProgramCacheKey().match(/\|see-through-actor/g)).toHaveLength(1);
    }
    expect([body, lamp, sprite.material].map((m) => m.version)).toEqual(versions);
    expect(skipped.customProgramCacheKey()).not.toContain('see-through');
  });

  it('元のシェーダは main の最後の括弧の前へ処理を足すだけで、重複も欠けもさせない', () => {
    const material = new THREE.MeshBasicMaterial();
    const uniforms = createSeeThroughUniforms();
    const root = new THREE.Mesh(new THREE.BoxGeometry(), material);
    applySeeThroughToActors(root, uniforms);
    const source = {
      vertexShader: 'void main() { if (a) { b(); } v(); }//v',
      fragmentShader: 'void main() { f(); }//f',
    };
    const shader = compile(material, source);
    expect(shader.vertexShader.startsWith(SEE_THROUGH_VERTEX_HEADER)).toBe(true);
    expect(shader.vertexShader.slice(SEE_THROUGH_VERTEX_HEADER.length)).toMatch(
      /^void main\(\) \{ if \(a\) \{ b\(\); \} v\(\); \n[^{}]*vSeeThroughWorld = [^{}]*\}\/\/v$/,
    );
    expect(shader.fragmentShader).toBe(
      `${SEE_THROUGH_FRAGMENT_HEADER}void main() { f(); ${seeThroughCutout('actor')}}//f`,
    );
  });

  it('同じユニフォームで付け直しても何も書き換えず、別のユニフォームなら結び直す', () => {
    const material = new THREE.MeshBasicMaterial();
    const root = new THREE.Mesh(new THREE.BoxGeometry(), material);
    const [first, second] = [createSeeThroughUniforms(), createSeeThroughUniforms()];
    applySeeThroughToActors(root, first);
    const shader = compile(material, THREE.ShaderLib.basic);
    const own = { value: 1 };
    shader.uniforms.uOccludedFactor = own;
    applySeeThroughToActors(root, first);
    expect(shader.uniforms.uOccludedFactor).toBe(own);
    applySeeThroughToActors(root, second);
    expect(shader.uniforms.uOccludedFactor).toBe(second.uOccludedFactor);
  });

  it('抜き始める高さは、どの車の屋根よりも高く、高架の床版より低い', () => {
    const tallest = Math.max(...Object.values(vehicles).map((v) => v.heightMeters));
    const headHeight = 0.8;
    expect(headHeight + LEVEL_CLEARANCE[0]).toBeGreaterThan(tallest + 0.5);
    // 高架の床版（地面から 10m）の上の物は抜く
    expect(headHeight + LEVEL_CLEARANCE[1]).toBeLessThan(10);
  });

  it('プレビューの車・人物にも差し込む', () => {
    const material = new THREE.MeshBasicMaterial();
    const preview = createPreviewSeeThrough();
    preview.attachActors(new THREE.Mesh(new THREE.BoxGeometry(), material));
    expect(compile(material, THREE.ShaderLib.basic).uniforms.uOccludedFactor).toBe(preview.uniforms.uOccludedFactor);
  });

  it('別々の書き換えを持つマテリアルは、後から差し込みを足しても別のプログラムにする', () => {
    const [plain, custom] = [new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial()];
    custom.onBeforeCompile = vi.fn();
    custom.onBeforeCompile.toString = vi.fn(() => '独自の書き換え');
    for (const m of [plain, custom]) chainShaderInjection(m, 'flag', 'key', vi.fn());
    expect(plain.customProgramCacheKey()).not.toBe(custom.customProgramCacheKey());
    expect(custom.customProgramCacheKey()).toContain('独自の書き換え');
  });
});
