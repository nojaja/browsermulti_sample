import {
  TERRAIN_CELL_METERS,
  TERRAIN_CELLS_PER_CHUNK,
  type TerrainCell,
} from '../schema/mapSchema';

/**
 * 25m 地形グリッドの標高・傾斜・崖境界を評価する
 * @param cells 地形セル配列（行優先）
 * @param chunksX ワールド X 方向のチャンク数
 * @param worldX ワールド X 座標 (m)
 * @param worldY ワールド Y 座標 (m)
 * @returns 標高 Z (m)、勾配 (rad)、崖境界フラグ
 */
export function evaluateTerrainElevation(
  cells: TerrainCell[],
  chunksX: number,
  worldX: number,
  worldY: number,
): { z: number; slopeRadians: number; isCliffEdge: boolean } {
  const cols = chunksX * TERRAIN_CELLS_PER_CHUNK;
  if (cols <= 0 || cells.length === 0) {
    throw new Error('evaluateTerrainElevation: invalid terrain grid');
  }
  const rows = Math.floor(cells.length / cols);
  const gx = Math.max(0, Math.min(cols - 1e-6, worldX / TERRAIN_CELL_METERS));
  const gy = Math.max(0, Math.min(rows - 1e-6, worldY / TERRAIN_CELL_METERS));

  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  const u = gx - ix;
  const v = gy - iy;

  const idx = (x: number, y: number) =>
    Math.min(rows - 1, Math.max(0, y)) * cols + Math.min(cols - 1, Math.max(0, x));

  const c00 = cells[idx(ix, iy)];
  const c10 = cells[idx(ix + 1, iy)];
  const c01 = cells[idx(ix, iy + 1)];
  const c11 = cells[idx(ix + 1, iy + 1)];

  const zEast = c00.slopeEast ? c10.z : c00.z;
  const zSouth = c00.slopeSouth ? c01.z : c00.z;
  const zSE = c00.slopeEast && c00.slopeSouth ? c11.z : c00.z;

  const zTop = c00.z * (1 - u) + zEast * u;
  const zBot = zSouth * (1 - u) + zSE * u;
  const z = zTop * (1 - v) + zBot * v;

  const dzDx = (zEast - c00.z) / TERRAIN_CELL_METERS;
  const dzDy = (zSouth - c00.z) / TERRAIN_CELL_METERS;
  const slopeRadians = Math.atan(Math.hypot(dzDx, dzDy));
  const isCliffEdge = !c00.slopeEast || !c00.slopeSouth;

  return { z, slopeRadians, isCliffEdge };
}
