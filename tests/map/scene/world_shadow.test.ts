import fs from 'node:fs';
import * as THREE from 'three';
import { beforeEach, describe, expect, it } from 'vitest';
import { buildRoundedBarrelPolygon, type ProceduralBuildingDescriptor } from '../../../src/domain/index';
import {
  buildingShadowCasters,
  computeProjectedShadowPolygon,
  convexHull2D,
  projectElevatedTrianglesToGround,
  SHADOW_DIR,
  SHADOW_LENGTH_PER_METER,
} from '../../../src/domain/placement/projectedShadow';
import type { MapProject } from '../../../src/domain/schema/mapSchema';
import { FIXED_SUN } from '../../../src/domain/vfx/sunPath';
import { setShadowSun } from '../../../src/map/lighting/SunShadow';
import {
  buildGrassShadowMesh,
  buildShadowCastersMesh,
  computeModelShadowCaster,
  getWorldShadowMaterial,
} from '../../../src/map/lighting/WorldShadowBuilder';
import { populateV3SceneGroup } from '../../../src/map/V3SceneBuilder';
import { computeDropShadowOffset } from '../../../src/shared/LightingShadowSystem';
import { testMatchConfig } from '../../helpers/world/testMatchConfig';

/**
 * 多角形の面積（符号なし）
 * @param pts 頂点列
 * @returns 面積
 */
function polygonArea(pts: Array<[number, number]>): number {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % pts.length];
    a += x0 * y1 - x1 * y0;
  }
  return Math.abs(a) / 2;
}

const square: Array<[number, number]> = [
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
];

