import { describe, expect, it } from 'vitest';
import { type CombatantState, KillCause, type MatchConfig, MatchRulesEngine } from '../src/game-app/game/rules/GameRules';

/**
 * テスト用プレイヤー状態生成
 *
 * 指定された ID・名前・BOT フラグを持つ初期状態の CombatantState を生成する。
 * ルールエンジンの各テストケースでプレイヤーデータを簡潔に構築するために定義。
 * @param id - プレイヤーの一意な ID
 * @param name - プレイヤーの表示名
 * @param isBot - BOT プレイヤーかどうか（省略時は false）
 * @returns 初期化された CombatantState オブジェクト
 */
function makePlayer(id: string, name: string, isBot = false): CombatantState {
  return {
    id,
    name,
    isBot,
    score: 0,
    kills: 0,
    deaths: 0,
    tagTimeSec: 0,
    isTagTarget: false,
  };
}

describe('MatchRulesEngine (Frag / Points / Tag・1〜6人)', () => {
  it('Points モード: 撃破手段に応じたポイントを加算し、規定値到達で即勝利判定する', () => {
    const config: MatchConfig = {
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 5000,
      timeLimitSec: 300,
      copsEnabled: true,
      maxWantedLevel: 4,
    };
    const p1 = makePlayer('p1', 'Alice');
    const p2 = makePlayer('p2', 'Bob', true);
    const engine = new MatchRulesEngine(config, [p1, p2]);

    engine.recordKill('p1', 'p2', KillCause.VEHICLE_RAM); // +1000
    expect(p1.score).toBe(1000);
    expect(p1.kills).toBe(1);
    expect(engine.isFinished()).toBe(false);

    engine.recordKill('p1', 'p2', KillCause.WEAPON); // +2000 -> 3000
    engine.recordKill('p1', 'p2', KillCause.CAR_BOMB); // +3000 -> 6000 (>= 5000)
    expect(p1.score).toBe(6000);
    expect(engine.isFinished()).toBe(true);
    expect(engine.getWinner()?.id).toBe('p1');
  });

  it('Frag モード: 自滅・警察死はフラッグ -1 だがポイントは維持される', () => {
    const config: MatchConfig = {
      mode: 'frag',
      mapId: 'shibuya',
      targetValue: 10,
      timeLimitSec: 300,
      copsEnabled: true,
      maxWantedLevel: 4,
    };
    const p1 = makePlayer('p1', 'Alice');
    p1.score = 1500;
    p1.kills = 2;
    const engine = new MatchRulesEngine(config, [p1]);

    engine.recordKill(null, 'p1', KillCause.SUICIDE_OR_COP);
    expect(p1.kills).toBe(1);
    expect(p1.score).toBe(1500);
  });

  it('Tag モード: 鬼への撃破で鬼が交代し、鬼維持時間が加算される', () => {
    const config: MatchConfig = {
      mode: 'tag',
      mapId: 'shibuya',
      targetValue: 0,
      timeLimitSec: 60,
      copsEnabled: false,
      maxWantedLevel: 4,
    };
    const p1 = makePlayer('p1', 'Alice');
    const p2 = makePlayer('p2', 'Bob', true);
    const engine = new MatchRulesEngine(config, [p1, p2]);

    // 初期状態でどちらか1名が鬼
    const initialTarget = p1.isTagTarget ? p1 : p2;
    const other = p1.isTagTarget ? p2 : p1;
    expect(p1.isTagTarget).not.toBe(p2.isTagTarget);

    engine.tick(10);
    expect(initialTarget.tagTimeSec).toBeCloseTo(10, 5);

    // 非鬼が鬼を倒すと鬼交代
    engine.recordKill(other.id, initialTarget.id, KillCause.WEAPON);
    expect(other.isTagTarget).toBe(true);
    expect(initialTarget.isTagTarget).toBe(false);

    engine.tick(50); // 合計60秒でタイムアップ
    expect(engine.isFinished()).toBe(true);
    expect(engine.getWinner()?.id).toBe(other.id);
  });

  it('1人完全ソロでも Points モードは正常に開始・終了できる', () => {
    const config: MatchConfig = {
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 0,
      timeLimitSec: 0, // エンドレス
      copsEnabled: true,
      maxWantedLevel: 4,
    };
    const p1 = makePlayer('p1', 'Solo');
    const engine = new MatchRulesEngine(config, [p1]);
    engine.addActionPoints('p1', 500);
    expect(p1.score).toBe(500);
    expect(engine.isFinished()).toBe(false);

    engine.forceFinish();
    expect(engine.isFinished()).toBe(true);
    expect(engine.getWinner()?.id).toBe('p1');
  });
});
