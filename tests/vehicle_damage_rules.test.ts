import { describe, expect, it, vi } from 'vitest';
import {
  CRASH_SPARK_MAX_COUNT,
  crashSparkCount,
  crashSparkSpeed,
  isVehicleBurningOut,
  TIRE_SPARK_MAX_RATE,
  tireSparkRate,
  VEHICLE_BURN_FUSE_SEC,
  type VehicleDamageEffects,
  vehicleDamageEffects,
  vehicleHpRatio,
} from '../src/domain/vfx/vehicleDamageVfx';
import { WorldState } from '../src/game-app/game/WorldState';
import { findOpenFlatArea } from './helpers/openArea';

/**
 * 演出判定の書き込み先を作る
 * @returns すべて false の演出判定
 */
function effects(): VehicleDamageEffects {
  return { tireSparks: false, smoke: false, darkSmoke: false, fire: false };
}

/**
 * 車両の状態から演出を求める
 * @param ratio 耐久度の割合
 * @param onFire 火が付いているか
 * @returns 演出判定
 */
function effectsAt(ratio: number, onFire = false): VehicleDamageEffects {
  return vehicleDamageEffects({ hp: ratio * 100, maxHp: 100, onFire, exploded: false }, effects());
}

/**
 * NPC と警察のいない平坦な直線道路に車両と運転手を置いたワールドを作る
 * @returns ワールドと車両
 */
function drivingScene() {
  const world = new WorldState({
    mode: 'points',
    mapId: 'shibuya',
    targetValue: 50000,
    timeLimitSec: 300,
    copsEnabled: false,
    maxWantedLevel: 4,
  });
  for (const z of world.map.mapZones) {
    z.car_density = 0;
    z.ped_density = 0;
  }
  world.vehicles.clear();
  const road = findOpenFlatArea(world, { halfWidthTiles: 25, halfHeightTiles: 1 });
  if (!road) throw new Error('平坦な道路が見つからない');
  const p1 = world.addPlayer('p1', 'Alice', false);
  const car = world.spawnVehicle('sedan', road.x - 80, road.y, 0);
  car.driverId = p1.id;
  p1.vehicleId = car.id;
  return { world, car };
}

/**
 * アクセルを踏み続けて進める
 * @param world ワールド
 * @param frames フレーム数
 */
function driveForward(world: WorldState, frames: number): void {
  for (let i = 0; i < frames; i++) {
    world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: -1, aimAngle: 0, actions: 0 });
    world.step(1 / 60);
  }
}

describe('visual_update_daytime_tokyo_spec §8.4 耐久度に応じた演出の決まり', () => {
  it('耐久度 1/3 未満でタイヤ付近の火花、1/4 未満で煙、0 か火が付くと炎の演出になる', () => {
    expect(effectsAt(0.34)).toEqual({ tireSparks: false, smoke: false, darkSmoke: false, fire: false });
    expect(effectsAt(0.3).tireSparks).toBe(true);
    expect(effectsAt(0.3).smoke).toBe(false);
    expect(effectsAt(0.24)).toMatchObject({ tireSparks: true, smoke: true, fire: false });
    expect(effectsAt(0.1).darkSmoke).toBe(true);
    expect(effectsAt(0)).toMatchObject({ fire: true, smoke: false });
    expect(effectsAt(0.9, true)).toMatchObject({ fire: true, tireSparks: false });
    const wreck = vehicleDamageEffects({ hp: 0, maxHp: 100, onFire: true, exploded: true }, effects());
    expect(wreck).toEqual({ tireSparks: false, smoke: false, darkSmoke: false, fire: false });
  });

  it('炎上中の判定と耐久度の割合は不正な値でも安全に求まる', () => {
    expect(isVehicleBurningOut({ hp: 0, maxHp: 100, onFire: false, exploded: false })).toBe(true);
    // 武器で火が付いただけ（耐久度が残っている）なら操作できる（以前の動作）
    expect(isVehicleBurningOut({ hp: 50, maxHp: 100, onFire: true, exploded: false })).toBe(false);
    expect(isVehicleBurningOut({ hp: 0, maxHp: 100, onFire: true, exploded: true })).toBe(false);
    expect(vehicleHpRatio(50, 0)).toBe(1);
    expect(vehicleHpRatio(-5, 100)).toBe(0);
  });

  it('衝突の火花は弱い衝突では出ず、衝突速度に応じて増えて上限で止まる', () => {
    expect(crashSparkCount(2)).toBe(0);
    expect(crashSparkCount(Number.NaN)).toBe(0);
    expect(crashSparkCount(3)).toBeGreaterThan(0);
    expect(crashSparkCount(20)).toBeGreaterThan(crashSparkCount(8));
    expect(crashSparkCount(500)).toBe(CRASH_SPARK_MAX_COUNT);
    expect(crashSparkSpeed(30, 1)).toBeGreaterThan(crashSparkSpeed(5, 1));
    expect(crashSparkSpeed(30, 0)).toBeLessThan(crashSparkSpeed(30, 1));
  });

  it('タイヤ付近の火花は止まっていても出て、速いほど増え、上限で止まる', () => {
    expect(tireSparkRate(0)).toBeGreaterThan(0);
    expect(tireSparkRate(20)).toBeGreaterThan(tireSparkRate(5));
    expect(tireSparkRate(1000)).toBe(TIRE_SPARK_MAX_RATE);
    expect(tireSparkRate(Number.NaN)).toBe(tireSparkRate(0));
  });
});

