import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AudioEngine,
  computeBrakeSkidParams,
  type EngineUpdateExtras,
  getEngineSoundProfile,
  getHornSoundProfile,
} from '../../../../src/game-app/engine/audio/AudioEngine';
import type { VehicleCategory } from '../../../../src/game-app/game/constants';
import { flushPromises } from '../../../helpers/audio/fakeAudio';
import { installTracedAudio, nodeOf, type TracedAudio, type TracedNode } from '../../../helpers/audio/tracedAudio';

const NOW = 2;
const SET_VALUE = 'setValueAtTime';
const EXP_RAMP = 'exponentialRampToValueAtTime';
const MUSIC_TRACK = 'bgm/catch_the_fire';

/**
 * 解除済みで効果音を読み込んだエンジンを用意する
 * @param fake - 音声の差し替え
 * @returns エンジン
 */
async function unlockedEngine(fake: TracedAudio): Promise<AudioEngine> {
  const audio = new AudioEngine();
  audio.unlock();
  await flushPromises();
  (fake.contexts[0] as unknown as { currentTime: number }).currentTime = NOW;
  return audio;
}

/**
 * 発振器の周波数・音量エンベロープ・出力先を検証する
 * @param audio - 対象エンジン
 * @param osc - 発振器
 * @param expected - 期待する波形・周波数・長さ・音量
 * @param expected.type - 波形
 * @param expected.freq - 周波数の操作
 * @param expected.duration - 長さ [s]
 * @param expected.peak - 最大音量
 */
function expectOscFallback(
  audio: AudioEngine,
  osc: TracedNode,
  expected: { type: string; freq: unknown[]; duration: number; peak: number },
): void {
  expect(osc).toMatchObject({ type: expected.type, started: true, startTime: NOW });
  expect(osc.frequency.calls).toEqual(expected.freq);
  expect(osc.stopTime).toBeCloseTo(NOW + expected.duration + 0.01);
  const gain = osc.targets[0] as TracedNode;
  expect(gain.gain.calls).toEqual([
    { method: SET_VALUE, value: expected.peak, time: NOW },
    { method: EXP_RAMP, value: 0.001, time: NOW + expected.duration },
  ]);
  expect(gain.targets).toEqual([audio['seGain']]);
}

describe('AudioEngine の音源プロファイル判定', () => {
  it('未知の車両カテゴリは標準のエンジン音・乗用車ホーンにする', () => {
    const unknown = 'unknown_vehicle' as VehicleCategory;
    expect(getEngineSoundProfile(unknown)).toBe('sedan');
    expect(getHornSoundProfile(unknown)).toBe('car');
  });
});

