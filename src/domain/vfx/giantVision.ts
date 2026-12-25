/**
 * 巨大ビジョン（ビル壁面の特大 LED 広告）の放送の進行
 *
 * 全ビジョンは少数の「系統」の映像を共有し、系統ごとに 6 つの番組を一定時間で切り替える。
 * どの時刻に何を映し、どの系統を描き直すかだけを決める（描画は src/map/GiantVision*.ts）。
 */

/** 映像の系統の数（ビジョンの variant の種類と同じ） */
export const GIANT_VISION_STATIONS = 4;
/** 番組 1 本の長さ [s] */
export const GIANT_VISION_PROGRAM_SEC = 9;
/** 番組の切り替え演出の長さ [s] */
export const GIANT_VISION_TRANSITION_SEC = 0.36;
/** 1 系統を描き直す最短の間隔 [s] */
export const GIANT_VISION_REDRAW_SEC = 1 / 15;

/** 番組ごとの代表色（sRGB 16進。路面の照り返しに使う） */
export const GIANT_VISION_PROGRAM_COLORS = [0xd926a9, 0xffb74d, 0x00d4ff, 0x2563eb, 0x06b6d4, 0xf43f5e] as const;

/** 系統どうしの時刻のずれ [s]（番組 1 本分 + 切り替えが同時に起きないためのずれ） */
const STATION_OFFSET_SEC = GIANT_VISION_PROGRAM_SEC + 2.1;
/** 全系統に足す時刻 [s]（時刻 0 の静止画が切り替え演出の途中にならないため） */
const START_OFFSET_SEC = 1;

/** ある時刻に系統が映す内容 */
export interface GiantVisionFrame {
  /** 番組の番号 */
  program: number;
  /** 映像の時刻 [s] */
  time: number;
  /** 切り替え演出の進み（0 = 切り替え直後、1 = 演出なし） */
  transition: number;
}

/**
 * 系統がある時刻に映す内容を求める
 * @param station 系統の番号
 * @param elapsedSec 経過時間 [s]（0 以上）
 * @returns 映す内容
 */
export function giantVisionFrameAt(station: number, elapsedSec: number): GiantVisionFrame {
  const time = elapsedSec + START_OFFSET_SEC + station * STATION_OFFSET_SEC;
  const slot = Math.floor(time / GIANT_VISION_PROGRAM_SEC);
  const local = time - slot * GIANT_VISION_PROGRAM_SEC;
  return {
    program: slot % GIANT_VISION_PROGRAM_COLORS.length,
    time,
    transition: Math.min(1, local / GIANT_VISION_TRANSITION_SEC),
  };
}

/** 系統の描き直しの状態 */
export interface GiantVisionStationState {
  /** 最後に描いた時刻 [s] */
  drawnAt: number;
  /** 直前のフレームで画面に映っていたか */
  visible: boolean;
}

/**
 * 今のフレームで描き直す系統を 1 つ選ぶ（映っている系統のうち、最も古いもの）
 * @param states 系統ごとの状態
 * @param elapsedSec 経過時間 [s]（リプレイなどで戻ることがある）
 * @returns 系統の番号（描き直しが要らなければ -1）
 */
export function pickGiantVisionStation(states: readonly GiantVisionStationState[], elapsedSec: number): number {
  let best = -1;
  let bestAge = GIANT_VISION_REDRAW_SEC;
  for (const [i, s] of states.entries()) {
    const age = Math.abs(elapsedSec - s.drawnAt);
    if (!s.visible || age < bestAge || (best >= 0 && age === bestAge)) continue;
    best = i;
    bestAge = age;
  }
  return best;
}
