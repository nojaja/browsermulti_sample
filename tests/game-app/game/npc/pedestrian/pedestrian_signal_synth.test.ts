import { describe, expect, it, vi } from 'vitest';
import {
  computePedestrianSignalGain,
  getTokenDurationSec,
  KOITO_1015_DEFAULT_PARAMS,
  type Koito1015Params,
  Koito1015SynthEngine,
  PedestrianSignalScheduler,
  type PedestrianSignalSink,
  type SoundToken,
  type SpeakerSide,
} from '../../../../../src/game-app/engine/audio/PedestrianSignalAudio';
import {
  createRecordingAudioContext,
  type RecordedBuffer,
  type RecordedCall,
  type RecordedNode,
  type RecordedParam,
  type RecordingAudio,
} from '../../../../helpers/audio/recordingAudioGraph';

/** 既定と異なる値で、パラメータの使い方（掛け算・割り算の取り違え）を見分けるための合成パラメータ */
const CUSTOM: Koito1015Params = {
  piyoRestSec: 0.9,
  kakkoRestSec: 1.1,
  pitchScale: 1.5,
  piyoStartHz: 2000,
  piyoEndHz: 1400,
  kakkoHiHz: 800,
  kakkoRatio: 1.3,
  kakkoGapMs: 200,
  hornResonance: 0.5,
  drive: 0.2,
  stereoWidth: 0.3,
  reverbMix: 0.5,
};
/** スケジューラの発音記録（トークン/スピーカー/音量、または音量を除いたもの） */
const P1A = 'PIYO_1/A';
const P2B = 'PIYO_2/B';
const K1A = 'KAKKO_1/A';
const K2B = 'KAKKO_2/B';
const P1A_03 = `${P1A}/0.3`;
const P2B_03 = `${P2B}/0.3`;
const K1A_03 = `${K1A}/0.3`;
const K2B_03 = `${K2B}/0.3`;
/** エンジン本体のノード数（voiceBus・dry・reverb・convolver） */
const ENGINE_NODES = 4;
/** スピーカーチェーンのノード数（入力・HPF・共振 4・シェイパ・LPF・距離ゲイン・定位） */
const CHAIN_NODES = 10;
/** 1 音節のノード数（エンベロープ・倍音 3×2・トランジェント 3） */
const SYLLABLE_NODES = 10;

/**
 * スケジュール呼び出しを近似比較する
 * @param param 対象
 * @param expected [メソッド, 値, 時刻] の列
 */
function expectCalls(param: RecordedParam, expected: Array<[RecordedCall['method'], number, number]>): void {
  expect(param.calls.map((c) => c.method)).toEqual(expected.map((e) => e[0]));
  for (const [i, [, value, time]] of expected.entries()) {
    expect(param.calls[i].value).toBeCloseTo(value, 9);
    expect(param.calls[i].time).toBeCloseTo(time, 9);
  }
}

/**
 * 波形の指定位置・総和・二乗和を基準値と比べる
 * @param data 波形
 * @param golden 基準値
 * @param golden.at 位置 → 値
 * @param golden.sum 総和
 * @param golden.sumSq 二乗和
 */
function expectWaveform(data: Float32Array, golden: { at: Record<number, number>; sum: number; sumSq: number }): void {
  for (const [i, v] of Object.entries(golden.at)) expect(data[Number(i)]).toBeCloseTo(v, 6);
  expect(data.reduce((p, v) => p + v, 0)).toBeCloseTo(golden.sum, 5);
  expect(data.reduce((p, v) => p + v * v, 0)).toBeCloseTo(golden.sumSq, 5);
}

/**
 * 記録付き AudioContext でエンジンを作る
 * @param sampleRate サンプルレート
 * @param params 合成パラメータ（省略時は既定）
 * @returns 記録とエンジン
 */
function setupEngine(sampleRate = 8000, params?: Koito1015Params): RecordingAudio & { engine: Koito1015SynthEngine } {
  const audio = createRecordingAudioContext(sampleRate, 2);
  const engine =
    params === undefined
      ? new Koito1015SynthEngine(audio.ctx, audio.destination)
      : new Koito1015SynthEngine(audio.ctx, audio.destination, params);
  return { ...audio, engine };
}

