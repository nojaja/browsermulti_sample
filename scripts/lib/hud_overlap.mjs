/** 試合中に、重なり・はみ出しを確かめる操作と表示（中央の一時的な案内と、全面を覆う透明な操作領域は除く） */
export const HUD_SELECTORS = [
  '#hud-ranks',
  '#hud-timer',
  '#hud-hotbar',
  '#hud-self',
  '#hud-minimap',
  '#hud-pause',
  '#hud-fullscreen',
  '.touch-stick-base',
  ...['fire', 'jump', 'enter', 'enter-sub', 'jump-sub', 'reverse', 'horn', 'handbrake'].map(
    (action) => `.touch-btn[data-action="${action}"]`,
  ),
];

/** 重なり・はみ出しとして扱わない、境界の誤差 [px] */
const TOLERANCE_PX = 2;

/**
 * 表示中の要素の位置を読む（ページ内で実行する）
 * @param {string[]} selectors 対象のセレクター
 * @returns {Array<{ name: string; left: number; top: number; right: number; bottom: number; round: boolean }>} 見えている要素の位置と、円形か
 */
export function readVisibleBoxes(selectors) {
  return selectors.flatMap((name) => {
    const element = document.querySelector(name);
    if (!element?.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return [];
    const { left, top, right, bottom, width, height } = element.getBoundingClientRect();
    const radius = getComputedStyle(element).borderTopLeftRadius;
    const round = width === height && (radius === '50%' || Number.parseFloat(radius) * 2 >= width);
    return width > 0 && height > 0 ? [{ name, left, top, right, bottom, round }] : [];
  });
}

/**
 * 円形の要素どうしが離れているか（四角い外枠だけが重なる、斜めに並んだボタンを除くため）
 * @param {ReturnType<typeof readVisibleBoxes>[number]} a 要素
 * @param {ReturnType<typeof readVisibleBoxes>[number]} b 要素
 * @returns {boolean} どちらも円形で、縁が重なっていなければ true
 */
function areCirclesApart(a, b) {
  if (!a.round || !b.round) return false;
  const distance = Math.hypot(a.left + a.right - b.left - b.right, a.top + a.bottom - b.top - b.bottom) / 2;
  return distance >= (a.right - a.left + b.right - b.left) / 2 - TOLERANCE_PX;
}

/**
 * 重なっている要素の組を探す
 * @param {ReturnType<typeof readVisibleBoxes>} boxes 要素の位置
 * @returns {string[]} 重なっている組と、重なりの大きさ
 */
export function findOverlaps(boxes) {
  return boxes.flatMap((a, i) =>
    boxes.slice(i + 1).flatMap((b) => {
      const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      const isOverlapping = width > TOLERANCE_PX && height > TOLERANCE_PX && !areCirclesApart(a, b);
      return isOverlapping ? [`${a.name} と ${b.name}（${Math.round(width)}×${Math.round(height)}px）`] : [];
    }),
  );
}

/**
 * 画面の外へはみ出している要素を探す
 * @param {ReturnType<typeof readVisibleBoxes>} boxes 要素の位置
 * @param {{ width: number; height: number }} viewport 画面の大きさ
 * @returns {string[]} はみ出している要素
 */
export function findOutside(boxes, { width, height }) {
  return boxes
    .filter(
      (box) =>
        Math.min(box.left, box.top) < -TOLERANCE_PX ||
        box.right > width + TOLERANCE_PX ||
        box.bottom > height + TOLERANCE_PX,
    )
    .map((box) => box.name);
}
