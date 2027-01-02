import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AudioEngine,
  computeEnginePitchAndCutoff,
  computeSpatialAttenuationAndPan,
} from '../../../../src/game-app/engine/audio/AudioEngine';
import { flushPromises } from '../../../helpers/audio/fakeAudio';
import { installObservedAudio } from '../../../helpers/audio/observedAudio';

describe('AudioEngine の合成音と車両の音響応答', () => {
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

  it.each([
    { profile: 'car', pitches: [415, 525] },
    { profile: 'truck', pitches: [185, 235] },
  ] as const)('$profile の素材読み込み中はクラクションを2音で合成する', ({ profile, pitches }) => {
    audio.unlock();
    audio.updateSpatialAmbience({
      inGame: true,
      inVehicle: false,
      sirenType: 'none',
      sirenDistance: Infinity,
      hornActive: true,
      hornDistance: 0,
      hornProfile: profile,
    });
    const samples = fake.sources.at(-1)?.buffer?.getChannelData?.(0) ?? new Float32Array();
    expect(samples).toHaveLength(8820);
    const amplitudes = pitches.map((hz) => {
      let sum = 0;
      for (const [i, sample] of samples.entries()) sum += sample * Math.sin((2 * Math.PI * hz * i) / 44100);
      return (2 * sum) / samples.length;
    });
    expect(amplitudes[0]).toBeCloseTo(0.225, 5);
    expect(amplitudes[1]).toBeCloseTo(0.2025, 5);
  });

  it('曲の取得待ちに流す砂嵐は3秒で、先頭が末尾からクロスフェードする', () => {
    audio.unlock();
    audio.enterVehicleRadio('car', () => 0);
    // 既知のインパルス入力に対するフィルタ応答とクロスフェードを検証する。
    const impulses = new Map([
      [0, 1],
      [4000, 0.75],
      [132300, -0.5],
    ]);
    let index = 0;
    vi.spyOn(Math, 'random').mockImplementation(() => ((impulses.get(index++) ?? 0) + 1) / 2);
    audio.updateEngine(true, 0);
    const staticLoop = fake.sources.at(-1);
    const samples = staticLoop?.buffer?.getChannelData?.(0);
    expect(staticLoop).toMatchObject({ started: true, loop: true, buffer: { duration: 3 } });
    expect(samples).toHaveLength(132300);
    for (const [sample, expected] of [
      [0, -0.114313759],
      [1, -0.0688461132],
      [100, -0.00542178881],
      [1000, -0.00002714371],
      [1764, 0.0000772639553],
      [3527, 0.0000034514687],
      [3528, 0.0000034441248],
      [4000, 0.171471773],
      [4001, 0.103362352],
    ]) {
      expect(samples?.[sample]).toBeCloseTo(expected, 7);
    }
    audio.exitVehicleRadio();
    expect(staticLoop?.stopped).toBe(true);
  });

  it('曲を取得できなければ砂嵐から選局したメロディーに切り替わる', async () => {
    const fetch = globalThis.fetch;
    vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) =>
      String(url).includes('radio_kirakira') ? Promise.resolve(new Response(null, { status: 404 })) : fetch(url, init),
    );
    audio.unlock();
    await flushPromises();
    audio.enterVehicleRadio('car', () => 0);
    audio.updateEngine(true, 0);
    const staticLoop = fake.sources.at(-1);
    await flushPromises();
    audio.updateEngine(true, 0, 1, 0.1);
    expect(staticLoop?.stopped).toBe(true);
    expect(fake.oscillators).toHaveLength(0);
    audio.updateEngine(true, 0, 1, 0.15);
    const first = fake.oscillators.at(-1);
    expect(first).toMatchObject({ type: 'triangle', startTime: 0, frequency: { value: 523.25 } });
    expect(first?.stopTime).toBeCloseTo((0.95 * 30) / 124, 5);
    expect(fake.gains.at(-1)?.value).toBeCloseTo(0.06);
    audio.updateEngine(true, 0, 1, 0.24);
    expect(fake.oscillators.at(-1)?.frequency.value).toBeCloseTo(587.33);
  });

  it('滞空の長さとスロットルに沿って回転が上がり、着地で戻る', async () => {
    audio.unlock();
    await flushPromises();
    audio.updateEngine(true, 10, 2, 0.016, 'taxi');
    const source = fake.sources.at(-1);
    const gain = fake.gains.at(-1);
    const groundRate = source?.playbackRate.value ?? 0;
    const groundGain = gain?.value ?? 0;

    audio.updateEngine(true, 10, 2, 0.016, 'taxi', { airborne: true });
    const airIdleRate = source?.playbackRate.value ?? 0;
    const airIdleGain = gain?.value ?? 0;
    expect(airIdleRate).toBeGreaterThan(groundRate);
    expect(airIdleGain).toBeGreaterThan(groundGain);

    audio.updateEngine(true, 10, 2, 0.05, 'taxi', { airborne: true, throttleActive: true });
    const airGasRate = source?.playbackRate.value ?? 0;
    const airGasGain = gain?.value ?? 0;
    expect(airGasRate).toBeGreaterThan(airIdleRate);
    expect(airGasGain).toBeGreaterThan(airIdleGain);

    audio.updateEngine(true, 10, 2, 0.1, 'taxi');
    expect(source?.playbackRate.value ?? 0).toBeLessThan(airGasRate);
    expect(gain?.value ?? 0).toBeLessThan(airGasGain);
  });
});

describe('距離と車速に対する音響パラメータ', () => {
  it.each([
    { dx: 3, dy: 4, range: 10, distance: 5, attenuation: 0.5, pan: 0.12 },
    { dx: -30, dy: 0, range: 25, distance: 30, attenuation: 0, pan: -0.85 },
    { dx: 30, dy: 0, range: 0, distance: 30, attenuation: 0, pan: 0.85 },
    { dx: 0, dy: 0, range: 0, distance: 0, attenuation: 0, pan: 0 },
  ])('相対位置 ($dx, $dy) と可聴距離 $range に応じて減衰と定位を求める', (testCase) => {
    const { dx, dy, range, distance, attenuation, pan } = testCase;
    expect(computeSpatialAttenuationAndPan(dx, dy, range)).toEqual({ distance, attenuation, pan });
  });

  it.each([
    { speed: -5, gear: 1 as const, category: undefined, cap: 30, boost: 0 },
    { speed: 90, gear: 3 as const, category: 'sports' as const, cap: 60, boost: 0.5 },
    { speed: 18, gear: 2 as const, category: 'truck' as const, cap: 36, boost: 0.25 },
    { speed: 12, gear: 2 as const, category: 'police' as const, cap: 36, boost: 0 },
    { speed: 14, gear: 1 as const, category: 'ev_delivery_truck' as const, cap: 28, boost: 0 },
  ])('$category のエンジンを車速 $speed m/s とギア $gear に合わせて調整する', (testCase) => {
    const { speed, gear, category, cap, boost } = testCase;
    const params = computeEnginePitchAndCutoff(speed, gear, category, cap, boost);
    expect(params.pitchHz).toBeGreaterThan(20);
    expect(params.cutoffHz).toBeGreaterThan(200);
    expect(params.playbackRate).toBeGreaterThanOrEqual(0.25);
    expect(params.playbackRate).toBeLessThanOrEqual(2.95);
    if (speed > 0) {
      const idle = computeEnginePitchAndCutoff(0, 1, category, cap, 0);
      expect(params.playbackRate).toBeGreaterThan(idle.playbackRate);
    }
  });
});