describe('Koito1015SynthEngine の出力バス', () => {
  it('voiceBus から dry と残響へ分岐し、残響量に応じた比率で出力先へ合流する', () => {
    const audio = setupEngine(1000, CUSTOM);
    const [voice, dry, reverb, conv] = audio.nodes;
    expect(audio.nodes.map((n) => n.kind)).toEqual(['gain', 'gain', 'gain', 'convolver']);
    expect(voice.gain.value).toBe(1);
    expect(dry.gain.value).toBeCloseTo(1 - 0.5 * 0.4, 9);
    expect(reverb.gain.value).toBe(0.5);
    expect(voice.targets).toEqual([dry, conv]);
    expect(conv.targets).toEqual([reverb]);
    expect(dry.targets).toEqual([audio.destination]);
    expect(reverb.targets).toEqual([audio.destination]);
  });

  it('既定パラメータでは残響量 0.18 で合成する', () => {
    const audio = setupEngine(1000);
    expect(audio.nodes[1].gain.value).toBeCloseTo(1 - 0.18 * 0.4, 9);
    expect(audio.nodes[2].gain.value).toBe(0.18);
  });

  it('0.36 秒のステレオ IR に減衰ノイズと左右で時刻の違う 2 つの反射を書き込む', () => {
    const audio = setupEngine(1000);
    const ir = audio.nodes[3].buffer as RecordedBuffer;
    expect([ir.numberOfChannels, ir.length, ir.sampleRate]).toEqual([2, 360, 1000]);
    expectWaveform(ir.channels[0], {
      at: {
        0: -0.2243092,
        1: 0.4005468,
        25: 0.0292581,
        26: 0.4849756,
        30: -0.1860659,
        52: 0.400258,
        58: -0.1063644,
        359: 0,
      },
      sum: -0.7413322,
      sumSq: 3.4566045,
    });
    expectWaveform(ir.channels[1], {
      at: {
        0: 0.0232057,
        1: -0.1820599,
        25: 0.2612081,
        26: -0.257982,
        30: 0.1825843,
        52: 0.0707464,
        58: -0.2021101,
        359: 0,
      },
      sum: 0.0415195,
      sumSq: 3.6525364,
    });
  });

  it('サンプルレートが変わると反射の位置もサンプル単位で移る', () => {
    const audio = setupEngine(8000);
    const ir = audio.nodes[3].buffer as RecordedBuffer;
    expect(ir.length).toBe(2880);
    expectWaveform(ir.channels[0], {
      at: { 0: -0.2243092, 1: 0.4036793, 1440: 0.03125 },
      sum: -1.5986369,
      sumSq: 26.3218693,
    });
    expectWaveform(ir.channels[1], { at: { 0: 0.3242233, 1: -0.1623349 }, sum: 11.7973161, sumSq: 26.8737568 });
  });
});

describe('Koito1015SynthEngine の即時遮断', () => {
  it('現在の音量から 20ms で絞り、30ms 後に音量 1 へ戻す', () => {
    const audio = setupEngine();
    const voice = audio.nodes[0];
    voice.gain.value = 0.6;
    audio.engine.emergencyMute();
    expectCalls(voice.gain, [
      ['cancelScheduledValues', 2, 2],
      ['setValueAtTime', 0.6, 2],
      ['linearRampToValueAtTime', 0.0001, 2.02],
      ['setValueAtTime', 1, 2.03],
    ]);
  });
});

/**
 * スピーカーチェーン（HPF → 共振 4 段 → 飽和 → LPF → 距離ゲイン → 定位 → voiceBus）を検証する
 * @param audio 記録
 * @param from チェーン先頭のノード位置
 * @param spec 期待値
 * @param spec.side スピーカー側
 * @param spec.gain 音量
 * @param spec.params 合成パラメータ
 * @param spec.now 開始時刻
 * @returns チェーンの入力ノード
 */
