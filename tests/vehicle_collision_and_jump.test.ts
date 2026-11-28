import { describe, it, expect } from 'vitest';
import { WorldState, computeVehicleObbContact } from '../src/game/WorldState';
import { InputAction } from '../src/input/InputManager';
import { VEHICLES, VehicleCategory } from '../src/game/constants';

function createTestWorld() {
  return new WorldState({
    mode: 'points',
    mapId: 'shibuya',
    targetValue: 50000,
    timeLimitSec: 300,
    copsEnabled: false,
    maxWantedLevel: 4,
  });
}

describe('車両高さ・ジャンプ・すり抜け防止・速度角度依存ダメージ仕様', () => {
  it('プレイヤーのジャンプ最高高度は全車両の高さ(heightMeters)より高い', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);

    // 全車種が heightMeters を持つこと
    const categories = Object.keys(VEHICLES) as VehicleCategory[];
    const maxVehicleHeight = Math.max(...categories.map((c) => VEHICLES[c].heightMeters));
    expect(maxVehicleHeight).toBeGreaterThan(1.4);

    // ジャンプ実行（step を呼んでジャンプ開始を処理させてからキーを離す）
    world.applyInput('p1', {
      seq: 1,
      moveX: 0,
      moveY: 0,
      aimAngle: 0,
      actions: InputAction.JUMP_HANDBRAKE,
    });
    world.step(1 / 60);

    let maxZ = p1.z;
    for (let i = 0; i < 90; i++) {
      world.applyInput('p1', {
        seq: i + 2,
        moveX: 0,
        moveY: 0,
        aimAngle: 0,
        actions: 0,
      });
      world.step(1 / 60);
      if (p1.z > maxZ) maxZ = p1.z;
    }

    expect(maxZ).toBeGreaterThan(maxVehicleHeight);
    expect(maxZ).toBeGreaterThanOrEqual(3.2);
  });

  it('プレイヤーは停止中の車両をすり抜けられず、車両より高くジャンプすれば飛び越えられる', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('sedan', p1.x + 3.0, p1.y, Math.PI / 2); // 横向きに停車
    const spec = VEHICLES.sedan;
    const halfW = spec.widthMeters * 0.5;

    // 徒歩で停止中の車両に向かって直進し続けても、車体内部へすり抜けない
    for (let i = 0; i < 60; i++) {
      world.applyInput('p1', {
        seq: i + 1,
        moveX: 1,
        moveY: 0,
        aimAngle: 0,
        actions: 0,
      });
      world.step(1 / 60);
    }
    expect(p1.x).toBeLessThanOrEqual(car.x - halfW);

    // 一度車の手前に離れて助走ジャンプで飛び越える
    p1.x = car.x - 2.0;
    p1.y = car.y;
    p1.z = 0;
    p1.vz = 0;

    world.applyInput('p1', {
      seq: 100,
      moveX: 1,
      moveY: 0,
      aimAngle: 0,
      actions: InputAction.JUMP_HANDBRAKE,
    });
    world.step(1 / 60);
    for (let i = 0; i < 75; i++) {
      world.applyInput('p1', {
        seq: 101 + i,
        moveX: 1,
        moveY: 0,
        aimAngle: 0,
        actions: 0,
      });
      world.step(1 / 60);
    }
    expect(p1.x).toBeGreaterThan(car.x + halfW);
  });

  it('NPC(歩行者・追跡AI)も停止中の車両をすり抜けることはできない', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('sedan', p1.x + 3.0, p1.y, Math.PI / 2);
    const halfW = VEHICLES.sedan.widthMeters * 0.5;

    // 車両の反対側にプレイヤーを置き、反対側に近接追跡NPCを配置して突進させる
    p1.x = car.x + 2.5;
    p1.y = car.y;
    const ped = world.npcManager.spawnPedestrian('cop', car.x - 1.5, car.y);
    ped.state = 'arrest';
    ped.targetId = p1.id;

    for (let i = 0; i < 60; i++) {
      world.step(1 / 60);
    }

    // 車両をすり抜けてプレイヤー側へ到達していないこと（迂回中であっても車体内部へは侵入しない）
    expect(ped.x).toBeLessThan(car.x + halfW);
    expect(computeVehicleObbContact(ped.x, ped.y, 0.3, car).surfaceDist).toBeGreaterThanOrEqual(-0.05);
  });

  it('車両の移動速度と衝突角度に応じてプレイヤーへのダメージが変化し、静止・非進行方向はダメージ0になる', () => {
    // 1. 静止中の車に接触してもダメージ0
    {
      const world = createTestWorld();
      const p1 = world.addPlayer('p1', 'Victim', false);
      const p2 = world.addPlayer('p2', 'Driver', false);
      p1.invulnTimer = 0;
      const car = world.spawnVehicle('sedan', p1.x + 1.5, p1.y, 0);
      car.driverId = p2.id;
      p2.vehicleId = car.id;
      car.vx = 0;
      car.vy = 0;

      world.applyInput('p1', { seq: 1, moveX: 1, moveY: 0, aimAngle: 0, actions: 0 });
      for (let i = 0; i < 15; i++) world.step(1 / 60);
      expect(p1.hp).toBe(100);
    }

    // 2. 進行していない方向（車が右へ前進中に、車の後方に接触）はダメージ0
    {
      const world = createTestWorld();
      const p1 = world.addPlayer('p1', 'Victim', false);
      const p2 = world.addPlayer('p2', 'Driver', false);
      p1.invulnTimer = 0;
      const car = world.spawnVehicle('sedan', p1.x + 2.3, p1.y, 0);
      car.driverId = p2.id;
      p2.vehicleId = car.id;
      car.vx = 18;
      car.vy = 0;

      world.step(1 / 60);
      expect(p1.hp).toBe(100);
    }

    // 3. 低速正面衝突 vs 高速正面衝突（高速のほうが大ダメージ）
    let lowSpeedDamage = 0;
    {
      const world = createTestWorld();
      const p1 = world.addPlayer('p1', 'Victim', false);
      const p2 = world.addPlayer('p2', 'Driver', false);
      p1.invulnTimer = 0;
      const car = world.spawnVehicle('sedan', p1.x - 2.3, p1.y, 0);
      car.driverId = p2.id;
      p2.vehicleId = car.id;
      car.vx = 6;
      car.vy = 0;

      for (let i = 0; i < 5; i++) world.step(1 / 60);
      lowSpeedDamage = 100 - p1.hp;
      expect(lowSpeedDamage).toBeGreaterThan(0);
      expect(lowSpeedDamage).toBeLessThan(100); // 低速では即死しない
    }

    let highSpeedDamage = 0;
    {
      const world = createTestWorld();
      const p1 = world.addPlayer('p1', 'Victim', false);
      const p2 = world.addPlayer('p2', 'Driver', false);
      p1.invulnTimer = 0;
      const car = world.spawnVehicle('sedan', p1.x - 2.4, p1.y, 0);
      car.driverId = p2.id;
      p2.vehicleId = car.id;
      car.vx = 20;
      car.vy = 0;

      for (let i = 0; i < 3; i++) world.step(1 / 60);
      highSpeedDamage = 100 - p1.hp;
      expect(highSpeedDamage).toBeGreaterThan(lowSpeedDamage);
      expect(p1.alive).toBe(false); // 高速正面衝突は即死級
    }

    // 4. 同じ中高速(14 m/s)でも、正面衝突のほうが斜め衝突よりダメージが大きい
    let headOnDmg = 0;
    {
      const world = createTestWorld();
      const p1 = world.addPlayer('p1', 'Victim', false);
      const p2 = world.addPlayer('p2', 'Driver', false);
      p1.invulnTimer = 0;
      const car = world.spawnVehicle('sedan', p1.x - 2.3, p1.y, 0);
      car.driverId = p2.id;
      p2.vehicleId = car.id;
      car.vx = 14;
      car.vy = 0;
      world.step(1 / 60);
      headOnDmg = 100 - p1.hp;
    }

    let obliqueDmg = 0;
    {
      const world = createTestWorld();
      const p1 = world.addPlayer('p1', 'Victim', false);
      const p2 = world.addPlayer('p2', 'Driver', false);
      p1.invulnTimer = 0;
      // 車は +X 方向へ 14 m/s で進みつつ、前方斜め角に当てる
      const car = world.spawnVehicle('sedan', p1.x - 2.55, p1.y - 1.05, 0);
      car.driverId = p2.id;
      p2.vehicleId = car.id;
      car.vx = 14;
      car.vy = 0;
      world.step(1 / 60);
      obliqueDmg = 100 - p1.hp;
    }

    expect(headOnDmg).toBeGreaterThan(obliqueDmg);
    expect(obliqueDmg).toBeGreaterThan(0);
  });

  it('歩行者NPCに対しても速度・衝突角度に応じたダメージとなり、気絶中は即死する', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Driver', false);
    const roadX = p1.x;
    const roadY = p1.y;
    const car = world.spawnVehicle('sedan', roadX, roadY, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;

    // 進行方向と逆側（後方）のNPCにはダメージなし
    const pedBehind = world.npcManager.spawnPedestrian('civilian', car.x - 2.3, car.y);
    car.vx = 15;
    car.vy = 0;
    world.step(1 / 60);
    expect(pedBehind.alive).toBe(true);
    expect(pedBehind.downed).toBe(false);
    expect(pedBehind.hp).toBe(pedBehind.maxHp);

    // 低速正面接触では即死せずHP減少（軽傷）
    const pedLow = world.npcManager.spawnPedestrian('civilian', car.x + 2.3, car.y);
    car.vx = 5;
    car.vy = 0;
    world.step(1 / 60);
    expect(pedLow.hp).toBeLessThan(pedLow.maxHp);
    expect(pedLow.downed).toBe(false);

    // 気絶(downed)中のNPCは低速衝突でも即死する
    const pedStunned = world.npcManager.spawnPedestrian('civilian', car.x + 2.3, car.y);
    pedStunned.downed = true;
    pedStunned.hp = 50;
    car.vx = 5;
    car.vy = 0;
    world.step(1 / 60);
    expect(pedStunned.hp).toBe(0);
  });
});
