/**
 * 区画のつながったタイルを 1 棟にまとめる、目印の建物（roppongi_plateau_map §6.2）
 *
 * 敷地はチャンクをまたぐため、駅と同じくマップ全体で先に計画し、チャンクごとの生成へ配る。
 */
import { type Bounds, boundsOverlap, isBeyondSegmentBounds, pointsBounds } from '../../math/bounds';
import { cellSpan } from '../../math/cellGrid';
import { type GridCell, groupAdjacentCells } from '../../math/gridClusters';
import { type FreeGrid, findLargestRectangle } from '../../math/largestRectangle';
import { closestPointOnSegment } from '../../math/scalar';
import { isRailEdge } from '../../rail/railEdge';
import { roadHalfWidth } from '../../road/profiles';
import { getCachedRoadLayout } from '../../road/roadLayout';
import { computeRailBallastHalfWidth } from '../../road/roadNetwork';
import {
  type MapEdge,
  type MapProject,
  PLACEMENT_BLOCKS_PER_CHUNK,
  PLACEMENT_BLOCK_METERS,
  type ZoningArea,
} from '../../schema/mapSchema';
import type { TerrainSurface } from '../../terrain/terrainSurface';
import { isRiverEdge, riverEdgeLine, riverWidthOf } from '../../water/riverNetwork';
import { findTopPriorityArea } from '../placement';
import { createLandmarkDesign, landmarkDesignId } from './buildings/landmarkDesigns';
import { buildingClearanceOf } from './driveInFacilities';
import { placePlazaCells } from './OpenBlocks';
import { computePolygonCenterAndSize } from './PolygonOps';
import { collectRoadSegments, polylineSegments } from './RoadClearance';
import { MAX_BUILDING_HEIGHT, ROOF_COLORS, ROOF_HEIGHTS, hashInt, resolveZoneRole } from './StructureCatalog';
import type {
  ChunkGridContext,
  EnvOutputAccumulator,
  LandmarkChunk,
  LandmarkPlan,
  LatticeTowerDescriptor,
  ProceduralBuildingDescriptor,
  RoadSegmentRef,
  Vec2,
} from './StructureTypes';
import { sampleRectTerrainMinMax } from './SurfacePads';

const B = PLACEMENT_BLOCK_METERS;
const N = PLACEMENT_BLOCKS_PER_CHUNK;
/** 敷地の縁から外形までの余白 [m] */
const LOT_INSET = 0.5;
/** 建てられる短い辺の下限 [m] */
export const LANDMARK_MIN_SIDE = 8;
/** 道路・歩道・線路・川から外形までの余白 [m] */
const CLEARANCE = 2;
/** 鉄塔の高さの既定値 [m]（上限はビルと同じ MAX_BUILDING_HEIGHT） */
const LATTICE_HEIGHT = 120;
/** 1 棟にまとめるタイルの数の上限（広すぎる区画は建てずに報告する） */
const MAX_SITE_TILES = 900;
/** ほかの抽選と重ならないようにする値 */
const LANDMARK_SALT = 0x1a7d;

/** 1 棟にまとめる敷地 */
interface LandmarkSite {
  area: ZoningArea;
  cells: GridCell[];
  bounds: Bounds;
}

/** 外形（中心・大きさ・向き） */
interface LandmarkLot {
  x: number;
  y: number;
  w: number;
  d: number;
  angle: number;
}

/** 計画で使い回すもの */
interface PlanContext {
  project: MapProject;
  surface: TerrainSurface | undefined;
  /** 向きを決める道路 */
  roads: RoadSegmentRef[];
  /** 建物を建てられない範囲 */
  obstacles: RoadSegmentRef[];
}

/**
 * タイルをすべて 1 棟にまとめる区画か
 * @param area 区画
 * @returns 密度が 1 なら true
 */
export function isLandmarkArea(area: ZoningArea): boolean {
  return (area.mergeDensity ?? 0) >= 1;
}

/**
 * 線の、建物を建てられない範囲の半幅
 * @param edge 線
 * @returns 半幅 [m]
 */
function blockedHalfWidth(edge: MapEdge): number {
  if (isRailEdge(edge)) return computeRailBallastHalfWidth(edge.roadProfile);
  return isRiverEdge(edge) ? riverWidthOf(edge) / 2 : roadHalfWidth(edge.roadProfile);
}

