import { type GridCell, groupAdjacentCells } from '../../math/gridClusters';
import { distanceToPolyline } from '../../math/scalar';
/**
 * 駅の線につながる駅ビル（rail_station §4）
 *
 * 駅の区画をマップ全体でまとめてから、線路とホームの帯で切り分ける。帯の外は地上から建つ駅ビル、
 * 帯の下は高架下のコンコースになる。チャンクごとの記述子に分けても、高さと外装は駅で共通なので 1 棟に見える。
 */
import { isRailEdge } from '../../rail/railEdge';
import { PLATFORM_WIDTH, type RailStationSpan, collectStationSpans } from '../../rail/railStations';
import { DECK_HEIGHTS, type StationSign, buildStationStructure } from '../../rail/stationStructure';
import type { Vec2 } from '../../road/centerline';
import { edgeSurfaceZ } from '../../road/network/EdgeElevation';
import { getCachedRoadLayout } from '../../road/roadLayout';
import { computeRailBallastHalfWidth } from '../../road/roadNetwork';
import { VIADUCT_DECK_THICKNESS } from '../../road/viaductStructure';
import {
  CHUNK_METERS,
  type MapEdge,
  type MapNode,
  type MapProject,
  PLACEMENT_BLOCKS_PER_CHUNK,
  PLACEMENT_BLOCK_METERS,
} from '../../schema/mapSchema';
import type { TerrainSurface } from '../../terrain/terrainSurface';
import { isWorldPointBlockedByRoad } from '../placement';
import { standardDesign } from './buildings/standardDesigns';
import { markSpanOccupied, placePlazaSpan } from './OpenBlocks';
import {
  type ExposedWall,
  type RailBand,
  type StationPiece,
  exposedWalls,
  isInsideBand,
  mergePieces,
  splitByBand,
} from './StationPieces';
import { CROWN_HEIGHT, MID_FLOOR_HEIGHT, hashInt, resolveZoneRole } from './StructureCatalog';
import type {
  ChunkGridContext,
  EnvOutputAccumulator,
  ProceduralBuildingDescriptor,
  ProceduralBuildingLayer,
  StationChunk,
  StationPlan,
} from './StructureTypes';

/** 駅の計算で使い回すもの */
interface PlanContext {
  project: MapProject;
  nodeMap: Map<string, MapNode>;
  surface: TerrainSurface | undefined;
  spans: RailStationSpan[];
}

const B = PLACEMENT_BLOCK_METERS;
const N = PLACEMENT_BLOCKS_PER_CHUNK;
/** 駅ビルの屋上の、いちばん高い線路からの高さ [m]（ホームの上屋より少し高い） */
const TOWER_ABOVE_RAIL = 5.6;
/** 駅の無い区間の線路と駅ビルの間 [m] */
const RAIL_GAP = 1.2;
/** ホームと駅ビルの間 [m] */
const PLATFORM_GAP = 0.4;
/** 高架下のコンコースの天井の、地面からの高さの範囲 [m]（下限より低い線路の下には作らない） */
const CONCOURSE_HEIGHTS: readonly [number, number] = [5, 9];
/** 線路の下面とコンコースの屋根の間 [m] */
const CONCOURSE_ROOF_GAP = 0.3;
/** 駅名の看板を付ける壁の最小の幅 [m] */
const GATE_MIN_WALL = 9;
/** 看板の前に空いている必要がある距離 [m] */
const GATE_FRONT_CLEARANCE = 4;

/**
 * ブロックの中心（ワールド座標）
 * @param cell マップ全体の格子でのブロック
 * @returns 中心
 */
function cellCenter(cell: GridCell): Vec2 {
  const [gx, gy] = cell;
  return [(gx + 0.5) * B, (gy + 0.5) * B];
}

/**
 * ブロックの役割
 * @param project マッププロジェクト
 * @param cell マップ全体の格子でのブロック
 * @returns 役割
 */
function roleAt(project: MapProject, cell: GridCell): string {
  const [gx, gy] = cell;
  const [cx, cy] = [Math.floor(gx / N), Math.floor(gy / N)];
  return resolveZoneRole(project, cx, cy, gx - cx * N, gy - cy * N, ...cellCenter(cell)).role;
}

/**
 * 線路の標高を返す関数を作る
 * @param ctx 計算で使い回すもの
 * @param edge 線路
 * @returns 位置から線路の標高を返す関数
 */
