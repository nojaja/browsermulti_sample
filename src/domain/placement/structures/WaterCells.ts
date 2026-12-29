/**
 * 水域の表示格子（Dual-Grid）
 */
import { CHUNK_METERS, type MapProject, PLACEMENT_BLOCK_METERS } from '../../schema/mapSchema';
import type { TerrainSurface } from '../../terrain/terrainSurface';
import { computeDualGridMask } from '../dualGridWater';
import { WATER_SURFACE_OFFSET } from './OpenBlocks';
import type { DualWaterCellDescriptor, SurfaceKind } from './StructureTypes';
import { TILE_SURFACE_OFFSET, smoothGreenColor, smoothPlazaColor, terrainMeshHeight } from './SurfacePads';

/**
 * マップ全体の格子から地表種別を参照する（マップ外は最寄りの端のブロック。端まで続く水域に偽の岸を作らない）
 * @param grid マップ全体の地表種別 [gy][gx]
 * @param gx グローバルブロック X
 * @param gy グローバルブロック Y
 * @returns 地表種別
 */
export function sampleSurfaceGrid(grid: SurfaceKind[][], gx: number, gy: number): SurfaceKind {
  const y = Math.max(0, Math.min(grid.length - 1, gy));
  const row = grid[y];
  return row[Math.max(0, Math.min(row.length - 1, gx))];
}

/**
 * 地表種別ごとの地面色（Dual-Grid の岸・陸側の塗り用。パッドと同じ空間ノイズ色）
 * @param kind 地表種別
 * @param wx ワールド X
 * @param wy ワールド Y
 * @param seed シード値
 * @returns 16 進カラー
 */
function surfaceGroundColor(kind: SurfaceKind, wx: number, wy: number, seed: number): number {
  return kind === 'plaza' ? smoothPlazaColor(wx, wy, seed) : smoothGreenColor(wx, wy, seed);
}

/**
 * Dual-Grid 表示格子の 1 セル分を判定し、水を含むセルなら記述子を返す
 * @param project マッププロジェクト
 * @param surface 地形表面
 * @param grid マップ全体の地表種別
 * @param dx 表示格子 X（セルの隅 = グローバルブロック dx, dx+1）
 * @param dy 表示格子 Y
 * @returns セル記述子（水を含まなければ null）
 */
function buildDualWaterCellAt(
  project: MapProject,
  surface: TerrainSurface | undefined,
  grid: SurfaceKind[][],
  dx: number,
  dy: number,
): DualWaterCellDescriptor | null {
  const nw = sampleSurfaceGrid(grid, dx, dy);
  const ne = sampleSurfaceGrid(grid, dx + 1, dy);
  const sw = sampleSurfaceGrid(grid, dx, dy + 1);
  const se = sampleSurfaceGrid(grid, dx + 1, dy + 1);
  const mask = computeDualGridMask(nw === 'water', ne === 'water', sw === 'water', se === 'water');
  if (mask === 0) return null;
  const kinds = [nw, ne, sw, se];

  const B = PLACEMENT_BLOCK_METERS;
  const cellCx = (dx + 1) * B;
  const cellCy = (dy + 1) * B;
  const h = B * 0.5;
  const cornerXY: Array<[number, number]> = [
    [cellCx - h, cellCy - h],
    [cellCx + h, cellCy - h],
    [cellCx - h, cellCy + h],
    [cellCx + h, cellCy + h],
  ];
  const zCorners = cornerXY.map(([x, y]) => terrainMeshHeight(surface, x, y)) as [number, number, number, number];
  const landIdx = kinds.findIndex((k) => k !== 'water');
  const landColorHex =
    landIdx >= 0
      ? surfaceGroundColor(kinds[landIdx], cornerXY[landIdx][0], cornerXY[landIdx][1], project.spec.seed)
      : smoothGreenColor(cellCx, cellCy, project.spec.seed);
  const baseZ = terrainMeshHeight(surface, cellCx, cellCy);
  return {
    cx: cellCx,
    cy: cellCy,
    size: B,
    mask,
    mode: kinds.includes('park') ? 'park_curve' : 'plaza_wall',
    zLand: baseZ + TILE_SURFACE_OFFSET,
    zWater: baseZ + WATER_SURFACE_OFFSET,
    zCorners,
    landColorHex,
  };
}

/**
 * Dual-Grid 方式でマップ全体の水域の表示格子セル（マスク 1〜15）を収集する
 * チャンク単位ではなくマップ全体の格子で判定し、チャンク境界をまたぐ水域も正しく繋ぐ（env_water_grass_and_emergency_vfx_spec §3）。
 * @param project マッププロジェクト
 * @param surface 地形表面
 * @param grid 地表種別の格子
 * @param filter 集めるチャンクのキー（省略時はマップ全体。セルは中心のあるチャンクに属する）
 * @returns 水面セル
 */
export function collectDualWaterCells(
  project: MapProject,
  surface: TerrainSurface | undefined,
  grid: SurfaceKind[][] | null,
  filter?: ReadonlySet<string>,
): DualWaterCellDescriptor[] {
  const cells: DualWaterCellDescriptor[] = [];
  if (!grid) return cells;
  const W = grid[0].length;
  const H = grid.length;
  const blocks = CHUNK_METERS / PLACEMENT_BLOCK_METERS;
  /**
   * 対象でないチャンクの左端の列か（次のチャンクの手前までまとめて飛ばす）
   * @param dx 表示格子 X
   * @param cy チャンク Y
   * @returns 飛ばすなら true
   */
  const isSkipped = (dx: number, cy: number): boolean =>
    filter !== undefined && (dx + 1) % blocks === 0 && !filter.has(`${(dx + 1) / blocks},${cy}`);
  for (let dy = -1; dy < H; dy++) {
    const cy = Math.floor((dy + 1) / blocks);
    for (let dx = -1; dx < W; dx++) {
      if (isSkipped(dx, cy)) {
        dx += blocks - 1;
        continue;
      }
      const cell = buildDualWaterCellAt(project, surface, grid, dx, dy);
      if (cell) cells.push(cell);
    }
  }
  return cells;
}
