import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  attachVehicleDentShader,
  computeVehicleDentState,
  setVehicleSootSeed,
  updateVehicleDentUniforms,
} from '../../../../src/game-app/engine/vfx/VehicleDentVfx';

const L = 4.4;
const W = 2.0;

/** onBeforeCompile に渡すシェーダの最小形 */
interface FakeShader {
  uniforms: Record<string, unknown>;
  vertexShader: string;
  fragmentShader: string;
}

/**
 * 差し込み前のシェーダを作る。
 * @returns シェーダ
 */
function fakeShader(): FakeShader {
  return {
    uniforms: {},
    vertexShader: 'A\n#include <common>\nB\n#include <begin_vertex>\nC',
    fragmentShader: 'A\n#include <common>\nB\n#include <map_fragment>\nC',
  };
}

/**
 * マテリアルへ凹みシェーダを注入してコンパイル前処理を実行する。
 * @param soot 煤を描くか
 * @returns 処理後のシェーダとマテリアル
 */
function compile(soot: boolean): { shader: FakeShader; material: THREE.MeshLambertMaterial } {
  const material = new THREE.MeshLambertMaterial();
  attachVehicleDentShader(material, { soot });
  const shader = fakeShader();
  material.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
  return { shader, material };
}

/**
 * FNV-1a ハッシュ（煤の模様のずらしの期待値計算用）。
 * @param s 文字列
 * @returns 32bit ハッシュ
 */
function fnv1a(s: string): number {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h;
}

describe('VehicleDentVfx 精密検証: 凹み状態', () => {
  it('後左象限 (4) の凹みは後方・左側の角に置く', () => {
    const s = computeVehicleDentState(4, 0.5, L, W, false);
    expect(s.dents).toHaveLength(1);
    expect(s.dents[0].x).toBeCloseTo(-0.38 * L, 9);
    expect(s.dents[0].z).toBeCloseTo(-0.32 * W, 9);
  });

  it('耐久比が数値でなければ無傷として扱う', () => {
    const s = computeVehicleDentState(1, Number.NaN, L, W, false);
    expect(s.crumple).toBe(0);
    expect(s.dents[0].radius).toBeCloseTo(0.5 * W, 9);
    expect(s.dents[0].depth).toBeCloseTo(0.45, 9);
  });
});

describe('VehicleDentVfx 精密検証: シェーダ注入', () => {
  it('煤なしは凹みの頂点・フラグメント処理だけを差し込み、煤の uniform を持たない', () => {
    const { shader, material } = compile(false);
    expect(shader.vertexShader).toContain('#include <common>\n\nuniform float uCrumple;');
    expect(shader.vertexShader).toContain('transformed.y -= uCrumple * 0.16 * dentT;');
    expect(shader.vertexShader).toContain('#include <begin_vertex>\nvDentLocal = position.xz;');
    expect(shader.vertexShader.startsWith('A\n')).toBe(true);
    expect(shader.fragmentShader).toContain('uniform vec4 uDents[4];');
    expect(shader.fragmentShader).toContain('dentShade');
    expect(shader.fragmentShader).not.toContain('uSoot');
    expect(shader.fragmentShader).not.toContain('Stryker');
    expect(shader.fragmentShader).not.toContain('#include <map_fragment>');
    expect(shader.uniforms.uSootNoise).toBeUndefined();
    expect(shader.uniforms.uDents).toBe(material.userData.dentUniforms.uDents);
    expect(material.customProgramCacheKey()).toBe('vehicle-dent');
    expect(material.version).toBeGreaterThan(0);
  });

  it('煤ありは煤のヘッダと処理を加え、ノイズテクスチャの uniform を渡す', () => {
    const { shader, material } = compile(true);
    expect(shader.fragmentShader).toContain('uniform float uSoot;');
    expect(shader.fragmentShader).toContain('uniform sampler2D uSootNoise;');
    expect(shader.fragmentShader).toContain('if (uSoot > 0.0)');
    expect(shader.fragmentShader).toContain('dentShade');
    expect(shader.uniforms.uSootNoise).toBeDefined();
    expect(material.customProgramCacheKey()).toBe('vehicle-dent-soot');
  });
});

describe('VehicleDentVfx 精密検証: uniform 更新', () => {
  it('煤の模様のずらしは車両 ID のハッシュから 0..1 の決定論的な値になる', () => {
    const material = new THREE.MeshLambertMaterial();
    const u = attachVehicleDentShader(material);
    setVehicleSootSeed(u, 'veh-42');
    const h = fnv1a('veh-42');
    expect(u.uSootSeed.value.x).toBeCloseTo((h & 0xffff) / 65536, 12);
    expect(u.uSootSeed.value.y).toBeCloseTo(((h >>> 16) & 0xffff) / 65536, 12);
  });

  it('凹みが減ったら使わない枠を深さ 0 に戻す', () => {
    const material = new THREE.MeshLambertMaterial();
    const u = attachVehicleDentShader(material);
    updateVehicleDentUniforms(u, computeVehicleDentState(15, 0.2, L, W, false), 8, L, W);
    expect(u.uDents.value[3].w).toBeGreaterThan(0);
    updateVehicleDentUniforms(u, computeVehicleDentState(1, 0.2, L, W, false), 8, L, W);
    expect(u.uDents.value[0].w).toBeGreaterThan(0);
    for (let i = 1; i < 4; i++) expect(u.uDents.value[i].toArray()).toEqual([0, 0, 1, 0]);
  });
});
