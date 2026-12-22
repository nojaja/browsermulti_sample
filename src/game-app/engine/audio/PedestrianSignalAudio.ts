import type { PedestrianSignalAudioMode } from '../../../domain/road/signalTiming';

/** 擬音式歩行者信号の発音トークン */
export type SoundToken = 'PIYO_1' | 'PIYO_2' | 'KAKKO_1' | 'KAKKO_2';
/** スピーカー側（A=手前 / B=対向） */
export type SpeakerSide = 'A' | 'B';

/** コイト1015号 音響合成・鳴き交わしパラメータ */
export interface Koito1015Params {
  piyoRestSec: number;
  kakkoRestSec: number;
  pitchScale: number;
  piyoStartHz: number;
  piyoEndHz: number;
  kakkoHiHz: number;
  kakkoRatio: number;
  kakkoGapMs: number;
  hornResonance: number;
  drive: number;
  stereoWidth: number;
  reverbMix: number;
}

/** コイト1015号 標準パラメータ（docs/reference/1015.html 準拠） */
export const KOITO_1015_DEFAULT_PARAMS: Koito1015Params = {
  piyoRestSec: 1.25,
  kakkoRestSec: 1.5,
  pitchScale: 1.0,
  piyoStartHz: 2300,
  piyoEndHz: 1540,
  kakkoHiHz: 910,
  kakkoRatio: 1.255,
  kakkoGapMs: 370,
  hornResonance: 0.7,
  drive: 0.45,
  stereoWidth: 0.55,
  reverbMix: 0.18,
};

/** 歩行者信号音の最大ゲインと可聴距離 [m] */
const PED_SIGNAL_MAX_GAIN = 0.28;
const PED_SIGNAL_MAX_DISTANCE = 55;

/** 屋外レフレックスホーンの非整数倍共振モード比率 */
const HORN_RATIOS = [1.0, 1.48, 2.13, 2.89];
const HORN_BASE_HZ = 1050;
const PIYO_HARMONICS = [
  { mult: 1, amp: 1.0 },
  { mult: 2, amp: 0.14 },
  { mult: 3, amp: 0.055 },
];
const KAKKO_HARMONICS = [
  { mult: 1, amp: 1.0 },
  { mult: 2, amp: 0.16 },
  { mult: 3, amp: 0.07 },
];

/**
 * 距離に応じた歩行者信号音のゲインを算出する（55m 以上は 0）
 * @param distanceMeters 交差点までの距離 [m]
 * @returns ゲイン (0..PED_SIGNAL_MAX_GAIN)
 */
export function computePedestrianSignalGain(distanceMeters: number): number {
  if (!Number.isFinite(distanceMeters) || distanceMeters >= PED_SIGNAL_MAX_DISTANCE) return 0;
  return PED_SIGNAL_MAX_GAIN * (1 - Math.max(0, distanceMeters) / PED_SIGNAL_MAX_DISTANCE);
}

/**
 * 各トークンの発音長（秒）を返す
 * @param token 発音トークン
 * @param params 合成パラメータ
 * @returns 発音長 [s]
 */
export function getTokenDurationSec(token: SoundToken, params: Koito1015Params = KOITO_1015_DEFAULT_PARAMS): number {
  const gapSec = params.kakkoGapMs / 1000;
  switch (token) {
    case 'PIYO_1':
      return 0.175;
    case 'PIYO_2':
      return 0.255 + 0.175;
    case 'KAKKO_1':
      return 0.115 + gapSec + 0.24;
    case 'KAKKO_2':
      return 0.17 + 0.11 + gapSec + 0.24;
  }
}

/** 音響出力先インターフェース（テスト用モック差し替え可能） */
export interface PedestrianSignalSink {
  triggerToken(token: SoundToken, side: SpeakerSide, gain: number): void;
  emergencyMute(): void;
}

/** 歩行者用音響信号の毎フレーム入力 */
export interface PedestrianSignalAudioInput {
  signalId: string | null;
  mode: PedestrianSignalAudioMode;
  distance: number;
  dtSec: number;
}

