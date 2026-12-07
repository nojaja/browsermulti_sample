import { PERF_TEST_MAP } from '../helpers/testMaps';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildProceduralEnvironment } from '../../domain/placement/proceduralStructures';
import type { AssetManifest, MapProject } from '../../domain/schema/mapSchema';
import { SpriteStackRenderer } from '../../src/engine/SpriteStackRenderer';
import { WorldState } from '../../src/game/WorldState';
import { buildProceduralBuildingsMesh, buildProceduralRoofsMesh } from '../../src/map/ProceduralMeshBuilder';
import { populateV3SceneGroup } from '../../src/map/V3SceneBuilder';

/**
 * 複数チャンクの V3 マッププロジェクトを生成する（プロシージャル環境＋多数モデル配置）
 * @param chunksX 横チャンク数
 * @param chunksY 縦チャンク数
 * @param modelCount 配置するモデルインスタンス数
 * @returns MapProject
 */
function makeModelHeavyProject(chunksX: number, chunksY: number, modelCount: number): MapProject {
  const objects: MapProject['objects'] = [];
  for (let i = 0; i < modelCount; i++) {
    const cx = i % chunksX;
    const cy = Math.floor(i / chunksX) % chunksY;
    objects.push({
      id: `lamp_${i}`,
      kind: 'other_asset',
      assetId: 'street_lamp',
      x: cx * 200 + 20 + (i % 10) * 15,
      y: cy * 200 + 20 + (Math.floor(i / 10) % 10) * 15,
      z: 0,
      rotationRad: ((i * 45) % 360) * (Math.PI / 180),
    });
  }
  return {
    version: '3.0.0',
    spec: {
      name: 'Three Runtime Bench',
      description: 'bench',
      chunksX,
      chunksY,
      seed: 101,
      hasCircularTrain: false,
      biomes: [{ id: 'suburb', name: 'Suburb' }],
    },
    chunkBiomes: {},
    tileRoles: {},
    nodes: [],
    edges: [],
    zoningAreas: [
      {
        id: 'z_sub',
        priority: 1,
        biome: 'suburb',
        archetype: 'suburb',
        heightMultiplier: 1.0,
        density: 0.8,
        seed: 77,
        polygon: [
          [0, 0],
          [chunksX * 200, 0],
          [chunksX * 200, chunksY * 200],
          [0, chunksY * 200],
        ],
      },
    ],
    terrainCells: [],
    objects,
  };
}

/**
 * テスト用の複数サブメッシュを持つダミーモデルプロトタイプを生成する
 * @returns THREE.Group
 */
function createDummyLampPrototype(): THREE.Group {
  const group = new THREE.Group();
  const poleGeo = new THREE.CylinderGeometry(0.1, 0.12, 4.5, 6);
  const poleMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const pole = new THREE.Mesh(poleGeo, poleMat);
  pole.position.y = 2.25;
  const bulbGeo = new THREE.BoxGeometry(0.4, 0.2, 0.4);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const bulb = new THREE.Mesh(bulbGeo, bulbMat);
  bulb.position.y = 4.6;
  group.add(pole, bulb);
  return group;
}

/**
 * マテリアルまたはマテリアル配列を Set へ追加する
 * @param mats 出力先 Set
 * @param mat 対象マテリアル
 */
function addMaterialToSet(mats: Set<THREE.Material>, mat: THREE.Material | THREE.Material[] | undefined): void {
  if (!mat) return;
  if (Array.isArray(mat)) {
    for (const item of mat) mats.add(item);
    return;
  }
  mats.add(mat);
}

/**
 * グループ内の描画対象メッシュ数・InstancedMesh数・ユニークマテリアル数を集計する
 * @param root ルートオブジェクト
 * @returns 集計結果
 */
function countDrawCalls(root: THREE.Object3D): {
  totalDrawables: number;
  instancedMeshes: number;
  regularMeshes: number;
  uniqueMaterials: number;
} {
  let instancedMeshes = 0;
  let regularMeshes = 0;
  const mats = new Set<THREE.Material>();
  root.traverse((obj) => {
    if ((obj as THREE.InstancedMesh).isInstancedMesh) {
      instancedMeshes++;
      addMaterialToSet(mats, (obj as THREE.InstancedMesh).material);
      return;
    }
    if ((obj as THREE.Mesh).isMesh) {
      regularMeshes++;
      addMaterialToSet(mats, (obj as THREE.Mesh).material);
    }
  });
  return {
    totalDrawables: instancedMeshes + regularMeshes,
    instancedMeshes,
    regularMeshes,
    uniqueMaterials: mats.size,
  };
}

/**
 * テスト用のハザードと弾丸をワールドへ配置する
 * @param world 対象ワールド
 * @param centerX 配置中心 X
 * @param centerY 配置中心 Y
 */
