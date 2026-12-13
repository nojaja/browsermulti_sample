/**
 * 時間帯のリアルタイム変化（visual_update_daytime_tokyo_spec §10.1）
 *
 * ゲーム内の時計は 5 分で半日（12 時間）進む。時計の時刻から、昼・夕方・夜の 3 つの時間帯の
 * どれとどれをどの割合で混ぜるかを求める（パレット・色調補正・灯りの強さの補間に使う）。
 * 各端末ローカルの演出なので同期はしない。毎フレームの計算は割り当てを行わない。
 */

/** 時間帯（描画側の TimeOfDay と同じ値） */
export type DayPhase = 'noon' | 'dusk' | 'night';

/** 開始時間の設定（none = 昼固定で時計を進めない） */
export type StartTimeSetting = 'morning' | 'noon' | 'night' | 'none';

/** 開始時間の既定値 */
export const DEFAULT_START_TIME: StartTimeSetting = 'none';

/** 半日（12 時間）にかかる実時間 [s] */
export const DAY_CYCLE_HALF_DAY_SEC = 300;

/** 実時間 1 秒あたりに進むゲーム内の時間 [時] */
const HOURS_PER_SEC = 12 / DAY_CYCLE_HALF_DAY_SEC;

/** 開始時間ごとの時計の時刻 [時]（朝は明け方の終わり、夜は日が落ちきった後） */
export const START_TIME_HOURS: Readonly<Record<Exclude<StartTimeSetting, 'none'>, number>> = {
  morning: 6.5,
  noon: 12,
  night: 21,
};

/**
 * 時刻 [時] と、その時刻の時間帯（キーの間は線形に補間する。0 時と 24 時は同じ）。
 * 明け方は夕方の色を通って昼へ、夕方は 16.5 時から 19.5 時にかけて夜へ移る
 */
const DAY_KEYS: ReadonlyArray<readonly [number, DayPhase]> = [
  [0, 'night'],
  [4.5, 'night'],
  [5.5, 'dusk'],
  [7, 'noon'],
  [16.5, 'noon'],
  [18, 'dusk'],
  [19.5, 'night'],
  [24, 'night'],
];

/** 2 つの時間帯の補間（a から b へ t の割合） */
export interface DayBlend {
  a: DayPhase;
  b: DayPhase;
  t: number;
}

/**
 * 保存値を開始時間の設定へ正す（未設定・不正なら既定）
 * @param v 保存値
 * @returns 開始時間の設定
 */
export function normalizeStartTime(v: unknown): StartTimeSetting {
  return v === 'morning' || v === 'noon' || v === 'night' || v === 'none' ? v : DEFAULT_START_TIME;
}

/**
 * 開始時間の時計の時刻
 * @param setting 開始時間の設定
 * @returns 時刻 [時]（none なら null = 昼固定）
 */
export function startClockHours(setting: StartTimeSetting): number | null {
  return setting === 'none' ? null : START_TIME_HOURS[setting];
}

/**
 * 時計を進める（24 時で 0 時へ戻る）
 * @param hours 今の時刻 [時]
 * @param dtSec 経過した実時間 [s]
 * @returns 進めた時刻 [時]（0〜24）
 */
export function advanceDayClock(hours: number, dtSec: number): number {
  const h = (hours + dtSec * HOURS_PER_SEC) % 24;
  return h < 0 ? h + 24 : h;
}

/**
 * 時刻の時間帯の補間を求める（割り当てなし）
 * @param hours 時刻 [時]（0〜24）
 * @param out 書き込み先
 * @returns out
 */
export function dayBlendAt(hours: number, out: DayBlend): DayBlend {
  const h = Math.min(24, Math.max(0, hours));
  for (let i = 1; i < DAY_KEYS.length; i++) {
    const [h1, b] = DAY_KEYS[i];
    if (h > h1) continue;
    const [h0, a] = DAY_KEYS[i - 1];
    out.a = a;
    out.b = b;
    out.t = a === b || h1 <= h0 ? 0 : (h - h0) / (h1 - h0);
    return out;
  }
  out.a = 'night';
  out.b = 'night';
  out.t = 0;
  return out;
}

/**
 * 補間で強い方の時間帯（時間帯ごとに切り替えるもの: ヘッドライトの点灯・旧タイル描画の窓など）
 * @param blend 補間
 * @returns 時間帯
 */
export function dayBlendDominant(blend: DayBlend): DayPhase {
  return blend.t < 0.5 ? blend.a : blend.b;
}

/**
 * 時間帯ごとの値を補間する（雲の影の強さ・灯りの強さなど）
 * @param blend 補間
 * @param weights 時間帯ごとの値
 * @returns 補間した値
 */
export function dayBlendWeight(blend: DayBlend, weights: Readonly<Record<DayPhase, number>>): number {
  const a = weights[blend.a];
  return a + (weights[blend.b] - a) * blend.t;
}

/**
 * 時刻を「時:分」で表す（分は 2 桁。visual_update_daytime_tokyo_spec §10.7）
 * @param hours 時刻 [時]
 * @returns 表示用の文字列
 */
export function formatDayClock(hours: number): string {
  const total = Math.round(hours * 60);
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${h}:${m < 10 ? '0' : ''}${m}`;
}