type SchedulerState = 'IDLE' | 'SPK_A_EMIT' | 'WAIT_A_TO_B' | 'SPK_B_EMIT' | 'WAIT_B_TO_A';

const SCRAMBLE_SEQUENCE: ReadonlyArray<{ token: SoundToken; side: SpeakerSide }> = [
  { token: 'PIYO_1', side: 'A' },
  { token: 'PIYO_2', side: 'B' },
  { token: 'KAKKO_1', side: 'A' },
  { token: 'KAKKO_2', side: 'B' },
];

/**
 * 異種鳴き交わしスケジューラ FSM（通常交差点のピヨ/カッコーおよびスクランブル 4 音巡回）
 */
export class PedestrianSignalScheduler {
  private activeSignalId: string | null = null;
  private activeMode: PedestrianSignalAudioMode = 'none';
  private state: SchedulerState = 'IDLE';
  private timer = 0;
  private currentEmitDur = 0;
  private lastTokenIsKakko = false;
  private scrambleStep = 0;

  /**
   * @param sink 発音・即時遮断の出力先
   * @param params 鳴き交わしパラメータ
   */
  constructor(
    private readonly sink: PedestrianSignalSink,
    private readonly params: Koito1015Params = KOITO_1015_DEFAULT_PARAMS,
  ) {}

  /**
   * 状態を初期化する
   */
  reset(): void {
    if (this.state !== 'IDLE') {
      this.sink.emergencyMute();
    }
    this.activeSignalId = null;
    this.activeMode = 'none';
    this.state = 'IDLE';
    this.timer = 0;
    this.currentEmitDur = 0;
    this.lastTokenIsKakko = false;
    this.scrambleStep = 0;
  }

  /**
   * 毎フレームの信号状態に合わせて鳴き交わし・即時遮断を更新する
   * @param signalId 最も近い信号交差点 ID（範囲外なら null）
   * @param mode 現在の鳴動モード
   * @param gain 距離減衰後の音量
   * @param dtSec 経過時間 [s]
   */
  update(signalId: string | null, mode: PedestrianSignalAudioMode, gain: number, dtSec: number): void {
    if (!signalId || mode === 'none' || gain <= 0) {
      if (this.state !== 'IDLE') {
        this.sink.emergencyMute();
        this.state = 'IDLE';
      }
      this.activeSignalId = signalId;
      this.activeMode = 'none';
      return;
    }

    if (signalId !== this.activeSignalId || mode !== this.activeMode || this.state === 'IDLE') {
      this.activeSignalId = signalId;
      this.activeMode = mode;
      this.scrambleStep = 0;
      this.emitNext('SPK_A_EMIT', mode, gain);
      return;
    }

    this.timer += Math.max(0, dtSec);
    this.stepWaitAndEmit(mode, gain);
  }

  /**
   * 発音完了と無音休止のタイマーを進めて次の発音へ遷移する
   * @param mode 鳴動モード
   * @param gain 音量
   */
  private stepWaitAndEmit(mode: PedestrianSignalAudioMode, gain: number): void {
    const restSec = this.lastTokenIsKakko ? this.params.kakkoRestSec : this.params.piyoRestSec;
    if (this.state === 'SPK_A_EMIT' && this.timer >= this.currentEmitDur) {
      this.state = 'WAIT_A_TO_B';
      this.timer = 0;
    } else if (this.state === 'WAIT_A_TO_B' && this.timer >= restSec) {
      this.emitNext('SPK_B_EMIT', mode, gain);
    } else if (this.state === 'SPK_B_EMIT' && this.timer >= this.currentEmitDur) {
      this.state = 'WAIT_B_TO_A';
      this.timer = 0;
    } else if (this.state === 'WAIT_B_TO_A' && this.timer >= restSec) {
      this.emitNext('SPK_A_EMIT', mode, gain);
    }
  }

