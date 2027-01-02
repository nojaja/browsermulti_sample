import { afterEach, describe, expect, it, vi } from 'vitest';
import { JRE_IKST_010_01_MML, parseDepartureMml } from '../../../../src/game-app/engine/audio/DepartureMml';
import {
  ATOS_CHIME_NOTES,
  computeTrainChimeGain,
  TRAIN_CHIME_MAX_DISTANCE,
  TRAIN_CHIME_MAX_GAIN,
  type TrainChimePlayback,
  TrainChimeSynth,
} from '../../../../src/game-app/engine/audio/TrainChimeAudio';
import {
  createRecordingAudioContext,
  type RecordedBuffer,
  type RecordedCall,
  type RecordedNode,
  type RecordedParam,
  type RecordingAudio,
} from '../../../helpers/audio/recordingAudioGraph';

/** exponentialRamp の下限ゲイン（実装と同じ値） */
const MIN_GAIN = 0.0001;
/** PA バス（バスゲイン 1 + 入力〜コンボルバ 8）のノード数 */
const PA_BUS_NODES = 9;
/** モードを 1 つも省かない ATOS 1 音分のノード数（出力 1 + 基音 4 + FM 4 + モード 6 + 打撃ノイズ 3） */
const ATOS_NOTE_NODES = 18;

/**
 * シンセと記録付き AudioContext を作る
 * @param sampleRate サンプルレート [Hz]
 * @param currentTime 現在時刻 [s]
 * @param mml 発車メロディの MML（省略時は既定）
 * @returns 記録とシンセ
 */
function setup(sampleRate = 48000, currentTime = 1, mml?: string): RecordingAudio & { synth: TrainChimeSynth } {
  const audio = createRecordingAudioContext(sampleRate, currentTime);
  const synth =
    mml === undefined
      ? new TrainChimeSynth(audio.ctx, audio.destination)
      : new TrainChimeSynth(audio.ctx, audio.destination, mml);
  return { ...audio, synth };
}

/**
 * 記録付きの音声の時刻を進める
 * @param audio 記録
 * @param sec 時刻 [s]
 */
function setClock(audio: RecordingAudio, sec: number): void {
  Object.assign(audio.ctx, { currentTime: sec });
}

/**
 * 再生中の音を、鳴り終わるまで 0.1 秒ずつ進める
 * @param audio 記録
 * @param playback 再生中の音
 * @param distance 聞く位置までの距離 [m]
 * @param onStep 1 回進めるたびの処理（今の時刻を渡す）
 */
function playToEnd(
  audio: RecordingAudio,
  playback: TrainChimePlayback,
  distance: number,
  onStep: (now: number) => void = () => {},
): void {
  while (playback.setDistance(distance)) {
    onStep(audio.ctx.currentTime);
    setClock(audio, audio.ctx.currentTime + 0.1);
  }
}

/**
 * スケジュール呼び出しが期待どおりか（数値は近似比較）を検証する
 * @param param 対象パラメータ
 * @param expected 期待する [メソッド, 値, 時刻] の列
 */
function expectCalls(param: RecordedParam, expected: Array<[RecordedCall['method'], number, number]>): void {
  expect(param.calls.map((c) => c.method)).toEqual(expected.map((e) => e[0]));
  for (const [i, [, value, time]] of expected.entries()) {
    expect(param.calls[i].value).toBeCloseTo(value, 9);
    expect(param.calls[i].time).toBeCloseTo(time, 9);
  }
}

/**
 * 発振器 1 本＋エンベロープ 1 段の減衰トーンを検証する
 * @param osc 発振器
 * @param env エンベロープのゲイン
 * @param spec 期待値
 * @param spec.freq 周波数 [Hz]
 * @param spec.type 波形
 * @param spec.detune デチューン [cents]（0 なら呼び出し無し）
 * @param spec.amp ピーク振幅
 * @param spec.start 開始時刻 [s]
 * @param spec.decay 減衰時間 [s]
 * @param spec.stop 停止時刻 [s]
 * @param spec.dest 出力先
 */
function expectTone(
  osc: RecordedNode,
  env: RecordedNode,
  spec: {
    freq: number;
    type: string;
    detune: number;
    amp: number;
    start: number;
    decay: number;
    stop: number;
    dest: unknown;
  },
): void {
  expect([osc.kind, env.kind, osc.type]).toEqual(['oscillator', 'gain', spec.type]);
  expectCalls(osc.frequency, [['setValueAtTime', spec.freq, spec.start]]);
  expectCalls(osc.detune, spec.detune === 0 ? [] : [['setValueAtTime', spec.detune, spec.start]]);
  expectCalls(env.gain, [
    ['setValueAtTime', MIN_GAIN, spec.start],
    ['linearRampToValueAtTime', spec.amp, spec.start + 0.003],
    ['exponentialRampToValueAtTime', MIN_GAIN, spec.start + spec.decay],
  ]);
  expect(osc.targets).toEqual([env]);
  expect(env.targets).toEqual([spec.dest]);
  expect(osc.startTime).toBeCloseTo(spec.start, 9);
  expect(osc.stopTime).toBeCloseTo(spec.stop, 9);
}