describe('visual_update_daytime_tokyo_spec §8.4 炎上と大爆発', () => {
  it('耐久度 0 で炎上して操作できなくなり、5秒後に車爆弾ではない大爆発 (EXPLODE_LARGE) を起こす', () => {
    const { world, car } = drivingScene();
    const spy = vi.spyOn(world, 'triggerExplosionEvent');
    car.hp = 0;
    driveForward(world, 60);
    expect(car.onFire).toBe(true);
    expect(car.isBurning).toBe(true);
    expect(Math.hypot(car.vx, car.vy)).toBeLessThan(0.5);
    expect(car.exploded).toBe(false);

    driveForward(world, Math.round((VEHICLE_BURN_FUSE_SEC - 1) * 60) - 6);
    expect(car.exploded).toBe(false);
    driveForward(world, 12);
    expect(car.exploded).toBe(true);
    expect(spy).toHaveBeenCalledTimes(1);
    const args = spy.mock.calls[0];
    expect(args?.[2]).toBe('EXPLODE_LARGE');
    expect(args?.[8]).toBe('vehicle_explosion');
  });

  it('武器で火が付いた車両は以前の動作: 操作でき、耐久度が毎秒 5 減り、導火線は進まない', () => {
    const { world, car } = drivingScene();
    car.onFire = true;
    car.hp = car.maxHp * 0.5;
    const hp0 = car.hp;
    driveForward(world, 120);
    expect(car.isBurning).toBe(true);
    expect(Math.hypot(car.vx, car.vy)).toBeGreaterThan(2);
    expect(car.hp).toBeCloseTo(hp0 - 10, 0);
    expect(car.burnGraceTimer).toBe(0);
    expect(car.exploded).toBe(false);
  });

  it('武器の火で耐久度が 0 になると、そこから 5 秒で大爆発する', () => {
    const { world, car } = drivingScene();
    const spy = vi.spyOn(world, 'triggerExplosionEvent');
    car.onFire = true;
    car.hp = 2;
    driveForward(world, 30);
    expect(car.hp).toBeLessThanOrEqual(0);
    expect(car.exploded).toBe(false);
    driveForward(world, Math.round(VEHICLE_BURN_FUSE_SEC * 60) - 30);
    expect(car.exploded).toBe(false);
    driveForward(world, 30);
    expect(car.exploded).toBe(true);
    expect(spy.mock.calls[0]?.[2]).toBe('EXPLODE_LARGE');
  });

  it('炎上していなければ耐久度は勝手に減らず、1/4 未満で煙の状態になる', () => {
    const { world, car } = drivingScene();
    car.hp = car.maxHp * 0.15;
    for (let i = 0; i < 120; i++) world.step(1 / 60);
    expect(car.hp).toBeCloseTo(car.maxHp * 0.15);
    expect(car.isSmoking).toBe(true);
    expect(car.isBurning).toBe(false);
    car.hp = car.maxHp * 0.3;
    world.step(1 / 60);
    expect(car.isSmoking).toBe(false);
  });
});
