import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SpriteStackRenderer } from '../../../../src/game-app/engine/sprite/SpriteStackRenderer';
import {
  attachVehicleDentShader,
  computeVehicleDentState,
  updateVehicleDentUniforms,
  type VehicleDentUniforms,
} from '../../../../src/game-app/engine/vfx/VehicleDentVfx';
import { WorldState } from '../../../../src/game-app/game/WorldState';
import { testMatchConfig } from '../../../helpers/world/testMatchConfig';

const L = 4.4;
const W = 2.0;

describe('車両の凹み・歪み VFX (collision_dent_shadow_and_vehicle_tuning_spec §2)', () => {
  it('無傷なら凹みも歪みも無い', () => {
    const s = computeVehicleDentState(0, 1, L, W, false);
    expect(s.dents).toHaveLength(0);
    expect(s.crumple).toBe(0);
  });

  it('損傷した象限の角に凹みを置く（前左=1・前右=2・後左=4・後右=8、+X 前方・+Z 右側）', () => {
    const s = computeVehicleDentState(1 | 8, 0.5, L, W, false);
    expect(s.dents).toHaveLength(2);
    const fl = s.dents[0];
    expect(fl.x).toBeCloseTo(0.38 * L, 6);
    expect(fl.z).toBeCloseTo(-0.32 * W, 6);
    const rr = s.dents[1];
    expect(rr.x).toBeCloseTo(-0.38 * L, 6);
    expect(rr.z).toBeCloseTo(0.32 * W, 6);
    // 損傷度 s = 0.5 → 半径 (0.5 + 0.25) W、深さ 0.45 + 0.275（破損差分の廃止に合わせて大げさにした。§8.4）
    expect(fl.radius).toBeCloseTo(0.75 * W, 6);
    expect(fl.depth).toBeCloseTo(0.725, 6);
    expect(s.crumple).toBeCloseTo(0.5, 6);
  });

  it('損傷が進むほど凹みは大きく深くなり、爆発済みは最大', () => {
    const light = computeVehicleDentState(2, 0.95, L, W, false);
    const heavy = computeVehicleDentState(2, 0.1, L, W, false);
    expect(heavy.dents[0].radius).toBeGreaterThan(light.dents[0].radius);
    expect(heavy.dents[0].depth).toBeGreaterThan(light.dents[0].depth);
    // 軽傷 (s < 0.1) では歪ませない
    expect(light.crumple).toBe(0);
    const wreck = computeVehicleDentState(15, 0.8, L, W, true);
    expect(wreck.dents).toHaveLength(4);
    expect(wreck.crumple).toBe(1);
    expect(wreck.dents[0].depth).toBeCloseTo(1, 6);
  });

  it('車両マテリアルへ凹みシェーダを注入し、uniform へ凹みを書き込む', () => {
    const mat = new THREE.MeshLambertMaterial({ map: new THREE.DataTexture(new Uint8Array(4), 1, 1) });
    const uniforms = attachVehicleDentShader(mat);
    expect(mat.userData.dentUniforms).toBe(uniforms);
    const shader = {
      uniforms: {} as Record<string, unknown>,
      vertexShader: '#include <common>\n#include <begin_vertex>',
      fragmentShader: '#include <common>\n#include <map_fragment>\n#include <color_fragment>',
    };
    mat.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
    expect(shader.uniforms.uDents).toBe(uniforms.uDents);
    expect(shader.uniforms.uCrumple).toBe(uniforms.uCrumple);
    expect(shader.fragmentShader).toContain('uDents');
    expect(shader.vertexShader).toContain('uCrumple');

    updateVehicleDentUniforms(uniforms, computeVehicleDentState(4, 0.3, L, W, false), 15, L, W);
    const d0 = uniforms.uDents.value[0];
    expect(d0.x).toBeCloseTo(-0.38 * L, 6);
    expect(d0.w).toBeGreaterThan(0);
    // 使わない枠は深さ 0
    expect(uniforms.uDents.value[1].w).toBe(0);
    expect(uniforms.uSliceCount.value).toBe(15);
    expect(uniforms.uDentSize.value.x).toBeCloseTo(L, 6);
  });
});

describe('SpriteStackRenderer は車両の損傷から凹みを描く', () => {
  it('積層スプライトの車両マテリアルに凹みシェーダを付け、損傷ビットと耐久比を反映する', () => {
    const renderer = new SpriteStackRenderer('noon');
    const assets = renderer.assets as unknown as {
      ready: boolean;
      meta: unknown;
      textures: Map<string, THREE.Texture>;
    };
    assets.meta = {
      assets: { 'vehicles/taxi': { path: 'p', category: 'vehicle', sliceW: 20, sliceH: 44, sliceCount: 15 } },
    };
    assets.textures.set('vehicles/taxi', new THREE.DataTexture(new Uint8Array(4), 1, 1));
    assets.ready = true;
    const world = new WorldState(testMatchConfig({ targetValue: 0, timeLimitSec: 0 }));
    world.vehicles.clear();
    const car = world.spawnVehicle('taxi', 80, 80, 0);
    renderer.sync(world, 1 / 60, 'none');
    const g = renderer.group.children.find((c) => c.userData.stackMesh) as THREE.Group;
    const mat = (g.userData.stackMesh as THREE.Mesh).material as THREE.MeshLambertMaterial;
    const uniforms = mat.userData.dentUniforms as VehicleDentUniforms;
    expect(uniforms).toBeDefined();
    expect(uniforms.uDents.value.every((d) => d.w === 0)).toBe(true);

    car.damageMask = 2;
    car.hp = car.maxHp * 0.3;
    renderer.sync(world, 1 / 60, 'none');
    expect(uniforms.uDents.value[0].w).toBeGreaterThan(0.7);
    expect(uniforms.uDents.value[0].x).toBeGreaterThan(0);
    expect(uniforms.uDents.value[0].y).toBeGreaterThan(0);
    expect(uniforms.uCrumple.value).toBeCloseTo(0.7, 6);
    expect(uniforms.uSliceCount.value).toBe(15);
  });
});