/**
 * 建物を建てられない範囲を集める（地上の道路と歩道、高架、線路、川、乗り入れる施設）
 * @param project マッププロジェクト
 * @param roads 地上の道路の線分（歩道と余白を含む）
 * @returns 線分と半幅
 */
function collectObstacles(project: MapProject, roads: readonly RoadSegmentRef[]): RoadSegmentRef[] {
  const layout = getCachedRoadLayout(project.nodes, project.edges);
  const nodes = new Map(project.nodes.map((n) => [n.id, n]));
  const others = project.edges
    .filter((e) => e.kind !== 'road' || e.elevationMode !== 'ground')
    .flatMap((e) => {
      // 川は道路の計算に含まれないので、線の形から直接求める
      const line = isRiverEdge(e) ? riverEdgeLine(e, nodes) : layout.edges.get(e.id)?.base;
      return polylineSegments(line ?? [], blockedHalfWidth(e) + CLEARANCE);
    });
  const facilities = (project.objects ?? []).flatMap(({ kind, x, y }) => {
    const clearanceHalf = buildingClearanceOf(kind);
    return clearanceHalf === undefined ? [] : [{ x0: x, y0: y, x1: x, y1: y, clearanceHalf }];
  });
  return [...roads.filter((s) => s.clearanceHalf !== undefined), ...others, ...facilities];
}

/**
 * タイルの中心
 * @param cell マップ全体の格子でのタイル
 * @returns 中心
 */
function cellCenter(cell: GridCell): Vec2 {
  const [gx, gy] = cell;
  return [(gx + 0.5) * B, (gy + 0.5) * B];
}

/**
 * 区画のタイルを、つながった塊ごとの敷地に分ける（ほかの区画が優先する所と水域は除く）
 * @param project マッププロジェクト
 * @param area 区画
 * @returns 敷地（広すぎるなら空）
 */
function sitesOf(project: MapProject, area: ZoningArea): LandmarkSite[] {
  const box = pointsBounds(area.polygon);
  const rivals = project.zoningAreas.filter((z) => boundsOverlap(box, pointsBounds(z.polygon)));
  const columns = cellSpan(box.minX, box.maxX, B).filter((gx) => gx >= 0 && gx < project.spec.chunksX * N);
  const rows = cellSpan(box.minY, box.maxY, B).filter((gy) => gy >= 0 && gy < project.spec.chunksY * N);
  const cells = rows
    .flatMap((gy) => columns.map((gx): GridCell => [gx, gy]))
    .filter((cell) => findTopPriorityArea(rivals, ...cellCenter(cell))?.id === area.id)
    .filter((cell) => project.tileRoles?.[cell.join()] !== 'water');
  if (cells.length > MAX_SITE_TILES) return [];
  return groupAdjacentCells(cells).map((group) => ({
    area,
    cells: group,
    bounds: pointsBounds(
      group.flatMap(([gx, gy]): Vec2[] => [
        [gx * B, gy * B],
        [(gx + 1) * B, (gy + 1) * B],
      ]),
    ),
  }));
}

/**
 * 点に最も近い道路上の点
 * @param p 点
 * @param roads 道路の線分
 * @returns 線分と、その上の点（道路が無ければ undefined）
 */
function nearestRoad(
  p: Vec2,
  roads: readonly RoadSegmentRef[],
): { seg: RoadSegmentRef; x: number; y: number } | undefined {
  let best: { seg: RoadSegmentRef; x: number; y: number; dist: number } | undefined;
  for (const seg of roads) {
    const hit = closestPointOnSegment(p[0], p[1], seg.x0, seg.y0, seg.x1, seg.y1);
    if (!best || hit.dist < best.dist) best = { seg, ...hit };
  }
  return best;
}

/**
 * 敷地の建物の向き（区画に指定が無ければ、最寄りの道路に沿わせる）
 * @param ctx 計画で使い回すもの
 * @param site 敷地
 * @returns 向き [rad]
 */
function siteAngle(ctx: PlanContext, site: LandmarkSite): number {
  const { rotationDeg } = site.area;
  if (rotationDeg !== undefined) return (rotationDeg * Math.PI) / 180;
  const { minX, maxX, minY, maxY } = site.bounds;
  const seg = nearestRoad([(minX + maxX) / 2, (minY + maxY) / 2], ctx.roads)?.seg;
  return seg ? Math.atan2(seg.y1 - seg.y0, seg.x1 - seg.x0) : 0;
}

/** タイルの中心から角までの距離に、計算の誤差の分を足した長さ [m] */
const CELL_REACH = (B * Math.SQRT2) / 2 + 0.01;

