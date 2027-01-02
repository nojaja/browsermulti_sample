import type * as THREE from 'three';
import { expect, it } from 'vitest';
import { CombatVfxPool } from '../../../../src/game-app/engine/vfx/CombatVfxPool';
import { createParticleMaterial } from '../../../../src/game-app/engine/vfx/ParticleMaterial';

const COMMON_INC = '#include <common>';

/**
 * 描画コンテキストを使わず、コンパイル時のシェーダーと時刻参照を取得する。
 * @param material 粒子の描画材質
 * @returns シェーダーの差し込み結果
 */
function compileParticleShader(material: THREE.MeshBasicMaterial) {
  const shader = {
    uniforms: {} as Record<string, THREE.IUniform>,
    vertexShader: '#include <common>\n#include <begin_vertex>\n#include <uv_vertex>\n#include <project_vertex>',
    fragmentShader: '#include <common>\n#include <color_fragment>',
  };
  material.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, null as never);
  return shader;
}

it('再コンパイル後も各プール専用の時刻を参照し、他のプールの更新に影響されない', () => {
  const clock = { value: 0 };
  const additive = createParticleMaterial(true, clock);
  const alpha = createParticleMaterial(false, { value: 2 });
  const time = compileParticleShader(additive).uniforms.uTime;
  clock.value = 0.75;
  expect(time.value).toBe(0.75);
  expect(compileParticleShader(additive).uniforms.uTime).toBe(time);
  expect(compileParticleShader(alpha).uniforms.uTime.value).toBe(2);
});

it('シェーダへ GPU 物理・UV 矩形・フェード・煙の陰影を差し込み、uTime を共有する', () => {
  const pool = new CombatVfxPool(4);
  const shader = compileParticleShader(pool.alphaPool.material);
  const v = shader.vertexShader;
  for (const snippet of [
    'uniform float uTime;',
    'attribute vec4 aPosScale;',
    'attribute vec4 aGpuExtra;',
    'varying float vInstanceAlpha;',
    'float gpuAge = uTime - aTiming.x;',
    'float blastFlag = floor(aGpuExtra.z / 10.0);',
    'vMapUv = vec2(aUvRect.x + fOff * aUvRect.z, aUvRect.y) + uv * aUvRect.zw;',
    'float gpuBounce = mod(aGpuExtra.z, 10.0);',
    'gl_Position = projectionMatrix * mvPosition;',
    'vSmoke = (isGpu && aGpuExtra.w > 1.5) ? 1.0 : 0.0;',
    'varying vec3 vSmokeAxZ;',
    'mat3 smokeBasis = mat3(modelMatrix) * mat3(instanceMatrix);',
  ]) {
    expect(v, snippet).toContain(snippet);
  }
  for (const inc of [COMMON_INC, '#include <begin_vertex>', '#include <uv_vertex>']) expect(v).toContain(inc);
  expect(v).not.toContain('#include <project_vertex>');
  // 差し込みは各 include の直後
  expect(v.indexOf('uniform float uTime;')).toBeGreaterThan(v.indexOf(COMMON_INC));
  expect(v.indexOf('float gpuAge')).toBeGreaterThan(v.indexOf('#include <begin_vertex>'));
  expect(v.indexOf('vMapUv =')).toBeGreaterThan(v.indexOf('#include <uv_vertex>'));
  const f = shader.fragmentShader;
  expect(f).toContain('diffuseColor.a *= vInstanceAlpha;');
  expect(f).toContain('diffuseColor.a *= smokeShadeAlpha(vSmokeQ, vSmokeSeed, vGpuT);');
  expect(f).toContain('varying float vGpuT;');
  expect(f).toContain('varying vec2 vSmokeQ;');
  expect(f).toContain('#include <color_fragment>');
  expect(f.indexOf('varying float vInstanceAlpha;')).toBeGreaterThan(f.indexOf(COMMON_INC));
  expect(f.indexOf('diffuseColor.a *= vInstanceAlpha;')).toBeGreaterThan(f.indexOf('#include <color_fragment>'));

  expect(shader.uniforms.uTime.value).toBe(0);
  pool.update(0.25);
  expect(shader.uniforms.uTime.value).toBeCloseTo(0.25, 10);
  pool.update(0.5);
  expect(shader.uniforms.uTime.value).toBeCloseTo(0.75, 10);
});
