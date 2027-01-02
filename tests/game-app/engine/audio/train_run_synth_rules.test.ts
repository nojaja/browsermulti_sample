import { afterEach, describe, expect, it, vi } from 'vitest';
import { mulberry32 } from '../../../../src/domain/math/prng';
import { createSeamlessRadioStaticBuffer } from '../../../../src/game-app/engine/audio/ProceduralBuffers';
import { RailJointCounter } from '../../../../src/game-app/engine/audio/RailJointModel';
import { RailJointNoise } from '../../../../src/game-app/engine/audio/RailRoadNoise';
import { TrainRunSynth } from '../../../../src/game-app/engine/audio/TrainRunAudio';
import {
  computeTractionLevels,
  computeTrainRunGain,
  computeTrainRunLevels,
  TractionSoundTracker,
  TRAIN_RUN_MAX_DISTANCE,
  type TrainRunPlayback,
} from '../../../../src/game-app/engine/audio/TrainRunModel';
import { createRecordingAudioContext, type RecordedNode, type RecordedParam } from '../../../helpers/audio/recordingAudioGraph';

/** 録音の開始時刻 [s] */
const NOW = 3;
const RATE = 8000;
const GROUND = { viaduct: false, tunnel: false };
const VIADUCT = { viaduct: true, tunnel: false };
const TRAIN: TrainRunPlayback = {
  id: 'train-1',
  speed: 20,
  drive: 'coast',
  distance: 10,
  pan: 0.3,
  structure: GROUND,
  dtSec: 0,
};

/** 鳴り続ける音の帯域: 種類・作ったときの周波数・鋭さ */
const BANDS = {
  rumble: ['lowpass', 120, 1.2],
  roar: ['bandpass', 320, 0.85],
  wind: ['bandpass', 950, 0.65],
  brakeNoise: ['bandpass', 1350, 1.8],
  viaductLow: ['bandpass', 90, 1.6],
  viaductMid: ['bandpass', 185, 1.5],
  viaductDeck: ['bandpass', 680, 1],
  gear: ['bandpass', 260, 1.6],
  squeal: ['bandpass', 2850, 12],
  motorInput: ['highpass', 55, 1],
  motorCutoff: ['lowpass', 2600, 0.7],
  lowBody: ['peaking', 620, 2.2],
  highBody: ['peaking', 1580, 2.6],
} as const;

/**
 * シンセと、読み取りの道具を作る
 * @returns 記録付きの音声・シンセ・読み取りの道具
 */
function setup() {
  const audio = createRecordingAudioContext(RATE, NOW);
  const noise = audio.ctx.createBuffer(1, RATE * 2, RATE);
  const synth = new TrainRunSynth(audio.ctx, audio.destination, noise);
  const joints = new RailJointNoise(audio.ctx, noise);
  return {
    audio,
    noise,
    synth,
    /**
     * @param name 帯域の名前
     * @returns その帯域のフィルタ
     */
    band(name: keyof typeof BANDS): RecordedNode {
      const [type, hz, q] = BANDS[name];
      const found = audio
        .ofKind('filter')
        .filter((n) => n.type === type && n.frequency.value === hz && n.Q.value === q);
      expect(found, name).toHaveLength(1);
      return found[0];
    },
    /**
     * @param patch 状態の上書き
     * @returns その更新で作られたノード
     */
    step(patch: Partial<TrainRunPlayback>): RecordedNode[] {
      const before = audio.nodes.length;
      const train = { ...TRAIN, ...patch };
      joints.update(train, synth.update(train)!);
      return audio.nodes.slice(before);
    },
  };
}

/**
 * ノードの接続先を記録付きノードとして読む
 * @param node ノード
 * @param index 何番目の接続先か
 * @returns 接続先
 */
function target(node: RecordedNode, index = 0): RecordedNode {
  return node.targets[index] as RecordedNode;
}

/**
 * 最後に予約した値
 * @param param パラメータ
 * @returns 予約の内容
 */
function last(param: RecordedParam) {
  return param.calls.at(-1);
}

/**
 * 今の時刻に滑らかに近づける予約
 * @param value 目標の値
 * @returns 期待する予約
 */
