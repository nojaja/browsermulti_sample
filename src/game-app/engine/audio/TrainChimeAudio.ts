/**
 * 電車接近チャイム（ATOS 型 / docs/reference/atos.html）と
 * 発車メロディ（JRE-IKST-010-01 / docs/reference/jre_ikst_010_01.html）の
 * Web Audio API プロシージャル合成エンジン。
 */

import { JRE_IKST_010_01_MML, type MmlNoteEvent, type ParsedDepartureMml, parseDepartureMml } from './DepartureMml';

/** exponentialRampToValueAtTime に渡す最小ゲイン下限値 */
const SAFE_MIN_GAIN = 0.0001;

/** 電車チャイムの最大ゲインと可聴距離 [m] */
export const TRAIN_CHIME_MAX_GAIN = 0.28;
export const TRAIN_CHIME_MAX_DISTANCE = 75;
/** 鳴り始めに聞こえなくても再生を始める距離 [m]（鳴っている間に車で近づけば途中から聞こえる） */
export const TRAIN_CHIME_START_DISTANCE = 250;
/** これ以下の音量は聞こえないものとして扱う */
const INAUDIBLE_GAIN = 0.005;
/** 再生中の音量を変えるときの時定数 [s] */
const DISTANCE_GAIN_SMOOTH_SEC = 0.05;

/** 再生中の駅の音 */
export interface TrainChimePlayback {
  /**
   * 音の位置までの距離に合わせて音量を変える
   * @param distanceMeters 距離 [m]
   * @returns まだ鳴っているなら true（残響まで消えたら false）
   */
  setDistance(distanceMeters: number): boolean;
}

/** ATOS 7音アルペジオ仕様（E4 → A4 → E5 → B5 → E6 → A6短 → G#6） */
export interface AtosNoteSpec {
  readonly index: number;
  readonly baseFreqHz: number;
  readonly offsetSec: number;
  readonly velocity: number;
  readonly sustainWeight: number;
  readonly isStaccato: boolean;
}

/** ATOS 接近チャイム 7音テーブル */
export const ATOS_CHIME_NOTES: readonly AtosNoteSpec[] = [
  { index: 0, baseFreqHz: 329.63, offsetSec: 0.0, velocity: 0.86, sustainWeight: 1.05, isStaccato: false },
  { index: 1, baseFreqHz: 440.0, offsetSec: 0.15, velocity: 0.88, sustainWeight: 1.02, isStaccato: false },
  { index: 2, baseFreqHz: 659.25, offsetSec: 0.3, velocity: 0.92, sustainWeight: 1.0, isStaccato: false },
  { index: 3, baseFreqHz: 987.77, offsetSec: 0.45, velocity: 0.94, sustainWeight: 0.96, isStaccato: false },
  { index: 4, baseFreqHz: 1318.51, offsetSec: 0.6, velocity: 0.95, sustainWeight: 0.96, isStaccato: false },
  { index: 5, baseFreqHz: 1760.0, offsetSec: 0.75, velocity: 0.92, sustainWeight: 0.14, isStaccato: true },
  { index: 6, baseFreqHz: 1661.22, offsetSec: 0.9, velocity: 1.0, sustainWeight: 1.18, isStaccato: false },
];

type JreTrackRole = 'piano' | 'fm_tine' | 'modal_bell' | 'velvet_pad' | 'bass_piano' | 'accomp_ep';

interface JreTrackConfig {
  readonly role: JreTrackRole;
  readonly pan: number;
  readonly gain: number;
}

const JRE_TRACK_CONFIGS: readonly JreTrackConfig[] = [
  { role: 'piano', pan: -0.12, gain: 0.42 },
  { role: 'fm_tine', pan: 0.16, gain: 0.34 },
  { role: 'modal_bell', pan: 0.28, gain: 0.24 },
  { role: 'velvet_pad', pan: -0.24, gain: 0.22 },
  { role: 'bass_piano', pan: -0.08, gain: 0.38 },
  { role: 'accomp_ep', pan: 0.1, gain: 0.3 },
];

/**
 * 距離に応じた電車チャイム／発車メロディのゲインを算出する（可聴距離以上は 0）。
 * @param distanceMeters 発生源までの距離 [m]
 * @returns ゲイン (0..TRAIN_CHIME_MAX_GAIN)
 */
