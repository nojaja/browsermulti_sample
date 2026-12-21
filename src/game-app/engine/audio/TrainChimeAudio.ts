/**
 * 電車接近チャイム（ATOS 型 / docs/reference/atos.html）と
 * 発車メロディ（JRE-IKST-010-01 / docs/reference/jre_ikst_010_01.html）の
 * Web Audio API プロシージャル合成エンジン。
 */

/** exponentialRampToValueAtTime に渡す最小ゲイン下限値 */
const SAFE_MIN_GAIN = 0.0001;

/** 電車チャイムの最大ゲインと可聴距離 [m] */
export const TRAIN_CHIME_MAX_GAIN = 0.42;
export const TRAIN_CHIME_MAX_DISTANCE = 110;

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

/** JRE-IKST-010-01 の 1 音イベント */
export interface MmlNoteEvent {
  readonly trackIndex: number;
  readonly startStep: number;
  durationSteps: number;
  readonly midi: number;
}

type JreTrackRole = 'piano' | 'fm_tine' | 'modal_bell' | 'velvet_pad' | 'bass_piano' | 'accomp_ep';

interface JreTrackConfig {
  readonly role: JreTrackRole;
  readonly pan: number;
  readonly gain: number;
}

/** JRE-IKST-010-01 デフォルト 6 トラック MML */
export const JRE_IKST_010_01_MML = [
  't112o4l16>>d8<ga+4&a+r>d<ga+>fd<a+g>c8<fg+4&g+r>c<fg+>d+c<g+f>d<gb>de4f<g+>cfg+4g4',
  'o4l16>>d8<ga+4&a+<d+8>ga+>fd<a+g>c8<fg+4&g+<c+8>fg+>d+c<g+f>d<gb>de4f<g+>cfg+4g4',
  'o4l16>>d8<ga+4&a+r>d<ga+>fd<a+g>c8<fg+4&g+r>c<fg+>d+c<g+f>d<gb>de4f<g+>cfg+4g4',
  'o4l16>>d8<ga+4&a+r>d<ga+>fd<a+g>c8<fg+4&g+r>c<fg+>d+c<g+f>d<gb>de4frcfg+4e4',
  'o4l8d+>d<a+>d<d+>d<a+>d<c+>c<g+>c<c+>c<g+>c<cbgbc+g+>c<g+>>e4',
  'o4l8d+>d<a+>dr16>d16<d<a+>d<c+>c<g+>cr16>c16<c<g+>c<cbgbc+g+>c<g+>>d4',
].join('\n');

const JRE_TRACK_CONFIGS: readonly JreTrackConfig[] = [
  { role: 'piano', pan: -0.12, gain: 0.42 },
  { role: 'fm_tine', pan: 0.16, gain: 0.34 },
  { role: 'modal_bell', pan: 0.28, gain: 0.24 },
  { role: 'velvet_pad', pan: -0.24, gain: 0.22 },
  { role: 'bass_piano', pan: -0.08, gain: 0.38 },
  { role: 'accomp_ep', pan: 0.1, gain: 0.3 },
];

const SEMITONE_MAP: Readonly<Record<string, number>> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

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
  const eff = Math.max(0.05, drive);
  const norm = Math.tanh(eff);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    curve[i] = Math.tanh(eff * x) / norm;
  }
  return curve;
}

/**
 * 残響 IR の 1 チャンネル分へ初期反射タップと拡散減衰テールを書き込む。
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
    if (idx < data.length) data[idx] += tap.gain * (ch === 0 ? 1 - tap.pan * 0.4 : 1 + tap.pan * 0.4);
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
 * 駅ホーム残響のプロシージャルステレオインパルス応答 (IR) を生成する。
 * @param ctx AudioContext
 * @param rt60Sec 残響時間 [s]
 * @param seed PRNG シード
 * @returns 生成した AudioBuffer
 */
function generateStationIR(ctx: BaseAudioContext, rt60Sec: number, seed: number): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(rate * Math.min(2.6, Math.max(0.6, rt60Sec))));
  const buffer = ctx.createBuffer(2, length, rate);
  const rand = createMulberry32(seed);
  const decayRate = Math.log(1000) / Math.max(0.4, rt60Sec);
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
  const len = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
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