function glideTo(value: number) {
  return { method: 'setTargetAtTime', value: expect.closeTo(value, 9), time: NOW };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('走行音の音声グラフ', () => {
  it.each([
    ['惰行', { drive: 'coast', structure: GROUND }],
    ['高架橋での減速', { drive: 'brake', speed: 5, structure: VIADUCT }],
  ] as const)('%sの周波数と音量を、計算した値へ近づける', (_label, patch) => {
    const { synth, band } = setup();
    const train = { ...TRAIN, ...patch };
    synth.update(train);
    const kmh = train.speed * 3.6;
    const levels = computeTrainRunLevels(kmh, train.drive, train.structure.viaduct, NOW);
    for (const key of ['rumble', 'roar', 'wind', 'brakeNoise', 'squeal'] as const) {
      expect(last(band(key).frequency)).toEqual(glideTo(levels[key].hz));
      expect(last(target(band(key)).gain)).toEqual(glideTo(levels[key].gain));
    }
    expect(last(band('roar').Q)).toEqual(glideTo(levels.roar.q));
    expect(last(band('viaductLow').frequency)).toEqual(glideTo(levels.viaduct.lowHz));
    expect(last(band('viaductMid').frequency)).toEqual(glideTo(levels.viaduct.midHz));
    expect(last(band('viaductDeck').frequency)).toEqual(glideTo(levels.viaduct.deckHz));

    const traction = computeTractionLevels(new TractionSoundTracker().advance(train));
    expect(last(band('gear').frequency)).toEqual(glideTo(traction.gear.filterHz));
    expect(last(target(band('gear')).gain)).toEqual(glideTo(traction.gear.gain));
    expect(last(band('motorCutoff').frequency)).toEqual(glideTo(traction.motorCutoffHz));
  });

  it('歯車と鳴きは 2 つの発振器を重ね、2 つ目の音程をずらす', () => {
    const { audio, synth, band } = setup();
    synth.update(TRAIN);
    const levels = computeTrainRunLevels(72, 'coast', false, NOW);
    const { gear } = computeTractionLevels({ kmh: 72, drive: 'coast' });
    /**
     * @param name 帯域の名前
     * @returns その帯域へつながる発振器の波形と音程
     */
    const tones = (name: 'gear' | 'squeal') =>
      audio
        .ofKind('oscillator')
        .filter((n) => target(n) === band(name))
        .map((n) => [n.type, last(n.frequency)]);
    expect(tones('gear')).toEqual([
      ['triangle', glideTo(gear.hz)],
      ['sawtooth', glideTo(gear.hz * 2)],
    ]);
    expect(tones('squeal')).toEqual([
      ['sine', glideTo(levels.squeal.hz)],
      ['triangle', glideTo(levels.squeal.hz + 13.5)],
    ]);
  });

  it('距離に応じた音量と左右の位置を反映し、左右に振れない環境では直接つなぐ', () => {
    const { audio, synth } = setup();
    synth.update(TRAIN);
    const [panner] = audio.ofKind('panner');
    const output = audio.nodes.find((n) => n.targets.includes(panner));
    expect(last(panner.pan)).toEqual(glideTo(TRAIN.pan));
    expect(panner.targets).toEqual([audio.destination]);
    expect(last(output?.gain as RecordedParam)).toEqual(glideTo(computeTrainRunGain(TRAIN.distance)));
    synth.stop();
    expect(output?.disconnected).toBe(true);

    const mono = setup();
    Object.assign(mono.audio.ctx, { createStereoPanner: undefined });
    mono.synth.update(TRAIN);
    const direct = mono.audio.nodes.filter((n) => n.targets.includes(mono.audio.destination));
    expect(direct).toHaveLength(1);
    expect(last(direct[0].gain)).toEqual(glideTo(computeTrainRunGain(TRAIN.distance)));
    mono.synth.stop();
    expect(direct[0].disconnected).toBe(true);
  });

  it('モーターの音は車体の響きを通り、加速・減速の間だけ出力へつなぐ', () => {
    const { synth, band } = setup();
    synth.update(TRAIN);
    expect(target(band('motorInput'))).toBe(band('motorCutoff'));
    expect(target(band('motorCutoff'))).toBe(band('lowBody'));
    expect(target(band('lowBody'))).toBe(band('highBody'));
    expect([band('lowBody').gain.value, band('highBody').gain.value]).toEqual([5.5, 4.2]);
    const level = target(band('highBody'));
    expect(level.gain.value).toBe(2);
    expect(level.targets).toHaveLength(0);
    synth.update({ ...TRAIN, drive: 'brake' });
    expect(level.targets).toHaveLength(1);

    const starting = setup();
    starting.synth.update({ ...TRAIN, drive: 'power', speed: 2 });
    expect(target(starting.band('highBody')).targets).toHaveLength(1);
  });

  it('ノイズは繰り返し鳴らし、波形が重ならないように開始位置をずらす', () => {
    const { audio, synth, noise } = setup();
    const starts: number[] = [];
    const create = audio.ctx.createBufferSource.bind(audio.ctx);
    /** @returns 開始位置を控える音源 */
    audio.ctx.createBufferSource = () => {
      const node = create();
      /**
       * @param _at 開始時刻
       * @param offset 開始位置
       * @returns 控えた数
       */
      node.start = (_at, offset) => starts.push(offset ?? 0);
      return node;
    };
    synth.update(TRAIN);
    expect(starts).toEqual([0, 0.37, 0.74, 1.11, 1.48].map((v) => expect.closeTo(v, 9)));
    const sources = audio.ofKind('source');
    expect(sources.map((n) => (n as unknown as { loop: boolean }).loop)).toEqual(Array(5).fill(true));
    const [pink] = sources.map((n) => n.buffer);
    expect(sources.map((n) => n.buffer === pink)).toEqual([true, true, false, false, true]);
    expect(sources[2].buffer).toBe(noise);
    synth.stop();
    expect(sources.every((n) => n.disconnected)).toBe(true);
  });

  it('高架橋の響きは、桁・側壁・床の 3 つの帯域を決まった割合で混ぜる', () => {
    const { synth, band } = setup();
    synth.update(TRAIN);
    const mixes = (['viaductLow', 'viaductMid', 'viaductDeck'] as const).map((name) => target(band(name)));
    expect(mixes.map((n) => n.gain.value)).toEqual([3.8, 3, 1.6]);
    expect(new Set(mixes.map((n) => target(n))).size).toBe(1);
    expect(target(mixes[0]).gain.value).toBe(0.45);
  });

  it('周波数の計算をブロック単位に減らし、音割れを抑える設定にする', () => {
    const { audio, synth } = setup();
    synth.update(TRAIN);
    const params = [
      ...audio.ofKind('oscillator').map((n) => n.frequency),
      ...audio.ofKind('filter').flatMap((n) => (n.frequency.calls.length > 0 ? [n.frequency, n.Q] : [])),
    ];
    expect(params.length).toBeGreaterThan(20);
    for (const param of params) expect(param).toHaveProperty('automationRate', 'k-rate');
    const [compressor] = audio.ofKind('compressor') as unknown as Array<Record<string, RecordedParam>>;
    expect(['threshold', 'knee', 'ratio', 'attack', 'release'].map((key) => compressor[key].value)).toEqual([
      -10, 14, 4, 0.004, 0.15,
    ]);
  });
});

describe('走行音の波形の準備', () => {
  /** 乱数を同じ並びに戻す */
  function resetRandom(): void {
    let seed = 1;
    vi.spyOn(Math, 'random').mockImplementation(() => (seed = (seed * 16807) % 2147483647) / 2147483647);
  }

  it('先に作った波形を使い回し、近づいたときには作らない', () => {
    const { audio, synth } = setup();
    resetRandom();
    const steps = synth.prepareSteps();
    expect(steps).toHaveLength(3);
    const counts = steps.map((step) => {
      const before = audio.buffers.length;
      step();
      return audio.buffers.length - before;
    });
    expect(counts).toEqual([1, 1, 1]);
    const [, pink, viaduct, tunnel] = audio.buffers;
    for (const step of synth.prepareSteps()) step();
    synth.update({ ...TRAIN, structure: VIADUCT });
    synth.update({ ...TRAIN, structure: { viaduct: false, tunnel: true } });
    expect(audio.buffers).toHaveLength(4);
    expect(audio.ofKind('source')[0].buffer).toBe(pink);
    expect(audio.ofKind('convolver').map((n) => n.buffer)).toEqual([viaduct, tunnel]);

    resetRandom();
    const original = createSeamlessRadioStaticBuffer(audio.ctx, 3).getChannelData(0);
    const actual = pink.getChannelData(0);
    expect(actual).toHaveLength(original.length);
    const peak = original.reduce((best, v, i) => (Math.abs(v) > Math.abs(original[best]) ? i : best), 0);
    for (const i of [0, peak, original.length - 1]) expect(actual[i]).toBeCloseTo(original[i] * 0.82, 5);
    expect(Math.abs(actual[peak])).toBeGreaterThan(0.01);
  });
});

describe('継ぎ目の打音', () => {
  /** 打音: 高さの始めと終わり [Hz]、下がる時間 [s]、強さ、立ち上がり [s]、減衰 [s] */
  const TONES = [
    [165, 44, 0.075, 0.85, 0.003, 0.105],
    [108, 56, 0.16, 0.78, 0.005, 0.21],
    [235, 135, 0.11, 0.42, 0.004, 0.13],
  ] as const;
  /** 帯域ノイズ: 中心 [Hz]、鋭さ、強さ、立ち上がり [s]、減衰 [s] */
  const NOISES = [
    [860, 280, 1.6, 0.72, 0.002, 0.072],
    [2150, 450, 2, 0.42, 0.0015, 0.032],
  ] as const;

  /**
   * 立ち上がって減衰する音量の予約
   * @param at 開始時刻 [s]
   * @param peak 強さ
   * @param attack 立ち上がり [s]
   * @param decay 減衰 [s]
   * @returns 期待する予約
   */
  function envelope(at: number, peak: number, attack: number, decay: number) {
    return [
      { method: 'setValueAtTime', value: 0.0001, time: expect.closeTo(at, 9) },
      { method: 'linearRampToValueAtTime', value: expect.closeTo(peak, 9), time: expect.closeTo(at + attack, 9) },
      { method: 'exponentialRampToValueAtTime', value: 0.0001, time: expect.closeTo(at + decay, 9) },
    ];
  }

  it.each([
    ['地上', GROUND, 1],
    ['高架橋', VIADUCT, 3],
  ] as const)('%sでは、車軸ごとに決まった高さと強さの音を予約する', (_label, structure, toneCount) => {
    const { step, noise, audio } = setup();
    step({ structure });
    const clacks = new RailJointCounter().advance(72, 1.25);
    const hits = step({ structure, dtSec: 1.25 });
    const [compressor] = audio.ofKind('compressor');
    const input = audio.nodes.find((n) => n.targets.includes(compressor));

    const tones = hits.filter((n) => n.kind === 'oscillator');
    expect(tones).toHaveLength(16 * toneCount);
    for (const [i, node] of tones.entries()) {
      const { pitch, intensity, delaySec } = clacks[Math.floor(i / toneCount)];
      const [from, to, sweep, peak, attack, decay] = TONES[i % toneCount];
      const at = NOW + 0.008 + delaySec;
      expect(node.type).toBe('sine');
      expect(node.frequency.calls).toEqual([
        { method: 'setValueAtTime', value: expect.closeTo(from * pitch, 9), time: expect.closeTo(at, 9) },
        {
          method: 'exponentialRampToValueAtTime',
          value: expect.closeTo(to * pitch, 9),
          time: expect.closeTo(at + sweep, 9),
        },
      ]);
      expect(target(node).gain.calls).toEqual(envelope(at, peak * intensity, attack, decay));
      expect(target(node).targets).toEqual([input]);
      expect([node.startTime, node.stopTime]).toEqual([expect.closeTo(at, 9), expect.closeTo(at + decay + 0.01, 9)]);
    }

    const noises = hits.filter((n) => n.kind === 'source');
    expect(noises).toHaveLength(32);
    const random = mulberry32(1501);
    for (const [i, node] of noises.entries()) {
      const { pitch, intensity, delaySec } = clacks[Math.floor(i / 2)];
      const [base, range, q, peak, attack, decay] = NOISES[i % 2];
      const hz = base + random() * range;
      random(); // 波形の開始位置
      const at = NOW + 0.008 + delaySec;
      const filter = target(node);
      expect(node.buffer).toBe(noise);
      expect([filter.type, filter.frequency.value, filter.Q.value]).toEqual([
        'bandpass',
        expect.closeTo(hz * pitch, 9),
        q,
      ]);
      expect(target(filter).gain.calls).toEqual(envelope(at, peak * intensity, attack, decay));
      expect([node.startTime, node.stopTime]).toEqual([expect.closeTo(at, 9), expect.closeTo(at + decay + 0.01, 9)]);
    }
  });

  it('高架橋の響きは、打音で高まり、50ms 後から収まる', () => {
    const { step, band } = setup();
    step({ structure: VIADUCT });
    step({ structure: VIADUCT, dtSec: 1.25 });
    const expected = new RailJointCounter()
      .advance(72, 1.25)
      .filter((c) => c.bogieStart)
      .flatMap(({ delaySec }) => [
        { method: 'setTargetAtTime', value: 1.5, time: expect.closeTo(NOW + 0.008 + delaySec, 9) },
        { method: 'setTargetAtTime', value: 0.45, time: expect.closeTo(NOW + 0.058 + delaySec, 9) },
      ]);
    expect(target(target(band('viaductLow'))).gain.calls).toEqual(expected);
  });

  it('別の電車に切り替わったら、継ぎ目までの距離を数え直す', () => {
    const { step } = setup();
    /**
     * @param id 電車
     * @returns 打音が鳴ったか
     */
    const hitsAfterStep = (id: string) =>
      step({ id, dtSec: 0.06 }).some((n) => n.kind === 'oscillator' && n.stopTime !== null);
    expect(hitsAfterStep('train-1')).toBe(false);
    expect(hitsAfterStep('train-2')).toBe(false);
    expect(hitsAfterStep('train-2')).toBe(true);
  });

  it.each(['power', 'coast'] as const)('減速から%sへ変わると、ブレーキを緩める排気を鳴らす', (drive) => {
    const { step } = setup();
    step({ drive: 'brake' });
    expect(step({ drive }).length).toBeGreaterThan(0);
    expect(step({ drive })).toHaveLength(0);
  });
});

describe('インバーター音の再生', () => {
  it('音源を 1 つだけ作って車体の響きへつなぎ、離れたら切り離す', async () => {
    const motor = { port: { postMessage: vi.fn() }, connect: vi.fn(), disconnect: vi.fn() };
    const create = vi.fn(function AudioWorkletNodeMock() {
      return motor;
    });
    vi.stubGlobal('AudioWorkletNode', create);
    const audio = createRecordingAudioContext(RATE, NOW);
    Object.assign(audio.ctx, { audioWorklet: { addModule: vi.fn().mockResolvedValue(undefined) } });
    const synth = new TrainRunSynth(audio.ctx, audio.destination, audio.ctx.createBuffer(1, RATE * 2, RATE));
    await Promise.resolve();
    await Promise.resolve();
    for (const speed of [2, 4, 6]) synth.update({ ...TRAIN, drive: 'power', speed, dtSec: 0.1 });
    expect(create.mock.calls).toEqual([[audio.ctx, 'train-vvvf', { numberOfInputs: 0, outputChannelCount: [1] }]]);
    expect(motor.connect).toHaveBeenCalledTimes(1);
    expect(motor.connect.mock.calls[0][0]).toMatchObject({ kind: 'filter', type: 'highpass' });
    synth.update({ ...TRAIN, distance: TRAIN_RUN_MAX_DISTANCE });
    expect(motor.disconnect).toHaveBeenCalledTimes(1);
  });

  it('止めた後に同じ電車が近づいたら、モーターの音をその時点の速度から始める', () => {
    const { audio, synth } = setup();
    synth.update({ ...TRAIN, drive: 'power', speed: 1 });
    synth.stop();
    synth.update({ ...TRAIN, drive: 'power', speed: 20 });
    const cutoff = audio.ofKind('filter').filter((n) => n.type === 'lowpass' && n.frequency.value === 2600);
    expect(cutoff).toHaveLength(2);
    expect(last(cutoff[1].frequency)).toEqual(
      glideTo(computeTractionLevels({ kmh: 72, drive: 'coast' }).motorCutoffHz),
    );
  });
});
