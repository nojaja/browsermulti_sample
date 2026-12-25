import type { Bounds } from './bounds';

/**
 * 要素の外接範囲を整数格子セルへ登録する密な空間インデックス（CSR 形式の型付き配列）。
 * 接地高さ・擁壁判定のようにゲーム中 1 ティックに数千回引く格子を、
 * Map と配列の組ではなく連続した Int32Array で持つための共通部品。
 * 同じセル内の要素は登録順（ranges の並び順）に並ぶ。
 */

/** 要素 1 つが載る格子セルの範囲（両端を含む） */
export interface CellRange {
  gx0: number;
  gx1: number;
  gy0: number;
  gy1: number;
}

/**
 * 外接範囲が載る格子セルの範囲
 * @param b 外接範囲 [m]
 * @param size セルの一辺 [m]
 * @returns セルの範囲
 */
export function cellRangeOf(b: Bounds, size: number): CellRange {
  return {
    gx0: Math.floor(b.minX / size),
    gx1: Math.floor(b.maxX / size),
    gy0: Math.floor(b.minY / size),
    gy1: Math.floor(b.maxY / size),
  };
}

/** 密な空間インデックス（生成後は読み取り専用） */
export interface DenseCellIndex {
  /** 格子の左端セル番号 */
  readonly minGx: number;
  /** 格子の上端セル番号 */
  readonly minGy: number;
  /** 格子の横セル数 */
  readonly spanX: number;
  /** 格子の縦セル数 */
  readonly spanY: number;
  /** セル k の要素は cellItems[cellStart[k] .. cellEnd[k])。最後の 1 つは「格子の外」を表す空のセル */
  readonly cellStart: Int32Array;
  /** セルごとの要素の終わり（cellStart を 1 つずらした写し。窓（subarray）より引くのが速い。cellEnd[k] は cellStart[k + 1] と同じ値） */
  readonly cellEnd: Int32Array;
  /** セルごとに並べた要素番号（ranges の添字） */
  readonly cellItems: Int32Array;
}

/**
 * 要素の格子範囲一覧から密な空間インデックスを作る（セルごとの個数を数えてから詰める 2 パス）
 * @param ranges 要素ごとの格子範囲（添字が要素番号）
 * @returns 空間インデックス
 */
export function buildDenseCellIndex(ranges: readonly CellRange[]): DenseCellIndex {
  if (ranges.length === 0) {
    const none = new Int32Array(1);
    return { minGx: 0, minGy: 0, spanX: 0, spanY: 0, cellStart: none, cellEnd: none, cellItems: new Int32Array(0) };
  }
  let minGx = Infinity;
  let minGy = Infinity;
  let maxGx = -Infinity;
  let maxGy = -Infinity;
  for (const r of ranges) {
    minGx = Math.min(minGx, r.gx0);
    minGy = Math.min(minGy, r.gy0);
    maxGx = Math.max(maxGx, r.gx1);
    maxGy = Math.max(maxGy, r.gy1);
  }
  const spanX = maxGx - minGx + 1;
  const spanY = maxGy - minGy + 1;
  const cellCount = spanX * spanY;
  const cellStart = new Int32Array(cellCount + 2);
  forEachItemCell(ranges, minGx, minGy, spanX, (cell) => {
    cellStart[cell + 1]++;
  });
  for (let k = 0; k <= cellCount; k++) cellStart[k + 1] += cellStart[k];
  const fill = cellStart.slice(0, cellCount);
  const cellItems = new Int32Array(cellStart[cellCount]);
  forEachItemCell(ranges, minGx, minGy, spanX, (cell, item) => {
    cellItems[fill[cell]++] = item;
  });
  return { minGx, minGy, spanX, spanY, cellStart, cellEnd: cellStart.slice(1), cellItems };
}

/**
 * 要素の載る全セルを登録順に列挙する
 * @param ranges 要素ごとの格子範囲
 * @param minGx 格子の左端セル番号
 * @param minGy 格子の上端セル番号
 * @param spanX 格子の横セル数
 * @param visit セル番号と要素番号を受け取るコールバック
 */
function forEachItemCell(
  ranges: readonly CellRange[],
  minGx: number,
  minGy: number,
  spanX: number,
  visit: (cell: number, item: number) => void,
): void {
  for (let item = 0; item < ranges.length; item++) {
    const r = ranges[item];
    for (let gy = r.gy0; gy <= r.gy1; gy++) {
      const row = (gy - minGy) * spanX - minGx;
      for (let gx = r.gx0; gx <= r.gx1; gx++) visit(row + gx, item);
    }
  }
}

/**
 * セル座標 (gx, gy) のセル番号（格子の外・NaN なら、末尾の空のセル）
 * @param index 空間インデックス
 * @param gx セル X
 * @param gy セル Y
 * @returns セル番号
 */
export function denseCellAt(index: DenseCellIndex, gx: number, gy: number): number {
  const lx = gx - index.minGx;
  const ly = gy - index.minGy;
  // NaN もここで弾く（比較が false になるため否定形で書く）
  if (!(lx >= 0 && lx < index.spanX && ly >= 0 && ly < index.spanY)) return index.spanX * index.spanY;
  return ly * index.spanX + lx;
}
