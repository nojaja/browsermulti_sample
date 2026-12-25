// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { KillCause } from '../src/game-app/game/rules/GameRules';
import type { TransitVehicle } from '../src/game-app/game/VehicleActor';
import { WorldState } from '../src/game-app/game/WorldState';
import { seatPassengers } from './helpers/occupants';
import { findOpenFlatArea } from './helpers/openArea';
import { createMinimalTestWorld } from './helpers/testMapProject';

/**
 * テスト用ワールド生成
 *
 * 警察無効・shibuya マップのテスト用 WorldState を生成する。
 * 車両乗車中のダメージ仕様を検証するテスト用に定義。
 * @returns テスト用に初期化された WorldState インスタンス
 */
function makeWorld() {
  return new WorldState({
    mode: 'points',
    mapId: 'shibuya',
    targetValue: 50000,
    timeLimitSec: 300,
    copsEnabled: false,
    maxWantedLevel: 4,
  });
}

describe('車両乗車中のダメージ・爆発死亡仕様', () => {
  it('車両乗車中のプレイヤーに銃弾が命中してもプレイヤーはダメージを受けず、車両がダメージを受ける', () => {
    const world = makeWorld();
    world.vehicles.clear();

    const shooter = world.addPlayer('p1', 'Shooter', false);
    const victim = world.addPlayer('p2', 'Driver', false);
    shooter.invulnTimer = 0;
    victim.invulnTimer = 0;

    const spot = findOpenFlatArea(world, { halfWidthTiles: 2, halfHeightTiles: 2 }) ?? { x: 300, y: 300 };
    const car = world.spawnVehicle('taxi', spot.x, spot.y, 0);
    car.driverId = victim.id;
    victim.vehicleId = car.id;
    victim.x = car.x;
    victim.y = car.y;
    victim.armor = 50;
    const initialCarHp = car.hp;

    // 車両に向かって至近距離からピストル弾を発射
    world.projectiles.push({
      id: 'prj_test_1',
      ownerId: shooter.id,
      weaponId: 'pistol',
      x: car.x - 1.5,
      y: car.y,
      vx: 45,
      vy: 0,
      ttl: 1.0,
      damage: 25,
      explosionRadius: 0,
    });

    for (let i = 0; i < 10; i++) world.step(1 / 60);

    expect(victim.alive).toBe(true);
    expect(victim.hp).toBe(100);
    expect(victim.armor).toBe(50);
    expect(car.hp).toBeLessThan(initialCarHp);
  });

  it('車両乗車中のプレイヤーが爆発範囲内にいても直接ダメージを受けず、車両のみが爆発ダメージを受ける', () => {
    const world = makeWorld();
    world.vehicles.clear();

    const attacker = world.addPlayer('p1', 'Attacker', false);
    const driver = world.addPlayer('p2', 'Driver', false);
    attacker.invulnTimer = 0;
    driver.invulnTimer = 0;

    const car = world.spawnVehicle('tank', 20, 20, 0);
    car.driverId = driver.id;
    driver.vehicleId = car.id;
    driver.x = car.x;
    driver.y = car.y;
    const initialCarHp = car.hp;

    // 車両の近くで小規模爆発を起こす（戦車は耐えるがプレイヤーなら即死級）
    world.triggerExplosionEvent(car.x + 1.0, car.y, 'EXPLODE_NORMAL', 100, attacker.id, KillCause.WEAPON);

    expect(driver.alive).toBe(true);
    expect(driver.hp).toBe(100);
    expect(car.hp).toBeLessThan(initialCarHp);
  });

  it('車両乗車中のプレイヤーに対して damagePlayer が呼ばれてもプレイヤーHPは減らず車両HPが減る', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    world.vehicles.clear();

    const attacker = world.addPlayer('p1', 'Attacker', false);
    const driver = world.addPlayer('p2', 'Driver', false);
    driver.invulnTimer = 0;

    const spot = findOpenFlatArea(world, { halfWidthTiles: 2, halfHeightTiles: 2 }) ?? { x: 300, y: 300 };
    const car = world.spawnVehicle('taxi', spot.x, spot.y, 0);
    car.driverId = driver.id;
    driver.vehicleId = car.id;
    driver.x = car.x;
    driver.y = car.y;
    const initialCarHp = car.hp;

    world.damagePlayer(driver.id, 30, attacker.id, KillCause.WEAPON);

    expect(driver.alive).toBe(true);
    expect(driver.hp).toBe(100);
    expect(car.hp).toBe(initialCarHp - 30);
    expect(car.lastDamageBy).toBe(attacker.id);
  });

  it('列車に乗っているプレイヤーへのダメージは乗員にも列車にも入らない', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const attacker = world.addPlayer('p1', 'Attacker', false);
    const driver = world.addPlayer('p2', 'Driver', false);
    driver.invulnTimer = 0;
    const train = world.spawnVehicle('train', driver.x, driver.y, 0);
    train.driverId = driver.id;
    driver.vehicleId = train.id;
    const initialTrainHp = train.hp;

    world.damagePlayer(driver.id, 30, attacker.id, KillCause.WEAPON);

    expect(driver.hp).toBe(100);
    expect(train.hp).toBe(initialTrainHp);
    expect(train.lastDamageBy).toBeNull();
  });

  it('車両のHPが0になって爆発すると、乗車していたプレイヤーは即死する', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    world.vehicles.clear();

    const attacker = world.addPlayer('p1', 'Attacker', false);
    const driver = world.addPlayer('p2', 'Driver', false);
    driver.invulnTimer = 0;

    const spot = findOpenFlatArea(world, { halfWidthTiles: 2, halfHeightTiles: 2 }) ?? { x: 300, y: 300 };
    const car = world.spawnVehicle('taxi', spot.x, spot.y, 0);
    car.driverId = driver.id;
    driver.vehicleId = car.id;
    driver.x = car.x;
    driver.y = car.y;

    // 車両に致死ダメージを与えてステップを進める（炎上猶予中は生存し、爆発時に即死する）
    car.hp = 10;
    world.damagePlayer(driver.id, 20, attacker.id, KillCause.WEAPON);
    world.step(1 / 60);
    expect(car.exploded).toBe(false);
    expect(driver.alive).toBe(true);

    // 炎上から 5 秒で大爆発する (visual_update_daytime_tokyo_spec §8.4)
    for (let i = 0; i < 310; i++) world.step(1 / 60);

    expect(car.exploded).toBe(true);
    expect(driver.alive).toBe(false);
    expect(driver.hp).toBe(0);
    expect(driver.vehicleId).toBeNull();
    expect(driver.isCharred).toBe(true);
  });

  it('NPCが乗車中の車両が爆発すると、運転手NPCと乗客NPCが死亡する', () => {
    const world = makeWorld();
    world.vehicles.clear();

    const bus = world.spawnVehicle('bus', 20, 20, 0);
    bus.isNpc = true;
    bus.driverId = 'npc_driver_test';
    bus.aiDriver = {
      role: 'bus_driver',
      state: 'patrol',
      aggression: false,
      maxDriveSpeed: null,
      stayInCar: true,
      useCarWeapon: false,
      isAggressivePersonality: false,
      targetEntityId: null,
      stateTimer: 0,
      stopLineCooldown: 0,
      lastTileKey: '',
      threatSearch: 'none',
      threatReaction: 'none',
      crewDeployed: false,
    };
    const riders = seatPassengers(bus, 2);

    world.explodeVehicle(bus, 'EXPLODE_NORMAL', 'p1');

    expect(bus.exploded).toBe(true);
    expect(bus.driverId).toBeNull();
    expect((bus as TransitVehicle).passengersCount).toBe(0);
    const deadPeds = world.npcManager.pedestrians.filter((p) => !p.alive && p.isCharred);
    expect(deadPeds).toHaveLength(3); // 運転手1 + 乗客2
    expect(deadPeds).toEqual(expect.arrayContaining(riders));
  });
});
