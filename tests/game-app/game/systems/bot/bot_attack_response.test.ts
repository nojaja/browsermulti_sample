import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GameMode } from '../../../../../src/game-app/game/rules/GameRules';
import { BotAiController } from '../../../../../src/game-app/game/systems/bot/BotAiController';
import { attackResponseGoal, evaluateFlee, FLEE_RULES } from '../../../../../src/game-app/game/systems/bot/BotGoalStack';
import { BotScoreStrategist } from '../../../../../src/game-app/game/systems/bot/BotScoreStrategist';
import { STANDARD_BOT_PERSONALITY } from '../../../../../src/game-app/game/systems/bot/BotScoreStrategy';
import { botParts } from '../../../../helpers/game/botParts';
import { CROSS_CENTER as C, crossRoads, makeRoadGraphWorld } from '../../../../helpers/world/roadGraphWorld';

type TestWorld = ReturnType<typeof makeRoadGraphWorld>['world'];

/** 1 フレームの経過時間 */
const DT = 1 / 60;

/**
 * テスト用プレイヤーを配置する
 * @param world ワールド
 * @param id ID
 * @param x X
 * @param y Y
 * @param isBot Bot か
 * @returns プレイヤー
 */
function spawnAt(world: TestWorld, id: string, x: number, y: number, isBot = false) {
  const p = world.addPlayer(id, id, isBot);
  p.x = x;
  p.y = y;
  p.z = 0;
  p.invulnTimer = 0;
  return p;
}

/**
 * 指定モードのワールドと、標準の性格（イレギュラーなし）のストラテジストを作る
 * @param mode 試合モード
 * @returns ワールド・ストラテジスト
 */
function setup(mode: GameMode = 'points') {
  const { world } = makeRoadGraphWorld(crossRoads(false));
  (world.rules.config as { mode: GameMode }).mode = mode;
  vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
  vi.spyOn(BotScoreStrategist.prototype, 'personalityOf').mockReturnValue({
    ...STANDARD_BOT_PERSONALITY,
    irregularChance: 0,
  });
  return { world, strategist: new BotScoreStrategist(world) };
}

/**
 * Bot から見た生存中の相手（距離付き・近い順）
 * @param world ワールド
 * @param bot Bot
 * @param bot.id Bot の ID
 * @param bot.x Bot の X
 * @param bot.y Bot の Y
 * @returns 相手
 */
function othersOf(world: TestWorld, bot: { id: string; x: number; y: number }) {
  return [...world.players.values()]
    .filter((p) => p.id !== bot.id && p.alive)
    .map((player) => ({ player, dist: Math.hypot(player.x - bot.x, player.y - bot.y) }))
    .sort((a, b) => a.dist - b.dist);
}

afterEach(() => vi.restoreAllMocks());

describe('被弾時の第一目標の規則（game_rules_and_master_data §5.2 4.）', () => {
  it('武器があれば攻撃者への反撃、無ければ攻撃者からの逃走', () => {
    expect(attackResponseGoal('a', true)).toEqual({ kind: 'retaliate', targetId: 'a' });
    expect(attackResponseGoal('a', false)).toEqual({ kind: 'flee', targetId: 'a', sinceAttackSec: 0 });
  });

  it('逃走は相手の死亡・十分に離れた・時間切れで完了し、武器を手に入れたら終える', () => {
    const base = { attackerPresent: true, dist: 20, sinceAttackSec: 1, hasWeapon: false };
    expect(evaluateFlee(base)).toBe('continue');
    expect(evaluateFlee({ ...base, attackerPresent: false })).toBe('success');
    expect(evaluateFlee({ ...base, dist: FLEE_RULES.safeDist, sinceAttackSec: FLEE_RULES.safeSec })).toBe('success');
    expect(evaluateFlee({ ...base, dist: FLEE_RULES.safeDist, sinceAttackSec: FLEE_RULES.safeSec - 0.1 })).toBe(
      'continue',
    );
    expect(evaluateFlee({ ...base, sinceAttackSec: FLEE_RULES.timeoutSec })).toBe('success');
    expect(evaluateFlee({ ...base, hasWeapon: true })).toBe('fail');
  });
});