export function computeTrainChimeGain(distanceMeters: number): number {
  if (!Number.isFinite(distanceMeters) || distanceMeters >= TRAIN_CHIME_MAX_DISTANCE) return 0;
  const ratio = 1 - Math.max(0, distanceMeters) / TRAIN_CHIME_MAX_DISTANCE;
  return TRAIN_CHIME_MAX_GAIN * ratio * ratio;
}

/**
 * 決定論的疑似乱数生成器 (Mulberry32)。
 * @param seed 32bit 初期シード
 * @returns [0, 1) の疑似乱数を返す関数
 */
function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * tanh ソフトクリッピング用 WaveShaper カーブを生成する。
 * @param drive 飽和ドライブ量
 * @returns 正規化済み WaveShaper カーブ
 */
function createTanhCurve(drive: number): Float32Array<ArrayBuffer> {
  const n = 1024;
  const curve = new Float32Array(new ArrayBuffer(n * 4));
  const norm = Math.tanh(drive);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    curve[i] = Math.tanh(drive * x) / norm;
  }
  return curve;
}

/**
 * 残響 IR の 1 チャンネル分へ初期反射タップと拡散減衰テールを書き込む。
 * 初期反射の最遅タップは 0.068 秒なので、IR は 0.068 秒より長いこと（呼び出し元の残響時間は 1 秒以上）。
 * @param data 出力先チャンネル配列
 * @param rate サンプルレート [Hz]
 * @param decayRate 減衰率
 * @param ch チャンネル番号 (0=L, 1=R)
 * @param rand 決定論的乱数関数
 */
function fillStationIrChannel(
  data: Float32Array,
  rate: number,
  decayRate: number,
  ch: number,
  rand: () => number,
): void {
  const taps = [
    { sec: 0.018, gain: 0.56, pan: -0.35 },
    { sec: 0.031, gain: 0.42, pan: 0.42 },
    { sec: 0.047, gain: 0.3, pan: -0.22 },
    { sec: 0.068, gain: 0.22, pan: 0.28 },
  ];
  for (const tap of taps) {
    const idx = Math.floor(tap.sec * rate);
    data[idx] += tap.gain * (ch === 0 ? 1 - tap.pan * 0.4 : 1 + tap.pan * 0.4);
  }
  let lpState = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / rate;
    const white = (rand() * 2 - 1) * 0.26;
    const alpha = Math.max(0.06, 0.42 * Math.exp(-t * 1.1));
    lpState += alpha * (white - lpState);
    data[i] += lpState * Math.exp(-decayRate * t);
  }
}

/**
 * 駅ホーム残響のプロシージャルステレオインパルス応答 (IR) を生成する。IR の長さは残響時間と同じ。
 * @param ctx AudioContext
 * @param rt60Sec 残響時間 [s]（正の値）
 * @param seed PRNG シード
 * @returns 生成した AudioBuffer
 */
function generateStationIR(ctx: BaseAudioContext, rt60Sec: number, seed: number): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * rt60Sec);
  const buffer = ctx.createBuffer(2, length, rate);
  const rand = createMulberry32(seed);
  const decayRate = Math.log(1000) / rt60Sec;
  fillStationIrChannel(buffer.getChannelData(0), rate, decayRate, 0, rand);
  fillStationIrChannel(buffer.getChannelData(1), rate, decayRate, 1, rand);
  return buffer;
}

/**
 * 決定論的ホワイトノイズバッファを生成する。
 * @param ctx AudioContext
 * @param durationSec 長さ [s]
 * @param seed PRNG シード
 * @returns ホワイトノイズ AudioBuffer
 */
function generateNoiseBuffer(ctx: BaseAudioContext, durationSec: number, seed: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * durationSec);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  const rand = createMulberry32(seed);
  for (let i = 0; i < len; i++) {
    data[i] = rand() * 2 - 1;
  }
  return buf;
}

/**
 * MIDI ノート番号を周波数 [Hz] に変換する（実音一致 o5c = MIDI 60）。
 * @param midi MIDI ノート番号
 * @returns 周波数 [Hz]
 */
function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** 駅の音の PA・残響の設定 */
interface StationPaConfig {
  hpfHz: number;
  peakHz: number;
  peakGainDb: number;
  lpfHz: number;
  drive: number;
  reverbWet: number;
  rt60Sec: number;
  irSeed: number;
}

/** 駅の音の種類 */
type ChimeKind = 'approach' | 'departure';