function expectSpeakerChain(
  audio: RecordingAudio,
  from: number,
  spec: { side: SpeakerSide; gain: number; params: Koito1015Params; now: number },
): RecordedNode {
  const nodes = audio.nodes.slice(from, from + CHAIN_NODES);
  const [input, hpf, , , , , shaper, lpf, dist, panner] = nodes;
  const peaks = nodes.slice(2, 6);
  const { now, params } = spec;
  expect(nodes.map((n) => n.kind)).toEqual([
    'gain',
    'filter',
    'filter',
    'filter',
    'filter',
    'filter',
    'shaper',
    'filter',
    'gain',
    'panner',
  ]);
  expect(input.gain.value).toBe(1);
  expect(hpf.type).toBe('highpass');
  expectCalls(hpf.frequency, [['setValueAtTime', 380, now]]);
  expect(hpf.Q.value).toBe(0.85);
  const resDb = params.hornResonance * 4.8;
  for (const [i, ratio] of [1.0, 1.48, 2.13, 2.89].entries()) {
    expect(peaks[i].type).toBe('peaking');
    expectCalls(peaks[i].frequency, [['setValueAtTime', 1050 * ratio, now]]);
    expect(peaks[i].Q.value).toBeCloseTo(2.6 + i * 0.5, 9);
    expectCalls(peaks[i].gain, [['setValueAtTime', resDb * (1 - i * 0.16), now]]);
  }
  const k = 1 + params.drive * 5.5;
  const curve = shaper.curve as Float32Array;
  expect(curve).toHaveLength(1024);
  for (const i of [0, 256, 512, 700, 1023])
    expect(curve[i]).toBeCloseTo(Math.tanh(k * ((i * 2) / 1024 - 1)) / Math.tanh(k), 6);
  expect(shaper.oversample).toBe('2x');
  expect(lpf.type).toBe('lowpass');
  expectCalls(lpf.frequency, [['setValueAtTime', spec.side === 'B' ? 4200 : 5200, now]]);
  expect(lpf.Q.value).toBe(0.7);
  expectCalls(dist.gain, [['setValueAtTime', (spec.side === 'B' ? 0.84 : 1) * spec.gain, now]]);
  expectCalls(panner.pan, [['setValueAtTime', spec.side === 'A' ? -params.stereoWidth : params.stereoWidth, now]]);
  expect(input.targets).toEqual([hpf]);
  expect(hpf.targets).toEqual([peaks[0]]);
  for (let i = 0; i < 3; i++) expect(peaks[i].targets).toEqual([peaks[i + 1]]);
  expect(peaks[3].targets).toEqual([shaper]);
  expect(shaper.targets).toEqual([lpf]);
  expect(lpf.targets).toEqual([dist]);
  expect(dist.targets).toEqual([panner]);
  expect(panner.targets).toEqual([audio.nodes[0]]);
  return input;
}

/**
 * 音節（エンベロープ → 倍音 3 本 → 過渡ノイズ）の共通部分を検証する
 * @param nodes 音節のノード列
 * @param dest 出力先（スピーカーチェーンの入力）
 * @param spec 期待値
 * @param spec.start 開始時刻
 * @param spec.dur 音長
 * @param spec.env エンベロープの [アタック, サステイン終了, ピーク, サステイン]
 * @param spec.amps 倍音の振幅
 * @param spec.transient 過渡ノイズの [長さ, 中心周波数, 音量]
 * @param spec.noiseLength 過渡ノイズのサンプル数
 */
function expectSyllable(
  nodes: RecordedNode[],
  dest: RecordedNode,
  spec: {
    start: number;
    dur: number;
    env: [number, number, number, number];
    amps: number[];
    transient: [number, number, number];
    noiseLength: number;
  },
): void {
  const [env] = nodes;
  const { start, dur } = spec;
  const [atk, sus, peak, susGain] = spec.env;
  expect(nodes.map((n) => n.kind)).toEqual([
    'gain',
    'oscillator',
    'gain',
    'oscillator',
    'gain',
    'oscillator',
    'gain',
    'source',
    'filter',
    'gain',
  ]);
  expectCalls(env.gain, [
    ['setValueAtTime', 0.0001, start],
    ['linearRampToValueAtTime', peak, start + atk],
    ['linearRampToValueAtTime', susGain, start + sus],
    ['exponentialRampToValueAtTime', 0.0001, start + dur],
  ]);
  expect(env.targets).toEqual([dest]);
  for (let i = 0; i < 3; i++) {
    const osc = nodes[1 + i * 2];
    const hGain = nodes[2 + i * 2];
    expect(osc.type).toBe('sine');
    expect(hGain.gain.value).toBe(spec.amps[i]);
    expect(osc.targets).toEqual([hGain]);
    expect(hGain.targets).toEqual([env]);
    expect(osc.startTime).toBeCloseTo(start, 9);
    expect(osc.stopTime).toBeCloseTo(start + dur + 0.015, 9);
  }
  const [src, bpf, g] = nodes.slice(7);
  const [, center, gainVal] = spec.transient;
  const buf = src.buffer as RecordedBuffer;
  expect([buf.numberOfChannels, buf.length]).toEqual([1, spec.noiseLength]);
  expect(Math.abs(buf.channels[0][0])).toBe(0);
  expect(bpf.type).toBe('bandpass');
  expectCalls(bpf.frequency, [['setValueAtTime', center, start]]);
  expect(bpf.Q.value).toBe(3.2);
  expectCalls(g.gain, [['setValueAtTime', gainVal, start]]);
  expect(src.targets).toEqual([bpf]);
  expect(bpf.targets).toEqual([g]);
  expect(g.targets).toEqual([dest]);
  expect(src.startTime).toBeCloseTo(start, 9);
}