/**
 * MML 文字列から数値を読み取る。
 * @param line 対象行
 * @param start 開始インデックス
 * @returns 読み取った数値と次のインデックス
 */
function readMmlNumber(line: string, start: number): { value: number | null; next: number } {
  let idx = start;
  while (idx < line.length && line[idx] >= '0' && line[idx] <= '9') idx++;
  if (idx === start) return { value: null, next: start };
  return { value: Number.parseInt(line.slice(start, idx), 10), next: idx };
}

/**
 * 付点（`.`）による音長倍率を読み取る。
 * @param line 対象行
 * @param start 開始インデックス
 * @param baseSteps 基本ステップ数
 * @returns 付点反映後ステップ数と次のインデックス
 */
function applyMmlDots(line: string, start: number, baseSteps: number): { steps: number; next: number } {
  let idx = start;
  let steps = baseSteps;
  while (idx < line.length && line[idx] === '.') {
    steps *= 1.5;
    idx++;
  }
  return { steps, next: idx };
}

interface MmlCursor {
  idx: number;
  octave: number;
  defaultLen: number;
  step: number;
  tiePending: boolean;
  lastEvent: MmlNoteEvent | null;
  bpm: number | null;
  readonly events: MmlNoteEvent[];
}

/**
 * 臨時記号（+, #, -）を読み取って半音オフセットを返す。
 * @param line 対象行
 * @param start 開始インデックス
 * @returns 半音オフセットと次のインデックス
 */
function readMmlAccidentals(line: string, start: number): { delta: number; next: number } {
  let idx = start;
  let delta = 0;
  while (idx < line.length && (line[idx] === '+' || line[idx] === '#' || line[idx] === '-')) {
    delta += line[idx] === '-' ? -1 : 1;
    idx++;
  }
  return { delta, next: idx };
}

/**
 * 音符トークンを 1 件読み取りカーソルを更新する。
 * @param line 対象行
 * @param ch 音名文字
 * @param trackIndex トラック番号
 * @param st パース状態カーソル
 */
function consumeMmlNote(line: string, ch: string, trackIndex: number, st: MmlCursor): void {
  const acc = readMmlAccidentals(line, st.idx + 1);
  const parsed = readMmlNumber(line, acc.next);
  const dotted = applyMmlDots(line, parsed.next, 16 / (parsed.value ?? st.defaultLen));
  st.idx = dotted.next;
  const midi = st.octave * 12 + SEMITONE_MAP[ch] + acc.delta;
  if (st.tiePending && st.lastEvent && st.lastEvent.midi === midi) {
    st.lastEvent.durationSteps += dotted.steps;
  } else {
    const ev: MmlNoteEvent = { trackIndex, startStep: st.step, durationSteps: dotted.steps, midi };
    st.events.push(ev);
    st.lastEvent = ev;
  }
  st.step += dotted.steps;
  st.tiePending = false;
}

/**
 * 数値引数付き MML 制御トークン（t/o/l）を適用する。
 * @param line 対象行
 * @param ch トークン文字
 * @param st パース状態カーソル
 * @returns 処理した場合は true
 */
function applyNumericMmlControl(line: string, ch: string, st: MmlCursor): boolean {
  if (ch !== 't' && ch !== 'o' && ch !== 'l') return false;
  const parsed = readMmlNumber(line, st.idx + 1);
  st.idx = parsed.next;
  if (parsed.value === null) return true;
  if (ch === 't' && parsed.value >= 40 && parsed.value <= 240) st.bpm = parsed.value;
  else if (ch === 'o') st.octave = parsed.value;
  else if (ch === 'l' && parsed.value > 0) st.defaultLen = parsed.value;
  return true;
}

/**
 * MML の制御トークン（t/o/>/</l/&/r）を 1 件処理する。
 * @param line 対象行
 * @param ch トークン文字
 * @param st パース状態カーソル
 */