/**
 * 点と線分の距離
 * @param x 点の X
 * @param y 点の Y
 * @param s 線分
 * @returns 距離 [m]
 */
function distanceToSegment(x: number, y: number, s: RoadSegmentRef): number {
  return closestPointOnSegment(x, y, s.x0, s.y0, s.x1, s.y1).dist;
}

/**
 * 点が敷地の中にあり、道路などから離れているかを調べる関数を作る
 * @param ctx 計画で使い回すもの
 * @param site 敷地
 * @returns 判定
 */
function createFreeTest(ctx: PlanContext, site: LandmarkSite): (x: number, y: number) => boolean {
  const { bounds, cells } = site;
  const around = ctx.obstacles.filter((s) => !isBeyondSegmentBounds(bounds, s, s.clearanceHalf ?? 0));
  const [left, top] = [bounds.minX / B, bounds.minY / B];
  const cols = bounds.maxX / B - left;
  // 敷地のタイルごとの、そのタイルに掛かりうる線分（格子の点ごとにすべての線分を調べない）
  const nearby: Array<RoadSegmentRef[] | undefined> = [];
  for (const cell of cells) {
    const [x, y] = cellCenter(cell);
    nearby[(cell[1] - top) * cols + cell[0] - left] = around.filter(
      (s) => distanceToSegment(x, y, s) < (s.clearanceHalf ?? 0) + CELL_REACH,
    );
  }
  return (x, y) => {
    const col = Math.floor(x / B) - left;
    const row = Math.floor(y / B) - top;
    // 上下にはみ出した点は、下の一覧に無いので建てられない
    if (col < 0 || col >= cols) return false;
    const near = nearby[row * cols + col];
    return near !== undefined && near.every((s) => distanceToSegment(x, y, s) >= (s.clearanceHalf ?? 0));
  };
}

/** 敷地を建物の向きに合わせて 1m ごとに区切った格子 */
interface TurnedGrid extends FreeGrid {
  /** 格子の点をワールドの点にする */
  toWorld: (col: number, row: number) => Vec2;
}

/**
 * 敷地を、建物の向きに合わせた格子に区切る
 * @param site 敷地
 * @param angle 向き [rad]
 * @param isFree 建ててよい点か
 * @returns 格子
 */
function turnedGrid(site: LandmarkSite, angle: number, isFree: (x: number, y: number) => boolean): TurnedGrid {
  const { minX, maxX, minY, maxY } = site.bounds;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const [cx, cy] = [(minX + maxX) / 2, (minY + maxY) / 2];
  const [w, d] = [maxX - minX, maxY - minY];
  const cols = Math.ceil(w * Math.abs(cos) + d * Math.abs(sin));
  const rows = Math.ceil(w * Math.abs(sin) + d * Math.abs(cos));
  /**
   * 格子の点をワールドの点にする
   * @param col 列
   * @param row 行
   * @returns 点
   */
  const toWorld = (col: number, row: number): Vec2 => {
    const u = col - cols / 2;
    const v = row - rows / 2;
    return [cx + u * cos - v * sin, cy + u * sin + v * cos];
  };
  const width = cols + 1;
  const points = new Uint8Array(width * (rows + 1));
  for (let i = 0; i < points.length; i++) {
    const point = toWorld(i % width, Math.floor(i / width));
    if (isFree(point[0], point[1])) points[i] = 1;
  }
  // 四隅がすべて空いている区画だけを使う
  const free = new Uint8Array(cols * rows);
  for (let i = 0; i < free.length; i++) {
    const p = Math.floor(i / cols) * width + (i % cols);
    free[i] = points[p] & points[p + 1] & points[p + width] & points[p + width + 1];
  }
  return { free, cols, rows, toWorld };
}

/**
 * 敷地に収まる最大の外形を求める
 * @param ctx 計画で使い回すもの
 * @param site 敷地
 * @returns 外形（短い辺が下限に満たなければ undefined）
 */
function findLot(ctx: PlanContext, site: LandmarkSite): LandmarkLot | undefined {
  const angle = siteAngle(ctx, site);
  const grid = turnedGrid(site, angle, createFreeTest(ctx, site));
  const rect = findLargestRectangle(grid, LANDMARK_MIN_SIDE + LOT_INSET * 2);
  if (!rect) return undefined;
  const [x, y] = grid.toWorld(rect.col + rect.w / 2, rect.row + rect.h / 2);
  return { x, y, w: rect.w - LOT_INSET * 2, d: rect.h - LOT_INSET * 2, angle };
}