  /**
   * 指定スピーカーから次の擬音トークンを発音する
   * @param targetState 発音先状態
   * @param mode 鳴動モード
   * @param gain 音量
   */
  private emitNext(targetState: 'SPK_A_EMIT' | 'SPK_B_EMIT', mode: PedestrianSignalAudioMode, gain: number): void {
    this.state = targetState;
    this.timer = 0;
    const { token, side } = this.selectTokenAndSide(targetState, mode);
    this.lastTokenIsKakko = token === 'KAKKO_1' || token === 'KAKKO_2';
    this.currentEmitDur = getTokenDurationSec(token, this.params);
    this.sink.triggerToken(token, side, gain);
  }

  /**
   * 鳴動モードと発音状態からトークンとスピーカー側を決定する
   * @param targetState 発音先状態
   * @param mode 鳴動モード
   * @returns トークンとスピーカー側
   */
  private selectTokenAndSide(
    targetState: 'SPK_A_EMIT' | 'SPK_B_EMIT',
    mode: PedestrianSignalAudioMode,
  ): { token: SoundToken; side: SpeakerSide } {
    if (mode === 'scramble') {
      const item = SCRAMBLE_SEQUENCE[this.scrambleStep % SCRAMBLE_SEQUENCE.length];
      this.scrambleStep++;
      return item;
    }
    const isA = targetState === 'SPK_A_EMIT';
    if (mode === 'piyo') {
      return { token: isA ? 'PIYO_1' : 'PIYO_2', side: isA ? 'A' : 'B' };
    }
    return { token: isA ? 'KAKKO_1' : 'KAKKO_2', side: isA ? 'A' : 'B' };
  }
}

/**
 * 決定論的 PRNG（Mulberry32）による -1..1 乱数生成（オーディオのノイズバッファ用）
 * @param seed シード値
 * @returns 乱数生成関数
 */
function createDeterministicNoiseRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1;
  };
}

/**
 * コイト1015号 Web Audio API 5層ハイブリッド音響合成エンジン
 */
export class Koito1015SynthEngine implements PedestrianSignalSink {
  private readonly voiceBus: GainNode;
  private readonly dryGain: GainNode;
  private readonly reverbGain: GainNode;
  private readonly convolver: ConvolverNode;
  private readonly shaperCurve: Float32Array<ArrayBuffer>;

  /**
   * @param ctx AudioContext
   * @param destination 出力先ノード
   * @param params 合成パラメータ
   */
  constructor(
    private readonly ctx: AudioContext,
    destination: AudioNode,
    private readonly params: Koito1015Params = KOITO_1015_DEFAULT_PARAMS,
  ) {
    this.voiceBus = ctx.createGain();
    this.voiceBus.gain.value = 1.0;

    this.dryGain = ctx.createGain();
    this.dryGain.gain.value = 1.0 - params.reverbMix * 0.4;

    this.reverbGain = ctx.createGain();
    this.reverbGain.gain.value = params.reverbMix;

    this.convolver = ctx.createConvolver();
    this.convolver.buffer = this.createOutdoorImpulse(0.36);

    this.shaperCurve = this.makeSoftClipCurve(params.drive);

    this.voiceBus.connect(this.dryGain);
    this.voiceBus.connect(this.convolver);
    this.convolver.connect(this.reverbGain);
    this.dryGain.connect(destination);
    this.reverbGain.connect(destination);
  }

  /**
   * 青点滅移行・一時停止時の即時遮断（20ms 高速ランプによりクリックノイズを回避）
   */
  emergencyMute(): void {
    const now = this.ctx.currentTime;
    this.voiceBus.gain.cancelScheduledValues(now);
    this.voiceBus.gain.setValueAtTime(this.voiceBus.gain.value, now);
    this.voiceBus.gain.linearRampToValueAtTime(0.0001, now + 0.02);
    this.voiceBus.gain.setValueAtTime(1.0, now + 0.03);
  }

