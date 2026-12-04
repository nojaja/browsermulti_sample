import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { buildProceduralEnvironment } from '../domain/placement/proceduralStructures';
import type { AssetManifest, MapProject } from '../domain/schema/mapSchema';
import { disposeThreeResources, type ThreeResourceHolder } from '../src/app/GameApp';
import { RENDER_LAYERS } from '../src/engine/LightingShadowSystem';
import { SpriteStackRenderer } from '../src/engine/SpriteStackRenderer';
import { WorldState } from '../src/game/WorldState';
import {
  buildGrassClumpGroup,
  buildProceduralBuildingsMesh,
  buildRetainingWallsMesh,
} from '../src/map/ProceduralMeshBuilder';
import { populateV3SceneGroup } from '../src/map/V3SceneBuilder';
import { getWorldShadowMaterial } from '../src/map/WorldShadowBuilder';

/**
 * テスト用の V3 マッププロジェクト (shibuya) を読み込む
 * @returns MapProject
 */
function loadShibuyaProject(): MapProject {
  const raw = fs.readFileSync(path.resolve(process.cwd(), 'assets/map/v3/shibuya.json'), 'utf8');
  return JSON.parse(raw) as MapProject;
}

/**
 * ワールドへテスト用のハザードを大量投入する
 * @param world 対象ワールド
 * @param centerX 中心 X
 * @param centerY 中心 Y
 * @param oilCount オイル数
 * @param mineCount 地雷数
 */
function addHazards(world: WorldState, centerX: number, centerY: number, oilCount: number, mineCount: number): void {
  for (let i = 0; i < oilCount; i++) {
    world.hazards.push({
      id: `oil_${i}`,
      kind: 'oil',
      x: centerX + (i % 10),
      y: centerY + Math.floor(i / 10),
      ttl: 30,
      armTimer: 0,
      ownerId: 'p1',
    });
  }
  for (let i = 0; i < mineCount; i++) {
    world.hazards.push({
      id: `mine_${i}`,
      kind: 'mine',
      x: centerX - 1 - (i % 10),
      y: centerY + Math.floor(i / 10),
      ttl: 30,
      armTimer: 0,
      ownerId: 'p1',
    });
  }
}

/**
 * ワールドへテスト用の球体弾丸を大量投入する
 * @param world 対象ワールド
 * @param centerX 中心 X
 * @param centerY 中心 Y
 * @param count 弾丸数
 */
function addSphereProjectiles(world: WorldState, centerX: number, centerY: number, count: number): void {
  for (let i = 0; i < count; i++) {
    world.projectiles.push({
      id: `prj_${i}`,
      ownerId: 'p1',
      weaponId: i % 2 === 0 ? 'grenade' : 'electro_gun',
      x: centerX + (i % 8),
      y: centerY + Math.floor(i / 8),
      z: 1.0,
      vx: 5,
      vy: 0,
      vz: 0,
      damage: 10,
      explosionRadius: i % 2 === 0 ? 3 : 0,
      ttl: 2,
    });
  }
}

