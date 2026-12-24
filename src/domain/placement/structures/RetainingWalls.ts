/**
 * 地形の段差に立てる擁壁
 */
import {
  type MapProject,
  type RetainingWallDescriptor,
  TERRAIN_CELLS_PER_CHUNK,
  TERRAIN_CELL_METERS,
} from '../../schema/mapSchema';
import { TERRAIN_SUBDIVISIONS, type TerrainSurface } from '../../terrain/terrainSurface';

/** 擁壁を立てる最小の段差 [m] */
const MIN_WALL_STEP = 0.5;
/** 地形の細分割 1 つの長さ [m] */
const SUB_STEP = TERRAIN_CELL_METERS / TERRAIN_SUBDIVISIONS;

/** 隣り合う 2 つの地形セルの境界 */
interface CellBoundary {
  /** 境界が南北に伸びるか（東西に並ぶセルの境界） */
  isVertical: boolean;
  /** 手前のセルの、境界をまたぐ向きの番号 */
  across: number;
  /** 手前のセルの、境界に沿う向きの番号 */
  along: number;
  /** 手前のセルの標高 */
  z: number;
  /** 先のセルの標高 */
  nextZ: number;
}

/**
 * 境界の手前か先の細分割がスロープかを返す
 * @param surface 地形表面
 * @param isVertical 境界が南北に伸びるか
 * @param nextSub 境界の先の細分割の番号
 * @param sub 境界に沿う向きの細分割の番号
 * @returns スロープに接していれば true
 */
function touchesRamp(surface: TerrainSurface, isVertical: boolean, nextSub: number, sub: number): boolean {
  return [nextSub - 1, nextSub].some((n) => (isVertical ? surface.isRamp(n, sub) : surface.isRamp(sub, n)));
}

/**
 * セルの境界に沿って、スロープになっていない所へ擁壁を立てる
 * @param walls 擁壁の出力先
 * @param surface 地形表面
 * @param boundary セルの境界
 */
function pushBoundaryWalls(walls: RetainingWallDescriptor[], surface: TerrainSurface, boundary: CellBoundary): void {
  const { isVertical, across, along, z, nextZ } = boundary;
  if (Math.abs(z - nextZ) < MIN_WALL_STEP) return;
  const edge = (across + 1) * TERRAIN_CELL_METERS;
  const nextSub = (across + 1) * TERRAIN_SUBDIVISIONS;
  // 擁壁は低い側へ裾を広げる
  const batter = Math.sign(z - nextZ) * TERRAIN_CELL_METERS;
  const heights = { zBottom: Math.min(z, nextZ), zTop: Math.max(z, nextZ) };
  for (let i = 0; i < TERRAIN_SUBDIVISIONS; i++) {
    const sub = along * TERRAIN_SUBDIVISIONS + i;
    if (touchesRamp(surface, isVertical, nextSub, sub)) continue;
    const from = along * TERRAIN_CELL_METERS + i * SUB_STEP;
    const to = along * TERRAIN_CELL_METERS + (i + 1) * SUB_STEP;
    if (isVertical) {
      walls.push({ x0: edge, y0: from, x1: edge, y1: to, ...heights, batterX: batter, batterY: 0 });
    } else {
      walls.push({ x0: from, y0: edge, x1: to, y1: edge, ...heights, batterX: 0, batterY: batter });
    }
  }
}

/**
 * 25m 地形セルの非スロープ急段差境界から擁壁記述子を生成する
 * @param project マッププロジェクト
 * @param surface 地形表面
 * @returns 擁壁記述子配列
 */
export function collectRetainingWalls(
  project: MapProject,
  surface: TerrainSurface | undefined,
): RetainingWallDescriptor[] {
  const walls: RetainingWallDescriptor[] = [];
  if (!surface) return walls;
  const cols = project.spec.chunksX * TERRAIN_CELLS_PER_CHUNK;
  for (const [i, cell] of project.terrainCells.entries()) {
    const [cx, cy] = [i % cols, Math.floor(i / cols)];
    const { z } = cell;
    if (cx + 1 < cols && !cell.slopeEast) {
      const nextZ = project.terrainCells[i + 1].z;
      pushBoundaryWalls(walls, surface, { isVertical: true, across: cx, along: cy, z, nextZ });
    }
    const below = project.terrainCells[i + cols];
    if (below && !cell.slopeSouth) {
      pushBoundaryWalls(walls, surface, { isVertical: false, across: cy, along: cx, z, nextZ: below.z });
    }
  }
  return walls;
}
