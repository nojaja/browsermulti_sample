import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildProceduralEnvironment } from '../../../src/domain/index';
import type { MapProject } from '../../../src/domain/schema/mapSchema';
import { buildTerrainSurface } from '../../../src/domain/terrain/terrainSurface';
import {
  type BuildingAtlasMeta,
  buildGrassClumpGroup,
  buildParkPadsMesh,
  buildPlazaPadsMesh,
  buildProceduralBuildingsMesh,
  buildProceduralRoofsMesh,
  buildRetainingWallsMesh,
  buildWaterPadsMesh,
  buildWaterShoreCurvesMesh,
} from '../../../src/map/geometry/ProceduralMeshBuilder';

/**
 * テスト用のダミー建物アトラスメタデータを生成する
 * @returns ダミーメタデータ
 */
function makeDummyMeta(): BuildingAtlasMeta {
  const face = { u0: 0, v0: 0, u1: 0.25, v1: 1 };
  const mod = {
    front: face,
    right: { u0: 0.25, v0: 0, u1: 0.5, v1: 1 },
    back: { u0: 0.5, v0: 0, u1: 0.75, v1: 1 },
    left: { u0: 0.75, v0: 0, u1: 1, v1: 1 },
  };
  return {
    atlasWidth: 128,
    atlasHeight: 32,
    modules: {
      base_concrete: mod,
      base_stone: mod,
      ground_shop: mod,
      ground_lobby: mod,
      ground_house: mod,
      lower_sign: mod,
      mid_office: mod,
      mid_apartment: mod,
      mid_house: mod,
      mid_warehouse: mod,
      crown_parapet: mod,
      roof_tiles: mod,
      retaining_wall: mod,
    },
  };
}

/**
 * テスト用のマッププロジェクトを生成する
 * @returns テストプロジェクト
 */
function makeSampleProject(): MapProject {
  const cells = Array.from({ length: 64 }, (_, idx) => ({
    z: idx % 8 >= 4 ? 5 : 0,
    slopeEast: false,
    slopeSouth: false,
  }));
  return {
    version: '3.0.0',
    spec: {
      name: 'mesh-test',
      description: 'test',
      chunksX: 1,
      chunksY: 1,
      seed: 42,
      hasCircularTrain: false,
      biomes: [{ id: 'downtown', name: 'Downtown' }],
    },
    nodes: [],
    edges: [],
    zoningAreas: [
      {
        id: 'z1',
        priority: 1,
        biome: 'downtown',
        archetype: 'residential',
        heightMultiplier: 1.0,
        density: 1.0,
        seed: 1,
        polygon: [
          [0, 0],
          [200, 0],
          [200, 200],
          [0, 200],
        ],
      },
    ],
    terrainCells: cells,
    objects: [],
  };
}

