import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioEngine, RADIO_STATIONS } from '../../../../src/game-app/engine/audio/AudioEngine';
import { flushPromises } from '../../../helpers/audio/fakeAudio';
import { installTracedAudio, nodeOf, stubAudioFetch, type TracedAudio, type TracedNode } from '../../../helpers/audio/tracedAudio';

const RADIO_STATIC = 'radio_static';
const KIRAKIRA = RADIO_STATIONS[1];
const KIRAKIRA_KEY = KIRAKIRA.assetKey ?? '';
const CAR_A = 'car-a';
const CAR_B = 'car-b';

/**
 * 呼び出し順に値を返す乱数列
 * @param values - 返す値
 * @returns 乱数関数
 */
function sequence(...values: number[]): () => number {
  let i = 0;
  return () => values[i++] ?? 0;
}

describe('AudioEngine の選局', () => {
  let fake: TracedAudio;
  let audio: AudioEngine;

  beforeEach(async () => {
    fake = installTracedAudio();
    audio = new AudioEngine();
    audio.unlock();
    await flushPromises();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    fake.restore();
  });

  it('順送りと別局の指定では選局ノイズを SE バスへ鳴らし、同じ局の指定と乱数選局では鳴らさない', () => {
    expect(audio.cycleRadioStation()).toBe(KIRAKIRA);
    const [noise] = fake.sourcesOf(RADIO_STATIC);
    expect(noise.started).toBe(true);
    const gain = noise.targets[0] as TracedNode;
    expect(gain.gain.assigned).toEqual([0.25]);
    expect(gain.targets).toEqual([audio['seGain']]);

    expect(audio.selectRadioStation(1)).toBe(KIRAKIRA);
    expect(fake.sourcesOf(RADIO_STATIC)).toHaveLength(1);
    expect(audio.selectRadioStation(3)).toBe(RADIO_STATIONS[3]);
    expect(fake.sourcesOf(RADIO_STATIC)).toHaveLength(2);

    expect(audio.selectRandomRadioStation(() => 0)).toBe(KIRAKIRA);
    expect(audio.selectRandomRadioStation(() => 0.999)).toBe(RADIO_STATIONS.at(-1));
    expect(audio.selectRandomRadioStation(() => 0.5)).toBe(
      RADIO_STATIONS[1 + Math.floor(0.5 * (RADIO_STATIONS.length - 1))],
    );
    expect(fake.sourcesOf(RADIO_STATIC)).toHaveLength(2);
  });

  it('選局ノイズの音源が無いときはバンドパスを掛けたノイズバーストで代用する', () => {
    audio['buffers'].delete('sfx/radio_static');
    (fake.contexts[0] as unknown as { currentTime: number }).currentTime = 5;
    audio.cycleRadioStation();
    const burst = fake.ofKind('source').at(-1) as TracedNode;
    expect(burst.buffer).toBe(audio['noiseBuffer']);
    expect(burst).toMatchObject({ started: true, stopTime: 5 + 0.18 + 0.01 });
    const filter = burst.targets[0] as TracedNode;
    expect(filter).toMatchObject({ type: 'bandpass' });
    expect(filter.frequency.value).toBe(1200);
    expect(filter.Q.value).toBe(1);
    const gain = filter.targets[0] as TracedNode;
    expect(gain.gain.calls).toEqual([
      { method: 'setValueAtTime', value: 0.14, time: 5 },
      { method: 'exponentialRampToValueAtTime', value: 0.001, time: 5 + 0.18 },
    ]);
    expect(gain.targets).toEqual([audio['seGain']]);
  });

  it('範囲外の局番号は最後の局として扱う', () => {
    audio['radio']['stationIndex'] = 99;
    expect(audio.getCurrentStation()).toBe(RADIO_STATIONS.at(-1));
  });
});

