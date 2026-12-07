import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { ProceduralBuildingDescriptor } from '../domain/placement/proceduralStructures';
import { planRooftop, type RooftopPlan, roofFinishOf } from '../domain/placement/rooftopPlan';
import { srgbHexToLinear } from '../domain/road/roadMarkings';
import { getTimeOfDayPalette } from '../src/engine/LightingShadowSystem';
import {
  AVIATION_BLINK_ON_SEC,
  AVIATION_BLINK_PERIOD_SEC,
  createAviationLightsMesh,
  setAviationLightLook,
  setAviationLightTime,
} from '../src/map/AviationLights';
import {
  buildProceduralBuildingsMesh,
  buildProceduralRoofsMesh,
  ROOFTOP_WHITE_UV,
} from '../src/map/ProceduralMeshBuilder';
import type { RooftopOptions } from '../src/map/RooftopLayer';

/**
 * 試験用の箱ビル
 * @param x 中心 X
 * @returns 建物記述子
 */
function building(x: number): ProceduralBuildingDescriptor {
  return {
    kind: 'office_building',
    footprintShape: 'box',
    cx: 0,
    cy: 0,
    bx: 0,
    by: 0,
    x,
    y: 100,
    w: 30,
    d: 20,
    baseZ: 0,
    facingRad: 0,
    colorHex: 0x94a3b8,
    roofShape: 'flat_parapet',
    roofHeight: 0.4,
    roofColorHex: 0x64748b,
    layers: [
      { role: 'ground', moduleId: 'ground_shop', zBottom: 0, height: 4, repeatY: 1, insetMeters: 0 },
      { role: 'mid', moduleId: 'mid_office', zBottom: 4, height: 32, repeatY: 10, insetMeters: 0.1 },
      { role: 'crown', moduleId: 'crown_parapet', zBottom: 36, height: 1.2, repeatY: 1, insetMeters: 0.15 },
    ],
    collisionParts: [{ x, y: 100, w: 30, d: 20 }],
  };
}

/**
 * メッシュの三角形数
 * @param mesh メッシュ
 * @returns 三角形数
 */
function triangles(mesh: THREE.Mesh | null): number {
  return (mesh?.geometry.getAttribute('position').count ?? 0) / 3;
}

// visual_update_daytime_tokyo_spec §5
describe('屋根メッシュへの屋上設備の結合（§5.0）', () => {
  const buildings = [building(100), building(150), building(200)];
  const plans = buildings.map((b) => planRooftop(b)).filter((p): p is RooftopPlan => p !== null);

  it('屋上設備を指定すると、陸屋根の小箱の代わりに設備・縁の帯・影が同じ 1 つのメッシュへ入る', () => {
    const plain = buildProceduralRoofsMesh(buildings, null, null);
    const rich = buildProceduralRoofsMesh(buildings, null, null, { plans, triangleBudget: 100000 });
    expect(triangles(plain)).toBe(3 * 10);
    expect(triangles(rich)).toBeGreaterThan(300);
    expect(rich?.material).toBe(plain?.material);
    expect(rich?.name).toBe('proceduralRoofs');
  });

  it('屋上設備は、アトラスのほぼ白い 1 点を参照する（頂点カラーの色がそのまま見える）', async () => {
    const fs = await import('node:fs');
    const { PNG } = await import('pngjs');
    const png = PNG.sync.read(fs.readFileSync('public/assets/buildings/building_atlas.png'));
    // テクスチャは flipY（v = 0 が画像の下端）
    const x = Math.floor(ROOFTOP_WHITE_UV[0] * png.width);
    const y = Math.floor((1 - ROOFTOP_WHITE_UV[1]) * png.height);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const i = ((y + dy) * png.width + x + dx) * 4;
        for (let k = 0; k < 3; k++) expect(png.data[i + k]).toBeGreaterThanOrEqual(215);
      }
    }
    const rich = buildProceduralRoofsMesh(buildings, null, null, { plans, triangleBudget: 100000 });
    const uv = rich?.geometry.getAttribute('uv');
    const last = (uv?.count ?? 0) - 1;
    expect(uv?.getX(last)).toBeCloseTo(ROOFTOP_WHITE_UV[0], 6);
    expect(uv?.getY(last)).toBeCloseTo(ROOFTOP_WHITE_UV[1], 6);
  });

  it('防水面は建物メッシュの最上層の上面の色（白い 1 点を参照）で描き、三角形は増えない', () => {
    const plain = buildProceduralBuildingsMesh(buildings, null, null);
    const finished = buildProceduralBuildingsMesh(buildings, null, null, { roofFinish: true });
    expect(triangles(finished)).toBe(triangles(plain));
    const pos = finished?.geometry.getAttribute('position');
    const col = finished?.geometry.getAttribute('color');
    const uv = finished?.geometry.getAttribute('uv');
    const top = 37.2;
    let capVerts = 0;
    for (let i = 0; i < (pos?.count ?? 0); i += 3) {
      const flatTop = [0, 1, 2].every((k) => Math.abs((pos?.getY(i + k) ?? 0) - top) < 1e-6);
      if (!flatTop) continue;
      const b = buildings.find((bb) => Math.abs((pos?.getX(i) ?? 0) - bb.x) <= bb.w / 2 + 1e-6);
      const want = srgbHexToLinear(roofFinishOf(b as ProceduralBuildingDescriptor).colorHex);
      for (let k = 0; k < 3; k++) {
        expect(col?.getX(i + k)).toBeCloseTo(want[0], 4);
        expect(col?.getZ(i + k)).toBeCloseTo(want[2], 4);
        expect(uv?.getX(i + k)).toBeCloseTo(ROOFTOP_WHITE_UV[0], 6);
      }
      capVerts += 3;
    }
    expect(capVerts).toBeGreaterThan(0);
  });

  it('三角形の上限を守る（上限が小さいと間引く）', () => {
    const rich = buildProceduralRoofsMesh(buildings, null, null, { plans, triangleBudget: 100000 });
    const cut = buildProceduralRoofsMesh(buildings, null, null, { plans, triangleBudget: 150 });
    expect(triangles(cut)).toBeLessThanOrEqual(150);
    expect(triangles(cut)).toBeLessThan(triangles(rich));
  });
});

