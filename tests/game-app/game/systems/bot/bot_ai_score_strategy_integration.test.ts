import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GameMode } from '../../../../../src/game-app/game/rules/GameRules';
import { BotAiController } from '../../../../../src/game-app/game/systems/bot/BotAiController';
import { BotScoreStrategist } from '../../../../../src/game-app/game/systems/bot/BotScoreStrategist';
import { STANDARD_BOT_PERSONALITY } from '../../../../../src/game-app/game/systems/bot/BotScoreStrategy';
import { InputAction } from '../../../../../src/game-app/input/InputManager';
import { botPartOwner, botParts } from '../../../../helpers/game/botParts';
import { CROSS_CENTER as C, crossRoads, makeRoadGraphWorld } from '../../../../helpers/world/roadGraphWorld';

type TestWorld = ReturnType<typeof makeRoadGraphWorld>['world'];

/**
 * テスト用プレイヤーを配置する
 * @param world ワールド
 * @param id ID
 * @param x X
 * @param y Y
 * @param isBot Bot か
 * @returns プレイヤー
 */
function spawnAt(world: TestWorld, id: string, x: number, y: number, isBot: boolean) {
  const p = world.addPlayer(id, id, isBot);
  p.x = x;
  p.y = y;
  p.z = 0;
  p.invulnTimer = 0;
  return p;
}

/**
 * スコア戦のワールドを作る（標準の性格・イレギュラーなし）
 * @param mode 試合モード
 * @returns ワールド
 */
function setupWorld(mode: GameMode = 'points'): TestWorld {
  const { world } = makeRoadGraphWorld(crossRoads(true));
  (world.rules.config as { mode: GameMode }).mode = mode;
  vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
  vi.spyOn(BotScoreStrategist.prototype, 'personalityOf').mockReturnValue({
    ...STANDARD_BOT_PERSONALITY,
    irregularChance: 0,
  });
  return world;
}

/** ミッション経路の識別子を持つ経路キャッシュの型 */
interface PathCacheView {
  pathCache: Map<string, { targetId: string }>;
  pickStickyMissionVehicle: (bot: unknown) => { id: string } | null;
}

afterEach(() => vi.restoreAllMocks());

describe('スコア戦の Bot の行動選択（game_rules_and_master_data §5.2）', () => {
  it('徒歩・武装で狙われていなければ、狙える高点数プレイヤーを攻撃対象にしてミッション車両を探さない', () => {
    const world = setupWorld();
    const bot = spawnAt(world, 'bot_1', C - 40, C + 3, true);
    bot.weapons = [{ id: 'pistol', ammo: 50 }];
    const rich = spawnAt(world, 'rich', C + 60, C + 3, false);
    rich.score = 3000;
    const ai = new BotAiController(world);
    const seek = vi.spyOn(botPartOwner<PathCacheView>(ai, 'pickStickyMissionVehicle'), 'pickStickyMissionVehicle');

    ai.computeBotInput(bot, 1 / 60);

    expect(bot.botTargetId).toBe('rich');
    expect(seek).not.toHaveBeenCalled();
  });

  it('点数を持つプレイヤーが少なければ目的地ミッション（ミッション車両の確保）を優先する', () => {
    const world = setupWorld();
    const bot = spawnAt(world, 'bot_1', C - 40, C + 3, true);
    bot.weapons = [{ id: 'pistol', ammo: 50 }];
    spawnAt(world, 'p1', C + 60, C + 3, false);
    spawnAt(world, 'p2', C + 70, C + 3, false);
    spawnAt(world, 'p3', C + 80, C + 3, false).score = 3000;
    const ai = new BotAiController(world);
    const seek = vi.spyOn(botPartOwner<PathCacheView>(ai, 'pickStickyMissionVehicle'), 'pickStickyMissionVehicle');

    ai.computeBotInput(bot, 1 / 60);

    expect(seek).toHaveBeenCalled();
  });

  it('乗車中に狩りを選ぶと、ミッション目的地ではなく相手へ向かう', () => {
    const world = setupWorld();
    const bot = spawnAt(world, 'bot_1', C - 40, C + 3, true);
    bot.weapons = [{ id: 'pistol', ammo: 50 }];
    const car = world.spawnVehicle('taxi' as never, C - 40, C + 3, 0);
    bot.vehicleId = car.id;
    car.driverId = bot.id;
    vi.spyOn(world.vehicleMissions, 'getMissionSummaryForVehicle').mockReturnValue({
      mode: 'taxi',
      phase: 'driving',
      hasDestination: true,
      destX: C - 3,
      destY: C + 100,
    });
    spawnAt(world, 'rich', C + 60, C + 3, false).score = 3000;
    const ai = new BotAiController(world);

    ai.computeBotInput(bot, 1 / 60);

    const cache = botParts<PathCacheView>(ai).pathCache.get(bot.id);
    expect(cache?.targetId.startsWith('mission_') ?? false).toBe(false);
    expect(bot.botTargetId).toBe('rich');
  });

  it('乗車中に進行方向へ徒歩のプレイヤーがいれば、ミッションを中断して轢きに行き、降車もしない', () => {
    const world = setupWorld();
    const bot = spawnAt(world, 'bot_1', C - 60, C + 3, true);
    bot.weapons = [{ id: 'pistol', ammo: 50 }];
    const car = world.spawnVehicle('taxi' as never, bot.x, bot.y, 0);
    bot.vehicleId = car.id;
    car.driverId = bot.id;
    vi.spyOn(world.vehicleMissions, 'getMissionSummaryForVehicle').mockReturnValue({
      mode: 'delivery',
      phase: 'driving',
      hasDestination: true,
      destX: C - 3,
      destY: C + 100,
    });
    spawnAt(world, 'walker', bot.x + 18, bot.y, false);
    const ai = new BotAiController(world);

    const input = ai.computeBotInput(bot, 1 / 60);

    const cache = botParts<PathCacheView>(ai).pathCache.get(bot.id);
    expect(cache?.targetId).toBe('walker');
    expect(bot.botTargetId).toBe('walker');
    expect(input.actions & InputAction.ENTER_EXIT).toBe(0);
  });

  it('スコア戦以外（Frag）では従来どおり', () => {
    const world = setupWorld('frag');
    const bot = spawnAt(world, 'bot_1', C - 40, C + 3, true);
    bot.weapons = [{ id: 'pistol', ammo: 50 }];
    spawnAt(world, 'rich', C + 60, C + 3, false).score = 3000;
    const ai = new BotAiController(world);
    const seek = vi.spyOn(botPartOwner<PathCacheView>(ai, 'pickStickyMissionVehicle'), 'pickStickyMissionVehicle');
    ai.computeBotInput(bot, 1 / 60);
    expect(seek).toHaveBeenCalled();
  });

  it('倒された Bot は倒した相手を覚える（復讐の癖に使う）', () => {
    const world = setupWorld();
    const bot = spawnAt(world, 'bot_1', C - 40, C + 3, true);
    const killer = spawnAt(world, 'killer', C + 60, C + 3, false);
    world.damagePlayer(bot.id, 999, killer.id, 'weapon' as never);
    expect(bot.lastKilledBy).toBe('killer');
  });
});

