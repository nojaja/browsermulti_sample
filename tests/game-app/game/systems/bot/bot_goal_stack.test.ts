import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GameMode } from '../../../../../src/game-app/game/rules/GameRules';
import {
  type BotGoal,
  evaluateHunt,
  evaluateRunOver,
  MAX_GOAL_STACK_DEPTH,
  pickRunOverTarget,
  pushGoal,
  RUN_OVER_RULES,
  type RunOverCandidate,
  type RunOverState,
  topGoal,
} from '../../../../../src/game-app/game/systems/bot/BotGoalStack';
import { BotScoreStrategist } from '../../../../../src/game-app/game/systems/bot/BotScoreStrategist';
import { STANDARD_BOT_PERSONALITY } from '../../../../../src/game-app/game/systems/bot/BotScoreStrategy';
import { CROSS_CENTER as C, crossRoads, makeRoadGraphWorld } from '../../../../helpers/world/roadGraphWorld';

type TestWorld = ReturnType<typeof makeRoadGraphWorld>['world'];

/**
 * 轢き殺しの候補を作る（車両は +X 向き。dx, dy は相手 − 車両）
 * @param id ID
 * @param dx X 差
 * @param dy Y 差
 * @param extra 追加項目
 * @returns 候補
 */
function cand(id: string, dx: number, dy: number, extra: Partial<RunOverCandidate> = {}): RunOverCandidate {
  return { id, dx, dy, heightDiff: 0, onFoot: true, alive: true, drivable: true, ...extra };
}

/**
 * 轢き殺しの経過状態を作る（車両は +X 向き）
 * @param extra 追加項目
 * @returns 状態
 */
function runState(extra: Partial<RunOverState> = {}): RunOverState {
  return {
    headingRad: 0,
    dx: 20,
    dy: 0,
    heightDiff: 0,
    targetAlive: true,
    targetOnFoot: true,
    inVehicle: true,
    targetDrivable: true,
    elapsedSec: 1,
    ...extra,
  };
}

describe('目的スタックの規則（game_rules_and_master_data §5.2 4.）', () => {
  it('後から積んだ目的が先頭になり、同じ目的は先頭へ移る', () => {
    const stack: BotGoal[] = [];
    pushGoal(stack, { kind: 'mission', deliveredBaseline: 0 });
    pushGoal(stack, { kind: 'hunt', targetId: 'a' });
    expect(topGoal(stack)).toEqual({ kind: 'hunt', targetId: 'a' });
    pushGoal(stack, { kind: 'mission', deliveredBaseline: 3 });
    expect(stack.map((g) => g.kind)).toEqual(['hunt', 'mission']);
    // 先に積んだ同じ目的（配達数の基準を含む）を残して先頭へ移す
    expect(topGoal(stack)).toEqual({ kind: 'mission', deliveredBaseline: 0 });
  });

  it(`最大 ${MAX_GOAL_STACK_DEPTH} 件で、あふれたら最も古い目的を捨てる`, () => {
    const stack: BotGoal[] = [];
    for (let i = 0; i < MAX_GOAL_STACK_DEPTH + 2; i++) pushGoal(stack, { kind: 'hunt', targetId: `t${i}` });
    expect(stack).toHaveLength(MAX_GOAL_STACK_DEPTH);
    expect(stack[0]).toEqual({ kind: 'hunt', targetId: 't2' });
    expect(topGoal([])).toBeNull();
  });

  it('狩りは相手の死亡・退出で完了、遠ざかる・武器を失うと失敗', () => {
    expect(evaluateHunt({ targetPresent: true, dist: 100, maxDist: 400, hasWeapon: true })).toBe('continue');
    expect(evaluateHunt({ targetPresent: false, dist: 0, maxDist: 400, hasWeapon: true })).toBe('success');
    expect(evaluateHunt({ targetPresent: true, dist: 601, maxDist: 400, hasWeapon: true })).toBe('fail');
    expect(evaluateHunt({ targetPresent: true, dist: 100, maxDist: 400, hasWeapon: false })).toBe('fail');
  });
});