describe('ProceduralMeshBuilder (建物・屋根・公園・草スタック・擁壁メッシュ生成)', () => {
  it('建物・屋根・公園・擁壁の結合 BufferGeometry メッシュを生成できる', () => {
    const env = buildProceduralEnvironment(makeSampleProject());
    const meta = makeDummyMeta();

    const bldgMesh = buildProceduralBuildingsMesh(env.buildings, meta, null);
    expect(bldgMesh).toBeInstanceOf(THREE.Mesh);
    expect(bldgMesh!.geometry.getAttribute('position').count).toBeGreaterThan(0);
    expect(bldgMesh!.geometry.getAttribute('uv').count).toBeGreaterThan(0);
    expect(bldgMesh!.geometry.getAttribute('color').count).toBeGreaterThan(0);

    const roofMesh = buildProceduralRoofsMesh(env.buildings, meta, null);
    expect(roofMesh).toBeInstanceOf(THREE.Mesh);
    expect(roofMesh!.geometry.getAttribute('position').count).toBeGreaterThan(0);

    const parkMesh = buildParkPadsMesh(env.parkPads);
    if (env.parkPads.length > 0) {
      expect(parkMesh).toBeInstanceOf(THREE.Mesh);
      expect(parkMesh!.geometry.getAttribute('position').count).toBeGreaterThan(0);
    }

    const wallMesh = buildRetainingWallsMesh(env.retainingWalls, meta, null);
    expect(wallMesh).toBeInstanceOf(THREE.Mesh);
    expect(wallMesh!.geometry.getAttribute('position').count).toBeGreaterThan(0);
  });

  it('草パッチを 2D スプライトスタッキング InstancedMesh グループとして生成できる', () => {
    const clumps = [
      { x: 10, y: 10, z: 0, rotationRad: 0.5, scale: 1.0, scaleY: 1.8 },
      { x: 12, y: 11, z: 0, rotationRad: 1.2, scale: 0.9, scaleY: 0.5 },
    ];
    const group = buildGrassClumpGroup(clumps, null, { sliceCount: 10, widthMeters: 1.2, heightMeters: 0.7 });
    expect(group).toBeInstanceOf(THREE.Group);
    // 全層を 1 ジオメトリへ結合した InstancedMesh 1 個 (env_water_grass_and_emergency_vfx_spec §1)
    expect(group!.children).toHaveLength(1);
    const merged = group!.children[0] as THREE.InstancedMesh;
    expect(merged.isInstancedMesh).toBe(true);
    expect(merged.count).toBe(2);
    expect(merged.geometry.getAttribute('position').count).toBe(10 * 4);
  });

  it('90度回転した非正方形ビルでも頂点が実フットプリント (w × d) からはみ出さない', () => {
    const meta = makeDummyMeta();
    const mesh = buildProceduralBuildingsMesh(
      [
        {
          kind: 'office_building',
          footprintShape: 'box',
          cx: 0,
          cy: 0,
          bx: 0,
          by: 0,
          x: 50,
          y: 50,
          w: 18.4,
          d: 9.2,
          baseZ: 0,
          facingRad: Math.PI / 2,
          colorHex: 0xffffff,
          roofShape: 'flat_parapet',
          roofHeight: 0.4,
          roofColorHex: 0x64748b,
          layers: [{ role: 'ground', moduleId: 'ground_lobby', zBottom: 0, height: 4, repeatY: 1, insetMeters: 0 }],
          collisionParts: [{ x: 50, y: 50, w: 18.4, d: 9.2 }],
        },
      ],
      meta,
      null,
    );
    expect(mesh).not.toBeNull();
    const pos = mesh!.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const pz = pos.getZ(i);
      expect(px).toBeGreaterThanOrEqual(50 - 9.21);
      expect(px).toBeLessThanOrEqual(50 + 9.21);
      expect(pz).toBeGreaterThanOrEqual(50 - 4.61);
      expect(pz).toBeLessThanOrEqual(50 + 4.61);
    }

    const waterMesh = buildWaterPadsMesh([{ x: 10, y: 10, z: 0, w: 10, d: 10, colorHex: 0x0284c7 }]);
    expect(waterMesh).toBeInstanceOf(THREE.Mesh);

    const shoreMesh = buildWaterShoreCurvesMesh([
      { x0: 0, y0: 0, x1: 0, y1: 10, dirX: 1, dirY: 0, zLand: 0.03, zWater: -0.45, widthMeters: 2.5 },
    ]);
    expect(shoreMesh).toBeInstanceOf(THREE.Mesh);
    expect(shoreMesh!.geometry.getAttribute('position').count).toBeGreaterThan(0);

    // 広場タイルメッシュ & Dual-Grid 水域境界メッシュ & 異形ビルメッシュ
    const plazaMesh = buildPlazaPadsMesh([{ x: 5, y: 5, z: 0.02, w: 10, d: 10, colorHex: 0xcbd5e1 }], null);
    expect(plazaMesh).toBeInstanceOf(THREE.Mesh);

    // Dual-Grid 水域の岸・水面・擁壁メッシュは tests/domain/placement/dual_grid_water.test.ts で検証する（WaterSurfaceBuilder へ移設）

    const specialBuildings = buildProceduralBuildingsMesh(
      [
        {
          kind: 'office_building',
          footprintShape: 'rounded_barrel',
          cx: 0,
          cy: 0,
          bx: 0,
          by: 0,
          x: 15,
          y: 15,
          w: 9.2,
          d: 9.2,
          baseZ: 0,
          facingRad: 0,
          colorHex: 0xffffff,
          roofShape: 'flat_parapet',
          roofHeight: 0.4,
          roofColorHex: 0x64748b,
          layers: [{ role: 'mid', moduleId: 'mid_office', zBottom: 0, height: 6, repeatY: 2, insetMeters: 0 }],
          collisionParts: [{ x: 15, y: 15, w: 9.2, d: 9.2 }],
        },
        {
          kind: 'office_building',
          footprintShape: 'box',
          cx: 0,
          cy: 0,
          bx: 1,
          by: 0,
          x: 25,
          y: 15,
          w: 9.2,
          d: 9.2,
          baseZ: 0,
          facingRad: 0,
          colorHex: 0xffffff,
          roofShape: 'flat_parapet',
          roofHeight: 0.4,
          roofColorHex: 0x64748b,
          layers: [{ role: 'mid', moduleId: 'mid_office', zBottom: 0, height: 6, repeatY: 2, insetMeters: 0 }],
          collisionParts: [{ x: 25, y: 15, w: 9.2, d: 9.2 }],
          footprintPolygon: [
            [20.4, 19.6],
            [29.6, 19.6],
            [29.6, 12.2],
            [26.0, 10.4],
            [20.4, 10.4],
          ],
        },
      ],
      meta,
      null,
    );
    expect(specialBuildings).toBeInstanceOf(THREE.Mesh);

    const trapezoidOnly = buildProceduralBuildingsMesh(
      [
        {
          kind: 'office_building',
          footprintShape: 'box',
          cx: 0,
          cy: 0,
          bx: 1,
          by: 0,
          x: 25,
          y: 15,
          w: 9.2,
          d: 9.2,
          baseZ: 0,
          facingRad: 0,
          colorHex: 0xffffff,
          roofShape: 'flat_parapet',
          roofHeight: 0.4,
          roofColorHex: 0x64748b,
          layers: [{ role: 'mid', moduleId: 'mid_office', zBottom: 0, height: 6, repeatY: 2, insetMeters: 0 }],
          collisionParts: [{ x: 25, y: 15, w: 9.2, d: 9.2 }],
          footprintPolygon: [
            [20.4, 19.6],
            [29.6, 19.6],
            [29.6, 13.0],
            [20.4, 10.4],
          ],
        },
      ],
      meta,
      null,
    );
    expect(trapezoidOnly).toBeInstanceOf(THREE.Mesh);
    // 台形 4 角形（repeatY=2 の側壁 4*6*2=48 + キャップ 4*3=12 = 60 頂点）
    expect(trapezoidOnly!.geometry.getAttribute('position').count).toBe(60);
  });

  it('スロープの折れ目上でも buildPlazaPadsMesh / buildParkPadsMesh が地形メッシュ +0.12m に厳密密着する', () => {
    // 25m セルにねじれ・折れ目がある地形（平坦でないため 6.25m サブ区画で切り分けが必要）
    const cells = Array.from({ length: 64 }, (_, idx) => {
      const gx = idx % 8;
      const gy = Math.floor(idx / 8);
      return { z: gx >= 1 && gy >= 1 ? (gx - 1) * 2 + (gy - 1) * 1.5 : 0, slopeEast: true, slopeSouth: true };
    });
    const surface = buildTerrainSurface({ cells, chunksX: 1 });
    // セル境界 x=25, y=25 をまたぐ 10m パッド
    const pad = { x: 25, y: 25, z: 0.12, w: 10, d: 10, colorHex: 0xcbd5e1 };
    const plaza = buildPlazaPadsMesh([pad], null, surface);
    expect(plaza).toBeInstanceOf(THREE.Mesh);
    const pos = plaza!.geometry.getAttribute('position');
    expect(pos.count).toBeGreaterThan(6);
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i);
      const wy = pos.getY(i);
      const wz = pos.getZ(i);
      expect(wy).toBeCloseTo(surface.meshHeightAt(wx, wz) + 0.12, 3);
    }
  });

  it('道路ギャップ用の傾斜擁壁（zBottom1/zTop1/noRail）は安全柵なし・6頂点の1枚の四角形として生成される', () => {
    const meta = makeDummyMeta();
    const wallMesh = buildRetainingWallsMesh(
      [
        {
          x0: 10,
          y0: 20,
          x1: 16,
          y1: 20,
          zBottom: 0,
          zTop: 1.5,
          zBottom1: 0.5,
          zTop1: 2.5,
          batterX: 0,
          batterY: 0,
          noRail: true,
        },
      ],
      meta,
      null,
    );
    expect(wallMesh).toBeInstanceOf(THREE.Mesh);
    const pos = wallMesh!.geometry.getAttribute('position');
    expect(pos.count).toBe(6);
    const ys = Array.from({ length: pos.count }, (_, idx) => pos.getY(idx));
    expect(Math.max(...ys)).toBeCloseTo(2.5, 4);
    expect(Math.min(...ys)).toBeCloseTo(0, 4);
  });
});