describe('ミッション中の PK への切り替え基準（game_rules_and_master_data §5.2 4.）', () => {
  /**
   * ミッションを先頭に積んだ Bot と、100m 先の相手を用意する
   * @returns ワールド・ストラテジスト・Bot・相手
   */
  function setupMissionBot() {
    const world = setupWorld();
    const strategist = new BotScoreStrategist(world);
    const bot = spawnAt(world, 'bot_1', C - 50, C + 3, true);
    bot.weapons = [{ id: 'pistol', ammo: 50 }];
    const rival = spawnAt(world, 'rival', C + 50, C + 3, false);
    /**
     * 生存中の相手（距離付き）
     * @returns 相手
     */
    const others = () => [{ player: rival, dist: Math.hypot(rival.x - bot.x, rival.y - bot.y) }];
    // 点数を持つ相手がいないうちはミッションを積む
    expect(strategist.resolve(bot, others(), true, 1 / 60)).toEqual({ kind: 'mission' });
    return { strategist, bot, rival, others };
  }

  it('見直しで PK を選んでも、期待報酬が基準の 2 倍未満で遠ければミッションを続ける', () => {
    const { strategist, bot, rival, others } = setupMissionBot();
    rival.score = 1500; // 期待報酬 750（標準の基準 500 以上・2 倍の 1000 未満）
    expect(strategist.resolve(bot, others(), true, 5)).toEqual({ kind: 'mission' });
    expect(strategist.goalsOf(bot.id).map((g) => g.kind)).toEqual(['mission']);
  });

  it('期待報酬が基準の 2 倍以上なら PK をミッションの上に積む', () => {
    const { strategist, bot, rival, others } = setupMissionBot();
    rival.score = 3000; // 期待報酬 1500
    expect(strategist.resolve(bot, others(), true, 5)).toEqual({ kind: 'hunt', targetId: 'rival' });
    expect(strategist.goalsOf(bot.id).map((g) => g.kind)).toEqual(['mission', 'hunt']);
  });

  it('期待報酬が足りなくても相手が進行方向の 30m 以内なら PK に切り替える', () => {
    const { strategist, bot, rival, others } = setupMissionBot();
    rival.score = 1500;
    bot.angle = 0;
    rival.x = bot.x + 28;
    expect(strategist.resolve(bot, others(), true, 5)).toEqual({ kind: 'hunt', targetId: 'rival' });
  });

  it('30m 以内でも進行方向の外（後ろ）ならミッションを続ける', () => {
    const { strategist, bot, rival, others } = setupMissionBot();
    rival.score = 1500;
    bot.angle = Math.PI;
    rival.x = bot.x + 28;
    expect(strategist.resolve(bot, others(), true, 5)).toEqual({ kind: 'mission' });
  });
});