describe('ワールドの投影シャドウ (collision_dent_shadow_and_vehicle_tuning_spec §3)', () => {
  beforeEach(() => setShadowSun(FIXED_SUN));

  it('影は日本の午前の太陽（南東）と反対の北西 (−X, −Y) へ落ち、車両・人物のドロップシャドウと同じ長さ', () => {
    expect(SHADOW_DIR.x).toBeCloseTo(-Math.SQRT1_2, 9);
    expect(SHADOW_DIR.y).toBeCloseTo(-Math.SQRT1_2, 9);
    const a = computeDropShadowOffset(0, 0, 1, 0, SHADOW_DIR);
    const b = computeDropShadowOffset(0, 0, 2, 0, SHADOW_DIR);
    expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeCloseTo(SHADOW_LENGTH_PER_METER, 9);
  });

  it('凸包は内部の点を除き反時計回りの外周を返す', () => {
    const hull = convexHull2D([...square, [5, 5], [3, 7]]);
    expect(hull).toHaveLength(4);
    expect(polygonArea(hull)).toBeCloseTo(100, 9);
  });

  it('点が 2 つ以下の凸包は、その点をそのまま返す', () => {
    expect(convexHull2D([[3, 4]])).toEqual([[3, 4]]);
    expect(
      convexHull2D([
        [5, 1],
        [2, 1],
      ]),
    ).toEqual([
      [2, 1],
      [5, 1],
    ]);
  });

  it('高い三角形だけを順に投影し、頂点ごとの地面からの高さを書き出す', () => {
    const low = [0, 1.5, 0, 1, 1.5, 0, 0, 1.5, 1];
    const high = [10, 4, 20, 13, 5, 20, 10, 6, 24];
    const heights: number[] = [];
    // 地面は 1m なので、低い三角形の高さは 0.5m、高い三角形は 3・4・5m
    const out = projectElevatedTrianglesToGround(new Float32Array([...low, ...high]), () => 1, 2, heights);
    expect(heights).toEqual([3, 4, 5]);
    expect(out).toHaveLength(9);
    const slide = SHADOW_DIR.x * SHADOW_LENGTH_PER_METER;
    for (const [k, [x, h, y]] of [
      [10, 3, 20],
      [13, 4, 20],
      [10, 5, 24],
    ].entries()) {
      expect(out[k * 3]).toBeCloseTo(x + slide * h, 5);
      expect(out[k * 3 + 1]).toBeCloseTo(1.085, 5);
      expect(out[k * 3 + 2]).toBeCloseTo(y + slide * h, 5);
    }
  });

  it('高さ 0 の影は足元と同じ、高いほど太陽と反対へ伸びる', () => {
    expect(polygonArea(computeProjectedShadowPolygon(square, 0))).toBeCloseTo(100, 9);
    const h = 20;
    const poly = computeProjectedShadowPolygon(square, h);
    const off = h * SHADOW_LENGTH_PER_METER * Math.SQRT1_2;
    // 正方形 10m を (−off, −off)（北西）へずらした凸包の面積 = 100 + 2 * 10 * off
    expect(polygonArea(poly)).toBeCloseTo(100 + 20 * off, 6);
    expect(Math.min(...poly.map(([x]) => x))).toBeCloseTo(-off, 6);
    expect(Math.min(...poly.map(([, y]) => y))).toBeCloseTo(-off, 6);
  });

  it('建物の影は当たり矩形ごとに、層の上端の最大と屋根の高さを足した高さで落とす', () => {
    const b = {
      x: 50,
      y: 50,
      w: 10,
      d: 10,
      roofHeight: 2,
      layers: [
        { role: 'ground', moduleId: 'g', zBottom: 0, height: 4, repeatY: 1, insetMeters: 0 },
        { role: 'mid', moduleId: 'm', zBottom: 4, height: 14, repeatY: 2, insetMeters: 0 },
      ],
      collisionParts: [{ x: 50, y: 50, w: 10, d: 10 }],
    } as unknown as ProceduralBuildingDescriptor;
    const casters = buildingShadowCasters(b);
    expect(casters).toHaveLength(1);
    expect(casters[0].height).toBeCloseTo(20, 9);
    expect(polygonArea(casters[0].polygon)).toBeCloseTo(100, 9);
  });

  it('角を斜めに切った 8 角形ビル（rounded_barrel）は、描画・当たり判定と同じ 8 角形で影・足元 AO を落とす', () => {
    const b = {
      footprintShape: 'rounded_barrel',
      x: 50,
      y: 50,
      w: 20,
      d: 10,
      roofHeight: 0,
      layers: [{ role: 'mid', moduleId: 'm', zBottom: 0, height: 30, repeatY: 1, insetMeters: 0 }],
      collisionParts: [{ x: 50, y: 50, w: 20, d: 10 }],
    } as unknown as ProceduralBuildingDescriptor;
    const casters = buildingShadowCasters(b);
    expect(casters).toHaveLength(1);
    expect(casters[0].height).toBeCloseTo(30, 9);
    expect(casters[0].polygon).toHaveLength(8);
    const expected = buildRoundedBarrelPolygon(50, 50, 20, 10);
    expect(polygonArea(casters[0].polygon)).toBeCloseTo(polygonArea(expected), 9);
    // 角の切り欠き分だけ矩形（200m²）より小さい
    expect(polygonArea(casters[0].polygon)).toBeLessThan(200 - 1);
  });

  it('地面から 2m 以上高い三角形（高架の床版）だけを高さに応じて地面へ投影する', () => {
    // 高さ 8m の床版 1 枚と、地上 0.25m の車道 1 枚（[x, 高さ, y] の並び）
    const verts = new Float32Array([0, 8, 0, 10, 8, 0, 0, 8, 10, 20, 0.25, 0, 30, 0.25, 0, 20, 0.25, 10]);
    const out = projectElevatedTrianglesToGround(verts, () => 0, 2);
    expect(out).toHaveLength(9);
    const off = 8 * SHADOW_LENGTH_PER_METER * Math.SQRT1_2;
    expect(out[0]).toBeCloseTo(-off, 6);
    expect(out[2]).toBeCloseTo(-off, 6);
    expect(out[1]).toBeCloseTo(0.085, 6);
  });

  it('影メッシュは共有マテリアル（ステンシルで 1 回だけ描く半透明の黒）で描く', () => {
    const mat = getWorldShadowMaterial();
    expect(mat.stencilWrite).toBe(true);
    expect(mat.stencilFunc).toBe(THREE.NotEqualStencilFunc);
    expect(mat.stencilZPass).toBe(THREE.ReplaceStencilOp);
    expect(mat.transparent).toBe(true);
    expect(mat.depthWrite).toBe(false);
    expect(mat.opacity).toBeCloseTo(0.48, 6);

    const mesh = buildShadowCastersMesh([{ polygon: square, height: 10 }], () => 1);
    expect(mesh).toBeInstanceOf(THREE.Mesh);
    expect(mesh!.material).toBe(mat);
    const pos = mesh!.geometry.getAttribute('position');
    expect(pos.getY(0)).toBeCloseTo(1.085, 6);
    expect(buildShadowCastersMesh([], () => 0)).toBeNull();
  });

  it('草パッチごとに円形の影を 1 枚ずつ、配置物はモデルの外接箱から影を落とす', () => {
    const clumps = [
      { x: 1, y: 1, z: 0, rotationRad: 0, scale: 1, scaleY: 1 },
      { x: 3, y: 2, z: 0, rotationRad: 0, scale: 1.2, scaleY: 1.5 },
    ];
    const grass = buildGrassShadowMesh(clumps, 1.4, 0.65);
    expect(grass).toBeInstanceOf(THREE.InstancedMesh);
    expect(grass!.count).toBe(2);
    expect((grass!.material as THREE.Material).stencilWrite).toBe(true);
    expect((grass!.material as THREE.Material).alphaTest).toBeGreaterThan(0);

    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5, 0.4));
    lamp.position.set(10, 2.5, 20);
    lamp.updateMatrixWorld(true);
    const caster = computeModelShadowCaster(lamp, 0);
    expect(caster.height).toBeCloseTo(5, 6);
    expect(polygonArea(caster.polygon)).toBeCloseTo(0.16, 6);
  });
});

