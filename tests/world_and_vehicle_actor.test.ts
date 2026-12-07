import { describe, expect, it } from 'vitest';
import { CharacterActor, NpcPedestrianActor, PlayerActor } from '../src/game/CharacterActor';
import type { VehicleCategory } from '../src/game/GameTypes';
import {
  ArmoredCombatVehicle,
  createVehicleActor,
  EmergencyVehicle,
  RailVehicle,
  StandardVehicle,
  TransitVehicle,
  VehicleActor,
} from '../src/game/VehicleActor';
import { VehiclePool } from '../src/game/VehiclePool';
import { WorldActor } from '../src/game/WorldActor';
import { WorldState } from '../src/game/WorldState';

describe('WorldActor・VehicleActor 基底クラス階層と VehiclePool', () => {
  it('CharacterActor と VehicleActor の全サブクラスが WorldActor を継承している', () => {
    const player = new PlayerActor({
      id: 'p1',
      name: 'Alice',
      isBot: false,
      colorIndex: 0,
      x: 10,
      y: 20,
    });
    const ped = new NpcPedestrianActor({
      id: 'ped_1',
      role: 'civilian',
      x: 12,
      y: 22,
    });
    const stdCar = createVehicleActor('sedan', 'v1', 1001, 0, 0, 0);
    const transit = createVehicleActor('taxi', 'v2', 1002, 0, 0, 0);
    const emergency = createVehicleActor('police', 'v3', 1003, 0, 0, 0);
    const armored = createVehicleActor('tank', 'v4', 1004, 0, 0, 0);
    const rail = createVehicleActor('train', 'v5', 1005, 0, 0, 0);

    for (const actor of [player, ped, stdCar, transit, emergency, armored, rail]) {
      expect(actor).toBeInstanceOf(WorldActor);
    }
    expect(player).toBeInstanceOf(CharacterActor);
    expect(ped).toBeInstanceOf(CharacterActor);
    expect(stdCar).toBeInstanceOf(StandardVehicle);
    expect(transit).toBeInstanceOf(TransitVehicle);
    expect(emergency).toBeInstanceOf(EmergencyVehicle);
    expect(armored).toBeInstanceOf(ArmoredCombatVehicle);
    expect(rail).toBeInstanceOf(RailVehicle);
    for (const veh of [stdCar, transit, emergency, armored, rail]) {
      expect(veh).toBeInstanceOf(VehicleActor);
    }
  });

  it('WorldActor の共通 Z軸重力落下・水没判定・消火処理が動作する', () => {
    const veh = createVehicleActor('compact', 'v_z', 1010, 5, 5, 0);
    veh.z = 5.0;
    veh.vz = 0;
    const groundZ = veh.stepZGravity(0.1, 0);
    expect(groundZ).toBe(0);
    expect(veh.z).toBeCloseTo(5.0, 4);
    expect(veh.vz).toBeCloseTo(-1.8, 4);

    veh.z = 0.05;
    veh.vz = -5.0;
    veh.stepZGravity(0.1, 0);
    expect(veh.z).toBe(0);
    expect(veh.vz).toBe(0);
    expect(veh.isWaterSubmerged(0, true)).toBe(true);
    expect(veh.isWaterSubmerged(0, false)).toBe(false);

    veh.onFire = true;
    veh.fireTimer = 4.0;
    veh.extinguish();
    expect(veh.onFire).toBe(false);
    expect(veh.fireTimer).toBe(0);
  });

  it('全 21 車両カテゴリが設計通りの 5 サブクラスへ分類される', () => {
    const expectedMap: Record<VehicleCategory, new (...args: never[]) => VehicleActor> = {
      compact: StandardVehicle,
      sedan: StandardVehicle,
      sports: StandardVehicle,
      truck: StandardVehicle,
      tv_van: StandardVehicle,
      hansya_car: StandardVehicle,
      adtruck: StandardVehicle,
      kei_truck: StandardVehicle,
      postvan: StandardVehicle,
      ae86: StandardVehicle,
      ev_delivery_truck: StandardVehicle,
      luxury_minivan: StandardVehicle,
      bus: TransitVehicle,
      taxi: TransitVehicle,
      police: EmergencyVehicle,
      agent_car: EmergencyVehicle,
      ambulance: EmergencyVehicle,
      firetruck: EmergencyVehicle,
      tank: ArmoredCombatVehicle,
      apc: ArmoredCombatVehicle,
      swat: ArmoredCombatVehicle,
      land_roamer: ArmoredCombatVehicle,
      armed_land_roamer: ArmoredCombatVehicle,
      train: RailVehicle,
    };

    let seq = 1;
    for (const [cat, ctor] of Object.entries(expectedMap) as Array<[VehicleCategory, typeof VehicleActor]>) {
      const v = createVehicleActor(cat, `v_${seq}`, 1000 + seq, 0, 0, 0);
      expect(v).toBeInstanceOf(ctor);
      expect(v.category).toBe(cat);
      seq++;
    }
  });

  it('サブクラス固有のダメージ・能力判定・列車無敵が正しく機能する', () => {
    const sedan = createVehicleActor('sedan', 'v_s', 1020, 0, 0, 0);
    const tank = createVehicleActor('tank', 'v_t', 1021, 0, 0, 0);
    const firetruck = createVehicleActor('firetruck', 'v_f', 1022, 0, 0, 0);
    const train = createVehicleActor('train', 'v_r', 1023, 0, 0, 0);

    expect(sedan.isAlive).toBe(true);
    expect(sedan.applyDamage(50, 'p1')).toBe(50);
    expect(sedan.lastDamageBy).toBe('p1');

    expect(tank.hasTurret()).toBe(true);
    expect(tank.canBeDamagedByCollision(sedan)).toBe(false);
    expect(tank.canBeDamagedByCollision(tank)).toBe(true);

    expect(firetruck.hasSiren()).toBe(true);
    expect(firetruck.hasWaterCannon()).toBe(true);

    expect(train.isRailVehicle()).toBe(true);
    expect(train.applyDamage(9999, 'p1')).toBe(0);
    expect(train.isAlive).toBe(true);
  });

  it('VehiclePool は事前確保インスタンスを使い回し、reset で前状態を完全にクリアする', () => {
    const pool = new VehiclePool({ maxTotalVehicles: 16 });
    const v1 = pool.acquire('taxi', 'veh_1', 1001, 10, 20, 1.5);
    expect(v1).toBeInstanceOf(TransitVehicle);
    v1.hp = 10;
    v1.onFire = true;
    v1.driverId = 'p1';
    v1.exploded = true;
    (v1 as TransitVehicle).passengersCount = 3;
    (v1 as TransitVehicle).taxiFareTimer = 12;

    pool.release(v1);

    const v2 = pool.acquire('bus', 'veh_2', 1002, 30, 40, 0);
    expect(v2).toBe(v1);
    expect(v2.category).toBe('bus');
    expect(v2.id).toBe('veh_2');
    expect(v2.numericId).toBe(1002);
    expect(v2.x).toBe(30);
    expect(v2.y).toBe(40);
    expect(v2.onFire).toBe(false);
    expect(v2.driverId).toBeNull();
    expect(v2.exploded).toBe(false);
    expect(v2.hp).toBe(v2.spec.maxHp);
    expect((v2 as TransitVehicle).passengersCount).toBe(0);
    expect((v2 as TransitVehicle).taxiFareTimer).toBe(0);
  });

  it('WorldState で RailVehicle が world.vehicles に統合され、VehiclePool で車両が管理される', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const rail = world.getRailVehicle();
    if (rail) {
      expect(rail).toBeInstanceOf(RailVehicle);
      expect(world.vehicles.get(rail.id)).toBe(rail);
    }

    const spawned = world.spawnVehicle('sports', 100, 100, 0);
    expect(spawned).toBeInstanceOf(StandardVehicle);
    expect(world.vehicles.has(spawned.id)).toBe(true);

    world.despawnVehicle(spawned.id);
    expect(world.vehicles.has(spawned.id)).toBe(false);

    const respawned = world.spawnVehicle('compact', 120, 120, 0);
    expect(respawned).toBe(spawned);
  });
});
