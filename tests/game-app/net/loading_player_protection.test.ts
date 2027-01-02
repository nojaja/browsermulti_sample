import { describe, expect, it } from 'vitest';
import { applyInterpolatedSnapshot } from '../../../src/game-app/net/GuestSnapshot';
import { buildHostSnapshotEntities } from '../../../src/game-app/net/HostSnapshot';
import { makeTestWorld } from '../../helpers/map/minimalRoadProject';

describe('ロード中プレイヤーの出待ち防止とスナップショット同期', () => {
  it('loading === true のプレイヤーはダメージを受けず、PeerSync スナップショットで同期される', () => {
    const hostWorld = makeTestWorld(777);
    const p1 = hostWorld.addPlayer('p1', 'Host', false);
    const p2 = hostWorld.addPlayer('guest_1', 'Guest', false);
    p2.loading = true;
    const initialHp = p2.hp;

    hostWorld.damagePlayer(p2.id, 50, p1.id);
    expect(p2.hp).toBe(initialHp);
    expect(p2.alive).toBe(true);

    const entities = buildHostSnapshotEntities(hostWorld);
    const guestWorld = makeTestWorld(777);
    guestWorld.addPlayer('p1', 'Host', false);
    const gp2 = guestWorld.addPlayer('guest_1', 'Guest', false);
    gp2.loading = false;

    applyInterpolatedSnapshot(guestWorld, entities);
    expect(gp2.loading).toBe(true);
    expect(guestWorld.players.get('p1')?.loading).toBe(false);
  });
});