const STATION_PA_CONFIGS: Readonly<Record<ChimeKind, StationPaConfig>> = {
  approach: {
    hpfHz: 260,
    peakHz: 2900,
    peakGainDb: 4.0,
    lpfHz: 7800,
    drive: 1.8,
    reverbWet: 0.34,
    rt60Sec: 1.45,
    irSeed: 20260408,
  },
  departure: {
    hpfHz: 140,
    peakHz: 2400,
    peakGainDb: 4.5,
    lpfHz: 7800,
    drive: 1.45,
    reverbWet: 0.36,
    rt60Sec: 1.8,
    irSeed: 20260101,
  },
};

/** 発車メロディの音符を 1 フレームに予約する数（一度に千個を超えるノードを作ると、画面が止まる） */
const NOTES_PER_FRAME = 12;
/**
 * 発車メロディの音符を予約しておく時間 [s]
 * 予約した音は、鳴る前から音声スレッドが計算を続ける。全曲を先に予約すると処理が間に合わず、ゲーム中のすべての音が途切れる。
 */
const NOTE_LOOKAHEAD_SEC = 1;
/**
 * 発車メロディを鳴らすと決めてから、最初の音符までの時間 [s]
 * 書き出した波形にも同じ時間を含める（128 サンプルの処理単位に対する音符の位置が変わると、発振器の位相がずれて音色が変わる）。
 */
const DEPARTURE_LEAD_SEC = 0.02;
/** 発車メロディの音符の長さに足す、余韻が消えて音源が止まるまでの時間 [s]（最長は低音ピアノの 1.54） */
const NOTE_RELEASE_SEC = 1.6;

/**
 * 駅ホーム PA EQ＋tanh 飽和＋プロシージャル残響の共通バスを構築する。
 * @param ctx AudioContext
 * @param destination 出力先ノード
 * @param config PA/残響設定
 * @param config.hpfHz ハイパスカットオフ [Hz]
 * @param config.peakHz プレゼンスピーキング [Hz]
 * @param config.peakGainDb ピーキングゲイン [dB]
 * @param config.lpfHz ローパスカットオフ [Hz]
 * @param config.drive tanh 飽和ドライブ
 * @param config.reverbWet 残響 Wet 量
 * @param impulse 残響のインパルス応答
 * @returns 入力バスノード
 */
function createStationPaBus(
  ctx: BaseAudioContext,
  destination: AudioNode,
  config: StationPaConfig,
  impulse: AudioBuffer,
): GainNode {
  const input = ctx.createGain();
  const hpf = ctx.createBiquadFilter();
  hpf.type = 'highpass';
  hpf.frequency.value = config.hpfHz;
  const peak = ctx.createBiquadFilter();
  peak.type = 'peaking';
  peak.frequency.value = config.peakHz;
  peak.Q.value = 1.4;
  peak.gain.value = config.peakGainDb;
  const lpf = ctx.createBiquadFilter();
  lpf.type = 'lowpass';
  lpf.frequency.value = config.lpfHz;

  const shaper = ctx.createWaveShaper();
  shaper.curve = createTanhCurve(config.drive);
  shaper.oversample = '2x';

  const dry = ctx.createGain();
  dry.gain.value = 1 - config.reverbWet * 0.3;
  const wet = ctx.createGain();
  wet.gain.value = config.reverbWet;
  const convolver = ctx.createConvolver();
  convolver.buffer = impulse;

  input.connect(hpf);
  hpf.connect(peak);
  peak.connect(lpf);
  lpf.connect(shaper);
  shaper.connect(dry);
  shaper.connect(convolver);
  convolver.connect(wet);
  dry.connect(destination);
  wet.connect(destination);
  return input;
}

/** 接近チャイムが残響まで消えるまでの時間 [s]（最後の音の開始 0.9 + 音 2.54 + 残響 1.45） */
const APPROACH_TOTAL_SEC = 4.9;
/** 発車メロディの最後の音符の後、余韻（1.54 以下）と残響（1.8）が消えるまでの時間 [s] */
const DEPARTURE_TAIL_SEC = 3.4;

/** 駅の音の出力 */
interface ChimePaBus {
  /** 距離で音量を変えるバス */
  busGain: GainNode;
  /** 音を入れるノード */
  input: GainNode;
}

/**
 * 電車到着前の ATOS 型接近チャイムと発車時の JRE-IKST-010-01 発車メロディを再生するシンセ。
 */