/**
 * ピヨの周波数スイープ（立ち上がり → ピーク → 終端へ指数減衰）の期待値を作る
 * @param params 合成パラメータ
 * @param mult 倍音次数
 * @returns 28 点の周波数
 */
function piyoCurve(params: Koito1015Params, mult: number): number[] {
  const dur = 0.175;
  const tPeak = dur * 0.115;
  const fStart = params.piyoStartHz * params.pitchScale;
  const fPeak = fStart * 1.055;
  const fEnd = params.piyoEndHz * params.pitchScale;
  return Array.from({ length: 28 }, (_, i) => {
    const t = (i / 27) * dur;
    const f =
      t < tPeak
        ? fStart + (fPeak - fStart) * Math.sin((Math.PI / 2) * (t / tPeak))
        : fEnd + (fPeak - fEnd) * Math.exp(-2.8 * ((t - tPeak) / (dur - tPeak)));
    return f * mult;
  });
}

/**
 * ピヨ 1 音節を検証する
 * @param nodes 音節のノード列
 * @param dest 出力先
 * @param params 合成パラメータ
 * @param start 開始時刻
 * @param noiseLength 過渡ノイズのサンプル数
 */
function expectPiyo(
  nodes: RecordedNode[],
  dest: RecordedNode,
  params: Koito1015Params,
  start: number,
  noiseLength: number,
): void {
  const dur = 0.175;
  const fPeak = params.piyoStartHz * params.pitchScale * 1.055;
  expectSyllable(nodes, dest, {
    start,
    dur,
    env: [dur * 0.07, dur * 0.74, 0.55, 0.46],
    amps: [1, 0.14, 0.055],
    transient: [0.018, fPeak * 1.12, 0.045],
    noiseLength,
  });
  for (let i = 0; i < 3; i++) {
    const osc = nodes[1 + i * 2];
    expect(osc.frequency.curves).toHaveLength(1);
    const c = osc.frequency.curves[0];
    expect(c.time).toBeCloseTo(start, 9);
    expect(c.duration).toBe(dur);
    const expected = piyoCurve(params, i + 1);
    expect(c.values).toHaveLength(28);
    for (const [j, v] of expected.entries()) expect(c.values[j]).toBeCloseTo(v, 2);
  }
}

/**
 * カッコー系 1 音節を検証する
 * @param nodes 音節のノード列
 * @param dest 出力先
 * @param spec 期待値
 * @param spec.start 開始時刻
 * @param spec.dur 音長
 * @param spec.freq 基本周波数
 * @param spec.release リリース長
 * @param spec.noiseLength 過渡ノイズのサンプル数
 */
function expectKakko(
  nodes: RecordedNode[],
  dest: RecordedNode,
  spec: { start: number; dur: number; freq: number; release: number; noiseLength: number },
): void {
  const { start, dur, freq } = spec;
  const atk = Math.min(0.014, dur * 0.12);
  const sus = dur - spec.release;
  expectSyllable(nodes, dest, {
    start,
    dur,
    env: [atk, sus, 0.62, 0.54],
    amps: [1, 0.16, 0.07],
    transient: [0.016, freq * 1.4, 0.038],
    noiseLength: spec.noiseLength,
  });
  for (let i = 0; i < 3; i++) {
    const mult = i + 1;
    expectCalls(nodes[1 + i * 2].frequency, [
      ['setValueAtTime', freq * 0.985 * mult, start],
      ['linearRampToValueAtTime', freq * mult, start + 0.015],
      ['setValueAtTime', freq * mult, start + sus],
      ['linearRampToValueAtTime', freq * 0.992 * mult, start + dur],
    ]);
  }
}

