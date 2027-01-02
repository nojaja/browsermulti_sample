import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import type { ProceduralBuildingDescriptor } from '../../../src/domain/placement/proceduralStructures';
import {
  aviationLightPositions,
  ROOFTOP_SHADOW_OPACITY,
  type RooftopShadow,
  roofClipRect,
} from '../../../src/domain/placement/rooftopMesh';
import { planRooftop, type RooftopPlan, roofFinishOf } from '../../../src/domain/placement/rooftopPlan';
import { srgbHexToLinear } from '../../../src/domain/road/roadMarkings';
import { FIXED_SUN } from '../../../src/domain/vfx/sunPath';
import { createBiomeLookup, type RooftopOptions } from '../../../src/map/buildings/RooftopLayer';
import {
  buildProceduralBuildingsMesh,
  buildProceduralRoofsMesh,
  ROOFTOP_WHITE_UV,
} from '../../../src/map/geometry/ProceduralMeshBuilder';
import {
  AVIATION_BLINK_ON_SEC,
  AVIATION_BLINK_PERIOD_SEC,
  AVIATION_GLARE_SCALE,
  aviationBlinkLevel,
  createAviationLightsMesh,
  setAviationLightLook,
  setAviationLightTime,
} from '../../../src/map/lighting/AviationLights';
import { getSunShadowUniforms, setShadowSun } from '../../../src/map/lighting/SunShadow';
import {
  BUILDING_SHADOW_STENCIL_BIT,
  buildRooftopShadowMesh,
  getRooftopShadowMaterial,
} from '../../../src/map/lighting/WorldShadowBuilder';
import { getTimeOfDayPalette } from '../../../src/shared/LightingShadowSystem';
import { sliceProjectToChunks } from '../../helpers/world/testMapProject';
import { readTestMapProject } from '../../helpers/map/testMaps';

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

