import { describe, expect, it } from 'vitest';
import {
  type CombatantState,
  KillCause,
  type MatchConfig,
  MatchRulesEngine,
} from '../../../../src/game-app/game/rules/GameRules';
import { formatKillMessage } from '../../../../src/game-app/game/rules/KillMessageFormatter';
import { testMatchConfig } from '../../../helpers/world/testMatchConfig';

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

const openMatch: MatchConfig = testMatchConfig({ targetValue: 0, timeLimitSec: 0 });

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
    { mode: 'frag', finished: true },
    { mode: 'points', finished: false },
  ] as const)('$mode でキル数だけが規定値に達した場合の勝敗を判定する', ({ mode, finished }) => {
    const alice = makePlayer('p1', 'Alice');
    const bob = makePlayer('p2', 'Bob');
    const engine = new MatchRulesEngine({ ...openMatch, mode, targetValue: 2 }, [alice, bob]);

    engine.recordKill(alice.id, bob.id, KillCause.WEAPON);
    expect(engine.isFinished()).toBe(false);
    engine.recordKill(alice.id, bob.id, KillCause.WEAPON);

    expect(engine.getWinner()).toBe(finished ? alice : null);
    expect(engine.isFinished()).toBe(finished);
    expect(alice).toMatchObject({ kills: 2, score: 0, isTagTarget: false });
    expect(bob).toMatchObject({ deaths: 2, isTagTarget: false });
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

  it('鬼が別の参加者を倒した場合は鬼を維持し、鬼が倒された場合は交代を通知する', () => {
    const alice = makePlayer('p1', 'Alice');
    const bob = makePlayer('p2', 'Bob');
    const engine = new MatchRulesEngine({ ...openMatch, mode: 'tag' }, [alice, bob]);

    engine.recordKill(alice.id, bob.id, KillCause.WEAPON, 'pistol');
    expect(engine.killFeed.map(({ message }) => message)).toEqual(['AliceがピストルでBobを打ち抜いた']);

    engine.recordKill(bob.id, alice.id, KillCause.WEAPON, 'pistol');
    expect([alice.isTagTarget, bob.isTagTarget]).toEqual([false, true]);
    expect(engine.killFeed.slice(0, 2).map(({ message }) => message)).toEqual([
      'Bob が新たなターゲット！',
      'BobがピストルでAliceを打ち抜いた',
    ]);
  });

  it('参加者が1人のときに鬼を設定せず、鬼の保持時間も加算しない', () => {
    const alice = makePlayer('p1', 'Alice');
    const engine = new MatchRulesEngine({ ...openMatch, mode: 'tag' }, [alice]);

    engine.tick(3);

    expect(engine.elapsedSec).toBe(3);
    expect(alice).toMatchObject({ isTagTarget: false, tagTimeSec: 0 });
  });

  it.each([
    // 自滅（自分の攻撃）は所持ポイント半減、警察などそれ以外は維持
    { killerId: 'p1', cause: KillCause.WEAPON, message: 'AliceがピストルでAliceを打ち抜いた', score: 10 },
    { killerId: 'cop-1', cause: KillCause.SUICIDE_OR_COP, message: '警察がピストルでAliceを打ち抜いた', score: 20 },
    { killerId: 'p2', cause: KillCause.SUICIDE_OR_COP, message: 'BobがピストルでAliceを打ち抜いた', score: 20 },
  ])('攻撃者 $killerId の死亡イベントで被害者のキル数と通知を更新する', ({ killerId, cause, message, score }) => {
    const alice = { ...makePlayer('p1', 'Alice'), score: 20 };
    const bob = makePlayer('p2', 'Bob');
    const engine = new MatchRulesEngine(openMatch, [alice, bob]);

    expect(engine.recordKill(killerId, alice.id, cause, 'pistol')).toBe(0);

    expect(alice).toMatchObject({ deaths: 1, kills: -1, score });
    expect(bob).toMatchObject({ kills: 0, score: 0 });
    expect(engine.killFeed.map((entry) => entry.message)).toEqual([message]);
  });

  it('キルフィードの5件目を保持し、6件目で最古の通知だけを削除する', () => {
    const alice = makePlayer('p1', 'Alice');
    const bob = makePlayer('p2', 'Bob');
    const engine = new MatchRulesEngine(openMatch, [alice, bob]);
    for (let i = 0; i < 5; i++) {
      engine.tick(1);
      engine.recordKill(alice.id, bob.id, KillCause.WEAPON);
    }
    expect(engine.killFeed.map(({ timeSec }) => timeSec)).toEqual([5, 4, 3, 2, 1]);

    engine.tick(1);
    engine.recordKill(alice.id, bob.id, KillCause.WEAPON);

    expect(engine.killFeed.map(({ timeSec }) => timeSec)).toEqual([6, 5, 4, 3, 2]);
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
