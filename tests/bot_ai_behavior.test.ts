import { describe, it, expect } from 'vitest';
import { WorldState } from '../src/game/WorldState';

/**
 * テスト用ワールド生成
 *
 * 警察無効・shibuya マップのテスト用 WorldState を生成する。
 * BOT AI の行動検証で共通の初期ワールドを用意するために定義。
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

describe('BOT プレイヤー AI 行動仕様', () => {
  it('素手のBOTは他のプレイヤーに向かわず、最寄りの武器ピックアップを探す事を優先する', () => {
    const world = makeWorld();
    const bot = world.addPlayer('bot1', 'Bot-1', true);
    const enemy = world.addPlayer('p1', 'Alice', false);
    // 敵を東側 (+X, 距離 22m) に配置（逃走閾値より外）
    enemy.x = bot.x + 22;
    enemy.y = bot.y;

    // ピックアップをクリアし、西側 (-X, 距離 10m) に武器を配置
    world.pickups.length = 0;
    world.pickups.push({
      id: 'pk_test_1',
      x: bot.x - 10,
      y: bot.y,
      kind: 'weapon',
      weaponId: 'smg',
      respawnTimer: 0,
    });

    const startX = bot.x;
    for (let i = 0; i < 30; i++) world.step(1 / 60);

    // 東の敵ではなく、西 (-X) の武器ピックアップへ向かって移動していること
    expect(bot.x).toBeLessThan(startX - 1.0);
  });

  it('素手のBOTは近くにプレイヤーがいると逃げる行動をとる', () => {
    const world = makeWorld();
    const bot = world.addPlayer('bot1', 'Bot-1', true);
    const threat = world.addPlayer('p1', 'Alice', false);
    // 脅威をすぐ東 (+X, 距離 5m) に配置
    threat.x = bot.x + 5;
    threat.y = bot.y;
    // 武器も東側（脅威のさらに先）にあっても、まず近い脅威から逃げること
    world.pickups.length = 0;
    world.pickups.push({
      id: 'pk_test_east',
      x: bot.x + 18,
      y: bot.y,
      kind: 'weapon',
      weaponId: 'pistol',
      respawnTimer: 0,
    });

    const startDist = Math.hypot(threat.x - bot.x, threat.y - bot.y);
    for (let i = 0; i < 30; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }
    const endDist = Math.hypot(threat.x - bot.x, threat.y - bot.y);
    expect(endDist).toBeGreaterThan(startDist + 1.0);
  });

  it('素手のBOTは近くにプレイヤーがいて逃げられる車が近くにある場合、車で逃げる事ができる', () => {
    const world = makeWorld();
    const bot = world.addPlayer('bot1', 'Bot-1', true);
    const threat = world.addPlayer('p1', 'Alice', false);
    threat.x = bot.x + 7;
    threat.y = bot.y;
    world.pickups.length = 0;

    // BOT のすぐ西側 (-X, 2m) に空き車両を配置（逃走方向）
    const car = world.spawnVehicle('sports', bot.x - 2.0, bot.y, Math.PI);
    car.isNpc = false;

    for (let i = 0; i < 60; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }
    expect(bot.vehicleId).toBe(car.id);
    expect(Math.hypot(threat.x - bot.x, threat.y - bot.y)).toBeGreaterThan(10);
  });

  it('武器所有BOTは一番近いプレイヤー(BOT含む)2名からランダム選定して向かい、3番目以降の遠いプレイヤーは選ばない', () => {
    const world = makeWorld();
    const bot = world.addPlayer('bot1', 'Bot-1', true);
    bot.weapons.push({ id: 'smg', ammo: 50 });
    bot.activeWeaponIndex = 1;

    const near1 = world.addPlayer('p1', 'Near1', false);
    const near2 = world.addPlayer('bot2', 'NearBot2', true);
    const far3 = world.addPlayer('p3', 'Far3', false);

    near1.x = bot.x + 10;
    near1.y = bot.y;
    near2.x = bot.x;
    near2.y = bot.y + 14;
    far3.x = bot.x - 50;
    far3.y = bot.y;

    const pickedIds = new Set<string>();
    for (let trial = 0; trial < 20; trial++) {
      bot.botTargetId = null;
      bot.botTargetTimer = 0;
      world.step(1 / 60);
      if (bot.botTargetId) pickedIds.add(bot.botTargetId);
    }

    expect(pickedIds.has(far3.id)).toBe(false);
    expect(pickedIds.has(near1.id) || pickedIds.has(near2.id)).toBe(true);
  });

  it('武器所有BOTはターゲットまで距離があるときは一番近い車に乗車して車で向かう', () => {
    const world = makeWorld();
    const bot = world.addPlayer('bot1', 'Bot-1', true);
    bot.weapons.push({ id: 'pistol', ammo: 30 });
    bot.activeWeaponIndex = 1;

    const target = world.addPlayer('p1', 'Target', false);
    target.x = bot.x + 55;
    target.y = bot.y;

    // すぐ近くに空き車両を配置
    const car = world.spawnVehicle('sedan', bot.x + 2.2, bot.y, 0);
    car.isNpc = false;
    const startX = bot.x;

    for (let i = 0; i < 60; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }

    expect(bot.vehicleId).toBe(car.id);
    expect(bot.x).toBeGreaterThan(startX + 4.0);
  });

  it('車両に乗っているBOTは武器の有無にかかわらず、まず他のプレイヤーを轢き殺そうと向かう', () => {
    const world = makeWorld();
    const bot = world.addPlayer('bot1', 'Bot-1', true);
    const target = world.addPlayer('p1', 'Target', false);
    target.x = bot.x + 12;
    target.y = bot.y;

    const car = world.spawnVehicle('sedan', bot.x, bot.y, 0);
    car.isNpc = false;
    car.driverId = bot.id;
    bot.vehicleId = car.id;

    // 1秒間は降車せず、ターゲット方向(+X)へ車で突っ込んで轢き殺そうとすること
    for (let i = 0; i < 60; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
    }

    expect(bot.vehicleId).toBe(car.id);
    expect(car.vx).toBeGreaterThan(2.0);
  });

  it('車両に乗っている武器所有BOTは、轢き殺しを試みた後に降りて武器攻撃か轢き殺し継続をランダム選定する', () => {
    let sawExitAttack = false;
    let sawContinueRam = false;

    for (let trial = 0; trial < 30; trial++) {
      const world = makeWorld();
      const bot = world.addPlayer('bot1', 'Bot-1', true);
      bot.weapons.push({ id: 'smg', ammo: 50 });
      bot.activeWeaponIndex = 1;

      const target = world.addPlayer('p1', 'Target', false);
      target.invulnTimer = 0;
      target.x = bot.x + 12;
      target.y = bot.y;

      const car = world.spawnVehicle('sedan', bot.x, bot.y, 0);
      car.isNpc = false;
      car.driverId = bot.id;
      bot.vehicleId = car.id;
      bot.botTargetId = target.id;
      bot.botTargetTimer = 10.0;
      bot.botVehiclePhase = 'ram';
      // すでに接近して轢き殺しを試みた直後のタイミングを再現
      bot.botVehicleDecisionTimer = 0.05;

      for (let i = 0; i < 10; i++) {
        world.applyInput('p1', { seq: i + 1, moveX: 0, moveY: 0, aimAngle: 0, actions: 0 });
        world.step(1 / 60);
      }

      if (bot.vehicleId === null) {
        sawExitAttack = true;
      } else if (bot.botVehiclePhase === 'ram') {
        sawContinueRam = true;
      }
      if (sawExitAttack && sawContinueRam) break;
    }

    expect(sawExitAttack).toBe(true);
    expect(sawContinueRam).toBe(true);
  });
});