/**
 * 建物の正面の向き（4 つの壁のうち、最寄りの道路に最も向いたもの）
 * @param lot 外形
 * @param roads 道路の線分
 * @returns 向き [rad]
 */
function facingOf(lot: LandmarkLot, roads: readonly RoadSegmentRef[]): number {
  const road = nearestRoad([lot.x, lot.y], roads);
  const target = road ? Math.atan2(road.y - lot.y, road.x - lot.x) : Math.PI / 2;
  const quarter = Math.PI / 2;
  return lot.angle + Math.round((target - lot.angle) / quarter) * quarter;
}

/**
 * 外形の中心があるチャンクとタイル
 * @param lot 外形
 * @returns チャンクと、チャンク内のタイル
 */
function ownerCell(lot: LandmarkLot): { cx: number; cy: number; bx: number; by: number } {
  const [gx, gy] = [Math.floor(lot.x / B), Math.floor(lot.y / B)];
  const [cx, cy] = [Math.floor(gx / N), Math.floor(gy / N)];
  return { cx, cy, bx: gx - cx * N, by: gy - cy * N };
}

/**
 * 外形に大型ビルを立ち上げる
 * @param ctx 計画で使い回すもの
 * @param area 区画
 * @param lot 外形
 * @returns 建物
 */
function raiseLandmark(ctx: PlanContext, area: ZoningArea, lot: LandmarkLot): ProceduralBuildingDescriptor {
  const { project, surface, roads } = ctx;
  const { cx, cy, bx, by } = ownerCell(lot);
  const { role } = resolveZoneRole(project, cx, cy, bx, by, lot.x, lot.y);
  const design = createLandmarkDesign(area, landmarkDesignId(area, role));
  const [cos, sin] = [Math.cos(lot.angle), Math.sin(lot.angle)];
  const footprintPolygon = design
    .outline(lot.w, lot.d)
    .map(([u, v]): Vec2 => [lot.x + u * cos - v * sin, lot.y + u * sin + v * cos]);
  const { w, d } = computePolygonCenterAndSize(footprintPolygon);
  const { minZ, centerZ } = sampleRectTerrainMinMax(surface, lot.x, lot.y, w, d);
  const hash = hashInt(cx * N + bx, cy * N + by, LANDMARK_SALT, project.spec.seed);
  const shortSide = Math.min(lot.w, lot.d);
  const roofShape = 'flat_parapet';
  // 外形に内接する、軸に平行な正方形（止まり場など、長方形を使う処理のため）
  const inner = shortSide / (Math.abs(cos) + Math.abs(sin));
  return {
    kind: design.kind,
    footprintShape: 'box',
    cx,
    cy,
    bx,
    by,
    x: lot.x,
    y: lot.y,
    w,
    d,
    baseZ: centerZ,
    facingRad: facingOf(lot, roads),
    colorHex: design.wallColor(hash),
    roofShape,
    roofHeight: ROOF_HEIGHTS[roofShape],
    roofColorHex: ROOF_COLORS[roofShape][0],
    layers: design.buildLayers(roofShape, {
      minZ,
      baseZ: centerZ,
      heightMultiplier: area.heightMultiplier,
      hash,
      shortSide,
    }),
    collisionParts: [{ x: lot.x, y: lot.y, w: inner, d: inner }],
    footprintPolygon,
    rotationRad: lot.angle,
  };
}

/**
 * 外形に鉄塔を立てる
 * @param ctx 計画で使い回すもの
 * @param area 区画
 * @param lot 外形
 * @returns 鉄塔
 */
function raiseLattice(ctx: PlanContext, area: ZoningArea, lot: LandmarkLot): LatticeTowerDescriptor {
  const size = Math.min(lot.w, lot.d);
  const { cx, cy } = ownerCell(lot);
  const { minZ, centerZ } = sampleRectTerrainMinMax(ctx.surface, lot.x, lot.y, size, size);
  const height = Math.min(MAX_BUILDING_HEIGHT, area.heightMeters ?? LATTICE_HEIGHT);
  return { cx, cy, x: lot.x, y: lot.y, size, height, minZ, baseZ: centerZ, rotationRad: lot.angle };
}

/**
 * チャンクの目印の建物を取り出す（無ければ作る）
 * @param plan マップ全体の目印の建物
 * @param cx チャンク X
 * @param cy チャンク Y
 * @returns チャンクの目印の建物
 */
