import { describe, expect, it } from 'vitest';
import {
  evaluateFlee,
  evaluateHunt,
  evaluateRunOver,
  pickRunOverTarget,
  type RunOverCandidate,
  type RunOverState,
} from '../../../../../src/game-app/game/systems/bot/BotGoalStack';
import { computeMissionApproach } from '../../../../../src/game-app/game/systems/bot/BotMissionApproach';
import {
  type BotPersonality,
  createBotPersonality,
  decideScoreStrategy,
  type ScoreStrategyOpponent,
  STANDARD_BOT_PERSONALITY,
} from '../../../../../src/game-app/game/systems/bot/BotScoreStrategy';

describe('ミッション目的地への接近（§14-1）', () => {
  it('配達は到着半径 5.5m 以内で停車を保持し、2m/s 以下になったら降車する', () => {
    expect(computeMissionApproach('delivery', 5.5, 2)).toEqual({ moveY: 1, hold: true, exit: true });
    expect(computeMissionApproach('delivery', 5.5, 2.1)).toEqual({ moveY: 1, hold: true, exit: false });
    expect(computeMissionApproach('delivery', 5.5, 0.5)).toEqual({ moveY: 0, hold: true, exit: true });
    expect(computeMissionApproach('delivery', 5.6, 0)?.hold).toBe(false);
  });

  it('バスは停留所の半径 10m の 8 割以内で停車を保持し、降車はしない', () => {
    expect(computeMissionApproach('bus', 8, 0)).toEqual({ moveY: 0, hold: true, exit: false });
    expect(computeMissionApproach('bus', 8.1, 0)?.hold).toBe(false);
  });

  it.each([
    // 15m 手前の目標速度は (15 - 5) × 0.6 = 6m/s
    [15, 0, -1],
    [15, 4.5, -0.5],
    [15, 5.9, -0.2],
    [15, 7, -0.2],
    [15, 7.1, 1],
    [54, 0, -1],
  ])('バスが %fm 手前・%fm/s のときの前後入力は %f', (dist, speed, moveY) => {
    const cmd = computeMissionApproach('bus', dist, speed);
    expect(cmd).toMatchObject({ hold: false, exit: false });
    expect(cmd?.moveY).toBeCloseTo(moveY, 10);
  });

  it('目標速度が 30m/s 以上になる遠方では介入しない', () => {
    expect(computeMissionApproach('bus', 55, 0)).toBeNull();
  });

  it('広告トラックだけは停車不要なので、目的地の直前でも 6m/s を目標にする', () => {
    expect(computeMissionApproach('adtruck', 3.75, 4.5)?.moveY).toBeCloseTo(-0.5, 10);
    expect(computeMissionApproach('adtruck', 23.75, 10.5)?.moveY).toBeCloseTo(-0.5, 10);
    expect(computeMissionApproach('taxi', 5.3, 3)).toEqual({ moveY: 1, hold: false, exit: false });
  });
});

/**
 * クールダウン中の相手はいない
 * @returns 常に false
 */
const none = (): boolean => false;

/**
 * 轢き殺しの候補を作る（dx, dy は相手 − 車両）
 * @param id ID
 * @param dx X 差
 * @param dy Y 差
 * @param heightDiff 高低差
 * @returns 候補
 */
function cand(id: string, dx: number, dy: number, heightDiff = 0): RunOverCandidate {
  return { id, dx, dy, heightDiff, onFoot: true, alive: true, drivable: true };
}

/**
 * 続行中の轢き殺しの経過状態を作る
 * @param extra 上書きする項目
 * @returns 状態
 */
