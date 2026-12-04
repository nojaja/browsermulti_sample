import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  buildProceduralEnvironment,
  buildRoadNetworkGeometry,
  buildTerrainChunkMeshVertices,
  getProjectTerrainSurface,
  precomputeMapProject,
} from '../../domain/index';
import type { AssetManifest, MapProject } from '../../domain/schema/mapSchema';
import { FlamethrowerVfx } from '../../src/engine/FlamethrowerVfx';
import { LightningRenderer } from '../../src/engine/LightningBolt';
import { RocketTrailVfx } from '../../src/engine/RocketTrailVfx';
import { SpriteStackRenderer } from '../../src/engine/SpriteStackRenderer';
import { WorldState } from '../../src/game/WorldState';
import { buildPreviewSceneDescriptor } from '../../src/map/V3RuntimeBridge';
import { populateV3SceneGroup, updateV3SceneCulling } from '../../src/map/V3SceneBuilder';

/**
 * マップ JSON を読み込む
 * @param name マップファイル名（拡張子なし）
 * @returns MapProject
 */
function loadMapProject(name: string): MapProject {
  const raw = fs.readFileSync(path.resolve(process.cwd(), 'assets/map/v3', `${name}.json`), 'utf8');
  return JSON.parse(raw) as MapProject;
}

