/**
 * 発車メロディ（JRE-IKST-010-01 / docs/reference/jre_ikst_010_01.html）の MML パーサ。
 * 1 行 1 トラックの MML を 16 分音符ステップ基準のノートイベントへ変換する。
 *
 * 文字列の走査は正規表現のトークン列で行い、手書きのインデックス操作を持たない
 * （インデックス更新の取り違えで無限ループになる経路を作らないため）。
 */

/** JRE-IKST-010-01 の 1 音イベント */
export interface MmlNoteEvent {
  readonly trackIndex: number;
  readonly startStep: number;
  durationSteps: number;
  readonly midi: number;
}

/** parseDepartureMml の結果 */
export interface ParsedDepartureMml {
  readonly bpm: number;
  readonly events: MmlNoteEvent[];
  readonly totalSteps: number;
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

const SEMITONE_MAP: Readonly<Record<string, number>> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

/** 既定のテンポ [BPM]（t 指定が無い場合） */
const DEFAULT_BPM = 112;
/** 総ステップ数の下限（短い MML でも 52 ステップ分は鳴らす） */
const MIN_TOTAL_STEPS = 52;
/** パースするトラック数の上限 */
const MAX_TRACKS = 6;

/**
 * MML のトークン（音符・数値付き制御 t/o/l・休符・オクターブ上下/タイ）。
 * どれにも当たらない文字は読み飛ばす。
 */
const MML_TOKEN =
  /(?<note>[a-g])(?<acc>[+#-]*)(?<noteLen>\d*)(?<noteDots>\.*)|(?<ctl>[tol])(?<ctlNum>\d*)|r(?<restLen>\d*)(?<restDots>\.*)|(?<op>[<>&])/gi;

interface MmlCursor {
  octave: number;
  defaultLen: number;
  step: number;
  tiePending: boolean;
  lastEvent: MmlNoteEvent | null;
  bpm: number | null;
  readonly events: MmlNoteEvent[];
}

/**
 * MML_TOKEN の名前付きグループ。
 * 当たった分岐のグループは（空文字を含め）必ず文字列になり、当たらなかった分岐のグループは実行時に undefined になる。
 */
type MmlTokenGroups = Record<
  'note' | 'acc' | 'noteLen' | 'noteDots' | 'ctl' | 'ctlNum' | 'restLen' | 'restDots' | 'op',
  string
>;

/**
 * 音長指定と付点から 16 分音符ステップ数を求める。
 * @param lengthDigits 音長の数字列（空なら既定音長）
 * @param dots 付点の列（1 個ごとに 1.5 倍）
 * @param defaultLen 既定音長（l 指定）
 * @returns ステップ数
 */
function mmlSteps(lengthDigits: string, dots: string, defaultLen: number): number {
  const len = lengthDigits === '' ? defaultLen : Number.parseInt(lengthDigits, 10);
  return (16 / len) * 1.5 ** dots.length;
}

/**
 * 臨時記号の列を半音オフセットへ変換する（`-` は -1、`+` / `#` は +1）。
 * @param acc 臨時記号の列
 * @returns 半音オフセット
 */
function accidentalDelta(acc: string): number {
  let delta = 0;
  for (const c of acc) delta += c === '-' ? -1 : 1;
  return delta;
}

/**
 * 音符トークンを適用する（直前がタイで同じ音高なら直前のイベントを延長する）。
 * @param g トークンのグループ
 * @param trackIndex トラック番号
 * @param st パース状態
 */
function applyMmlNote(g: MmlTokenGroups, trackIndex: number, st: MmlCursor): void {
  const steps = mmlSteps(g.noteLen, g.noteDots, st.defaultLen);
  const midi = st.octave * 12 + SEMITONE_MAP[g.note.toLowerCase()] + accidentalDelta(g.acc);
  if (st.tiePending && st.lastEvent?.midi === midi) {
    st.lastEvent.durationSteps += steps;
  } else {
    const ev: MmlNoteEvent = { trackIndex, startStep: st.step, durationSteps: steps, midi };
    st.events.push(ev);
    st.lastEvent = ev;
  }
  st.step += steps;
  st.tiePending = false;
}

/**
 * 数値付き制御トークン（t: テンポ 40〜240 / o: オクターブ / l: 既定音長 1 以上）を適用する。
 * 数値が無い場合は何もしない。
 * @param ctl 制御文字（小文字）
 * @param digits 数字列
 * @param st パース状態
 */
function applyMmlControl(ctl: string, digits: string, st: MmlCursor): void {
  if (digits === '') return;
  const value = Number.parseInt(digits, 10);
  if (ctl === 't') {
    if (value >= 40 && value <= 240) st.bpm = value;
  } else if (ctl === 'o') {
    st.octave = value;
  } else if (value > 0) {
    st.defaultLen = value;
  }
}

/**
 * 休符トークンを適用する（タイと延長対象を解除する）。
 * @param g トークンのグループ
 * @param st パース状態
 */
function applyMmlRest(g: MmlTokenGroups, st: MmlCursor): void {
  st.step += mmlSteps(g.restLen, g.restDots, st.defaultLen);
  st.tiePending = false;
  st.lastEvent = null;
}

/**
 * 1 文字の演算トークン（`>`: オクターブ上げ / `<`: 下げ / `&`: タイ）を適用する。
 * @param op 演算文字
 * @param st パース状態
 */
function applyMmlOperator(op: string, st: MmlCursor): void {
  if (op === '>') st.octave++;
  else if (op === '<') st.octave--;
  else st.tiePending = true;
}

/**
 * トークン 1 件を種類に応じて適用する。
 * @param g トークンのグループ
 * @param trackIndex トラック番号
 * @param st パース状態
 */
function applyMmlToken(g: MmlTokenGroups, trackIndex: number, st: MmlCursor): void {
  if (g.note !== undefined) applyMmlNote(g, trackIndex, st);
  else if (g.ctl !== undefined) applyMmlControl(g.ctl.toLowerCase(), g.ctlNum, st);
  else if (g.op !== undefined) applyMmlOperator(g.op, st);
  else applyMmlRest(g, st);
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
    octave: 4,
    defaultLen: 4,
    step: 0,
    tiePending: false,
    lastEvent: null,
    bpm: null,
    events: [],
  };
  for (const m of line.matchAll(MML_TOKEN)) applyMmlToken(m.groups as MmlTokenGroups, trackIndex, st);
  return { bpm: st.bpm, events: st.events, endStep: st.step };
}

/**
 * 複数行の MML テキストをパースして 16 分音符ステップ基準のイベント配列へ変換する。
 * 空行を除いた先頭 6 行をトラック 0〜5 とする。
 * @param mmlText 6 トラック MML 文字列
 * @returns BPM・全イベント配列・総ステップ数
 */
export function parseDepartureMml(mmlText: string): ParsedDepartureMml {
  const lines = mmlText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  let bpm = DEFAULT_BPM;
  const events: MmlNoteEvent[] = [];
  let maxSteps = MIN_TOTAL_STEPS;

  for (const [trackIndex, line] of lines.slice(0, MAX_TRACKS).entries()) {
    const res = parseMmlTrackLine(line, trackIndex);
    if (res.bpm !== null) bpm = res.bpm;
    events.push(...res.events);
    if (res.endStep > maxSteps) maxSteps = Math.ceil(res.endStep);
  }
  return { bpm, events, totalSteps: maxSteps };
}
