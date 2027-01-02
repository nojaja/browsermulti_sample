import { describe, expect, it } from 'vitest';
import { applyMatchEndPayload, buildMatchEndPayload } from '../../../src/game-app/net/MatchResultSync';
import { createMinimalTestWorld } from '../../helpers/world/testMapProject';

describe('試合終了時の戦績同期', () => {
  it('ホストの試合終了ペイロードをゲストへ適用すると勝者・スコア・終了状態が同期される', () => {
    const hostWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    hostWorld.addPlayer('p1', 'Host', false, 0);
    hostWorld.addPlayer('guest_1', 'Guest', false, 1);

    hostWorld.rules.addActionPoints('guest_1', 12000);
    hostWorld.rules.forceFinish();

    const payload = buildMatchEndPayload(hostWorld);

    const guestWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    guestWorld.addPlayer('p1', 'Host', false, 0);
    guestWorld.addPlayer('guest_1', 'Guest', false, 1);

    applyMatchEndPayload(guestWorld, payload);

    expect(guestWorld.rules.isFinished()).toBe(true);
    expect(guestWorld.rules.getWinner()?.id).toBe('guest_1');
    expect(guestWorld.players.get('guest_1')?.score).toBe(12000);
  });

  it('退室者を除外し、受信した撃破数をゲスト側に複製する', () => {
    const guest = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    guest.addPlayer('p1', 'Host', false, 0);
    guest.addPlayer('p2', 'Left', false, 1);
    const killsMatrix = { p1: { p2: 2 } };
    applyMatchEndPayload(guest, {
      combatants: [{ id: 'p1', score: 20, kills: 2, deaths: 0, tagTimeSec: 7, isTagTarget: true }],
      killsMatrix,
    });
    killsMatrix.p1.p2 = 3;
    expect(guest.players.has('p2')).toBe(false);
    expect(guest.rules.killsMatrix.p1).toEqual({ p2: 2 });
    expect(guest.players.get('p1')).toMatchObject({ kills: 2, tagTimeSec: 7, isTagTarget: true });
  });
});
