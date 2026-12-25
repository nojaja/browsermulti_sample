/**
 * チャンク・タイル・標高の範囲選択と塗りつぶし
 */
import type { TerrainCell } from '../../domain/schema/mapSchema';
import type { GridRange, SelectedItemDetail } from './LayerTypes';

export type ElevationPatch = {
  z?: number;
  slopeNorth?: boolean;
  slopeEast?: boolean;
  slopeSouth?: boolean;
  slopeWest?: boolean;
};

/**
 * 処理名: グリッド範囲のクランプ
 * @param a0 一端の X
 * @param b0 一端の Y
 * @param a1 他端の X
 * @param b1 他端の Y
 * @param cols グリッド列数
 * @param rows グリッド行数
 * @returns 正規化してグリッド内へ収めた範囲（グリッド外のみの場合は min > max）
 */
export function clampGridRange(a0: number, b0: number, a1: number, b1: number, cols: number, rows: number): GridRange {
  return {
    minX: Math.max(0, Math.min(a0, a1)),
    maxX: Math.min(cols - 1, Math.max(a0, a1)),
    minY: Math.max(0, Math.min(b0, b1)),
    maxY: Math.min(rows - 1, Math.max(b0, b1)),
  };
}

/**
 * 処理名: 範囲内判定
 * @param r 範囲
 * @param x 列
 * @param y 行
 * @returns 範囲内（両端を含む）の場合は true
 */
export function inGridRange(r: GridRange, x: number, y: number): boolean {
  return x >= r.minX && x <= r.maxX && y >= r.minY && y <= r.maxY;
}

/**
 * 処理名: 範囲内地形の共通値集計
 *
 * 処理概要:
 * 範囲内の地形セルで標高・東傾斜・南傾斜がそれぞれ全セル一致すればその値、異なれば null を返す
 *
 * 実装理由:
 * 範囲選択時のプロパティパネルに「混在」を表示するため
 * @param cells 地形セル配列
 * @param cols 列数
 * @param r 範囲
 * @returns 各属性の共通値（混在は null）
 */
export function summarizeTerrainRange(
  cells: TerrainCell[],
  cols: number,
  r: GridRange,
): {
  commonZ: number | null;
  commonSlopeNorth: boolean | null;
  commonSlopeEast: boolean | null;
  commonSlopeSouth: boolean | null;
  commonSlopeWest: boolean | null;
} {
  const inRange = cells.filter((_, idx) => inGridRange(r, idx % cols, Math.floor(idx / cols)));
  const first = cells[r.minY * cols + r.minX];
  const firstZ = first?.z ?? 0;
  const firstNorth = first?.slopeNorth ?? true;
  const firstEast = first?.slopeEast ?? true;
  const firstSouth = first?.slopeSouth ?? true;
  const firstWest = first?.slopeWest ?? true;
  return {
    commonZ: inRange.every((c) => c.z === firstZ) ? firstZ : null,
    commonSlopeNorth: inRange.every((c) => (c.slopeNorth ?? true) === firstNorth) ? firstNorth : null,
    commonSlopeEast: inRange.every((c) => c.slopeEast === firstEast) ? firstEast : null,
    commonSlopeSouth: inRange.every((c) => c.slopeSouth === firstSouth) ? firstSouth : null,
    commonSlopeWest: inRange.every((c) => (c.slopeWest ?? true) === firstWest) ? firstWest : null,
  };
}

/**
 * 処理名: 地形セルへのパッチ適用
 * @param c 元セル
 * @param z 新しい標高（未指定なら維持）
 * @param patch 傾斜フラグの変更
 * @returns 更新後セル
 */
export function patchTerrainCell(c: TerrainCell, z: number | undefined, patch: ElevationPatch): TerrainCell {
  return {
    z: z ?? c.z,
    slopeNorth: patch.slopeNorth ?? c.slopeNorth ?? true,
    slopeEast: patch.slopeEast ?? c.slopeEast,
    slopeSouth: patch.slopeSouth ?? c.slopeSouth,
    slopeWest: patch.slopeWest ?? c.slopeWest ?? true,
  };
}