/**
 * 過渡打撃ノイズ（音源 → バンドパス → ゲイン）を検証する
 * @param nodes [音源, バンドパス, ゲイン]
 * @param noise 共有ノイズバッファ
 * @param spec 期待値
 * @param spec.center 中心周波数 [Hz]
 * @param spec.q Q 値
 * @param spec.amp ピーク振幅
 * @param spec.dur 減衰時間 [s]
 * @param spec.start 開始時刻 [s]
 * @param spec.dest 出力先
 */
function expectTransient(
  nodes: RecordedNode[],
  noise: RecordedBuffer,
  spec: { center: number; q: number; amp: number; dur: number; start: number; dest: unknown },
): void {
  const [src, bpf, ng] = nodes;
  expect([src.kind, bpf.kind, bpf.type, ng.kind]).toEqual(['source', 'filter', 'bandpass', 'gain']);
  expect(src.buffer).toBe(noise);
  expectCalls(bpf.frequency, [['setValueAtTime', spec.center, spec.start]]);
  expect(bpf.Q.value).toBe(spec.q);
  expectCalls(ng.gain, [
    ['setValueAtTime', MIN_GAIN, spec.start],
    ['linearRampToValueAtTime', spec.amp, spec.start + 0.002],
    ['exponentialRampToValueAtTime', MIN_GAIN, spec.start + spec.dur],
  ]);
  expect(src.targets).toEqual([bpf]);
  expect(bpf.targets).toEqual([ng]);
  expect(ng.targets).toEqual([spec.dest]);
  expect(src.startTime).toBeCloseTo(spec.start, 9);
  expect(src.stopTime).toBeCloseTo(spec.start + spec.dur + 0.02, 9);
}

/**
 * 駅ホーム PA バス（EQ → tanh 飽和 → dry / 残響 wet）を検証する
 * @param nodes 再生 1 回分の先頭ノード列
 * @param audio 記録
 * @param spec 期待値
 * @param spec.gain バスゲイン
 * @param spec.hpf ハイパス [Hz]
 * @param spec.peak ピーキング [Hz]
 * @param spec.peakDb ピーキングゲイン [dB]
 * @param spec.drive tanh ドライブ
 * @param spec.wet 残響 Wet 量
 * @param spec.irLength IR のサンプル数
 * @returns PA 入力ノードと IR バッファ
 */
function expectPaBus(
  nodes: RecordedNode[],
  audio: RecordingAudio,
  spec: { gain: number; hpf: number; peak: number; peakDb: number; drive: number; wet: number; irLength: number },
): { input: RecordedNode; ir: RecordedBuffer } {
  const [bus, input, hpf, peak, lpf, shaper, dry, wet, convolver] = nodes;
  expect(nodes.slice(0, PA_BUS_NODES).map((n) => n.kind)).toEqual([
    'gain',
    'gain',
    'filter',
    'filter',
    'filter',
    'shaper',
    'gain',
    'gain',
    'convolver',
  ]);
  expect(bus.gain.value).toBe(spec.gain);
  expect(bus.targets).toEqual([audio.destination]);
  expect([hpf.type, hpf.frequency.value]).toEqual(['highpass', spec.hpf]);
  expect([peak.type, peak.frequency.value, peak.Q.value, peak.gain.value]).toEqual([
    'peaking',
    spec.peak,
    1.4,
    spec.peakDb,
  ]);
  expect([lpf.type, lpf.frequency.value]).toEqual(['lowpass', 7800]);
  const curve = shaper.curve as Float32Array;
  expect(curve).toHaveLength(1024);
  expect(curve[0]).toBeCloseTo(-1, 6);
  expect(curve[1023]).toBeCloseTo(1, 6);
  expect(curve[256]).toBeCloseTo(Math.tanh(spec.drive * (512 / 1023 - 1)) / Math.tanh(spec.drive), 6);
  expect(curve[700]).toBeCloseTo(Math.tanh(spec.drive * (1400 / 1023 - 1)) / Math.tanh(spec.drive), 6);
  expect(shaper.oversample).toBe('2x');
  expect(dry.gain.value).toBeCloseTo(1 - spec.wet * 0.3, 9);
  expect(wet.gain.value).toBe(spec.wet);
  expect(input.targets).toEqual([hpf]);
  expect(hpf.targets).toEqual([peak]);
  expect(peak.targets).toEqual([lpf]);
  expect(lpf.targets).toEqual([shaper]);
  expect(shaper.targets).toEqual([dry, convolver]);
  expect(convolver.targets).toEqual([wet]);
  expect(dry.targets).toEqual([bus]);
  expect(wet.targets).toEqual([bus]);
  const ir = convolver.buffer as RecordedBuffer;
  expect([ir.numberOfChannels, ir.length, ir.sampleRate]).toEqual([2, spec.irLength, audio.ctx.sampleRate]);
  return { input, ir };
}

/**
 * 波形の指定位置の値と二乗和・総和が基準値どおりかを検証する
 * @param data 波形
 * @param golden 基準値（位置ごとの値・二乗和・総和）
 * @param golden.at 位置 → 値
 * @param golden.sumSq 二乗和
 * @param golden.sum 総和
 */
function expectWaveform(data: Float32Array, golden: { at: Record<number, number>; sumSq: number; sum: number }): void {
  for (const [i, v] of Object.entries(golden.at)) expect(data[Number(i)]).toBeCloseTo(v, 6);
  expect(data.reduce((p, v) => p + v * v, 0)).toBeCloseTo(golden.sumSq, 5);
  expect(data.reduce((p, v) => p + v, 0)).toBeCloseTo(golden.sum, 5);
}