  /**
   * 擬音トークン（ピヨ / ピヨピヨ / カッコー / カカッコー）を発音する
   * @param token 発音トークン
   * @param side スピーカー側
   * @param gain 距離減衰後の音量
   */
  triggerToken(token: SoundToken, side: SpeakerSide, gain: number): void {
    const now = this.ctx.currentTime + 0.008;
    this.voiceBus.gain.cancelScheduledValues(now);
    this.voiceBus.gain.setValueAtTime(1.0, now);

    const spkInput = this.buildSpeakerChain(now, side, gain);
    if (token === 'PIYO_1') {
      this.schedulePiyoSyllable(now, 0.175, spkInput);
    } else if (token === 'PIYO_2') {
      this.schedulePiyoSyllable(now, 0.175, spkInput);
      this.schedulePiyoSyllable(now + 0.255, 0.175, spkInput);
    } else if (token === 'KAKKO_1') {
      this.scheduleKakko1(now, spkInput);
    } else {
      this.scheduleKakko2(now, spkInput);
    }
  }

  /**
   * カッコー（2音節）をスケジュールする
   * @param now 開始時刻
   * @param dest 出力先ノード
   */
  private scheduleKakko1(now: number, dest: GainNode): void {
    const fH = this.params.kakkoHiHz * this.params.pitchScale;
    const fL = fH / this.params.kakkoRatio;
    const gapSec = this.params.kakkoGapMs / 1000;
    this.scheduleKakkoSyllable(now, 0.115, fH, 0.028, dest);
    this.scheduleKakkoSyllable(now + 0.115 + gapSec, 0.24, fL, 0.055, dest);
  }

  /**
   * カカッコー（3音節）をスケジュールする
   * @param now 開始時刻
   * @param dest 出力先ノード
   */
  private scheduleKakko2(now: number, dest: GainNode): void {
    const fH = this.params.kakkoHiHz * this.params.pitchScale;
    const fL = fH / this.params.kakkoRatio;
    const gapSec = this.params.kakkoGapMs / 1000;
    this.scheduleKakkoSyllable(now, 0.1, fH, 0.024, dest);
    this.scheduleKakkoSyllable(now + 0.17, 0.11, fH, 0.026, dest);
    this.scheduleKakkoSyllable(now + 0.17 + 0.11 + gapSec, 0.24, fL, 0.055, dest);
  }

