import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { GrassClumpPlacement } from '../../src/domain/index';
import {
  buildGrassClumpGroup,
  GRASS_MAX_INSTANCES_PER_CHUNK,
  GRASS_SHELL_LAYERS,
  selectGrassInstancesForBudget,
} from '../../src/map/geometry/GrassShellMesh';
import { GRASS_CULL_RADIUS_METERS } from '../../src/map/V3SceneBuilder';

/**
 * テスト用の草パッチ列を生成する
 * @param n パッチ数
 * @returns 草パッチ配置
 */
function makeClumps(n: number): GrassClumpPlacement[] {
  return Array.from({ length: n }, (_, i) => ({
    x: (i % 100) * 0.5,
    y: Math.floor(i / 100) * 0.5,
    z: 0,
    rotationRad: i * 0.1,
    scale: 1,
    scaleY: 1,
  }));
}

describe('草シェルの軽量化 (env_water_grass_and_emergency_vfx_spec §1)', () => {
  it('層数は 4・1 チャンクの上限は 1,500・草を描く距離は 150m (collision_dent_shadow_and_vehicle_tuning_spec §4)', () => {
    expect(GRASS_SHELL_LAYERS).toBe(4);
    expect(GRASS_MAX_INSTANCES_PER_CHUNK).toBe(1500);
    expect(GRASS_CULL_RADIUS_METERS).toBe(150);
  });

  it('上限以下ならそのまま、超えたら決定論的に間引き、水平スケールを補正する', () => {
    const small = makeClumps(100);
    expect(selectGrassInstancesForBudget(small, 2400)).toEqual(small);

    const big = makeClumps(9600);
    const a = selectGrassInstancesForBudget(big, 2400);
    const b = selectGrassInstancesForBudget(big, 2400);
    expect(a).toHaveLength(2400);
    expect(a).toEqual(b);
    // n / C = 4 → 補正は min(1.6, sqrt(4) = 2) = 1.6。高さは変えない
    expect(a[0].scale).toBeCloseTo(1.6, 6);
    expect(a[0].scaleY).toBe(1);
    // 入力は書き換えない
    expect(big[0].scale).toBe(1);
    // 間引きは全体から均等に選ぶ（先頭だけに偏らない）
    expect(Math.max(...a.map((c) => c.y))).toBeGreaterThan(40);
  });

  it('上限が無制限（Infinity）・0 以下・ちょうど件数なら入力の配列をそのまま返す', () => {
    const clumps = makeClumps(50);
    expect(selectGrassInstancesForBudget(clumps, Number.POSITIVE_INFINITY)).toBe(clumps);
    expect(selectGrassInstancesForBudget(clumps, 0)).toBe(clumps);
    expect(selectGrassInstancesForBudget(clumps, -3)).toBe(clumps);
    expect(selectGrassInstancesForBudget(clumps, 50)).toBe(clumps);
    expect(selectGrassInstancesForBudget(clumps, 49)).toHaveLength(49);
  });

  it('全層を 1 ジオメトリへ結合し、チャンクごとに InstancedMesh 1 個 (1 ドローコール) にする', () => {
    const clumps = makeClumps(4000);
    const group = buildGrassClumpGroup(clumps, null, {
      sliceCount: GRASS_SHELL_LAYERS,
      widthMeters: 1.4,
      heightMeters: 0.65,
      maxInstances: GRASS_MAX_INSTANCES_PER_CHUNK,
    });
    expect(group).toBeInstanceOf(THREE.Group);
    expect(group!.children).toHaveLength(1);
    const inst = group!.children[0] as THREE.InstancedMesh;
    expect(inst.isInstancedMesh).toBe(true);
    expect(inst.count).toBe(GRASS_MAX_INSTANCES_PER_CHUNK);
    const geo = inst.geometry;
    expect(geo.getAttribute('position').count).toBe(GRASS_SHELL_LAYERS * 4);
    // 層の高さ比 t (0..1) を頂点属性で持ち、根元から葉先へ単調に増える
    const shellT = geo.getAttribute('aShellT');
    expect(shellT.count).toBe(GRASS_SHELL_LAYERS * 4);
    const perLayer = Array.from({ length: GRASS_SHELL_LAYERS }, (_, l) => shellT.getX(l * 4));
    expect(perLayer[0]).toBe(0);
    expect(perLayer[GRASS_SHELL_LAYERS - 1]).toBe(1);
    for (let l = 1; l < GRASS_SHELL_LAYERS; l++) expect(perLayer[l]).toBeGreaterThan(perLayer[l - 1]);
    // 層ごとの暗化は頂点カラー（根元ほど暗い）
    const color = geo.getAttribute('color');
    expect(color.getX(0)).toBeLessThan(color.getX((GRASS_SHELL_LAYERS - 1) * 4));
  });

  it('マテリアルはチャンク間で共有し、風の uniform を持つ', () => {
    const wind = { value: 0 };
    const opts = { sliceCount: GRASS_SHELL_LAYERS, widthMeters: 1.4, heightMeters: 0.65 };
    const g1 = buildGrassClumpGroup(makeClumps(10), null, opts, wind);
    const g2 = buildGrassClumpGroup(makeClumps(20), null, opts, wind);
    const m1 = (g1!.children[0] as THREE.InstancedMesh).material as THREE.Material;
    const m2 = (g2!.children[0] as THREE.InstancedMesh).material as THREE.Material;
    expect(m1).toBe(m2);
    expect(m1.userData.gpuWindUniform).toBe(wind);
    // 風揺れは aShellT の 2 乗で葉先だけを揺らす
    const shader = {
      uniforms: {} as Record<string, unknown>,
      vertexShader: '#include <common>\n#include <begin_vertex>',
      fragmentShader: '',
    };
    m1.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
    expect(shader.uniforms.uWindTime).toBe(wind);
    expect(shader.vertexShader).toContain('aShellT * aShellT');
  });
});