describe('computeTrainChimeGain', () => {
  it('距離の 2 乗で減衰し、負の距離は 0 m、非有限値と可聴距離以上は無音として扱う', () => {
    expect(computeTrainChimeGain(TRAIN_CHIME_MAX_DISTANCE / 2)).toBeCloseTo(TRAIN_CHIME_MAX_GAIN * 0.25, 12);
    expect(computeTrainChimeGain(-30)).toBeCloseTo(TRAIN_CHIME_MAX_GAIN, 12);
    expect(computeTrainChimeGain(TRAIN_CHIME_MAX_DISTANCE * 0.9)).toBeCloseTo(TRAIN_CHIME_MAX_GAIN * 0.01, 12);
    expect(computeTrainChimeGain(Number.NaN)).toBe(0);
    expect(computeTrainChimeGain(Number.POSITIVE_INFINITY)).toBe(0);
    expect(computeTrainChimeGain(Number.NEGATIVE_INFINITY)).toBe(0);
  });
});

describe('TrainChimeSynth 共有ノイズバッファ', () => {
  it('0.08 秒分の決定論的ホワイトノイズを 1 チャンネルで生成する', () => {
    const audio = setup(1000);
    expect(audio.buffers).toHaveLength(1);
    const [noise] = audio.buffers;
    expect([noise.numberOfChannels, noise.length, noise.sampleRate]).toEqual([1, 80, 1000]);
    expectWaveform(noise.channels[0], {
      at: { 0: 0.8354513, 1: -0.3989502, 2: -0.7340857, 79: -0.8000292 },
      sumSq: 26.516007,
      sum: -4.070326,
    });
  });
});

describe('TrainChimeSynth 接近チャイムの発音条件', () => {
  it('聞こえない音量でも途中から聞こえるように始め、続けて鳴る別の音は止めない', () => {
    const audio = setup();
    expect(audio.synth.playApproachChime(0.005, 0)).not.toBeNull();
    expect(audio.synth.playApproachChime(0.0051, 0)).not.toBeNull();
    expect(audio.synth.playApproachChime(0.5, 0)).toBeNull();
  });

  it('前回の発音から 2500 ms 未満は鳴らさない', () => {
    const audio = setup();
    expect(audio.synth.playApproachChime(0.5, 10_000)).not.toBeNull();
    const count = audio.nodes.length;
    expect(audio.synth.playApproachChime(0.5, 12_499)).toBeNull();
    expect(audio.nodes).toHaveLength(count);
    expect(audio.synth.playApproachChime(0.5, 12_500)).not.toBeNull();
    expect(audio.nodes).toHaveLength(count * 2);
  });

  it('時刻を省略すると現在時刻で重複を抑止する', () => {
    const audio = setup();
    expect(audio.synth.playApproachChime(0.5)).not.toBeNull();
    expect(audio.synth.playApproachChime(0.5)).toBeNull();
  });

  it('接近チャイムの抑止は発車メロディの抑止と独立している', () => {
    const audio = setup();
    expect(audio.synth.playDepartureMelody(0.5, 0)).not.toBeNull();
    expect(audio.synth.playApproachChime(0.5, 0)).not.toBeNull();
  });
});

describe('TrainChimeSynth 発車メロディの発音条件', () => {
  it('前回から 4000 ms 未満は鳴らさない（聞こえない音量で始めた分は数えない）', () => {
    const silent = setup();
    expect(silent.synth.playDepartureMelody(0, 4999)).not.toBeNull();
    expect(silent.synth.playDepartureMelody(0.5, 5000)).not.toBeNull();
    const audio = setup();
    expect(audio.synth.playDepartureMelody(0.0051, 5000)).not.toBeNull();
    const count = audio.nodes.length;
    expect(audio.synth.playDepartureMelody(0.5, 8999)).toBeNull();
    expect(audio.nodes).toHaveLength(count);
    expect(audio.synth.playDepartureMelody(0.5, 9000)).not.toBeNull();
    expect(audio.nodes).toHaveLength(count * 2);
  });

  it('時刻を省略すると現在時刻で重複を抑止し、接近チャイムの抑止とは独立している', () => {
    const audio = setup();
    expect(audio.synth.playApproachChime(0.5, 0)).not.toBeNull();
    expect(audio.synth.playDepartureMelody(0.5)).not.toBeNull();
    expect(audio.synth.playDepartureMelody(0.5)).toBeNull();
  });
});

describe('TrainChimeSynth 再生中の音量', () => {
  it.each(['playApproachChime', 'playDepartureMelody'] as const)(
    '%s: 鳴り終わるまで、距離に合わせて音量を変える',
    (play) => {
      const audio = setup();
      const playback = audio.synth[play](computeTrainChimeGain(0), 0)!;
      const bus = audio.nodes[0].gain;
      expect(bus.value).toBe(TRAIN_CHIME_MAX_GAIN);
      expect(playback.setDistance(TRAIN_CHIME_MAX_DISTANCE / 2)).toBe(true);
      const target = bus.calls.at(-1)!;
      expect(target.method).toBe('setTargetAtTime');
      expect(target.value).toBeCloseTo(TRAIN_CHIME_MAX_GAIN / 4, 12);
      expect(target.time).toBe(1);
      // 同じ距離のままなら予約を増やさない
      const count = bus.calls.length;
      playback.setDistance(TRAIN_CHIME_MAX_DISTANCE / 2);
      expect(bus.calls).toHaveLength(count);
      playback.setDistance(1000);
      expect(bus.calls.at(-1)!.value).toBe(0);
      // 最後の音が止まってから、残響が消えるまでは続く（音符は少しずつ予約する）
      playToEnd(audio, playback, 0);
      const lastStop = Math.max(...audio.nodes.map((n) => n.stopTime ?? 0));
      expect(audio.ctx.currentTime).toBeGreaterThan(lastStop);
      expect(audio.ctx.currentTime).toBeLessThan(lastStop + 2.1);
      expect(playback.setDistance(0)).toBe(false);
    },
  );
});