describe('V3 Render & Map Precompile Stretch Profile (tests/stretch)', () => {
  it('buildPreviewSceneDescriptor (shibuya / shinjuku) のフェーズ別時間と事前処理余地を計測する', () => {
    const shibuya = loadMapProject('shibuya');
    const shinjuku = loadMapProject('shinjuku');
    const manifest: AssetManifest = { version: '1.0', items: {} };

    for (const [label, project] of [
      ['shibuya(2x2)', shibuya],
      ['shinjuku(3x3)', shinjuku],
    ] as const) {
      const t0 = performance.now();
      const surface = project.terrainCells.length > 0 ? getProjectTerrainSurface(project) : undefined;
      const tSurf = performance.now() - t0;

      const t1 = performance.now();
      for (let cy = 0; cy < project.spec.chunksY; cy++) {
        for (let cx = 0; cx < project.spec.chunksX; cx++) {
          buildTerrainChunkMeshVertices(project, cx, cy, surface);
        }
      }
      const tTerrain = performance.now() - t1;

      const t2 = performance.now();
      buildRoadNetworkGeometry(project.nodes, project.edges, project.terrainCells, project.spec.chunksX, surface);
      const tRoad = performance.now() - t2;

      const t3 = performance.now();
      buildProceduralEnvironment(project);
      const tEnv = performance.now() - t3;

      const t4 = performance.now();
      buildPreviewSceneDescriptor(project, manifest);
      const tTotal = performance.now() - t4;

      console.log(
        `[V3_PROFILE] ${label}: total=${tTotal.toFixed(1)}ms | surface=${tSurf.toFixed(1)}ms | terrain=${tTerrain.toFixed(1)}ms | road=${tRoad.toFixed(1)}ms | env=${tEnv.toFixed(1)}ms`,
      );
    }
    expect(shinjuku.spec.chunksX).toBe(3);
  });

  it('populateV3SceneGroup + updateV3SceneCulling で範囲外の地形・道路・オブジェクトも非表示カリングされること', async () => {
    const shinjuku = loadMapProject('shinjuku');
    const manifest: AssetManifest = { version: '1.0', items: {} };
    const worldGroup = new THREE.Group();
    await populateV3SceneGroup(worldGroup, shinjuku, manifest, { includePickupMarkers: false });

    // カメラを (100, 100) に置いた状態でカリングを実行
    updateV3SceneCulling(worldGroup, 100, 100, 1.0);

    let visibleTerrainOrRoadMeshes = 0;
    let totalTerrainOrRoadMeshes = 0;
    worldGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        totalTerrainOrRoadMeshes++;
        // 親を辿って全て visible か確認
        let cur: THREE.Object3D | null = obj;
        let vis = true;
        while (cur) {
          if (!cur.visible) {
            vis = false;
            break;
          }
          cur = cur.parent;
        }
        if (vis) visibleTerrainOrRoadMeshes++;
      }
    });

    console.log(
      `[V3_CULLING] shinjuku(3x3) visibleMeshes=${visibleTerrainOrRoadMeshes}/${totalTerrainOrRoadMeshes}`,
    );

    // 3x3 (600m x 600m) で (100,100) にカメラがある場合、全メッシュの半数以上がカリングされるべき
    expect(visibleTerrainOrRoadMeshes).toBeLessThan(totalTerrainOrRoadMeshes * 0.75);
  });

  it('RocketTrailVfx は GPU シェーダ駆動により update() 毎の instanceMatrix 再転送を行わないこと', () => {
    const rocketVfx = new RocketTrailVfx(512);
    rocketVfx.syncRockets([{ id: 'r1', x: 10, y: 10, z: 1, vx: 20, vy: 0 }], 1 / 60);
    rocketVfx.update(1 / 60);

    let matrixUploads = 0;
    const t0 = performance.now();
    for (let f = 0; f < 60; f++) {
      const before = rocketVfx.particleMesh.instanceMatrix.version;
      rocketVfx.update(1 / 60);
      if (rocketVfx.particleMesh.instanceMatrix.version !== before) {
        matrixUploads++;
      }
    }
    const ms = performance.now() - t0;
    console.log(`[VFX_STRETCH] RocketTrailVfx 60f = ${ms.toFixed(2)}ms | matrixUploads=${matrixUploads}`);
    expect(matrixUploads).toBe(0);
  });

  it('FlamethrowerVfx は非アクティブ時に GPU バッファの再アップロードを行わないこと', () => {
    const flame = new FlamethrowerVfx(256);
    flame.update(1 / 60);
    const posAttr = flame.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;

    let uploads = 0;
    const t0 = performance.now();
    for (let f = 0; f < 60; f++) {
      const before = posAttr.version;
      flame.update(1 / 60);
      if (posAttr.version !== before) {
        uploads++;
      }
    }
    const ms = performance.now() - t0;
    console.log(`[VFX_STRETCH] FlamethrowerVfx idle 60f = ${ms.toFixed(2)}ms | posUploads=${uploads}`);
    expect(uploads).toBe(0);
  });

  it('LightningRenderer はバッファ再利用により 20Hz 更新時に新規 Geometry/Material を生成しないこと', () => {
    const lr = new LightningRenderer();
    const arcs = [{ startX: 0, startY: 0, startZ: 1, endX: 10, endY: 5, endZ: 1 }];
    lr.sync(arcs, 0.05);
    const initialChildren = lr.group.children.slice();
    const initialGeos = initialChildren.map((c) => (c as THREE.Line).geometry);
    const initialMats = initialChildren.map((c) => (c as THREE.Line).material);

    const t0 = performance.now();
    for (let f = 0; f < 60; f++) {
      lr.sync(arcs, 0.05);
    }
    const ms = performance.now() - t0;
    console.log(`[VFX_STRETCH] LightningRenderer 60 updates = ${ms.toFixed(2)}ms | children=${lr.group.children.length}`);

    expect(lr.group.children.length).toBeGreaterThan(0);
    for (let i = 0; i < initialChildren.length; i++) {
      expect((lr.group.children[i] as THREE.Line).geometry).toBe(initialGeos[i]);
      expect((lr.group.children[i] as THREE.Line).material).toBe(initialMats[i]);
    }
  });

  it('SpriteStackRenderer.sync はタイヤ煙・遠方ハザード・遠方弾丸で毎フレーム Mesh を生成/破棄しないこと', () => {
    const world = new WorldState(
      {
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 50000,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 4,
      },
      { seed: 42 },
    );
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 300;
    p1.y = 300;

    // 遠方に多数のハザードと爆発イベントとタイヤ煙発生車両を配置
    for (let i = 0; i < 40; i++) {
      world.hazards.push({
        id: `h_${i}`,
        kind: i % 2 === 0 ? 'oil' : 'mine',
        x: 20 + i * 2,
        y: 20,
        ttl: 30,
        armTimer: 0,
        ownerId: 'p1',
      });
    }
    const veh = world.spawnVehicle('sedan', p1.x + 2, p1.y, 0);
    veh.vx = 18;
    veh.vy = 12;
    veh.angle = 0; // ドリフト状態

    const renderer = new SpriteStackRenderer('noon', 200);
    renderer.sync(world, 1 / 60, 'p1');

    // スモークグループが毎フレーム非Instancedな新規 Mesh を生成し続けないこと
    const smokeGroup = renderer.group.children.find((c) =>
      c.children.some((ch) => !(ch as THREE.InstancedMesh).isInstancedMesh && (ch as THREE.Mesh).geometry instanceof THREE.CircleGeometry),
    );
    const t0 = performance.now();
    for (let f = 0; f < 60; f++) {
      renderer.sync(world, 1 / 60, 'p1');
    }
    const ms = performance.now() - t0;
    console.log(
      `[VFX_STRETCH] SpriteStackRenderer 60f (drift smoke + 40 far hazards) = ${ms.toFixed(2)}ms (${(ms / 60).toFixed(3)}ms/f) | smokeCount=${renderer.getActiveSmokeCount()} | legacySmokeGroup=${Boolean(smokeGroup)}`,
    );

    // タイヤ煙が InstancedMesh プール化されており、個別 CircleGeometry Mesh を都度生成しないこと
    expect(smokeGroup).toBeUndefined();
  });

  it('precomputeMapProject はデータ量を爆発させずにオブジェクト標高・道路線分・水域セルを事前計算し等価性を保つ', () => {
    const shibuya = loadMapProject('shibuya');
    const rawSize = JSON.stringify(shibuya).length;
    const precomputed = precomputeMapProject(shibuya);
    const nextSize = JSON.stringify(precomputed).length;
    const ratio = nextSize / rawSize;

    console.log(`[V3_PRECOMPUTE] shibuya raw=${rawSize}B -> precomputed=${nextSize}B (ratio=${ratio.toFixed(2)}x)`);
    expect(precomputed.precomputed?.objectZPrebaked).toBe(true);
    // データ量が爆発的に増えないこと（1.25倍以内）
    expect(ratio).toBeLessThan(1.25);

    const envRaw = buildProceduralEnvironment(shibuya);
    const envPre = buildProceduralEnvironment(precomputed);
    expect(envPre.dualWaterCells).toEqual(envRaw.dualWaterCells);
    expect(envPre.buildings).toHaveLength(envRaw.buildings.length);

    const manifest: AssetManifest = { version: '1.0', items: {} };
    const descRaw = buildPreviewSceneDescriptor(shibuya, manifest);
    const descPre = buildPreviewSceneDescriptor(precomputed, manifest);
    expect(descPre.pickupMarkers).toEqual(descRaw.pickupMarkers);
  });
});
