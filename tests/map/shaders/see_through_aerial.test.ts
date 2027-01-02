import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { attachSeeThroughShader, createSeeThroughUniforms } from '../../../src/map/shaders/SeeThroughShader';

/**
 * テスト用の偽シェーダ
 * @returns onBeforeCompile に渡す最小のシェーダ
 */
function fakeShader(): { uniforms: Record<string, unknown>; vertexShader: string; fragmentShader: string } {
  return {
    uniforms: {},
    vertexShader: '#include <common>\n#include <begin_vertex>\n#include <project_vertex>',
    fragmentShader: '#include <common>\n#include <dithering_fragment>',
  };
}

describe('透かしのシェーダの差し込み (env_water_grass_and_emergency_vfx_spec §2)', () => {
  it('実際の THREE.ShaderLib.lambert に対して vertex/fragment 間の varying 宣言が一致し不正マクロを含まない', () => {
    const uniforms = createSeeThroughUniforms();
    const mat = new THREE.MeshLambertMaterial();
    attachSeeThroughShader(mat, uniforms);
    const realShader = {
      uniforms: THREE.UniformsUtils.clone(THREE.ShaderLib.lambert.uniforms),
      vertexShader: THREE.ShaderLib.lambert.vertexShader,
      fragmentShader: THREE.ShaderLib.lambert.fragmentShader,
    };
    mat.onBeforeCompile(realShader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
    const VARYING_WORLD = 'varying vec3 vSeeThroughWorld;';
    expect(realShader.vertexShader).toContain(VARYING_WORLD);
    expect(realShader.fragmentShader).toContain(VARYING_WORLD);
    expect(realShader.vertexShader).not.toContain('ST_HIGHP');
    expect(realShader.fragmentShader).not.toContain('ST_HIGHP');
  });

  it('既存の onBeforeCompile（草の風・水面など）を消さずにチェーンし、キャッシュキーも区別する', () => {
    const uniforms = createSeeThroughUniforms();
    const mat = new THREE.MeshLambertMaterial();
    /**
     * 先に登録された差し込み（草の風揺れの代わり）
     * @param shader コンパイル前のシェーダ
     */
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n// WIND');
    };
    /**
     * 先に登録されたキャッシュキー
     * @returns キャッシュキー
     */
    mat.customProgramCacheKey = () => 'grass-wind';
    attachSeeThroughShader(mat, uniforms);
    const shader = fakeShader();
    mat.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
    expect(shader.vertexShader).toContain('// WIND');
    expect(shader.fragmentShader).toContain('discard');
    expect(mat.customProgramCacheKey()).toContain('grass-wind');
    expect(mat.customProgramCacheKey()).toContain('see-through');
  });

  it('共有キャッシュ済みマテリアルへ別セッションの uniforms で再アタッチすると新しい uniforms へ切り替わる', () => {
    const uniforms1 = createSeeThroughUniforms();
    uniforms1.uOccludedFactor.value = 0.0;
    const uniforms2 = createSeeThroughUniforms();
    uniforms2.uOccludedFactor.value = 0.9;

    const mat = new THREE.MeshLambertMaterial();
    attachSeeThroughShader(mat, uniforms1);
    attachSeeThroughShader(mat, uniforms2);

    const shader = fakeShader();
    mat.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
    expect((shader.uniforms.uOccludedFactor as { value: number }).value).toBeCloseTo(0.9, 5);
  });

  it('Three.js ShaderChunk 展開後の GLSL で #include 漏れ・varying 不一致・uniform 未バインドが無いことを検証できる', () => {
    const uniforms = createSeeThroughUniforms();
    for (const libName of ['lambert', 'basic'] as const) {
      const mat = libName === 'lambert' ? new THREE.MeshLambertMaterial() : new THREE.MeshBasicMaterial();
      attachSeeThroughShader(mat, uniforms);
      const lib = THREE.ShaderLib[libName];
      const shader = {
        uniforms: THREE.UniformsUtils.clone(lib.uniforms),
        vertexShader: lib.vertexShader,
        fragmentShader: lib.fragmentShader,
      };
      mat.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);

      /**
       * Three.js の #include チャンクを再帰展開する
       * @param src シェーダ文字列
       * @returns 展開済み GLSL 文字列
       */
      const resolveIncludes = (src: string): string =>
        src.replace(/#include <(\w+)>/g, (_, name: string) => {
          const chunk = THREE.ShaderChunk[name as keyof typeof THREE.ShaderChunk];
          return chunk ? resolveIncludes(chunk) : `#include <${name}>`;
        });
      const expandedVert = resolveIncludes(shader.vertexShader);
      const expandedFrag = resolveIncludes(shader.fragmentShader);

      const VARYING_WORLD = 'varying vec3 vSeeThroughWorld;';
      expect(expandedVert).not.toMatch(/#include </);
      expect(expandedFrag).not.toMatch(/#include </);
      expect(expandedVert).toContain(VARYING_WORLD);
      expect(expandedFrag).toContain(VARYING_WORLD);
      expect(expandedVert).toContain('vSeeThroughWorld = (modelMatrix * seeThroughWorld).xyz;');
      for (const [name, uniform] of Object.entries(uniforms)) {
        expect(shader.uniforms[name], name).toBe(uniform);
        expect(expandedFrag).toContain(` ${name}`);
      }
    }
  });
});
