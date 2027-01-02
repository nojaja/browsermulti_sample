import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioEngine } from '../../../../src/game-app/engine/audio/AudioEngine';
import { flushPromises } from '../../../helpers/audio/fakeAudio';
import { installObservedAudio } from '../../../helpers/audio/observedAudio';

const ambient = {
  inGame: true,
  inVehicle: false,
  sirenType: 'none',
  sirenDistance: Infinity,
} as const;

describe('AudioEngine の再生と停止', () => {
  let fake: ReturnType<typeof installObservedAudio>;
  let audio: AudioEngine;

  beforeEach(() => {
    fake = installObservedAudio();
    audio = new AudioEngine();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fake.restore();
  });

  it('サイレンの音量を距離で更新し、車種の変更と可聴範囲の境界で停止する', async () => {
    audio.unlock();
    await flushPromises();
    const police = { ...ambient, sirenType: 'police', sirenDistance: 13 } as const;
    audio.updateSpatialAmbience(police);
    const source = fake.sources.at(-1);
    const gain = fake.gains.at(-1);
    expect(source).toMatchObject({ loop: true, started: true, buffer: { url: 'assets/sfx/siren_police_jp.wav' } });
    expect(gain?.value).toBeCloseTo(0.176);

    audio.updateSpatialAmbience({ ...police, sirenDistance: 52 });
    expect(fake.sources.at(-1)).toBe(source);
    expect(gain?.value).toBeCloseTo(0.044);

    const ambulance = { ...police, sirenType: 'ambulance' } as const;
    audio.updateSpatialAmbience(ambulance);
    expect(source?.stopped).toBe(true);
    const replacement = fake.sources.at(-1);
    expect(replacement).toMatchObject({ started: true, buffer: { url: 'assets/sfx/siren_ambulance_jp.wav' } });
    audio.updateSpatialAmbience({ ...ambulance, sirenDistance: 65 });
    expect(replacement?.stopped).toBe(true);
  });

  it.each([null, { distance: 90 }])('電車の走行音は 1 つのグラフで鳴らし続け、停止条件 %j で止める', (stop) => {
    audio.unlock();
    const train = {
      id: 'train-1',
      speed: 6,
      drive: 'power',
      distance: 35,
      pan: 0,
      structure: { viaduct: false, tunnel: false },
      dtSec: 0.016,
    } as const;
    audio.updateSpatialAmbience({ ...ambient, train });
    const playing = fake.sources.filter((s) => s.loop && !s.stopped);
    expect(playing.length).toBeGreaterThan(0);
    const count = fake.sources.length;
    audio.updateSpatialAmbience({ ...ambient, train: { ...train, distance: 0, speed: 24 } });
    expect(fake.sources).toHaveLength(count);
    audio.updateSpatialAmbience({ ...ambient, train: stop && { ...train, ...stop } });
    expect(playing.every((s) => s.stopped)).toBe(true);
  });

  it('バス・トラックのエア排気音は、聞こえる距離だけで鳴らす', () => {
    audio.playVehicleAirBrake('stop', 0, 0);
    audio.unlock();
    const before = fake.sources.length;
    audio.playVehicleAirBrake('stop', 45, 0);
    expect(fake.sources).toHaveLength(before);
    audio.playVehicleAirBrake('release', 10, 0.5);
    expect(fake.sources).toHaveLength(before + 1);
    expect(fake.sources.at(-1)).toMatchObject({ started: true, loop: false });
  });

  it('クラクションを音源側に定位させ、距離とボタン解放で停止する', async () => {
    audio.unlock();
    await flushPromises();
    const horn = { ...ambient, hornActive: true, hornProfile: 'truck', hornDistance: 11, hornPan: -2 } as const;
    audio.updateSpatialAmbience(horn);
    const source = fake.sources.at(-1);
    expect(source).toMatchObject({ loop: true, started: true, buffer: { url: 'assets/sfx/horn_truck.wav' } });
    expect(audio['hornLoop']?.gain.gain.value).toBeCloseTo(0.224);
    expect(audio['hornLoop']?.panner?.pan.value).toBeCloseTo(-0.85);

    audio.updateSpatialAmbience({ ...horn, hornDistance: 44, hornPan: 2 });
    expect(fake.sources.at(-1)).toBe(source);
    expect(audio['hornLoop']?.gain.gain.value).toBeCloseTo(0.056);
    expect(audio['hornLoop']?.panner?.pan.value).toBeCloseTo(0.85);
    audio.updateSpatialAmbience({ ...horn, hornDistance: 55 });
    expect(source?.stopped).toBe(true);

    audio.updateSpatialAmbience({ ...horn, hornProfile: 'car' });
    const car = fake.sources.at(-1);
    expect(car).toMatchObject({ started: true, buffer: { url: 'assets/sfx/horn_car.wav' } });
    audio.updateSpatialAmbience({ ...horn, hornActive: false });
    expect(car?.stopped).toBe(true);
  });

  it('クラクション素材の読み込み中も合成音をループ再生する', () => {
    audio.unlock();
    audio.updateSpatialAmbience({ ...ambient, hornActive: true, hornDistance: 0 });
    expect(fake.sources.at(-1)).toMatchObject({ loop: true, started: true, buffer: { duration: 0.2 } });
    expect(fake.gains.at(-1)?.value).toBeCloseTo(0.28);
  });

  it('ミッション成功時にレジスターの効果音を 1 回再生する', async () => {
    audio.unlock();
    await flushPromises();
    audio.playMissionComplete();
    expect(fake.sources.at(-1)).toMatchObject({
      started: true,
      loop: false,
      buffer: { url: 'assets/sfx/mission_complete.wav' },
    });
    expect(fake.gains.at(-1)?.value).toBeCloseTo(0.6);
  });

  it.each([
    { play: 'playCollision', url: 'collision.wav', args: [11], cooldown: 85, gain: 0.19, rate: 0.975 },
    {
      play: 'playVehicleRunOver',
      url: 'vehicle_run_over.mp3',
      args: [25, 13],
      cooldown: 80,
      gain: 0.28875,
      rate: 0.9893333333,
    },
    { play: 'playPoliceRadio', url: 'police_radio_squelch.wav', args: [], cooldown: 2500, gain: 0.3, rate: 1 },
  ] as const)('$url はクールダウン境界で再生を再開する', async ({ play, url, args, cooldown, gain, rate }) => {
    const now = vi.spyOn(Date, 'now').mockReturnValue(10_000);
    audio.unlock();
    await flushPromises();
    audio[play](...args);
    expect(fake.sources.at(-1)).toMatchObject({ started: true, loop: false, buffer: { url: `assets/sfx/${url}` } });
    expect(fake.sources.at(-1)?.playbackRate.value).toBeCloseTo(rate, 6);
    expect(fake.gains.at(-1)?.value).toBeCloseTo(gain, 6);
    const count = fake.sources.length;
    now.mockReturnValue(10_000 + cooldown - 1);
    audio[play](...args);
    expect(fake.sources).toHaveLength(count);
    now.mockReturnValue(10_000 + cooldown);
    audio[play](...args);
    expect(fake.sources).toHaveLength(count + 1);
  });
});