describe('AudioEngine の発砲音と効果音', () => {
  let fake: TracedAudio;
  let audio: AudioEngine;

  beforeEach(async () => {
    fake = installTracedAudio();
    audio = await unlockedEngine(fake);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fake.restore();
  });

  it.each([
    ['pistol', 'shot_pistol'],
    ['dual_pistol', 'shot_pistol'],
    ['smg', 'shot_smg'],
    ['shotgun', 'shot_shotgun'],
    ['rocket', 'shot_rocket'],
    ['flamethrower', 'shot_flame'],
    ['grenade', 'shot_pistol'],
    ['molotov', 'shot_flame'],
    ['laser', 'shot_pistol'],
  ])('武器 %s は %s の音源を鳴らす', (weapon, url) => {
    audio.playShot(weapon as 'pistol');
    const [src] = fake.sourcesOf(`/${url}.`);
    expect(src.started).toBe(true);
    expect((src.targets[0] as TracedNode).gain.assigned).toEqual([0.34]);
    expect(fake.ofKind('source').filter((s) => s.buffer?.url?.includes('/shot_'))).toHaveLength(1);
  });

  it('素手は発砲音源を使わずノイズバーストを鳴らす', () => {
    audio.playShot('fist');
    const [burst] = fake.ofKind('source').filter((s) => s.buffer === audio['noiseBuffer']);
    expect(burst).toMatchObject({ started: true, stopTime: NOW + 0.08 + 0.01 });
    expect((burst.targets[0] as TracedNode).frequency.value).toBe(700);
    expect(fake.sourcesOf('/shot_')).toHaveLength(0);
  });

  it.each([
    ['shotgun', 140],
    ['smg', 220],
  ])('発砲音源が無い %s はノコギリ波で開始周波数 %d Hz から下降させる', (weapon, startHz) => {
    audio['buffers'].clear();
    audio.playShot(weapon as 'smg');
    const [osc] = fake.ofKind('oscillator');
    expectOscFallback(audio, osc, {
      type: 'sawtooth',
      freq: [
        { method: SET_VALUE, value: startHz, time: NOW },
        { method: EXP_RAMP, value: 45, time: NOW + 0.09 },
      ],
      duration: 0.09,
      peak: 0.25,
    });
  });

  it('取得音は読み込み済みの音源を鳴らす', () => {
    audio.playPickup();
    expect(fake.sourcesOf('/pickup.')).toHaveLength(1);
    expect(fake.ofKind('oscillator')).toHaveLength(0);
  });

  it('音源の無い取得音・クリック音・打撃音は発振器とノイズで合成する', () => {
    audio['buffers'].clear();
    audio.playPickup();
    audio.playUiClick();
    audio.playPunchHit();
    const [pickup, click, punch] = fake.ofKind('oscillator');
    expectOscFallback(audio, pickup, {
      type: 'sine',
      freq: [
        { method: SET_VALUE, value: 587.33, time: NOW },
        { method: SET_VALUE, value: 880, time: NOW + 0.08 },
      ],
      duration: 0.2,
      peak: 0.22,
    });
    expectOscFallback(audio, click, {
      type: 'triangle',
      freq: [
        { method: SET_VALUE, value: 900, time: NOW },
        { method: EXP_RAMP, value: 500, time: NOW + 0.05 },
      ],
      duration: 0.05,
      peak: 0.18,
    });
    expectOscFallback(audio, punch, {
      type: 'sine',
      freq: [
        { method: SET_VALUE, value: 160, time: NOW },
        { method: EXP_RAMP, value: 48, time: NOW + 0.08 },
      ],
      duration: 0.08,
      peak: 0.32,
    });
    const burst = fake.ofKind('source').at(-1) as TracedNode;
    expect(burst).toMatchObject({ buffer: audio['noiseBuffer'], stopTime: NOW + 0.055 + 0.01 });
    expect((burst.targets[0] as TracedNode).frequency.value).toBe(520);
  });

  it('爆発音は距離で減衰し、80m 以遠は最小音量 0.12 倍に留める', () => {
    audio.playExplosion(40);
    audio.playExplosion(200);
    const [near, far] = fake.sourcesOf('explosion');
    expect((near.targets[0] as TracedNode).gain.value).toBeCloseTo(0.55 * (1 - 40 / 85));
    expect((far.targets[0] as TracedNode).gain.value).toBeCloseTo(0.55 * 0.12);
  });

  it('爆発音の音源が無いときは減衰を掛けた三角波で鳴らす', () => {
    audio['buffers'].clear();
    audio.playExplosion(40);
    const [osc] = fake.ofKind('oscillator');
    expectOscFallback(audio, osc, {
      type: 'triangle',
      freq: [
        { method: SET_VALUE, value: 110, time: NOW },
        { method: EXP_RAMP, value: 28, time: NOW + 0.35 },
      ],
      duration: 0.35,
      peak: 0.5 * (1 - 40 / 85),
    });
  });

  it('クリック音は専用の音源を鳴らし、笑い声は 4 種類から乱数で 1 つ選ぶ', () => {
    audio.playUiClick();
    expect(fake.sourcesOf('ui_click')).toHaveLength(1);
    for (const [i, roll] of [0, 0.25, 0.5, 0.75].entries()) {
      audio.playPlayerDeathLaugh(() => roll);
      expect(fake.sourcesOf(`player_death_laugh_${i + 1}`)).toHaveLength(1);
    }
    expect(fake.sourcesOf('player_death_laugh')).toHaveLength(4);
  });

  it('選んだ笑い声が無ければ読み込み済みの別の笑い声を鳴らす', () => {
    for (const n of [1, 2, 4]) audio['buffers'].delete(`sfx/player_death_laugh_${n}`);
    audio.playPlayerDeathLaugh(() => 0);
    expect(fake.sourcesOf('player_death_laugh_3')).toHaveLength(1);
  });
});

