import { describe, expect, it } from 'vitest';
import {
  type CombatantState,
  KillCause,
  type MatchConfig,
  MatchRulesEngine,
} from '../../../../src/game-app/game/rules/GameRules';

/**
 * 参加者 2 人の試合を作る（A に鬼の印を付けておく）
 * @param config 設定
 * @param over A に付ける値
 * @returns 試合と参加者
 */
function match(config: Partial<MatchConfig>, over: Partial<CombatantState> = {}) {
  const zero = { isBot: false, score: 0, kills: 0, deaths: 0, tagTimeSec: 0, isTagTarget: false };
  const a: CombatantState = { ...zero, id: 'a', name: 'A', ...over };
  const b: CombatantState = { ...zero, id: 'b', name: 'B' };
  const base = { mode: 'frag', mapId: 'm', targetValue: 0, timeLimitSec: 0, copsEnabled: true, maxWantedLevel: 6 };
  return { rules: new MatchRulesEngine({ ...base, ...config } as MatchConfig, [a, b]), a, b };
}

describe('試合の集計の細部', () => {
  it('鬼ごっこ以外では鬼の印があっても時間を数えず、鬼も移さない', () => {
    const { rules, a, b } = match({ mode: 'frag' }, { isTagTarget: true });
    rules.tick(5);
    expect(a.tagTimeSec).toBe(0);
    rules.recordKill('b', 'a', KillCause.WEAPON);
    rules.recordKill(null, 'a', KillCause.SUICIDE_OR_COP, 'water');
    expect([a.isTagTarget, b.isTagTarget]).toEqual([true, false]);
    expect(rules.killFeed.map((f) => f.message)).toEqual(['Aが水中に落ちて溺死した', 'Bが武器でAを倒した']);
  });

  it('鬼ごっこで鬼以外が自滅しても鬼は変わらず、警察に倒された鬼は交代する', () => {
    const { rules, a, b } = match({ mode: 'tag' });
    rules.recordKill('b', 'b', KillCause.WEAPON);
    expect([a.isTagTarget, b.isTagTarget]).toEqual([true, false]);
    rules.recordKill(null, 'a', KillCause.SUICIDE_OR_COP);
    expect([a.isTagTarget, b.isTagTarget]).toEqual([false, true]);
    expect(rules.killFeed.map((f) => f.message)).toEqual(['Aが警察に倒された', 'Bが自滅した']);
  });

  it('0 点の加算では、既に目標に届いていても決着させない', () => {
    const { rules } = match({ mode: 'points', targetValue: 10 }, { score: 10 });
    rules.addActionPoints('a', 0);
    expect(rules.isFinished()).toBe(false);
    rules.addActionPoints('a', 1);
    expect(rules.getWinner()?.id).toBe('a');
  });

  it('自滅では持ち点の半分を失い、マイナスの持ち点は変えない', () => {
    for (const [score, after] of [
      [9, 5],
      [1, 1],
      [-7, -7],
    ]) {
      const { rules, a } = match({}, { score });
      rules.recordKill('a', 'a', KillCause.WEAPON);
      expect([a.score, a.kills, a.deaths]).toEqual([after, -1, 1]);
    }
  });
});