describe('TrainChimeSynth の負荷の分散', () => {
  it.each(['playApproachChime', 'playDepartureMelody'] as const)(
    '%s: 鳴り終わった残響のバスを切り離して次の再生で使い、鳴っている間は別のバスを使う',
    (play) => {
      const audio = setup();
      const first = audio.synth[play](0, 0)!;
      audio.synth[play](0.1, 0);
      expect(audio.ofKind('convolver')).toHaveLength(2);
      const [bus] = audio.nodes;
      setClock(audio, 100);
      expect([first.setDistance(0), first.setDistance(0)]).toEqual([false, false]);
      expect(bus.targets).toEqual([]);
      audio.synth[play](0.2, 100_000);
      expect(audio.ofKind('convolver')).toHaveLength(2);
      expect(bus.gain.value).toBe(0.2);
      expect(bus.targets).toEqual([audio.destination]);
      // 二重に戻したバスを、同時に鳴る 2 つの音で共有しない
      audio.synth[play](0.2, 200_000);
      expect(audio.ofKind('convolver')).toHaveLength(3);
    },
  );

  it('先に準備しておくと、鳴らす瞬間に残響を作らない', () => {
    const audio = setup();
    for (const step of audio.synth.prepareSteps()) step();
    const count = [audio.buffers.length, audio.ofKind('convolver').length];
    audio.synth.playApproachChime(0.5, 0);
    audio.synth.playDepartureMelody(0.5, 0);
    expect([audio.buffers.length, audio.ofKind('convolver').length]).toEqual(count);
  });

  it('処理が長く止まったときは、鳴らす時刻を過ぎた音符をまとめて鳴らさない', () => {
    const audio = setup();
    const playback = audio.synth.playDepartureMelody(0.5, 0)!;
    setClock(audio, 4);
    const before = audio.nodes.length;
    for (let i = 0; i < 30; i++) playback.setDistance(0);
    const late = audio.nodes.slice(before);
    expect(late.length).toBeGreaterThan(20);
    expect(late.every((n) => n.startTime === null || n.startTime >= 4)).toBe(true);
  });

  it('発車メロディは直近 1 秒分だけを予約し、鳴り終わった音符は出力から切り離す（音声スレッドの処理落ちで音が途切れないように）', () => {
    const audio = setup();
    const playback = audio.synth.playDepartureMelody(0.5, 0)!;
    const input = audio.nodes[1];
    let maxConnected = 0;
    playToEnd(audio, playback, 0, (now) => {
      const starts = audio.nodes.map((n) => n.startTime ?? 0);
      expect(Math.max(...starts)).toBeLessThanOrEqual(now + 1 + 1e-9);
      const connected = audio.ofKind('panner').filter((n) => !n.disconnected && n.targets.includes(input));
      maxConnected = Math.max(maxConnected, connected.length);
    });
    const notes = audio.ofKind('panner');
    // 余韻が長く、同時に鳴る音符は元々多い
    expect(maxConnected).toBeLessThan(notes.length * 0.6);
    expect(notes.every((n) => n.disconnected)).toBe(true);
    // 鳴っている途中の音符は切り離さない
    const early = setup();
    const ringing = early.synth.playDepartureMelody(0.5, 0)!;
    const firstStop = Math.min(...early.ofKind('oscillator').map((n) => n.stopTime ?? Infinity));
    setClock(early, firstStop);
    ringing.setDistance(0);
    expect(early.ofKind('panner')[0].disconnected).toBe(false);
  });

  it('聞こえない距離では発車メロディの音符を作らず、近づいたら途中から鳴らす', () => {
    const audio = setup();
    const playback = audio.synth.playDepartureMelody(0, 0)!;
    for (let i = 0; i < 30; i++) playback.setDistance(TRAIN_CHIME_MAX_DISTANCE);
    expect(audio.ofKind('panner')).toHaveLength(0);
    setClock(audio, 4);
    playback.setDistance(10);
    const starts = audio.nodes.flatMap((n) => n.startTime ?? []);
    expect(starts.length).toBeGreaterThan(0);
    expect(Math.min(...starts)).toBeGreaterThanOrEqual(4);
    expect(Math.min(...starts)).toBeLessThan(5);
  });
});