describe('被弾の記録', () => {
  it('他プレイヤーからのダメージで攻撃された回数と攻撃者を記録し、NPC・環境のダメージでは記録しない', () => {
    const { world } = setup();
    const bot = spawnAt(world, 'bot', C - 40, C, true);
    const enemy = spawnAt(world, 'enemy', C - 20, C);
    world.damagePlayer(bot.id, 5, enemy.id);
    expect(bot.attackedSeq).toBe(1);
    expect(bot.lastAttackedBy).toBe('enemy');
    world.damagePlayer(bot.id, 5, null);
    world.damagePlayer(bot.id, 5, 'npc_cop_1');
    expect(bot.attackedSeq).toBe(1);
  });

  it('乗車中に車両がダメージを肩代わりしても、攻撃されたとして記録する', () => {
    const { world } = setup();
    const bot = spawnAt(world, 'bot', C - 40, C, true);
    const car = world.spawnVehicle('taxi' as never, bot.x, bot.y, 0);
    bot.vehicleId = car.id;
    car.driverId = bot.id;
    spawnAt(world, 'enemy', C - 20, C);
    world.damagePlayer(bot.id, 5, 'enemy');
    expect(bot.attackedSeq).toBe(1);
  });
});

describe('被弾時の第一目標（BotScoreStrategist）', () => {
  it('武器があれば、ミッション中でも攻撃者への反撃を先頭に積み、狙われていても反撃を続ける', () => {
    const { world, strategist } = setup();
    const bot = spawnAt(world, 'bot', C - 100, C, true);
    bot.weapons = [{ id: 'pistol', ammo: 50 }];
    const attacker = spawnAt(world, 'attacker', C + 100, C);
    const near = spawnAt(world, 'near', C - 90, C);
    expect(strategist.resolve(bot, othersOf(world, bot), true, DT).kind).toBe('default'); // near が至近

    near.x = C + 150;
    expect(strategist.resolve(bot, othersOf(world, bot), true, DT).kind).toBe('mission');
    near.x = C - 90;
    world.damagePlayer(bot.id, 5, attacker.id);
    expect(strategist.resolve(bot, othersOf(world, bot), true, DT)).toEqual({
      kind: 'retaliate',
      targetId: 'attacker',
    });
    expect(strategist.goalsOf(bot.id).map((g) => g.kind)).toEqual(['mission', 'retaliate']);

    attacker.alive = false;
    near.x = C + 150;
    expect(strategist.resolve(bot, othersOf(world, bot), true, DT).kind).toBe('mission');
  });

  it('武器が無ければ攻撃者からの逃走を積み、十分に離れて時間がたったら元の目的に戻る', () => {
    const { world, strategist } = setup();
    const bot = spawnAt(world, 'bot', C - 100, C, true);
    const attacker = spawnAt(world, 'attacker', C - 80, C);
    world.damagePlayer(bot.id, 5, attacker.id);
    expect(strategist.resolve(bot, othersOf(world, bot), false, DT)).toEqual({ kind: 'flee', targetId: 'attacker' });

    attacker.x = C + 100;
    strategist.resolve(bot, othersOf(world, bot), false, FLEE_RULES.safeSec);
    expect(strategist.resolve(bot, othersOf(world, bot), false, DT).kind).toBe('mission');
  });

  it('逃走中に同じ相手から再び攻撃されたら、経過時間を 0 に戻す', () => {
    const { world, strategist } = setup();
    const bot = spawnAt(world, 'bot', C - 100, C, true);
    const attacker = spawnAt(world, 'attacker', C - 80, C);
    world.damagePlayer(bot.id, 5, attacker.id);
    strategist.resolve(bot, othersOf(world, bot), false, DT);
    strategist.resolve(bot, othersOf(world, bot), false, FLEE_RULES.timeoutSec - 1);
    world.damagePlayer(bot.id, 5, attacker.id);
    strategist.resolve(bot, othersOf(world, bot), false, DT);
    expect(strategist.resolve(bot, othersOf(world, bot), false, 2).kind).toBe('flee');
  });

  it('逃げ込んだ車両の正面に攻撃者がいれば轢き殺しに行き、攻撃者以外は轢きに行かない', () => {
    const { world, strategist } = setup();
    const bot = spawnAt(world, 'bot', C - 100, C + 3, true);
    const car = world.spawnVehicle('taxi' as never, bot.x, bot.y, 0);
    car.driverId = bot.id;
    bot.vehicleId = car.id;
    const attacker = spawnAt(world, 'attacker', bot.x - 15, bot.y);
    spawnAt(world, 'walker', bot.x + 20, bot.y + 1);
    world.damagePlayer(bot.id, 5, attacker.id);
    expect(strategist.resolve(bot, othersOf(world, bot), false, DT).kind).toBe('flee');

    attacker.x = bot.x + 15;
    expect(strategist.resolve(bot, othersOf(world, bot), false, DT)).toEqual({
      kind: 'run_over',
      targetId: 'attacker',
    });
  });

  it('スコア戦以外でも攻撃されたら反撃し、攻撃されていなければ従来どおり', () => {
    const { world, strategist } = setup('frag');
    const bot = spawnAt(world, 'bot', C - 100, C, true);
    bot.weapons = [{ id: 'pistol', ammo: 50 }];
    const attacker = spawnAt(world, 'attacker', C + 100, C);
    spawnAt(world, 'near', C - 90, C);
    expect(strategist.resolve(bot, othersOf(world, bot), true, DT).kind).toBe('default');
    world.damagePlayer(bot.id, 5, attacker.id);
    expect(strategist.resolve(bot, othersOf(world, bot), true, DT)).toEqual({
      kind: 'retaliate',
      targetId: 'attacker',
    });
  });
});

