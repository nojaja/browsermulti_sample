import { describe, expect, it } from 'vitest';
import type { PlayerInputState } from '../../../../../src/game-app/input/InputManager';
import { addPlayer, createBotHarness } from '../../../../helpers/game/botAiHarness';

type Bot = ReturnType<typeof addPlayer>;

/** 非公開メンバーへテストからアクセスするための型。 */
interface Internals {
  resolvePathWaypoint(bot: Bot, id: string, x: number, y: number, dist: number, dt: number): { x: number; y: number };
  isCachedPathUnreachable(botId: string, x?: number, y?: number, checkPartialEnd?: boolean, id?: string): boolean;
  computeUnarmedBotInput(bot: Bot, others: Array<{ player: Bot; dist: number }>, dt: number): PlayerInputState;
}

describe('遠い相手への徒歩経路の到達判定', () => {
  it.each([
    {
      label: '60m を超える相手への途中までの経路は、到達不能とみなさない',
      path: [{ x: 58, y: 0 }],
      goal: 300,
      out: false,
    },
    { label: '60m を超える相手でも、経路が無ければ到達不能とする', path: [], goal: 300, out: true },
    { label: '60m 以内の相手に届かない経路は到達不能とする', path: [{ x: 30, y: 0 }], goal: 50, out: true },
  ])('$label', ({ path, goal, out }) => {
    const h = createBotHarness<Internals>({ path });
    const bot = addPlayer(h, 'bot', 0, 0);
    h.internals.resolvePathWaypoint(bot, 'target', goal, 0, goal, 0);
    expect(h.internals.isCachedPathUnreachable(bot.id, goal, 0, true, 'target')).toBe(out);
  });
});

describe('素手の Bot の逃走', () => {
  /**
   * 東側にいる相手との距離を順に変え、逃げた（西へ動いた）かを調べる
   * @param dists 相手との距離の並び [m]
   * @returns 各ティックで逃げていれば true
   */
  const fleeSequence = (dists: number[]): boolean[] => {
    const h = createBotHarness<Internals>();
    h.world.pickups = [
      { id: 'gun', x: 90, y: 50, kind: 'weapon', weaponId: 'pistol', active: true, respawnTimer: 0 },
    ] as never;
    const bot = addPlayer(h, 'bot', 50, 50);
    const foe = addPlayer(h, 'foe', 60, 50);
    return dists.map((dist) => {
      foe.x = bot.x + dist;
      h.ctrl.beginTick();
      return h.internals.computeUnarmedBotInput(bot, [{ player: foe, dist }], 1 / 60).moveX < 0;
    });
  };

  it('12m 以内で逃げ始め、18m を超えるまで逃げ続ける', () => {
    expect(fleeSequence([12.1, 12, 12.1, 18, 18.1, 17, 12])).toEqual([false, true, true, true, false, false, true]);
  });
});
