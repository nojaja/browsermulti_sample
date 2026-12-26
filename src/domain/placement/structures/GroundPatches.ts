/**
 * 地面に重ねる三角形（道路脇の斜面）を、下の地面と同じ種別と色で塗り分ける（terrain_elevation_and_road_draping §6.5）
 */
import { cellSpan } from '../../math/cellGrid';
import { type MeshVertex, cutByConvex, pushFan } from '../../math/meshCut';
import { type MapProject, PLACEMENT_BLOCK_METERS } from '../../schema/mapSchema';
import { GROUND_CELL_HALF, type GroundCell } from '../dualGridGround';
import { isForestTile } from '../forestCanopy';
import { MixedCells } from './GroundEdges';
import { parkGroundColor } from './OpenBlocks';
import type { SurfaceKind } from './StructureTypes';
import { smoothPlazaColor } from './SurfacePads';

/** 1 つのセルに収まる、塗り方のそろった三角形 */
export interface GroundPatch {
  /** 頂点（x, 高さ, y を 3 頂点ずつ） */
  vertices: number[];
  /** 公園とほかの種別が混ざるセル（中を境の形で塗り分ける。混ざらなければ null） */
  cell: GroundCell | null;
  /** 混ざらないセルで、公園なら true */
  isPark: boolean;
  parkColorHex: number;
  plazaColorHex: number;
}

/** 面積の無い切れ端とみなす、外積の大きさ [m²] */
const MIN_CROSS = 1e-6;

/**
 * 三角形の並びから、面積の無い切れ端を除く
 * @param vertices 頂点の並び
 * @returns 残した頂点の並び
 */
function withoutSlivers(vertices: number[]): number[] {
  return vertices.filter((_value, i) => {
    const t = i - (i % 9);
    const [ux, uy] = [vertices[t + 3] - vertices[t], vertices[t + 5] - vertices[t + 2]];
    const [vx, vy] = [vertices[t + 6] - vertices[t], vertices[t + 8] - vertices[t + 2]];
    return Math.abs(ux * vy - uy * vx) > MIN_CROSS;
  });
}

/**
 * 三角形を、表示格子のセルごとに分ける
 * @param triangle 三角形
 * @returns セルに収まる三角形の並び
 */
function splitByCell(triangle: readonly MeshVertex[]): number[][] {
  const [xs, ys] = [triangle.map((v) => v[0]), triangle.map((v) => v[2])];
  const [columns, rows] = [xs, ys].map((values) =>
    cellSpan(Math.min(...values) - GROUND_CELL_HALF, Math.max(...values) - GROUND_CELL_HALF, PLACEMENT_BLOCK_METERS),
  );
  if (columns.length === 1 && rows.length === 1) return [triangle.flat()];
  return rows.flatMap((gy) =>
    columns.map((gx) => {
      const [x0, y0] = [gx, gy].map((g) => g * PLACEMENT_BLOCK_METERS + GROUND_CELL_HALF);
      const [x1, y1] = [x0 + PLACEMENT_BLOCK_METERS, y0 + PLACEMENT_BLOCK_METERS];
      const out: number[] = [];
      const { inside } = cutByConvex(triangle, [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ]);
      pushFan(inside, out);
      return withoutSlivers(out);
    }),
  );
}

/**
 * 三角形を下の地面と同じに塗り分ける処理を用意する（調べたセルは覚えておき、三角形の間で使い回す）
 * @param project マッププロジェクト
 * @param grid 地表の種別
 * @returns 三角形 1 枚（x, 高さ, y を 3 頂点）を塗り分ける処理
 */
export function paintGroundTriangle(
  project: MapProject,
  grid: SurfaceKind[][],
): (triangle: ArrayLike<number>) => GroundPatch[] {
  const cells = new MixedCells(project, grid);
  const { seed } = project.spec;
  /**
   * セルに収まる三角形の塗り方
   * @param vertices 三角形の並び
   * @returns 塗り方
   */
  const patchOf = (vertices: number[]): GroundPatch => {
    const x = (vertices[0] + vertices[3] + vertices[6]) / 3;
    const y = (vertices[2] + vertices[5] + vertices[8]) / 3;
    const mixed = cells.at(x, y);
    const [gx, gy] = [x, y].map((v) => Math.floor(v / PLACEMENT_BLOCK_METERS));
    const forest = mixed?.forest ?? isForestTile(project, gx, gy);
    return {
      vertices,
      cell: mixed?.parkMask
        ? { cellX: mixed.cellX, cellY: mixed.cellY, parkMask: mixed.parkMask, waterMask: mixed.waterMask }
        : null,
      isPark: !mixed && cells.kindAt(x, y) === 'park',
      parkColorHex: parkGroundColor(x, y, seed, forest),
      plazaColorHex: smoothPlazaColor(x, y, seed),
    };
  };
  return (t) =>
    splitByCell([
      [t[0], t[1], t[2]],
      [t[3], t[4], t[5]],
      [t[6], t[7], t[8]],
    ])
      .filter((vertices) => vertices.length > 0)
      .map(patchOf);
}