function railHeightFn(ctx: PlanContext, edge: MapEdge): (p: Vec2) => number {
  const { surface, nodeMap } = ctx;
  const fallbackZ = nodeMap.get(edge.from)?.z ?? 0;
  return (p) => edgeSurfaceZ(edge, { surface }, p, fallbackZ);
}

/**
 * マップ全体のブロックのうち、条件を満たすもの
 * @param project マッププロジェクト
 * @param test 条件
 * @returns ブロック（上の行から順）
 */
function selectCells(project: MapProject, test: (cell: GridCell) => boolean): GridCell[] {
  const [columns, rows] = [project.spec.chunksX * N, project.spec.chunksY * N];
  return Array.from({ length: columns * rows }, (_, i): GridCell => [i % columns, Math.floor(i / columns)]).filter(
    test,
  );
}

/**
 * 隣の商業・事務所のブロックを 1 列だけ駅に取り込む（駅と一体の駅ビルにする）
 * @param project マッププロジェクト
 * @param cells 駅のブロック
 * @returns 取り込んだ後のブロック
 */
function absorbNeighbors(project: MapProject, cells: readonly GridCell[]): GridCell[] {
  const found = new Map(cells.map((cell) => [cell.join(), cell]));
  const [columns, rows] = [project.spec.chunksX * N, project.spec.chunksY * N];
  for (const [x, y] of cells) {
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const cell: GridCell = [x + dx, y + dy];
      const isInside = cell[0] >= 0 && cell[1] >= 0 && cell[0] < columns && cell[1] < rows;
      if (!isInside || found.has(cell.join())) continue;
      if (['commercial', 'office'].includes(roleAt(project, cell))) found.set(cell.join(), cell);
    }
  }
  return [...found.values()];
}

/**
 * 塊の近くの線路とホームの帯
 * @param ctx 計算で使い回すもの
 * @param cells 塊のブロック
 * @returns 帯（低い線路の順）
 */
function collectBands(ctx: PlanContext, cells: readonly GridCell[]): RailBand[] {
  const { project, spans } = ctx;
  const layout = getCachedRoadLayout(project.nodes, project.edges);
  const centers = cells.map(cellCenter);
  /**
   * 線路 1 本の帯（塊から離れた線路は除く）
   * @param edge 線路
   * @param line 中心線
   * @param half 半幅
   * @returns 帯
   */
  const bandOf = (edge: MapEdge, line: Vec2[], half: number): RailBand[] => {
    const near = centers.filter((p) => distanceToPolyline(p, line) < half + B);
    if (near.length === 0) return [];
    const railZAt = railHeightFn(ctx, edge);
    return [{ line, half, ceiling: Math.min(...near.map(railZAt)) - VIADUCT_DECK_THICKNESS - CONCOURSE_ROOF_GAP }];
  };
  const platforms = spans.flatMap((s) => bandOf(s.edge, s.pts, s.halfWidth + PLATFORM_WIDTH + PLATFORM_GAP));
  const tracks = project.edges.flatMap((edge) => {
    const line = isRailEdge(edge) ? layout.edges.get(edge.id)?.centerline : undefined;
    return line ? bandOf(edge, line, computeRailBallastHalfWidth(edge.roadProfile) + RAIL_GAP) : [];
  });
  return [...platforms, ...tracks].sort((a, b) => a.ceiling - b.ceiling);
}

/** 駅ビルの、棟で共通の条件 */
interface StationShape {
  name: string;
  minZ: number;
  baseZ: number;
  /** 屋上の標高 [m] */
  topZ: number;
  hash: number;
}

/**
 * 駅ビルの層（基礎・1F・看板の付く 2F・中層階・屋上の縁）
 * @param shape 棟で共通の条件
 * @param ceiling 上を通る線路の下面（何も通らなければ無限大）
 * @returns 層
 */