export class TrainChimeSynth {
  private readonly noiseBuf: AudioBuffer;
  private readonly parsedDeparture: ParsedDepartureMml;
  /** 鳴り始める順に並べた、発車メロディの音符 */
  private readonly departureNotes: readonly MmlNoteEvent[];
  private readonly impulses: Partial<Record<ChimeKind, AudioBuffer>> = {};
  /** 鳴り終わって、次に使い回せる PA バス（残響の準備が重いため） */
  private readonly idleBuses: Record<ChimeKind, ChimePaBus[]> = { approach: [], departure: [] };
  /** 先に書き出した発車メロディの波形（書き出せるまでは、音符ごとに合成する） */
  private departureWave: AudioBuffer | null = null;
  private lastApproachAtMs = -Infinity;
  private lastDepartureAtMs = -Infinity;

  /**
   * @param ctx AudioContext
   * @param destination 出力先ノード
   * @param departureMml 発車メロディの MML（最大 6 トラック。既定は JRE-IKST-010-01）
   */
  constructor(
    private readonly ctx: BaseAudioContext,
    private readonly destination: AudioNode,
    private readonly departureMml: string = JRE_IKST_010_01_MML,
  ) {
    this.noiseBuf = generateNoiseBuffer(ctx, 0.08, 918273);
    this.parsedDeparture = parseDepartureMml(departureMml);
    this.departureNotes = [...this.parsedDeparture.events].sort((a, b) => a.startStep - b.startStep);
  }

  /**
   * 駅の音が鳴る瞬間にまとめて計算しないよう、先に残響を作っておく
   * @returns 1 つずつ呼び出す処理
   */
  prepareSteps(): Array<() => void> {
    const buses = (['approach', 'departure'] as const).flatMap((kind) => [
      () => void this.getImpulse(kind),
      () => void this.idleBuses[kind].push(this.createChimePaBus(kind)),
    ]);
    return [...buses, ...this.renderDepartureSteps()];
  }

  /**
   * 発車メロディを 1 本の波形へ書き出す（音声スレッドとは別に計算されるので、鳴らしても他の音を途切れさせない）
   * @returns 1 つずつ呼び出す処理（書き出せない環境では空）
   */
  private renderDepartureSteps(): Array<() => void> {
    if (typeof OfflineAudioContext === 'undefined') return [];
    const { sampleRate } = this.ctx;
    const { bpm, totalSteps } = this.parsedDeparture;
    const stepSec = 60 / bpm / 4;
    const lengthSec = DEPARTURE_LEAD_SEC + totalSteps * stepSec + NOTE_RELEASE_SEC;
    const offline = new OfflineAudioContext(2, Math.ceil(lengthSec * sampleRate), sampleRate);
    const synth = new TrainChimeSynth(offline, offline.destination, this.departureMml);
    const steps: Array<() => void> = [];
    for (let from = 0; from < this.departureNotes.length; from += NOTES_PER_FRAME) {
      const batch = this.departureNotes.slice(from, from + NOTES_PER_FRAME);
      steps.push(() => {
        for (const ev of batch) {
          const startTime = DEPARTURE_LEAD_SEC + ev.startStep * stepSec;
          synth.scheduleDepartureNote(ev, stepSec, startTime, offline.destination);
        }
      });
    }
    /** 書き出しを始める（失敗したら、音符ごとの合成を続ける） */
    const render = (): void => {
      offline.startRendering().then(
        (wave) => {
          this.departureWave = wave;
        },
        () => undefined,
      );
    };
    return [...steps, render];
  }

  /**
   * 残響のインパルス応答（初めて使うときに作り、使い回す）
   * @param kind 駅の音の種類
   * @returns インパルス応答
   */
  private getImpulse(kind: ChimeKind): AudioBuffer {
    const { rt60Sec, irSeed } = STATION_PA_CONFIGS[kind];
    return (this.impulses[kind] ??= generateStationIR(this.ctx, rt60Sec, irSeed));
  }

  /**
   * 音量を変えられる PA バスを作る（出力へは、鳴らすときにつなぐ）
   * @param kind 駅の音の種類
   * @returns 入力バスノードと、音量を変えるバス
   */
  private createChimePaBus(kind: ChimeKind): ChimePaBus {
    const busGain = this.ctx.createGain();
    return { busGain, input: createStationPaBus(this.ctx, busGain, STATION_PA_CONFIGS[kind], this.getImpulse(kind)) };
  }

