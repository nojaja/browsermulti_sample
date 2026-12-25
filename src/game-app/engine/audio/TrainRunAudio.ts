/**
 * 電車（E231系500番台）の走行音・加速音・ブレーキ音の合成（shadow_sfx_and_casual_controls §2.3）
 *
 * 転動音・歯車・ブレーキは Web Audio のノードで、インバーター音は AudioWorklet で合成する。
 */
import { playAirExhaust } from './AirBrakeAudio';
import { GatedLink } from './GatedLink';
import { createSeamlessRadioStaticBuffer } from './ProceduralBuffers';
import {
  createTunnelImpulse,
  createViaductImpulse,
  type EnvironmentImpulses,
  TrainEnvironmentBus,
} from './TrainEnvironmentBus';
import {
  type AxleClack,
  computeAxleClacks,
  computeE231Vvvf,
  computeTractionLevels,
  computeTrainRunGain,
  computeTrainRunLevels,
  computeViaductSwells,
  RailJointCounter,
  TractionSoundTracker,
  type TractionState,
  TRAIN_RUN_MAX_DISTANCE,
  type TrainDrive,
  type TrainRunPlayback,
} from './TrainRunModel';
import vvvfWorkletUrl from './trainVvvf.worklet.ts?worker&url';
import type { VvvfPwmParams } from './VvvfPwmCore';

/** 値を滑らかに変える時定数 [s] */
const GLIDE_SEC = 0.05;
/** exponentialRampToValueAtTime に渡す最小の音量 */
const MIN_GAIN = 0.0001;
/** ラジオ用のピンクノイズを、転動音の基準の大きさに合わせる倍率 */
const ROLLING_NOISE_LEVEL = 0.82;
/** モーターが鳴る間（惰行以外）の転動音の倍率と、切り替わる時定数 [s] */
const ROLLING_DUCK_GAIN = 0.4;
const ROLLING_DUCK_SEC = 0.25;
/** モーター音の倍率（ゲームでは発車の直後から高速の転動音が重なるため、音の元より上げる） */
const MOTOR_LEVEL = 2;
/** 高架橋の響きの強弱: 台車が継ぎ目を通った瞬間と、その合間 */
const VIADUCT_SWELL_PEAK = 1.5;
const VIADUCT_SWELL_REST = 0.45;
/** 高架橋の響きが高まる時定数と、高まり続ける時間 [s] */
const VIADUCT_SWELL_ATTACK_SEC = 0.012;
const VIADUCT_SWELL_HOLD_SEC = 0.05;
/** 継ぎ目の音を予約してから鳴らすまでの時間 [s] */
const JOINT_LEAD_SEC = 0.008;
/** 電車のエア排気の音量 */
const AIR_VOLUME = 0.8;

/** 帯域を絞ったノイズ */
interface NoiseBand {
  filter: BiquadFilterNode;
  gain: GainNode;
  /** 出力への接続（音量が 0 の間は切り離す） */
  link: GatedLink;
}

/** 走行音の音声グラフ */
interface TrainRunGraph {
  bus: TrainEnvironmentBus;
  output: GainNode;
  panner: StereoPannerNode | null;
  /** 止めるときに stop する音源 */
  sources: AudioScheduledSourceNode[];
  /** 転動音（rumble・roar・wind・viaduct）の全体の音量 */
  rolling: GainNode;
  rumble: NoiseBand;
  roar: NoiseBand;
  wind: NoiseBand;
  brakeNoise: NoiseBand;
  viaduct: {
    gain: GainNode;
    link: GatedLink;
    /** 継ぎ目の音に合わせた強弱 */
    swell: GainNode;
    low: BiquadFilterNode;
    mid: BiquadFilterNode;
    deck: BiquadFilterNode;
  };
  gear: NoiseBand & { oscillators: OscillatorNode[] };
  squeal: NoiseBand & { oscillators: OscillatorNode[] };
  /** モーターの音の入り口（車体の響きを付ける） */
  motorInput: BiquadFilterNode;
  motorCutoff: BiquadFilterNode;
  motorLink: GatedLink;
}

