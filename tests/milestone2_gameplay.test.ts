import { describe, expect, it } from 'vitest';
import { WorldState } from '../src/game-app/game/WorldState';
import { InputAction } from '../src/game-app/input/InputManager';
import { stepUntilAlighted } from './helpers/boarding';

/**
 * テスト用ワールド生成
 *
 * shibuya マップのテスト用 WorldState を生成する。
 * 警察追跡 AI などのコアゲームプレイ検証で共通の初期環境を用意するために定義。
 * @param copsEnabled - 警察システムを有効にするかどうか（省略時は false）
 * @returns テスト用に初期化された WorldState インスタンス
 */
function makeWorld(copsEnabled = false) {
  return new WorldState({
    mode: 'points',
    mapId: 'shibuya',
    targetValue: 50000,
    timeLimitSec: 300,
    copsEnabled,
    maxWantedLevel: 4,
  });
}

describe('Milestone 2 コアゲームプレイ拡張', () => {
  it('警察追跡AI: 手配度 Lv.1 以上でパトカーがスポーンし、対象プレイヤーへ接近する', () => {
    const world = makeWorld(true);
    const p1 = world.addPlayer('p1', 'Alice', false);
    world.addCrimeScore(p1.id, 150);
    expect(p1.wantedLevel).toBe(1);

    const beforePoliceCount = Array.from(world.vehicles.values()).filter((v) => v.isPoliceNpc).length;
    for (let i = 0; i < 60; i++) world.step(1 / 60);

    const policeCars = Array.from(world.vehicles.values()).filter((v) => v.isPoliceNpc);
    expect(policeCars.length).toBeGreaterThan(beforePoliceCount);
  });

  it('車載マシンガン: 装備中の車両で FIRE を押すと弾丸が発射される', () => {
    const world = makeWorld(false);
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('taxi', p1.x, p1.y, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vehicleWeapon = 'machine_gun';
    car.vehicleWeaponAmmo = 10;

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(1 / 60);

    expect(world.projectiles).toHaveLength(1);
    expect(car.vehicleWeaponAmmo).toBe(9);
  });

  it('車載オイル散布: 設置されたオイルを他車両が踏むとスリップする', () => {
    const world = makeWorld(false);
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car1 = world.spawnVehicle('taxi', p1.x, p1.y, 0);
    car1.driverId = p1.id;
    p1.vehicleId = car1.id;
    car1.vehicleWeapon = 'oil_slick';
    car1.vehicleWeaponAmmo = 5;

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(1 / 60);
    expect(world.hazards.some((h) => h.kind === 'oil')).toBe(true);

    const oil = world.hazards.find((h) => h.kind === 'oil')!;
    oil.armTimer = 0;
    const car2 = world.spawnVehicle('sports', oil.x, oil.y, 0);
    car2.vx = 15;
    car2.throttleActive = true;
    const prevAngle = car2.angle;
    world.step(1 / 60);
    expect(car2.angle).not.toBe(prevAngle);
  });

  it('車載地雷: 設置された地雷を車両が踏むと爆発する', () => {
    const world = makeWorld(false);
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car1 = world.spawnVehicle('taxi', p1.x, p1.y, 0);
    car1.driverId = p1.id;
    p1.vehicleId = car1.id;
    car1.vehicleWeapon = 'mine';
    car1.vehicleWeaponAmmo = 5;

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    world.step(1 / 60);
    const mine = world.hazards.find((h) => h.kind === 'mine')!;
    expect(mine).toBeDefined();

    // 別の車両が踏む（設置直後の自車誤爆を防ぐため他車位置に配置）
    const car2 = world.spawnVehicle('compact', mine.x, mine.y, 0);
    mine.armTimer = 0;
    world.step(1 / 60);
    expect(world.recentExplosions.length).toBeGreaterThanOrEqual(1);
    expect(car2.hp).toBeLessThan(car2.maxHp);
  });

  it('ElectroFingers: 効果中に他プレイヤーへ接触すると 50 ダメージ＋感電スタンを与える', () => {
    const world = makeWorld(false);
    const p1 = world.addPlayer('p1', 'Alice', false);
    const p2 = world.addPlayer('p2', 'Bob', false);
    p1.electroTimer = 15;
    p2.invulnTimer = 0;
    p2.x = p1.x + 0.5;
    p2.y = p1.y;

    world.step(1 / 60);
    expect(p2.hp).toBe(50);
    expect(p2.stunTimer).toBeGreaterThan(0);
  });

  it('カークラッシャー: 車両をクラッシャー位置に停めて降車すると破砕されスコアが加算される', () => {
    const world = makeWorld(false);
    const p1 = world.addPlayer('p1', 'Alice', false);
    const crusher = world.map.crushers[0];
    const car = world.spawnVehicle('sports', crusher.x, crusher.y, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    const prevScore = p1.score;

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.ENTER_EXIT });
    stepUntilAlighted(world, p1);

    expect(car.exploded).toBe(true);
    expect(p1.score).toBeGreaterThan(prevScore);
  });
});