function stationLayers(shape: StationShape, ceiling: number): ProceduralBuildingLayer[] {
  const { minZ, baseZ, topZ, hash } = shape;
  const [base, ground] = standardDesign('station_complex')
    .buildLayers('flat_parapet', { minZ, baseZ, heightMultiplier: 1, hash, shortSide: B })
    .slice(0, 2)
    .map((layer) => ({ ...layer, insetMeters: 0 }));
  const groundTop = ground.zBottom + ground.height;
  const sign = { role: 'lower', moduleId: 'lower_sign', zBottom: groundTop, repeatY: 1, insetMeters: 0 } as const;
  if (ceiling < topZ) {
    const height = Math.min(ceiling, baseZ + CONCOURSE_HEIGHTS[1]) - groundTop;
    return height > 0.4 ? [base, ground, { ...sign, height }] : [base, ground];
  }
  const midBottom = groundTop + MID_FLOOR_HEIGHT;
  const floors = Math.max(1, Math.round((topZ - CROWN_HEIGHT - midBottom) / MID_FLOOR_HEIGHT));
  const crownZ = topZ - CROWN_HEIGHT;
  return [
    base,
    ground,
    { ...sign, height: MID_FLOOR_HEIGHT },
    {
      role: 'mid',
      moduleId: 'mid_office',
      zBottom: midBottom,
      height: crownZ - midBottom,
      repeatY: floors,
      insetMeters: 0,
    },
    { role: 'crown', moduleId: 'crown_parapet', zBottom: crownZ, height: CROWN_HEIGHT, repeatY: 1, insetMeters: 0 },
  ];
}

/**
 * 同じ高さの部分をまとめて、チャンク 1 つ分の駅ビルの記述子にする
 * @param shape 棟で共通の条件
 * @param chunk チャンク
 * @param pieces 同じ高さの部分
 * @param walls 棟の外に面した壁
 * @returns 記述子
 */
function describeStation(
  shape: StationShape,
  chunk: GridCell,
  pieces: readonly StationPiece[],
  walls: ExposedWall[],
): ProceduralBuildingDescriptor {
  const [cx, cy] = chunk;
  const [x0, x1] = [Math.min(...pieces.map((p) => p.x0)), Math.max(...pieces.map((p) => p.x1))];
  const [y0, y1] = [Math.min(...pieces.map((p) => p.y0)), Math.max(...pieces.map((p) => p.y1))];
  const { ceiling } = pieces[0];
  return {
    kind: 'station_complex',
    footprintShape: 'tetromino_l',
    cx,
    cy,
    bx: Math.floor(x0 / B) - cx * N,
    by: Math.floor(y0 / B) - cy * N,
    x: (x0 + x1) / 2,
    y: (y0 + y1) / 2,
    w: x1 - x0,
    d: y1 - y0,
    baseZ: shape.baseZ,
    facingRad: 0,
    colorHex: 0xe2e8f0,
    roofShape: 'flat_parapet',
    roofHeight: 0.4,
    roofColorHex: 0x475569,
    layers: stationLayers(shape, ceiling),
    collisionParts: pieces.map((p) => ({ x: (p.x0 + p.x1) / 2, y: (p.y0 + p.y1) / 2, w: p.x1 - p.x0, d: p.y1 - p.y0 })),
    ...(ceiling < shape.topZ ? { underDeck: true } : { roofEdges: walls }),
  };
}

/**
 * 塊の標高・高さ・乱数を決める
 * @param ctx 計算で使い回すもの
 * @param cells 塊のブロック
 * @param spans 塊につながる駅
 * @returns 棟で共通の条件
 */
function stationShape(ctx: PlanContext, cells: readonly GridCell[], spans: readonly RailStationSpan[]): StationShape {
  const grounds = cells.map((cell) => ctx.surface?.meshHeightAt(...cellCenter(cell)) ?? 0);
  const baseZ = grounds.reduce((sum, z) => sum + z, 0) / grounds.length;
  const { name } = spans[0];
  const hash = hashInt(name.length, name.codePointAt(0) ?? 0, 0, ctx.project.spec.seed);
  const tops = spans.map(({ edge, pts, form }) => {
    const railZ = Math.max(...pts.map(railHeightFn(ctx, edge)));
    return railZ + (form === 'overtrack' ? DECK_HEIGHTS[1] : TOWER_ABOVE_RAIL);
  });
  // 低い線路の駅でも、看板の付く 2F と中層階 1 階分は建てる
  return { name, minZ: Math.min(...grounds), baseZ, topZ: Math.max(...tops, baseZ + 12), hash };
}

/**
 * 部分の辺のうち、棟の外に面した壁
 * @param pieces 部分
 * @param all 棟のすべての部分
 * @returns 壁
 */
function wallsOf(pieces: readonly StationPiece[], all: readonly StationPiece[]): ExposedWall[] {
  return pieces.flatMap((p) => exposedWalls(p, all));
}

/**
 * 駅ビルの外に面した壁のうち、向きごとにいちばん広い所へ駅名の看板を付ける
 * @param shape 棟で共通の条件
 * @param walls 棟の外に面した壁
 * @param bands 線路とホームの帯（帯に面した壁には付けない）
 * @returns 看板
 */