/**
 * パラメータの計算を、サンプルごとから 128 サンプルごとに減らす（値は 50ms かけて変わるので、違いは聞こえない）
 * @param param 対象
 */
function useBlockRate(param: AudioParam): void {
  param.automationRate = 'k-rate';
}

/**
 * 音量を滑らかに変え、0 の間は切り離す
 * @param band 音量と接続
 * @param band.gain 音量のノード
 * @param band.link 出力への接続
 * @param value 目標の音量
 * @param now 現在時刻 [s]
 */
function glideLevel(band: { gain: GainNode; link: GatedLink }, value: number, now: number): void {
  band.link.update(value > 0, now);
  glide(band.gain.gain, value, now);
}

/**
 * パラメータを滑らかに目標値へ近づける
 * @param param 対象
 * @param value 目標値
 * @param now 現在時刻 [s]
 */
function glide(param: AudioParam, value: number, now: number): void {
  param.setTargetAtTime(value, now, GLIDE_SEC);
}

/**
 * 転動音の元になるピンクノイズを作る
 * @param ctx AudioContext
 * @returns 継ぎ目なく繰り返せるノイズ
 */
function createRollingNoise(ctx: AudioContext): AudioBuffer {
  const buffer = createSeamlessRadioStaticBuffer(ctx, 3);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] *= ROLLING_NOISE_LEVEL;
  return buffer;
}

/** 減衰する 1 音の形 */
interface HitShape {
  peak: number;
  attackSec: number;
  decaySec: number;
}

/**
 * 最も近い電車 1 編成の走行音を鳴らすシンセ
 */
export class TrainRunSynth {
  private graph: TrainRunGraph | null = null;
  private motor: AudioWorkletNode | null = null;
  private isWorkletReady = false;
  /** 最後にインバーターへ伝えた動作状態 */
  private lastMotorParams: VvvfPwmParams | null = null;
  private pinkNoise: AudioBuffer | null = null;
  private readonly impulses: EnvironmentImpulses = {};
  private readonly joints = new RailJointCounter();
  private readonly traction = new TractionSoundTracker();
  private trainId: string | null = null;
  private lastDrive: TrainDrive = 'coast';

  /**
   * @param ctx AudioContext
   * @param destination 出力先
   * @param noise ホワイトノイズ（2 秒以上）
   */
  constructor(
    private readonly ctx: AudioContext,
    private readonly destination: AudioNode,
    private readonly noise: AudioBuffer,
  ) {
    void this.loadWorklet();
  }

  /**
   * 電車の状態を音へ反映する（聞こえない距離なら止める）
   * @param train 最も近い電車（無ければ null）
   */
  update(train: TrainRunPlayback | null): void {
    if (!train || train.distance >= TRAIN_RUN_MAX_DISTANCE) {
      this.stop();
      return;
    }
    const graph = (this.graph ??= this.createGraph());
    const kmh = train.speed * 3.6;
    const now = this.ctx.currentTime;
    glide(graph.output.gain, computeTrainRunGain(train.distance), now);
    if (graph.panner) glide(graph.panner.pan, train.pan, now);
    graph.bus.setStructure(train.structure);
    this.applyLevels(graph, train, kmh, now);
    const traction = this.traction.advance(train);
    this.applyTraction(graph, traction, now);
    this.updateMotor(graph, traction);
    this.playEvents(graph, train, kmh);
  }

  /**
   * 電車が近づいた瞬間にまとめて計算しないよう、先に作っておく波形
   * @returns 1 つずつ呼び出す処理
   */
  prepareSteps(): Array<() => void> {
    return [
      () => (this.pinkNoise ??= createRollingNoise(this.ctx)),
      () => (this.impulses.viaduct ??= createViaductImpulse(this.ctx)),
      () => (this.impulses.tunnel ??= createTunnelImpulse(this.ctx)),
    ];
  }

