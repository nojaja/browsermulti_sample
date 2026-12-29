import type { BrakeSkidParams } from './SoundModel';

/** 音量・周波数を追従させる時定数 [s] */
const FOLLOW_SEC = 0.04;
/** 消音する時定数 [s] */
const SILENCE_SEC = 0.05;

/**
 * ブレーキ・タイヤスキッド音 1 台分（自車と、周りの車両で共通）
 *
 * 純粋オシレータ直接出力を排し、路面擦過バンドパス + 動的Qデュアルフォルマント + スティックスリップ LFO + ゴム質感ローパスダンピングで構成する。
 */
export class TireSkidVoice {
  readonly skidDampingFilter: BiquadFilterNode;
  readonly skidGain: GainNode;
  readonly skidSquealGain: GainNode;
  readonly skidBandFilter: BiquadFilterNode | null = null;
  readonly skidFormantA: BiquadFilterNode | null = null;
  readonly skidFormantB: BiquadFilterNode | null = null;
  readonly skidNoiseSource: AudioBufferSourceNode | null = null;
  readonly skidLfo: OscillatorNode;
  readonly skidLfoGain: GainNode;

  /**
   * @param ctx AudioContext
   * @param noise ノイズの波形（作れなかった環境では null。摩擦音を省く）
   * @param destination 出力先
   */
  constructor(
    private readonly ctx: BaseAudioContext,
    noise: AudioBuffer | null,
    destination: AudioNode,
  ) {
    this.skidDampingFilter = this.createFilter('lowpass', 3400, destination);
    this.skidGain = this.createSilentGain();
    this.skidSquealGain = this.createSilentGain();

    this.skidLfo = ctx.createOscillator();
    this.skidLfo.type = 'sine';
    this.skidLfo.frequency.value = 16;
    this.skidLfoGain = ctx.createGain();
    this.skidLfoGain.gain.value = 42;
    this.skidLfo.connect(this.skidLfoGain);

    if (noise) {
      this.skidBandFilter = this.createFilter('bandpass', 480, this.skidGain, 2.0);
      this.skidFormantA = this.createFilter('bandpass', 880, this.skidSquealGain, 6.5);
      this.skidFormantB = this.createFilter('bandpass', 1690, this.skidSquealGain, 8.5);
      this.skidNoiseSource = ctx.createBufferSource();
      this.skidNoiseSource.buffer = noise;
      this.skidNoiseSource.loop = true;
      for (const filter of [this.skidBandFilter, this.skidFormantA, this.skidFormantB]) {
        this.skidNoiseSource.connect(filter);
      }
      this.skidLfoGain.connect(this.skidFormantA.frequency);
      this.skidLfoGain.connect(this.skidFormantB.frequency);
      this.skidNoiseSource.start();
    }
    this.skidLfo.start();
  }

  /**
   * フィルタを作ってつなぐ
   * @param type 種類
   * @param hz 周波数 [Hz]
   * @param destination 接続先
   * @param q Q 値（省略時は既定値）
   * @returns フィルタ
   */
  private createFilter(type: BiquadFilterType, hz: number, destination: AudioNode, q?: number): BiquadFilterNode {
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = hz;
    if (q !== undefined) filter.Q.value = q;
    filter.connect(destination);
    return filter;
  }

  /**
   * 無音で始まる音量ノードを作り、ローパスへつなぐ
   * @returns 音量ノード
   */
  private createSilentGain(): GainNode {
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    gain.connect(this.skidDampingFilter);
    return gain;
  }

  /**
   * 滑りに合わせて音量と音色を変える
   * @param p 音量・周波数・Q 値
   */
  apply(p: BrakeSkidParams): void {
    const t = this.ctx.currentTime;
    this.skidBandFilter?.frequency.setTargetAtTime(p.filterHz, t, FOLLOW_SEC);
    this.skidFormantA?.frequency.setTargetAtTime(p.squealHz, t, FOLLOW_SEC);
    this.skidFormantB?.frequency.setTargetAtTime(p.formantBHz, t, FOLLOW_SEC);
    this.skidFormantA?.Q.setTargetAtTime(p.formantAQ, t, FOLLOW_SEC);
    this.skidFormantB?.Q.setTargetAtTime(p.formantBQ, t, FOLLOW_SEC);
    this.skidLfo.frequency.setTargetAtTime(p.lfoHz, t, FOLLOW_SEC);
    this.skidGain.gain.setTargetAtTime(p.targetGain, t, FOLLOW_SEC);
    this.skidSquealGain.gain.setTargetAtTime(p.squealGain, t, FOLLOW_SEC);
  }

  /** 滑りが収まったので消音する（ノードは残す） */
  silence(): void {
    this.skidGain.gain.setTargetAtTime(0, this.ctx.currentTime, SILENCE_SEC);
    this.skidSquealGain.gain.setTargetAtTime(0, this.ctx.currentTime, SILENCE_SEC);
  }

  /** 止めてノードを解放する */
  stop(): void {
    try {
      this.skidNoiseSource?.stop();
      this.skidLfo.stop();
    } catch {
      // ignore
    }
    const nodes = [
      this.skidNoiseSource,
      this.skidBandFilter,
      this.skidFormantA,
      this.skidFormantB,
      this.skidDampingFilter,
      this.skidLfo,
      this.skidLfoGain,
      this.skidSquealGain,
      this.skidGain,
    ];
    for (const node of nodes) node?.disconnect();
  }
}
