import { describe, expect, it } from 'vitest';
import { CHUNK_METERS } from '../../../../../src/domain/schema/mapSchema';
import {
  BOT_QUIRKS,
  type BotPersonality,
  createBotPersonality,
  decideScoreStrategy,
  expectedKillReward,
  MISSION_HUNT_SWITCH,
  STANDARD_BOT_PERSONALITY,
  shouldInterruptMissionForHunt,
  type ScoreStrategyInput,
  type ScoreStrategyOpponent,
} from '../../../../../src/game-app/game/systems/bot/BotScoreStrategy';

/**
 * テスト用の相手を作る
 * @param id ID
 * @param score 所持ポイント
 * @param dist 距離 [m]
 * @param extra 追加項目
 * @returns 相手
 */
function opp(
  id: string,
  score: number,
  dist: number,
  extra: Partial<ScoreStrategyOpponent> = {},
): ScoreStrategyOpponent {
  return { id, score, wantedLevel: 0, dist, heightDiff: 0, targetingMe: false, ...extra };
}

/**
 * 判断入力を作る
 * @param opponents 相手
 * @param extra 追加項目
 * @returns 判断入力
 */
function input(opponents: ScoreStrategyOpponent[], extra: Partial<ScoreStrategyInput> = {}): ScoreStrategyInput {
  return { hasWeapon: true, opponents, lastKillerId: null, ...extra };
}

/** イレギュラーが起きない乱数値 */
const NO_IRREGULAR = 0.999;
const std: BotPersonality = STANDARD_BOT_PERSONALITY;

describe('Bot のスコア戦の行動選択（標準）', () => {
  it('期待報酬は相手の所持ポイントの半分 × 相手の手配度倍率', () => {
    expect(expectedKillReward(opp('a', 1001, 10))).toBe(500);
    expect(expectedKillReward(opp('a', 1000, 10, { wantedLevel: 6 }))).toBe(1500);
    expect(expectedKillReward(opp('a', -5, 10))).toBe(0);
  });

  it('狙われている（近くに相手がいる・自分を狙う Bot がいる）ときは標準の交戦に任せる', () => {
    expect(decideScoreStrategy(input([opp('a', 5000, std.threatDist - 1)]), std, NO_IRREGULAR).kind).toBe('default');
    expect(
      decideScoreStrategy(input([opp('a', 5000, std.threatDist * 1.5, { targetingMe: true })]), std, NO_IRREGULAR).kind,
    ).toBe('default');
  });

  it('点数を持つプレイヤーが少ないときは目的地ミッションをこなす', () => {
    const d = decideScoreStrategy(input([opp('a', 0, 60), opp('b', 0, 70), opp('c', 3000, 80)]), std, NO_IRREGULAR);
    expect(d.kind).toBe('mission');
  });

  it('武器があり、狙える距離に高点数プレイヤーがいれば最も稼げる相手を狙う', () => {
    const d = decideScoreStrategy(
      input([opp('a', 800, 50), opp('b', 2000, 90), opp('c', 3000, std.huntMaxDist + 50)]),
      std,
      NO_IRREGULAR,
    );
    expect(d).toMatchObject({ kind: 'hunt', targetId: 'b', irregular: false });
  });

  it('手配度の高い相手は期待報酬が増えるので優先して狙う', () => {
    const d = decideScoreStrategy(
      input([opp('a', 2000, 60), opp('b', 1600, 60, { wantedLevel: 4 })]),
      std,
      NO_IRREGULAR,
    );
    expect(d).toMatchObject({ kind: 'hunt', targetId: 'b' });
  });

  it('武器が無い・相手が遠い・高低差が大きい・報酬が小さいときはミッション', () => {
    expect(decideScoreStrategy(input([opp('a', 3000, 50)], { hasWeapon: false }), std, NO_IRREGULAR).kind).toBe(
      'mission',
    );
    expect(decideScoreStrategy(input([opp('a', 3000, std.huntMaxDist + 1)]), std, NO_IRREGULAR).kind).toBe('mission');
    expect(decideScoreStrategy(input([opp('a', 3000, 50, { heightDiff: 9 })]), std, NO_IRREGULAR).kind).toBe('mission');
    expect(decideScoreStrategy(input([opp('a', 200, 50)]), std, NO_IRREGULAR).kind).toBe('mission');
  });

  it('狙える距離の標準は 2 チャンク（400m）で、350m 先の高点数プレイヤーも狙う', () => {
    expect(std.huntMaxDist).toBe(2 * CHUNK_METERS);
    const d = decideScoreStrategy(input([opp('far', 3000, 350)]), std, NO_IRREGULAR);
    expect(d).toEqual({ kind: 'hunt', targetId: 'far', irregular: false });
  });

  it('相手がいなければミッション', () => {
    expect(decideScoreStrategy(input([]), std, NO_IRREGULAR).kind).toBe('mission');
  });
});

