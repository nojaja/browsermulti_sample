/**
 * X 座標の昇順に並んだ配列から、範囲の始まりを探す部品
 */

/**
 * X 座標昇順の配列から minX 以上の先頭インデックスを二分探索する
 * @param list X 座標昇順の配列
 * @param minX 探索下限 X 座標
 * @returns minX 以上の先頭インデックス（無ければ要素数）
 */
export function findLowerBoundX(list: readonly { readonly x: number }[], minX: number): number {
  return lowerBoundXInRange(list, minX, 0, list.length);
}

/**
 * [lo, hi) の範囲で minX 以上の先頭インデックスを二分探索する（再帰の深さは log2(件数) 程度）。
 * ループではなく再帰にしているのは、範囲の縮め方を誤ったときに無限ループで止まらず、
 * 呼び出しの深さの上限で即座に失敗させるため。
 * @param list X 座標昇順の配列
 * @param minX 探索下限 X 座標
 * @param lo 探索範囲の先頭（含む）
 * @param hi 探索範囲の末尾（含まない）
 * @returns minX 以上の先頭インデックス
 */
function lowerBoundXInRange(list: readonly { readonly x: number }[], minX: number, lo: number, hi: number): number {
  if (lo >= hi) return lo;
  const mid = (lo + hi) >>> 1;
  return list[mid].x < minX ? lowerBoundXInRange(list, minX, mid + 1, hi) : lowerBoundXInRange(list, minX, lo, mid);
}