describe('TrainChimeSynth 発車メロディの書き出し', () => {
  afterEach(() => vi.unstubAllGlobals());

  /**
   * 書き出し用の OfflineAudioContext を差し替えて、準備をすべて済ませる
   * @param result 書き出しの結果
   * @returns 記録・書き出しに使った記録・書き出しの長さ
   */
  async function prepare(result: Promise<AudioBuffer>) {
    const offline = createRecordingAudioContext(48000, 0);
    const lengths: number[] = [];
    vi.stubGlobal(
      'OfflineAudioContext',
      vi.fn(function (_channels: number, length: number) {
        lengths.push(length);
        return Object.assign(offline.ctx, {
          destination: offline.destination,
          /** @returns 書き出しの結果 */
          startRendering: () => result,
        });
      }),
    );
    const audio = setup();
    for (const step of audio.synth.prepareSteps()) step();
    await result.catch(() => undefined);
    await Promise.resolve();
    return { audio, offline, lengths };
  }

  it('全音符を先に 1 本の波形へ書き出し、鳴らすときはその波形だけを再生する', async () => {
    const wave = { duration: 9 } as AudioBuffer;
    const { audio, offline, lengths } = await prepare(Promise.resolve(wave));
    expect(offline.ofKind('panner')).toHaveLength(parseDepartureMml(JRE_IKST_010_01_MML).events.length);
    expect(Math.min(...offline.nodes.flatMap((n) => n.startTime ?? []))).toBe(0.02);
    // 最後の音符が止まるまでの長さがある
    const lastStop = Math.max(...offline.nodes.map((n) => n.stopTime ?? 0));
    expect(lengths[0]).toBeGreaterThanOrEqual(lastStop * 48000);

    const before = audio.nodes.length;
    const playback = audio.synth.playDepartureMelody(0, 0)!;
    playback.setDistance(0);
    const added = audio.nodes.slice(before);
    expect(added.map((n) => [n.kind, n.buffer, n.startTime])).toEqual([['source', wave, 1]]);
    expect((added[0].targets[0] as RecordedNode).kind).toBe('gain');
    playToEnd(audio, playback, 0);
    expect(playback.setDistance(0)).toBe(false);
  });

  it('書き出しに失敗したら、音符ごとの合成で鳴らす', async () => {
    const { audio } = await prepare(Promise.reject(new Error('render failed')));
    audio.synth.playDepartureMelody(0.5, 0);
    expect(audio.ofKind('panner').length).toBeGreaterThan(0);
  });
});

describe('TrainChimeSynth 接近チャイムの PA バスと残響', () => {
  it('ゲインを 1 で頭打ちにしたバスへ ATOS 用の EQ・飽和・残響をつなぐ', () => {
    const audio = setup();
    audio.synth.playApproachChime(2.5, 0);
    expectPaBus(audio.nodes, audio, {
      gain: 1,
      hpf: 260,
      peak: 2900,
      peakDb: 4,
      drive: 1.8,
      wet: 0.34,
      irLength: 69600,
    });
  });

  it('1.45 秒の IR に初期反射 4 タップと減衰テールを左右別々に書き込む', () => {
    const audio = setup(1000);
    audio.synth.playApproachChime(0.4, 0);
    const { ir } = expectPaBus(audio.nodes, audio, {
      gain: 0.4,
      hpf: 260,
      peak: 2900,
      peakDb: 4,
      drive: 1.8,
      wet: 0.34,
      irLength: 1450,
    });
    expectWaveform(ir.channels[0], {
      at: {
        0: 0.0458295,
        1: -0.0079678,
        17: -0.0314548,
        18: 0.6782948,
        19: -0.015607,
        31: 0.2899627,
        47: 0.402193,
        68: 0.0984961,
        500: 0.002538,
        1449: 0.0000081,
      },
      sumSq: 1.3026777,
      sum: 1.0828941,
    });
    expectWaveform(ir.channels[1], {
      at: {
        0: -0.0492545,
        1: 0.0707741,
        17: -0.042303,
        18: 0.4528647,
        19: -0.0357903,
        31: 0.4632512,
        47: 0.2752785,
        68: 0.2977095,
        500: 0.0006427,
        1449: -0.0000283,
      },
      sumSq: 1.069699,
      sum: 0.3771721,
    });
  });
});

describe('TrainChimeSynth 発車メロディの PA バスと残響', () => {
  it('発車メロディ用の EQ・飽和・1.8 秒の残響をつなぎ、IR の終端まで拡散テールを書き込む', () => {
    const audio = setup(1000);
    audio.synth.playDepartureMelody(0.7, 0);
    const { ir } = expectPaBus(audio.nodes, audio, {
      gain: 0.7,
      hpf: 140,
      peak: 2400,
      peakDb: 4.5,
      drive: 1.45,
      wet: 0.36,
      irLength: 1800,
    });
    expectWaveform(ir.channels[0], {
      at: {
        0: -0.0533084,
        18: 0.6613541,
        31: 0.2723438,
        47: 0.2310608,
        68: 0.2515627,
        500: 0.0062313,
        1770: 7e-7,
        1790: 0.0000256,
        1799: 0.0000214,
      },
      sumSq: 1.3058296,
      sum: -1.8750745,
    });
    expectWaveform(ir.channels[1], {
      at: {
        0: -0.0766405,
        18: 0.4149109,
        31: 0.4577467,
        47: 0.2594246,
        68: 0.2593382,
        500: 0.009059,
        1770: 0.0000464,
        1790: -0.0000036,
        1799: -0.0000133,
      },
      sumSq: 1.3234223,
      sum: 0.2847194,
    });
  });
});

/**
 * ATOS 1 音分のノード列を、モードを省かない前提で切り出す
 * @param audio 記録
 * @param noteIndex 音番号
 * @returns 1 音分のノード列
 */
function atosNoteNodes(audio: RecordingAudio, noteIndex: number): RecordedNode[] {
  const from = PA_BUS_NODES + noteIndex * ATOS_NOTE_NODES;
  return audio.nodes.slice(from, from + ATOS_NOTE_NODES);
}

