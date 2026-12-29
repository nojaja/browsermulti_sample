import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RADIO_STATIONS } from '../src/game-app/engine/audio/audioConfig';
import { AudioEngine } from '../src/game-app/engine/audio/AudioEngine';
import { computeEngineTargetRpm, type SampledEngineProfile } from '../src/game-app/engine/audio/SoundModel';
import { TrainChimeSynth } from '../src/game-app/engine/audio/TrainChimeAudio';
import { VEHICLES, type VehicleCategory } from '../src/game-app/game/constants';
import { flushPromises } from './helpers/fakeAudio';
import { installTracedAudio, nodeOf, type TracedAudio } from './helpers/tracedAudio';

const TITLE_KEY = 'bgm/title_theme';
const SONG_A = 'bgm/full_throttle';
const SONG_B = 'bgm/catch_the_fire';
const DT = 0.05;
/** 乗用車のエンジン音源 */
const SEDAN_SOUND = 'sfx/engine_sedan';
/** トラックのエンジン音源 */
const TRUCK_SOUND = 'sfx/engine_truck';
/** DT 秒でアクセル開度が目標へ近づく割合 */
const THROTTLE_STEP = 1 - Math.exp(-DT * 19);

let fake: TracedAudio;
let audio: AudioEngine;

beforeEach(() => {
  fake = installTracedAudio();
  audio = new AudioEngine();
});

afterEach(() => {
  vi.restoreAllMocks();
  fake.restore();
});

/** 音声を使えるようにし、効果音の読み込みを終える */
async function unlock(): Promise<void> {
  audio.unlock();
  await flushPromises();
}

/**
 * 回転数が目標へ近づいた値
 * @param from 直前の回転数
 * @param to 目標の回転数
 * @param rate 追従の速さ
 * @returns DT 秒後の回転数
 */
const approach = (from: number, to: number, rate: number): number => from + (to - from) * (1 - Math.exp(-DT * rate));