  /**
   * 屋外街路の反射を模擬したインパルス応答バッファを生成する
   * @param durationSec インパルス長 [s]
   * @returns ステレオインパルス応答
   */
  private createOutdoorImpulse(durationSec: number): AudioBuffer {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * durationSec);
    const buf = this.ctx.createBuffer(2, len, sr);
    const nextNoise = createDeterministicNoiseRng(1015);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const decay = (1 - i / len) ** 3.2;
        let s = nextNoise() * decay * 0.45;
        if (i === Math.floor(sr * (0.026 + ch * 0.004))) s += 0.35;
        if (i === Math.floor(sr * (0.052 + ch * 0.006))) s += 0.2;
        data[i] = s;
      }
    }
    return buf;
  }

  /**
   * tanh 非線形ソフトクリッピング用のシェイパーカーブを生成する
   * @param drive01 飽和量 (0..1)
   * @returns カーブ配列
   */
  private makeSoftClipCurve(drive01: number): Float32Array<ArrayBuffer> {
    const n = 1024;
    const curve = new Float32Array(new ArrayBuffer(n * 4));
    const k = 1 + drive01 * 5.5;
    const norm = Math.tanh(k);
    for (let i = 0; i < n; i++) {
      curve[i] = Math.tanh(k * ((i * 2) / n - 1)) / norm;
    }
    return curve;
  }

  /**
   * スピーカー別のホーン共振・飽和・空気吸収フィルタ・ステレオ定位チェーンを構築する
   * @param now 開始時刻
   * @param side スピーカー側
   * @param gain 音量
   * @returns チェーン入力ノード
   */
  private buildSpeakerChain(now: number, side: SpeakerSide, gain: number): GainNode {
    const input = this.ctx.createGain();
    input.gain.value = 1.0;

    const hpf = this.ctx.createBiquadFilter();
    hpf.type = 'highpass';
    hpf.frequency.setValueAtTime(380, now);
    hpf.Q.value = 0.85;
    input.connect(hpf);

    let chain: AudioNode = hpf;
    const resGainDb = this.params.hornResonance * 4.8;
    for (let i = 0; i < HORN_RATIOS.length; i++) {
      const peak = this.ctx.createBiquadFilter();
      peak.type = 'peaking';
      peak.frequency.setValueAtTime(HORN_BASE_HZ * HORN_RATIOS[i], now);
      peak.Q.value = 2.6 + i * 0.5;
      peak.gain.setValueAtTime(resGainDb * (1 - i * 0.16), now);
      chain.connect(peak);
      chain = peak;
    }

    const shaper = this.ctx.createWaveShaper();
    shaper.curve = this.shaperCurve;
    shaper.oversample = '2x';
    chain.connect(shaper);

    const lpf = this.ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(side === 'B' ? 4200 : 5200, now);
    lpf.Q.value = 0.7;

    const distGain = this.ctx.createGain();
    distGain.gain.setValueAtTime((side === 'B' ? 0.84 : 1.0) * gain, now);

    const panner = this.ctx.createStereoPanner();
    panner.pan.setValueAtTime(side === 'A' ? -this.params.stereoWidth : this.params.stereoWidth, now);

    shaper.connect(lpf);
    lpf.connect(distGain);
    distGain.connect(panner);
    panner.connect(this.voiceBus);
    return input;
  }

  /**
   * 「ピヨ」1 音節（2 段階周波数スイープ＋倍音＋過渡トランジェント）をスケジュールする
   * @param startTime 開始時刻
   * @param dur 音長 [s]
   * @param dest 出力先ノード
   */
  private schedulePiyoSyllable(startTime: number, dur: number, dest: AudioNode): void {
    const fStart = this.params.piyoStartHz * this.params.pitchScale;
    const fPeak = fStart * 1.055;
    const fEnd = this.params.piyoEndHz * this.params.pitchScale;
    const tPeak = dur * 0.115;

    const env = this.createSyllableEnvelope(startTime, dur, dur * 0.07, dur * 0.74, 0.55, 0.46, dest);
    this.scheduleHarmonicOscillators(startTime, dur, env, PIYO_HARMONICS, (osc, mult) => {
      osc.frequency.setValueCurveAtTime(this.buildPiyoCurve(dur, tPeak, fStart, fPeak, fEnd, mult), startTime, dur);
    });
    this.scheduleAttackTransient(startTime, 0.018, fPeak * 1.12, 0.045, dest);
  }

  /**
   * 音節用の ADSR 風ゲインエンベロープを生成する
   * @param startTime 開始時刻
   * @param dur 音長 [s]
   * @param atkDur アタック時間 [s]
   * @param susDur サステイン終了までの経過時間 [s]
   * @param peakGain ピーク音量
   * @param susGain サステイン音量
   * @param dest 出力先ノード
   * @returns エンベロープゲインノード
   */
  private createSyllableEnvelope(
    startTime: number,
    dur: number,
    atkDur: number,
    susDur: number,
    peakGain: number,
    susGain: number,
    dest: AudioNode,
  ): GainNode {
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + atkDur);
    env.gain.linearRampToValueAtTime(susGain, startTime + susDur);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
    env.connect(dest);
    return env;
  }

  /**
   * 倍音構成オシレータ群を生成してエンベロープへ接続する
   * @param startTime 開始時刻
   * @param dur 音長 [s]
   * @param env エンベロープノード
   * @param harmonics 倍音次数と振幅の配列
   * @param configureFreq 周波数設定コールバック
   */
  private scheduleHarmonicOscillators(
    startTime: number,
    dur: number,
    env: GainNode,
    harmonics: ReadonlyArray<{ mult: number; amp: number }>,
    configureFreq: (osc: OscillatorNode, mult: number) => void,
  ): void {
    for (const h of harmonics) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      const hGain = this.ctx.createGain();
      hGain.gain.value = h.amp;
      configureFreq(osc, h.mult);
      osc.connect(hGain);
      hGain.connect(env);
      osc.start(startTime);
      osc.stop(startTime + dur + 0.015);
    }
  }

  /**
   * ピヨの 2 段階周波数スイープカーブ配列を生成する
   * @param dur 音長 [s]
   * @param tPeak 上昇ピーク時刻 [s]（dur より前）
   * @param fStart 開始周波数 [Hz]
   * @param fPeak ピーク周波数 [Hz]
   * @param fEnd 終端周波数 [Hz]
   * @param mult 倍音次数
   * @returns 周波数カーブ配列
   */
  private buildPiyoCurve(
    dur: number,
    tPeak: number,
    fStart: number,
    fPeak: number,
    fEnd: number,
    mult: number,
  ): Float32Array {
    const steps = 28;
    const curve = new Float32Array(steps);
    for (let i = 0; i < steps; i++) {
      const t = (i / (steps - 1)) * dur;
      const f =
        t < tPeak
          ? fStart + (fPeak - fStart) * Math.sin((Math.PI / 2) * (t / tPeak))
          : fEnd + (fPeak - fEnd) * Math.exp(-2.8 * ((t - tPeak) / (dur - tPeak)));
      curve[i] = f * mult;
    }
    return curve;
  }

  /**
   * 「カッ」「コー」1 音節（立ち上がりスクープ＋倍音＋過渡トランジェント）をスケジュールする
   * @param startTime 開始時刻
   * @param dur 音長 [s]
   * @param freq 基本周波数 [Hz]
   * @param releaseDur リリース時間 [s]
   * @param dest 出力先ノード
   */
  private scheduleKakkoSyllable(
    startTime: number,
    dur: number,
    freq: number,
    releaseDur: number,
    dest: AudioNode,
  ): void {
    const atk = Math.min(0.014, dur * 0.12);
    // 音節の長さ・リリース長は固定値で、リリース開始は常にアタック終了 + 10ms より後になる
    const susDur = dur - releaseDur;
    const relStart = startTime + susDur;
    const env = this.createSyllableEnvelope(startTime, dur, atk, susDur, 0.62, 0.54, dest);

    this.scheduleHarmonicOscillators(startTime, dur, env, KAKKO_HARMONICS, (osc, mult) => {
      osc.frequency.setValueAtTime(freq * 0.985 * mult, startTime);
      osc.frequency.linearRampToValueAtTime(freq * mult, startTime + 0.015);
      osc.frequency.setValueAtTime(freq * mult, relStart);
      osc.frequency.linearRampToValueAtTime(freq * 0.992 * mult, startTime + dur);
    });
    this.scheduleAttackTransient(startTime, 0.016, freq * 1.4, 0.038, dest);
  }

  /**
   * 振動板初動の過渡トランジェント（短時間狭帯域ノイズ）をスケジュールする
   * @param startTime 開始時刻
   * @param dur 持続時間 [s]
   * @param centerHz 中心周波数 [Hz]
   * @param gainVal 音量
   * @param dest 出力先ノード
   */
  private scheduleAttackTransient(
    startTime: number,
    dur: number,
    centerHz: number,
    gainVal: number,
    dest: AudioNode,
  ): void {
    const len = Math.max(64, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    const nextNoise = createDeterministicNoiseRng(Math.floor(centerHz));
    for (let i = 0; i < len; i++) {
      data[i] = nextNoise() * Math.sin((Math.PI * i) / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const bpf = this.ctx.createBiquadFilter();
    bpf.type = 'bandpass';
    bpf.frequency.setValueAtTime(centerHz, startTime);
    bpf.Q.value = 3.2;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainVal, startTime);

    src.connect(bpf);
    bpf.connect(g);
    g.connect(dest);
    src.start(startTime);
  }
}
