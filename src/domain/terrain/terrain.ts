import { type MapProject, TERRAIN_CELL_METERS, TERRAIN_CELLS_PER_CHUNK, type TerrainCell } from '../schema/mapSchema';
import { cutRivers } from '../water/riverCutout';
import { getRiverNetwork } from '../water/riverNetwork';
import { buildTerrainSurface, SUB_CELL_METERS, TERRAIN_SUBDIVISIONS, type TerrainSurface } from './terrainSurface';

/** 地面を覆うもの（road/groundFootprint の一部） */
export interface GroundCover {
  /**
   * 覆う面より上に出た地面を切り取る
   * @param verts 地面の三角形
   * @param keepFloor 切り取った所に、面のすぐ下まで下げた地面を残すか
   * @returns 切り取った三角形
   */
  cut(verts: number[], keepFloor: boolean): number[];
}

/** 擁壁スカートを立てる標高の食い違い（m, terrain_elevation_and_road_draping_spec §4.2） */
const SKIRT_EPS = 0.05;

/**
 * 崖の高さ差に対する周囲 1 タイル分（TERRAIN_CELL_METERS）の法面張り出し幅 (m)
 * @param dz 標高差 (m)
 * @returns 水平張り出し幅 (m)
 */
function cliffBatterRun(dz: number): number {
  return dz > SKIRT_EPS ? TERRAIN_CELL_METERS : 0;
}

/**
 * 道路帯なしの地形表面（地形セルが空なら標高 0 の平坦な地面）
 * @param project マッププロジェクト
 * @returns 地形表面
 */
function defaultSurface(project: MapProject): TerrainSurface {
  const { chunksX, chunksY } = project.spec;
  if (project.terrainCells.length > 0) return buildTerrainSurface({ cells: project.terrainCells, chunksX });
  const total = chunksX * chunksY * TERRAIN_CELLS_PER_CHUNK * TERRAIN_CELLS_PER_CHUNK;
  const cells = Array.from({ length: total }, (): TerrainCell => ({ z: 0, slopeEast: true, slopeSouth: true }));
  return buildTerrainSurface({ cells, chunksX });
}

/**
 * 東辺に斜度 20 度の法面スカート（低い側へ張り出した 2 三角形）を追加する
 * @param surface 地形表面
 * @param sx サブ区画の列
 * @param sy サブ区画の行
 * @param ne 西側北東標高
 * @param se 西側南東標高
 * @param verts 出力先
 */
function pushEastSkirt(surface: TerrainSurface, sx: number, sy: number, ne: number, se: number, verts: number[]): void {
  if (sx + 1 >= surface.cols * TERRAIN_SUBDIVISIONS) return;
  const [enw, , esw] = surface.subQuadCorners(sx + 1, sy);
  if (Math.abs(ne - enw) <= SKIRT_EPS && Math.abs(se - esw) <= SKIRT_EPS) return;
  const s = SUB_CELL_METERS;
  const x1 = (sx + 1) * s;
  const y0 = sy * s;
  const y1 = y0 + s;
  const xNe = x1 - cliffBatterRun(enw - ne);
  const xEnw = x1 + cliffBatterRun(ne - enw);
  const xSe = x1 - cliffBatterRun(esw - se);
  const xEsw = x1 + cliffBatterRun(se - esw);
  verts.push(xNe, ne, y0, xEnw, enw, y0, xEsw, esw, y1, xNe, ne, y0, xEsw, esw, y1, xSe, se, y1);
}

/**
 * 南辺に斜度 20 度の法面スカート（低い側へ張り出した 2 三角形）を追加する
 * @param surface 地形表面
 * @param sx サブ区画の列
 * @param sy サブ区画の行
 * @param sw 北側南西標高
 * @param se 北側南東標高
 * @param verts 出力先
 */
