import { buildDenseCellIndex, type CellRange, type DenseCellIndex, denseCellAt } from '../math/denseCellIndex';

/**
 * 路面三角形の空間格子（CSR 形式の型付き配列）。
 * 接地高さの問い合わせはゲーム中 1 ティックに数千回呼ばれるため、
 * セル → 三角形一覧を Map と配列の組ではなく連続した Int32Array で持ち、
 * 三角形ごとの重心座標の係数を Float64Array に事前計算しておく。
 * 係数は元の頂点（Float32Array）から問い合わせ時と同じ式・同じ順序で求めるため、結果はビット単位で一致する。
 */

/** 三角形の空間格子の一辺 [m] */
export const TRIANGLE_GRID_METERS = 4;
/** 三角形の内外判定の許容誤差（隣接三角形の継ぎ目で抜けないように） */
const EDGE_EPSILON = 1e-6;
/** 退化三角形とみなす行列式の大きさ */
const DEGENERATE_EPSILON = 1e-12;
/** 三角形 1 枚あたりの係数の数（cx, cy, by-cy, cx-bx, cy-ay, ax-cx, 1/d, za, zb, zc） */
const COEF_STRIDE = 10;

/** 路面三角形の空間格子（生成後は読み取り専用） */
export interface TriangleGrid {
  /** セル → 三角形番号の空間インデックス */
  readonly index: DenseCellIndex;
  /** 三角形ごとの係数（COEF_STRIDE 個ずつ） */
  readonly coef: Float64Array;
}

/**
 * 三角形を登録順に受け取り、CSR 形式の空間格子を組み立てる。
 * 同じセル内の三角形は登録順に並ぶ（元の Map 版と同じ走査順）。
 */
export class TriangleGridBuilder {
  private readonly coefs: number[] = [];
  private readonly ranges: CellRange[] = [];

  /**
   * 頂点配列 v の i 番目から始まる三角形（x, 高さ, y を 3 頂点分）を登録する。
   * 面積がほぼ 0 の退化三角形はどの点も含まないため登録しない。
   * @param v 頂点 (x, 高さ, y) の並び
   * @param i 三角形の先頭インデックス
   */
  add(v: Float32Array, i: number): void {
    const ax = v[i];
    const ay = v[i + 2];
    const bx = v[i + 3];
    const by = v[i + 5];
    const cx = v[i + 6];
    const cy = v[i + 8];
    const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(d) < DEGENERATE_EPSILON) return;
    this.coefs.push(cx, cy, by - cy, cx - bx, cy - ay, ax - cx, 1 / d, v[i + 1], v[i + 4], v[i + 7]);
    this.ranges.push({
      gx0: Math.floor(Math.min(ax, bx, cx) / TRIANGLE_GRID_METERS),
      gx1: Math.floor(Math.max(ax, bx, cx) / TRIANGLE_GRID_METERS),
      gy0: Math.floor(Math.min(ay, by, cy) / TRIANGLE_GRID_METERS),
      gy1: Math.floor(Math.max(ay, by, cy) / TRIANGLE_GRID_METERS),
    });
  }

  /**
   * 登録済みの三角形から空間格子を作る
   * @returns 空間格子
   */
  build(): TriangleGrid {
    return { index: buildDenseCellIndex(this.ranges), coef: Float64Array.from(this.coefs) };
  }
}

/**
 * 座標 (x, y) を含むセルの番号（格子の外なら -1）
 * @param grid 空間格子
 * @param x ワールド X
 * @param y ワールド Y
 * @returns セル番号
 */
function cellIndexAt(grid: TriangleGrid, x: number, y: number): number {
  return denseCellAt(grid.index, Math.floor(x / TRIANGLE_GRID_METERS), Math.floor(y / TRIANGLE_GRID_METERS));
}

/**
 * 重心座標の第 1 成分 l1（頂点 A の重み）
 * @param coef 係数配列
 * @param o 三角形の係数の先頭オフセット
 * @param x ワールド X
 * @param y ワールド Y
 * @returns l1
 */