/** 経路キャッシュの参照（テスト用） */
interface PathCacheView {
  pathCache: Map<string, { targetId: string }>;
}

describe('被弾時の第一目標（BotAiController）', () => {
  it('武装 Bot は近くの別の相手より、攻撃してきた相手を攻撃対象にする', () => {
    const { world } = setup('frag');
    const bot = spawnAt(world, 'bot', C - 40, C + 3, true);
    bot.weapons = [{ id: 'pistol', ammo: 50 }];
    spawnAt(world, 'near', C - 30, C + 3);
    const attacker = spawnAt(world, 'attacker', C + 60, C + 3);
    const ai = new BotAiController(world);
    world.damagePlayer(bot.id, 5, attacker.id);

    ai.computeBotInput(bot, DT);

    expect(bot.botTargetId).toBe('attacker');
  });

  it('素手の Bot は攻撃されたら近くの車両へ逃げ込む', () => {
    const { world } = setup();
    const bot = spawnAt(world, 'bot', C - 40, C + 3, true);
    const attacker = spawnAt(world, 'attacker', C - 55, C + 3);
    const car = world.spawnVehicle('taxi' as never, C - 25, C + 3, 0);
    const ai = new BotAiController(world);
    world.damagePlayer(bot.id, 5, attacker.id);

    ai.computeBotInput(bot, DT);

    expect(botParts<PathCacheView>(ai).pathCache.get(bot.id)?.targetId).toBe(car.id);
  });

  it('素手の Bot は近くに車両が無ければ攻撃者と反対方向へ走る', () => {
    const { world } = setup();
    const bot = spawnAt(world, 'bot', C - 40, C + 3, true);
    const attacker = spawnAt(world, 'attacker', C - 55, C + 3);
    const ai = new BotAiController(world);
    world.damagePlayer(bot.id, 5, attacker.id);

    const input = ai.computeBotInput(bot, DT);

    // 逃走は進む向きと向く向きが同じ（aimAngle）。攻撃者と反対側（±60° 以内）へ向かう
    const awayAngle = Math.atan2(bot.y - attacker.y, bot.x - attacker.x);
    expect(Math.cos(input.aimAngle - awayAngle)).toBeGreaterThan(0.5);
  });
});
