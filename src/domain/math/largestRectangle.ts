/**
 * 格子の中の最大の長方形（目印の建物の外形を決める。roppongi_plateau_map §6.2）
 */

/** 空きを表す格子（行優先。1 = 空き） */
export interface FreeGrid {
  free: Uint8Array;
  cols: number;
  rows: number;
}

/** 格子の中の長方形 */
export interface GridRectangle {
  /** 左上の列と行 */
  col: number;
  row: number;
  /** 列数と行数 */
  w: number;
  h: number;
}

/**
 * ある行を下端とする長方形のうち、これ以上左右に広げられないものを挙げる
 * @param heights 列ごとの、その行から上へ続く空きの数
 * @param row 行
 * @returns 長方形
 */
function rectanglesEndingAt(heights: Uint16Array, row: number): GridRectangle[] {
  const found: GridRectangle[] = [];
  // 空きの高さが左から順に増える列（最後に高さ 0 の番兵を置いて、すべて取り出す）
  const rising: Array<{ col: number; h: number }> = [];
  for (let col = 0; col <= heights.length; col++) {
    const h = heights[col] ?? 0;
    let start = col;
    for (let top = rising.at(-1); top && top.h >= h; top = rising.at(-1)) {
      rising.pop();
      start = top.col;
      found.push({ col: start, row: row - top.h + 1, w: col - start, h: top.h });
    }
    if (h > 0) rising.push({ col: start, h });
  }
  return found;
}

/**
 * 広いほうの長方形（同じ広さなら先のもの）
 * @param a 先の長方形
 * @param b 後の長方形
 * @returns 広いほう
 */
function widerOf(a: GridRectangle | undefined, b: GridRectangle): GridRectangle {
  return a && a.w * a.h >= b.w * b.h ? a : b;
}

/**
 * 空きだけでできた、面積が最大の長方形を探す（同じ面積なら上・左のもの）
 * @param grid 格子
 * @param minSide 短い辺の下限（区画数）
 * @returns 長方形（下限を満たすものが無ければ undefined）
 */
export function findLargestRectangle(grid: FreeGrid, minSide: number): GridRectangle | undefined {
  const { free, cols, rows } = grid;
  let heights = new Uint16Array(cols);
  let best: GridRectangle | undefined;
  for (let row = 0; row < rows; row++) {
    heights = heights.map((h, col) => (free[row * cols + col] ? h + 1 : 0));
    const large = rectanglesEndingAt(heights, row).filter((r) => Math.min(r.w, r.h) >= minSide);
    best = [...(best ? [best] : []), ...large].reduce<GridRectangle | undefined>(widerOf, undefined);
  }
  return best;
}