/**
 * ATOS 1 音分の合成グラフ（基音 2 本・FM ベル・非整数モード・打撃ノイズ）を検証する
 * @param audio 記録
 * @param noteIndex 音番号
 * @param start 発音開始時刻 [s]
 */
function expectAtosNote(audio: RecordingAudio, noteIndex: number, start: number): void {
  const note = ATOS_CHIME_NOTES[noteIndex];
  const nodes = atosNoteNodes(audio, noteIndex);
  const paInput = audio.nodes[1];
  const noise = audio.buffers[0];
  const [out, osc1, env1, osc2, env2, carrier, carGain, mod, modGain] = nodes;
  const decay = note.isStaccato ? 0.14 : 2.1 * note.sustainWeight;
  const end = start + decay + 0.06;
  const vel = note.velocity * 0.24;
  const f = note.baseFreqHz;

  expect(out.kind).toBe('gain');
  expectCalls(
    out.gain,
    note.isStaccato
      ? [
          ['setValueAtTime', 1, start],
          ['setValueAtTime', 1, start + decay * 0.68],
          ['exponentialRampToValueAtTime', MIN_GAIN, start + decay],
        ]
      : [['setValueAtTime', 1, start]],
  );
  expect(out.targets).toEqual([paInput]);

  const base = { freq: f, type: 'sine', amp: vel * 0.52, start, decay, stop: end, dest: out };
  expectTone(osc1, env1, { ...base, detune: -3 });
  expectTone(osc2, env2, { ...base, detune: 3 });

  expect([carrier.kind, carrier.type, carGain.kind, mod.kind, modGain.kind]).toEqual([
    'oscillator',
    'sine',
    'gain',
    'oscillator',
    'gain',
  ]);
  expectCalls(carrier.frequency, [['setValueAtTime', f, start]]);
  expectCalls(mod.frequency, [['setValueAtTime', f * 3.5, start]]);
  const dev = f * 3.6 * 0.65;
  expectCalls(modGain.gain, [
    ['setValueAtTime', dev, start],
    ['exponentialRampToValueAtTime', dev * 0.03, start + Math.min(0.28, decay * 0.4)],
  ]);
  expect(mod.targets).toEqual([modGain]);
  expect(modGain.targets).toEqual([carrier.frequency]);
  expectCalls(carGain.gain, [
    ['setValueAtTime', MIN_GAIN, start],
    ['linearRampToValueAtTime', vel * 0.46, start + 0.0025],
    ['exponentialRampToValueAtTime', MIN_GAIN, start + decay * 0.85],
  ]);
  expect(carrier.targets).toEqual([carGain]);
  expect(carGain.targets).toEqual([out]);
  expect(carrier.startTime).toBeCloseTo(start, 9);
  expect(mod.startTime).toBeCloseTo(start, 9);
  expect(carrier.stopTime).toBeCloseTo(end, 9);
  expect(mod.stopTime).toBeCloseTo(end, 9);

  for (const [i, mode] of [
    { ratio: 1.998, amp: 0.24 },
    { ratio: 2.756, amp: 0.34 },
    { ratio: 5.404, amp: 0.16 },
  ].entries()) {
    const mf = f * mode.ratio;
    const len = Math.max(0.06, (decay / (1 + 1.35 * Math.log1p(mf / 500))) * 1.4);
    expectTone(nodes[9 + i * 2], nodes[10 + i * 2], {
      freq: mf,
      type: 'sine',
      detune: 0,
      amp: vel * 0.4 * mode.amp,
      start,
      decay: len,
      stop: start + len + 0.02,
      dest: out,
    });
  }
  expectTransient(nodes.slice(15), noise, {
    center: Math.min(6500, 3800 + noteIndex * 480),
    q: 3.5,
    amp: vel * 0.36,
    dur: 0.016,
    start,
    dest: out,
  });
}

describe('TrainChimeSynth ATOS 接近チャイムの合成', () => {
  it('7 音を現在時刻 + 0.02 秒から各音のオフセットで予約し、各音を同じ構成で合成する', () => {
    const audio = setup(48000, 3);
    audio.synth.playApproachChime(0.5, 0);
    expect(audio.nodes).toHaveLength(PA_BUS_NODES + ATOS_NOTE_NODES * 7);
    for (const note of ATOS_CHIME_NOTES) expectAtosNote(audio, note.index, 3.02 + note.offsetSec);
  });

  it('打撃ノイズの中心周波数は音番号ごとに 480 Hz ずつ上がり 6500 Hz で頭打ちになる', () => {
    const audio = setup();
    audio.synth.playApproachChime(0.5, 0);
    const centers = ATOS_CHIME_NOTES.map((n) => atosNoteNodes(audio, n.index)[16].frequency.calls[0].value);
    expect(centers).toEqual([3800, 4280, 4760, 5240, 5720, 6200, 6500]);
  });

  it('サンプルレートの 0.44 倍を超えるモードだけを省き、ちょうど等しいモードは鳴らす', () => {
    // 1760 × 1.998 = 7992 × 0.44 = 3516.48（6 音目の第 1 モードが境界値ちょうど）
    const audio = setup(7992, 0);
    audio.synth.playApproachChime(0.5, 0);
    const limit = 7992 * 0.44;
    const expected = ATOS_CHIME_NOTES.flatMap((n) => [
      n.baseFreqHz,
      n.baseFreqHz,
      n.baseFreqHz,
      n.baseFreqHz * 3.5,
      ...[1.998, 2.756, 5.404].map((r) => n.baseFreqHz * r).filter((mf) => mf <= limit),
    ]);
    const oscFreqs = audio.ofKind('oscillator').map((o) => o.frequency.calls[0].value);
    expect(oscFreqs).toHaveLength(expected.length);
    for (const [i, v] of expected.entries()) expect(oscFreqs[i]).toBeCloseTo(v, 9);
    expect(oscFreqs.filter((v) => Math.abs(v - 1760 * 1.998) < 1e-9)).toHaveLength(1);
  });
});