type TileSelection = Extract<SelectedItemDetail, { kind: 'tile_cell' | 'tile_range' }>;

type ElevationSelection = Extract<SelectedItemDetail, { kind: 'elevation_cell' | 'elevation_range' }>;

/**
 * 処理名: 選択中ブロック範囲の取得
 * @param sel タイルセル・範囲の選択アイテム
 * @returns ブロック範囲
 */
export function selectedBlockRange(sel: TileSelection): GridRange {
  if (sel.kind === 'tile_cell') return { minX: sel.bx, maxX: sel.bx, minY: sel.by, maxY: sel.by };
  return { minX: sel.minBx, maxX: sel.maxBx, minY: sel.minBy, maxY: sel.maxBy };
}

/**
 * 処理名: 選択中地形セル範囲の取得
 * @param sel 地形セル・範囲の選択アイテム
 * @returns 地形セル範囲
 */
export function selectedCellRange(sel: ElevationSelection): GridRange {
  if (sel.kind === 'elevation_cell') return { minX: sel.rx, maxX: sel.rx, minY: sel.ry, maxY: sel.ry };
  return { minX: sel.minRx, maxX: sel.maxRx, minY: sel.minRy, maxY: sel.maxRy };
}

/**
 * 処理名: 地形選択表示の更新
 * @param sel 地形セル・範囲の選択アイテム
 * @param z 適用した標高（未指定なら維持）
 * @param patch 適用した傾斜フラグ
 * @returns 更新後の選択アイテム
 */
export function patchElevationSelection(
  sel: ElevationSelection,
  z: number | undefined,
  patch: ElevationPatch,
): SelectedItemDetail {
  if (sel.kind === 'elevation_cell') return { ...sel, ...patchTerrainCell(sel, z, patch) };
  return {
    ...sel,
    commonZ: z ?? sel.commonZ,
    commonSlopeNorth: patch.slopeNorth ?? sel.commonSlopeNorth,
    commonSlopeEast: patch.slopeEast ?? sel.commonSlopeEast,
    commonSlopeSouth: patch.slopeSouth ?? sel.commonSlopeSouth,
    commonSlopeWest: patch.slopeWest ?? sel.commonSlopeWest,
  };
}

/**
 * 処理名: マス目の塗りつぶし
 *
 * 処理概要:
 * 起点から 4 近傍で同じ値が続く領域を新しい値で塗る
 *
 * 実装理由:
 * タイル層・チャンク層の「塗りつぶし」ブラシで、領域単位の変更を 1 操作で行うため
 * @param cells 塗りつぶし対象（直接更新する）
 * @param start 起点 [列, 行]
 * @param size グリッドの [列数, 行数]
 * @param dst 新しい値
 * @param unset 塗られていないマスの値
 * @returns 塗ったマスの数
 */
export function floodFillGrid(
  cells: Record<string, string>,
  start: [number, number],
  size: [number, number],
  dst: string,
  unset: string,
): number {
  const src = cells[start.join()] ?? unset;
  // まだ塗っていない、起点と同じ値のマス。塗ったものから抜けるので、必ず終わる
  const remaining = new Set<string>();
  for (let y = 0; y < size[1]; y++) {
    for (let x = 0; x < size[0]; x++) {
      if ((cells[`${x},${y}`] ?? unset) === src) remaining.add(`${x},${y}`);
    }
  }
  remaining.delete(start.join());
  const filled = [start];
  // 塗るマスは、多くてもマップの全マス
  for (const i of Array(size[0] * size[1]).keys()) {
    if (i >= filled.length) break;
    const [x, y] = filled[i];
    cells[`${x},${y}`] = dst;
    const neighbors: Array<[number, number]> = [
      [x - 1, y],
      [x + 1, y],
      [x, y - 1],
      [x, y + 1],
    ];
    filled.push(...neighbors.filter((n) => remaining.delete(n.join())));
  }
  return filled.length;
}