function pushSouthSkirt(
  surface: TerrainSurface,
  sx: number,
  sy: number,
  sw: number,
  se: number,
  verts: number[],
): void {
  if (sy + 1 >= surface.rows * TERRAIN_SUBDIVISIONS) return;
  const [snw, sne] = surface.subQuadCorners(sx, sy + 1);
  if (Math.abs(sw - snw) <= SKIRT_EPS && Math.abs(se - sne) <= SKIRT_EPS) return;
  const s = SUB_CELL_METERS;
  const x0 = sx * s;
  const x1 = x0 + s;
  const y1 = (sy + 1) * s;
  const ySw = y1 - cliffBatterRun(snw - sw);
  const ySnw = y1 + cliffBatterRun(sw - snw);
  const ySe = y1 - cliffBatterRun(sne - se);
  const ySne = y1 + cliffBatterRun(se - sne);
  verts.push(x0, sw, ySw, x1, se, ySe, x1, sne, ySne, x0, sw, ySw, x1, sne, ySne, x0, snw, ySnw);
}

/**
 * サブ区画の東辺・南辺で、隣のサブ区画と標高が食い違えば斜度 20 度の法面スカートを積む（西・北辺は隣が受け持つ）
 * @param surface 地形表面
 * @param sx サブ区画の列
 * @param sy サブ区画の行
 * @param corners このサブ区画の四隅 [北西, 北東, 南西, 南東]
 * @param verts 出力先
 * @param sides 調べる辺（east = 東辺のみ、south = 南辺のみ、both = 両方）
 */
function pushSkirts(
  surface: TerrainSurface,
  sx: number,
  sy: number,
  corners: number[],
  verts: number[],
  sides: 'east' | 'south' | 'both',
): void {
  const [, ne, sw, se] = corners;
  if (sides !== 'south') pushEastSkirt(surface, sx, sy, ne, se, verts);
  if (sides !== 'east') pushSouthSkirt(surface, sx, sy, sw, se, verts);
}

/**
 * 平面のセルを 2 三角形にまとめて積み、隣と食い違うセル外周（東列・南行のサブ区画の辺）にだけスカートを立てる
 * （平面なのでサブ区画の三角形と同じ面になり、セル内部の辺では食い違わない）
 * @param surface 地形表面
 * @param rx セル列
 * @param ry セル行
 * @param verts 出力先
 */
function pushPlanarCell(surface: TerrainSurface, rx: number, ry: number, verts: number[]): void {
  const n = TERRAIN_SUBDIVISIONS;
  const sx0 = rx * n;
  const sy0 = ry * n;
  const nw = surface.subQuadCorners(sx0, sy0)[0];
  const ne = surface.subQuadCorners(sx0 + n - 1, sy0)[1];
  const sw = surface.subQuadCorners(sx0, sy0 + n - 1)[2];
  const se = surface.subQuadCorners(sx0 + n - 1, sy0 + n - 1)[3];
  const x0 = rx * TERRAIN_CELL_METERS;
  const y0 = ry * TERRAIN_CELL_METERS;
  const s = TERRAIN_CELL_METERS;
  verts.push(x0, nw, y0, x0 + s, ne, y0, x0 + s, se, y0 + s, x0, nw, y0, x0 + s, se, y0 + s, x0, sw, y0 + s);
  for (let k = 0; k < n; k++) {
    pushSkirts(surface, sx0 + n - 1, sy0 + k, surface.subQuadCorners(sx0 + n - 1, sy0 + k), verts, 'east');
    pushSkirts(surface, sx0 + k, sy0 + n - 1, surface.subQuadCorners(sx0 + k, sy0 + n - 1), verts, 'south');
  }
}

/**
 * ねじれのあるセル（またはスロープ化区画を含むセル）をサブ区画ごとに 2 三角形で積み、スカートを立てる
 * @param surface 地形表面
 * @param rx セル列
 * @param ry セル行
 * @param verts 出力先
 */