describe('エンジンの回転・音量の計算', () => {
  it('発進の吹かしは、回転と音量の両方をタイマーの正弦波で持ち上げる', () => {
    const extras = { throttleActive: true, skidIntensity: 0.8 };
    const s = audio['resolveEngineDynamicState'](5, 1, DT, 'sports', 'sports', extras);
    const boost = Math.sin(((0.26 - DT) / 0.26) * Math.PI) * 0.16;
    expect(s.throttle).toBeCloseTo(THROTTLE_STEP, 9);
    expect(s.airborneBoost).toBe(0);
    expect(s.rpm).toBeCloseTo(
      computeEngineTargetRpm(5, 1, 'sports', undefined, 0, Math.min(1, THROTTLE_STEP + boost), 0.8),
      6,
    );
    expect(s.gainScale).toBeCloseTo((0.48 + 0.52 * THROTTLE_STEP) * (1 + boost * 0.18), 9);
  });

  it.each([
    [true, 1, 1],
    [false, 0.85, 0.92],
  ])('滞空中（アクセル %s）は空ぶかしへ素早く上がり、着地すると緩やかに戻る', (throttleActive, airRev, airThrottle) => {
    const air = audio['resolveEngineDynamicState'](10, 2, DT, 'sedan', 'taxi', { airborne: true, throttleActive });
    const offset = airRev * 14 * DT;
    const throttle = airThrottle * THROTTLE_STEP;
    expect(air.airborneBoost).toBeCloseTo(offset, 9);
    expect(air.throttle).toBeCloseTo(throttle, 9);
    expect(air.gainScale).toBeCloseTo((0.48 + 0.52 * throttle) * (1 + offset * 0.45), 9);

    const air2 = audio['resolveEngineDynamicState'](10, 2, DT, 'sedan', 'taxi', { airborne: true, throttleActive });
    const offset2 = offset + (airRev - offset) * 14 * DT;
    expect(air2.airborneBoost).toBeCloseTo(offset2, 9);
    // 滞空中は回転数も変速中と同じ速さで追いつく
    const target = computeEngineTargetRpm(10, 2, 'taxi', undefined, offset2, air2.throttle, 0);
    expect(air2.rpm).toBeCloseTo(approach(air.rpm, target, 20), 6);

    const land = audio['resolveEngineDynamicState'](10, 2, DT, 'sedan', 'taxi', { throttleActive });
    const landOffset = offset2 * (1 - 4.5 * DT);
    expect(land.airborneBoost).toBe(0);
    expect(land.gainScale).toBeCloseTo((0.48 + 0.52 * land.throttle) * (1 + landOffset * 0.18), 9);
  });

  it('変速中は、次の段の回転数へ素早く移る', () => {
    const before = audio['resolveEngineDynamicState'](15, 2, DT, 'sedan', 'taxi', { throttleActive: true });
    const after = audio['resolveEngineDynamicState'](15, 3, DT, 'sedan', 'taxi', {
      throttleActive: true,
      shiftTimer: 0.1,
    });
    const target = computeEngineTargetRpm(15, 3, 'taxi', undefined, 0, after.throttle, 0);
    expect(after.rpm).toBeCloseTo(approach(before.rpm, target, 20), 6);
    expect(after.throttle).toBeCloseTo(before.throttle + (0.035 - before.throttle) * THROTTLE_STEP, 9);
  });

  it('電気自動車は速度に比例して音量が上がる', () => {
    const s = audio['resolveEngineDynamicState'](1, 1, DT, 'ev', 'ev_delivery_truck', { throttleActive: true });
    expect(s.gainScale).toBeCloseTo(0.4 * (0.35 + 0.65 * THROTTLE_STEP), 9);
  });

  it.each([
    ['重い車ほど回転の上がり方が鈍い', 'truck', undefined],
    ['知らない車種は質量 1 とみなす', 'unknown_car', 1],
    ['車種の指定が無ければ質量 1 とみなす', undefined, 1],
  ])('%s', (_label, category, expected) => {
    const cat = category as VehicleCategory | undefined;
    const mass = expected ?? VEHICLES.truck.massRatio;
    audio['stepEngineRpm'](1000, 'sedan', cat, false, DT);
    audio['stepEngineRpm'](3000, 'sedan', cat, false, DT);
    expect(audio['engineRpm']).toBeCloseTo(approach(1000, 3000, 11 / mass ** 0.27), 6);
  });

  it.each([0, -2, Number.POSITIVE_INFINITY, Number.NaN])('質量の設定が %s でも質量 1 として動く', (massRatio) => {
    const original = VEHICLES.taxi.massRatio;
    Object.assign(VEHICLES.taxi, { massRatio });
    try {
      audio['stepEngineRpm'](1000, 'sedan', 'taxi', false, DT);
      audio['stepEngineRpm'](3000, 'sedan', 'taxi', false, DT);
      expect(audio['engineRpm']).toBeCloseTo(approach(1000, 3000, 11), 6);
    } finally {
      Object.assign(VEHICLES.taxi, { massRatio: original });
    }
  });

  it.each<[SampledEngineProfile, boolean]>([
    ['sports', true],
    ['supercar', true],
    ['bike', true],
    ['sedan', false],
    ['truck', false],
  ])('%s は発進の吹かしの対象: %s', (profile, expected) => {
    expect(audio['isHighPerfEngine'](profile)).toBe(expected);
  });
});

describe('エンジン音を鳴らさない乗り物', () => {
  it('音声を使えるようにする前の更新は何もしない', () => {
    audio.updateEngine(true, 10, 1, DT, 'taxi');
    expect(audio['engineProfile']).toBeNull();
  });

  it('キックボードへ乗り換えるとエンジン音を止め、急ブレーキの音とラジオは鳴らす', async () => {
    await unlock();
    audio.updateEngine(true, 10, 1, DT, 'taxi');
    const engine = nodeOf(audio, 'engineBufSource');
    audio.enterVehicleRadio('kick', () => 0);
    audio.updateEngine(true, 10, 1, DT, 'kickboard', { braking: true });
    expect(engine.stopped).toBe(true);
    expect(audio['engineBufSource']).toBeNull();
    expect(nodeOf(audio['skidVoice']!, 'skidGain').gain.value).toBeGreaterThan(0);
    expect(audio['radio']['staticLoop']).not.toBeNull();
  });

  it('電車へ乗り換えるとブレーキの滑り音を止める', async () => {
    await unlock();
    audio.updateEngine(true, 10, 1, DT, 'kickboard', { braking: true });
    const skid = nodeOf(audio['skidVoice']!, 'skidNoiseSource');
    audio.updateEngine(true, 10, 1, DT, 'train', { braking: true });
    expect(skid.stopped).toBe(true);
    expect(audio['skidVoice']).toBeNull();
  });

  it('ノイズを作れなかった環境では、滑り音とラジオのノイズを省く', async () => {
    await unlock();
    audio['noiseBuffer'] = null;
    audio.updateEngine(true, 10, 1, DT, 'taxi', { braking: true });
    expect(audio['skidVoice']).not.toBeNull();
    expect(audio['skidVoice']?.skidNoiseSource).toBeNull();
    await audio['loadBuffer'](SONG_A);
    audio['radio']['startBufferLoop'](SONG_A, audio['buffers'].get(SONG_A)!);
    expect(audio['radio']['loop']).not.toBeNull();
    expect(audio['radio']['noiseSource']).toBeNull();
  });
});