describe('TrainChimeSynth 発車メロディの予約', () => {
  it('既定の MML の全イベントを、トラックごとの定位でテンポどおりの時刻に予約する', () => {
    const audio = setup(48000, 2);
    const playback = audio.synth.playDepartureMelody(0.5, 0)!;
    const parsed = parseDepartureMml(JRE_IKST_010_01_MML);
    const pans = [-0.12, 0.16, 0.28, -0.24, -0.08, 0.1];
    const stepSec = 60 / parsed.bpm / 4;
    playToEnd(audio, playback, 0);
    const panners = audio.ofKind('panner');
    expect(panners).toHaveLength(parsed.events.length);
    for (const [i, ev] of [...parsed.events].sort((a, b) => a.startStep - b.startStep).entries()) {
      expectCalls(panners[i].pan, [['setValueAtTime', pans[ev.trackIndex], 2.02 + ev.startStep * stepSec]]);
      expect(panners[i].targets).toEqual([audio.nodes[1]]);
    }
  });
});

/**
 * 1 トラック 1 音（4 分音符・テンポ 120 = 0.5 秒）の 6 トラック MML を作る
 * @param note 音名（オクターブ 4 基準。前に > を付けて上げられる）
 * @returns 6 行の MML
 */
function oneNoteMml(note: string): string {
  return [`t120o4${note}`, ...Array.from({ length: 5 }, () => `o4${note}`)].join('\n');
}

/**
 * 1 トラック 1 音の MML を再生し、トラックごとのノード列（定位ノードの直後から次の定位ノードの手前まで）を返す
 * @param note 音名（オクターブ 4 基準）
 * @returns 記録・トラックごとのノード列・各トラックの定位ノード
 */
function playOneNotePerTrack(note: string) {
  const audio = setup(48000, 1, oneNoteMml(note));
  audio.synth.playDepartureMelody(0.5, 0);
  const starts = audio.nodes.flatMap((n, i) => (n.kind === 'panner' ? [i] : []));
  const tracks = starts.map((s, k) => audio.nodes.slice(s + 1, starts[k + 1] ?? audio.nodes.length));
  return { audio, tracks, panners: starts.map((s) => audio.nodes[s]) };
}

/**
 * 非調和ピアノ（部分音 3 本＋打撃ノイズ）を検証する
 * @param nodes トラックのノード列
 * @param audio 記録
 * @param dest 出力先（定位ノード）
 * @param spec 期待値
 * @param spec.freq 基音 [Hz]
 * @param spec.gainAmt 振幅
 * @param spec.tail 減衰の余韻 [s]
 * @param spec.amps 部分音の振幅比
 * @param spec.partials 鳴らす部分音の数
 */
function expectPiano(
  nodes: RecordedNode[],
  audio: RecordingAudio,
  dest: RecordedNode,
  spec: { freq: number; gainAmt: number; tail: number; amps: number[]; partials: number },
): void {
  const t = 1.02;
  const total = 0.5 + spec.tail;
  expect(nodes).toHaveLength(spec.partials * 2 + 3);
  for (let i = 0; i < spec.partials; i++) {
    const n = i + 1;
    const decay = total / Math.pow(n, 0.65);
    expectTone(nodes[i * 2], nodes[i * 2 + 1], {
      freq: n * spec.freq * Math.sqrt(1 + 0.0004 * n * n),
      type: n === 1 ? 'triangle' : 'sine',
      detune: n % 2 === 0 ? 3 : -3,
      amp: spec.gainAmt * spec.amps[i] * 0.5,
      start: t,
      decay,
      stop: t + decay + 0.04,
      dest,
    });
  }
  expectTransient(nodes.slice(spec.partials * 2), audio.buffers[0], {
    center: Math.min(5500, spec.freq * 3.5),
    q: 2.2,
    amp: spec.gainAmt * 0.22,
    dur: 0.022,
    start: t,
    dest,
  });
}

/**
 * FM エレクトリックピアノ（キャリア＋変調器＋エンベロープ）を検証する
 * @param nodes トラックのノード列
 * @param dest 出力先（定位ノード）
 * @param spec 期待値
 * @param spec.freq 基音 [Hz]
 * @param spec.gainAmt 振幅
 * @param spec.depth 変調指数の倍率
 */