  /**
   * 空いている PA バスを出力へつなぐ（無ければ作る）
   * @param kind 駅の音の種類
   * @param gain 再生ゲイン
   * @returns PA バス
   */
  private openBus(kind: ChimeKind, gain: number): ChimePaBus {
    const bus = this.idleBuses[kind].pop() ?? this.createChimePaBus(kind);
    bus.busGain.gain.cancelScheduledValues(0);
    bus.busGain.gain.value = Math.min(1, gain);
    bus.busGain.connect(this.destination);
    return bus;
  }

  /**
   * 再生中の音量を距離で変えるための操作を作る。鳴り終わった PA バスは、次の再生で使い回す。
   * @param kind 駅の音の種類
   * @param bus PA バス
   * @param endSec 残響まで消える時刻 [s]
   * @param scheduleMore 今の音量で、次に鳴る音符を 1 フレーム分予約する処理
   * @returns 再生中の音
   */
  private createPlayback(
    kind: ChimeKind,
    bus: ChimePaBus,
    endSec: number,
    scheduleMore?: (gain: number) => void,
  ): TrainChimePlayback {
    const { busGain } = bus;
    let current = busGain.gain.value;
    let isOpen = true;
    return {
      /**
       * @param distanceMeters 距離 [m]
       * @returns まだ鳴っているなら true
       */
      setDistance: (distanceMeters) => {
        if (this.ctx.currentTime >= endSec) {
          if (isOpen) {
            busGain.disconnect(this.destination);
            this.idleBuses[kind].push(bus);
          }
          isOpen = false;
          return false;
        }
        const gain = computeTrainChimeGain(distanceMeters);
        scheduleMore?.(gain);
        if (gain !== current) {
          current = gain;
          busGain.gain.setTargetAtTime(gain, this.ctx.currentTime, DISTANCE_GAIN_SMOOTH_SEC);
        }
        return true;
      },
    };
  }

  /**
   * ATOS 型 7 音接近チャイムを再生する。
   * @param gain 再生ゲイン (0..1)
   * @param nowMs 重複抑止用の現在時刻 [ms]
   * @returns 再生中の音（重複のため鳴らさない場合は null）
   */
  playApproachChime(gain: number, nowMs = Date.now()): TrainChimePlayback | null {
    if (nowMs - this.lastApproachAtMs < 2500) return null;
    if (gain > INAUDIBLE_GAIN) this.lastApproachAtMs = nowMs;
    const bus = this.openBus('approach', gain);
    const startBase = this.ctx.currentTime + 0.02;
    for (const note of ATOS_CHIME_NOTES) {
      this.scheduleAtosNote(note, startBase + note.offsetSec, bus.input);
    }
    return this.createPlayback('approach', bus, startBase + APPROACH_TOTAL_SEC);
  }

  /**
   * JRE-IKST-010-01 発車メロディを再生する。書き出した波形があればそれを鳴らす。
   * 無ければ、戻り値の setDistance を呼ぶたびに直近の音符だけを予約する（聞こえない間は作らず、近づいたら続きから鳴らす）。
   * @param gain 再生ゲイン (0..1)
   * @param nowMs 重複抑止用の現在時刻 [ms]
   * @returns 再生中の音（重複のため鳴らさない場合は null）
   */
  playDepartureMelody(gain: number, nowMs = Date.now()): TrainChimePlayback | null {
    if (nowMs - this.lastDepartureAtMs < 4000) return null;
    if (gain > INAUDIBLE_GAIN) this.lastDepartureAtMs = nowMs;
    const bus = this.openBus('departure', gain);
    const stepSec = 60 / this.parsedDeparture.bpm / 4;
    const now = this.ctx.currentTime;
    const startBase = now + DEPARTURE_LEAD_SEC;
    const endSec = startBase + this.parsedDeparture.totalSteps * stepSec + DEPARTURE_TAIL_SEC;
    if (this.departureWave) {
      const source = this.ctx.createBufferSource();
      source.buffer = this.departureWave;
      source.connect(bus.input);
      source.start(now);
      return this.createPlayback('departure', bus, endSec);
    }
    return this.createPlayback('departure', bus, endSec, this.createNoteScheduler(bus, gain, startBase, stepSec));
  }