describe('屋上の影メッシュ（§10.6）', () => {
  afterEach(() => setShadowSun(FIXED_SUN));
  const clip = roofClipRect(
    [
      [0, 0],
      [30, 0],
      [30, 20],
      [0, 20],
    ],
    0.3,
  );
  const shadows: RooftopShadow[] = [
    {
      poly: [
        [8, 8],
        [12, 8],
        [12, 11],
        [8, 11],
      ],
      z: 10.05,
      h: 3.5,
      clip,
    },
  ];

  it('柱の掃引（下端 + 上端 + 側面）の三角形に、shadowH・屋上の矩形（roofClip・roofAxis）を頂点ごとに持たせる', () => {
    const mesh = buildRooftopShadowMesh(shadows) as THREE.Mesh;
    expect(mesh.name).toBe('rooftopShadows');
    const geo = mesh.geometry;
    const n = 2 * 2 * 3 + 4 * 6;
    expect(geo.getAttribute('position').count).toBe(n);
    expect(geo.getAttribute('shadowH').count).toBe(n);
    const rc = geo.getAttribute('roofClip');
    const ax = geo.getAttribute('roofAxis');
    expect([rc.itemSize, ax.itemSize]).toEqual([4, 2]);
    expect([rc.getX(5), rc.getY(5), rc.getZ(5), rc.getW(5)]).toEqual(
      [clip.cx, clip.cy, clip.hx, clip.hy].map(Math.fround),
    );
    expect([ax.getX(5), ax.getY(5)]).toEqual([clip.ux, clip.uy].map(Math.fround));
    const pos = geo.getAttribute('position');
    const sh = geo.getAttribute('shadowH');
    for (let i = 0; i < n; i++) {
      // 頂点は固定の太陽で投影した位置、高さは屋上面の 0.05m 上
      expect(pos.getY(i)).toBeCloseTo(10.05, 4);
      expect([0, 3.5]).toContain(sh.getX(i));
    }
    expect(mesh.material).toBe(getRooftopShadowMaterial());
    expect(buildRooftopShadowMesh([])).toBeNull();
  });

  it('マテリアルは黒・不透明度 0.5 × 太陽の濃さ・建物の影と同じステンシルのビット', () => {
    const mat = getRooftopShadowMaterial();
    expect(mat.color.getHex()).toBe(0x000000);
    expect(mat.opacity).toBeCloseTo(ROOFTOP_SHADOW_OPACITY, 9);
    expect(mat.stencilWrite).toBe(true);
    expect(mat.stencilRef).toBe(BUILDING_SHADOW_STENCIL_BIT);
    setShadowSun({ ...FIXED_SUN, strength: 0.5 });
    expect(mat.opacity).toBeCloseTo(0.29, 9);
    setShadowSun({ ...FIXED_SUN, strength: 0 });
    expect(mat.visible).toBe(false);
  });

  it('頂点シェーダで今の太陽へずらした後、屋上の矩形の中へ収める（共有 uniform）', () => {
    const mat = getRooftopShadowMaterial();
    const shader = {
      uniforms: {} as Record<string, unknown>,
      vertexShader: '#include <common>\nvoid main() {\n#include <begin_vertex>\n#include <project_vertex>\n}',
      fragmentShader: 'void main() {}',
    };
    mat.onBeforeCompile(shader as never, {} as never);
    expect(shader.vertexShader).toContain('attribute vec4 roofClip;');
    expect(shader.vertexShader).toContain('attribute vec2 roofAxis;');
    expect(shader.vertexShader).toContain('uShadowDelta * shadowH');
    expect(shader.vertexShader).toContain('clamp(');
    expect(shader.uniforms.uShadowDelta).toBe(getSunShadowUniforms().uShadowDelta);
  });

  it('buildProceduralRoofsMesh は屋上の影を userData.rooftopShadows に渡し、屋根の三角形には入れない', () => {
    const buildings = [building(100), building(150)];
    const plans = buildings.map((b) => planRooftop(b)).filter((p): p is RooftopPlan => p !== null);
    const rich = buildProceduralRoofsMesh(buildings, null, null, { plans, triangleBudget: 100000 });
    const list = rich?.userData.rooftopShadows as RooftopShadow[];
    expect(list.length).toBeGreaterThan(0);
    expect(buildProceduralRoofsMesh(buildings, null, null)?.userData.rooftopShadows).toBeUndefined();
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

  it('点滅は毎分 25 回（2.4 秒周期）でゆっくり立ち上がり・立ち下がる明るさを頂点シェーダで計算する', () => {
    expect(AVIATION_BLINK_PERIOD_SEC).toBeCloseTo(2.4, 9);
    expect(AVIATION_BLINK_ON_SEC).toBe(1);
    // 経過時間 0 で点灯し切っている（時間を進めないエディタの 3D 簡易プレビューでも見える）
    expect(aviationBlinkLevel(0)).toBe(1);
    expect(aviationBlinkLevel(0.6)).toBe(1);
    expect(aviationBlinkLevel(0.95)).toBeGreaterThan(0);
    expect(aviationBlinkLevel(0.95)).toBeLessThan(1);
    expect(aviationBlinkLevel(1.7)).toBe(0);
    expect(aviationBlinkLevel(2.25)).toBeGreaterThan(0);
    expect(aviationBlinkLevel(2.25)).toBeLessThan(1);
    expect(aviationBlinkLevel(2.4 + 0.6)).toBeCloseTo(1, 9);
    const mat = createAviationLightsMesh(positions, 1, 1)?.material as THREE.ShaderMaterial;
    expect(mat.vertexShader).toContain('mod(uTime + 0.30, 2.40)');
  });

  it('グレア: 円板は灯の半径の 2 倍に広げ、芯・にじみ・4 方向の光条を 1 枚で描く', () => {
    expect(AVIATION_GLARE_SCALE).toBe(2.0);
    const mat = createAviationLightsMesh(positions, 1, 1)?.material as THREE.ShaderMaterial;
    expect(mat.vertexShader).toContain(`uRadius * ${AVIATION_GLARE_SCALE.toFixed(1)}`);
    expect(mat.fragmentShader).toContain('streak');
    expect(mat.fragmentShader).toContain('halo');
  });

  it('大きさ・強さは時間帯で変えない（昼も夜と同じく点滅が見える）', () => {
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
    for (const p of [noon, dusk, night]) {
      expect([p.aviationLightRadius, p.aviationLightIntensity]).toEqual([1, 1]);
    }
  });
});

describe('populateV3SceneGroup の屋上（shibuya）', () => {
  it('屋上設備を有効にするとチャンクに屋上の影メッシュが 1 つずつ加わり（ほかは増えない）、航空障害灯が 1 つの InstancedMesh で加わる', async () => {
    const { populateV3SceneGroup } = await import('../../../src/map/V3SceneBuilder');
    const project = sliceProjectToChunks(readTestMapProject('shibuya'), 2, 2, 1, 1);
    /**
     * シーンを組み、メッシュ数と屋根の三角形数を数える
     * @param rooftop 屋上の指定
     * @returns 数
     */
    async function build(rooftop?: RooftopOptions) {
      const group = new THREE.Group();
      await populateV3SceneGroup(group, project, { includePickupMarkers: false, rooftop });
      let meshes = 0;
      let roofTris = 0;
      let lights = 0;
      let rooftopShadows = 0;
      let roofs = 0;
      group.traverse((o) => {
        if (o.name === 'aviationLights') {
          lights += (o as THREE.InstancedMesh).count;
          return;
        }
        if (o.name === 'rooftopShadows') {
          rooftopShadows++;
          return;
        }
        if (o.name === 'proceduralRoofs') roofs++;
        if ((o as THREE.Mesh).isMesh) meshes++;
        if (o.name === 'proceduralRoofs') roofTris += triangles(o as THREE.Mesh);
      });
      return { meshes, roofTris, lights, group, rooftopShadows, roofs };
    }
    const off = await build();
    const on = await build({ equipment: true, triangleBudget: 6000, parapets: true, aviationLights: true });
    expect(on.meshes).toBe(off.meshes);
    expect(off.rooftopShadows).toBe(0);
    expect(on.rooftopShadows).toBeGreaterThan(0);
    expect(on.rooftopShadows).toBeLessThanOrEqual(on.roofs);
    expect(on.roofTris).toBeGreaterThan(off.roofTris * 3);
    const low = await build({ equipment: true, triangleBudget: 2000, parapets: false, aviationLights: true });
    expect(low.meshes).toBe(off.meshes);
    expect(low.roofTris).toBeLessThan(on.roofTris);
    expect(on.lights).toBeGreaterThanOrEqual(4 * 4);
    expect(on.group.userData.aviationLights).toBeDefined();
    // 35m 以上の建物とヘリポートのある建物（屋上の配置はバイオーム込みで描画と同じ）
    const { buildPreviewSceneDescriptor } = await import('../../../src/map/V3RuntimeBridge');
    const buildings = buildPreviewSceneDescriptor(project).proceduralEnv.buildings;
    const biomeAt = createBiomeLookup(project);
    const expected = buildings.flatMap((b) =>
      aviationLightPositions(b, planRooftop(b, { biome: biomeAt(b.x, b.y) })),
    ).length;
    expect(on.lights).toBe(expected);
    const heliLights = expected - buildings.flatMap((b) => aviationLightPositions(b)).length;
    expect(heliLights).toBeGreaterThan(0);
  }, 240000);
});