describe('轢き殺し（run_over）の開始と終了', () => {
  it('進行方向 ±30°・40m 以内・高低差 2.5m 以内の徒歩の相手のうち最も近い相手を選ぶ', () => {
    /**
     * クールダウン中の相手はいない
     * @returns 常に false
     */
    const none = (): boolean => false;
    expect(pickRunOverTarget(0, [cand('far', 30, 0), cand('near', 15, 3)], none)).toBe('near');
    expect(pickRunOverTarget(0, [cand('side', 10, 10)], none)).toBeNull(); // 45°
    expect(pickRunOverTarget(0, [cand('behind', -10, 0)], none)).toBeNull();
    expect(pickRunOverTarget(0, [cand('far', RUN_OVER_RULES.maxDist + 1, 0)], none)).toBeNull();
    expect(pickRunOverTarget(0, [cand('high', 10, 0, { heightDiff: 3 })], none)).toBeNull();
    expect(pickRunOverTarget(0, [cand('car', 10, 0, { onFoot: false })], none)).toBeNull();
    expect(pickRunOverTarget(0, [cand('dead', 10, 0, { alive: false })], none)).toBeNull();
    expect(pickRunOverTarget(0, [cand('inside', 10, 0, { drivable: false })], none)).toBeNull();
    expect(pickRunOverTarget(0, [cand('cool', 10, 0)], (id) => id === 'cool')).toBeNull();
    // 向きが変われば判定も回る（+Y 向き）
    expect(pickRunOverTarget(Math.PI / 2, [cand('north', 0, 20)], none)).toBe('north');
  });

  it('相手の死亡で完了、それ以外の続行条件を外れたら失敗', () => {
    expect(evaluateRunOver(runState())).toBe('continue');
    expect(evaluateRunOver(runState({ targetAlive: false }))).toBe('success');
    expect(evaluateRunOver(runState({ dx: -(RUN_OVER_RULES.passedBehindMeters + 0.5) }))).toBe('fail');
    expect(evaluateRunOver(runState({ dx: -1 }))).toBe('continue');
    expect(evaluateRunOver(runState({ targetDrivable: false }))).toBe('fail');
    expect(evaluateRunOver(runState({ heightDiff: 3 }))).toBe('fail');
    expect(evaluateRunOver(runState({ targetOnFoot: false }))).toBe('fail');
    expect(evaluateRunOver(runState({ inVehicle: false }))).toBe('fail');
    expect(evaluateRunOver(runState({ elapsedSec: RUN_OVER_RULES.timeoutSec + 0.1 }))).toBe('fail');
  });
});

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
  return p;
}

/**
 * スコア戦のワールドと、標準の性格（イレギュラーなし）のストラテジストを作る
 * @param mode 試合モード
 * @returns ワールド・ストラテジスト
 */
