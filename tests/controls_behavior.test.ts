import { describe, it, expect } from 'vitest';
import { WorldState } from '../src/game/WorldState';
import { InputAction } from '../src/input/InputManager';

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

describe('player_controls_spec.md 動作仕様 (WorldState)', () => {
  it('徒歩タンク操作: moveX で向きが回転し、moveY=-1 で向いている方向へ前進する', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const startAngle = p1.angle;
    const startX = p1.x;
    const startY = p1.y;

    // 右旋回
    world.applyInput('p1', {
      seq: 1,
      moveX: 1,
      moveY: 0,
      aimAngle: 0,
      actions: InputAction.TANK_MODE,
    });
    for (let i = 0; i < 15; i++) world.step(1 / 60);
    expect(p1.angle).toBeGreaterThan(startAngle);
    expect(p1.x).toBeCloseTo(startX, 3);
    expect(p1.y).toBeCloseTo(startY, 3);

    // 向いた方向へ前進
    const turnedAngle = p1.angle;
    world.applyInput('p1', {
      seq: 2,
      moveX: 0,
      moveY: -1,
      aimAngle: 0,
      actions: InputAction.TANK_MODE,
    });
    for (let i = 0; i < 15; i++) world.step(1 / 60);
    expect(p1.x).toBeGreaterThan(startX);
    expect(Math.atan2(p1.y - startY, p1.x - startX)).toBeCloseTo(turnedAngle, 2);
  });

  it('ジャンプ仕様: Space で Z 軸跳躍し、空中では走行車両に轢かれない', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const p2 = world.addPlayer('p2', 'Driver', false);
    const car = world.spawnVehicle('sports', p1.x - 4, p1.y, 0);
    car.driverId = p2.id;
    p2.vehicleId = car.id;
    car.vx = 20;

    // ジャンプ開始
    world.applyInput('p1', {
      seq: 1,
      moveX: 0,
      moveY: -1,
      aimAngle: 0,
      actions: InputAction.TANK_MODE | InputAction.JUMP_HANDBRAKE,
    });
    for (let i = 0; i < 10; i++) world.step(1 / 60);

    expect(p1.z).toBeGreaterThan(0.3);
    expect(p1.alive).toBe(true);
  });

  it('素手攻撃: 相手を殺傷せず 3秒間ノックダウン (stunTimer) させる', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const p2 = world.addPlayer('p2', 'Bob', false);
    p2.invulnTimer = 0;
    p2.x = p1.x + 1.0;
    p2.y = p1.y;

    world.applyInput('p1', {
      seq: 1,
      moveX: 0,
      moveY: 0,
      aimAngle: 0,
      actions: InputAction.FIRE,
    });
    world.step(1 / 60);

    expect(p2.alive).toBe(true);
    expect(p2.stunTimer).toBeCloseTo(3.0, 1);
  });

  it('他プレイヤーと接触し続けても素手スタンの連続上書きで永久フリーズせず復帰して移動できる', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const attacker = world.addPlayer('p2', 'Bob', false);
    p1.invulnTimer = 0;
    attacker.invulnTimer = 0;
    attacker.x = p1.x + 1.0;
    attacker.y = p1.y;

    // 相手が素手で殴り続ける状況で 3.5秒進める
    for (let i = 0; i < 210; i++) {
      attacker.x = p1.x + 1.0;
      attacker.y = p1.y;
      world.applyInput('p2', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: Math.PI, actions: InputAction.FIRE });
      world.applyInput('p1', { seq: i + 1, moveX: 1, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }

    // スタンから復帰しており、移動入力で動けていること
    expect(p1.stunTimer).toBe(0);
    const xAfterRecover = p1.x;
    for (let i = 0; i < 15; i++) {
      world.applyInput('p1', { seq: 300 + i, moveX: 1, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }
    expect(p1.x).toBeGreaterThan(xAfterRecover + 0.5);
  });

  it('素手攻撃: スタン中および復帰直後の耐性時間中は再スタンせず、乗車中や無敵中もスタンしない', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const p2 = world.addPlayer('p2', 'Bob', false);
    p2.invulnTimer = 0;
    p2.x = p1.x + 1.0;
    p2.y = p1.y;

    // 1回目: スタン付与
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(1 / 60);
    expect(p2.stunTimer).toBeCloseTo(3.0, 1);

    // 1秒経過後（スタン中）に再攻撃しても stunTimer は上書きされない
    for (let i = 0; i < 60; i++) {
      world.applyInput('p1', { seq: i + 2, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
      world.step(1 / 60);
    }
    expect(p2.stunTimer).toBeLessThan(2.1);

    // 乗車中のプレイヤーは素手でスタンしない
    const p3 = world.addPlayer('p3', 'Carol', false);
    p3.invulnTimer = 0;
    const car = world.spawnVehicle('sedan', p1.x + 1.0, p1.y, 0);
    car.driverId = p3.id;
    p3.vehicleId = car.id;
    p3.x = car.x;
    p3.y = car.y;
    p1.fireCooldown = 0;
    world.applyInput('p1', { seq: 100, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(1 / 60);
    expect(p3.stunTimer).toBe(0);

    // 無敵中のプレイヤーは素手でスタンしない
    const p4 = world.addPlayer('p4', 'Dave', false);
    p4.invulnTimer = 2.0;
    p4.x = p1.x + 1.0;
    p4.y = p1.y;
    p1.fireCooldown = 0;
    world.applyInput('p1', { seq: 101, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(1 / 60);
    expect(p4.stunTimer).toBe(0);
  });

  it('武器の双方向切替 (PREV_WEAPON / NEXT_WEAPON) が動作する', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.weapons.push({ id: 'pistol', ammo: 20 }, { id: 'smg', ammo: 50 });
    p1.activeWeaponIndex = 0; // fist

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.NEXT_WEAPON });
    world.step(1 / 60);
    expect(p1.activeWeaponIndex).toBe(1);

    world.applyInput('p1', { seq: 2, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.PREV_WEAPON });
    world.step(1 / 60);
    expect(p1.activeWeaponIndex).toBe(0);
  });

  it('歩行時は 1/2/3 キーで武器スロット 0/1/2 に直接切り替わり、乗車中は切り替わらない', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.weapons.push({ id: 'pistol', ammo: 20 }, { id: 'smg', ammo: 50 });
    p1.activeWeaponIndex = 0;

    // 歩行時: 2 -> 3 -> 1
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.WEAPON_2 });
    world.step(1 / 60);
    expect(p1.activeWeaponIndex).toBe(1);

    world.applyInput('p1', { seq: 2, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.WEAPON_3 });
    world.step(1 / 60);
    expect(p1.activeWeaponIndex).toBe(2);

    world.applyInput('p1', { seq: 3, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.WEAPON_1 });
    world.step(1 / 60);
    expect(p1.activeWeaponIndex).toBe(0);

    // 乗車中: WEAPON_2 を送っても変わらない
    const car = world.spawnVehicle('sedan', p1.x + 2, p1.y, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    world.applyInput('p1', { seq: 4, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.WEAPON_2 });
    world.step(1 / 60);
    expect(p1.activeWeaponIndex).toBe(0);
  });

  it('投擲武器チャージ: FIRE 長押しでチャージし、離した瞬間に発射される', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.weapons.push({ id: 'grenade', ammo: 5 });
    p1.activeWeaponIndex = 1;

    // 長押しチャージ
    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    for (let i = 0; i < 30; i++) world.step(1 / 60);
    expect(world.projectiles).toHaveLength(0);
    expect(p1.throwChargeSec).toBeGreaterThan(0.4);

    // 離すと投擲
    world.applyInput('p1', { seq: 2, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
    world.step(1 / 60);
    expect(world.projectiles).toHaveLength(1);
    expect(p1.throwChargeSec).toBe(0);
  });

  it('Bail Out非対応: 高速走行中に ENTER_EXIT を押しても減速後に降車する', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('sports', p1.x, p1.y, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vx = 22;

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.ENTER_EXIT });
    world.step(1 / 60);
    // 高速なので即座には降りない
    expect(p1.vehicleId).toBe(car.id);

    // 減速し続けると一定速度以下で自動降車
    world.applyInput('p1', { seq: 2, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
    for (let i = 0; i < 180; i++) world.step(1 / 60);
    expect(p1.vehicleId).toBeNull();
  });

  it('警察NPC運転中のパトカーは直接強奪できない', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const copCar = world.spawnVehicle('police', p1.x + 1.5, p1.y, 0, true);
    copCar.driverId = 'cop_npc_1';

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.ENTER_EXIT });
    world.step(1 / 60);
    expect(p1.vehicleId).toBeNull();
    expect(copCar.driverId).toBe('cop_npc_1');
  });

  it('特殊車両タレット: 消防車乗車中に SPECIAL + moveX でタレット角が回転する', () => {
    const world = createTestWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const truck = world.spawnVehicle('firetruck', p1.x, p1.y, 0);
    truck.driverId = p1.id;
    p1.vehicleId = truck.id;

    const initialTurret = truck.turretAngle;
    world.applyInput('p1', {
      seq: 1,
      moveX: 1,
      moveY: 0,
      aimAngle: 0,
      actions: InputAction.SPECIAL,
    });
    for (let i = 0; i < 20; i++) world.step(1 / 60);
    expect(truck.turretAngle).toBeGreaterThan(initialTurret);
  });
});
