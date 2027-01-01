import { expect, it } from 'vitest';
import { WorldState } from '../../src/game-app/game/WorldState';

describe('警察車両の通常巡回', () => {
  it('6. 警察車両は非緊急時は一般車両と同じ通常巡回(aggression=false, patrol)で車道を走る', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: true,
      maxWantedLevel: 4,
    });
    const copCar = world.npcManager.spawnNpcVehicle('police', 300, 300, 0, 'police');
    expect(copCar.aiDriver?.aggression).toBe(false);
    expect(copCar.aiDriver?.state).toBe('patrol');
  });
});