  /** 鳴っている音をすべて止め、ノードを解放する */
  stop(): void {
    this.trainId = null;
    this.traction.reset();
    if (!this.graph) return;
    for (const source of this.graph.sources) {
      source.stop();
      source.disconnect();
    }
    this.graph.output.disconnect();
    this.graph.panner?.disconnect();
    this.graph = null;
    this.motor?.port.postMessage(null);
    this.motor?.disconnect();
    this.motor = null;
    this.lastMotorParams = null;
  }

  /**
   * インバーター音の AudioWorklet を読み込む（使えない環境では、インバーター音だけ鳴らない）
   */
  private async loadWorklet(): Promise<void> {
    try {
      await this.ctx.audioWorklet.addModule(vvvfWorkletUrl);
      this.isWorkletReady = true;
    } catch {
      // 非対応のブラウザ・読み込み失敗
    }
  }

  /**
   * インバーターの動作状態を伝える
   * @param graph 音声グラフ
   * @param traction 音に使う速度と運転状態
   */
  private updateMotor(graph: TrainRunGraph, traction: TractionState): void {
    if (!this.isWorkletReady) return;
    if (!this.motor) {
      this.motor = new AudioWorkletNode(this.ctx, 'train-vvvf', { numberOfInputs: 0, outputChannelCount: [1] });
      this.motor.connect(graph.motorInput);
    }
    const params = computeE231Vvvf(traction.kmh, traction.drive);
    // 止まっている間は毎フレーム伝えない
    if (params === this.lastMotorParams) return;
    this.lastMotorParams = params;
    this.motor.port.postMessage(params);
  }

  /**
   * 継ぎ目・エア排気など、1 回ずつ鳴らす音を鳴らす
   * @param graph 音声グラフ
   * @param train 電車の状態
   * @param kmh 速度 [km/h]
   */
  private playEvents(graph: TrainRunGraph, train: TrainRunPlayback, kmh: number): void {
    const isNewTrain = this.trainId !== train.id;
    const last = isNewTrain ? train.drive : this.lastDrive;
    this.trainId = train.id;
    this.lastDrive = train.drive;
    if (isNewTrain) this.joints.reset();

    const air = { ctx: this.ctx, noise: this.noise, destination: graph.bus.input };
    const wasHeld = last === 'brake' || last === 'stopped';
    if (last !== 'stopped' && train.drive === 'stopped') playAirExhaust(air, 'stop', AIR_VOLUME);
    if (wasHeld && (train.drive === 'power' || train.drive === 'coast')) playAirExhaust(air, 'release', AIR_VOLUME);

    if (!this.joints.advance(kmh, train.dtSec)) return;
    for (const clack of computeAxleClacks(kmh)) this.playClack(graph.bus.input, clack, train.structure.viaduct);
    this.swellViaduct(graph.viaduct.swell.gain, kmh);
  }

  /**
   * 高架橋の響きを、継ぎ目の音（ガタン・ゴトン）と同じ時刻に高める
   * @param param 響きの強弱
   * @param kmh 速度 [km/h]
   */
  private swellViaduct(param: AudioParam, kmh: number): void {
    for (const { delaySec, decaySec } of computeViaductSwells(kmh)) {
      const at = this.ctx.currentTime + JOINT_LEAD_SEC + delaySec;
      param.setTargetAtTime(VIADUCT_SWELL_PEAK, at, VIADUCT_SWELL_ATTACK_SEC);
      param.setTargetAtTime(VIADUCT_SWELL_REST, at + VIADUCT_SWELL_HOLD_SEC, decaySec);
    }
  }