describe('v3 シーンに建物・高架・草の影を組み込む', () => {
  const SHIBUYA_MAP_JSON = 'assets/map/v3/shibuya.json';
  it('shibuya のシーンに建物と高架の影（共有マテリアル）と草の影が入り、レンダラはステンシルを有効にする', async () => {
    const project = JSON.parse(fs.readFileSync(SHIBUYA_MAP_JSON, 'utf8')) as MapProject;
    const group = new THREE.Group();
    await populateV3SceneGroup(group, project, { includePickupMarkers: false });
    const mat = getWorldShadowMaterial();
    let shadowTris = 0;
    let grassShadows = 0;
    let elevatedShadowY = -Infinity;
    group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      if (m.material === mat) {
        shadowTris += m.geometry.getAttribute('position').count / 3;
        if (m.userData.elevatedShadow) elevatedShadowY = Math.max(elevatedShadowY, 1);
      } else if ((m as THREE.InstancedMesh).isInstancedMesh && (m.material as THREE.Material).stencilWrite) {
        grassShadows += (m as THREE.InstancedMesh).count;
      }
    });
    expect(shadowTris).toBeGreaterThan(100);
    expect(elevatedShadowY).toBe(1);
    expect(grassShadows).toBeGreaterThan(100);
    for (const f of ['src/game-app/app/GameSceneRuntime.ts', 'src/game-app/app/V3PreviewRunner.ts']) {
      expect(fs.readFileSync(f, 'utf8'), f).toMatch(/new THREE\.WebGLRenderer\(\{[^}]*stencil: true/);
    }
  }, 120000);

  it('広場 (plaza) タイル上では WalkSurfaceIndex が広場上面 (+0.12m) を返し、影とタイヤ痕が埋まらない', async () => {
    const { getProjectWalkSurface } = await import('../../../src/domain/road/walkSurface');
    const { getProjectTerrainSurface } = await import('../../../src/domain/road/roadCorridor');
    const base = JSON.parse(fs.readFileSync(SHIBUYA_MAP_JSON, 'utf8')) as MapProject;
    const plazaProj: MapProject = {
      ...base,
      nodes: [],
      edges: [],
      tileRoles: { '25,23': 'plaza', '26,23': 'park' },
    };
    const surf = getProjectTerrainSurface(plazaProj);
    const walk = getProjectWalkSurface(plazaProj);
    const plazaZ = walk.heightAt(255, 235);
    const parkZ = walk.heightAt(265, 235);
    expect(plazaZ).not.toBeNull();
    expect(plazaZ!).toBeCloseTo(surf.meshHeightAt(255, 235) + 0.12, 3);
    expect(parkZ).not.toBeNull();
    expect(parkZ!).toBeCloseTo(surf.meshHeightAt(265, 235) + 0.12, 3);
  });

  it('tileRoles 未指定で自動配置された公園タイル上でも WalkSurfaceIndex と WorldState が +0.12m を返す', async () => {
    const { getProjectWalkSurface } = await import('../../../src/domain/road/walkSurface');
    const { getProjectTerrainSurface } = await import('../../../src/domain/road/roadCorridor');
    const { WorldState } = await import('../../../src/game-app/game/WorldState');
    const base = JSON.parse(fs.readFileSync(SHIBUYA_MAP_JSON, 'utf8')) as MapProject;
    const parkProj: MapProject = {
      ...base,
      nodes: [],
      edges: [],
      // tileRoles を空にし、既定の公園 ('park') として自動生成される状況を作る
      tileRoles: {},
    };
    const surf = getProjectTerrainSurface(parkProj);
    const walk = getProjectWalkSurface(parkProj);
    const z = walk.heightAt(255, 235);
    expect(z).not.toBeNull();
    expect(z ?? 0).toBeCloseTo(surf.meshHeightAt(255, 235) + 0.12, 3);

    const world = new WorldState(testMatchConfig({ targetValue: 0, timeLimitSec: 0 }), { project: parkProj });
    expect(world.getGroundElevationAt(255, 235)).toBeCloseTo(surf.meshHeightAt(255, 235) + 0.12, 3);
  });
});
