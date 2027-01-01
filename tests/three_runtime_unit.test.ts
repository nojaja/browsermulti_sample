import fs from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { buildProceduralEnvironment } from '../src/domain/placement/proceduralStructures';
import type { MapProject } from '../src/domain/schema/mapSchema';
import { SpriteStackRenderer } from '../src/game-app/engine/sprite/SpriteStackRenderer';
import { WorldState } from '../src/game-app/game/WorldState';
import {
  buildGrassClumpGroup,
  buildProceduralBuildingsMesh,
  buildRetainingWallsMesh,
} from '../src/map/ProceduralMeshBuilder';
import { getWorldShadowMaterial } from '../src/map/WorldShadowBuilder';
import { RENDER_LAYERS } from '../src/shared/LightingShadowSystem';
import { testMapPath } from './helpers/testMaps';

/**
 * テスト用の V3 マッププロジェクト (shibuya) を読み込む
 * @returns MapProject
 */
function loadShibuyaProject(): MapProject {
  const raw = fs.readFileSync(testMapPath('shibuya'), 'utf8');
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

    // コンストラクタ直後の初期状態検証
    expect(renderer.combatVfxSync.oilHazardInstanced.frustumCulled).toBe(false);
    expect(renderer.combatVfxSync.oilHazardInstanced.visible).toBe(false);
    expect(renderer.combatVfxSync.oilHazardInstanced.count).toBe(0);
    expect(renderer.combatVfxSync.oilHazardInstanced.renderOrder).toBe(RENDER_LAYERS.DECAL.renderOrder);
    expect((renderer.combatVfxSync.oilHazardInstanced.material as THREE.MeshBasicMaterial).color.getHex()).toBe(0x09090b);

    expect(renderer.combatVfxSync.mineHazardInstanced.frustumCulled).toBe(false);
    expect(renderer.combatVfxSync.mineHazardInstanced.visible).toBe(false);
    expect((renderer.combatVfxSync.mineHazardInstanced.material as THREE.MeshBasicMaterial).color.getHex()).toBe(0xef4444);

    expect(renderer.combatVfxSync.projectileSphereInstanced.frustumCulled).toBe(false);
    expect(renderer.combatVfxSync.projectileSphereInstanced.visible).toBe(false);
    expect((renderer.combatVfxSync.projectileSphereInstanced.material as THREE.MeshBasicMaterial).color.getHex()).toBe(0xffffff);
    expect(renderer.combatVfxSync.projectileSphereInstanced.parent).toBeNull();

    // オイル1・地雷1・弾丸2発 (grenade + electro_gun) を同期
    const prevOilVer = renderer.combatVfxSync.oilHazardInstanced.instanceMatrix.version;
    const prevProjMatVer = renderer.combatVfxSync.projectileSphereInstanced.instanceMatrix.version;
    addHazards(world, p1.x, p1.y, 1, 1);
    addSphereProjectiles(world, p1.x, p1.y, 2);
    renderer.sync(world, 1 / 60, 'p1');

    expect(renderer.combatVfxSync.oilHazardInstanced.visible).toBe(true);
    expect(renderer.combatVfxSync.oilHazardInstanced.count).toBe(1);
    expect(renderer.combatVfxSync.oilHazardInstanced.instanceMatrix.version).toBeGreaterThan(prevOilVer);
    expect(renderer.combatVfxSync.mineHazardInstanced.visible).toBe(true);
    expect(renderer.combatVfxSync.mineHazardInstanced.count).toBe(1);

    const mat = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();
    renderer.combatVfxSync.oilHazardInstanced.getMatrixAt(0, mat);
    pos.setFromMatrixPosition(mat);
    expect(pos.x).toBeCloseTo(p1.x, 3);
    expect(pos.y).toBeCloseTo(world.getGroundElevationAt(p1.x, p1.y) + RENDER_LAYERS.DECAL.yOffset + 0.02, 3);
    expect(pos.z).toBeCloseTo(p1.y, 3);

    renderer.combatVfxSync.mineHazardInstanced.getMatrixAt(0, mat);
    pos.setFromMatrixPosition(mat);
    expect(pos.x).toBeCloseTo(p1.x - 1, 3);

    expect(renderer.combatVfxSync.projectileSphereInstanced.parent).toBe(renderer.combatVfxSync.projectileGroup);
    expect(renderer.combatVfxSync.projectileSphereInstanced.visible).toBe(true);
    expect(renderer.combatVfxSync.projectileSphereInstanced.count).toBe(2);
    expect(renderer.combatVfxSync.projectileSphereInstanced.instanceMatrix.version).toBeGreaterThan(prevProjMatVer);

    renderer.combatVfxSync.projectileSphereInstanced.getMatrixAt(0, mat);
    scl.setFromMatrixScale(mat);
    expect(scl.x).toBeCloseTo(0.35, 3);
    renderer.combatVfxSync.projectileSphereInstanced.getMatrixAt(1, mat);
    scl.setFromMatrixScale(mat);
    expect(scl.x).toBeCloseTo(0.16, 3);

    const c0 = new THREE.Color();
    const c1 = new THREE.Color();
    renderer.combatVfxSync.projectileSphereInstanced.getColorAt(0, c0);
    renderer.combatVfxSync.projectileSphereInstanced.getColorAt(1, c1);
    expect(c0.getHex()).toBe(0xf97316);
    expect(c1.getHex()).toBe(0x38bdf8);

    // 上限 256 件を超える 260 件投入で安全にクランプされること
    world.hazards.length = 0;
    world.projectiles.length = 0;
    addHazards(world, p1.x, p1.y, 260, 260);
    addSphereProjectiles(world, p1.x, p1.y, 260);
    renderer.sync(world, 1 / 60, 'p1');
    expect(renderer.combatVfxSync.oilHazardInstanced.count).toBe(256);
    expect(renderer.combatVfxSync.mineHazardInstanced.count).toBe(256);
    expect(renderer.combatVfxSync.projectileSphereInstanced.count).toBe(256);

    // 0 件に戻すと非表示になること
    world.hazards.length = 0;
    world.projectiles.length = 0;
    renderer.sync(world, 1 / 60, 'p1');
    expect(renderer.combatVfxSync.oilHazardInstanced.visible).toBe(false);
    expect(renderer.combatVfxSync.mineHazardInstanced.visible).toBe(false);
    expect(renderer.combatVfxSync.projectileSphereInstanced.visible).toBe(false);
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
    world.spawnVehicle('taxi', p1.x + 4, p1.y, 0);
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
      pickupMeshes: Map<string, THREE.Object3D>;
    };

    const pMesh = renderer.characterVisuals.playerMeshes.get('p1')!;
    let pChildMesh: THREE.Mesh | undefined;
    pMesh.traverse((c) => {
      if (!pChildMesh && c instanceof THREE.Mesh) pChildMesh = c;
    });
    expect(pChildMesh).toBeDefined();
    const pShadow = renderer.characterVisuals.playerShadows.get('p1')!;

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
      vi.spyOn(renderer.combatVfxSync.oilHazardGeo, 'dispose'),
      vi.spyOn(renderer.combatVfxSync.mineHazardGeo, 'dispose'),
      vi.spyOn(renderer.combatVfxSync.oilHazardMat, 'dispose'),
      vi.spyOn(renderer.combatVfxSync.mineHazardMat, 'dispose'),
      vi.spyOn(renderer.combatVfxSync.projectileSphereGeo, 'dispose'),
      vi.spyOn(renderer.combatVfxSync.projectileSphereSharedMat, 'dispose'),
      vi.spyOn(renderer.vehicleVisuals.smokeMesh.geometry, 'dispose'),
      vi.spyOn(renderer.vehicleVisuals.smokeMat, 'dispose'),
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
    expect(renderer.vehicleVisuals.vehicleMeshes.size).toBe(0);
    expect(renderer.characterVisuals.playerMeshes.size).toBe(0);
    expect(renderer.characterVisuals.pedestrianMeshes.size).toBe(0);
    expect(rAny.pickupMeshes.size).toBe(0);
    expect(renderer.vehicleVisuals.vehicleShadows.size).toBe(0);
    expect(renderer.characterVisuals.playerShadows.size).toBe(0);
    expect(renderer.characterVisuals.pedestrianShadows.size).toBe(0);
    sharedShadowSpy.mockRestore();
  });
});
