import { expect, it } from 'vitest';
import { teleportLocalPlayerForDebug } from '../../../src/game-app/app/GameDebug';
import { createMinimalTestWorld } from '../../helpers/world/testMapProject';

it('ゲストや非有限座標ではデバッグ移動を拒否し、座標を維持する', () => {
  const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
  const player = world.addPlayer('p1', 'Guest', false, 0);
  const { x, y, z } = player;
  const state = { world, localPlayerId: player.id, isGuest: true, occluded: false, seeThroughFactor: 0 };
  expect(teleportLocalPlayerForDebug(state, 30, 40)).toBeNull();
  state.isGuest = false;
  expect(teleportLocalPlayerForDebug(state, Infinity, 40)).toBeNull();
  expect(teleportLocalPlayerForDebug(state, 30, NaN)).toBeNull();
  expect(player).toMatchObject({ x, y, z });
});