describe('AudioEngine のブレーキ・スキッド音', () => {
  let fake: TracedAudio;
  let audio: AudioEngine;

  beforeEach(async () => {
    fake = installTracedAudio();
    audio = await unlockedEngine(fake);
  });

  afterEach(() => {
    fake.restore();
  });

  /**
   * スキッド音の各パラメータを読む
   * @returns ノイズ音量・スキール音量・各フィルタ周波数と Q・LFO 周波数
   */
  function skidParams() {
    return {
      gain: nodeOf(audio['skidVoice']!, 'skidGain').gain.value,
      squeal: nodeOf(audio['skidVoice']!, 'skidSquealGain').gain.value,
      bandHz: nodeOf(audio['skidVoice']!, 'skidBandFilter').frequency.value,
      formantAHz: nodeOf(audio['skidVoice']!, 'skidFormantA').frequency.value,
      formantBHz: nodeOf(audio['skidVoice']!, 'skidFormantB').frequency.value,
      formantAQ: nodeOf(audio['skidVoice']!, 'skidFormantA').Q.value,
      formantBQ: nodeOf(audio['skidVoice']!, 'skidFormantB').Q.value,
      lfoHz: nodeOf(audio['skidVoice']!, 'skidLfo').frequency.value,
    };
  }

  it.each<[string, number, EngineUpdateExtras]>([
    ['サイドブレーキ＋横滑り', 5, { handbraking: true, latSpeed: 3 }],
    ['ドリフト', 20, { drifting: true }],
    ['低速の急ブレーキ（スキールなし）', 6, { braking: true }],
    ['8m/s 超の急ブレーキ', 9, { braking: true }],
    ['大きな横滑り', 8, { latSpeed: 6 }],
    ['上限', 40, { handbraking: true, braking: true, latSpeed: 30 }],
  ])('%s のスキッド音のパラメータ', (_label, speed, extras) => {
    audio.updateEngine(true, speed, 1, 0.016, 'taxi', extras);
    const expected = computeBrakeSkidParams(speed, extras, 'taxi');
    const actual = skidParams();
    expect(actual.gain).toBeCloseTo(expected.targetGain, 6);
    expect(actual.squeal).toBeCloseTo(expected.squealGain, 6);
    expect(actual.bandHz).toBeCloseTo(expected.filterHz, 6);
    expect(actual.formantAHz).toBeCloseTo(expected.squealHz, 6);
    expect(actual.formantBHz).toBeCloseTo(expected.formantBHz, 6);
    expect(actual.formantAQ).toBeCloseTo(expected.formantAQ, 6);
    expect(actual.formantBQ).toBeCloseTo(expected.formantBQ, 6);
    expect(actual.lfoHz).toBeCloseTo(expected.lfoHz, 6);
    if (_label.includes('スキールなし')) {
      expect(actual.squeal).toBe(0);
    } else {
      expect(actual.squeal).toBeGreaterThan(0);
    }
  });

  it('スキッド音はノイズ→路面帯域とデュアルフォルマント→ダンピングローパス→SE バスで鳴らし、LFO でフォルマントを揺らす', () => {
    audio.updateEngine(true, 10, 1, 0.016, 'taxi', { drifting: true });
    const noise = nodeOf(audio['skidVoice']!, 'skidNoiseSource');
    const band = nodeOf(audio['skidVoice']!, 'skidBandFilter');
    const formantA = nodeOf(audio['skidVoice']!, 'skidFormantA');
    const formantB = nodeOf(audio['skidVoice']!, 'skidFormantB');
    const skidGain = nodeOf(audio['skidVoice']!, 'skidGain');
    const squealGain = nodeOf(audio['skidVoice']!, 'skidSquealGain');
    const damping = nodeOf(audio['skidVoice']!, 'skidDampingFilter');
    expect(noise).toMatchObject({ loop: true, started: true, buffer: audio['noiseBuffer'] });
    expect(noise.targets).toEqual([band, formantA, formantB]);
    expect(band.targets).toEqual([skidGain]);
    expect(formantA.targets).toEqual([squealGain]);
    expect(formantB.targets).toEqual([squealGain]);
    expect(skidGain.targets).toEqual([damping]);
    expect(squealGain.targets).toEqual([damping]);
    expect(damping).toMatchObject({ type: 'lowpass', targets: [audio['outdoorBus']?.input] });
    expect(damping.frequency.value).toBe(3400);
    const lfo = nodeOf(audio['skidVoice']!, 'skidLfo');
    const lfoGain = nodeOf(audio['skidVoice']!, 'skidLfoGain');
    expect(lfo).toMatchObject({ type: 'sine', started: true, targets: [lfoGain] });
    expect(lfoGain.targets).toEqual([formantA.frequency, formantB.frequency]);
  });

  it('滑りが収まる・滞空するとスキッド音を消音する', () => {
    audio.updateEngine(true, 10, 1, 0.016, 'taxi', { drifting: true });
    audio.updateEngine(true, 10, 1, 0.016, 'taxi', { drifting: true, airborne: true });
    expect(nodeOf(audio['skidVoice']!, 'skidGain').gain.value).toBe(0);
    expect(nodeOf(audio['skidVoice']!, 'skidSquealGain').gain.value).toBe(0);
    audio.updateEngine(true, 10, 1, 0.016, 'taxi', { drifting: true });
    audio.updateEngine(true, 10, 1, 0.016, 'taxi', {});
    expect(nodeOf(audio['skidVoice']!, 'skidGain').gain.value).toBe(0);
    expect(nodeOf(audio['skidVoice']!, 'skidSquealGain').gain.value).toBe(0);
  });
});

