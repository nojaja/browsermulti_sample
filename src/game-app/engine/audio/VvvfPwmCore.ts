/**
 * E231系500番台の三相 3 レベル PWM インバーターが出すモーター音の波形合成（shadow_sfx_and_casual_controls §2.3）
 *
 * AudioWorklet の中で動くため、DOM・Web Audio の API は使わない。
 */

/** インバーターの動作状態 */
export interface VvvfPwmParams {
  /** スイッチングしているか */
  active: boolean;
  /** 低速のダイポーラ変調を使うか */
  dipolar: boolean;
  /** モーターに流す交流の周波数 [Hz] */
  feHz: number;
  /** 搬送波の周波数 [Hz]（非同期モードだけで使う） */
  fcHz: number;
  /** 同期モードのパルス数（0 は非同期モード） */
  syncPulse: 0 | 1 | 3;
  /** 変調率 */
  modIndex: number;
  /** 搬送波の周波数を散らす幅 [Hz] */
  randomRangeHz: number;
  /** 音量 */
  gain: number;
}

/** 止まっているインバーター */
export const VVVF_GATE_OFF: VvvfPwmParams = {
  active: false,
  dipolar: false,
  feHz: 0,
  fcHz: 1000,
  syncPulse: 0,
  modIndex: 0,
  randomRangeHz: 0,
  gain: 0,
};

/** 1 サンプルあたりの計算回数（折り返し雑音を抑える） */
const OVERSAMPLE = 4;
const TWO_PI = Math.PI * 2;
const SIN_120 = Math.sin(TWO_PI / 3);
/** 搬送波の周波数を散らし直す間隔 [s] */
const RANDOM_INTERVAL_SEC = 1 / 90;
/** これより小さい音量の立ち下がりは無音とみなす */
const SILENT_ENVELOPE = 0.0001;

/**
 * 三角波
 * @param phase 位相（0..1）
 * @returns 値（-1..1）
 */
function triangle(phase: number): number {
  return phase < 0.5 ? 4 * phase - 1 : 3 - 4 * phase;
}

/**
 * 3 レベルインバーター 1 相の出力
 * @param value 電圧の指令値
 * @param upper 上のしきい値（以上なら 1）
 * @param lower 下のしきい値（未満なら -1）
 * @returns -1・0・1 のいずれか
 */
function threeLevel(value: number, upper: number, lower: number): number {
  if (value >= upper) return 1;
  return value < lower ? -1 : 0;
}

/**
 * 三相 PWM の線間電圧からモーター音の波形を作る
 */
export class VvvfPwmCore {
  /** 目標の動作状態（値は滑らかに追従する） */
  params: VvvfPwmParams = VVVF_GATE_OFF;
  private theta = 0;
  private carrierPhase = 0;
  private envelope = 0;
  private gain = 0;
  private fe = 0;
  private fc = 1000;
  private mod = 0;
  private randomTimer = 0;
  private randomOffsetHz = 0;
  private coil = 0;
  private dcIn = 0;
  private dcOut = 0;
  /** 1 相の出力を決めるしきい値（1 秒に約 19 万回求めるので、結果のオブジェクトを作らずここへ書く） */
  private upper = 0;
  private lower = 0;
  private readonly dt: number;

  /**
   * @param sampleRate サンプルレート [Hz]
   * @param random 搬送波を散らす乱数（0 以上 1 未満）
   */
  constructor(
    sampleRate: number,
    private readonly random: () => number = Math.random,
  ) {
    this.dt = 1 / (sampleRate * OVERSAMPLE);
  }

  /**
   * 波形を書き込む
   * @param out 出力先
   */
  process(out: Float32Array): void {
    const target = this.params;
    for (let i = 0; i < out.length; i++) {
      this.envelope += ((target.active ? 1 : 0) - this.envelope) * 0.0045;
      if (!target.active && this.envelope < SILENT_ENVELOPE) {
        out[i] = 0;
        continue;
      }
      this.follow(target);
      out[i] = this.removeDc(this.sampleMotor()) * this.envelope * this.gain;
    }
  }

  /**
   * 周波数・変調率・音量を目標へ近づける
   * @param target 目標の動作状態
   */
  private follow(target: VvvfPwmParams): void {
    this.gain += (target.gain - this.gain) * 0.004;
    this.fe += (target.feHz - this.fe) * 0.006;
    this.fc += (target.fcHz - this.fc) * 0.008;
    this.mod += (target.modIndex - this.mod) * 0.006;
  }

