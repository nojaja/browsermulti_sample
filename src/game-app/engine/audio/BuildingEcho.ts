/**
 * ビルに囲まれた場所の反響（shadow_sfx_and_casual_controls §2.5）
 *
 * 聞く位置の周りの建物の近さと高さから反響の強さを測り、屋外の音に街の残響を足す。
 */
import { mulberry32 } from '../../../domain/math/prng';
import { GatedLink } from './GatedLink';
import { createImpulse } from './TrainEnvironmentBus';

/** 建物を探す方向の数 */
const RAY_COUNT = 16;
/** 建物を探す間隔 [m] */
const RAY_STEP = 4;
/** 建物を探す距離 [m] */
const RAY_LENGTH = 60;
/** これより近い壁は、反響の強さを同じとみなす距離 [m] */
const NEAR_WALL = 6;
/** 反響し始める建物の高さと、反響が最大になる高さ [m]（耳の高さから測る） */
const MIN_WALL_HEIGHT = 3;
const FULL_WALL_HEIGHT = 20;
/** 反響し始める囲まれ具合と、反響が最大になるまでの幅 */
const MIN_ENCLOSURE = 0.06;
const ENCLOSURE_RANGE = 0.6;
/** 測り直す間隔 [s] */
const PROBE_INTERVAL_SEC = 0.25;

/** 反響の最大音量 */
const MAX_WET_GAIN = 1.2;
/** 反響の強さを変える時定数 [s] */
const WET_SMOOTH_SEC = 0.2;
/** 残響の長さ [s] */
const ECHO_SEC = 1.3;
/** 道の両側の壁を往復する反射（時刻と、左右の強さ） */
const WALL_TAPS = [
  { sec: 0.034, amps: [0.95, 0.45] },
  { sec: 0.058, amps: [0.4, 0.85] },
  { sec: 0.091, amps: [0.68, 0.32] },
  { sec: 0.127, amps: [0.28, 0.6] },
  { sec: 0.176, amps: [0.44, 0.22] },
  { sec: 0.238, amps: [0.18, 0.34] },
] as const;
/** 1 回の反射の長さ [s] */
const TAP_SEC = 0.003;

/** 反響も付ける、街中で鳴る単発の効果音 */
const OUTDOOR_ONE_SHOT = /^sfx\/(shot_|explosion$|collision$|vehicle_run_over$|player_blown_scream$)/;

/** 指定した位置の建物の屋上の高さ [m]（建物が無ければ null） */
export type BuildingTopAt = (x: number, y: number) => number | null;

/**
 * 街中で鳴る単発の効果音か（画面操作の音や取得音には反響を付けない）
 * @param key 音声アセットキー
 * @returns 反響を付けるなら true
 */
export function isOutdoorOneShot(key: string): boolean {
  return OUTDOOR_ONE_SHOT.test(key);
}

/**
 * 1 方向の建物による反射の強さ
 * @param ear 耳の位置
 * @param ear.x ワールド X
 * @param ear.y ワールド Y
 * @param ear.z 高さ
 * @param angle 方向 [rad]
 * @param topAt 屋上の高さ
 * @returns 強さ（0〜1。近く高い建物ほど強い）
 */
function measureRay(ear: { x: number; y: number; z: number }, angle: number, topAt: BuildingTopAt): number {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  let best = 0;
  for (let d = RAY_STEP; d < RAY_LENGTH; d += RAY_STEP) {
    const nearness = Math.min(1, (RAY_LENGTH - d) / (RAY_LENGTH - NEAR_WALL));
    // これより先は、どれだけ高い建物でも今の強さを超えない
    if (nearness <= best) break;
    const top = topAt(ear.x + cos * d, ear.y + sin * d);
    if (top === null) continue;
    const tallness = (top - ear.z - MIN_WALL_HEIGHT) / (FULL_WALL_HEIGHT - MIN_WALL_HEIGHT);
    best = Math.max(best, nearness * Math.min(1, tallness));
  }
  return best;
}

/**
 * 周りの建物から反響の強さを求める
 * @param ear 耳の位置
 * @param ear.x ワールド X
 * @param ear.y ワールド Y
 * @param ear.z 高さ
 * @param topAt 屋上の高さ
 * @returns 反響の強さ（0: 開けた場所 〜 1: 高いビルに挟まれた道）
 */
