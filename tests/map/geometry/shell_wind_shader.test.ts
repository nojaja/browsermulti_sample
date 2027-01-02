import * as THREE from 'three';
import { expect, it } from 'vitest';
import { attachShellWindShader } from '../../../src/map/geometry/ProceduralMeshBuilder';

it('風揺れを後から加えても既存の頂点処理とプログラムキーを維持する', () => {
  const mat = new THREE.MeshLambertMaterial();
  /**
   * 先に登録した処理を識別する。
   * @returns 既存のプログラムキー
   */
  mat.customProgramCacheKey = () => 'existing';
  /**
   * 先に登録した処理が風揺れの挿入先を用意する。
   * @param shader コンパイル前のシェーダー
   */
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader += '\n#include <begin_vertex>';
  };
  const wind = { value: 3 };
  const sway = { phaseX: 1, phaseZ: 2, speed: 3, amp: 4, zRatio: 0.5, cacheKey: 'test-wind' };
  attachShellWindShader(mat, wind, sway);
  const version = mat.version;
  attachShellWindShader(mat, wind, sway);
  expect(mat.version).toBe(version);
  const shader = { uniforms: {}, vertexShader: '#include <common>' } as THREE.WebGLProgramParametersWithUniforms;
  mat.onBeforeCompile(shader, {} as THREE.WebGLRenderer);
  expect(shader.vertexShader).toContain('float wAmp = aShellT * aShellT * 4.000;');
  expect(shader.uniforms.uWindTime).toBe(wind);
  expect(mat.customProgramCacheKey()).toBe('existing|test-wind');
});