describe('AudioEngine の車両ごとのラジオ状態', () => {
  let fake: TracedAudio;
  let audio: AudioEngine;

  beforeEach(async () => {
    fake = installTracedAudio();
    audio = new AudioEngine();
    audio.unlock();
    await flushPromises();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    fake.restore();
  });

  it('乗車中の選局はその車両の状態として保存し、乗り換え後に戻ると続きから再開する', () => {
    audio.enterVehicleRadio(CAR_A, () => 0);
    audio.selectRadioStation(3);
    expect(audio['radio']['savedStates'].get(CAR_A)).toMatchObject({ stationIndex: 3, positionSec: 0, step: 0 });
    audio['radio']['positionSec'] = 12;

    audio.enterVehicleRadio(CAR_B, () => 0);
    expect(audio['radio']['savedStates'].get(CAR_A)).toMatchObject({ stationIndex: 3, positionSec: 12 });
    expect(audio['radio']['activeVehicleId']).toBe(CAR_B);

    expect(audio.enterVehicleRadio(CAR_A, () => 0.9)).toBe(RADIO_STATIONS[3]);
    expect(audio['radio']['positionSec']).toBe(12);
    expect(audio.enterVehicleRadio('car-c', () => 0.999)).toBe(RADIO_STATIONS.at(-1));
  });

  it('初回乗車では曲の長さの範囲で開始位置を、音階の範囲で開始ステップを乱数で決める', async () => {
    await audio['loadBuffer'](KIRAKIRA_KEY);
    audio.enterVehicleRadio(CAR_A, sequence(0, 0.5, 0.5));
    expect(audio['radio']['savedStates'].get(CAR_A)).toEqual({
      stationIndex: 1,
      positionSec: 15,
      step: Math.floor(0.5 * KIRAKIRA.notesHz.length),
    });
  });

  it.each([
    ['未読み込み', undefined],
    ['長さ 0 の曲', { duration: 0 }],
  ])('%sの局は 120 秒の曲とみなして開始位置を決める', (_label, buffer) => {
    if (buffer) audio['buffers'].set(KIRAKIRA_KEY, buffer as AudioBuffer);
    audio.enterVehicleRadio(CAR_A, sequence(0, 0.5, 0));
    expect(audio['radio']['savedStates'].get(CAR_A)?.positionSec).toBe(60);
  });

  it('引数なしの降車は乗車中の車両へ状態を保存して乗車を解除し、別車両の降車では乗車を解除しない', () => {
    audio.enterVehicleRadio(CAR_A, () => 0);
    audio['radio']['positionSec'] = 42;
    audio.exitVehicleRadio(CAR_B);
    expect(audio['radio']['activeVehicleId']).toBe(CAR_A);
    expect(audio['radio']['savedStates'].get(CAR_B)?.positionSec).toBe(42);

    audio['radio']['positionSec'] = 43;
    audio.exitVehicleRadio();
    expect(audio['radio']['savedStates'].get(CAR_A)?.positionSec).toBe(43);
    expect(audio['radio']['activeVehicleId']).toBeNull();
  });
});

describe('AudioEngine のカーラジオ再生', () => {
  let fake: TracedAudio;
  let audio: AudioEngine;

  /**
   * 局の曲を読み込んでラジオを鳴らす
   * @returns ラジオの音源
   */
  async function playKirakira(): Promise<TracedNode> {
    audio.enterVehicleRadio(CAR_A, sequence(0, 0.3, 0));
    audio.updateEngine(true, 5, 1, 0.016, 'taxi');
    await flushPromises();
    audio.updateEngine(true, 5, 1, 0.016, 'taxi');
    return audio['radio']['loop']?.source as unknown as TracedNode;
  }

  beforeEach(async () => {
    fake = installTracedAudio((url) => url.includes('radio_curiosity'));
    audio = new AudioEngine();
    audio.unlock();
    await flushPromises();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    fake.restore();
  });

  it('曲を帯域フィルタ・ゲイン経由で BGM バスへ流し、保存位置から再生してノイズを重ねる', async () => {
    const src = await playKirakira();
    const filter = src.targets[0] as TracedNode;
    const gain = filter.targets[0] as TracedNode;
    expect(src).toMatchObject({ loop: true, started: true, startOffset: 6 });
    expect(filter.type).toBe('bandpass');
    expect(filter.frequency.value).toBe(1150);
    expect(filter.Q.value).toBeCloseTo(0.38);
    expect(gain.gain.assigned).toEqual([0.2]);
    expect(gain.targets).toEqual([audio['bgmGain']]);

    const noise = nodeOf(audio['radio'], 'noiseSource');
    const noiseGain = nodeOf(audio['radio'], 'noiseGain');
    expect(noise).toMatchObject({ loop: true, started: true, targets: [noiseGain] });
    expect(noiseGain.targets).toEqual([filter]);
    expect(noiseGain.gain.value).toBeCloseTo(0.012);

    audio.toggleRadioFilter();
    expect(filter.type).toBe('allpass');
    expect(noiseGain.gain.value).toBe(0);

    audio.cycleRadioStation();
    expect(src).toMatchObject({ stopped: true, disconnected: true });
    expect(noise).toMatchObject({ stopped: true, disconnected: true });
    expect(noiseGain.disconnected).toBe(true);
    expect(filter.disconnected).toBe(true);
  });

  it('フィルタ無効で始めた曲は全域通過フィルタにしてノイズを鳴らさない', async () => {
    audio.toggleRadioFilter();
    const src = await playKirakira();
    expect((src.targets[0] as TracedNode).type).toBe('allpass');
    expect(nodeOf(audio['radio'], 'noiseGain').gain.value).toBe(0);
  });

  it('再生位置は曲の長さで折り返して車両ごとに保存する', async () => {
    await playKirakira();
    audio.updateEngine(true, 5, 1, 28, 'taxi');
    expect(audio['radio']['positionSec']).toBeCloseTo(6 + 0.016 + 28 - 30);
    expect(audio['radio']['savedStates'].get(CAR_A)?.positionSec).toBeCloseTo(audio['radio']['positionSec']);
  });

  it('長さ 0 の曲でも再生位置と開始位置を数値に保つ', () => {
    audio['buffers'].set(KIRAKIRA_KEY, { duration: 0 } as AudioBuffer);
    audio.enterVehicleRadio(CAR_A, sequence(0, 0.5, 0));
    audio.updateEngine(true, 5, 1, 0.5, 'taxi');
    expect(audio['radio']['positionSec']).toBeCloseTo(60.5);
    expect((audio['radio']['loop'] as unknown as { source: TracedNode }).source.startOffset).toBe(0);
  });

  it('同じ車両へ乗り直す・乗車が解除されるとラジオを止める', async () => {
    const playing = await playKirakira();
    audio.updateEngine(false, 0);
    expect(playing.stopped).toBe(true);
    audio.updateEngine(true, 5, 1, 0.016, 'taxi');
    const first = audio['radio']['loop']?.source as unknown as TracedNode;
    expect(first).not.toBe(playing);
    audio.enterVehicleRadio(CAR_A);
    expect(first.stopped).toBe(true);

    audio.updateEngine(true, 5, 1, 0.016, 'taxi');
    const second = audio['radio']['loop']?.source as unknown as TracedNode;
    expect(second).not.toBe(first);
    audio['radio']['activeVehicleId'] = null;
    audio.updateEngine(true, 5, 1, 0.016, 'taxi');
    expect(second.stopped).toBe(true);
  });

  it('曲の読み込み中はラジオノイズをループし、読み込み完了で曲へ切り替えてノイズを止める', async () => {
    const curiosity = RADIO_STATIONS.findIndex((s) => s.assetKey === 'bgm/radio_curiosity');
    audio.toggleRadioFilter();
    audio.enterVehicleRadio(CAR_A, () => 0);
    audio.selectRadioStation(curiosity);
    audio.updateEngine(true, 5, 1, 0.016, 'taxi');
    const staticLoop = audio['radio']['staticLoop'];
    const staticSrc = staticLoop?.source as unknown as TracedNode;
    expect(staticSrc).toMatchObject({ loop: true, started: true });
    expect(staticSrc.buffer).toBe(audio['radio']['staticBuffer']);
    const filter = staticLoop?.filter as unknown as TracedNode;
    expect(filter.type).toBe('allpass');
    expect(filter.frequency.value).toBe(1000);

    const staticBuffer = audio['radio']['staticBuffer'];
    audio.selectRadioStation(1);
    audio.selectRadioStation(curiosity);
    audio.updateEngine(true, 5, 1, 0.016, 'taxi');
    expect(audio['radio']['staticBuffer']).toBe(staticBuffer);
    const restarted = audio['radio']['staticLoop']?.source as unknown as TracedNode;

    fake.release('assets/bgm/radio_curiosity.ogg');
    await flushPromises();
    audio.updateEngine(true, 5, 1, 0.016, 'taxi');
    expect(restarted).toMatchObject({ stopped: true, disconnected: true });
    expect(audio['radio']['loop']?.key).toBe('bgm/radio_curiosity');
  });
});