  /**
   * 車軸 1 本が継ぎ目を通る音を予約する
   * @param dest 出力先
   * @param clack 音の強さ・高さ・時刻
   * @param isViaduct 高架橋の上か（床の空洞の響きを足す）
   */
  private playClack(dest: AudioNode, clack: AxleClack, isViaduct: boolean): void {
    const { intensity: vol, pitch } = clack;
    const at = this.ctx.currentTime + JOINT_LEAD_SEC + clack.delaySec;
    this.hitTone(dest, at, [165 * pitch, 44 * pitch, 0.075], { peak: vol * 0.85, attackSec: 0.003, decaySec: 0.105 });
    const gapHz = (860 + Math.random() * 280) * pitch;
    this.hitNoise(dest, at, gapHz, 1.6, { peak: vol * 0.72, attackSec: 0.002, decaySec: 0.072 });
    const clickHz = (2150 + Math.random() * 450) * pitch;
    this.hitNoise(dest, at, clickHz, 2, { peak: vol * 0.42, attackSec: 0.0015, decaySec: 0.032 });
    if (!isViaduct) return;
    this.hitTone(dest, at, [108 * pitch, 56 * pitch, 0.16], { peak: vol * 0.78, attackSec: 0.005, decaySec: 0.21 });
    this.hitTone(dest, at, [235 * pitch, 135 * pitch, 0.11], { peak: vol * 0.42, attackSec: 0.004, decaySec: 0.13 });
  }

  /**
   * 立ち上がって減衰する音量を作る
   * @param dest 出力先
   * @param at 開始時刻 [s]
   * @param shape 音の形
   * @returns 音量のノード
   */
  private hitEnvelope(dest: AudioNode, at: number, shape: HitShape): GainNode {
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(MIN_GAIN, at);
    env.gain.linearRampToValueAtTime(shape.peak, at + shape.attackSec);
    env.gain.exponentialRampToValueAtTime(MIN_GAIN, at + shape.decaySec);
    env.connect(dest);
    return env;
  }

  /**
   * 音程が下がる打音を予約する
   * @param dest 出力先
   * @param at 開始時刻 [s]
   * @param sweep 最初と最後の周波数 [Hz]、下がるまでの時間 [s]
   * @param shape 音の形
   */
  private hitTone(dest: AudioNode, at: number, sweep: readonly [number, number, number], shape: HitShape): void {
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(sweep[0], at);
    osc.frequency.exponentialRampToValueAtTime(sweep[1], at + sweep[2]);
    osc.connect(this.hitEnvelope(dest, at, shape));
    osc.start(at);
    osc.stop(at + shape.decaySec + 0.01);
  }

  /**
   * 帯域を絞ったノイズの打音を予約する
   * @param dest 出力先
   * @param at 開始時刻 [s]
   * @param hz 中心の周波数 [Hz]
   * @param q 帯域の鋭さ
   * @param shape 音の形
   */
  private hitNoise(dest: AudioNode, at: number, hz: number, q: number, shape: HitShape): void {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.connect(this.createFilter('bandpass', hz, q)).connect(this.hitEnvelope(dest, at, shape));
    src.start(at, Math.random() * 1.5);
    src.stop(at + shape.decaySec + 0.01);
  }

  /**
   * 鳴り続ける音の周波数と音量を反映する
   * @param graph 音声グラフ
   * @param train 電車の状態
   * @param kmh 速度 [km/h]
   * @param now 現在時刻 [s]
   */
  private applyLevels(graph: TrainRunGraph, train: TrainRunPlayback, kmh: number, now: number): void {
    const levels = computeTrainRunLevels(kmh, train.drive, train.structure.viaduct, now);
    for (const key of ['rumble', 'roar', 'wind', 'brakeNoise', 'squeal'] as const) {
      glide(graph[key].filter.frequency, levels[key].hz, now);
      glideLevel(graph[key], levels[key].gain, now);
    }
    glide(graph.roar.filter.Q, levels.roar.q, now);
    for (const [i, osc] of graph.squeal.oscillators.entries()) glide(osc.frequency, levels.squeal.hz + i * 13.5, now);

    const { viaduct } = levels;
    glideLevel(graph.viaduct, viaduct.gain, now);
    glide(graph.viaduct.low.frequency, viaduct.lowHz, now);
    glide(graph.viaduct.mid.frequency, viaduct.midHz, now);
    glide(graph.viaduct.deck.frequency, viaduct.deckHz, now);
  }