  /**
   * 1 サンプル分のモーター音
   * @returns 波形の値
   */
  private sampleMotor(): number {
    let sum = 0;
    // 位相の進みはごく小さいので、三角関数は 1 サンプルに 1 回だけ計算し、残りは回転で求める
    const step = TWO_PI * this.fe * this.dt;
    const stepSin = step * (1 - (step * step) / 6);
    const stepCos = 1 - (step * step) / 2;
    let sin = Math.sin(this.theta);
    let cos = Math.cos(this.theta);
    for (let s = 0; s < OVERSAMPLE; s++) {
      this.theta += step;
      if (this.theta >= TWO_PI) this.theta -= TWO_PI;
      const nextSin = sin * stepCos + cos * stepSin;
      cos = cos * stepCos - sin * stepSin;
      sin = nextSin;
      const voltage = this.lineVoltage(sin, cos);
      // モーターの巻線（電流の遅れ）を通した成分と、スイッチングの角の成分を混ぜる
      this.coil += (voltage - this.coil) * 0.16;
      sum += this.coil * 0.72 + (voltage - this.coil) * 0.34;
    }
    return sum / OVERSAMPLE;
  }

  /**
   * 三相の線間電圧を混ぜた値
   * @param sin 交流の位相の正弦
   * @param cos 交流の位相の余弦
   * @returns 電圧（-1..1）
   */
  private lineVoltage(sin: number, cos: number): number {
    const sinV = -0.5 * sin - SIN_120 * cos;
    const sinW = -0.5 * sin + SIN_120 * cos;
    const isSinglePulse = this.params.syncPulse === 1;
    if (isSinglePulse) this.updateSinglePulseThresholds();
    else this.updateCarrierThresholds();
    const { upper, lower } = this;
    const scale = isSinglePulse ? 1 : this.mod;
    // 3 次高調波を足して、電圧の利用率を上げる（1 パルスモードでは使わない）
    const third = isSinglePulse ? 0 : 0.16 * this.mod * (3 * sin - 4 * sin * sin * sin);
    const u = threeLevel(scale * sin + third, upper, lower);
    const v = threeLevel(scale * sinV + third, upper, lower);
    const w = threeLevel(scale * sinW + third, upper, lower);
    return ((u - v) * 0.62 + (v - w) * 0.24 - (w - u) * 0.14) * 0.5;
  }

  /**
   * 1 パルスモードのしきい値を求める（半周期に 1 回だけ切り替える）
   */
  private updateSinglePulseThresholds(): void {
    const dead = Math.max(0.02, (1.12 - this.mod) * 0.55);
    this.upper = dead;
    this.lower = -dead;
  }

  /**
   * 搬送波と比べるモードのしきい値を求める
   */
  private updateCarrierThresholds(): void {
    const carrier = triangle(this.advanceCarrier());
    const upper = (carrier + 1) * 0.5;
    const lower = (carrier - 1) * 0.5;
    const { dipolar } = this.params;
    this.upper = dipolar ? upper * 1.15 - 0.15 : upper;
    this.lower = dipolar ? lower * 1.15 + 0.15 : lower;
  }

  /**
   * 搬送波を進める（同期モードでは交流の位相に合わせる）
   * @returns 搬送波の位相（0..1）
   */
  private advanceCarrier(): number {
    const { syncPulse, randomRangeHz } = this.params;
    if (syncPulse > 0) return ((this.theta * (syncPulse * 2 - 1)) / TWO_PI) % 1;
    this.randomTimer += this.dt;
    if (this.randomTimer >= RANDOM_INTERVAL_SEC) {
      this.randomTimer -= RANDOM_INTERVAL_SEC;
      this.randomOffsetHz = (this.random() + this.random() - 1) * randomRangeHz;
    }
    this.carrierPhase = (this.carrierPhase + Math.max(80, this.fc + this.randomOffsetHz) * this.dt) % 1;
    return this.carrierPhase;
  }

  /**
   * 直流成分を取り除く
   * @param sample 波形の値
   * @returns 直流を除いた値
   */
  private removeDc(sample: number): number {
    this.dcOut = sample - this.dcIn + 0.996 * this.dcOut;
    this.dcIn = sample;
    return this.dcOut;
  }
}