describe('AudioEngine の発進時の吹かし', () => {
  let fake: TracedAudio;
  let audio: AudioEngine;
  const dt = 0.05;
  const baseGain = 0.16 * (0.48 + 0.52 * (1 - Math.exp(-dt * 19)));
  const boostedGain = baseGain * (1 + 0.18 * 0.16 * Math.sin(((0.26 - dt) / 0.26) * Math.PI));

  /**
   * エンジン音の再生レートを読む
   * @returns 再生レート
   */
  function rate(): number {
    return nodeOf(audio, 'engineBufSource').playbackRate.value;
  }

  beforeEach(async () => {
    fake = installTracedAudio();
    audio = await unlockedEngine(fake);
  });

  afterEach(() => {
    fake.restore();
  });

  it.each<[string, VehicleCategory, number | undefined]>([
    ['スポーツ車', 'sports', undefined],
    ['最高速度 40m/s 以上の車両', 'taxi', 40],
  ])('%s はアクセルを踏み始めた瞬間に回転を吹かす', (_label, category, maxSpeed) => {
    audio.updateEngine(true, 0, 1, dt, category, { throttleActive: true, maxSpeed });
    expect(nodeOf(audio, 'engineGain').gain.value).toBeCloseTo(boostedGain, 8);
    const launchRate = rate();
    const launchGain = nodeOf(audio, 'engineGain').gain.value;
    audio.updateEngine(false, 0);
    // アクセルを離した状態（吹かしなし）より高く・大きく鳴る
    audio.updateEngine(true, 0, 1, dt, category, { throttleActive: false, maxSpeed });
    expect(launchRate).toBeGreaterThan(rate());
    expect(launchGain).toBeGreaterThan(nodeOf(audio, 'engineGain').gain.value);
  });

  it.each<[string, VehicleCategory, number, number | undefined]>([
    ['最高速度 39m/s の車両', 'taxi', 0, 39],
    ['最高速度の指定が無い標準車', 'taxi', 0, undefined],
    ['12m/s で走行中のスポーツ車', 'sports', 12, undefined],
  ])('%s は吹かさない', (_label, category, speed, maxSpeed) => {
    audio.updateEngine(true, speed, 1, dt, category, { throttleActive: true, maxSpeed });
    expect(nodeOf(audio, 'engineGain').gain.value).toBeCloseTo(baseGain, 8);
  });

  it('エンジン停止後に再始動したときもアクセルの踏み始めとして吹かす', () => {
    audio.updateEngine(true, 0, 1, dt, 'sports', { throttleActive: true });
    const firstRate = rate();
    audio.updateEngine(false, 0);
    audio.updateEngine(true, 0, 1, dt, 'sports', { throttleActive: true });
    expect(nodeOf(audio, 'engineGain').gain.value).toBeCloseTo(boostedGain, 8);
    expect(rate()).toBeCloseTo(firstRate, 6);
  });
});

