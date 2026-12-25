import { describe, expect, it } from 'vitest';
import type { MapProject } from '../src/domain/schema/mapSchema';
import { VEHICLES } from '../src/game-app/game/constants';
import { computeDefaultVariantIndex, createVehicleActor, TAXI_VARIANT_COUNT } from '../src/game-app/game/VehicleActor';
import { WorldState } from '../src/game-app/game/WorldState';
import { InputAction, InputManager } from '../src/game-app/input/InputManager';
import { compileV3ProjectToCityMap } from '../src/map/V3RuntimeBridge';
import { createTestMapProject } from './helpers/testMapProject';
import { createEmptyFlatWorld } from './helpers/worldStateTestKit';

describe('新デザイン車両アセットとパラメータ', () => {
  it('6車種の新パラメータが VEHICLES に反映され、sedan は taxi に統合されている', () => {
    expect('sedan' in VEHICLES).toBe(false);
    expect(VEHICLES.tv_van.maxHp).toBe(420);
    expect(VEHICLES.tv_van.lengthMeters).toBe(5.6);
    expect(VEHICLES.truck.name).toBe('コンテナトラクタヘッド');
    expect(VEHICLES.truck.lengthMeters).toBe(5.6);
    expect(VEHICLES.truck_trailer.name).toBe('コンテナセミトレーラ');
    expect(VEHICLES.truck_trailer.lengthMeters).toBe(12.5);
    expect(VEHICLES.apc.name).toBe('96式装輪装甲車');
    expect(VEHICLES.apc.maxHp).toBe(850);
    expect(VEHICLES.taxi.maxHp).toBe(260);
    expect(VEHICLES.taxi.lengthMeters).toBe(4.7);
    expect(VEHICLES.tank.name).toBe('10式戦車');
    expect(VEHICLES.tank.maxHp).toBe(1500);
    expect(VEHICLES.tank.turret?.assetId).toBe('vehicles/tank_turret');
    expect(VEHICLES.hansya_car.name).toBe('黒塗り高級セダン');
    expect(VEHICLES.hansya_car.maxHp).toBe(310);
  });

  it('taxi は ID / numericId から 3 種類（0〜2）に決定論的に割り当てられる', () => {
    const seen = new Set<number>();
    for (let i = 0; i < 30; i++) {
      const idx = computeDefaultVariantIndex('taxi', `veh_${i}`, i);
      expect(idx).toBeGreaterThanOrEqual(0);
      expect(idx).toBeLessThan(TAXI_VARIANT_COUNT);
      seen.add(idx);
    }
    expect(seen.size).toBe(TAXI_VARIANT_COUNT);

    const taxi = createVehicleActor('taxi', 'veh_42', 42, 0, 0, 0);
    expect(taxi.variantIndex).toBe(42 % TAXI_VARIANT_COUNT);
    expect(computeDefaultVariantIndex('tank', 'veh_1', 1)).toBe(0);
  });
});

