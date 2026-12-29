/**
 * 線路の周りの響き（高架橋の防音壁の反射・トンネルの残響）を付ける音声バス（shadow_sfx_and_casual_controls §2.3）
 */
import { mulberry32 } from '../../../domain/math/prng';
import type { RailStructure } from '../../../domain/rail/trainTracks';
import { GatedLink } from './GatedLink';

const TUNNEL_SEND_GAIN = 0.52;
const VIADUCT_SEND_GAIN = 0.82;
/** 響きを切り替える時定数 [s] */
const SWITCH_SEC = 0.12;

/** 高架橋の両側の防音壁からの早い反射 */
const VIADUCT_TAPS = [
  { sec: 0.012, amps: [0.9, 0.65] },
  { sec: 0.023, amps: [0.58, 0.85] },
  { sec: 0.037, amps: [0.52, 0.4] },
  { sec: 0.053, amps: [0.34, 0.44] },
  { sec: 0.074, amps: [0.25, 0.22] },
] as const;
const TAP_SAMPLES = 18;

/**
 * 1 チャンネル分の波形を書き込む関数
 */
type ChannelWriter = (data: Float32Array, channel: number, rate: number) => void;

/**
 * ステレオのインパルス応答を作る
 * @param ctx AudioContext
 * @param durationSec 長さ [s]
 * @param write チャンネルごとの書き込み
 * @returns インパルス応答
 */
export function createImpulse(ctx: BaseAudioContext, durationSec: number, write: ChannelWriter): AudioBuffer {
  const buffer = ctx.createBuffer(2, Math.floor(ctx.sampleRate * durationSec), ctx.sampleRate);
  for (const channel of [0, 1]) write(buffer.getChannelData(channel), channel, ctx.sampleRate);
  return buffer;
}

/**
 * トンネルの重く長い残響
 * @param ctx AudioContext
 * @returns インパルス応答
 */
export function createTunnelImpulse(ctx: BaseAudioContext): AudioBuffer {
  const random = mulberry32(231500);
  return createImpulse(ctx, 1.45, (data) => {
    let low = 0;
    for (let i = 0; i < data.length; i++) {
      low = low * 0.82 + (random() * 2 - 1) * Math.pow(1 - i / data.length, 2.35) * 0.18;
      data[i] = low * 1.8;
    }
  });
}

/**
 * 上が開いた高架橋の、短く硬い残響
 * @param ctx AudioContext
 * @returns インパルス応答
 */
export function createViaductImpulse(ctx: BaseAudioContext): AudioBuffer {
  const random = mulberry32(231501);
  return createImpulse(ctx, 0.42, (data, channel, rate) => {
    let previous = 0;
    let low = 0;
    for (let i = 0; i < data.length; i++) {
      const raw = (random() * 2 - 1) * Math.pow(1 - i / data.length, 2.4);
      low = low * 0.58 + (raw - previous * 0.55) * 0.42;
      previous = raw;
      data[i] = low * 0.95;
    }
    for (const { sec, amps } of VIADUCT_TAPS) {
      const start = Math.floor(sec * rate);
      for (let k = 0; k < TAP_SAMPLES; k++) {
        data[start + k] += (random() * 2 - 1) * amps[channel] * Math.sin((k / TAP_SAMPLES) * Math.PI) * 0.75;
      }
    }
  });
}

/** 響きへ送る音量と、入力からの接続（区間の外では切り離す） */
interface ReverbSend {
  gain: GainNode;
  link: GatedLink;
}

/** 作り直さずに使い回すインパルス応答 */
export interface EnvironmentImpulses {
  tunnel?: AudioBuffer;
  viaduct?: AudioBuffer;
}

/**
 * 直接音に、線路の構造に応じた響きを足すバス。響きのノードは、その構造を初めて走るときに作る。
 */
export class TrainEnvironmentBus {
  /** 音を入れるノード */
  readonly input: GainNode;
  private tunnelSend: ReverbSend | null = null;
  private viaductSend: ReverbSend | null = null;

  /**
   * @param ctx AudioContext
   * @param output 出力先
   * @param impulses 使い回すインパルス応答
   */
  constructor(
    private readonly ctx: BaseAudioContext,
    private readonly output: AudioNode,
    private readonly impulses: EnvironmentImpulses,
  ) {
    this.input = ctx.createGain();
    this.input.connect(output);
  }

  /**
   * 線路の構造に合わせて響きを切り替える
   * @param structure 線路の構造
   */
  setStructure(structure: RailStructure): void {
    if (structure.tunnel) this.tunnelSend ??= this.createTunnel();
    if (structure.viaduct) this.viaductSend ??= this.createViaduct();
    const now = this.ctx.currentTime;
    this.tunnelSend?.gain.gain.setTargetAtTime(structure.tunnel ? TUNNEL_SEND_GAIN : 0, now, SWITCH_SEC);
    this.tunnelSend?.link.update(structure.tunnel, now);
    this.viaductSend?.gain.gain.setTargetAtTime(structure.viaduct ? VIADUCT_SEND_GAIN : 0, now, SWITCH_SEC);
    this.viaductSend?.link.update(structure.viaduct, now);
  }

  /**
   * 入力から分岐し、残響を通して出力へ戻す（入力とは、その区間を走る間だけつなぐ）
   * @param impulse インパルス応答
   * @param wetGain 残響の音量
   * @returns 残響へ送る音量
   */
  private createReverb(impulse: AudioBuffer, wetGain: number): ReverbSend {
    const send = this.ctx.createGain();
    send.gain.value = 0;
    const convolver = this.ctx.createConvolver();
    convolver.buffer = impulse;
    const wet = this.ctx.createGain();
    wet.gain.value = wetGain;
    send.connect(convolver).connect(wet).connect(this.output);
    return { gain: send, link: new GatedLink(this.input, send) };
  }

  /**
   * トンネルの残響を作る
   * @returns 残響へ送る音量
   */
  private createTunnel(): ReverbSend {
    this.impulses.tunnel ??= createTunnelImpulse(this.ctx);
    return this.createReverb(this.impulses.tunnel, 1);
  }

  /**
   * 高架橋の残響と、左右の防音壁の間を往復する反射を作る
   * @returns 響きへ送る音量
   */
  private createViaduct(): ReverbSend {
    const { ctx } = this;
    this.impulses.viaduct ??= createViaductImpulse(ctx);
    const send = this.createReverb(this.impulses.viaduct, 0.75);

    const wall = ctx.createBiquadFilter();
    wall.type = 'bandpass';
    wall.frequency.value = 720;
    wall.Q.value = 0.6;
    const damping = ctx.createBiquadFilter();
    damping.type = 'lowpass';
    damping.frequency.value = 2200;
    const [left, right] = [0.016, 0.025].map((sec) => {
      const delay = ctx.createDelay(0.1);
      delay.delayTime.value = sec;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.36;
      wall.connect(delay).connect(feedback);
      return { delay, feedback };
    });
    left.feedback.connect(damping).connect(right.delay);
    right.feedback.connect(left.delay);

    const merger = ctx.createChannelMerger(2);
    left.delay.connect(merger, 0, 0);
    right.delay.connect(merger, 0, 1);
    const slap = ctx.createGain();
    slap.gain.value = 0.58;
    send.gain.connect(wall);
    merger.connect(slap).connect(this.output);
    return send;
  }
}