describe('Bot の個体差（性格）とイレギュラー行動', () => {
  it('性格はシードとBot ID から決定論的に決まり、Bot ごとに閾値が異なる', () => {
    const a1 = createBotPersonality('bot_1', 42);
    const a2 = createBotPersonality('bot_1', 42);
    expect(a1).toEqual(a2);
    const all = ['bot_1', 'bot_2', 'bot_3', 'bot_4', 'bot_5'].map((id) => createBotPersonality(id, 42));
    expect(new Set(all.map((p) => p.huntMinReward)).size).toBeGreaterThan(1);
    for (const p of all) {
      expect(p.huntMinReward).toBeGreaterThanOrEqual(std.huntMinReward * 0.6 - 1e-6);
      expect(p.huntMinReward).toBeLessThanOrEqual(std.huntMinReward * 1.8 + 1e-6);
      expect(p.huntMaxDist).toBeGreaterThanOrEqual(std.huntMaxDist * 0.65 - 1e-6);
      expect(p.huntMaxDist).toBeLessThanOrEqual(std.huntMaxDist * 1.4 + 1e-6);
      expect(p.pointHolderRatioForHunt).toBeGreaterThanOrEqual(0.25);
      expect(p.pointHolderRatioForHunt).toBeLessThanOrEqual(0.75);
      expect(p.irregularChance).toBeGreaterThanOrEqual(0.04);
      expect(p.irregularChance).toBeLessThanOrEqual(0.2);
      expect(BOT_QUIRKS).toContain(p.quirk);
    }
  });

  it('多数の Bot に全種類の癖が現れる', () => {
    const quirks = new Set(Array.from({ length: 64 }, (_, i) => createBotPersonality(`bot_${i}`, 7).quirk));
    expect(quirks.size).toBe(BOT_QUIRKS.length);
  });

  it('閾値の個体差で同じ状況でも判断が分かれる', () => {
    const situation = input([opp('a', 1400, 60)]); // 期待報酬 700
    const cautious = { ...std, huntMinReward: 900 };
    const greedy = { ...std, huntMinReward: 400 };
    expect(decideScoreStrategy(situation, cautious, NO_IRREGULAR).kind).toBe('mission');
    expect(decideScoreStrategy(situation, greedy, NO_IRREGULAR).kind).toBe('hunt');
  });

  it('気まぐれ（contrarian）: イレギュラー発生時は標準と逆の行動をとる', () => {
    const p = { ...std, quirk: 'contrarian' as const, irregularChance: 0.1 };
    const huntCase = input([opp('a', 0, 60), opp('b', 3000, 60)]);
    expect(decideScoreStrategy(huntCase, p, 0.05)).toMatchObject({ kind: 'mission', irregular: true });
    const missionCase = input([opp('a', 0, 60), opp('b', 0, 60), opp('c', 600, 60)]);
    expect(decideScoreStrategy(missionCase, p, 0.05)).toMatchObject({ kind: 'hunt', targetId: 'c', irregular: true });
  });

  it('首位狙い（leader_hunter）: 距離・点数所有者の割合に関係なく首位を狙う', () => {
    const p = { ...std, quirk: 'leader_hunter' as const, irregularChance: 0.1 };
    const d = decideScoreStrategy(input([opp('a', 0, 60), opp('b', 0, 60), opp('c', 900, 400)]), p, 0.05);
    expect(d).toMatchObject({ kind: 'hunt', targetId: 'c', irregular: true });
  });

  it('復讐（grudge）: 最後に自分を倒した相手を狙う', () => {
    const p = { ...std, quirk: 'grudge' as const, irregularChance: 0.1 };
    const d = decideScoreStrategy(input([opp('a', 0, 60), opp('b', 3000, 60)], { lastKillerId: 'a' }), p, 0.05);
    expect(d).toMatchObject({ kind: 'hunt', targetId: 'a', irregular: true });
  });

  it('ミッション没頭（mission_lover）: 高点数の相手がいてもミッションを続ける', () => {
    const p = { ...std, quirk: 'mission_lover' as const, irregularChance: 0.1 };
    expect(decideScoreStrategy(input([opp('b', 3000, 60)]), p, 0.05)).toMatchObject({
      kind: 'mission',
      irregular: true,
    });
  });

  it('イレギュラーは乱数が発生確率以上なら起きず、狙われているときの自衛より優先しない', () => {
    const p = { ...std, quirk: 'mission_lover' as const, irregularChance: 0.1 };
    expect(decideScoreStrategy(input([opp('b', 3000, 60)]), p, 0.1)).toMatchObject({ kind: 'hunt', irregular: false });
    expect(decideScoreStrategy(input([opp('b', 3000, 5)]), p, 0.01).kind).toBe('default');
  });

  it('武器が無いときは狙う系のイレギュラーも起こさない', () => {
    const p = { ...std, quirk: 'leader_hunter' as const, irregularChance: 0.1 };
    expect(decideScoreStrategy(input([opp('c', 900, 60)], { hasWeapon: false }), p, 0.01).kind).toBe('mission');
  });
});

describe('ミッション中の PK への切り替え基準', () => {
  it('期待報酬が huntMinReward × 2 以上なら遠くても切り替える', () => {
    const minScore = std.huntMinReward * MISSION_HUNT_SWITCH.rewardRatio * 2;
    expect(shouldInterruptMissionForHunt(opp('a', minScore, 300), std)).toBe(true);
    expect(shouldInterruptMissionForHunt(opp('a', minScore - 2, 300), std)).toBe(false);
  });

  it('期待報酬が足りなくても進行方向の 30m 以内なら切り替え、進行方向でなければ切り替えない', () => {
    expect(MISSION_HUNT_SWITCH.aheadDist).toBe(30);
    expect(shouldInterruptMissionForHunt(opp('a', 1200, 30, { ahead: true }), std)).toBe(true);
    expect(shouldInterruptMissionForHunt(opp('a', 1200, 30.5, { ahead: true }), std)).toBe(false);
    expect(shouldInterruptMissionForHunt(opp('a', 1200, 10, { ahead: false }), std)).toBe(false);
    expect(shouldInterruptMissionForHunt(opp('a', 1200, 10), std)).toBe(false);
  });

  it('期待報酬には手配度倍率を含める', () => {
    // 所持 1400 の半分 700 × 手配度 4 の倍率 → 基準 1000 以上
    expect(expectedKillReward({ score: 1400, wantedLevel: 4 })).toBeGreaterThanOrEqual(1000);
    expect(shouldInterruptMissionForHunt(opp('a', 1400, 300, { wantedLevel: 4 }), std)).toBe(true);
  });
});