describe('曲の読み込みと解放', () => {
  /**
   * 曲の解放の更新を、1 秒ずつ進める
   * @param n 進める秒数
   */
  const idle = (n: number): void => {
    for (let i = 0; i < n; i++) audio['releaseIdleBgmBuffers'](1);
  };

  beforeEach(() => {
    audio['ensureAudioContext']();
  });

  it('読み込み済みの音源は取り直さず、使えると答える', async () => {
    expect(await audio['loadBuffer'](SONG_A)).toBe(true);
    const count = fake.fetched.length;
    const buf = audio['buffers'].get(SONG_A);
    expect(await audio['loadBuffer'](SONG_A)).toBe(true);
    expect(fake.fetched).toHaveLength(count);
    expect(audio['buffers'].get(SONG_A)).toBe(buf);
  });

  it('同じ曲を続けて求めても、読み込みは 1 度だけ始める', () => {
    const load = vi
      .spyOn(audio as unknown as { loadBuffer: (key: string) => Promise<boolean> }, 'loadBuffer')
      .mockReturnValue(new Promise(() => {}));
    expect([audio['requestBuffer'](SONG_A), audio['requestBuffer'](SONG_A)]).toEqual(['loading', 'loading']);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('メニューで流す曲は、流している間は手放さない', async () => {
    audio.startMenuBgm();
    await flushPromises();
    idle(30);
    expect(audio['buffers'].has(TITLE_KEY)).toBe(true);
  });

  it('読み込み中にメニューを閉じたら、読み込み終わっても流さない', async () => {
    audio.startMenuBgm();
    audio.stopMenuBgm();
    await flushPromises();
    expect(audio['buffers'].has(TITLE_KEY)).toBe(true);
    expect(audio['menuBgmLoop']).toBeNull();
  });

  it('乗車中でも、選んでいない曲は手放す', async () => {
    audio.enterVehicleRadio('car', () => 0);
    await audio['loadBuffer'](SONG_A);
    idle(12);
    expect(audio['buffers'].has(SONG_A)).toBe(false);
  });

  it('ラジオで鳴っている曲は、乗車の記録が無くても手放さない', async () => {
    await audio['loadBuffer'](SONG_A);
    audio['radio']['startBufferLoop'](SONG_A, audio['buffers'].get(SONG_A)!);
    idle(30);
    expect(audio['buffers'].has(SONG_A)).toBe(true);
  });

  it('手放すまでの 10 秒は、もう一度鳴らすと数え直す', async () => {
    await audio['loadBuffer'](SONG_A);
    idle(9);
    audio['syncVehicleMusicLoop']({ track: SONG_A, gain: 0.1, pan: 0, randomStart: false });
    idle(1);
    audio['stopUnusedLoops'](audio['vehicleMusicLoops'], new Set());
    idle(10);
    expect(audio['buffers'].has(SONG_A)).toBe(true);
    idle(1);
    expect(audio['buffers'].has(SONG_A)).toBe(false);
    expect(audio['idleBgmSec'].has(SONG_A)).toBe(false);
  });

  it.each([
    [5, 3, SONG_B],
    [3, 5, SONG_A],
    [4, 4, SONG_B],
  ])('2 曲が %s 秒と %s 秒鳴っていないとき、%s を残す', async (a, b, kept) => {
    await audio['loadBuffer'](SONG_A);
    await audio['loadBuffer'](SONG_B);
    audio['idleBgmSec'].set(SONG_A, a);
    audio['idleBgmSec'].set(SONG_B, b);
    expect(audio['releaseOlderIdleBgm'](SONG_A, SONG_B)).toBe(kept);
    expect([SONG_A, SONG_B].filter((key) => audio['buffers'].has(key))).toEqual([kept]);
  });
});

describe('音声を使う前の準備', () => {
  it('事前読み込みは、すべての効果音を取得し終えてから完了する', async () => {
    await audio.preloadNonBgmAssets();
    expect(audio['rawAudioCache'].has('sfx/collision')).toBe(true);
    expect(audio['rawAudioCache'].size).toBeGreaterThan(10);
  });

  it('準備前にループを始めようとしたら、理由を示して失敗する', () => {
    const buffer = { duration: 1 } as AudioBuffer;
    expect(() => audio['startSimpleLoop']('sfx/collision', buffer, 1)).toThrow('AudioEngine is not initialized');
  });
});

describe('ラジオの局と再生中の曲の同期', () => {
  const [, first, second] = RADIO_STATIONS;

  beforeEach(async () => {
    await unlock();
    audio.enterVehicleRadio('car', () => 0);
    await audio['loadBuffer'](first.assetKey ?? '');
    audio['radio'].update(DT);
  });

  it('局がオフになったら、鳴っていた曲を止める', () => {
    const playing = nodeOf(audio['radio']['loop']!, 'source');
    audio['radio']['stationIndex'] = 0;
    audio['radio'].update(DT);
    expect(playing.stopped).toBe(true);
    expect(audio['radio']['loop']).toBeNull();
  });

  it('局が変わったら、読み込み済みの曲へ切り替える', async () => {
    await audio['loadBuffer'](second.assetKey ?? '');
    audio['radio']['stationIndex'] = 2;
    audio['radio'].update(DT);
    expect(audio['radio']['loop']?.key).toBe(second.assetKey);
  });

  it('曲の代わりの音階は、ちょうど 1 拍たったところで鳴らす', () => {
    const count = fake.ofKind('oscillator').length;
    audio['radio']['timer'] = 0;
    audio['radio']['stepProcedural']({ notesHz: [440], tempoBpm: 60 }, 0.5);
    expect(fake.ofKind('oscillator')).toHaveLength(count + 1);
  });
});

describe('自車のエンジン音', () => {
  beforeEach(unlock);

  it('車種の音源が無ければ、乗用車の音で鳴らす', () => {
    audio['buffers'].delete(TRUCK_SOUND);
    audio['ensureEngineNodes']('truck');
    expect(audio['engineBufSource']?.buffer).toBe(audio['buffers'].get(SEDAN_SOUND));
  });

  it('接地して変速もしていない間は、変速中より緩やかに目標の回転数へ近づく', () => {
    /**
     * 一定の速度で 1 回更新する
     * @returns 更新後の回転数
     */
    const drive = (): number => {
      audio.updateEngine(true, 10, 1, DT, 'taxi', { throttleActive: true });
      return audio['engineRpm'];
    };
    let settled = 0;
    for (let i = 0; i < 600; i++) settled = drive();
    audio['engineRpm'] = settled + 1000;
    const remaining = (drive() - settled) / 1000;
    expect(remaining).toBeLessThan(1);
    expect(remaining).toBeGreaterThan(Math.exp(-DT * 15));
  });
});

describe('周りの車両と電車の音', () => {
  const quiet = { inGame: true, inVehicle: false, sirenType: 'none', sirenDistance: Infinity } as const;
  const engine = { profile: 'sedan', gain: 0.1, pan: 0.2, playbackRate: 1.3 } as const;

  beforeEach(unlock);

  it('打撃音は、音源を用意すればそれを鳴らす', () => {
    const buffer = { url: 'punch', duration: 1 } as unknown as AudioBuffer;
    audio['buffers'].set('sfx/punch_hit', buffer);
    audio.playPunchHit();
    expect(fake.sourcesOf('punch')).toHaveLength(1);
  });

  it('他の車両のエンジン音は車種の音源を、開始位置をずらして鳴らし、回転と音量を更新する', () => {
    const profiles = ['sedan', 'truck', 'sedan', 'sedan'] as const;
    const otherEngines = profiles.map((profile, i) => ({ ...engine, vehicleId: `v${i}`, profile }));
    audio.updateSpatialAmbience({ ...quiet, otherEngines });
    const loops = otherEngines.map((e) => audio['otherEngineLoops'].get(e.vehicleId)!);
    const sources = loops.map((l) => nodeOf(l, 'source'));
    expect(loops.map((l) => l.key)).toEqual(profiles.map((p) => `sfx/engine_${p}`));
    expect(sources[1].buffer).toBe(audio['buffers'].get(TRUCK_SOUND));
    const duration = sources[0].buffer?.duration ?? 0;
    [0, 0.37, 0.74, 0.11].forEach((ratio, i) => {
      expect(sources[i].startOffset ?? 0).toBeCloseTo(ratio * duration, 6);
    });
    expect(sources[0].playbackRate.value).toBe(1.3);

    audio.updateSpatialAmbience({
      ...quiet,
      otherEngines: otherEngines.map((e) => ({ ...e, gain: 0.05, playbackRate: 0.9 })),
    });
    expect(audio['otherEngineLoops'].get('v0')).toBe(loops[0]);
    expect(nodeOf(loops[0], 'gain').gain.value).toBe(0.05);
    expect(sources[0].playbackRate.value).toBe(0.9);
  });

  it('車種の音源が無ければ、乗用車の音で鳴らす', () => {
    audio['buffers'].delete(TRUCK_SOUND);
    audio.updateSpatialAmbience({ ...quiet, otherEngines: [{ ...engine, vehicleId: 'a', profile: 'truck' }] });
    const source = nodeOf(audio['otherEngineLoops'].get('a')!, 'source');
    expect(source.buffer).toBe(audio['buffers'].get(SEDAN_SOUND));
  });

  it('電車がいる間だけ、重い波形を 1 回の更新で 1 つずつ準備する', () => {
    const structure = { viaduct: false, tunnel: false };
    const train = { id: 't', speed: 6, drive: 'power', distance: 35, pan: 0, structure, dtSec: 0.016 } as const;
    audio.updateSpatialAmbience({ ...quiet, train });
    const left = audio['trainPrepareSteps']?.length ?? 0;
    expect(left).toBeGreaterThan(1);
    audio.updateSpatialAmbience({ ...quiet, train });
    expect(audio['trainPrepareSteps']).toHaveLength(left - 1);
    audio.updateSpatialAmbience({ ...quiet, train: null });
    expect(audio['trainPrepareSteps']).toHaveLength(left - 1);
  });

  it('駅の音は 250m 以内で、音声が動いているときだけ、種類に合った音を鳴らす', () => {
    const approachSpy = vi.spyOn(TrainChimeSynth.prototype, 'playApproachChime').mockReturnValue('approach' as never);
    const departSpy = vi.spyOn(TrainChimeSynth.prototype, 'playDepartureMelody').mockReturnValue('departure' as never);
    expect(audio.playTrainApproachChime(250)).toBe('approach');
    expect(audio.playTrainDepartureMelody(10)).toBe('departure');
    expect(audio.playTrainApproachChime(250.1)).toBeNull();
    (fake.contexts[0] as unknown as { state: string }).state = 'suspended';
    expect(audio.playTrainDepartureMelody(10)).toBeNull();
    expect([approachSpy.mock.calls.length, departSpy.mock.calls.length]).toEqual([1, 1]);
  });

  it('エア排気音は定位を付けて SE バスへ流し、定位の使えない環境では直接流す', () => {
    const se = nodeOf(audio['outdoorBus']!, 'input');
    audio.playVehicleAirBrake('release', 10, 0.5);
    const panner = fake.ofKind('panner').at(-1);
    expect(panner?.pan.value).toBe(0.5);
    expect(panner?.targets).toEqual([se]);
    const panners = fake.ofKind('panner').length;
    Object.assign(fake.contexts[0], { createStereoPanner: undefined });
    audio.playVehicleAirBrake('release', 10, 0.5);
    expect(fake.ofKind('panner')).toHaveLength(panners);
    expect(fake.nodes.slice(-8).some((n) => n.targets.includes(se))).toBe(true);
  });
});