export function measureBuildingEcho(ear: { x: number; y: number; z: number }, topAt: BuildingTopAt): number {
  let sum = 0;
  for (let i = 0; i < RAY_COUNT; i++) sum += measureRay(ear, (i / RAY_COUNT) * Math.PI * 2, topAt);
  return Math.max(0, Math.min(1, (sum / RAY_COUNT - MIN_ENCLOSURE) / ENCLOSURE_RANGE));
}

/**
 * 反響の強さを一定の間隔で測り直す（毎フレーム建物を探さない）
 */
export class BuildingEchoProbe {
  private amount = 0;
  private waitSec = 0;

  /** 次の更新で必ず測り直す */
  reset(): void {
    this.amount = 0;
    this.waitSec = 0;
  }

  /**
   * 時間を進め、必要なら測り直す
   * @param ear 耳の位置
   * @param ear.x ワールド X
   * @param ear.y ワールド Y
   * @param ear.z 高さ
   * @param dtSec 経過時間 [s]
   * @param topAt 屋上の高さ
   * @returns 反響の強さ（0〜1）
   */
  update(ear: { x: number; y: number; z: number }, dtSec: number, topAt: BuildingTopAt): number {
    this.waitSec -= dtSec;
    if (this.waitSec <= 0) {
      this.waitSec = PROBE_INTERVAL_SEC;
      this.amount = measureBuildingEcho(ear, topAt);
    }
    return this.amount;
  }
}

/**
 * ビル街の残響（両側の壁の反射と、こもりながら消える響き）
 * @param ctx AudioContext
 * @returns インパルス応答
 */
export function createBuildingImpulse(ctx: BaseAudioContext): AudioBuffer {
  const random = mulberry32(340020);
  return createImpulse(ctx, ECHO_SEC, (data, channel, rate) => {
    const firstSample = Math.floor(WALL_TAPS[0].sec * rate);
    let low = 0;
    for (let i = firstSample; i < data.length; i++) {
      const life = (i - firstSample) / (data.length - firstSample);
      // 往復するほど高い音から失われる
      const smooth = 0.5 + 0.4 * life;
      low = low * smooth + (random() * 2 - 1) * (1 - smooth);
      data[i] = low * Math.exp(-4.5 * life) * (1 - life) * 0.3;
    }
    const tapSamples = Math.max(1, Math.floor(TAP_SEC * rate));
    for (const { sec, amps } of WALL_TAPS) {
      const start = Math.floor(sec * rate);
      for (let k = 0; k < tapSamples; k++) {
        data[start + k] += (random() * 2 - 1) * amps[channel] * Math.sin((k / tapSamples) * Math.PI) * 0.6;
      }
    }
  });
}

/**
 * 屋外の音のバス。直接音はそのまま出力し、ビルの多い場所では残響を足す。
 */
export class BuildingEchoBus {
  /** 屋外の音を入れるノード */
  readonly input: GainNode;
  private echo: { wet: GainNode; link: GatedLink } | null = null;

  /**
   * @param ctx AudioContext
   * @param output 出力先
   */
  constructor(
    private readonly ctx: BaseAudioContext,
    private readonly output: AudioNode,
  ) {
    this.input = ctx.createGain();
    this.input.connect(output);
  }

  /**
   * 反響の強さを変える（残響は初めて必要になったときに作り、反響しない間は計算を止める）
   * @param amount 反響の強さ（0〜1）
   */
  setAmount(amount: number): void {
    if (amount > 0) this.echo ??= this.createEcho();
    if (!this.echo) return;
    const now = this.ctx.currentTime;
    this.echo.wet.gain.setTargetAtTime(amount * MAX_WET_GAIN, now, WET_SMOOTH_SEC);
    this.echo.link.update(amount > 0, now);
  }

  /**
   * 残響のノードを作る
   * @returns 残響の音量と、入力からの接続
   */
  private createEcho(): { wet: GainNode; link: GatedLink } {
    const convolver = this.ctx.createConvolver();
    convolver.buffer = createBuildingImpulse(this.ctx);
    const wet = this.ctx.createGain();
    wet.gain.value = 0;
    convolver.connect(wet).connect(this.output);
    return { wet, link: new GatedLink(this.input, convolver) };
  }
}