function expectFmEp(
  nodes: RecordedNode[],
  dest: RecordedNode,
  spec: { freq: number; gainAmt: number; depth: number },
): void {
  const t = 1.02;
  const total = 0.5 + 1.1;
  const [carrier, mod, modGain, env] = nodes;
  expect(nodes.map((n) => n.kind)).toEqual(['oscillator', 'oscillator', 'gain', 'gain']);
  expect(carrier.type).toBe('sine');
  expectCalls(carrier.frequency, [['setValueAtTime', spec.freq, t]]);
  expectCalls(mod.frequency, [['setValueAtTime', Math.min(18000, spec.freq * 14), t]]);
  const beta = 2.6 / (1 + Math.log1p(spec.freq / 261.63));
  expectCalls(modGain.gain, [
    ['setValueAtTime', spec.freq * beta * spec.depth, t],
    ['exponentialRampToValueAtTime', MIN_GAIN, t + 0.045],
  ]);
  expect(mod.targets).toEqual([modGain]);
  expect(modGain.targets).toEqual([carrier.frequency]);
  expectCalls(env.gain, [
    ['setValueAtTime', MIN_GAIN, t],
    ['linearRampToValueAtTime', spec.gainAmt * 0.65, t + 0.005],
    ['exponentialRampToValueAtTime', MIN_GAIN, t + total],
  ]);
  expect(carrier.targets).toEqual([env]);
  expect(env.targets).toEqual([dest]);
  expect(carrier.startTime).toBeCloseTo(t, 9);
  expect(mod.startTime).toBeCloseTo(t, 9);
  expect(carrier.stopTime).toBeCloseTo(t + total + 0.04, 9);
  expect(mod.stopTime).toBeCloseTo(t + 0.06, 9);
}

/**
 * モーダルベル（基音＋2.756 倍の 2 トーン）を検証する
 * @param nodes トラックのノード列
 * @param dest 出力先（定位ノード）
 * @param freq 基音 [Hz]
 */
function expectBell(nodes: RecordedNode[], dest: RecordedNode, freq: number): void {
  const t = 1.02;
  const bellGain = 0.24 * 0.38;
  expect(nodes).toHaveLength(4);
  expectTone(nodes[0], nodes[1], {
    freq,
    type: 'sine',
    detune: 4,
    amp: bellGain * 0.65,
    start: t,
    decay: 0.5 + 1.1,
    stop: t + 0.5 + 1.15,
    dest,
  });
  expectTone(nodes[2], nodes[3], {
    freq: freq * 2.756,
    type: 'sine',
    detune: 4,
    amp: bellGain * 0.28,
    start: t,
    decay: 0.35,
    stop: t + 0.4,
    dest,
  });
}

/**
 * ベルベットパッド（三角波 → ローパス → エンベロープ）を検証する
 * @param nodes トラックのノード列
 * @param dest 出力先（定位ノード）
 * @param freq 基音 [Hz]
 */
function expectPad(nodes: RecordedNode[], dest: RecordedNode, freq: number): void {
  const t = 1.02;
  const [osc, lpf, env] = nodes;
  expect(nodes.map((n) => n.kind)).toEqual(['oscillator', 'filter', 'gain']);
  expect([osc.type, lpf.type]).toEqual(['triangle', 'lowpass']);
  expectCalls(osc.frequency, [['setValueAtTime', freq, t]]);
  expectCalls(lpf.frequency, [['setValueAtTime', Math.min(3200, freq * 2.5), t]]);
  expectCalls(env.gain, [
    ['setValueAtTime', MIN_GAIN, t],
    ['linearRampToValueAtTime', 0.22 * 0.25, t + 0.025],
    ['exponentialRampToValueAtTime', MIN_GAIN, t + 0.5 + 1.3],
  ]);
  expect(osc.targets).toEqual([lpf]);
  expect(lpf.targets).toEqual([env]);
  expect(env.targets).toEqual([dest]);
  expect(osc.startTime).toBeCloseTo(t, 9);
  expect(osc.stopTime).toBeCloseTo(t + 0.5 + 1.35, 9);
}

/**
 * 6 トラックそれぞれの音色の合成グラフを検証する
 * @param note 音名（オクターブ 4 基準）
 * @param freq 基音 [Hz]
 * @param partials ピアノで鳴らす部分音の数
 */
function expectAllRoles(note: string, freq: number, partials: number): void {
  const { audio, tracks, panners } = playOneNotePerTrack(note);
  expect(tracks).toHaveLength(6);
  expectPiano(tracks[0], audio, panners[0], {
    freq,
    gainAmt: 0.42 * 0.42,
    tail: 1.2,
    amps: [1, 0.42, 0.22],
    partials,
  });
  expectFmEp(tracks[1], panners[1], { freq, gainAmt: 0.34 * 0.4, depth: 0.9 });
  expectBell(tracks[2], panners[2], freq);
  expectPad(tracks[3], panners[3], freq);
  expectPiano(tracks[4], audio, panners[4], {
    freq,
    gainAmt: 0.38 * 0.42,
    tail: 1.5,
    amps: [1, 0.5, 0.28],
    partials,
  });
  expectFmEp(tracks[5], panners[5], { freq, gainAmt: 0.3 * 0.4, depth: 0.55 });
}

describe('TrainChimeSynth 発車メロディのトラック別音色', () => {
  it('中音域（o4a = 220 Hz）では各トラックの音色を上限なしで合成する', () => {
    expectAllRoles('a', 220, 3);
  });

  it('高音域（o9a = 7040 Hz）では 16 kHz を超える部分音を省き、各周波数の上限で頭打ちにする', () => {
    const { audio } = playOneNotePerTrack('>>>>>a');
    expect(audio.ofKind('panner')).toHaveLength(6);
    expectAllRoles('>>>>>a', 7040, 2);
  });
});