describe('AudioEngine の曲を取得できない局のプロシージャル再生', () => {
  let fake: TracedAudio;
  let audio: AudioEngine;

  beforeEach(async () => {
    fake = installTracedAudio();
    audio = new AudioEngine();
    audio.unlock();
    await flushPromises();
    stubAudioFetch();
    audio.enterVehicleRadio(CAR_A, sequence(0, 0, 0));
    audio.updateEngine(true, 5, 1, 0.016, 'taxi');
    await flushPromises();
    audio['radio']['timer'] = 0;
    audio['radio']['positionSec'] = 0;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    fake.restore();
  });

  it('拍ごとに音階の三角波を帯域フィルタ経由で鳴らし、端数の時間を次の拍へ持ち越す', () => {
    const beatSec = 60 / KIRAKIRA.tempoBpm / 2;
    audio.toggleRadioFilter();
    const before = fake.ofKind('oscillator').length;
    audio.updateEngine(true, 5, 1, beatSec * 1.5, 'taxi');
    const notes = fake.ofKind('oscillator').slice(before);
    expect(notes).toHaveLength(1);
    const [osc] = notes;
    expect(osc.type).toBe('triangle');
    expect(osc.frequency.calls[0]).toEqual({ method: 'setValueAtTime', value: KIRAKIRA.notesHz[0], time: 0 });
    expect(osc.stopTime).toBeCloseTo(beatSec * 0.95);
    const filter = osc.targets[0] as TracedNode;
    expect(filter.type).toBe('allpass');
    expect(filter.frequency.value).toBe(1200);
    const gain = filter.targets[0] as TracedNode;
    expect(gain.gain.calls[1]).toMatchObject({ method: 'exponentialRampToValueAtTime', value: 0.001 });
    expect(gain.gain.calls[1].time).toBeCloseTo(beatSec * 0.9);
    expect(gain.targets).toEqual([audio['bgmGain']]);
    expect(audio['radio']['positionSec']).toBeCloseTo(beatSec * 1.5);

    audio.updateEngine(true, 5, 1, beatSec * 0.4, 'taxi');
    expect(fake.ofKind('oscillator').length - before).toBe(1);
    audio.updateEngine(true, 5, 1, beatSec * 0.2, 'taxi');
    expect(fake.ofKind('oscillator').length - before).toBe(2);
    expect(fake.ofKind('oscillator').at(-1)?.frequency.calls[0].value).toBe(KIRAKIRA.notesHz[1]);
  });
});