function running(extra: Partial<RunOverState>): RunOverState {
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

describe('目的の開始と終了の境界（game_rules_and_master_data §5.2 4.）', () => {
  it('狩りは狙える距離の 1.5 倍までは続ける', () => {
    expect(evaluateHunt({ targetPresent: true, dist: 600, maxDist: 400, hasWeapon: true })).toBe('continue');
    expect(evaluateHunt({ targetPresent: true, dist: 600.1, maxDist: 400, hasWeapon: true })).toBe('fail');
  });

  it('轢き殺しは距離 40m・高低差 2.5m ちょうどまで狙い、同じ距離なら先の候補を選ぶ', () => {
    expect(pickRunOverTarget(0, [cand('edge', 40, 0, 2.5)], none)).toBe('edge');
    expect(pickRunOverTarget(0, [cand('left', 20, 5), cand('right', 20, -5)], none)).toBe('left');
  });

  it('轢き殺しは 8 秒・高低差 2.5m・後方 2m ちょうどまでは続ける', () => {
    expect(evaluateRunOver(running({ elapsedSec: 8, heightDiff: 2.5, dx: -2 }))).toBe('continue');
  });

  it('通り過ぎたかは、車両の向きに沿った距離で判定する', () => {
    expect(evaluateRunOver(running({ headingRad: 1, dx: -4, dy: 5 }))).toBe('continue');
    expect(evaluateRunOver(running({ headingRad: 1, dx: 4, dy: -6 }))).toBe('fail');
  });

  it('攻撃されなくなって時間がたっても、60m 離れるまでは逃走を続ける', () => {
    const flee = { attackerPresent: true, sinceAttackSec: 7, hasWeapon: false };
    expect(evaluateFlee({ ...flee, dist: 59 })).toBe('continue');
    expect(evaluateFlee({ ...flee, dist: 60 })).toBe('success');
  });
});

/**
 * 相手を作る
 * @param id ID
 * @param score 所持ポイント
 * @param dist 距離 [m]
 * @param extra 上書きする項目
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
 * 武器を持つ Bot の判断を求める
 * @param opponents 相手
 * @param p 性格
 * @param roll 乱数値（既定はイレギュラーなし）
 * @returns 判断
 */
function decide(opponents: ScoreStrategyOpponent[], p: BotPersonality = STANDARD_BOT_PERSONALITY, roll = 0.999) {
  return decideScoreStrategy({ hasWeapon: true, opponents, lastKillerId: null }, p, roll);
}

const MISSION = { kind: 'mission', irregular: false };

/**
 * 標準の狩りの判断
 * @param targetId 相手の ID
 * @returns 判断
 */
function hunt(targetId: string) {
  return { kind: 'hunt', targetId, irregular: false };
}

describe('スコア戦の判断の境界', () => {
  it('相手が 25m 以内、または自分を狙う相手が 50m 以内なら狙われているとみなす', () => {
    expect(decide([opp('a', 3000, 25)]).kind).toBe('default');
    expect(decide([opp('a', 3000, 25.1)])).toEqual(hunt('a'));
    expect(decide([opp('a', 3000, 50, { targetingMe: true })]).kind).toBe('default');
    expect(decide([opp('a', 3000, 50.1, { targetingMe: true })])).toEqual(hunt('a'));
  });

  it('距離 400m・高低差 6m・期待報酬 500pt・点数を持つ相手が半数ちょうどなら狙う', () => {
    expect(decide([opp('a', 1000, 400, { heightDiff: 6 }), opp('b', 0, 60)])).toEqual(hunt('a'));
    expect(decide([opp('a', 998, 60)])).toEqual(MISSION);
    expect(decide([opp('a', 3000, 60), opp('b', 0, 60), opp('c', 0, 60)])).toEqual(MISSION);
  });

  it('期待報酬が同じなら、並び順によらず近い相手を狙う', () => {
    const near = opp('near', 2000, 60);
    const far = opp('far', 2000, 90);
    expect(decide([far, near])).toEqual(hunt('near'));
    expect(decide([near, far])).toEqual(hunt('near'));
    expect(decide([far, opp('poor', 1200, 40)])).toEqual(hunt('far'));
  });

  it('首位狙いでも、点数を持つ相手がいなければ標準の判断に戻る', () => {
    const p: BotPersonality = { ...STANDARD_BOT_PERSONALITY, quirk: 'leader_hunter' };
    expect(decide([opp('a', 0, 60)], p, 0)).toEqual(MISSION);
  });

  it('武器が無い・相手がいないときは、標準どおりミッションをこなす', () => {
    const input = { hasWeapon: false, opponents: [opp('a', 3000, 60)], lastKillerId: null };
    expect(decideScoreStrategy(input, STANDARD_BOT_PERSONALITY, 0.999)).toEqual(MISSION);
    expect(decide([])).toEqual(MISSION);
  });

  it('同じシードと Bot ID からは、いつも決まった性格になる（同期・リプレイの前提）', () => {
    // 期待値は FNV-1a と Mulberry32 を別に実装して求めた値
    const p = createBotPersonality('bot_1', 42);
    expect(p.huntMinReward).toBe(444);
    expect(p.huntMaxDist).toBeCloseTo(469.18265, 4);
    expect(p.pointHolderRatioForHunt).toBeCloseTo(0.638607, 5);
    expect(p.threatDist).toBeCloseTo(26.41426, 4);
    expect(p.decisionIntervalSec).toBeCloseTo(5.372954, 5);
    expect(p.irregularChance).toBeCloseTo(0.0962563, 6);
    expect(p.quirk).toBe('contrarian');
  });
});
