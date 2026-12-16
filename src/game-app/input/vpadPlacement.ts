import type { VpadInsets, VpadRect } from './vpadLayout';

/** 配置時に上書きするインラインスタイルのプロパティ */
const PLACEMENT_PROPS = ['position', 'left', 'top', 'width', 'height', 'right', 'bottom'] as const;

/** 論理 1px の実機寸法を渡す CSS 変数名 */
export const VPAD_UNIT_VAR = '--vpad-u';

/**
 * 解決済み矩形を要素のインラインスタイル（絶対配置）へ適用する。
 * @param el 対象要素
 * @param rect 実機 px の矩形（オーバーレイ座標系）
 * @param origin 要素の包含ブロック左上（オーバーレイ座標系）。省略時は (0, 0)
 * @param origin.left 包含ブロックの左端
 * @param origin.top 包含ブロックの上端
 */
export function applyVpadRect(el: HTMLElement, rect: VpadRect, origin = { left: 0, top: 0 }): void {
  el.style.position = 'absolute';
  el.style.left = `${rect.left - origin.left}px`;
  el.style.top = `${rect.top - origin.top}px`;
  el.style.width = `${rect.width}px`;
  el.style.height = `${rect.height}px`;
  el.style.right = 'auto';
  el.style.bottom = 'auto';
}

/**
 * applyVpadRect で適用したインライン配置を解除し、スタイルシートの配置へ戻す。
 * @param el 対象要素
 */
export function clearVpadRect(el: HTMLElement): void {
  for (const prop of PLACEMENT_PROPS) {
    el.style.removeProperty(prop);
  }
}

/**
 * セーフエリア計測用要素（padding に env(safe-area-inset-*) を指定した要素）から各辺の余白を読み取る。
 * @param probe 計測用要素
 * @returns 各辺の余白（px、取得できない辺は 0）
 */
export function readSafeAreaInsets(probe: HTMLElement): VpadInsets {
  const cs = getComputedStyle(probe);
  /**
   * px 文字列を数値へ変換する。
   * @param value 計算済みスタイル値
   * @returns 数値（不正値は 0）
   */
  const px = (value: string) => Number.parseFloat(value) || 0;
  return { top: px(cs.paddingTop), right: px(cs.paddingRight), bottom: px(cs.paddingBottom), left: px(cs.paddingLeft) };
}