function chunkOf(plan: LandmarkPlan, cx: number, cy: number): LandmarkChunk {
  const key = `${cx},${cy}`;
  const chunk = plan.chunks.get(key) ?? { cells: [], buildings: [], towers: [] };
  plan.chunks.set(key, chunk);
  return chunk;
}

/**
 * できあがる建物の外形（エディタの 2D 表示用。角を落とす前の長方形）
 * @param area 区画
 * @param lot 外形
 * @returns 四隅
 */
function lotOutline(area: ZoningArea, lot: LandmarkLot): Vec2[] {
  const side = Math.min(lot.w, lot.d);
  const [w, d] = area.buildingDesign === 'lattice_tower' ? [side, side] : [lot.w, lot.d];
  const [cos, sin] = [Math.cos(lot.angle) / 2, Math.sin(lot.angle) / 2];
  return [
    [-w, -d],
    [w, -d],
    [w, d],
    [-w, d],
  ].map(([u, v]): Vec2 => [lot.x + u * cos - v * sin, lot.y + u * sin + v * cos]);
}

/**
 * 敷地 1 つを計画に加える
 * @param ctx 計画で使い回すもの
 * @param site 敷地
 * @param plan 出力先
 */
function addSite(ctx: PlanContext, site: LandmarkSite, plan: LandmarkPlan): void {
  const { area, cells } = site;
  for (const [gx, gy] of cells) {
    const [cx, cy] = [Math.floor(gx / N), Math.floor(gy / N)];
    chunkOf(plan, cx, cy).cells.push([gx - cx * N, gy - cy * N]);
  }
  const lot = findLot(ctx, site);
  if (!lot) {
    plan.unbuilt.push(area.id);
    return;
  }
  plan.built.push({ id: area.id, footprint: lot.w * lot.d, outline: lotOutline(area, lot) });
  const { cx, cy } = ownerCell(lot);
  if (area.buildingDesign === 'lattice_tower') chunkOf(plan, cx, cy).towers.push(raiseLattice(ctx, area, lot));
  else chunkOf(plan, cx, cy).buildings.push(raiseLandmark(ctx, area, lot));
}

/** 前回の計画と、そのときの入力 */
const planCache = new WeakMap<ZoningArea[], { inputs: unknown[]; plan: LandmarkPlan }>();

/**
 * 密度 1 の区画から、マップ全体の目印の建物を求める（チャンクごとの生成で使い回す）
 * @param project マッププロジェクト
 * @param surface 地形表面
 * @returns 目印の建物（密度 1 の区画が無ければ undefined）
 */
export function planLandmarks(project: MapProject, surface: TerrainSurface | undefined): LandmarkPlan | undefined {
  const areas = project.zoningAreas.filter(isLandmarkArea);
  if (areas.length === 0) return undefined;
  const inputs = [project.nodes, project.edges, project.tileRoles, project.objects, project.spec, surface];
  const cached = planCache.get(project.zoningAreas);
  if (cached?.inputs.every((input, i) => input === inputs[i])) return cached.plan;
  const roads = collectRoadSegments(project);
  const ctx: PlanContext = { project, surface, roads, obstacles: collectObstacles(project, roads) };
  const plan: LandmarkPlan = { chunks: new Map(), built: [], unbuilt: [] };
  for (const area of areas) {
    const sites = sitesOf(project, area);
    if (sites.length === 0) plan.unbuilt.push(area.id);
    for (const site of sites) addSite(ctx, site, plan);
  }
  planCache.set(project.zoningAreas, { inputs, plan });
  return plan;
}

/**
 * チャンク 1 つ分の目印の建物を置き、敷地を広場にする
 * @param project マッププロジェクト
 * @param surface 地形表面
 * @param ctx チャンクグリッド文脈
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param out 出力先アキュムレータ
 */
export function placeLandmarks(
  project: MapProject,
  surface: TerrainSurface | undefined,
  ctx: ChunkGridContext,
  cx: number,
  cy: number,
  out: EnvOutputAccumulator,
): void {
  const chunk = out.landmarkPlan?.chunks.get(`${cx},${cy}`);
  if (!chunk) return;
  placePlazaCells(project, surface, ctx, cx, cy, chunk.cells, out);
  if (out.skipBuildings) return;
  out.buildings.push(...chunk.buildings);
  if (chunk.towers.length > 0) (out.latticeTowers ??= []).push(...chunk.towers);
}
