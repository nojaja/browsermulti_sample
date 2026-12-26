/**
 * 高架の高さの段階（10m 刻み）
 */

/** 高架橋の最小オフセット標高 (m) */
export const MIN_VIADUCT_HEIGHT_METERS = 10;
/** 高架橋の最大オフセット標高 (m) */
export const MAX_VIADUCT_HEIGHT_METERS = 60;
/** 高架橋の標高ステップ (m) */
export const VIADUCT_HEIGHT_STEP_METERS = 10;

/**
 * 処理名: 高架橋高さの正規化
 *
 * 処理概要:
 * 高架橋のオフセット高さを最小 10m、10m 区切り（10〜60m）へ丸める。
 *
 * 実装理由:
 * エディタ入力と道路・構造物生成で統一した 10m 単位の高架標高規則を保証するため。
 * @param height 入力高さ (m)
 * @returns 正規化後の高さ (10, 20, ..., 60)
 */
export function normalizeViaductHeight(height: unknown): number {
  if (typeof height !== 'number' || !Number.isFinite(height)) return MIN_VIADUCT_HEIGHT_METERS;
  const snapped = Math.round(height / VIADUCT_HEIGHT_STEP_METERS) * VIADUCT_HEIGHT_STEP_METERS;
  return Math.max(MIN_VIADUCT_HEIGHT_METERS, Math.min(MAX_VIADUCT_HEIGHT_METERS, snapped));
}