function populateHazardsAndProjectiles(world: WorldState, centerX: number, centerY: number): void {
  for (let i = 0; i < 60; i++) {
    world.hazards.push({
      id: `hz_${i}`,
      kind: i % 2 === 0 ? 'oil' : 'mine',
      x: centerX + (i % 10) * 2 - 10,
      y: centerY + Math.floor(i / 10) * 2 - 6,
      ttl: 30,
      armTimer: 0,
      ownerId: 'p1',
    });
  }
  for (let i = 0; i < 40; i++) {
    world.projectiles.push({
      id: `prj_${i}`,
      ownerId: 'p1',
      weaponId: i % 2 === 0 ? 'grenade' : 'electro_gun',
      x: centerX + (i % 8) * 2 - 8,
      y: centerY + Math.floor(i / 8) * 2 - 5,
      z: 1,
      vx: 10,
      vy: 0,
      vz: 0,
      damage: 20,
      explosionRadius: i % 2 === 0 ? 4 : 0,
      ttl: 3,
    });
  }
}

describe('Three.js ランタイムパフォーマンス負荷テスト (tests/stretch)', () => {
  it('V3モデル配置 (120インスタンス) が InstancedMesh によりチャンク単位へバッチングされドローコールが削減されること', async () => {
    const project = makeModelHeavyProject(2, 2, 120);
    const manifest: AssetManifest = {
      version: '1.0',
      items: {
        street_lamp: {
          assetId: 'street_lamp',
          renderMode: 'mesh_3d',
          modelPath: 'props/street_lamp.glb',
          boundsMeters: [1, 4.5, 1],
          spanBlocks: [1, 1],
          previewColor: '#fef08a',
          sourceHash: 'dummy',
        },
      },
    };
    const proto = createDummyLampPrototype();
    const worldGroup = new THREE.Group();
    const t0 = performance.now();
    await populateV3SceneGroup(worldGroup, project, manifest, {
      includePickupMarkers: false,
      /**
       * ダミーモデルプロトタイプを返すテスト用ローダー
       * @returns ダミーモデルグループ
       */
      loadModelPrototype: async () => proto,
    });
    const buildMs = performance.now() - t0;
    const stats = countDrawCalls(worldGroup);
    console.log(
      `[THREE_RT_V3] 120 models (2x2 chunks): build=${buildMs.toFixed(1)}ms | drawables=${stats.totalDrawables} (instanced=${stats.instancedMeshes}, regular=${stats.regularMeshes}) | uniqueMats=${stats.uniqueMaterials}`,
    );

    // 120個 × 2サブメッシュ = 240 ドローコールではなく、チャンク単位バッチングで大幅に削減されること (< 80)
    expect(stats.totalDrawables).toBeLessThan(80);
    expect(stats.instancedMeshes).toBeGreaterThanOrEqual(8);
  });

  it('ProceduralMeshBuilder が同一テクスチャの建物・屋根マテリアルをチャンク間で共有すること', () => {
    const dummyTex = new THREE.Texture();
    const project = makeModelHeavyProject(1, 1, 0);
    const buildingDesc = buildProceduralEnvironment(project).buildings.slice(0, 2);
    const m1 = buildProceduralBuildingsMesh(buildingDesc, null, dummyTex);
    const m2 = buildProceduralBuildingsMesh(buildingDesc, null, dummyTex);
    const r1 = buildProceduralRoofsMesh(buildingDesc, null, dummyTex);
    const r2 = buildProceduralRoofsMesh(buildingDesc, null, dummyTex);

    expect(m1?.material).toBe(m2?.material);
    expect(r1?.material).toBe(r2?.material);
  });

  it('SpriteStackRenderer が多数のハザード(60個)・弾丸(40発)を InstancedMesh により最小ドローコールで描画すること', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: PERF_TEST_MAP,
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const p1 = world.addPlayer('p1', 'Alice', false);
    populateHazardsAndProjectiles(world, p1.x, p1.y);

    const renderer = new SpriteStackRenderer('noon', 200);
    renderer.sync(world, 1 / 60, 'p1');

    const t0 = performance.now();
    for (let f = 0; f < 60; f++) {
      renderer.sync(world, 1 / 60, 'p1');
    }
    const syncMs = performance.now() - t0;

    // ハザード＋弾丸の可視メッシュ数を計測
    const rAny = renderer as unknown as {
      hazardGroup: THREE.Group;
      projectileGroup: THREE.Group;
    };
    let visibleHazardDrawables = 0;
    for (const c of rAny.hazardGroup.children) {
      if (c.visible) visibleHazardDrawables++;
    }
    let visibleProjSphereDrawables = 0;
    for (const c of rAny.projectileGroup.children) {
      if (c.visible && (c as THREE.Mesh).isMesh) visibleProjSphereDrawables++;
    }

    console.log(
      `[THREE_RT_SPRITE] 60f (60 hazards + 40 projectiles) = ${syncMs.toFixed(2)}ms | hazardDrawables=${visibleHazardDrawables} | projSphereDrawables=${visibleProjSphereDrawables}`,
    );

    // オイル1 + 地雷1 = 最大2ドローコール、弾丸球は InstancedMesh 1ドローコール（＋トレーサー等）
    expect(visibleHazardDrawables).toBeLessThanOrEqual(2);
    expect(visibleProjSphereDrawables).toBeLessThanOrEqual(2);
    expect(syncMs / 60).toBeLessThan(5);
  });

  it('SpriteStackRenderer.dispose() がエラーなく内部リソースを解放できること', () => {
    const renderer = new SpriteStackRenderer('noon', 100);
    const disposeFn = (renderer as unknown as { dispose?: () => void }).dispose;
    expect(typeof disposeFn).toBe('function');
    expect(() => disposeFn?.call(renderer)).not.toThrow();
  });
});