function barycentricL1(coef: Float64Array, o: number, x: number, y: number): number {
  return (coef[o + 2] * (x - coef[o]) + coef[o + 3] * (y - coef[o + 1])) * coef[o + 6];
}

/**
 * 重心座標の第 2 成分 l2（頂点 B の重み）
 * @param coef 係数配列
 * @param o 三角形の係数の先頭オフセット
 * @param x ワールド X
 * @param y ワールド Y
 * @returns l2
 */
function barycentricL2(coef: Float64Array, o: number, x: number, y: number): number {
  return (coef[o + 4] * (x - coef[o]) + coef[o + 5] * (y - coef[o + 1])) * coef[o + 6];
}

/**
 * 三角形 tri の (x, y) での高さ（三角形の外なら NaN）
 * @param coef 係数配列
 * @param tri 三角形番号
 * @param x ワールド X
 * @param y ワールド Y
 * @returns 高さ（外なら NaN）
 */
function triangleHeight(coef: Float64Array, tri: number, x: number, y: number): number {
  const o = tri * COEF_STRIDE;
  const l1 = barycentricL1(coef, o, x, y);
  if (l1 < -EDGE_EPSILON) return Number.NaN;
  const l2 = barycentricL2(coef, o, x, y);
  if (l2 < -EDGE_EPSILON) return Number.NaN;
  const l3 = 1 - l1 - l2;
  if (l3 < -EDGE_EPSILON) return Number.NaN;
  return l1 * coef[o + 7] + l2 * coef[o + 8] + l3 * coef[o + 9];
}

/**
 * 三角形 tri が (x, y) を含むか（許容誤差込み、高さ補間を省略）
 * @param coef 係数配列
 * @param tri 三角形番号
 * @param x ワールド X
 * @param y ワールド Y
 * @returns 含まれる場合 true
 */
function triangleContainsPoint(coef: Float64Array, tri: number, x: number, y: number): boolean {
  const o = tri * COEF_STRIDE;
  const l1 = barycentricL1(coef, o, x, y);
  if (l1 < -EDGE_EPSILON) return false;
  const l2 = barycentricL2(coef, o, x, y);
  return l2 >= -EDGE_EPSILON && 1 - l1 - l2 >= -EDGE_EPSILON;
}

/**
 * (x, y) を含む三角形のうち maxHeight 以下で最も高い面の高さを返す
 * @param grid 空間格子
 * @param x ワールド X
 * @param y ワールド Y
 * @param maxHeight 許容する上限高さ
 * @returns 最大高さ（該当なしなら null）
 */
export function triangleGridHeightAt(grid: TriangleGrid, x: number, y: number, maxHeight = Infinity): number | null {
  const cell = cellIndexAt(grid, x, y);
  if (cell < 0) return null;
  const { cellStart, cellItems } = grid.index;
  const end = cellStart[cell + 1];
  let best: number | null = null;
  for (let k = cellStart[cell]; k < end; k++) {
    const h = triangleHeight(grid.coef, cellItems[k], x, y);
    // NaN（三角形の外）は h <= maxHeight が false になり除外される
    if (h <= maxHeight && (best === null || h > best)) best = h;
  }
  return best;
}

/**
 * (x, y) がいずれかの三角形に含まれるか（早期終了）
 * @param grid 空間格子
 * @param x ワールド X
 * @param y ワールド Y
 * @returns 含まれる場合 true
 */
export function triangleGridContains(grid: TriangleGrid, x: number, y: number): boolean {
  const cell = cellIndexAt(grid, x, y);
  if (cell < 0) return false;
  const { cellStart, cellItems } = grid.index;
  const end = cellStart[cell + 1];
  for (let k = cellStart[cell]; k < end; k++) {
    if (triangleContainsPoint(grid.coef, cellItems[k], x, y)) return true;
  }
  return false;
}