function consumeMmlControl(line: string, ch: string, st: MmlCursor): void {
  if (applyNumericMmlControl(line, ch, st)) return;
  if (ch === 'r') {
    const parsed = readMmlNumber(line, st.idx + 1);
    const dotted = applyMmlDots(line, parsed.next, 16 / (parsed.value ?? st.defaultLen));
    st.step += dotted.steps;
    st.idx = dotted.next;
    st.tiePending = false;
    st.lastEvent = null;
    return;
  }
  if (ch === '>') st.octave++;
  else if (ch === '<') st.octave--;
  else if (ch === '&') st.tiePending = true;
  st.idx++;
}

/**
 * 単一トラックの MML 行をパースしてノートイベント配列へ変換する。
 * @param line MML 行
 * @param trackIndex トラック番号
 * @returns パースした BPM（指定がある場合）、ノートイベント、終了ステップ数
 */
function parseMmlTrackLine(
  line: string,
  trackIndex: number,
): { bpm: number | null; events: MmlNoteEvent[]; endStep: number } {
  const st: MmlCursor = {
    idx: 0,
    octave: 4,
    defaultLen: 4,
    step: 0,
    tiePending: false,
    lastEvent: null,
    bpm: null,
    events: [],
  };
  while (st.idx < line.length) {
    const ch = line[st.idx].toLowerCase();
    if (SEMITONE_MAP[ch] !== undefined) consumeMmlNote(line, ch, trackIndex, st);
    else consumeMmlControl(line, ch, st);
  }
  return { bpm: st.bpm, events: st.events, endStep: st.step };
}

/**
 * 複数行の MML テキストをパースして 16 分音符ステップ基準のイベント配列へ変換する。
 * @param mmlText 6 トラック MML 文字列
 * @returns BPM・全イベント配列・総ステップ数
 */
export function parseDepartureMml(mmlText: string): { bpm: number; events: MmlNoteEvent[]; totalSteps: number } {
  const lines = mmlText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  let bpm = 112;
  const events: MmlNoteEvent[] = [];
  let maxSteps = 52;

  for (const [trackIndex, line] of lines.slice(0, 6).entries()) {
    const res = parseMmlTrackLine(line, trackIndex);
    if (res.bpm !== null) bpm = res.bpm;
    events.push(...res.events);
    if (res.endStep > maxSteps) maxSteps = Math.ceil(res.endStep);
  }
  return { bpm, events, totalSteps: maxSteps };
}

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
 * @param config.rt60Sec 残響時間 [s]
 * @param config.irSeed IR 用シード
 * @returns 入力バスノード
 */