function gateSigns(shape: StationShape, walls: readonly ExposedWall[], bands: readonly RailBand[]): StationSign[] {
  const best = new Map<string, { wall: ExposedWall; length: number }>();
  for (const wall of walls) {
    const { from, to, normal } = wall;
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const front: Vec2 = [
      (from[0] + to[0]) / 2 + normal[0] * GATE_FRONT_CLEARANCE,
      (from[1] + to[1]) / 2 + normal[1] * GATE_FRONT_CLEARANCE,
    ];
    if (length < GATE_MIN_WALL || bands.some((band) => isInsideBand(front, band))) continue;
    const key = normal.join();
    if (length > (best.get(key)?.length ?? 0)) best.set(key, { wall, length });
  }
  return [...best.values()].map(({ wall: { from, to, normal }, length }): StationSign => {
    return {
      style: 'gate',
      name: shape.name,
      x: (from[0] + to[0]) / 2 + normal[0] * 0.3,
      y: (from[1] + to[1]) / 2 + normal[1] * 0.3,
      z: shape.baseZ + 5.6,
      facing: Math.atan2(normal[1], normal[0]),
      width: Math.min(12, length * 0.75),
      height: 2.4,
    };
  });
}

/**
 * 塊の駅ビルを作る
 * @param ctx 計算で使い回すもの
 * @param cells 塊のブロック
 * @param spans 塊につながる駅
 * @param plan 出力先
 */
function planStationBuilding(
  ctx: PlanContext,
  cells: readonly GridCell[],
  spans: readonly RailStationSpan[],
  plan: StationPlan,
): void {
  const { project, nodeMap } = ctx;
  const open = cells.filter((cell) => !isWorldPointBlockedByRoad(project, nodeMap, ...cellCenter(cell)));
  if (open.length === 0) return;
  const shape = stationShape(ctx, open, spans);
  const bands = collectBands(ctx, open);
  const lots = open.map(([gx, gy]): StationPiece => {
    return { x0: gx * B, y0: gy * B, x1: (gx + 1) * B, y1: (gy + 1) * B, ceiling: Infinity };
  });
  const pieces = lots
    .flatMap((lot) => bands.reduce((parts, band) => parts.flatMap((p) => splitByBand(p, band)), [lot]))
    .filter((p) => p.ceiling >= shape.baseZ + CONCOURSE_HEIGHTS[0]);
  // 屋上の縁は、チャンクの境目に出ないように棟全体で求める
  const towers = pieces.filter((p) => p.ceiling === Infinity);
  for (const chunk of groupByChunk(pieces)) {
    const target = chunkOf(plan, chunk.cell);
    for (const ceiling of new Set(chunk.pieces.map((p) => p.ceiling))) {
      const level = mergePieces(chunk.pieces.filter((p) => p.ceiling === ceiling));
      target.buildings.push(describeStation(shape, chunk.cell, level, wallsOf(level, towers)));
    }
  }
  const outline = mergePieces(towers);
  plan.structure.signs.push(...gateSigns(shape, wallsOf(outline, outline), bands));
}

/**
 * 部分をチャンクごとに分ける
 * @param pieces 部分
 * @returns チャンクと、その中の部分
 */
function groupByChunk(pieces: readonly StationPiece[]): Array<{ cell: GridCell; pieces: StationPiece[] }> {
  const groups = new Map<string, { cell: GridCell; pieces: StationPiece[] }>();
  for (const piece of pieces) {
    const cell: GridCell = [Math.floor(piece.x0 / CHUNK_METERS), Math.floor(piece.y0 / CHUNK_METERS)];
    const group = groups.get(cell.join()) ?? { cell, pieces: [] };
    group.pieces.push(piece);
    groups.set(cell.join(), group);
  }
  return [...groups.values()];
}

/**
 * チャンクの駅を取り出す（無ければ作る）
 * @param plan マップ全体の駅
 * @param cell チャンク
 * @returns チャンクの駅
 */
function chunkOf(plan: StationPlan, cell: GridCell): StationChunk {
  const chunk = plan.chunks.get(cell.join()) ?? { cells: [], buildings: [] };
  plan.chunks.set(cell.join(), chunk);
  return chunk;
}

/**
 * ブロックがホームの帯に掛かるか（駅の線の端より先は含めない）
 * @param cell ブロック
 * @param span ホームのある範囲
 * @returns 掛かるなら true
 */