/**
 * トークンを 1 つ鳴らし、スピーカーチェーンの入力と音節ノード列を返す
 * @param token トークン
 * @param side スピーカー側
 * @param params 合成パラメータ
 * @param sampleRate サンプルレート
 * @returns 記録・チェーン入力・音節ごとのノード列・開始時刻
 */
function trigger(token: SoundToken, side: SpeakerSide, params: Koito1015Params, sampleRate = 8000) {
  const audio = setupEngine(sampleRate, params);
  audio.engine.triggerToken(token, side, 0.4);
  const now = 2.008;
  const input = expectSpeakerChain(audio, ENGINE_NODES, { side, gain: 0.4, params, now });
  const rest = audio.nodes.slice(ENGINE_NODES + CHAIN_NODES);
  const syllables = Array.from({ length: rest.length / SYLLABLE_NODES }, (_, i) =>
    rest.slice(i * SYLLABLE_NODES, (i + 1) * SYLLABLE_NODES),
  );
  return { audio, input, syllables, now };
}

describe('Koito1015SynthEngine の発音', () => {
  it('発音時は 8ms 先で voiceBus の予約を取り消して音量 1 に戻す', () => {
    const { audio, now } = trigger('PIYO_1', 'A', CUSTOM);
    expectCalls(audio.nodes[0].gain, [
      ['cancelScheduledValues', now, now],
      ['setValueAtTime', 1, now],
    ]);
  });

  it('ピヨ（A 側）は 1 音節を周波数スイープで鳴らす', () => {
    const { input, syllables, now } = trigger('PIYO_1', 'A', CUSTOM);
    expect(syllables).toHaveLength(1);
    expectPiyo(syllables[0], input, CUSTOM, now, 144);
  });

  it('ピヨピヨ（B 側）は 0.255 秒ずらして 2 音節を鳴らす', () => {
    const { input, syllables, now } = trigger('PIYO_2', 'B', CUSTOM);
    expect(syllables).toHaveLength(2);
    expectPiyo(syllables[0], input, CUSTOM, now, 144);
    expectPiyo(syllables[1], input, CUSTOM, now + 0.255, 144);
  });

  it('既定パラメータのピヨは 2300 Hz から立ち上がり 1540 Hz へ下がる', () => {
    const { input, syllables, now } = trigger('PIYO_1', 'A', KOITO_1015_DEFAULT_PARAMS);
    expectPiyo(syllables[0], input, KOITO_1015_DEFAULT_PARAMS, now, 144);
    expect(syllables[0][1].frequency.curves[0].values[0]).toBeCloseTo(2300, 2);
  });

  it('カッコーは高音 0.115 秒 → 休止 → 低音 0.24 秒の 2 音節', () => {
    const { input, syllables, now } = trigger('KAKKO_1', 'A', CUSTOM);
    const fH = 800 * 1.5;
    expect(syllables).toHaveLength(2);
    expectKakko(syllables[0], input, { start: now, dur: 0.115, freq: fH, release: 0.028, noiseLength: 128 });
    expectKakko(syllables[1], input, {
      start: now + 0.115 + 0.2,
      dur: 0.24,
      freq: fH / 1.3,
      release: 0.055,
      noiseLength: 128,
    });
  });

  it('カカッコーは高音 2 音節 → 休止 → 低音の 3 音節', () => {
    const { input, syllables, now } = trigger('KAKKO_2', 'B', CUSTOM);
    const fH = 800 * 1.5;
    expect(syllables).toHaveLength(3);
    expectKakko(syllables[0], input, { start: now, dur: 0.1, freq: fH, release: 0.024, noiseLength: 128 });
    expectKakko(syllables[1], input, { start: now + 0.17, dur: 0.11, freq: fH, release: 0.026, noiseLength: 128 });
    expectKakko(syllables[2], input, {
      start: now + 0.17 + 0.11 + 0.2,
      dur: 0.24,
      freq: fH / 1.3,
      release: 0.055,
      noiseLength: 128,
    });
  });

  it('過渡ノイズは中心周波数をシードにした決定論的ノイズに正弦窓を掛け、最短 64 サンプル', () => {
    const lo = trigger('KAKKO_1', 'A', KOITO_1015_DEFAULT_PARAMS, 1000);
    const [first] = lo.audio.buffers.slice(1);
    expect(first.length).toBe(64);
    expectWaveform(first.channels[0], {
      at: { 0: 0, 1: 0.0332008, 10: 0.4580195, 32: -0.6508035, 63: -0.004913 },
      sum: -3.8292971,
      sumSq: 12.1081083,
    });
    const hi = trigger('PIYO_1', 'A', KOITO_1015_DEFAULT_PARAMS, 8000);
    const [piyo] = hi.audio.buffers.slice(1);
    expect(piyo.length).toBe(144);
    expectWaveform(piyo.channels[0], {
      at: { 0: 0, 1: 0.0132141, 10: 0.054225, 72: 0.4018094, 143: 0.0091052 },
      sum: 0.1942395,
      sumSq: 24.5990855,
    });
  });
});

