import { describe, expect, it, vi } from 'vitest';
import { BotAiController } from '../../../../../src/game-app/game/systems/bot/BotAiController';
import { InputAction } from '../../../../../src/game-app/input/InputManager';
import { botParts } from '../../../../helpers/game/botParts';
import { CROSS_CENTER as C, crossRoads, makeRoadGraphWorld } from '../../../../helpers/world/roadGraphWorld';

/**
 * テスト用プレイヤーを指定座標へ配置して生成する
 * @param world ワールド状態
 * @param id プレイヤーID
 * @param name 表示名
 * @param x X座標
 * @param y Y座標
 * @param isBot Botフラグ
 * @returns 生成されたプレイヤーエンティティ
 */
function spawnTestPlayer(
  world: ReturnType<typeof makeRoadGraphWorld>['world'],
  id: string,
  name: string,
  x: number,
  y: number,
  isBot: boolean,
) {
  const p = world.addPlayer(id, name, isBot);
  p.x = x;
  p.y = y;
  p.z = 0;
  p.invulnTimer = 0;
  return p;
}

describe('Bot AI の警察脅威認識と近接敵対応', () => {
  it('手配中で至近に視線の通る警官 NPC がいると、遠くの敵プレイヤーより警官へ発砲・カイトする', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const bot = spawnTestPlayer(world, 'bot_1', 'Bot-1', C, C, true);
    bot.wantedLevel = 2;
    bot.weapons = [{ id: 'smg', ammo: 30 }];
    bot.activeWeaponIndex = 0;

    // 遠い他プレイヤー（40m 先）
    spawnTestPlayer(world, 'p_far', 'Far', C + 40, C, false);
    // 至近（6m 北）に警官 NPC（反応距離 8m 以内）
    const cop = world.npcManager.spawnPedestrian('cop', C, C - 6, undefined, 'pistol');
    cop.state = 'arrest';
    cop.targetId = bot.id;

    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const ai = new BotAiController(world);
    const input = ai.computeBotInput(bot, 1 / 60);

    expect(input.actions & InputAction.FIRE).toBeTruthy();
    // 照準が北（-PI/2 = 警官側）を向いている
    expect(Math.cos(input.aimAngle - -Math.PI / 2)).toBeGreaterThan(0.85);
  });

  it('HP 40% 以下でも目の前 (12m 以内) に射線の通る敵プレイヤーがいれば回復探索より射撃を優先する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const bot = spawnTestPlayer(world, 'bot_1', 'Bot-1', C, C, true);
    bot.hp = 30;
    bot.weapons = [{ id: 'smg', ammo: 30 }];
    bot.activeWeaponIndex = 0;

    // 目の前（8m 東）に敵プレイヤー
    spawnTestPlayer(world, 'p_near', 'Near', C + 8, C, false);
    // 反対側（西 10m）に回復ピックアップ
    world.pickups.push({
      id: 'heal_1',
      kind: 'health',
      x: C - 10,
      y: C,
      respawnTimer: 0,
    });

    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const ai = new BotAiController(world);
    const input = ai.computeBotInput(bot, 1 / 60);

    expect(input.actions & InputAction.FIRE).toBeTruthy();
    expect(Math.cos(input.aimAngle - 0)).toBeGreaterThan(0.85);
  });

  it('ターゲットロック中でも大幅に近く視認できる別プレイヤーがいればターゲットを切り替える', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const bot = spawnTestPlayer(world, 'bot_1', 'Bot-1', C, C, true);
    bot.weapons = [{ id: 'smg', ammo: 30 }];
    bot.activeWeaponIndex = 0;
    const far = spawnTestPlayer(world, 'p_far', 'Far', C + 30, C, false);
    spawnTestPlayer(world, 'p_near', 'Near', C, C + 6, false);

    // 遠い相手を 4 秒間ロック中の状態
    bot.botTargetId = far.id;
    bot.botTargetTimer = 3.5;

    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const ai = new BotAiController(world);
    const input = ai.computeBotInput(bot, 1 / 60);

    expect(bot.botTargetId).toBe('p_near');
    expect(input.actions & InputAction.FIRE).toBeTruthy();
    expect(Math.cos(input.aimAngle - Math.PI / 2)).toBeGreaterThan(0.85);
  });

  it('A* の途中経由点があっても射線 (hasShotLine) が通って 10m 以内なら射撃する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const bot = spawnTestPlayer(world, 'bot_1', 'Bot-1', C, C, true);
    bot.weapons = [{ id: 'smg', ammo: 30 }];
    bot.activeWeaponIndex = 0;
    spawnTestPlayer(world, 'p_mid', 'Mid', C + 9, C, false);

    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const ai = new BotAiController(world);
    // A* 経由点が途中に残っている状態を強制再現
    const anyAi = botParts<{
      pathCache: Map<string, unknown>;
    }>(ai);
    anyAi.pathCache.set(bot.id, {
      targetId: 'p_mid',
      goalX: C + 9,
      goalY: C,
      waypoints: [{ x: C + 3, y: C + 2 }],
      waypointIndex: 0,
      repathTimer: 1.0,
      minCooldown: 0.5,
      inVehicle: false,
    });

    const input = ai.computeBotInput(bot, 1 / 60);
    expect(input.actions & InputAction.FIRE).toBeTruthy();
  });

  it('射線が通る他プレイヤーが 12m 以内にいる場合、より近い警官 NPC がいても他プレイヤーへの攻撃を優先する', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    const bot = spawnTestPlayer(world, 'bot_1', 'Bot-1', C, C, true);
    bot.wantedLevel = 2;
    bot.weapons = [{ id: 'smg', ammo: 30 }];
    bot.activeWeaponIndex = 0;

    // 10m 東に他プレイヤー
    spawnTestPlayer(world, 'p_near', 'Near', C + 10, C, false);
    // 5m 北に警官 NPC
    const cop = world.npcManager.spawnPedestrian('cop', C, C - 5, undefined, 'pistol');
    cop.state = 'arrest';
    cop.targetId = bot.id;

    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const ai = new BotAiController(world);
    const input = ai.computeBotInput(bot, 1 / 60);

    expect(input.actions & InputAction.FIRE).toBeTruthy();
    // 照準が東（0 = 他プレイヤー側）を向いている
    expect(Math.cos(input.aimAngle - 0)).toBeGreaterThan(0.85);
  });

  it('type1 操作で警官 NPC を撃つときは、後ろ向きに歩きながら撃たずその場で照準方向へ撃つ', () => {
    const { world } = makeRoadGraphWorld(crossRoads(true));
    world.controlPreset = 'type1';
    const bot = spawnTestPlayer(world, 'bot_1', 'Bot-1', C, C, true);
    bot.wantedLevel = 2;
    bot.angle = Math.PI / 2; // 警官の真逆（逃走方向）を向いている状態
    bot.weapons = [{ id: 'smg', ammo: 30 }];
    bot.activeWeaponIndex = 0;

    // 遠い他プレイヤー（40m 先）
    spawnTestPlayer(world, 'p_far', 'Far', C + 40, C, false);
    // 至近（6m 北）に警官 NPC（反応距離 8m 以内）
    const cop = world.npcManager.spawnPedestrian('cop', C, C - 6, undefined, 'pistol');
    cop.state = 'arrest';
    cop.targetId = bot.id;

    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    const ai = new BotAiController(world);
    const input = ai.computeBotInput(bot, 1 / 60);

    expect(input.actions & InputAction.FIRE).toBeTruthy();
    expect(Math.cos(input.aimAngle - -Math.PI / 2)).toBeGreaterThan(0.85);
    // type1 で警官射撃中は後ろ向き前進 (moveY === -1) せずその場で照準を向く
    expect(input.moveY).toBe(0);
  });
});