  /**
   * 発車メロディの音符を、鳴らす直前に少しずつ予約する処理を作る（最初の分は、すぐに予約する）
   * @param bus PA バス
   * @param gain 鳴り始めの音量
   * @param startBase 曲の開始時刻 [s]
   * @param stepSec 1 ステップの長さ [s]
   * @returns 今の音量を渡して、毎フレーム呼び出す処理
   */
  private createNoteScheduler(
    bus: ChimePaBus,
    gain: number,
    startBase: number,
    stepSec: number,
  ): (gain: number) => void {
    let next = 0;
    let ringing: Array<{ output: AudioNode; endSec: number }> = [];
    /**
     * 鳴り終わった音符を切り離し、次に鳴る音符を 1 フレーム分予約する
     * @param audibleGain 今の音量
     */
    const scheduleMore = (audibleGain: number): void => {
      const now = this.ctx.currentTime;
      ringing = ringing.filter((note) => {
        if (note.endSec > now) return true;
        note.output.disconnect();
        return false;
      });
      if (audibleGain <= 0) return;
      // 鳴らす時刻を過ぎた音符は飛ばす（処理が長く止まったときや、途中から聞こえ始めたとき）
      while (next < this.departureNotes.length && startBase + this.departureNotes[next].startStep * stepSec < now)
        next++;
      for (const ev of this.departureNotes.slice(next, next + NOTES_PER_FRAME)) {
        const startTime = startBase + ev.startStep * stepSec;
        if (startTime > now + NOTE_LOOKAHEAD_SEC) break;
        next++;
        const output = this.scheduleDepartureNote(ev, stepSec, startTime, bus.input);
        ringing.push({ output, endSec: startTime + ev.durationSteps * stepSec + NOTE_RELEASE_SEC });
      }
    };
    scheduleMore(gain);
    return scheduleMore;
  }

  /**
   * ATOS チャイムの 1 音（基音デチューン＋FMガラスベル＋非整数モード＋過渡クリック）を予約する。
   * @param note ノート定義
   * @param startTime 発音開始時刻 [s]
   * @param dest 出力先ノード
   */
  private scheduleAtosNote(note: AtosNoteSpec, startTime: number, dest: AudioNode): void {
    const freq = note.baseFreqHz;
    const decayTotal = note.isStaccato ? 0.14 : 2.1 * note.sustainWeight;
    const endTime = startTime + decayTotal + 0.06;
    const vel = note.velocity * 0.24;

    const noteOut = this.ctx.createGain();
    noteOut.gain.setValueAtTime(1.0, startTime);
    if (note.isStaccato) {
      noteOut.gain.setValueAtTime(1.0, startTime + decayTotal * 0.68);
      noteOut.gain.exponentialRampToValueAtTime(SAFE_MIN_GAIN, startTime + decayTotal);
    }
    noteOut.connect(dest);

    for (const cents of [-3, 3]) {
      this.scheduleTone(freq, 'sine', cents, vel * 0.52, startTime, decayTotal, endTime, noteOut);
    }
    this.scheduleAtosFmLayer(freq, vel, startTime, decayTotal, endTime, noteOut);
    this.scheduleAtosModalLayer(freq, vel, startTime, decayTotal, noteOut);
    this.scheduleTransientNoise(Math.min(6500, 3800 + note.index * 480), 3.5, vel * 0.36, 0.016, startTime, noteOut);
  }

  /**
   * ATOS FM ガラスベル変調層を予約する。
   * @param freq 基音周波数 [Hz]
   * @param vel 基準振幅
   * @param startTime 開始時刻 [s]
   * @param decayTotal 減衰長 [s]
   * @param endTime 停止時刻 [s]
   * @param dest 出力先ノード
   */
  private scheduleAtosFmLayer(
    freq: number,
    vel: number,
    startTime: number,
    decayTotal: number,
    endTime: number,
    dest: AudioNode,
  ): void {
    const carrier = this.ctx.createOscillator();
    const carGain = this.ctx.createGain();
    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(freq, startTime);

    const mod1 = this.ctx.createOscillator();
    const mod1Gain = this.ctx.createGain();
    mod1.frequency.setValueAtTime(freq * 3.5, startTime);
    const dev1 = freq * 3.6 * 0.65;
    mod1Gain.gain.setValueAtTime(dev1, startTime);
    mod1Gain.gain.exponentialRampToValueAtTime(dev1 * 0.03, startTime + Math.min(0.28, decayTotal * 0.4));
    mod1.connect(mod1Gain).connect(carrier.frequency);

    carGain.gain.setValueAtTime(SAFE_MIN_GAIN, startTime);
    carGain.gain.linearRampToValueAtTime(vel * 0.46, startTime + 0.0025);
    carGain.gain.exponentialRampToValueAtTime(SAFE_MIN_GAIN, startTime + decayTotal * 0.85);
    carrier.connect(carGain).connect(dest);

    carrier.start(startTime);
    mod1.start(startTime);
    carrier.stop(endTime);
    mod1.stop(endTime);
  }