  /**
   * 歯車とモーターの音の周波数と音量を反映し、モーターが鳴る間は転動音を下げる
   * @param graph 音声グラフ
   * @param traction 音に使う速度と運転状態
   * @param now 現在時刻 [s]
   */
  private applyTraction(graph: TrainRunGraph, traction: TractionState, now: number): void {
    const { gear, motorCutoffHz } = computeTractionLevels(traction);
    const rollingGain = traction.drive === 'coast' ? 1 : ROLLING_DUCK_GAIN;
    graph.rolling.gain.setTargetAtTime(rollingGain, now, ROLLING_DUCK_SEC);
    glide(graph.motorCutoff.frequency, motorCutoffHz, now);
    graph.motorLink.update(traction.drive === 'power' || traction.drive === 'brake', now);
    glide(graph.gear.filter.frequency, gear.filterHz, now);
    glideLevel(graph.gear, gear.gain, now);
    for (const [i, osc] of graph.gear.oscillators.entries()) glide(osc.frequency, gear.hz * (i + 1), now);
  }

  /**
   * 音声グラフを作る（音量は 0 から始まる）
   * @returns 音声グラフ
   */
  private createGraph(): TrainRunGraph {
    const { ctx } = this;
    this.pinkNoise ??= createRollingNoise(ctx);
    const output = this.createGain(0);
    const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    if (panner) output.connect(panner).connect(this.destination);
    else output.connect(this.destination);
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -10;
    compressor.knee.value = 14;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.15;
    compressor.connect(output);
    const bus = new TrainEnvironmentBus(ctx, compressor, this.impulses);

    const sources: AudioScheduledSourceNode[] = [];
    const dest = bus.input;
    const rolling = this.createGain(1);
    rolling.connect(dest);
    return {
      bus,
      output,
      panner,
      sources,
      rolling,
      rumble: this.createNoiseBand(sources, rolling, this.pinkNoise, this.createFilter('lowpass', 120, 1.2)),
      roar: this.createNoiseBand(sources, rolling, this.pinkNoise, this.createFilter('bandpass', 320, 0.85)),
      wind: this.createNoiseBand(sources, rolling, this.noise, this.createFilter('bandpass', 950, 0.65)),
      brakeNoise: this.createNoiseBand(sources, dest, this.noise, this.createFilter('bandpass', 1350, 1.8)),
      viaduct: this.createViaductBody(sources, rolling, this.pinkNoise),
      gear: this.createToneBand(sources, dest, ['triangle', 'sawtooth'], this.createFilter('bandpass', 260, 1.6)),
      squeal: this.createToneBand(sources, dest, ['sine', 'triangle'], this.createFilter('bandpass', 2850, 12)),
      ...this.createMotorBody(dest),
    };
  }

  /**
   * 音量のノードを作る
   * @param value 音量
   * @returns ノード
   */
  private createGain(value: number): GainNode {
    const gain = this.ctx.createGain();
    gain.gain.value = value;
    return gain;
  }

  /**
   * フィルタを作る
   * @param type 種類
   * @param hz 周波数 [Hz]
   * @param q 鋭さ
   * @returns ノード
   */
  private createFilter(type: BiquadFilterType, hz: number, q: number): BiquadFilterNode {
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = hz;
    filter.Q.value = q;
    useBlockRate(filter.frequency);
    useBlockRate(filter.Q);
    return filter;
  }

