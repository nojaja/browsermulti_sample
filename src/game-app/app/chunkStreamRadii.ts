/** チャンクストリーマーの読み込み・解放半径 */
export interface ChunkStreamRadii {
  /** OPFS から読み込んで構築する半径 (m。チャンク中心からのチェビシェフ距離) */
  loadRadiusMeters: number;
  /** シーンから外して GPU リソースを解放する半径 (m) */
  unloadRadiusMeters: number;
}

/** PC の半径（表示範囲 380m に 140m の先読み） */
const DESKTOP_RADII: ChunkStreamRadii = { loadRadiusMeters: 520, unloadRadiusMeters: 800 };
/** タッチ端末の半径（iOS Safari はタブ 1 つの上限が約 1.7GiB のため、保持するチャンク数を減らす） */
const TOUCH_RADII: ChunkStreamRadii = { loadRadiusMeters: 460, unloadRadiusMeters: 640 };

/**
 * 処理名: チャンクの読み込み・解放半径の決定
 * 処理概要: タッチ端末なら狭い半径、PC なら広い半径を返す。
 * 実装理由: スマホのブラウザはタブのメモリ上限が低く、大きなマップで構築済みチャンクを抱えすぎると強制終了されるため。
 * @param isTouchDevice タッチ主体端末なら true
 * @returns 読み込み・解放半径
 */
export function resolveChunkStreamRadii(isTouchDevice: boolean): ChunkStreamRadii {
  return { ...(isTouchDevice ? TOUCH_RADII : DESKTOP_RADII) };
}
