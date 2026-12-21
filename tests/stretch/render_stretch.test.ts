import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildProceduralEnvironment } from '../../src/domain/placement/proceduralStructures';
import type { MapProject } from '../../src/domain/schema/mapSchema';
import { CombatVfxPool } from '../../src/game-app/engine/vfx/CombatVfxPool';
import { SpriteStackRenderer } from '../../src/game-app/engine/sprite/SpriteStackRenderer';
import { WorldState } from '../../src/game-app/game/WorldState';
import { buildGrassClumpGroup } from '../../src/map/ProceduralMeshBuilder';
import { populateV3SceneGroup, updateV3SceneCulling, type V3ChunkRenderEntry } from '../../src/map/V3SceneBuilder';
import { PERF_TEST_MAP } from '../helpers/testMaps';

/**
 * テスト用の複数チャンクプロジェクトを生成する
 * @param chunksX 横チャンク数
 * @param chunksY 縦チャンク数
 * @returns マッププロジェクト
 */
function makeMultiChunkProject(chunksX: number, chunksY: number): MapProject {
  return {
    version: '3.0.0',
    spec: {
      name: 'Perf Test',
      description: 'perf',
      chunksX,
      chunksY,
      seed: 123,
      hasCircularTrain: false,
      biomes: [{ id: 'suburb', name: 'Suburb' }],
    },
    chunkBiomes: {},
    tileRoles: {},
    nodes: [],
    edges: [],
    zoningAreas: [
      {
        id: 'z_park',
        priority: 1,
        biome: 'suburb',
        archetype: 'park',
        heightMultiplier: 1.0,
        density: 1.0,
        seed: 42,
        polygon: [
          [0, 0],
          [chunksX * 200, 0],
          [chunksX * 200, chunksY * 200],
          [0, chunksY * 200],
        ],
      },
    ],
    terrainCells: [],
    objects: [],
  };
}

describe('Render / GPU・カリング・描画最適化負荷テスト (tests/stretch)', () => {
  it('チャンク分割・視界カリングにより範囲外チャンクと草パッチを確実に非表示化できる', async () => {
    const project = makeMultiChunkProject(3, 3);
    const t0 = performance.now();
    const env = buildProceduralEnvironment(project);
    const envMs = performance.now() - t0;

    const t1 = performance.now();
    const grassGroup = buildGrassClumpGroup(env.grassClumps.slice(0, 4000), null, {
      sliceCount: 16,
      widthMeters: 1.4,
      heightMeters: 0.65,
    });
    const grassBuildMs = performance.now() - t1;
    console.log(
      `[RENDER_STRETCH] 3x3 env=${envMs.toFixed(1)}ms | clumps=${env.grassClumps.length} | grassBuild(4k)=${grassBuildMs.toFixed(1)}ms`,
    );

    expect(grassGroup).not.toBeNull();
    const firstChild = grassGroup?.children[0] as THREE.InstancedMesh | undefined;
    const mat = firstChild?.material as THREE.Material | undefined;
    expect(mat?.userData?.gpuWindUniform).toBeDefined();

    const worldGroup = new THREE.Group();
    await populateV3SceneGroup(worldGroup, project, { includePickupMarkers: false });
    updateV3SceneCulling(worldGroup, 100, 100, 1.5);
    const entries = worldGroup.userData.v3ChunkEntries as V3ChunkRenderEntry[];
    expect(entries).toHaveLength(9);
    const visibleChunks = entries.filter((e) => e.group.visible).length;
    // カリング済みチャンクは子（草）の visible を更新せずスキップする（a6216b2 の最適化）ため、
    // 草の実効可視性は親チャンクと草グループの両方が visible のときだけ数える
    const visibleGrass = entries.filter((e) => e.group.visible && e.grassGroup?.visible).length;
    console.log(`[RENDER_STRETCH] visibleChunks=${visibleChunks}/9 | visibleGrass=${visibleGrass}/9`);
    expect(visibleChunks).toBeLessThan(9);
    expect(visibleGrass).toBeLessThan(visibleChunks);
    expect((worldGroup.userData.gpuWindUniform as { value: number }).value).toBeCloseTo(1.5, 5);
  });

  it('SpriteStackRenderer.sync は描画範囲外 (160m超) の車両・歩行者をカリングして更新負荷を抑える', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: PERF_TEST_MAP,
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 300;
    p1.y = 300;

    world.vehicles.clear();
    for (let i = 0; i < 60; i++) {
      world.spawnVehicle('sedan', 20 + (i % 10) * 8, 20 + Math.floor(i / 10) * 8, 0);
    }
    for (let i = 0; i < 80; i++) {
      world.npcManager.spawnPedestrian('civilian', 20 + (i % 10) * 5, 20 + Math.floor(i / 10) * 5);
    }

    const renderer = new SpriteStackRenderer('noon', 200);
    // ウォームアップ（初回メッシュ生成）
    renderer.sync(world, 1 / 60, 'p1');

    const t0 = performance.now();
    for (let f = 0; f < 60; f++) {
      renderer.sync(world, 1 / 60, 'p1');
    }
    const syncMs = performance.now() - t0;
    console.log(
      `[RENDER_STRETCH] SpriteStackRenderer 60 frames (far entities) = ${syncMs.toFixed(2)}ms (${(syncMs / 60).toFixed(3)}ms/frame)`,
    );

    // 範囲外 (x=20..92 vs p1.x=200 -> 距離 > 160m の車両・歩行者) が非表示カリングされていること
    let visibleCount = 0;
    for (const child of renderer.group.children) {
      if (child.visible && child.position.x >= 10 && child.position.x <= 100) visibleCount++;
    }
    expect(visibleCount).toBe(0);
    expect(syncMs / 60).toBeLessThan(10);
  });

  it('CombatVfxPool は GPU シェーダ駆動により update() 毎の CPU バッファ転送を抑える', () => {
    const vfx = new CombatVfxPool(1024);
    for (let i = 0; i < 400; i++) {
      vfx.spawnSpark(i * 0.1, 1, 0, 0);
    }

    // ウォームアップ 1 フレーム
    vfx.update(1 / 60);

    const t0 = performance.now();
    let totalUploads = 0;
    const addMesh = vfx.additiveMesh;
    const origVersion = addMesh.instanceMatrix.version;
    for (let f = 0; f < 60; f++) {
      const before = addMesh.instanceMatrix.version;
      vfx.update(1 / 60);
      if (addMesh.instanceMatrix.version !== before) totalUploads++;
    }
    const vfxMs = performance.now() - t0;
    console.log(
      `[RENDER_STRETCH] CombatVfxPool 60 frames (400 sparks) = ${vfxMs.toFixed(2)}ms | matrixUploads=${totalUploads} | ver=${origVersion}`,
    );

    // GPU アニメーション化後は毎フレームの instanceMatrix 再アップロードが発生しないこと
    expect(totalUploads).toBe(0);
  });
});
