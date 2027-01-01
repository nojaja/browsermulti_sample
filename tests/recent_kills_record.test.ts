import { expect, it } from 'vitest';
import { WorldState } from '../src/game-app/game/WorldState';
import { KillCause } from '../src/game-app/game/rules/GameRules';

describe('撃破の記録', () => {
  it('WorldState: 他プレイヤーは他プレイヤーやNPC(attacker=null)に倒された場合も recentKills に記録される', () => {
    const world = new WorldState({
      mapId: 'shibuya',
      mode: 'points',
      targetValue: 50000,
      timeLimitSec: 180,
      copsEnabled: false,
      maxWantedLevel: 6,
    });
    const p1 = world.addPlayer('p1', 'Self', false);
    const p2 = world.addPlayer('p2', 'BotA', true);
    const p3 = world.addPlayer('p3', 'BotB', true);
    p2.invulnTimer = 0;
    p3.invulnTimer = 0;

    world.damagePlayer(p2.id, 200, p3.id, KillCause.WEAPON);
    world.damagePlayer(p3.id, 200, null, KillCause.SUICIDE_OR_COP);

    expect(world.recentKills).toEqual([
      { attackerId: p3.id, victimId: p2.id, x: p2.x, y: p2.y },
      { attackerId: null, victimId: p3.id, x: p3.x, y: p3.y },
    ]);
    expect(p1.alive).toBe(true);
  });
});
