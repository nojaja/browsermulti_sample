import {
  type MapProject,
  TERRAIN_CELL_METERS,
  TERRAIN_CELLS_PER_CHUNK,
  type TerrainCell,
} from '../schema/mapSchema';

/**
 * 指定チャンクの 25m 地形グリッド（スロープ補間＋崖スカート）の 3D 頂点配列を生成する
 */
export function buildTerrainChunkMeshVertices(project: MapProject, cx: number, cy: number): Float32Array {
  const cols = project.chunksX * TERRAIN_CELLS_PER_CHUNK;
  const rows = project.chunksY * TERRAIN_CELLS_PER_CHUNK;
  const verts: number[] = [];
  const baseRx = cx * TERRAIN_CELLS_PER_CHUNK;
  const baseRy = cy * TERRAIN_CELLS_PER_CHUNK;

  const getZ = (rx: number, ry: number): number => {
    const crx = Math.max(0, Math.min(cols - 1, rx));
    const cry = Math.max(0, Math.min(rows - 1, ry));
    return project.terrainCells[cry * cols + crx]?.z ?? 0;
  };

  for (let dy = 0; dy < TERRAIN_CELLS_PER_CHUNK; dy++) {
    for (let dx = 0; dx < TERRAIN_CELLS_PER_CHUNK; dx++) {
      const rx = baseRx + dx;
      const ry = baseRy + dy;
      if (rx >= cols || ry >= rows) continue;
      const cell = project.terrainCells[ry * cols + rx];
      const z00 = cell?.z ?? 0;
      const z10 = cell?.slopeEast ? getZ(rx + 1, ry) : z00;
      const z01 = cell?.slopeSouth ? getZ(rx, ry + 1) : z00;
      const z11 = cell?.slopeEast && cell?.slopeSouth ? getZ(rx + 1, ry + 1) : z00;

      const x0 = rx * TERRAIN_CELL_METERS;
      const x1 = (rx + 1) * TERRAIN_CELL_METERS;
      const y0 = ry * TERRAIN_CELL_METERS;
      const y1 = (ry + 1) * TERRAIN_CELL_METERS;

      verts.push(x0, z00, y0, x1, z10, y0, x1, z11, y1);
      verts.push(x0, z00, y0, x1, z11, y1, x0, z01, y1);

      if (cell && !cell.slopeEast) {
        const ez = getZ(rx + 1, ry);
        if (Math.abs(ez - z00) > 0.05) {
          verts.push(x1, z00, y0, x1, ez, y0, x1, ez, y1);
          verts.push(x1, z00, y0, x1, ez, y1, x1, z00, y1);
        }
      }
      if (cell && !cell.slopeSouth) {
        const sz = getZ(rx, ry + 1);
        if (Math.abs(sz - z00) > 0.05) {
          verts.push(x0, z00, y1, x1, z00, y1, x1, sz, y1);
          verts.push(x0, z00, y1, x1, sz, y1, x0, sz, y1);
        }
      }
    }
  }
  return new Float32Array(verts);
}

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