function createStationPaBus(
  ctx: BaseAudioContext,
  destination: AudioNode,
  config: {
    hpfHz: number;
    peakHz: number;
    peakGainDb: number;
    lpfHz: number;
    drive: number;
    reverbWet: number;
    rt60Sec: number;
    irSeed: number;
  },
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
  convolver.buffer = generateStationIR(ctx, config.rt60Sec, config.irSeed);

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

/**
 * 電車到着前の ATOS 型接近チャイムと発車時の JRE-IKST-010-01 発車メロディを再生するシンセ。
 */
export class TrainChimeSynth {
  private readonly noiseBuf: AudioBuffer;
  private readonly parsedDeparture: { bpm: number; events: MmlNoteEvent[]; totalSteps: number };
  private lastApproachAtMs = -Infinity;
  private lastDepartureAtMs = -Infinity;

  /**
   * @param ctx AudioContext
   * @param destination 出力先ノード
   */
  constructor(
    private readonly ctx: AudioContext,
    private readonly destination: AudioNode,
  ) {
    this.noiseBuf = generateNoiseBuffer(ctx, 0.08, 918273);
    this.parsedDeparture = parseDepartureMml(JRE_IKST_010_01_MML);
  }

  /**
   * 再生ゲイン付き PA バスを構築する共通ヘルパー。
   * @param gain 再生ゲイン
   * @param config PA/残響設定
   * @param config.hpfHz ハイパス周波数 [Hz]
   * @param config.peakHz ピーキング周波数 [Hz]
   * @param config.peakGainDb ピーキングゲイン [dB]
   * @param config.lpfHz ローパス周波数 [Hz]
   * @param config.drive tanh ドライブ
   * @param config.reverbWet 残響 Wet 量
   * @param config.rt60Sec 残響時間 [s]
   * @param config.irSeed IR シード
   * @returns 入力バスノード
   */
  private createChimePaBus(gain: number, config: Parameters<typeof createStationPaBus>[2]): GainNode {
    const busGain = this.ctx.createGain();
    busGain.gain.value = Math.min(1, gain);
    busGain.connect(this.destination);
    return createStationPaBus(this.ctx, busGain, config);
  }

  /**
   * ATOS 型 7 音接近チャイムを再生する。
   * @param gain 再生ゲイン (0..1)
   * @param nowMs 重複抑止用の現在時刻 [ms]
   * @returns 実際に発音を開始した場合は true
   */
  playApproachChime(gain: number, nowMs = Date.now()): boolean {
    if (gain <= 0.005 || nowMs - this.lastApproachAtMs < 2500) return false;
    this.lastApproachAtMs = nowMs;
    const paInput = this.createChimePaBus(gain, {
      hpfHz: 260,
      peakHz: 2900,
      peakGainDb: 4.0,
      lpfHz: 7800,
      drive: 1.8,
      reverbWet: 0.34,
      rt60Sec: 1.45,
      irSeed: 20260408,
    });
    const startBase = this.ctx.currentTime + 0.02;
    for (const note of ATOS_CHIME_NOTES) {
      this.scheduleAtosNote(note, startBase + note.offsetSec, paInput);
    }
    return true;
  }

  /**
   * JRE-IKST-010-01 発車メロディを再生する。
   * @param gain 再生ゲイン (0..1)
   * @param nowMs 重複抑止用の現在時刻 [ms]
   * @returns 実際に発音を開始した場合は true
   */
  playDepartureMelody(gain: number, nowMs = Date.now()): boolean {
    if (gain <= 0.005 || nowMs - this.lastDepartureAtMs < 4000) return false;
    this.lastDepartureAtMs = nowMs;
    const paInput = this.createChimePaBus(gain, {
      hpfHz: 140,
      peakHz: 2400,
      peakGainDb: 4.5,
      lpfHz: 7800,
      drive: 1.45,
      reverbWet: 0.36,
      rt60Sec: 1.8,
      irSeed: 20260101,
    });
    const stepSec = 60 / this.parsedDeparture.bpm / 4;
    const startBase = this.ctx.currentTime + 0.02;
    for (const ev of this.parsedDeparture.events) {
      const track = JRE_TRACK_CONFIGS[ev.trackIndex];
      if (!track) continue;
      this.scheduleDepartureNote(ev, track, ev.durationSteps * stepSec, startBase + ev.startStep * stepSec, paInput);
    }
    return true;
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
    this.scheduleAtosModalLayer(freq, vel, startTime, decayTotal, endTime, noteOut);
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
    const dev1 = Math.max(1.0, freq * 3.6 * 0.65);
    mod1Gain.gain.setValueAtTime(dev1, startTime);
    mod1Gain.gain.exponentialRampToValueAtTime(
      Math.max(0.5, dev1 * 0.03),
      startTime + Math.min(0.28, decayTotal * 0.4),
    );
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
   * @param decayTotal 減衰長 [s]
   * @param endTime 停止時刻 [s]
   * @param dest 出力先ノード
   */
  private scheduleAtosModalLayer(
    freq: number,
    vel: number,
    startTime: number,
    decayTotal: number,
    endTime: number,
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
      const modeEnd = Math.min(endTime, startTime + Math.max(0.06, modeTau * 1.4));
      this.scheduleTone(mFreq, 'sine', 0, vel * 0.4 * m.amp, startTime, modeEnd - startTime, modeEnd + 0.02, dest);
    }
  }

  /**
   * JRE-IKST-010-01 の 1 音イベントをトラックロールに応じて予約する。
   * @param ev ノートイベント
   * @param track トラック設定
   * @param dur 発音長 [s]
   * @param t 発音開始時刻 [s]
   * @param dest 出力先ノード
   */
  private scheduleDepartureNote(
    ev: MmlNoteEvent,
    track: JreTrackConfig,
    dur: number,
    t: number,
    dest: AudioNode,
  ): void {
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
      const decay = Math.max(0.08, total / Math.pow(n, 0.65));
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
    g.gain.exponentialRampToValueAtTime(SAFE_MIN_GAIN, startTime + Math.max(0.02, decaySec));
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
