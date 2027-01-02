import { expect, it } from 'vitest';
import {
  startStuckWatch,
  watchNoProgress,
  watchStandstill,
} from '../../../../../src/game-app/game/npc/pedestrian/PedestrianProgress';

it('短い往復では静止の監視だけがリセットされ、正味の移動が足りないと停滞を検出する', () => {
  const ped = { x: 0, y: 0 };
  const still = startStuckWatch(ped);
  const progress = startStuckWatch(ped);
  for (let i = 1; i <= 4; i++) {
    ped.x = (i % 2) * 0.5;
    expect(watchStandstill(still, ped, 1.5)).toBe(false);
    expect(watchNoProgress(progress, ped, 1.5)).toBe(i === 4);
  }
  expect(progress.retries).toBe(1);
  ped.x = 1.5;
  expect(watchNoProgress(progress, ped, 6)).toBe(false);
  expect(progress.retries).toBe(0);
});