describe('航空障害灯（§5.3）', () => {
  const positions: Array<[number, number, number]> = [
    [0, 50, 0],
    [10, 50, 0],
    [0, 50, 10],
  ];

  it('全灯を 1 つの InstancedMesh（加算合成・深度書き込みなし・霧の対象外）で描く', () => {
    const mesh = createAviationLightsMesh(positions, 0.35, 0.55);
    expect(mesh).not.toBeNull();
    expect(mesh?.count).toBe(3);
    const mat = mesh?.material as THREE.ShaderMaterial;
    expect(mat.blending).toBe(THREE.AdditiveBlending);
    expect(mat.depthWrite).toBe(false);
    expect(mat.fog).toBe(false);
    expect(mesh?.userData.noSeeThrough).toBe(true);
    expect(mesh?.userData.noOcclusion).toBe(true);
    const m = new THREE.Matrix4();
    mesh?.getMatrixAt(1, m);
    expect(new THREE.Vector3().setFromMatrixPosition(m).toArray()).toEqual([10, 50, 0]);
    expect(createAviationLightsMesh([], 1, 1)).toBeNull();
  });

  it('点滅は毎分 40 回（1.5 秒周期、0.5 秒点灯）を頂点シェーダで計算する', () => {
    expect(AVIATION_BLINK_PERIOD_SEC).toBe(1.5);
    expect(AVIATION_BLINK_ON_SEC).toBe(0.5);
    const mat = createAviationLightsMesh(positions, 1, 1)?.material as THREE.ShaderMaterial;
    expect(mat.vertexShader).toContain('mod(uTime, 1.50)');
  });

  it('時間帯で大きさ・強さを変え、昼は小さく弱い', () => {
    const mesh = createAviationLightsMesh(positions, 0.35, 0.55) as THREE.InstancedMesh;
    setAviationLightLook(mesh, 1, 1);
    setAviationLightTime(mesh, 12.5);
    const u = (mesh.material as THREE.ShaderMaterial).uniforms;
    expect(u.uRadius.value).toBe(1);
    expect(u.uIntensity.value).toBe(1);
    expect(u.uTime.value).toBe(12.5);
    const noon = getTimeOfDayPalette('noon');
    const dusk = getTimeOfDayPalette('dusk');
    const night = getTimeOfDayPalette('night');
    expect([noon.aviationLightRadius, noon.aviationLightIntensity]).toEqual([0.35, 0.55]);
    expect(dusk.aviationLightRadius).toBeGreaterThan(noon.aviationLightRadius);
    expect(night.aviationLightIntensity).toBeGreaterThanOrEqual(dusk.aviationLightIntensity);
  });
});

describe('populateV3SceneGroup の屋上（shibuya）', () => {
  it('屋上設備を有効にしてもチャンクのメッシュ数は増えず、航空障害灯が 1 つの InstancedMesh で加わる', async () => {
    const fs = await import('node:fs');
    const { populateV3SceneGroup } = await import('../src/map/V3SceneBuilder');
    const project = JSON.parse(fs.readFileSync('assets/map/v3/shibuya.json', 'utf8'));
    /**
     * シーンを組み、メッシュ数と屋根の三角形数を数える
     * @param rooftop 屋上の指定
     * @returns 数
     */
    async function build(rooftop?: RooftopOptions) {
      const group = new THREE.Group();
      await populateV3SceneGroup(
        group,
        project,
        { version: '1.0', items: {} },
        { includePickupMarkers: false, rooftop },
      );
      let meshes = 0;
      let roofTris = 0;
      let lights = 0;
      group.traverse((o) => {
        if (o.name === 'aviationLights') {
          lights += (o as THREE.InstancedMesh).count;
          return;
        }
        if ((o as THREE.Mesh).isMesh) meshes++;
        if (o.name === 'proceduralRoofs') roofTris += triangles(o as THREE.Mesh);
      });
      return { meshes, roofTris, lights, group };
    }
    const off = await build();
    const on = await build({ equipment: true, triangleBudget: 6000, parapets: true, aviationLights: true });
    expect(on.meshes).toBe(off.meshes);
    expect(on.roofTris).toBeGreaterThan(off.roofTris * 3);
    const low = await build({ equipment: true, triangleBudget: 2000, parapets: false, aviationLights: true });
    expect(low.meshes).toBe(off.meshes);
    expect(low.roofTris).toBeLessThan(on.roofTris);
    expect(on.lights).toBeGreaterThanOrEqual(4 * 4);
    expect(on.group.userData.aviationLights).toBeDefined();
  }, 240000);
});