describe('Three.js ランタイム最適化ユニットテスト', () => {
  it('ProceduralMeshBuilder はテクスチャ有無およびオプション違いに応じてマテリアルを正しくキャッシュ共有・分離する', () => {
    const env = buildProceduralEnvironment(loadShibuyaProject());
    const buildings = env.buildings.slice(0, 2);
    expect(buildings.length).toBeGreaterThan(0);
    const tex = new THREE.Texture();

    // tex !== null のキャッシュ共有
    const b1 = buildProceduralBuildingsMesh(buildings, null, tex);
    const b2 = buildProceduralBuildingsMesh(buildings, null, tex);
    expect(b1).not.toBeNull();
    expect(b1?.material).toBe(b2?.material);

    // tex === null のキャッシュ共有
    const n1 = buildProceduralBuildingsMesh(buildings, null, null);
    const n2 = buildProceduralBuildingsMesh(buildings, null, null);
    expect(n1?.material).toBe(n2?.material);
    expect(n1?.material).not.toBe(b1?.material);

    // polygonOffset あり (擁壁) は別マテリアル
    const walls = [{ x0: 0, y0: 0, x1: 10, y1: 0, zBottom: 0, zTop: 2, batterX: 0, batterY: 1 }];
    const w1 = buildRetainingWallsMesh(walls, null, tex);
    const w2 = buildRetainingWallsMesh(walls, null, tex);
    expect(w1?.material).toBe(w2?.material);
    expect(w1?.material).not.toBe(b1?.material);
    const wMat = w1?.material as THREE.MeshLambertMaterial;
    expect(wMat.polygonOffset).toBe(true);
    expect(wMat.polygonOffsetFactor).toBe(-1);
    expect(wMat.polygonOffsetUnits).toBe(-1);

    // 草シェルのマテリアル設定 (vertexColors, alphaTest, transparent) 検証
    const grass = buildGrassClumpGroup(
      [{ x: 10, y: 10, z: 0, rotationRad: 0, scale: 1, scaleY: 1 }],
      null,
      { sliceCount: 4, widthMeters: 1.0, heightMeters: 0.5 },
      { value: 0 },
    );
    const grassMesh = grass?.children[0] as THREE.InstancedMesh;
    const gMat = grassMesh.material as THREE.MeshLambertMaterial;
    expect(gMat.vertexColors).toBe(true);
    expect(gMat.alphaTest).toBeCloseTo(0.35, 3);
    expect(gMat.transparent).toBe(false);
  });

  it('V3SceneBuilder の addModelInstances が位置・回転・スケール・ローカル変換・影キャスター・空プロトタイプを正しく処理すること', async () => {
    const project: MapProject = {
      version: '3.0.0',
      spec: {
        name: 'Model Unit',
        description: 'unit',
        chunksX: 2,
        chunksY: 1,
        seed: 5,
        hasCircularTrain: false,
        biomes: [{ id: 'suburb', name: 'Suburb' }],
      },
      chunkBiomes: {},
      tileRoles: {},
      nodes: [],
      edges: [],
      zoningAreas: [],
      terrainCells: [],
      objects: [
        { id: 'm1', kind: 'other_asset', assetId: 'lamp', x: 20, y: 30, z: 2, rotationRad: Math.PI / 2 },
        { id: 'm2', kind: 'other_asset', assetId: 'lamp', x: 40, y: 50, z: 2, rotationRad: 0 },
        { id: 'm3', kind: 'other_asset', assetId: 'lamp', x: 230, y: 40, z: 0, rotationRad: 0 },
        { id: 'm_empty', kind: 'other_asset', assetId: 'empty_prop', x: 15, y: 15, z: 0, rotationRad: 0 },
      ],
    };
    const manifest: AssetManifest = {
      version: '1.0',
      items: {
        lamp: {
          assetId: 'lamp',
          renderMode: 'mesh_3d',
          modelPath: 'props/lamp.glb',
          boundsMeters: [1, 4, 1],
          spanBlocks: [1, 1],
          previewColor: '#fff',
          sourceHash: 'h1',
        },
        empty_prop: {
          assetId: 'empty_prop',
          renderMode: 'mesh_3d',
          modelPath: 'props/empty.glb',
          boundsMeters: [1, 1, 1],
          spanBlocks: [1, 1],
          previewColor: '#fff',
          sourceHash: 'h2',
        },
      },
    };
    const proto = new THREE.Group();
    const childMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 4, 1), new THREE.MeshBasicMaterial());
    childMesh.position.set(0, 2, 0);
    childMesh.castShadow = true;
    const nonMesh = new THREE.Object3D();
    proto.add(childMesh, nonMesh);
    const emptyProto = new THREE.Group();

    const worldGroup = new THREE.Group();
    await populateV3SceneGroup(worldGroup, project, manifest, {
      includePickupMarkers: false,
      /**
       * テスト用プロトタイプを返す
       * @param modelPath モデルパス
       * @returns プロトタイプ Group
       */
      loadModelPrototype: async (modelPath) => (modelPath.includes('empty') ? emptyProto : proto),
    });

    const instanced: THREE.InstancedMesh[] = [];
    const regular: THREE.Mesh[] = [];
    worldGroup.traverse((o) => {
      if ((o as THREE.InstancedMesh).isInstancedMesh && (o as THREE.InstancedMesh).geometry === childMesh.geometry) {
        instanced.push(o as THREE.InstancedMesh);
      } else if ((o as THREE.Mesh).isMesh && !(o as THREE.InstancedMesh).isInstancedMesh) {
        regular.push(o as THREE.Mesh);
      }
    });

    // チャンク0 (2個) と チャンク1 (1個) の 2 個の InstancedMesh のみ（empty はスキップ）
    expect(instanced).toHaveLength(2);
    const counts = instanced.map((m) => m.count).sort((a, b) => a - b);
    expect(counts).toEqual([1, 2]);
    const chunk0Inst = instanced.find((m) => m.count === 2)!;
    expect(chunk0Inst.castShadow).toBe(true);
    expect(chunk0Inst.boundingSphere).not.toBeNull();

    const mat = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    chunk0Inst.getMatrixAt(0, mat);
    pos.setFromMatrixPosition(mat);
    expect(pos.x).toBeCloseTo(20, 3);
    expect(pos.y).toBeCloseTo(4, 3); // inst.z(2) + childMesh.y(2)
    expect(pos.z).toBeCloseTo(30, 3);

    // 投影シャドウメッシュが構築されていること
    expect(regular.length).toBeGreaterThanOrEqual(2);
  });

  it('SpriteStackRenderer のハザード・弾丸 InstancedMesh が初期値・座標・色・256上限クランプ・非表示遷移を正しく行う', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const p1 = world.addPlayer('p1', 'Alice', false);
    const renderer = new SpriteStackRenderer('noon', 64);

    const rAny = renderer as unknown as {
      oilHazardInstanced: THREE.InstancedMesh;
      mineHazardInstanced: THREE.InstancedMesh;
      projectileSphereInstanced: THREE.InstancedMesh;
      projectileGroup: THREE.Group;
    };

    // コンストラクタ直後の初期状態検証
    expect(rAny.oilHazardInstanced.frustumCulled).toBe(false);
    expect(rAny.oilHazardInstanced.visible).toBe(false);
    expect(rAny.oilHazardInstanced.count).toBe(0);
    expect(rAny.oilHazardInstanced.renderOrder).toBe(RENDER_LAYERS.DECAL.renderOrder);
    expect((rAny.oilHazardInstanced.material as THREE.MeshBasicMaterial).color.getHex()).toBe(0x09090b);

    expect(rAny.mineHazardInstanced.frustumCulled).toBe(false);
    expect(rAny.mineHazardInstanced.visible).toBe(false);
    expect((rAny.mineHazardInstanced.material as THREE.MeshBasicMaterial).color.getHex()).toBe(0xef4444);

    expect(rAny.projectileSphereInstanced.frustumCulled).toBe(false);
    expect(rAny.projectileSphereInstanced.visible).toBe(false);
    expect((rAny.projectileSphereInstanced.material as THREE.MeshBasicMaterial).color.getHex()).toBe(0xffffff);
    expect(rAny.projectileSphereInstanced.parent).toBeNull();

    // オイル1・地雷1・弾丸2発 (grenade + electro_gun) を同期
    const prevOilVer = rAny.oilHazardInstanced.instanceMatrix.version;
    const prevProjMatVer = rAny.projectileSphereInstanced.instanceMatrix.version;
    addHazards(world, p1.x, p1.y, 1, 1);
    addSphereProjectiles(world, p1.x, p1.y, 2);
    renderer.sync(world, 1 / 60, 'p1');

    expect(rAny.oilHazardInstanced.visible).toBe(true);
    expect(rAny.oilHazardInstanced.count).toBe(1);
    expect(rAny.oilHazardInstanced.instanceMatrix.version).toBeGreaterThan(prevOilVer);
    expect(rAny.mineHazardInstanced.visible).toBe(true);
    expect(rAny.mineHazardInstanced.count).toBe(1);

    const mat = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();
    rAny.oilHazardInstanced.getMatrixAt(0, mat);
    pos.setFromMatrixPosition(mat);
    expect(pos.x).toBeCloseTo(p1.x, 3);
    expect(pos.y).toBeCloseTo(world.getGroundElevationAt(p1.x, p1.y) + RENDER_LAYERS.DECAL.yOffset + 0.02, 3);
    expect(pos.z).toBeCloseTo(p1.y, 3);

    rAny.mineHazardInstanced.getMatrixAt(0, mat);
    pos.setFromMatrixPosition(mat);
    expect(pos.x).toBeCloseTo(p1.x - 1, 3);

    expect(rAny.projectileSphereInstanced.parent).toBe(rAny.projectileGroup);
    expect(rAny.projectileSphereInstanced.visible).toBe(true);
    expect(rAny.projectileSphereInstanced.count).toBe(2);
    expect(rAny.projectileSphereInstanced.instanceMatrix.version).toBeGreaterThan(prevProjMatVer);

    rAny.projectileSphereInstanced.getMatrixAt(0, mat);
    scl.setFromMatrixScale(mat);
    expect(scl.x).toBeCloseTo(0.35, 3);
    rAny.projectileSphereInstanced.getMatrixAt(1, mat);
    scl.setFromMatrixScale(mat);
    expect(scl.x).toBeCloseTo(0.16, 3);

    const c0 = new THREE.Color();
    const c1 = new THREE.Color();
    rAny.projectileSphereInstanced.getColorAt(0, c0);
    rAny.projectileSphereInstanced.getColorAt(1, c1);
    expect(c0.getHex()).toBe(0xf97316);
    expect(c1.getHex()).toBe(0x38bdf8);

    // 上限 256 件を超える 260 件投入で安全にクランプされること
    world.hazards.length = 0;
    world.projectiles.length = 0;
    addHazards(world, p1.x, p1.y, 260, 260);
    addSphereProjectiles(world, p1.x, p1.y, 260);
    renderer.sync(world, 1 / 60, 'p1');
    expect(rAny.oilHazardInstanced.count).toBe(256);
    expect(rAny.mineHazardInstanced.count).toBe(256);
    expect(rAny.projectileSphereInstanced.count).toBe(256);

    // 0 件に戻すと非表示になること
    world.hazards.length = 0;
    world.projectiles.length = 0;
    renderer.sync(world, 1 / 60, 'p1');
    expect(rAny.oilHazardInstanced.visible).toBe(false);
    expect(rAny.mineHazardInstanced.visible).toBe(false);
    expect(rAny.projectileSphereInstanced.visible).toBe(false);
    renderer.dispose();
  });

  it('SpriteStackRenderer.dispose() が全サブシステム・エンティティ・プールを解放し共有影マテリアルを保護すること', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const p1 = world.addPlayer('p1', 'Alice', false);
    world.spawnVehicle('sedan', p1.x + 4, p1.y, 0);
    world.npcManager.spawnPedestrian('civilian', p1.x - 3, p1.y);
    world.pickups.push({
      id: 'pk_1',
      kind: 'health',
      x: p1.x,
      y: p1.y + 3,
      respawnTimer: 0,
    });

    const renderer = new SpriteStackRenderer('noon', 64);
    renderer.sync(world, 1 / 60, 'p1');

    const rAny = renderer as unknown as {
      oilHazardGeo: THREE.BufferGeometry;
      mineHazardGeo: THREE.BufferGeometry;
      oilHazardMat: THREE.Material;
      mineHazardMat: THREE.Material;
      projectileSphereGeo: THREE.BufferGeometry;
      projectileSphereSharedMat: THREE.Material;
      smokeMesh: THREE.InstancedMesh;
      smokeMat: THREE.Material;
      xrayMesh: THREE.Mesh;
      vehicleMeshes: Map<string, THREE.Group>;
      playerMeshes: Map<string, THREE.Group>;
      pedestrianMeshes: Map<string, THREE.Group>;
      pickupMeshes: Map<string, THREE.Object3D>;
      vehicleShadows: Map<string, THREE.Mesh>;
      playerShadows: Map<string, THREE.Mesh>;
      pedestrianShadows: Map<string, THREE.Mesh>;
    };

    const pMesh = rAny.playerMeshes.get('p1')!;
    let pChildMesh: THREE.Mesh | undefined;
    pMesh.traverse((c) => {
      if (!pChildMesh && c instanceof THREE.Mesh) pChildMesh = c;
    });
    expect(pChildMesh).toBeDefined();
    const pShadow = rAny.playerShadows.get('p1')!;

    const spies = [
      vi.spyOn(renderer.explosionVfx, 'dispose'),
      vi.spyOn(renderer.muzzleVfx, 'dispose'),
      vi.spyOn(renderer.rocketTrailVfx, 'dispose'),
      vi.spyOn(renderer.molotovVfx, 'dispose'),
      vi.spyOn(renderer.flamethrowerVfx, 'dispose'),
      vi.spyOn(renderer.lightningRenderer, 'dispose'),
      vi.spyOn(renderer.vfxPool.additiveMesh.geometry, 'dispose'),
      vi.spyOn(renderer.vfxPool.additiveMesh.material as THREE.Material, 'dispose'),
      vi.spyOn(renderer.vfxPool.alphaMesh.geometry, 'dispose'),
      vi.spyOn(renderer.vfxPool.alphaMesh.material as THREE.Material, 'dispose'),
      vi.spyOn(renderer.decals.mesh.geometry, 'dispose'),
      vi.spyOn(renderer.decals.mesh.material as THREE.Material, 'dispose'),
      vi.spyOn(renderer.skidMarks.mesh.geometry, 'dispose'),
      vi.spyOn(renderer.skidMarks.mesh.material as THREE.Material, 'dispose'),
      vi.spyOn(rAny.oilHazardGeo, 'dispose'),
      vi.spyOn(rAny.mineHazardGeo, 'dispose'),
      vi.spyOn(rAny.oilHazardMat, 'dispose'),
      vi.spyOn(rAny.mineHazardMat, 'dispose'),
      vi.spyOn(rAny.projectileSphereGeo, 'dispose'),
      vi.spyOn(rAny.projectileSphereSharedMat, 'dispose'),
      vi.spyOn(rAny.smokeMesh.geometry, 'dispose'),
      vi.spyOn(rAny.smokeMat, 'dispose'),
      vi.spyOn(rAny.xrayMesh.geometry, 'dispose'),
      vi.spyOn(rAny.xrayMesh.material as THREE.Material, 'dispose'),
      vi.spyOn(pChildMesh!.geometry, 'dispose'),
      vi.spyOn(pChildMesh!.material as THREE.Material, 'dispose'),
      vi.spyOn(pShadow.geometry, 'dispose'),
    ];
    const sharedShadowSpy = vi.spyOn(getWorldShadowMaterial(), 'dispose');

    renderer.dispose();

    for (const s of spies) {
      expect(s).toHaveBeenCalledTimes(1);
    }
    expect(sharedShadowSpy).not.toHaveBeenCalled();
    expect(rAny.vehicleMeshes.size).toBe(0);
    expect(rAny.playerMeshes.size).toBe(0);
    expect(rAny.pedestrianMeshes.size).toBe(0);
    expect(rAny.pickupMeshes.size).toBe(0);
    expect(rAny.vehicleShadows.size).toBe(0);
    expect(rAny.playerShadows.size).toBe(0);
    expect(rAny.pedestrianShadows.size).toBe(0);
    sharedShadowSpy.mockRestore();
  });

  it('disposeThreeResources が spriteRenderer と renderer を解放して参照を null にクリアすること', () => {
    const spriteDispose = vi.fn();
    const rendererDispose = vi.fn();
    const holder: ThreeResourceHolder = {
      spriteRenderer: { dispose: spriteDispose },
      renderer: { dispose: rendererDispose },
      scene: new THREE.Scene(),
      v3WorldGroup: new THREE.Group(),
      chunkRenderer: null,
    };
    disposeThreeResources(holder);
    expect(spriteDispose).toHaveBeenCalledTimes(1);
    expect(rendererDispose).toHaveBeenCalledTimes(1);
    expect(holder.spriteRenderer).toBeNull();
    expect(holder.renderer).toBeNull();
    expect(holder.scene).toBeNull();
    expect(holder.v3WorldGroup).toBeNull();

    // 既に null の状態で再度呼んでもエラーにならないこと
    expect(() => disposeThreeResources(holder)).not.toThrow();
  });
});
