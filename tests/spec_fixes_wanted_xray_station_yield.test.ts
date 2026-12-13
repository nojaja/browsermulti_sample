import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildProceduralEnvironment } from '../src/domain/index';
import type { MapProject } from '../src/domain/schema/mapSchema';
import { MapCollisionQuery } from '../src/game-app/game/systems/MapCollisionQuery';
import { WorldState } from '../src/game-app/game/WorldState';
import { InputAction } from '../src/game-app/input/InputManager';
import { TileType } from '../src/map/MapData';
import * as ProceduralMeshBuilder from '../src/map/ProceduralMeshBuilder';
import { compileV3ProjectToCityMap } from '../src/map/V3RuntimeBridge';
import { findOpenFlatArea } from './helpers/openArea';

/**
 * テスト用の Shibuya WorldState を生成する
 * @param copsEnabled 警察有効フラグ
 * @returns WorldState インスタンス
 */
function makeWorld(copsEnabled = true) {
  return new WorldState({
    mode: 'points',
    mapId: 'shibuya',
    targetValue: 50000,
    timeLimitSec: 300,
    copsEnabled,
    maxWantedLevel: 6,
  });
}

describe('手配度 Lv.0 で警察車両への攻撃による即時 Lv.1 到達', () => {
  it('手配度 Lv.0 のプレイヤーが警察車両に銃撃を命中させると即時に手配度 Lv.1 になる', () => {
    const world = makeWorld(true);
    const spot = findOpenFlatArea(world, {
      halfWidthTiles: 3,
      halfHeightTiles: 2,
      allowedTiles: [TileType.ROAD, TileType.SIDEWALK, TileType.PARK],
    })!;
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = spot.x - 4;
    p1.y = spot.y;
    p1.angle = 0;
    p1.wantedLevel = 0;
    p1.crimeScore = 0;
    p1.weapons = [{ id: 'pistol', ammo: 50 }];
    p1.activeWeaponIndex = 0;

    // 対照1: 一般車に1発当てただけでは Lv.1 にならない
    const civCar = world.spawnVehicle('sedan', spot.x + 2, spot.y, 0);
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    for (let i = 0; i < 6; i++) world.step(1 / 60);
    expect(civCar.hp).toBeLessThan(civCar.maxHp);
    expect(p1.wantedLevel).toBe(0);

    // 対照2: 警察が乗っていない（無人）パトカーに1発当てただけでは Lv.1 にならない
    world.vehicles.delete(civCar.id);
    const emptyCopCar = world.spawnVehicle('police', spot.x + 2, spot.y, 0);
    emptyCopCar.isNpc = false;
    emptyCopCar.isPoliceNpc = false;
    emptyCopCar.driverId = null;
    p1.fireCooldown = 0;
    world.applyInput('p1', { seq: 2, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    for (let i = 0; i < 6; i++) world.step(1 / 60);
    expect(emptyCopCar.hp).toBeLessThan(emptyCopCar.maxHp);
    expect(p1.wantedLevel).toBe(0);

    // 警察が乗っている警察車両に銃撃を命中させると即時に Lv.1 になる
    world.vehicles.delete(emptyCopCar.id);
    const copCar = world.spawnVehicle('police', spot.x + 2, spot.y, 0);
    copCar.isNpc = true;
    copCar.isPoliceNpc = true;
    copCar.driverId = `npc_${copCar.id}`;
    p1.fireCooldown = 0;
    world.applyInput('p1', { seq: 3, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    for (let i = 0; i < 6; i++) world.step(1 / 60);
    expect(copCar.hp).toBeLessThan(copCar.maxHp);
    expect(p1.wantedLevel).toBeGreaterThanOrEqual(1);
  });

  it('手配度 Lv.0 のプレイヤーが爆発で警察が乗っている警察車両にダメージを与えると即時に手配度 Lv.1 になる', () => {
    const world = makeWorld(true);
    const spot = findOpenFlatArea(world, {
      halfWidthTiles: 3,
      halfHeightTiles: 2,
      allowedTiles: [TileType.ROAD, TileType.SIDEWALK, TileType.PARK],
    })!;
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = spot.x - 10;
    p1.y = spot.y;
    p1.wantedLevel = 0;
    p1.crimeScore = 0;

    const swatCar = world.spawnVehicle('swat', spot.x, spot.y, 0);
    swatCar.isNpc = true;
    swatCar.isPoliceNpc = true;
    swatCar.driverId = `npc_${swatCar.id}`;

    // ロケット弾で警察車両の近くに爆発を起こす（爆破しない程度に離れた位置へ着弾）
    p1.weapons = [{ id: 'rocket', ammo: 10 }];
    p1.activeWeaponIndex = 0;
    p1.angle = 0;
    p1.fireCooldown = 0;
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    for (let i = 0; i < 30; i++) world.step(1 / 60);
    expect(swatCar.hp).toBeLessThan(swatCar.maxHp);
    expect(p1.wantedLevel).toBeGreaterThanOrEqual(1);
  });
});

describe('ビル X-Ray 透過時のプレイヤー高さ断面キャップ', () => {
  it('柱式橋脚と同様の noSeeThrough 断面キャップがプレイヤー高さ付近に生成される', () => {
    const builderFn = (ProceduralMeshBuilder as Record<string, unknown>).buildProceduralBuildingsXrayCapsMesh as
      | ((buildings: ReturnType<typeof buildProceduralEnvironment>['buildings']) => THREE.Mesh | null)
      | undefined;
    expect(typeof builderFn).toBe('function');

    const tileRoles: Record<string, string> = { '2,2': 'office' };
    const project: MapProject = {
      version: '3.0.0',
      spec: {
        name: 'xray-cap',
        description: 'test',
        chunksX: 1,
        chunksY: 1,
        seed: 7,
        hasCircularTrain: false,
        biomes: [{ id: 'downtown', name: 'Downtown' }],
      },
      nodes: [],
      edges: [],
      zoningAreas: [],
      terrainCells: Array.from({ length: 64 }, () => ({ z: 0, slopeEast: false, slopeSouth: false })),
      objects: [],
      tileRoles,
    };
    const env = buildProceduralEnvironment(project);
    expect(env.buildings.length).toBeGreaterThan(0);

    const capMesh = builderFn!(env.buildings);
    expect(capMesh).toBeInstanceOf(THREE.Mesh);
    expect(capMesh!.userData.noSeeThrough).toBe(true);
    const pos = capMesh!.geometry.getAttribute('position');
    expect(pos.count).toBeGreaterThanOrEqual(6);
    // Three.js の Y 軸がワールド高さ (baseZ + 1.85m)
    const capY = pos.getY(0);
    expect(capY).toBeCloseTo(env.buildings[0].baseZ + 1.85, 2);
  });
});

/**
 * テスト用の駅ビル検証マッププロジェクトを生成する
 * @param elevationMode 鉄道の高度モード
 * @param customHeightMeters custom 時の高さ [m]
 * @returns MapProject
 */
function makeStationTestProject(elevationMode: 'viaduct' | 'custom', customHeightMeters?: number): MapProject {
  return {
    version: '3.0.0',
    spec: {
      name: `station-${elevationMode}`,
      description: 'test',
      chunksX: 1,
      chunksY: 1,
      seed: 11,
      hasCircularTrain: false,
      biomes: [{ id: 'downtown', name: 'Downtown' }],
    },
    nodes: [
      { id: 'r0', x: 10, y: 105, z: 0 },
      { id: 'r1', x: 190, y: 105, z: 0 },
    ],
    edges: [
      {
        id: 'rail0',
        kind: 'rail',
        from: 'r0',
        to: 'r1',
        geometryType: 'line',
        controlPoints: [],
        elevationMode,
        ...(customHeightMeters !== undefined ? { customHeightMeters } : {}),
        roadProfile: 'R1_2L',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
    ],
    zoningAreas: [],
    terrainCells: Array.from({ length: 64 }, () => ({ z: 0, slopeEast: false, slopeSouth: false })),
    objects: [],
    tileRoles: {
      '9,9': 'station',
      '10,9': 'station',
      '9,10': 'station',
      '10,10': 'station',
      '9,11': 'station',
      '10,11': 'station',
    },
  };
}

describe('駅ビルの当たり判定', () => {
  it('高架鉄道・地上鉄道を跨ぐ駅ビルにも当たり判定 (collisionParts) が生成され通行をブロックする', () => {
    // 1. 高架駅ビルは地上階全体がブロックされる
    const viaductProj = makeStationTestProject('viaduct');
    const viaductEnv = buildProceduralEnvironment(viaductProj);
    const viaductStation = viaductEnv.buildings.find((b) => b.kind === 'station_complex');
    expect(viaductStation).toBeDefined();
    expect(viaductStation!.collisionParts.length).toBeGreaterThan(0);

    const viaductMap = compileV3ProjectToCityMap(viaductProj, 'shibuya');
    const viaductQuery = new MapCollisionQuery(viaductMap, () => [], { terrain: null, random: Math.random });
    expect(viaductQuery.isPointBlocked(viaductStation!.x, viaductStation!.y, 0.3)).toBe(true);

    // 2. 低層/地上通過鉄道駅ビルは線路中心は空けつつ、両脇の駅舎壁がブロックされる
    const groundProj = makeStationTestProject('custom', 1.0);
    const groundEnv = buildProceduralEnvironment(groundProj);
    const groundStation = groundEnv.buildings.find((b) => b.kind === 'station_complex');
    expect(groundStation).toBeDefined();
    expect(groundStation!.collisionParts.length).toBeGreaterThanOrEqual(2);

    const groundMap = compileV3ProjectToCityMap(groundProj, 'shibuya');
    const groundQuery = new MapCollisionQuery(groundMap, () => [], { terrain: null, random: Math.random });
    const wallPart = groundStation!.collisionParts[0];
    expect(groundQuery.isPointBlocked(wallPart.x, wallPart.y, 0.3)).toBe(true);
  });
});

describe('正面対向時の片側バックによる譲り合い', () => {
  it('狭い道で2台のNPC車両が正面同士で向き合って進めないとき、片方がバックして道を譲りもう片方が待機する', () => {
    const world = makeWorld(false);
    world.vehicles.clear();
    // テスト用に周囲を建物で挟んだ幅 6m の狭い1本道を作る（左右迂回不可）
    for (let i = 0; i < world.map.tiles.length; i++) {
      world.map.tiles[i] = TileType.BUILDING;
    }
    const ts = world.map.tileSize;
    const roadTy = 60;
    for (let tx = 50; tx <= 75; tx++) {
      world.map.tiles[roadTy * world.map.width + tx] = TileType.ROAD;
    }
    world.map.buildingBoxes = [];
    (world as { laneNetwork: typeof world.laneNetwork }).laneNetwork = null;

    const roadY = (roadTy + 0.5) * ts;
    const carA = world.spawnVehicle('sedan', 58 * ts, roadY, 0); // 東向き
    const carB = world.spawnVehicle('sedan', 59.5 * ts, roadY, Math.PI); // 西向き（正面対向）
    for (const c of [carA, carB]) {
      c.isNpc = true;
      c.driverId = `npc_${c.id}`;
      c.aiControlMode = 'physics';
      c.aiDriver = {
        role: 'civilian',
        state: 'patrol',
        aggression: false,
        maxDriveSpeed: 12,
        stayInCar: false,
        useCarWeapon: false,
        isAggressivePersonality: false,
        isDummyTraffic: false,
        stateTimer: 0,
        stopLineCooldown: 0,
        lastTileKey: '',
        threatSearch: 'none',
        threatReaction: 'none',
        crewDeployed: false,
      };
    }

    let sawReverseA = false;
    let sawReverseB = false;
    for (let i = 0; i < 120; i++) {
      world.step(1 / 60);
      if (carA.aiDriver?.avoidanceMode === 'reverse') sawReverseA = true;
      if (carB.aiDriver?.avoidanceMode === 'reverse') sawReverseB = true;
    }

    // 片方だけがバックで譲り、両方が同時にバックして膠着しないこと
    expect(sawReverseA).not.toBe(sawReverseB);
  });
});

describe('リスポーン時の建物内部除外', () => {
  it('spawnPoints や歩道/公園タイル上に建物ボックスが重なっていてもリスポーン地点は建物外になる', () => {
    const world = makeWorld(false);
    const ts = world.map.tileSize;
    // テスト用に全タイルを PARK にし、左上の小さな1点 (50, 50) 以外はすべて buildingBoxes で覆う
    for (let i = 0; i < world.map.tiles.length; i++) {
      world.map.tiles[i] = TileType.PARK;
    }
    // buildingBoxes の有効チェック用に中心タイルを BUILDING にする
    const boxCenterTx = Math.floor(150 / ts);
    const boxCenterTy = Math.floor(150 / ts);
    world.map.tiles[boxCenterTy * world.map.width + boxCenterTx] = TileType.BUILDING;
    world.map.buildingBoxes = [
      {
        minX: 20,
        maxX: 300,
        minY: 20,
        maxY: 300,
      },
    ];
    // 固定スポーンが建物ボックス内部 (150, 150) だけを指す状態でも、ソロ時・マルチ時ともに建物外を選ぶこと
    world.map.spawnPoints = [{ x: 150, y: 150 }];
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 150;
    p1.y = 150;

    const soloSp = world.mapQuery.selectSafeSpawnPoint('p1');
    expect(world.mapQuery.isPointBlocked(soloSp.x, soloSp.y, 0.5, world.getGroundElevationAt(soloSp.x, soloSp.y))).toBe(
      false,
    );

    const multiSp = world.mapQuery.selectSafeSpawnPoint('p2');
    expect(
      world.mapQuery.isPointBlocked(multiSp.x, multiSp.y, 0.5, world.getGroundElevationAt(multiSp.x, multiSp.y)),
    ).toBe(false);
  });
});