  /**
   * ATOS 非整数倍モード共振層（1.998 / 2.756 / 5.404）を予約する。
   * @param freq 基音周波数 [Hz]
   * @param vel 基準振幅
   * @param startTime 開始時刻 [s]
   * @param decayTotal 減衰長 [s]（各モードの減衰はこれより短く、音の停止時刻を越えない）
   * @param dest 出力先ノード
   */
  private scheduleAtosModalLayer(
    freq: number,
    vel: number,
    startTime: number,
    decayTotal: number,
    dest: AudioNode,
  ): void {
    const modes = [
      { ratio: 1.998, amp: 0.24 },
      { ratio: 2.756, amp: 0.34 },
      { ratio: 5.404, amp: 0.16 },
    ];
    for (const m of modes) {
      const mFreq = freq * m.ratio;
      if (mFreq > this.ctx.sampleRate * 0.44) continue;
      const modeTau = decayTotal / (1 + 1.35 * Math.log1p(mFreq / 500));
      const modeLen = Math.max(0.06, modeTau * 1.4);
      this.scheduleTone(mFreq, 'sine', 0, vel * 0.4 * m.amp, startTime, modeLen, startTime + modeLen + 0.02, dest);
    }
  }

  /**
   * JRE-IKST-010-01 の 1 音イベントをトラックロールに応じて予約する。
   * @param ev ノートイベント
   * @param stepSec 1 ステップの長さ [s]
   * @param t 発音開始時刻 [s]
   * @param dest 出力先ノード
   * @returns 音符の最後のノード（鳴り終わったら切り離す）
   */
  private scheduleDepartureNote(ev: MmlNoteEvent, stepSec: number, t: number, dest: AudioNode): AudioNode {
    const track = JRE_TRACK_CONFIGS[ev.trackIndex];
    const dur = ev.durationSteps * stepSec;
    const freq = midiToFreq(ev.midi);
    const panner = this.ctx.createStereoPanner();
    panner.pan.setValueAtTime(track.pan, t);
    panner.connect(dest);

    if (track.role === 'piano' || track.role === 'bass_piano') {
      this.scheduleInharmonicPiano(freq, track.gain * 0.42, dur, t, panner, track.role === 'bass_piano');
    } else if (track.role === 'fm_tine' || track.role === 'accomp_ep') {
      this.scheduleFmTineEp(freq, track.gain * 0.4, dur, t, panner, track.role === 'accomp_ep');
    } else if (track.role === 'modal_bell') {
      const bellGain = track.gain * 0.38;
      this.scheduleTone(freq, 'sine', 4, bellGain * 0.65, t, dur + 1.1, t + dur + 1.15, panner);
      this.scheduleTone(freq * 2.756, 'sine', 4, bellGain * 0.28, t, 0.35, t + 0.4, panner);
    } else {
      const osc = this.ctx.createOscillator();
      const lpf = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(Math.min(3200, freq * 2.5), t);
      env.gain.setValueAtTime(SAFE_MIN_GAIN, t);
      env.gain.linearRampToValueAtTime(track.gain * 0.25, t + 0.025);
      env.gain.exponentialRampToValueAtTime(SAFE_MIN_GAIN, t + dur + 1.3);
      osc.connect(lpf).connect(env).connect(panner);
      osc.start(t);
      osc.stop(t + dur + 1.35);
    }
    return panner;
  }