describe('戦車砲塔回転・ロケット発射・入力', () => {
  it('InputManager は Z / X キーで TURRET_LEFT / TURRET_RIGHT を返す', () => {
    const input = new InputManager();
    input.handleKeyDown('KeyZ');
    expect((input.sampleState().actions & InputAction.TURRET_LEFT) !== 0).toBe(true);
    input.handleKeyUp('KeyZ');
    input.handleKeyDown('KeyX');
    expect((input.sampleState().actions & InputAction.TURRET_RIGHT) !== 0).toBe(true);
    input.handleKeyUp('KeyX');
  });

  it('戦車は [Z, X] で砲塔回転し、特殊キーで砲口から rocket を発射する', () => {
    const world = createEmptyFlatWorld();
    const p = world.addPlayer('p1', 'Tester', false);
    const tank = world.spawnVehicle('tank', p.x, p.y, 0);
    tank.driverId = p.id;
    p.vehicleId = tank.id;
    const initTurret = tank.turretAngle;

    world.vehiclePhysics.driveVehicle(
      p,
      tank,
      { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.TURRET_RIGHT },
      0.5,
    );
    expect(tank.turretAngle).toBeGreaterThan(initTurret);

    const beforeTurnLeft = tank.turretAngle;
    world.vehiclePhysics.driveVehicle(
      p,
      tank,
      { seq: 2, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.TURRET_LEFT },
      0.5,
    );
    expect(tank.turretAngle).toBeLessThan(beforeTurnLeft);

    const prevCount = world.projectiles.length;
    world.vehiclePhysics.driveVehicle(
      p,
      tank,
      { seq: 3, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.SPECIAL },
      1 / 60,
    );
    expect(world.projectiles.length).toBe(prevCount + 1);
    const prj = world.projectiles[world.projectiles.length - 1];
    expect(prj.weaponId).toBe('rocket');
    expect(prj.ownerId).toBe(p.id);
    expect(tank.vehicleFireCooldown).toBeGreaterThan(0);
    expect(tank.honking).toBe(false);
  });

  it('戦車はタッチエイム（MOUSE_AIM）時に aimAngle に砲塔を向ける', () => {
    const world = createEmptyFlatWorld();
    const p = world.addPlayer('p1', 'Tester', false);
    const tank = world.spawnVehicle('tank', p.x, p.y, 0);
    tank.driverId = p.id;
    p.vehicleId = tank.id;

    world.vehiclePhysics.driveVehicle(
      p,
      tank,
      { seq: 1, moveX: 0, moveY: 0, aimAngle: 1.25, actions: InputAction.MOUSE_AIM | InputAction.TOUCH_DIRECT_STEER },
      1 / 60,
    );
    expect(tank.turretAngle).toBeCloseTo(1.25, 5);
  });

  it('戦車は車体の旋回に合わせて砲塔も回転し、車両に対する相対角を維持する', () => {
    const world = createEmptyFlatWorld();
    const p = world.addPlayer('p1', 'Tester', false);
    const tank = world.spawnVehicle('tank', p.x, p.y, 0);
    tank.driverId = p.id;
    p.vehicleId = tank.id;
    // 砲塔を車体に対して +0.6 rad 向けた状態にする
    tank.turretAngle = 0.6;
    tank.vx = 10;
    tank.vy = 0;

    world.vehiclePhysics.driveVehicle(p, tank, { seq: 1, moveX: 1, moveY: -1, aimAngle: 0, actions: 0 }, 0.2);
    expect(tank.angle).toBeGreaterThan(0);
    expect(tank.turretAngle - tank.angle).toBeCloseTo(0.6, 5);
  });
});

describe('マップエディタ vehicle 配置オブジェクト', () => {
  it('kind=vehicle の配置オブジェクトが compileV3ProjectToCityMap と WorldState に反映される', () => {
    const base = createTestMapProject({ chunksX: 2, chunksY: 2 });
    const project: MapProject = {
      ...base,
      objects: [
        ...(base.objects ?? []),
        {
          id: 'test_tank_1',
          kind: 'vehicle',
          subKind: 'tank',
          x: 100,
          y: 120,
          z: 0,
          rotationRad: 0.5,
          heightMode: 'terrain',
        },
      ],
    };
    const cityMap = compileV3ProjectToCityMap(project, 'shibuya');
    const found = cityMap.vehicleSpawns.find((v) => v.id === 'test_tank_1');
    expect(found).toBeDefined();
    expect(found?.category).toBe('tank');
    expect(found?.x).toBe(100);
    expect(found?.y).toBe(120);
    expect(found?.angle).toBeCloseTo(0.5, 5);

    const world = new WorldState(
      {
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 50000,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 4,
      },
      { project },
    );
    const spawned = [...world.vehicles.values()].find(
      (v) => v.category === 'tank' && Math.hypot(v.x - 100, v.y - 120) < 0.01,
    );
    expect(spawned).toBeDefined();
  });

  it('エディタ配置車両はデスポーン後、通常スポーン周期（0.6秒）に合わせて元の設置場所へ再スポーンする', () => {
    const base = createTestMapProject({ chunksX: 2, chunksY: 2 });
    const project: MapProject = {
      ...base,
      objects: [
        ...(base.objects ?? []),
        {
          id: 'respawn_tank_1',
          kind: 'vehicle',
          subKind: 'tank',
          x: 100,
          y: 120,
          z: 0,
          rotationRad: 0.75,
          heightMode: 'terrain',
        },
      ],
    };
    const world = new WorldState(
      {
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 50000,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 4,
      },
      { project },
    );
    const first = [...world.vehicles.values()].find((v) => v.category === 'tank');
    expect(first).toBeDefined();
    world.despawnVehicle(first!.id);
    expect([...world.vehicles.values()].some((v) => v.category === 'tank')).toBe(false);

    // 0.6秒未満ではまだ再スポーンしない
    world.step(0.3);
    expect([...world.vehicles.values()].some((v) => v.category === 'tank')).toBe(false);

    // 0.6秒到達で元の場所・向きに再スポーンする
    world.step(0.35);
    const respawned = [...world.vehicles.values()].find((v) => v.category === 'tank');
    expect(respawned).toBeDefined();
    expect(respawned?.x).toBe(100);
    expect(respawned?.y).toBe(120);
    expect(respawned?.angle).toBeCloseTo(0.75, 5);
  });
});