function isUnderPlatform(cell: GridCell, span: RailStationSpan): boolean {
  const { pts } = span;
  const center = cellCenter(cell);
  const distance = distanceToPolyline(center, pts);
  if (distance >= span.halfWidth + PLATFORM_WIDTH + B / 2) return false;
  return [pts, [...pts].reverse()].every(([end, next]) => {
    const isNearestToEnd = Math.hypot(center[0] - end[0], center[1] - end[1]) - distance < 1e-6;
    const along = (center[0] - end[0]) * (next[0] - end[0]) + (center[1] - end[1]) * (next[1] - end[1]);
    return !isNearestToEnd || along >= 0;
  });
}

/**
 * 駅が使うブロックを決め、塊ごとに駅ビルを作る
 * @param ctx 計算で使い回すもの
 * @param plan 出力先
 * @returns 駅が使うブロック（駅の線の下と、駅ビル）
 */
function planPrecincts(ctx: PlanContext, plan: StationPlan): GridCell[] {
  const { project, spans } = ctx;
  const painted = selectCells(project, (cell) => roleAt(project, cell) === 'station');
  // 公園と水域は、ホームの下でもそのまま残す
  const underPlatforms = selectCells(
    project,
    (cell) => spans.some((s) => isUnderPlatform(cell, s)) && !['park', 'water'].includes(roleAt(project, cell)),
  );
  const candidates = new Map([...underPlatforms, ...painted].map((cell) => [cell.join(), cell]));
  return groupAdjacentCells([...candidates.values()]).flatMap((group) => {
    const connected = spans.filter((s) => group.some((cell) => isUnderPlatform(cell, s)));
    // どの駅の線にも届かない区画は、線の無い駅として扱う（StationComplex）
    if (connected.length === 0) return [];
    const cells = absorbNeighbors(project, group);
    planStationBuilding(ctx, cells, connected, plan);
    return cells;
  });
}

/** 前回求めた駅と、そのときの入力 */
const planCache = new WeakMap<MapEdge[], { inputs: unknown[]; plan: StationPlan }>();

/**
 * マップの駅の線から、駅ビルとホームを求める（チャンクごとの生成で使い回す）
 * @param project マッププロジェクト
 * @param nodeMap ノード辞書
 * @param surface 地形表面
 * @returns マップ全体の駅（駅の線が無ければ undefined）
 */
export function planStations(
  project: MapProject,
  nodeMap: Map<string, MapNode>,
  surface: TerrainSurface | undefined,
): StationPlan | undefined {
  const spans = collectStationSpans(project);
  if (spans.length === 0) return undefined;
  const inputs = [project.nodes, project.tileRoles, project.zoningAreas, project.spec, surface];
  const cached = planCache.get(project.edges);
  if (cached?.inputs.every((input, i) => input === inputs[i])) return cached.plan;
  const ctx: PlanContext = { project, nodeMap, surface, spans };
  const plan: StationPlan = { chunks: new Map(), structure: { solids: [], signs: [] } };
  for (const [gx, gy] of planPrecincts(ctx, plan)) {
    const chunk: GridCell = [Math.floor(gx / N), Math.floor(gy / N)];
    chunkOf(plan, chunk).cells.push([gx - chunk[0] * N, gy - chunk[1] * N]);
  }
  for (const span of spans) {
    const { solids, signs } = buildStationStructure(span, railHeightFn(ctx, span.edge));
    plan.structure.solids.push(...solids);
    plan.structure.signs.push(...signs);
  }
  planCache.set(project.edges, { inputs, plan });
  return plan;
}

/**
 * チャンク 1 つ分の駅を置き、使ったブロックを埋める
 * @param project マッププロジェクト
 * @param surface 地形表面
 * @param ctx チャンクグリッド文脈
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param out 出力先アキュムレータ
 */
export function placeStationPrecinct(
  project: MapProject,
  surface: TerrainSurface | undefined,
  ctx: ChunkGridContext,
  cx: number,
  cy: number,
  out: EnvOutputAccumulator,
): void {
  const chunk = out.stationPlan?.chunks.get(`${cx},${cy}`);
  if (!chunk) return;
  for (const [bx, by] of chunk.cells) {
    markSpanOccupied(ctx, bx, by, [1, 1], 'plaza');
    placePlazaSpan(project, surface, cx, cy, bx, by, [1, 1], out);
  }
  if (!out.skipBuildings) out.buildings.push(...chunk.buildings);
}