  /**
   * 繰り返し鳴り続けるノイズを始める（音どうしの波形が重ならないよう、開始位置をずらす）
   * @param sources 止めるときのための記録先
   * @param buffer ノイズ
   * @returns 音源
   */
  private startNoise(sources: AudioScheduledSourceNode[], buffer: AudioBuffer): AudioBufferSourceNode {
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.start(0, (sources.length * 0.37) % 1.9);
    sources.push(src);
    return src;
  }

  /**
   * 帯域を絞ったノイズを作る
   * @param sources 止めるときのための記録先
   * @param dest 出力先
   * @param buffer ノイズ
   * @param filter 帯域
   * @returns 帯域と音量
   */
  private createNoiseBand(
    sources: AudioScheduledSourceNode[],
    dest: AudioNode,
    buffer: AudioBuffer,
    filter: BiquadFilterNode,
  ): NoiseBand {
    const gain = this.createGain(0);
    this.startNoise(sources, buffer).connect(filter).connect(gain);
    return { filter, gain, link: new GatedLink(gain, dest) };
  }

  /**
   * 帯域を絞った発振器の組を作る
   * @param sources 止めるときのための記録先
   * @param dest 出力先
   * @param types 発振器ごとの波形
   * @param filter 帯域
   * @returns 発振器・帯域・音量
   */
  private createToneBand(
    sources: AudioScheduledSourceNode[],
    dest: AudioNode,
    types: readonly OscillatorType[],
    filter: BiquadFilterNode,
  ): NoiseBand & { oscillators: OscillatorNode[] } {
    const gain = this.createGain(0);
    filter.connect(gain);
    const oscillators = types.map((type) => {
      const osc = this.ctx.createOscillator();
      osc.type = type;
      useBlockRate(osc.frequency);
      osc.connect(filter);
      osc.start();
      sources.push(osc);
      return osc;
    });
    return { filter, gain, oscillators, link: new GatedLink(gain, dest) };
  }

  /**
   * 高架橋の桁・床の響きを作る（強弱は swellViaduct で付ける）
   * @param sources 止めるときのための記録先
   * @param dest 出力先
   * @param buffer ノイズ
   * @returns 高架橋の響き
   */
  private createViaductBody(
    sources: AudioScheduledSourceNode[],
    dest: AudioNode,
    buffer: AudioBuffer,
  ): TrainRunGraph['viaduct'] {
    const src = this.startNoise(sources, buffer);
    const swell = this.createGain(VIADUCT_SWELL_REST);
    const [low, mid, deck] = (
      [
        [90, 1.6, 3.8],
        [185, 1.5, 3],
        [680, 1, 1.6],
      ] as const
    ).map(([hz, q, mix]) => {
      const filter = this.createFilter('bandpass', hz, q);
      src.connect(filter).connect(this.createGain(mix)).connect(swell);
      return filter;
    });
    const gain = this.createGain(0);
    swell.connect(gain);
    return { gain, link: new GatedLink(gain, dest), swell, low, mid, deck };
  }

  /**
   * モーターと車体の響きを作る
   * @param dest 出力先
   * @returns モーターの音の入り口・上限の周波数を決めるフィルタ・出力への接続
   */
  private createMotorBody(dest: AudioNode): Pick<TrainRunGraph, 'motorInput' | 'motorCutoff' | 'motorLink'> {
    const motorInput = this.createFilter('highpass', 55, 1);
    const motorCutoff = this.createFilter('lowpass', 2600, 0.7);
    const lowBody = this.createFilter('peaking', 620, 2.2);
    lowBody.gain.value = 5.5;
    const highBody = this.createFilter('peaking', 1580, 2.6);
    highBody.gain.value = 4.2;
    const level = this.createGain(MOTOR_LEVEL);
    motorInput.connect(motorCutoff).connect(lowBody).connect(highBody).connect(level);
    return { motorInput, motorCutoff, motorLink: new GatedLink(level, dest) };
  }
}