function setup(mode: GameMode = 'points') {
  const { world } = makeRoadGraphWorld(crossRoads(false));
  (world.rules.config as { mode: GameMode }).mode = mode;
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

/** 1 フレームの経過時間 */
const DT = 1 / 60;

afterEach(() => vi.restoreAllMocks());

describe('スコア戦の目的スタック（BotScoreStrategist）', () => {
  it('フリー行動（スタックが空）のときに目的を決めて積み、完了したら取り除いてフリーに戻る', () => {
    const { world, strategist } = setup();
    const bot = spawnAt(world, 'bot', C - 100, C, true);
    bot.weapons = [{ id: 'pistol', ammo: 50 }];
    const rich = spawnAt(world, 'rich', C + 100, C);
    rich.score = 3000;

    expect(strategist.resolve(bot, othersOf(world, bot), true, DT)).toEqual({ kind: 'hunt', targetId: 'rich' });
    expect(strategist.goalsOf(bot.id)).toEqual([{ kind: 'hunt', targetId: 'rich' }]);

    rich.alive = false;
    spawnAt(world, 'poor', C + 100, C + 50);
    // 狩りの完了で取り除かれ、フリー行動で次の目的（点数所有者がいないのでミッション）を積む
    expect(strategist.resolve(bot, othersOf(world, bot), true, DT).kind).toBe('mission');
    expect(strategist.goalsOf(bot.id).map((g) => g.kind)).toEqual(['mission']);
  });

  it('後から発生した目的（高点数プレイヤーの PK）が優先され、終わると元のミッションに戻る', () => {
    const { world, strategist } = setup();
    const bot = spawnAt(world, 'bot', C - 100, C, true);
    bot.weapons = [{ id: 'pistol', ammo: 50 }];
    const p = spawnAt(world, 'p', C + 100, C);
    expect(strategist.resolve(bot, othersOf(world, bot), true, DT).kind).toBe('mission');

    p.score = 3000;
    // 判断の見直し時刻まで進める
    strategist.resolve(bot, othersOf(world, bot), true, STANDARD_BOT_PERSONALITY.decisionIntervalSec);
    expect(strategist.goalsOf(bot.id).map((g) => g.kind)).toEqual(['mission', 'hunt']);

    p.alive = false;
    spawnAt(world, 'q', C + 100, C + 50);
    expect(strategist.resolve(bot, othersOf(world, bot), true, DT).kind).toBe('mission');
  });

  it('ミッションは配達が成立したら完了して取り除く', () => {
    const { world, strategist } = setup();
    const bot = spawnAt(world, 'bot', C - 100, C, true);
    spawnAt(world, 'p', C + 100, C);
    expect(strategist.resolve(bot, othersOf(world, bot), false, DT).kind).toBe('mission');
    bot.deliveredVehicleIds = new Set(['v1']);
    strategist.resolve(bot, othersOf(world, bot), false, DT);
    // 完了で一度空になり、フリー行動で新しいミッションを積み直す（配達数の基準が更新される）
    expect(strategist.goalsOf(bot.id)).toEqual([{ kind: 'mission', deliveredBaseline: 1 }]);
  });

  it('狙われている間は目的を保留して交戦に任せ、狙われなくなったら再開する', () => {
    const { world, strategist } = setup();
    const bot = spawnAt(world, 'bot', C - 100, C, true);
    const p = spawnAt(world, 'p', C + 100, C);
    strategist.resolve(bot, othersOf(world, bot), false, DT);
    p.x = bot.x + 10;
    expect(strategist.resolve(bot, othersOf(world, bot), false, DT).kind).toBe('default');
    expect(strategist.goalsOf(bot.id).map((g) => g.kind)).toEqual(['mission']);
    p.x = C + 100;
    expect(strategist.resolve(bot, othersOf(world, bot), false, DT).kind).toBe('mission');
  });

  /**
   * 乗車中の Bot（+X 向き）を用意し、遠くの相手でミッションを積んでおく
   * @param world ワールド
   * @param strategist ストラテジスト
   * @returns Bot
   */
  function driveBot(world: TestWorld, strategist: BotScoreStrategist) {
    const bot = spawnAt(world, 'bot', C - 100, C + 3, true);
    const car = world.spawnVehicle('taxi' as never, bot.x, bot.y, 0);
    car.driverId = bot.id;
    bot.vehicleId = car.id;
    bot.angle = 0;
    spawnAt(world, 'far', C + 140, C + 100);
    strategist.resolve(bot, othersOf(world, bot), false, DT);
    return bot;
  }

  it('乗車中、進行方向に徒歩の相手がいれば轢き殺しを積み（狙われていても続け）、通り過ぎたら失敗して元の目的に戻る', () => {
    const { world, strategist } = setup();
    const bot = driveBot(world, strategist);
    const walker = spawnAt(world, 'walker', bot.x + 20, bot.y);

    expect(strategist.resolve(bot, othersOf(world, bot), false, DT)).toEqual({
      kind: 'run_over',
      targetId: 'walker',
    });
    expect(strategist.goalsOf(bot.id).map((g) => g.kind)).toEqual(['mission', 'run_over']);

    walker.x = bot.x - 5;
    walker.y = bot.y + 1;
    expect(strategist.resolve(bot, othersOf(world, bot), false, DT).kind).not.toBe('run_over');
    expect(strategist.goalsOf(bot.id).map((g) => g.kind)).toEqual(['mission']);
  });

  it('相手が車の入れない場所へ逃げたら失敗し、しばらくは同じ相手を狙い直さない', () => {
    const { world, strategist } = setup();
    const bot = driveBot(world, strategist);
    const walker = spawnAt(world, 'walker', bot.x + 20, bot.y);
    expect(strategist.resolve(bot, othersOf(world, bot), false, DT).kind).toBe('run_over');

    const blocked = vi.spyOn(world, 'isPointBlocked').mockReturnValue(true);
    expect(strategist.resolve(bot, othersOf(world, bot), false, DT).kind).not.toBe('run_over');
    blocked.mockReturnValue(false);
    walker.x = bot.x + 30;
    expect(strategist.resolve(bot, othersOf(world, bot), false, DT).kind).not.toBe('run_over');
    // クールダウン明けには狙い直す
    strategist.resolve(bot, othersOf(world, bot), false, RUN_OVER_RULES.retryCooldownSec);
    expect(strategist.resolve(bot, othersOf(world, bot), false, DT).kind).toBe('run_over');
  });

  it('相手を轢き殺したら完了して元の目的に戻る', () => {
    const { world, strategist } = setup();
    const bot = driveBot(world, strategist);
    const walker = spawnAt(world, 'walker', bot.x + 20, bot.y);
    strategist.resolve(bot, othersOf(world, bot), false, DT);
    walker.alive = false;
    expect(strategist.resolve(bot, othersOf(world, bot), false, DT).kind).toBe('mission');
  });

  it('スコア戦以外ではスタックを使わない', () => {
    const { world, strategist } = setup('frag');
    const bot = driveBot(world, strategist);
    spawnAt(world, 'walker', bot.x + 20, bot.y);
    expect(strategist.resolve(bot, othersOf(world, bot), false, DT).kind).toBe('default');
    expect(strategist.goalsOf(bot.id)).toEqual([]);
  });
});