describe('getTokenDurationSec', () => {
  it('各トークンの発音長は音節長と休止（kakkoGapMs）の合計', () => {
    expect(getTokenDurationSec('PIYO_1')).toBeCloseTo(0.175, 12);
    expect(getTokenDurationSec('PIYO_2')).toBeCloseTo(0.43, 12);
    expect(getTokenDurationSec('KAKKO_1')).toBeCloseTo(0.725, 12);
    expect(getTokenDurationSec('KAKKO_2')).toBeCloseTo(0.89, 12);
    expect(getTokenDurationSec('KAKKO_1', CUSTOM)).toBeCloseTo(0.555, 12);
    expect(getTokenDurationSec('KAKKO_2', CUSTOM)).toBeCloseTo(0.72, 12);
    expect(getTokenDurationSec('PIYO_2', CUSTOM)).toBeCloseTo(0.43, 12);
  });
});

describe('computePedestrianSignalGain', () => {
  it('距離に比例して減衰し、負の距離は 0m として扱い、55m ちょうどと非有限値は 0', () => {
    expect(computePedestrianSignalGain(27.5)).toBeCloseTo(0.06, 12);
    expect(computePedestrianSignalGain(-10)).toBeCloseTo(0.12, 12);
    expect(computePedestrianSignalGain(54.999)).toBeGreaterThan(0);
    expect(computePedestrianSignalGain(55)).toBe(0);
    expect(computePedestrianSignalGain(Number.NaN)).toBe(0);
  });
});

/**
 * 発音と遮断を記録するシンクとスケジューラを作る
 * @param params 鳴き交わしパラメータ
 * @returns 記録とスケジューラ
 */
function scheduler(params?: Koito1015Params) {
  const emitted: string[] = [];
  const mute = vi.fn();
  const sink: PedestrianSignalSink = {
    /**
     * @param token トークン
     * @param side スピーカー側
     * @param gain 音量
     */
    triggerToken(token, side, gain) {
      emitted.push(`${token}/${side}/${gain}`);
    },
    emergencyMute: mute,
  };
  const s = params === undefined ? new PedestrianSignalScheduler(sink) : new PedestrianSignalScheduler(sink, params);
  return { s, emitted, mute };
}