describe('AudioEngine の空間音', () => {
  let fake: TracedAudio;
  let audio: AudioEngine;
  const base = {
    inGame: true,
    inVehicle: false,
    sirenType: 'none',
    sirenDistance: Infinity,
  } as const;

  /**
   * 車両 BGM を読み込ませてから再生する
   * @param pan - ステレオパン
   * @param randomStart - ランダム位置から再生するか
   */
  async function playMusic(pan: number, randomStart?: boolean): Promise<void> {
    const vehicleMusic = [{ track: MUSIC_TRACK, gain: 0.3, pan, randomStart }];
    audio.updateSpatialAmbience({ ...base, vehicleMusic });
    await flushPromises();
    audio.updateSpatialAmbience({ ...base, vehicleMusic });
  }

  beforeEach(async () => {
    fake = installTracedAudio();
    audio = await unlockedEngine(fake);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fake.restore();
  });

  it('都市環境音は SE バスへ流し、乗車中は音量を下げる', () => {
    audio.updateSpatialAmbience(base);
    const [src] = fake.sourcesOf('city_ambience');
    const gain = src.targets[0] as TracedNode;
    expect(gain.gain.assigned).toEqual([0.055]);
    expect(audio['ambienceLoop']?.key).toBe('sfx/city_ambience');
    expect(gain.targets).toEqual([audio['seGain']]);
    audio.updateSpatialAmbience({ ...base, inVehicle: true });
    expect(fake.sourcesOf('city_ambience')).toHaveLength(1);
    expect(gain.gain.value).toBeCloseTo(0.02);
  });

  it('サイレン種別なし・クラクション未鳴動では近くても鳴らさない', () => {
    audio.updateSpatialAmbience({ ...base, sirenDistance: 10, hornDistance: 5 });
    expect(fake.sourcesOf('siren')).toHaveLength(0);
    expect(fake.sourcesOf('horn')).toHaveLength(0);
  });

  it('ロケット飛行音の定位を ±0.85 に収める', () => {
    audio.updateSpatialAmbience({ ...base, rocketDistance: 10, rocketPan: 2 });
    const panner = audio['rocketLoop']?.panner as unknown as TracedNode;
    expect(panner.pan.value).toBeCloseTo(0.85);
    audio.updateSpatialAmbience({ ...base, rocketDistance: 10, rocketPan: -2 });
    expect(panner.pan.value).toBeCloseTo(-0.85);
  });

  it('ステレオパンナーの無い環境では定位なしでゲインから直接出力する', () => {
    (fake.contexts[0] as unknown as { createStereoPanner?: unknown }).createStereoPanner = undefined;
    audio.updateSpatialAmbience({ ...base, rocketDistance: 10, rocketPan: 0.5 });
    const loop = audio['rocketLoop'];
    expect(loop?.panner).toBeUndefined();
    expect((loop as unknown as { gain: TracedNode }).gain.targets).toEqual([audio['outdoorBus']?.input]);
  });

  it('車両 BGM は定位を ±0.85 に収めて BGM バスへ流し、音量・定位を更新し、指定から外れたら止める', async () => {
    await playMusic(2);
    const [src] = fake.sourcesOf('catch_the_fire');
    const gain = src.targets[0] as TracedNode;
    const panner = gain.targets[0] as TracedNode;
    expect(src.startOffset).toBeUndefined();
    expect(panner.pan.value).toBeCloseTo(0.85);
    expect(panner.targets).toEqual([audio['bgmGain']]);

    audio.updateSpatialAmbience({ ...base, vehicleMusic: [{ track: MUSIC_TRACK, gain: 0.1, pan: -2 }] });
    expect(gain.gain.value).toBeCloseTo(0.1);
    expect(panner.pan.value).toBeCloseTo(-0.85);

    audio.updateSpatialAmbience(base);
    expect(src).toMatchObject({ stopped: true, disconnected: true });
    expect(gain.disconnected).toBe(true);
    expect(panner.disconnected).toBe(true);
  });

  it('ランダム開始の車両 BGM は乱数が 0 なら先頭から、0 より大きければ曲中から再生する', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    await playMusic(0, true);
    expect(fake.sourcesOf('catch_the_fire')[0].startOffset).toBeUndefined();
    audio.updateSpatialAmbience(base);
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    audio.updateSpatialAmbience({
      ...base,
      vehicleMusic: [{ track: MUSIC_TRACK, gain: 0.3, pan: 0, randomStart: true }],
    });
    expect(fake.sourcesOf('catch_the_fire')[1].startOffset).toBe(15);
  });
});

describe('AudioEngine のホワイトノイズ', () => {
  it('2 秒分の -1..1 の一様乱数で埋める', async () => {
    const fake = installTracedAudio();
    try {
      const values = [0, 0.25, 0.75, 0.999];
      let i = 0;
      vi.spyOn(Math, 'random').mockImplementation(() => values[i++ % values.length]);
      const audio = new AudioEngine();
      audio['ensureAudioContext']();
      const data = (audio['noiseBuffer'] as AudioBuffer).getChannelData(0);
      expect(data).toHaveLength(88200);
      expect(Array.from(data.slice(0, 4))).toEqual([-1, -0.5, 0.5, Math.fround(0.998)]);
      expect(data[88199]).toBeCloseTo(0.998, 5);
    } finally {
      vi.restoreAllMocks();
      fake.restore();
    }
  });
});
