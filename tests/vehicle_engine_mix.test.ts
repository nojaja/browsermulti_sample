import { describe, expect, it } from 'vitest';
import { AudioEngine } from '../src/game-app/engine/audio/AudioEngine';
import {
  MAX_OTHER_ENGINES,
  mixOtherVehicleEngines,
  OTHER_ENGINE_MAX_DISTANCE,
  type VehicleEngineSource,
} from '../src/game-app/engine/audio/VehicleEngineMix';
import { flushPromises } from './helpers/fakeAudio';
import { installTracedAudio } from './helpers/tracedAudio';

const LISTENER = { x: 0, y: 0 };

/**
 * 運転者のいる車両
 * @param id 車両 ID
 * @param patch 上書き
 * @returns 車両の状態
 */
function car(id: string, patch: Partial<VehicleEngineSource> = {}): VehicleEngineSource {
  return {
    id,
    category: 'taxi',
    x: 10,
    y: 0,
    vx: 0,
    vy: 0,
    gear: 1,
    exploded: false,
    driverId: `npc_${id}`,
    towingTractorId: null,
    ...patch,
  };
}

/**
 * 聞こえる車両の ID
 * @param vehicles 車両
 * @param own 自車の ID
 * @returns ID の並び
 */
const heard = (vehicles: VehicleEngineSource[], own: string | null = null): string[] =>
  mixOtherVehicleEngines(vehicles, LISTENER, own).map((e) => e.vehicleId);

describe('自車以外のエンジン音', () => {
  it('NPC・ほかのプレイヤーの車両はすべて鳴らし、自車・無人・爆発・列車・トレーラーは除く', () => {
    const cars = [
      car('npc'),
      car('player', { driverId: 'p2', x: 11 }),
      car('guest_view', { driverId: null, lightsOccupied: true, x: 12 }),
      car('own', { driverId: 'p1' }),
      car('parked', { driverId: null }),
      car('wreck', { exploded: true }),
      car('train', { category: 'train' }),
      car('train_mid', { category: 'train_middle' }),
      car('kickboard', { category: 'kickboard' }),
      car('ev_stopped', { category: 'ev_delivery_truck', vx: 0, vy: 0 }),
      car('trailer', { towingTractorId: 'npc' }),
      car('far', { x: OTHER_ENGINE_MAX_DISTANCE }),
    ];
    expect(heard(cars, 'own')).toEqual(['npc', 'player', 'guest_view']);
  });

  it('EV 車両は走行中のみエンジン音を鳴らし、停車中は除外する', () => {
    const running = mixOtherVehicleEngines([car('ev_run', { category: 'ev_delivery_truck', vx: 10 })], LISTENER, null);
    expect(running).toHaveLength(1);
    expect(running[0]).toMatchObject({ vehicleId: 'ev_run', profile: 'ev' });
    expect(running[0].gain).toBeGreaterThan(0);
  });

  it('近いほど大きく、来る方向から聞こえ、速いほど回転が上がって大きくなる', () => {
    const [near, far] = mixOtherVehicleEngines([car('far', { x: -40 }), car('near')], LISTENER, null);
    expect([near.vehicleId, far.vehicleId]).toEqual(['near', 'far']);
    expect(near.gain).toBeGreaterThan(far.gain);
    expect(near.pan).toBeGreaterThan(0);
    expect(far.pan).toBeLessThan(0);
    const [idle] = mixOtherVehicleEngines([car('a')], LISTENER, null);
    const [fast] = mixOtherVehicleEngines([car('a', { vx: 20 })], LISTENER, null);
    expect(fast.gain).toBeGreaterThan(idle.gain);
    expect(fast.playbackRate).toBeGreaterThan(idle.playbackRate);
  });

  it('すぐ隣を走る車両の音量は 0.26 とする', () => {
    const [near] = mixOtherVehicleEngines([car('a', { x: 0, vx: 12 })], LISTENER, null);
    expect(near.gain).toBeCloseTo(0.26, 9);
  });

  it('聞く位置からの相対位置で決まり、原点から離れていても隣の車両は 0.26 で正面から聞こえる', () => {
    const listener = { x: 300, y: -200 };
    const [near] = mixOtherVehicleEngines([car('a', { x: 300, y: -200, vx: 12 })], listener, null);
    expect(near.gain).toBeCloseTo(0.26, 9);
    expect(near.pan).toBeCloseTo(0, 9);
  });

  it.each([
    ['taxi', 0, 0.5],
    ['taxi', 6, 0.75],
    ['taxi', 30, 1],
    ['ev_delivery_truck', 1, 0.4],
    ['ev_delivery_truck', 10, 1],
  ] as const)('%s が速度 %s m/s のとき、音量は最大の %s 倍になる', (category, vx, ratio) => {
    const [e] = mixOtherVehicleEngines([car('a', { category, x: 0, vx })], LISTENER, null);
    expect(e.gain).toBeCloseTo(0.26 * ratio, 9);
  });

  it('渋滞では近い車両から上限の台数まで鳴らし、合計の音量を抑える', () => {
    const jam = Array.from({ length: 40 }, (_, i) => car(`c${i}`, { x: 1 + i * 0.1, vx: 12 }));
    const mix = mixOtherVehicleEngines(jam, LISTENER, null);
    expect(mix.map((e) => e.vehicleId)).toEqual(jam.slice(0, MAX_OTHER_ENGINES).map((v) => v.id));
    expect(Math.hypot(...mix.map((e) => e.gain))).toBeCloseTo(0.42, 9);
  });

  it('車両ごとにループを始め、続く間は音量と回転だけを変え、一覧から外れたら止める', async () => {
    const fake = installTracedAudio();
    try {
      const audio = new AudioEngine();
      audio.unlock();
      await flushPromises();
      const base = {
        inGame: true,
        inVehicle: false,
        sirenType: 'none',
        sirenDistance: Infinity,
      } as const;
      const a = { vehicleId: 'a', profile: 'sedan', gain: 0.1, pan: 0.2, playbackRate: 1 } as const;
      const loops = audio['otherEngineLoops'];
      audio.updateSpatialAmbience({ ...base, otherEngines: [a, { ...a, vehicleId: 'b', profile: 'truck' }] });
      expect([...loops.keys()]).toEqual(['a', 'b']);
      const first = loops.get('a');
      audio.updateSpatialAmbience({ ...base, otherEngines: [{ ...a, gain: 0.05 }] });
      expect([...loops.keys()]).toEqual(['a']);
      expect(loops.get('a')).toBe(first);
      audio.stopAllGameLoops();
      expect(loops.size).toBe(0);
    } finally {
      fake.restore();
    }
  });
});
