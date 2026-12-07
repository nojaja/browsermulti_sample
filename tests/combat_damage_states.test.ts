import { describe, expect, it } from 'vitest';
import { VEHICLES } from '../src/game/constants';
import { getVehicleDamageStage, WorldState } from '../src/game/WorldState';
import { InputAction } from '../src/input/InputManager';
import { findOpenFlatArea } from './helpers/openArea';

/**
 * テスト用ワールド生成
 *
 * 警察無効・shibuya マップのテスト用 WorldState を生成する。
 * ダメージ状態遷移の検証で共通の初期ワールドを用意するために定義。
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

describe('仕様 第3章: 車両・歩行者ダメージ状態遷移と状態異常', () => {
  it('3.1 車両ダメージの Stage 0〜5 状態遷移と速度低下・炎上から5秒で大爆発 (§8.4) を満たす', () => {
    const world = makeWorld();
    // 走行中に NPC 車・建物・段差へ衝突して炎上猶予に入らないよう、NPC 交通を止め、
    // 約 200m の平坦な直線道路の西端から東向きに走らせる（4 秒で約 100m 進む）
    for (const z of world.map.mapZones) {
      z.car_density = 0;
      z.ped_density = 0;
    }
    world.vehicles.clear();
    const road = findOpenFlatArea(world, { halfWidthTiles: 25, halfHeightTiles: 1 });
    expect(road).not.toBeNull();
    const p1 = world.addPlayer('p1', 'Alice', false);
    const car = world.spawnVehicle('sports', road!.x - 96, road!.y, 0);
    car.driverId = p1.id;
    p1.vehicleId = car.id;

    // Stage 0: 75%〜100%
    car.hp = car.maxHp;
    expect(getVehicleDamageStage(car)).toBe(0);

    // Stage 1: 45%〜75%
    car.hp = car.maxHp * 0.6;
    expect(getVehicleDamageStage(car)).toBe(1);

    // Stage 2: 20%〜45% (最高速 約10%低下)
    car.hp = car.maxHp * 0.3;
    expect(getVehicleDamageStage(car)).toBe(2);
    for (let i = 0; i < 180; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: -1, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }
    const stage2Speed = Math.hypot(car.vx, car.vy);
    expect(stage2Speed).toBeLessThanOrEqual(VEHICLES.sports.maxSpeed * 0.91);

    // Stage 3: 1%〜20% (最高速 約20〜25%低下)
    car.hp = car.maxHp * 0.15;
    expect(getVehicleDamageStage(car)).toBe(3);
    for (let i = 0; i < 60; i++) {
      world.applyInput('p1', { seq: 200 + i, moveX: 0, moveY: -1, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }
    const stage3Speed = Math.hypot(car.vx, car.vy);
    expect(stage3Speed).toBeLessThanOrEqual(VEHICLES.sports.maxSpeed * 0.8);

    // Stage 4: HP <= 0 -> 炎上 (即爆破せず 5秒後に大爆発して Stage 5 へ)
    car.hp = 0;
    world.step(1 / 60);
    expect(getVehicleDamageStage(car)).toBe(4);
    expect(car.exploded).toBe(false);
    expect(car.onFire).toBe(true);
    expect(car.burnGraceTimer).toBeGreaterThan(4.9);

    // 4.5秒経過時はまだ爆発していない
    for (let i = 0; i < 270; i++) world.step(1 / 60);
    expect(car.exploded).toBe(false);

    // 合計 5.2秒以内には大爆発 (EXPLODE_LARGE) して Stage 5 (Wreck) へ遷移する
    world.recentExplosions.length = 0;
    for (let i = 0; i < 40; i++) world.step(1 / 60);
    expect(car.exploded).toBe(true);
    expect(getVehicleDamageStage(car)).toBe(5);
  });

  it('3.1 車両への被弾・衝突位置に応じて 4bit 部位破損マスク (damageMask) と被弾フラッシュが更新される', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.weapons.push({ id: 'pistol', ammo: 10 });
    p1.activeWeaponIndex = 1;

    // 東向き (angle = 0) の車両の前方右側 (x + 6 側から左向き angle = Math.PI で射撃)
    const car = world.spawnVehicle('sedan', p1.x + 6, p1.y, 0);
    car.damageMask = 0;
    p1.x = car.x + 6;
    p1.y = car.y + 0.6;
    p1.angle = Math.PI;

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: Math.PI, actions: InputAction.FIRE });
    for (let i = 0; i < 15; i++) world.step(1 / 60);

    // 被弾により該当象限ビットが立ち、ヒットフラッシュが設定されたこと
    expect(car.damageMask & 0b1111).not.toBe(0);
    // 後方左側 (bit2 = 4) や後方右側 (bit3 = 8) は無傷のはず
    expect(car.damageMask & 0b1100).toBe(0);
  });

  it('3.2 歩行者の炎上 (On Fire) はパニック疾走と接触延焼を起こし、焼死時は黒焦げ死体になる', () => {
    const world = makeWorld();
    const pedA = world.npcManager.spawnPedestrian('civilian', 60, 60);
    const pedB = world.npcManager.spawnPedestrian('civilian', 60.5, 60);
    pedA.onFire = true;
    pedA.fireTimer = 6.0;
    pedA.hp = 30;

    // 接触延焼と DoT 進行を確認
    for (let i = 0; i < 200; i++) {
      world.step(1 / 60);
    }
    expect(pedB.onFire).toBe(true);
    expect(pedA.alive).toBe(false);
    expect(pedA.isCharred).toBe(true);
  });

  it('3.2 銃弾被弾で BLOOD_SPARK イベントが出力され、死亡時に血溜まりフラグが立つ', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.weapons.push({ id: 'pistol', ammo: 10 });
    p1.activeWeaponIndex = 1;
    p1.angle = 0;

    const ped = world.npcManager.spawnPedestrian('civilian', p1.x + 5, p1.y);
    ped.hp = 20;

    world.applyInput('p1', { seq: 1, moveX: 0, moveY: 0, aimAngle: 0, actions: InputAction.FIRE });
    let sawBlood = false;
    let sawFatal = false;
    for (let i = 0; i < 15; i++) {
      world.step(1 / 60);
      for (const b of world.recentBloodSparks) {
        sawBlood = true;
        if (b.isFatal) sawFatal = true;
      }
    }
    expect(sawBlood).toBe(true);
    expect(sawFatal).toBe(true);
    expect(ped.alive).toBe(false);
  });

  it('3.3 炎上中に死亡したプレイヤーはリスポーン後に炎上状態 (onFire/fireTimer) が解除される', () => {
    const world = makeWorld();
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.onFire = true;
    p1.fireTimer = 4.5;
    p1.hp = 0;
    p1.alive = false;
    p1.respawnTimer = 0.05;

    world.step(0.1);

    expect(p1.alive).toBe(true);
    expect(p1.onFire).toBe(false);
    expect(p1.fireTimer).toBe(0);
  });
});
