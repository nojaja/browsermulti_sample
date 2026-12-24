import type { Bounds } from './bounds';

/**
 * 平面を正方形のマスに区切り、近くの要素だけを調べるための共通部品
 */

/**
 * マスの座標を 1 つの整数キーにする（文字列を作らない。±32768 マスまで）
 * 原点付近（行 ±16383 まで）は 31bit の小整数に収まり、Map の検索で数値オブジェクトを作らない。
 * @param gx マスの列
 * @param gy マスの行
 * @returns キー
 */
export function packCellKey(gx: number, gy: number): number {
  return gy * 65536 + gx;
}

/**
 * 2 つの座標の間にまたがるマスの番号（両端を含む）
 * @param a 座標 [m]
 * @param b 座標 [m]（a より小さくてもよい）
 * @param size マスの一辺 [m]
 * @returns マスの番号（小さい順）
 */
export function cellSpan(a: number, b: number, size: number): number[] {
  const first = Math.floor(Math.min(a, b) / size);
  const last = Math.floor(Math.max(a, b) / size);
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}

/**
 * マスの一覧へ要素を足す
 * @param cells キー → 要素
 * @param key マスのキー
 * @param item 要素
 */
export function pushToCell<K, T>(cells: Map<K, T[]>, key: K, item: T): void {
  const list = cells.get(key);
  if (list) list.push(item);
  else cells.set(key, [item]);
}

/**
 * 要素を、範囲が重なるすべてのマスへ登録する
 * @param cells packCellKey のキー → 要素
 * @param bounds 要素の範囲
 * @param size マスの一辺 [m]
 * @param item 要素
 */
export function insertIntoCells<T>(cells: Map<number, T[]>, bounds: Bounds, size: number, item: T): void {
  const columns = cellSpan(bounds.minX, bounds.maxX, size);
  for (const gy of cellSpan(bounds.minY, bounds.maxY, size)) {
    for (const gx of columns) pushToCell(cells, packCellKey(gx, gy), item);
  }
}

/**
 * 始点から終点までに一定間隔で並ぶ位置（終点ちょうどを含む）
 * @param start 始点
 * @param end 終点
 * @param step 間隔（負なら減っていく向き。0 は不可）
 * @returns 位置（終点が始点より手前なら空）
 */
export function evenPositions(start: number, end: number, step: number): number[] {
  // 終点ちょうどの位置が、小数の誤差で落ちないようにする
  const last = Math.floor((end - start) / step + 1e-6);
  return Array.from({ length: Math.max(0, last + 1) }, (_, i) => start + i * step);
}