describe('PedestrianSignalScheduler の境界', () => {
  it('発音長ちょうどで休止へ移り、休止長ちょうどで対向側が鳴る', () => {
    const { s, emitted } = scheduler();
    s.update('t', 'piyo', 0.3, 0);
    s.update('t', 'piyo', 0.3, 0.175);
    s.update('t', 'piyo', 0.3, 1.25);
    expect(emitted).toEqual([P1A_03, P2B_03]);
    s.update('t', 'piyo', 0.3, 0.43);
    s.update('t', 'piyo', 0.3, 1.2499);
    expect(emitted).toHaveLength(2);
    s.update('t', 'piyo', 0.3, 0.0001);
    expect(emitted).toEqual([P1A_03, P2B_03, P1A_03]);
  });

  it('発音長に届かなければ休止に入らない', () => {
    const { s, emitted } = scheduler();
    s.update('t', 'piyo', 0.3, 0);
    s.update('t', 'piyo', 0.3, 0.1749);
    s.update('t', 'piyo', 0.3, 1.25);
    expect(emitted).toHaveLength(1);
  });

  it('カッコー系の後はカッコー用の休止長を使う', () => {
    const { s, emitted } = scheduler(CUSTOM);
    s.update('t', 'kakko', 0.3, 0);
    s.update('t', 'kakko', 0.3, 0.555);
    s.update('t', 'kakko', 0.3, 0.9);
    expect(emitted).toEqual([K1A_03]);
    s.update('t', 'kakko', 0.3, 0.2);
    expect(emitted).toEqual([K1A_03, K2B_03]);
  });

  it('スクランブルはピヨの後はピヨの休止、カッコーの後はカッコーの休止で 4 音を巡回する', () => {
    const { s, emitted } = scheduler(CUSTOM);
    s.update('t', 'scramble', 1, 0);
    s.update('t', 'scramble', 1, 0.175);
    s.update('t', 'scramble', 1, 0.9);
    s.update('t', 'scramble', 1, 0.43);
    s.update('t', 'scramble', 1, 0.9);
    s.update('t', 'scramble', 1, 0.555);
    s.update('t', 'scramble', 1, 0.9);
    expect(emitted.map((e) => e.split('/').slice(0, 2).join('/'))).toEqual([P1A, P2B, K1A]);
    s.update('t', 'scramble', 1, 0.2);
    s.update('t', 'scramble', 1, 0.72);
    s.update('t', 'scramble', 1, 0.9);
    expect(emitted).toHaveLength(4);
    s.update('t', 'scramble', 1, 0.2);
    expect(emitted.map((e) => e.split('/').slice(0, 2).join('/'))).toEqual([P1A, P2B, K1A, K2B, P1A]);
  });

  it('負の経過時間ではタイマーを戻さない', () => {
    const { s, emitted } = scheduler();
    s.update('t', 'piyo', 0.3, 0);
    s.update('t', 'piyo', 0.3, 0.1);
    s.update('t', 'piyo', 0.3, -5);
    s.update('t', 'piyo', 0.3, 0.075);
    s.update('t', 'piyo', 0.3, 1.25);
    expect(emitted).toHaveLength(2);
  });

  it('音量 0 は無音扱いで遮断し、わずかでも正なら鳴らす', () => {
    const { s, emitted, mute } = scheduler();
    s.update('t', 'piyo', 0, 0);
    expect(emitted).toEqual([]);
    expect(mute).not.toHaveBeenCalled();
    s.update('t', 'piyo', 0.001, 0);
    expect(emitted).toEqual(['PIYO_1/A/0.001']);
    s.update('t', 'piyo', 0, 0.1);
    expect(mute).toHaveBeenCalledTimes(1);
    s.update('t', 'piyo', 0, 0.1);
    expect(mute).toHaveBeenCalledTimes(1);
  });

  it('無音から戻ると同じ交差点・同じモードでも A 側から鳴らし直す', () => {
    const { s, emitted } = scheduler();
    s.update('t', 'kakko', 0.3, 0);
    s.update('t', 'none', 0.3, 0);
    s.update('t', 'kakko', 0.3, 0);
    expect(emitted).toEqual([K1A_03, K1A_03]);
  });

  it('交差点かモードが変わると A 側から鳴らし直し、スクランブルは 1 音目から', () => {
    const { s, emitted } = scheduler();
    s.update('t', 'scramble', 0.3, 0);
    s.update('t', 'scramble', 0.3, 0.175);
    s.update('t', 'scramble', 0.3, 1.25);
    s.update('u', 'scramble', 0.3, 0);
    s.update('u', 'piyo', 0.3, 0);
    s.update('u', 'piyo', 0.3, 0.01);
    expect(emitted.map((e) => e.split('/').slice(0, 2).join('/'))).toEqual([P1A, P2B, P1A, P1A]);
  });

  it('reset は鳴動中なら遮断して初期化し、待機中なら遮断しない', () => {
    const { s, emitted, mute } = scheduler();
    s.reset();
    expect(mute).not.toHaveBeenCalled();
    s.update('t', 'kakko', 0.3, 0);
    s.reset();
    expect(mute).toHaveBeenCalledTimes(1);
    s.reset();
    expect(mute).toHaveBeenCalledTimes(1);
    s.update('t', 'kakko', 0.3, 0);
    s.update('t', 'kakko', 0.3, 0.725);
    s.update('t', 'kakko', 0.3, 1.25);
    expect(emitted).toEqual([K1A_03, K1A_03]);
    s.update('t', 'kakko', 0.3, 0.25);
    expect(emitted).toHaveLength(3);
  });

  it('reset 後はスクランブルも 1 音目、休止はピヨ用から始める', () => {
    const { s, emitted } = scheduler();
    s.update('t', 'scramble', 0.3, 0);
    s.update('t', 'scramble', 0.3, 0.175);
    s.update('t', 'scramble', 0.3, 1.25);
    s.reset();
    s.update('t', 'scramble', 0.3, 0);
    expect(emitted.at(-1)).toBe(P1A_03);
  });
});
