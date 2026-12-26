import { describe, expect, it } from 'vitest';
import { CharacterActor, NpcPedestrianActor, PlayerActor } from '../src/game-app/game/CharacterActor';
import { MAX_TRAFFIC_NPCS } from '../src/game-app/game/config/npcConfig';
import type { VehicleCategory } from '../src/game-app/game/GameTypes';
import {
  ArmoredCombatVehicle,
  createVehicleActor,
  EmergencyVehicle,
  RailVehicle,
  StandardVehicle,
  TransitVehicle,
  VehicleActor,
} from '../src/game-app/game/VehicleActor';
import { createOccupant } from '../src/game-app/game/VehicleOccupants';
import { VehiclePool } from '../src/game-app/game/VehiclePool';
import { WorldActor } from '../src/game-app/game/WorldActor';
import { seatPassengers } from './helpers/occupants';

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
    const stdCar = createVehicleActor('compact', 'v1', 1001, 0, 0, 0);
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

    veh.z = 3;
    veh.vz = -2;
    veh.stepZGravity(0.5, 0);
    expect(veh.z).toBe(2);
    expect(veh.vz).toBe(-11);
    veh.stepZGravity(0.125, 0.625);
    expect(veh.z).toBe(0.625);
    expect(veh.vz).toBe(0);
    expect(veh.isWaterSubmerged(0.625, true)).toBe(true);
    expect(veh.isWaterSubmerged(0.625, false)).toBe(false);

    veh.onFire = true;
    veh.fireTimer = 4.0;
    veh.extinguish();
    expect(veh.onFire).toBe(false);
    expect(veh.fireTimer).toBe(0);
  });

  it('全 21 車両カテゴリが設計通りの 5 サブクラスへ分類される', () => {
    const expectedMap: Record<VehicleCategory, new (...args: never[]) => VehicleActor> = {
      compact: StandardVehicle,
      sports: StandardVehicle,
      truck: StandardVehicle,
      truck_trailer: StandardVehicle,
      tv_van: StandardVehicle,
      hansya_car: StandardVehicle,
      adtruck: StandardVehicle,
      kei_truck: StandardVehicle,
      postvan: StandardVehicle,
      ae86: StandardVehicle,
      retro_coupe: StandardVehicle,
      ev_delivery_truck: StandardVehicle,
      luxury_minivan: StandardVehicle,
      kickboard: StandardVehicle,
      proto_bike: StandardVehicle,
      van: StandardVehicle,
      crossover_suv: StandardVehicle,
      hatchback: StandardVehicle,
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
      train_middle: RailVehicle,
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
    const sedan = createVehicleActor('taxi', 'v_s', 1020, 0, 0, 0);
    const tank = createVehicleActor('tank', 'v_t', 1021, 0, 0, 0);
    const firetruck = createVehicleActor('firetruck', 'v_f', 1022, 0, 0, 0);
    const train = createVehicleActor('train', 'v_r', 1023, 0, 0, 0);

    expect(sedan.isAlive).toBe(true);
    expect(sedan.applyDamage(50, 'p1')).toBe(50);
    expect(sedan.lastDamageBy).toBe('p1');
    const damagedHp = sedan.hp;
    expect(sedan.applyDamage(0, 'p2')).toBe(0);
    expect(sedan.applyDamage(-10, 'p2')).toBe(0);
    expect(sedan.hp).toBe(damagedHp);
    expect(sedan.lastDamageBy).toBe('p1');
    sedan.exploded = true;
    expect(sedan.applyDamage(10, 'p2')).toBe(0);
    expect(sedan.hp).toBe(damagedHp);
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
    seatPassengers(v1, 3);
    v1.npcDriver = createOccupant(v1, 1, 'driver');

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
    expect(v2.npcDriver).toBeNull();
  });

  it.each([
    [16, [11, 4, 8, 4, 4]],
    [100, [65, 20, 30, 15, 4]],
  ])('VehiclePool は車両上限 %i に応じて種別ごとに事前確保する', (maxTotalVehicles, expected) => {
    const pool = new VehiclePool({ maxTotalVehicles });
    const keys = ['standard', 'transit', 'emergency', 'armored', 'rail'] as const;
    expect(keys.map((key) => pool.getAvailableCount(key))).toEqual(expected);
  });

  it('VehiclePool の総容量は交通上限と最も密度の高いバイオームの両方を満たす', () => {
    expect(VehiclePool.computeMaxPoolCapacity()).toBe(MAX_TRAFFIC_NPCS + 24);
    const biomes = [
      { id: 'dense', name: '中心街', carDensity: MAX_TRAFFIC_NPCS + 0.125 },
      { id: 'sparse', name: '郊外', carDensity: 2 },
      { id: 'default', name: '既定' },
    ];
    expect(VehiclePool.computeMaxPoolCapacity(biomes)).toBe(MAX_TRAFFIC_NPCS * 4 + 25);
  });

  it('爆発後は残骸タイマーが減り、操作・灯火・煙・炎の状態が解除される', () => {
    const vehicle = createVehicleActor('police', 'wreck', 1050, 0, 0, 0);
    const activeFlags = {
      honking: false,
      sirenActive: false,
      throttleActive: false,
      braking: false,
      handbraking: false,
      skidding: false,
      isSmoking: false,
      isBurning: false,
      onFire: false,
    };
    for (const key of Object.keys(activeFlags) as (keyof typeof activeFlags)[]) vehicle[key] = true;
    vehicle.exploded = true;
    vehicle.wreckTimer = 1;

    vehicle.resetExplodedState(0.25);

    expect(vehicle).toMatchObject({ ...activeFlags, exploded: true, wreckTimer: 0.75 });
  });

  it('WorldState で RailVehicle が world.vehicles に統合され、VehiclePool で車両が管理される', async () => {
    const { WorldState } = await import('../src/game-app/game/WorldState');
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
