import { describe, expect, it, vi } from 'vitest';
import { AudioEngine } from '../src/game-app/engine/audio/AudioEngine';
import { WorldState } from '../src/game-app/game/WorldState';

describe('NPC歩行アニメーション速度同期と環境音音量', () => {
  it('NPC が逃走(flee)状態などで移動するときも vx, vy が更新され、歩行アニメ閾値(0.4m/s)を超える', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const ped = world.npcManager.spawnPedestrian('civilian', 200, 200);
    ped.state = 'flee';
    ped.vx = 0;
    ped.vy = 0;
    ped.timer = 2.0;

    world.step(1 / 30);

    const speed = Math.hypot(ped.vx, ped.vy);
    expect(speed).toBeGreaterThan(0.4);
  });

  it('都市環境音(city_ambience)の目標ゲインが徒歩時 0.055・乗車時 0.02 に抑えられている', () => {
    const engine = new AudioEngine();
    const gains: number[] = [];
    const setTargetAtTime = vi.fn((v: number) => {
      gains.push(v);
    });
    Object.assign(engine, {
      ctx: { currentTime: 0 },
      masterGain: {},
      buffers: new Map([['sfx/city_ambience', {}]]),
      ambienceLoop: { key: 'sfx/city_ambience', gain: { gain: { setTargetAtTime } } },
      updateSirenLoop: vi.fn(),
      updateTrainLoop: vi.fn(),
      updateHornLoop: vi.fn(),
      updateVehicleMusicLoops: vi.fn(),
      updateRocketLoop: vi.fn(),
    });

    engine.updateSpatialAmbience({
      inGame: true,
      inVehicle: false,
      sirenType: 'none',
      sirenDistance: Infinity,
      trainActive: false,
      trainSpeed: 0,
      trainDistance: Infinity,
    });
    engine.updateSpatialAmbience({
      inGame: true,
      inVehicle: true,
      sirenType: 'none',
      sirenDistance: Infinity,
      trainActive: false,
      trainSpeed: 0,
      trainDistance: Infinity,
    });

    expect(gains[0]).toBeCloseTo(0.055, 5);
    expect(gains[1]).toBeCloseTo(0.02, 5);
  });
});
