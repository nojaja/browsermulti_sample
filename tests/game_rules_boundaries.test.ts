import { describe, expect, it } from 'vitest';
import { type CombatantState, KillCause, type MatchConfig, MatchRulesEngine } from '../src/game-app/game/rules/GameRules';
import { formatKillMessage } from '../src/game-app/game/rules/KillMessageFormatter';

/**
 * テスト用プレイヤー状態生成
 *
 * 指定された ID・名前を持つ初期状態の CombatantState を生成する。
 * ルールエンジンの各テストケースでプレイヤーデータを簡潔に構築するために定義。
 * @param id - プレイヤーの一意な ID
 * @param name - プレイヤーの表示名
 * @returns 初期化された CombatantState オブジェクト
 */
function makePlayer(id: string, name: string): CombatantState {
  return {
    id,
    name,
    isBot: false,
    score: 0,
    kills: 0,
    deaths: 0,
    tagTimeSec: 0,
    isTagTarget: false,
  };
}

const openMatch: MatchConfig = {
  mode: 'points',
  mapId: 'shibuya',
  targetValue: 0,
  timeLimitSec: 0,
  copsEnabled: false,
  maxWantedLevel: 4,
};

describe('MatchRulesEngine の境界条件', () => {
  it('制限時間を越えたら残り時間を0にし、確定後の時間・ポイント・キル更新を受け付けない', () => {
    const alice = makePlayer('p1', 'Alice');
    const bob = makePlayer('p2', 'Bob');
    const engine = new MatchRulesEngine({ ...openMatch, timeLimitSec: 10 }, [alice, bob]);

    engine.addActionPoints(bob.id, 20);
    engine.addActionPoints(bob.id, -10);
    engine.tick(4);
    expect(engine.getRemainingSec()).toBe(6);
    expect(engine.getWinner()).toBeNull();

    engine.tick(7);
    engine.tick(8);
    engine.addActionPoints(alice.id, 30);
    engine.recordKill(alice.id, bob.id, KillCause.WEAPON);
    expect(engine.elapsedSec).toBe(11);
    expect(engine.getRemainingSec()).toBe(0);
    expect(engine.getWinner()).toBe(bob);
    expect(bob).toMatchObject({ score: 20, deaths: 0 });
    expect(alice).toMatchObject({ score: 0, kills: 0 });
    expect(engine.killFeed).toHaveLength(0);
  });

  it('ポイントが目標と同じ値になった時点で勝者を確定する', () => {
    const alice = makePlayer('p1', 'Alice');
    const bob = { ...makePlayer('p2', 'Bob'), score: 20 };
    const engine = new MatchRulesEngine({ ...openMatch, targetValue: 10 }, [alice, bob]);

    engine.addActionPoints(alice.id, 9);
    expect(engine.isFinished()).toBe(false);
    engine.addActionPoints(alice.id, 1);
    expect(engine.isFinished()).toBe(true);
    expect(engine.getWinner()).toBe(alice);

    engine.forceFinish();
    expect(engine.getWinner()).toBe(alice);
  });

  it.each([
    { mode: 'frag', order: ['p2', 'p3', 'p1', 'p4'] },
    { mode: 'points', order: ['p4', 'p2', 'p1', 'p3'] },
    { mode: 'tag', order: ['p1', 'p2', 'p3', 'p4'] },
  ] as const)('$mode の順位を主基準と同点時の基準で決める', ({ mode, order }) => {
    const alice = { ...makePlayer('p1', 'Alice'), kills: 1, score: 100, tagTimeSec: 8 };
    const bob = { ...makePlayer('p2', 'Bob'), kills: 2, score: 100, tagTimeSec: 3 };
    const carol = { ...makePlayer('p3', 'Carol'), kills: 2, score: 20, tagTimeSec: 3 };
    const dave = { ...makePlayer('p4', 'Dave'), score: 200, tagTimeSec: 1 };
    const engine = new MatchRulesEngine({ ...openMatch, mode }, [carol, dave, alice, bob]);

    expect(engine.getRankedCombatants().map(({ id }) => id)).toEqual(order);
    expect(engine.combatants.map(({ id }) => id)).toEqual(['p3', 'p4', 'p1', 'p2']);
    expect(engine.getRemainingSec()).toBeNull();
  });

  it('鬼の水没時に別の参加者へ鬼を移し、死亡記録とフィードを更新する', () => {
    const alice = makePlayer('p1', 'Alice');
    const bob = { ...makePlayer('p2', 'Bob'), isTagTarget: true };
    const engine = new MatchRulesEngine({ ...openMatch, mode: 'tag' }, [alice, bob]);

    expect([alice.isTagTarget, bob.isTagTarget]).toEqual([true, false]);
    engine.tick(2);
    engine.recordKill(null, alice.id, KillCause.SUICIDE_OR_COP, 'water');
    engine.tick(3);

    expect(alice).toMatchObject({ deaths: 1, kills: -1, isTagTarget: false, tagTimeSec: 2 });
    expect(bob).toMatchObject({ isTagTarget: true, tagTimeSec: 3 });
    expect(engine.killFeed).toEqual([{ timeSec: 2, message: 'Aliceが水中に落ちて溺死した' }]);
  });
});

describe('formatKillMessage のテンプレート選択', () => {
  it.each([
    ['Alice', KillCause.WEAPON, 'unknown', 'Aliceが武器でBobを倒した'],
    ['Alice', KillCause.VEHICLE_RAM, undefined, 'Aliceが車でBobをはね飛ばした'],
    ['Alice', KillCause.WEAPON, 'suicide', 'Bobが自滅した'],
    ['Bob', KillCause.SUICIDE_OR_COP, 'cop', 'Bobが自滅した'],
    ['Bob', KillCause.WEAPON, 'rocket', 'BobがロケットランチャーでBobを爆砕した'],
    [null, KillCause.WEAPON, 'unknown', 'Bobが警察に倒された'],
    ['Alice', KillCause.SUICIDE_OR_COP, 'rocket', 'AliceがロケットランチャーでBobを爆砕した'],
    ['Bob', KillCause.SUICIDE_OR_COP, 'water', 'Bobが水中に落ちて溺死した'],
  ] as const)('攻撃者 %s・原因 %s・詳細 %s に対応する文言を返す', (attackerName, cause, detail, expected) => {
    expect(formatKillMessage({ attackerName, victimName: 'Bob', cause, detail })).toBe(expected);
  });
});
