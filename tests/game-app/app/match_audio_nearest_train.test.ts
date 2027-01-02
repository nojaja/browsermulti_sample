import { afterEach, describe, expect, it, vi } from 'vitest';
import { MatchAudioDirector } from '../../../src/game-app/app/MatchAudioDirector';
import { AudioEngine } from '../../../src/game-app/engine/audio/AudioEngine';
import { WorldState } from '../../../src/game-app/game/WorldState';
import { createTestMapProject } from '../../helpers/world/testMapProject';
import { testMatchConfig } from '../../helpers/world/testMatchConfig';

afterEach(() => vi.restoreAllMocks());

describe('線路の列車と、線路の外の電車が両方いるとき', () => {
  it.each([
    ['線路の外が近い', 109, 'road'],
    ['同じ距離なら線路の列車', 110, 'rail'],
    ['線路の列車が近い', 111, 'rail'],
  ])('近い方の走行音を鳴らす（%s）', (_label, x, expected) => {
    const world = new WorldState(
      testMatchConfig({ targetValue: 500, timeLimitSec: 60 }),
      { project: createTestMapProject() },
    );
    world.vehicles.clear();
    const road = world.spawnVehicle('train_middle', x, 200, 0);
    road.vx = 8;
    world.map.railTracks = [
      {
        id: 'line',
        closed: false,
        points: [
          { x: 0, y: 200 },
          { x: 200, y: 200 },
        ],
      },
    ];
    const rail = {
      trackId: 'line',
      waypointIndex: 1,
      direction: 1,
      id: 'rail',
      active: true,
      angle: 0,
      x: 90,
      y: 200,
      speed: 5,
    };
    vi.spyOn(world, 'getRailVehicles').mockReturnValue([rail] as never);
    const audio = new AudioEngine();
    const ambience = vi.spyOn(audio, 'updateSpatialAmbience').mockImplementation(() => {});
    new MatchAudioDirector(audio).updateSpatialAmbienceForPlayer(world, { x: 100, y: 200 }, false, 0.02);
    expect(ambience.mock.lastCall?.[0].railNoise).toMatchObject({
      id: 'rail',
      frontMeters: 97.95,
      minMeters: 0,
      maxMeters: 200,
      listenerOffset: expect.closeTo(-2.05),
    });
    expect(ambience.mock.lastCall?.[0].train?.id).toBe(expected === 'road' ? road.id : 'rail');
  });
});