function pushSubdividedCell(surface: TerrainSurface, rx: number, ry: number, verts: number[]): void {
  const s = SUB_CELL_METERS;
  for (let sy = ry * TERRAIN_SUBDIVISIONS; sy < (ry + 1) * TERRAIN_SUBDIVISIONS; sy++) {
    for (let sx = rx * TERRAIN_SUBDIVISIONS; sx < (rx + 1) * TERRAIN_SUBDIVISIONS; sx++) {
      const corners = surface.subQuadCorners(sx, sy);
      const [nw, ne, sw, se] = corners;
      const x0 = sx * s;
      const y0 = sy * s;
      verts.push(x0, nw, y0, x0 + s, ne, y0, x0 + s, se, y0 + s, x0, nw, y0, x0 + s, se, y0 + s, x0, sw, y0 + s);
      pushSkirts(surface, sx, sy, corners, verts, 'both');
    }
  }
}

/**
 * 指定チャンクの地形メッシュの 3D 頂点配列（[x, 高さ, y] の三角形列）を生成する
 * （terrain_elevation_and_road_draping_spec §4）。
 * セルを 6.25m のサブ格子に分け、各サブ区画の四隅に双線形の標高を与えて北西-南東の対角線で 2 三角形にする（平面のセルは 2 三角形にまとめる）。
 * 川の帯は切り抜く（river_and_bridge §4）。
 * 隣り合うサブ区画の共有辺で標高が食い違う箇所（崖・フラグ混在のコーナー・崖のスロープ化の境目）には垂直のスカートを立てる。
 * @param project マッププロジェクト
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param surface 地形表面（省略時は道路帯なし = 崖のスロープ化なしで構築する。地形セルが空なら平坦な地面）
 * @param cover 道路が覆う範囲（その上に出る地面を、路面のすぐ下まで下げる。§6.5）
 * @returns 頂点配列
 */
export function buildTerrainChunkMeshVertices(
  project: MapProject,
  cx: number,
  cy: number,
  surface: TerrainSurface = defaultSurface(project),
  cover?: GroundCover,
): Float32Array {
  const verts: number[] = [];
  const ryEnd = Math.min(surface.rows, (cy + 1) * TERRAIN_CELLS_PER_CHUNK);
  const rxEnd = Math.min(surface.cols, (cx + 1) * TERRAIN_CELLS_PER_CHUNK);
  for (let ry = cy * TERRAIN_CELLS_PER_CHUNK; ry < ryEnd; ry++) {
    for (let rx = cx * TERRAIN_CELLS_PER_CHUNK; rx < rxEnd; rx++) {
      if (surface.isPlanarCell(rx, ry)) pushPlanarCell(surface, rx, ry, verts);
      else pushSubdividedCell(surface, rx, ry, verts);
    }
  }
  const land = cutRivers(verts, getRiverNetwork(project.nodes, project.edges));
  return new Float32Array(cover ? cover.cut(land, true) : land);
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

  /**
   * 範囲外は端のセルへ寄せたセル番号
   * @param x セル列
   * @param y セル行
   * @returns セル番号
   */
  const idx = (x: number, y: number) => Math.min(rows - 1, Math.max(0, y)) * cols + Math.min(cols - 1, Math.max(0, x));

  const c00 = cells[idx(ix, iy)];
  const c10 = cells[idx(ix + 1, iy)];
  const c01 = cells[idx(ix, iy + 1)];
  const c11 = cells[idx(ix + 1, iy + 1)];

  const eastOk = c00.slopeEast && (c10.slopeWest ?? true);
  const southOk = c00.slopeSouth && (c01.slopeNorth ?? true);
  const zEast = eastOk ? c10.z : c00.z;
  const zSouth = southOk ? c01.z : c00.z;
  const zSE = eastOk && southOk ? c11.z : c00.z;

  const zTop = c00.z * (1 - u) + zEast * u;
  const zBot = zSouth * (1 - u) + zSE * u;
  const z = zTop * (1 - v) + zBot * v;

  const dzDx = (zEast - c00.z) / TERRAIN_CELL_METERS;
  const dzDy = (zSouth - c00.z) / TERRAIN_CELL_METERS;
  const slopeRadians = Math.atan(Math.hypot(dzDx, dzDy));
  const isCliffEdge = !eastOk || !southOk;

  return { z, slopeRadians, isCliffEdge };
}
