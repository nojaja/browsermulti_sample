import { describe, expect, it } from 'vitest';
import {
  type CombatantState,
  isSelfInflictedDeath,
  KillCause,
  type MatchConfig,
  MatchRulesEngine,
  wantedKillMultiplier,
} from '../../../../src/game-app/game/rules/GameRules';
import { testMatchConfig } from '../../../helpers/world/testMatchConfig';

const config: MatchConfig = testMatchConfig({ targetValue: 0, timeLimitSec: 0, copsEnabled: true, maxWantedLevel: 6 });

/**
 * テスト用の戦闘員を作る
 * @param id ID
 * @param score 所持ポイント
 * @returns 戦闘員の状態
 */
function makePlayer(id: string, score: number): CombatantState {
  return { id, name: id, isBot: false, score, kills: 0, deaths: 0, tagTimeSec: 0, isTagTarget: false };
}

describe('手配度に応じた撃破ポイントの増加（game_rules_and_master_data §2.3）', () => {
  it('手配度 0 は等倍、Lv.1〜Lv.6 は 1.5〜3.0 倍（0.3 刻み）、範囲外は丸める', () => {
    expect(wantedKillMultiplier(0)).toBe(1);
    expect(wantedKillMultiplier(1)).toBeCloseTo(1.5);
    expect(wantedKillMultiplier(2)).toBeCloseTo(1.8);
    expect(wantedKillMultiplier(3)).toBeCloseTo(2.1);
    expect(wantedKillMultiplier(4)).toBeCloseTo(2.4);
    expect(wantedKillMultiplier(5)).toBeCloseTo(2.7);
    expect(wantedKillMultiplier(6)).toBeCloseTo(3.0);
    expect(wantedKillMultiplier(9)).toBeCloseTo(3.0);
    expect(wantedKillMultiplier(-1)).toBe(1);
  });

  it('被害者は所持ポイントの半分を失い、攻撃者は半分 × 手配度倍率（切り捨て）を得る', () => {
    const a = makePlayer('a', 0);
    const b = makePlayer('b', 1001);
    const engine = new MatchRulesEngine(config, [a, b]);
    expect(engine.recordKill('a', 'b', KillCause.WEAPON, 'pistol', 3)).toBe(1050); // 500 × 2.1
    expect(b.score).toBe(501);
    expect(a.score).toBe(1050);
  });

  it('手配度 0 の被害者は従来どおり半分だけ移る', () => {
    const a = makePlayer('a', 0);
    const b = makePlayer('b', 600);
    const engine = new MatchRulesEngine(config, [a, b]);
    expect(engine.recordKill('a', 'b', KillCause.WEAPON)).toBe(300);
    expect(a.score).toBe(300);
  });

  it('所持ポイント 0 以下の被害者からは手配度があっても何も得られない', () => {
    const a = makePlayer('a', 0);
    const b = makePlayer('b', 0);
    const engine = new MatchRulesEngine(config, [a, b]);
    expect(engine.recordKill('a', 'b', KillCause.WEAPON, undefined, 6)).toBe(0);
    expect(a.score).toBe(0);
  });
});

describe('自滅のペナルティ（所持ポイント半減・誰にも入らない）', () => {
  it.each([
    { killerId: 'a', cause: KillCause.WEAPON, detail: 'rocket', label: '自分の武器' },
    { killerId: 'a', cause: KillCause.SUICIDE_OR_COP, detail: 'vehicle_explosion', label: '自分の車の爆発' },
    { killerId: null, cause: KillCause.SUICIDE_OR_COP, detail: 'water', label: '水没' },
    { killerId: null, cause: KillCause.SUICIDE_OR_COP, detail: 'suicide', label: '自殺' },
  ])('$label: 所持ポイントが半分になる', ({ killerId, cause, detail }) => {
    const a = makePlayer('a', 801);
    const b = makePlayer('b', 100);
    const engine = new MatchRulesEngine(config, [a, b]);
    expect(engine.recordKill(killerId, 'a', cause, detail, 4)).toBe(0);
    expect(a.score).toBe(401);
    expect(b.score).toBe(100);
  });

  it('警察による死亡は自滅ではなく、所持ポイントは変わらない', () => {
    const a = makePlayer('a', 800);
    const engine = new MatchRulesEngine(config, [a]);
    engine.recordKill('cop-1', 'a', KillCause.SUICIDE_OR_COP, 'pistol', 2);
    engine.recordKill(null, 'a', KillCause.SUICIDE_OR_COP);
    expect(a.score).toBe(800);
  });

  it('isSelfInflictedDeath は自分の攻撃・水没・自殺だけを自滅とする', () => {
    expect(isSelfInflictedDeath('a', 'a', 'rocket')).toBe(true);
    expect(isSelfInflictedDeath(null, 'a', 'water')).toBe(true);
    expect(isSelfInflictedDeath(null, 'a', 'suicide')).toBe(true);
    expect(isSelfInflictedDeath(null, 'a', undefined)).toBe(false);
    expect(isSelfInflictedDeath('cop-1', 'a', 'pistol')).toBe(false);
    expect(isSelfInflictedDeath('b', 'a', 'pistol')).toBe(false);
  });
});