  /**
   * 非調和性ピアノ音を予約する。
   * @param freq 基音周波数 [Hz]
   * @param gainAmt 振幅
   * @param dur 発音長 [s]
   * @param t 開始時刻 [s]
   * @param dest 出力先ノード
   * @param isBass 低音トラックか
   */
  private scheduleInharmonicPiano(
    freq: number,
    gainAmt: number,
    dur: number,
    t: number,
    dest: AudioNode,
    isBass: boolean,
  ): void {
    const total = dur + (isBass ? 1.5 : 1.2);
    const partialAmps = isBass ? [1.0, 0.5, 0.28] : [1.0, 0.42, 0.22];
    for (const [idx, amp] of partialAmps.entries()) {
      const n = idx + 1;
      const fn = n * freq * Math.sqrt(1 + 0.0004 * n * n);
      if (fn > 16000) continue;
      const decay = total / Math.pow(n, 0.65);
      this.scheduleTone(
        fn,
        n === 1 ? 'triangle' : 'sine',
        n % 2 === 0 ? 3 : -3,
        gainAmt * amp * 0.5,
        t,
        decay,
        t + decay + 0.04,
        dest,
      );
    }
    this.scheduleTransientNoise(Math.min(5500, freq * 3.5), 2.2, gainAmt * 0.22, 0.022, t, dest);
  }

  /**
   * DX7 系 FM エレクトリックピアノ音を予約する。
   * @param freq 基音周波数 [Hz]
   * @param gainAmt 振幅
   * @param dur 発音長 [s]
   * @param t 開始時刻 [s]
   * @param dest 出力先ノード
   * @param isAccomp 伴奏トラックか
   */
  private scheduleFmTineEp(
    freq: number,
    gainAmt: number,
    dur: number,
    t: number,
    dest: AudioNode,
    isAccomp: boolean,
  ): void {
    const total = dur + 1.1;
    const beta = 2.6 / (1 + Math.log1p(freq / 261.63));
    const carrier = this.ctx.createOscillator();
    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(freq, t);

    const mod = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    mod.frequency.setValueAtTime(Math.min(18000, freq * 14), t);
    modGain.gain.setValueAtTime(freq * beta * (isAccomp ? 0.55 : 0.9), t);
    modGain.gain.exponentialRampToValueAtTime(SAFE_MIN_GAIN, t + 0.045);
    mod.connect(modGain).connect(carrier.frequency);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(SAFE_MIN_GAIN, t);
    env.gain.linearRampToValueAtTime(gainAmt * 0.65, t + 0.005);
    env.gain.exponentialRampToValueAtTime(SAFE_MIN_GAIN, t + total);
    carrier.connect(env).connect(dest);

    carrier.start(t);
    mod.start(t);
    carrier.stop(t + total + 0.04);
    mod.stop(t + 0.06);
  }

  /**
   * 単一オシレータの減衰トーンを予約する共通ヘルパー。
   * @param freq 周波数 [Hz]
   * @param type 波形
   * @param detuneCents デチューン [cents]
   * @param amp ピーク振幅
   * @param startTime 開始時刻 [s]
   * @param decaySec 減衰時間 [s]
   * @param stopTime 停止時刻 [s]
   * @param dest 出力先ノード
   */
  private scheduleTone(
    freq: number,
    type: OscillatorType,
    detuneCents: number,
    amp: number,
    startTime: number,
    decaySec: number,
    stopTime: number,
    dest: AudioNode,
  ): void {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (detuneCents !== 0) osc.detune.setValueAtTime(detuneCents, startTime);
    g.gain.setValueAtTime(SAFE_MIN_GAIN, startTime);
    g.gain.linearRampToValueAtTime(amp, startTime + 0.003);
    g.gain.exponentialRampToValueAtTime(SAFE_MIN_GAIN, startTime + decaySec);
    osc.connect(g).connect(dest);
    osc.start(startTime);
    osc.stop(stopTime);
  }

  /**
   * 過渡打撃ノイズを予約する共通ヘルパー。
   * @param centerHz バンドパス中心周波数 [Hz]
   * @param q Q 値
   * @param amp ピーク振幅
   * @param durSec 減衰時間 [s]
   * @param startTime 開始時刻 [s]
   * @param dest 出力先ノード
   */
  private scheduleTransientNoise(
    centerHz: number,
    q: number,
    amp: number,
    durSec: number,
    startTime: number,
    dest: AudioNode,
  ): void {
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuf;
    const bpf = this.ctx.createBiquadFilter();
    bpf.type = 'bandpass';
    bpf.frequency.setValueAtTime(centerHz, startTime);
    bpf.Q.value = q;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(SAFE_MIN_GAIN, startTime);
    ng.gain.linearRampToValueAtTime(amp, startTime + 0.002);
    ng.gain.exponentialRampToValueAtTime(SAFE_MIN_GAIN, startTime + durSec);
    noise.connect(bpf).connect(ng).connect(dest);
    noise.start(startTime);
    noise.stop(startTime + durSec + 0.02);
  }
}
