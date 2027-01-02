// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { canShowBotGoalDebug } from '../../../../../src/game-app/app/HiddenMode';
import type { GameMode } from '../../../../../src/game-app/game/rules/GameRules';
import { BotAiController } from '../../../../../src/game-app/game/systems/bot/BotAiController';
import type { BotGoalDebugInfo } from '../../../../../src/game-app/game/systems/bot/BotScoreStrategist';
import { BotScoreStrategist } from '../../../../../src/game-app/game/systems/bot/BotScoreStrategist';
import { STANDARD_BOT_PERSONALITY } from '../../../../../src/game-app/game/systems/bot/BotScoreStrategy';
import { BotGoalDebugOverlay, formatBotGoalDebugLines } from '../../../../../src/game-app/ui/BotGoalDebugOverlay';
import { CROSS_CENTER as C, crossRoads, makeRoadGraphWorld } from '../../../../helpers/world/roadGraphWorld';

/**
 * 名前の引き方（ID に name_ を付けて名前にする）
 * @param id プレイヤー ID
 * @returns 名前
 */
function NAME_OF(id: string): string {
  return `name_${id}`;
}

/** 表示する Bot */
const BOT = { id: 'b1', name: 'Bot1' };

/** 表示する Bot の見出し行 */
const BOT_HEADER = 'BOT Bot1 (b1)';

/**
 * 判断記録付きの表示情報を作る
 * @param over 上書きする値
 * @returns 表示情報
 */
function info(over: Partial<BotGoalDebugInfo> = {}): BotGoalDebugInfo {
  return { decision: { kind: 'default' }, decidedAtSec: 10, goals: [], pathTargetId: null, ...over };
}

describe('Bot 目標表示の可否 (replay_and_free_camera_spec §5.1)', () => {
  it.each([
    [{ hiddenMode: true, isSpectator: true }, true],
    [{ hiddenMode: true, isSpectator: false }, false],
    [{ hiddenMode: false, isSpectator: true }, false],
  ])('%o → %s', (state, expected) => {
    expect(canShowBotGoalDebug(state)).toBe(expected);
  });
});

describe('Bot 目標表示の整形 (replay_and_free_camera_spec §5.2)', () => {
  it('現在の目標・経路の目標・目標スタックを先頭から順に並べる', () => {
    const lines = formatBotGoalDebugLines(
      BOT,
      info({
        decision: { kind: 'retaliate', targetId: 'p1' },
        pathTargetId: 'mission_v3',
        goals: [
          { kind: 'mission', deliveredBaseline: 2 },
          { kind: 'flee', targetId: 'p2', sinceAttackSec: 1.25 },
          { kind: 'run_over', targetId: 'p1', elapsedSec: 3.5 },
        ],
      }),
      10,
      NAME_OF,
    );
    expect(lines).toEqual([
      BOT_HEADER,
      '現在の目標: 反撃 → name_p1',
      '経路の目標: mission_v3',
      '目標スタック:',
      '▶ 轢き殺し → name_p1（3.5秒経過）',
      '  逃走 → name_p2（被弾から1.3秒）',
      '  目的地ミッション（配達済み基準 2台）',
    ]);
  });

  it('判断から 0.5 秒以上たっていれば経過秒を付け、スタックが空なら（なし）', () => {
    const lines = formatBotGoalDebugLines(BOT, info({ decision: { kind: 'hunt', targetId: 'p3' } }), 12, NAME_OF);
    expect(lines).toContain('現在の目標: PK → name_p3（2.0秒前）');
    expect(lines).toContain('経路の目標: -');
    expect(lines.slice(-2)).toEqual(['目標スタック:', '（なし）']);
  });

  it('交戦・フリー行動の判断は「交戦・フリー行動」と表示する', () => {
    expect(formatBotGoalDebugLines(BOT, info(), 10, NAME_OF)).toContain('現在の目標: 交戦・フリー行動');
  });

  it('判断の記録がない端末（ゲスト観戦・リプレイ）ではその旨を表示する', () => {
    expect(formatBotGoalDebugLines(BOT, null, 10, NAME_OF)).toEqual([
      BOT_HEADER,
      '目標情報なし（この端末では Bot AI を実行していません）',
    ]);
  });
});

describe('Bot 目標表示のパネル (replay_and_free_camera_spec §5.1)', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('ON かつ表示する行があるときだけ見せ、OFF・対象が Bot でないときは隠す', () => {
    const overlay = new BotGoalDebugOverlay(document.body);
    const panel = document.querySelector<HTMLElement>('[data-bot-goal-overlay]');
    expect(panel?.style.display).toBe('none');
    expect(overlay.toggle()).toBe(true);
    overlay.render([BOT_HEADER, '現在の目標: 逃走 → name_p1']);
    expect(panel?.style.display).toBe('block');
    expect(panel?.textContent).toContain('現在の目標: 逃走 → name_p1');
    overlay.render(null);
    expect(panel?.style.display).toBe('none');
    expect(overlay.isEnabled()).toBe(true);
    overlay.render([BOT_HEADER]);
    expect(overlay.toggle()).toBe(false);
    expect(panel?.style.display).toBe('none');
    overlay.dispose();
    expect(document.querySelector('[data-bot-goal-overlay]')).toBeNull();
  });
});

describe('Bot の目標情報の取得 (replay_and_free_camera_spec §5.2)', () => {
  it('ストラテジストが判断する前は記録なし、判断後は直近の判断と目的スタックの写しを返す', () => {
    const { world } = makeRoadGraphWorld(crossRoads(false));
    (world.rules.config as { mode: GameMode }).mode = 'points';
    vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    vi.spyOn(BotScoreStrategist.prototype, 'personalityOf').mockReturnValue({
      ...STANDARD_BOT_PERSONALITY,
      irregularChance: 0,
    });
    const bot = world.addPlayer('b1', 'Bot1', true);
    const attacker = world.addPlayer('p1', 'P1', false);
    for (const [p, x] of [
      [bot, C],
      [attacker, C + 30],
    ] as const) {
      p.x = x;
      p.y = C;
      p.z = 0;
      p.invulnTimer = 0;
    }
    const ai = new BotAiController(world);
    expect(ai.describeGoals('b1')).toBeNull();

    bot.lastAttackedBy = 'p1';
    bot.attackedSeq = 1;
    world.elapsedSec = 42;
    ai.computeBotInput(bot, 1 / 60);

    const described = ai.describeGoals('b1');
    expect(described?.decision).toEqual({ kind: 'flee', targetId: 'p1' });
    expect(described?.decidedAtSec).toBe(42);
    expect(described?.goals.map((g) => g.kind)).toEqual(['flee']);
    // 写しなので表示側から書き換えても AI の状態は変わらない
    (described?.goals as unknown[]).length = 0;
    expect(ai.describeGoals('b1')?.goals).toHaveLength(1);
    vi.restoreAllMocks();
  });
});
