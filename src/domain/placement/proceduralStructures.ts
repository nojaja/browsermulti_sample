import { type Bounds, boundsOverlap, pointsBounds } from '../math/bounds';
import { cellSpan } from '../math/cellGrid';
import { getProjectTerrainSurface } from '../road/roadCorridor';
import { getCachedRoadLayout, type RoadLayout } from '../road/roadLayout';
import {
  CHUNK_METERS,
  type MapNode,
  type MapProject,
  PLACEMENT_BLOCKS_PER_CHUNK,
  PLACEMENT_BLOCK_METERS,
} from '../schema/mapSchema';
import type { TerrainSurface } from '../terrain/terrainSurface';
import { collectRiverStrips, getRiverLevels } from '../water/riverSurface';
import {
  type ParkingRect,
  buildParkingLotDescriptor,
  parkingRectsOverlap,
  resolveParkingRoadFacing,
  shouldReplaceBuildingWithParking,
} from './parkingLots';
import { blockCenter } from './placement';
import { markBlindSides } from './structures/blindSides';
import { createBuildingsForSpan, tryMergeSpan } from './structures/BuildingFootprint';
import { pickBuildingDesign } from './structures/buildings/streetscapes';
import { buildGroundCarriagewayMask, overlapsCarriageway } from './structures/CarriagewayMask';
import { type ChunkRoadBlocks, getChunkRoadBlocks } from './structures/ChunkRoadBlocks';
import { getChunkSteepSlopes } from './structures/ChunkSlopes';
import { buildingClearanceOf } from './structures/driveInFacilities';
import { smoothGroundEdges } from './structures/GroundEdges';
import { placeLandmarks, planLandmarks } from './structures/LandmarkSites';
import { markSpanOccupied, placeParkBlock, placePlazaSpan, placeWaterBlock } from './structures/OpenBlocks';
import { collectRetainingWalls } from './structures/RetainingWalls';
import { collectRoadSegments, roadSegmentsAround } from './structures/RoadClearance';
import { placeMergedStationComplexes } from './structures/StationComplex';
import { placeStationPrecinct, planStations } from './structures/StationPrecinct';
import { ROLE_STRUCTURE_WEIGHTS, hashInt, pickWeighted, resolveZoneRole } from './structures/StructureCatalog';
import type {
  ChunkGridContext,
  DualWaterCellDescriptor,
  EnvOutputAccumulator,
  ProceduralBuildingDescriptor,
  ProceduralEnvironmentResult,
  RoadSegmentRef,
  SurfaceKind,
} from './structures/StructureTypes';
import { collectDualWaterCells } from './structures/WaterCells';

export {
  type BrickCurbDescriptor,
  type BuildingCollisionPart,
  type BuildingKind,
  type DualWaterCellDescriptor,
  type FootprintShape,
  type GrassClumpPlacement,
  type GroundEdgePadDescriptor,
  type LatticeTowerDescriptor,
  type ParkPadDescriptor,
  type ProceduralBuildingDescriptor,
  type ProceduralBuildingLayer,
  type ProceduralEnvironmentResult,
  type ProjectingSignDescriptor,
  type RoofShape,
  type StructureKind,
  type SurfaceKind,
  type WaterShoreCurveDescriptor,
} from './structures/StructureTypes';
export { MAX_BUILDING_HEIGHT } from './structures/StructureCatalog';
export { roundAcutePolygonCorners } from './structures/PolygonOps';
export { collectRetainingWalls } from './structures/RetainingWalls';
export { buildGroundCarriagewayMask } from './structures/CarriagewayMask';
export { buildRoundedBarrelPolygon } from './structures/BuildingFootprint';

/** buildProceduralEnvironment の実行オプション */
export interface ProceduralEnvironmentOptions {
  /** 草パッチ・広場/公園パッド・Dual-Grid 水際・擁壁などの視覚専用要素を生成するか (既定: true) */
  includeVisualDetails?: boolean;
  /** 生成対象とするチャンクキー（`"cx,cy"`）のフィルタ。省略時は全チャンクを生成する */
  chunkKeysFilter?: Set<string>;
  /** 事前計算済みの地形サーフェス（チャンク増分生成時の再計算回避用） */
  cachedSurface?: ReturnType<typeof getProjectTerrainSurface>;
  /** 事前計算済みの道路マスク（チャンク増分生成時の再計算回避用） */
  cachedCarriagewayMask?: ReturnType<typeof buildGroundCarriagewayMask>;
  /** 部分生成でも継ぎ目を保つために使う全域の水面セル */
  cachedDualWaterCells?: readonly DualWaterCellDescriptor[];
  /** 増分チャンク生成時に全体走査の擁壁・水際セル生成をスキップするか */
  skipGlobalWaterAndWalls?: boolean;
}

/**
 * マップの地形表面
 * @param project マッププロジェクト
 * @returns 地形表面（地形セルが無ければ undefined）
 */
function projectSurface(project: MapProject): TerrainSurface | undefined {
  return project.terrainCells.length > 0 ? getProjectTerrainSurface(project) : undefined;
}

/**
 * 何も置いていない生成結果を作る
 * @param base 生成の条件
 * @returns 出力アキュムレータ
 */
function createAccumulator(
  base: Pick<EnvOutputAccumulator, 'includeVisualDetails' | 'skipBuildings' | 'roadSegments' | 'surfaceGrid'>,
): EnvOutputAccumulator {
  return {
    ...base,
    buildings: [],
    parkingLots: [],
    parkPads: [],
    plazaPads: [],
    waterPads: [],
    waterShoreCurves: [],
    dualWaterCells: [],
    groundEdgePads: [],
    brickCurbs: [],
    riverStrips: [],
    grassClumps: [],
    parkTrees: [],
    retainingWalls: [],
  };
}

/**
 * 地形セルの地表種別グリッド（[gy][gx]）を生成する
 * @param project マッププロジェクト
 * @returns 初期化された地表種別グリッド
 */
function createEmptySurfaceGrid(project: MapProject): SurfaceKind[][] {
  return Array.from({ length: project.spec.chunksY * PLACEMENT_BLOCKS_PER_CHUNK }, () =>
    Array<SurfaceKind>(project.spec.chunksX * PLACEMENT_BLOCKS_PER_CHUNK).fill('plaza'),
  );
}

/**
 * 全チャンクの環境構造物を生成する
 * @param project マッププロジェクト
 * @param surface 地形サーフェス
 * @param nodeMap ノード辞書
 * @param out 出力アキュムレータ
 * @param chunkKeysFilter 対象チャンクキーフィルタ
 * @returns チャンク間で一時停止できる生成処理
 */
function* populateAllChunks(
  project: MapProject,
  surface: ReturnType<typeof getProjectTerrainSurface> | undefined,
  nodeMap: Map<string, MapNode>,
  out: EnvOutputAccumulator,
  chunkKeysFilter?: Set<string>,
): Generator<void, void, void> {
  for (let cy = 0; cy < project.spec.chunksY; cy++) {
    for (let cx = 0; cx < project.spec.chunksX; cx++) {
      if (chunkKeysFilter && !chunkKeysFilter.has(`${cx},${cy}`)) continue;
      populateChunk(project, surface, nodeMap, cx, cy, out);
      yield;
    }
  }
}

/**
 * 乗り入れる施設の周囲に掛かるブロックを建物不可にする（グラフに塞がれたブロックと同じく広場にする）
 * 施設と建物が重なると、後から置く施設タイルで建物の当たり判定が無効になり、施設にも入れなくなるため
 * （collision_dent_shadow_and_vehicle_tuning_spec §1）。
 * @param project マッププロジェクト
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param blocked 建物不可マスク（書き換える。結合スパンの判定用）
 * @param graphBlocked 広場にするマスク（書き換える。単一ブロックの判定用）
 */
function blockDriveInFacilities(
  project: MapProject,
  cx: number,
  cy: number,
  blocked: Uint8Array,
  graphBlocked: Uint8Array,
): void {
  const N = PLACEMENT_BLOCKS_PER_CHUNK;
  const B = PLACEMENT_BLOCK_METERS;
  for (const obj of project.objects ?? []) {
    const r = buildingClearanceOf(obj.kind);
    if (r === undefined) continue;
    const columns = cellSpan(obj.x - r, obj.x + r, B).filter((gx) => Math.floor(gx / N) === cx);
    const rows = cellSpan(obj.y - r, obj.y + r, B).filter((gy) => Math.floor(gy / N) === cy);
    for (const gy of rows) {
      for (const gx of columns) {
        const i = (gy - cy * N) * N + (gx - cx * N);
        blocked[i] = 1;
        graphBlocked[i] = 1;
      }
    }
  }
}

/**
 * 1ブロック分のチャンクグリッド情報を計算して書き込む。
 * @param project マッププロジェクト
 * @param roads チャンク内のブロックと道路の位置関係
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param bx ブロック X
 * @param by ブロック Y
 * @param areas チャンクに掛かるゾーニング領域
 * @param ctx 書き込み先チャンクグリッド文脈
 */
function populateChunkBlockContext(
  project: MapProject,
  roads: ChunkRoadBlocks,
  cx: number,
  cy: number,
  bx: number,
  by: number,
  areas: MapProject['zoningAreas'],
  ctx: ChunkGridContext,
): void {
  const idx = by * PLACEMENT_BLOCKS_PER_CHUNK + bx;
  const [wx, wy] = blockCenter(cx, cy, bx, by);
  const zr = resolveZoneRole(project, cx, cy, bx, by, wx, wy, areas);
  ctx.roles[idx] = zr.role;
  ctx.zoneIds[idx] = zr.zoneId;
  ctx.heightMults[idx] = zr.heightMultiplier;
  ctx.streetscapes[idx] = zr.streetscape;
  ctx.mergeDensities[idx] = zr.mergeDensity;
  ctx.blocked[idx] = roads.blocked[idx] || (zr.role !== 'water' && zr.role !== 'plaza' && ctx.steepSlope[idx]) ? 1 : 0;
}

/**
 * チャンクの範囲
 * @param cx チャンク X
 * @param cy チャンク Y
 * @returns 範囲 [m]
 */
function chunkBounds(cx: number, cy: number): Bounds {
  const [minX, minY] = [cx * CHUNK_METERS, cy * CHUNK_METERS];
  return { minX, maxX: minX + CHUNK_METERS, minY, maxY: minY + CHUNK_METERS };
}

/**
 * チャンク内のブロックマスク・ゾーニング役割・道路向きを構築する。
 * @param project マッププロジェクト
 * @param surface 地形表面
 * @param nodeMap ノード辞書
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param roadSegments マップ全体の道路の線分
 * @returns チャンクグリッド文脈
 */
function buildChunkGridContext(
  project: MapProject,
  surface: TerrainSurface | undefined,
  nodeMap: Map<string, MapNode>,
  cx: number,
  cy: number,
  roadSegments: readonly RoadSegmentRef[],
): ChunkGridContext {
  const N = PLACEMENT_BLOCKS_PER_CHUNK;
  const total = N * N;
  const bounds = chunkBounds(cx, cy);
  // 数百の領域をブロックごとに調べないよう、チャンクに掛かるものへ先に絞る
  const areas = project.zoningAreas.filter((area) => boundsOverlap(pointsBounds(area.polygon), bounds));
  const roads = getChunkRoadBlocks(project, nodeMap, cx, cy);
  const ctx: ChunkGridContext = {
    blocked: new Uint8Array(total),
    // 施設の周囲を書き足すので、使い回す元の配列は渡さない
    graphBlocked: roads.blocked.slice(),
    steepSlope: getChunkSteepSlopes(surface, cx, cy),
    occupied: new Uint8Array(total),
    roles: [],
    zoneIds: [],
    streetscapes: [],
    mergeDensities: [],
    heightMults: new Float32Array(total),
    facings: roads.facings,
    surfaceKinds: [],
    roadSegments: roadSegmentsAround(roadSegments, bounds),
  };

  for (let by = 0; by < N; by++) {
    for (let bx = 0; bx < N; bx++) {
      populateChunkBlockContext(project, roads, cx, cy, bx, by, areas, ctx);
    }
  }
  blockDriveInFacilities(project, cx, cy, ctx.blocked, ctx.graphBlocked);
  return ctx;
}

/**
 * 候補のパーキング矩形が既存の建物コリジョンや他パーキングと重なるか判定する
 * @param rect 候補矩形（中心座標）
 * @param out 出力アキュムレータ
 * @returns 重なる場合 true
 */
function overlapsExistingStructureForParking(rect: ParkingRect, out: EnvOutputAccumulator): boolean {
  for (const b of out.buildings) {
    for (const part of b.collisionParts) {
      if (parkingRectsOverlap(rect, part, 0.2)) return true;
    }
  }
  for (const p of out.parkingLots) {
    if (parkingRectsOverlap(rect, p, 0.2)) return true;
  }
  return false;
}

/**
 * 置き換え条件に応じて建物またはタイムズ風パーキングを出力へ追加する
 * @param building 生成された建物記述子
 * @param hash 決定論的ハッシュ
 * @param roadSegments 建物の近くの道路の線分
 * @param out 出力アキュムレータ
 */
function emitBuildingOrParking(
  building: ProceduralBuildingDescriptor,
  hash: number,
  roadSegments: readonly RoadSegmentRef[],
  out: EnvOutputAccumulator,
): void {
  if (shouldReplaceBuildingWithParking(building, hash)) {
    const rect = { x: building.x, y: building.y, w: building.w, d: building.d };
    const roadFacing = resolveParkingRoadFacing(rect, roadSegments);
    const hitsRoad =
      out.carriagewayMask !== undefined &&
      overlapsCarriageway(out.carriagewayMask, rect.x, rect.y, rect.w * 0.5, rect.d * 0.5);
    if (roadFacing !== null && !hitsRoad && !overlapsExistingStructureForParking(rect, out)) {
      out.parkingLots.push(
        buildParkingLotDescriptor({
          cx: building.cx,
          cy: building.cy,
          bx: building.bx,
          by: building.by,
          x: building.x,
          y: building.y,
          w: building.w,
          d: building.d,
          baseZ: building.baseZ,
          facingRad: roadFacing,
          hash,
        }),
      );
      return;
    }
  }
  out.buildings.push(building);
}

/**
 * 袖看板のある建物を、夜にネオンの色で光らせる（building_variety §1 の `nightlife`）
 * @param buildings 建物
 */
function lightUpSigns(buildings: readonly ProceduralBuildingDescriptor[]): void {
  for (const building of buildings) {
    if (building.projectingSigns) building.neonSigns = true;
  }
}

/**
 * 道路などに掛かり、広場の舗装にするブロックか。森のあるマップでは、公園・緑地を道路際まで緑のままにする
 * @param project マッププロジェクト
 * @param ctx チャンクグリッド文脈
 * @param idx ブロックの番号
 * @returns 舗装にするなら true
 */
function isPavedRoadside(project: MapProject, ctx: ChunkGridContext, idx: number): boolean {
  if (!ctx.graphBlocked[idx]) return false;
  return !(project.spec.forestParks && ctx.roles[idx] === 'park');
}

/**
 * 1 ブロックに水域・広場・公園・駅・建物（またはパーキング）を配置する
 * @param project マッププロジェクト
 * @param nodeMap ノード辞書
 * @param surface 地形表面
 * @param ctx チャンクグリッド文脈
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param bx ブロック X
 * @param by ブロック Y
 * @param out 出力先アキュムレータ
 */
function placeSingleBlock(
  project: MapProject,
  nodeMap: Map<string, MapNode>,
  surface: TerrainSurface | undefined,
  ctx: ChunkGridContext,
  cx: number,
  cy: number,
  bx: number,
  by: number,
  out: EnvOutputAccumulator,
): void {
  const N = PLACEMENT_BLOCKS_PER_CHUNK;
  const idx = by * N + bx;
  if (ctx.occupied[idx]) return;
  const role = ctx.roles[idx];
  const hash = hashInt(cx * N + bx, cy * N + by, role.length, project.spec.seed);

  if (isPavedRoadside(project, ctx, idx)) {
    markSpanOccupied(ctx, bx, by, [1, 1], 'plaza');
    placePlazaSpan(project, surface, cx, cy, bx, by, [1, 1], out);
    return;
  }
  if (role === 'water') {
    placeWaterBlock(surface, ctx, cx, cy, bx, by, out);
    return;
  }
  if (ctx.steepSlope[idx]) {
    placeParkBlock(project, nodeMap, surface, ctx, cx, cy, bx, by, hash, out);
    return;
  }

  const kind = pickWeighted(ROLE_STRUCTURE_WEIGHTS[role], hash);
  if (kind === 'park_greenery') {
    placeParkBlock(project, nodeMap, surface, ctx, cx, cy, bx, by, hash, out);
    return;
  }
  if (kind === 'plaza_pavement') {
    markSpanOccupied(ctx, bx, by, [1, 1], 'plaza');
    placePlazaSpan(project, surface, cx, cy, bx, by, [1, 1], out);
    return;
  }

  const span = tryMergeSpan(ctx, bx, by, role, hash);
  markSpanOccupied(ctx, bx, by, span, 'plaza');
  placePlazaSpan(project, surface, cx, cy, bx, by, span, out);
  if (out.skipBuildings) return;
  const heightMultiplier = ctx.heightMults[idx];
  const design = pickBuildingDesign(kind, ctx.streetscapes[idx], { span, heightMultiplier }, hash);
  const buildings = createBuildingsForSpan(
    {
      project,
      nodeMap,
      surface,
      cx,
      cy,
      bx,
      by,
      span,
      heightMultiplier,
      facingRad: ctx.facings[idx],
      hash,
      roadSegments: ctx.roadSegments,
      grassOut: out.includeVisualDetails ? out.grassClumps : undefined,
    },
    design,
  );
  if (ctx.streetscapes[idx] === 'nightlife') lightUpSigns(buildings);
  for (const [i, building] of buildings.entries()) emitBuildingOrParking(building, hash + i, ctx.roadSegments, out);
}

/**
 * チャンクの地表種別をマップ全体の格子へ書き写す
 * @param kinds チャンクの地表種別（行優先）
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param grid マップ全体の格子（無ければ何もしない）
 */
function copyChunkSurfaceKinds(
  kinds: readonly SurfaceKind[],
  cx: number,
  cy: number,
  grid: SurfaceKind[][] | null,
): void {
  if (!grid) return;
  const N = PLACEMENT_BLOCKS_PER_CHUNK;
  for (let by = 0; by < N; by++) {
    const rowOff = by * N;
    const dstRow = grid[cy * N + by];
    for (let bx = 0; bx < N; bx++) dstRow[cx * N + bx] = kinds[rowOff + bx];
  }
}

/**
 * 1 チャンク分の構造物と緑地・広場・水域・Dual-Grid 境界を配置する
 * @param project マッププロジェクト
 * @param surface 地形表面
 * @param nodeMap ノード辞書
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param out 出力先アキュムレータ
 * @returns チャンクの地表種別（行優先）
 */
function populateChunk(
  project: MapProject,
  surface: TerrainSurface | undefined,
  nodeMap: Map<string, MapNode>,
  cx: number,
  cy: number,
  out: EnvOutputAccumulator,
): readonly SurfaceKind[] {
  const N = PLACEMENT_BLOCKS_PER_CHUNK;
  const ctx = buildChunkGridContext(project, surface, nodeMap, cx, cy, out.roadSegments);
  const firstBuilding = out.buildings.length;
  placeLandmarks(project, surface, ctx, cx, cy, out);
  placeStationPrecinct(project, surface, ctx, cx, cy, out);
  placeMergedStationComplexes(project, nodeMap, surface, ctx, cx, cy, out);
  for (let by = 0; by < N; by++) {
    for (let bx = 0; bx < N; bx++) {
      placeSingleBlock(project, nodeMap, surface, ctx, cx, cy, bx, by, out);
    }
  }
  if (out.includeVisualDetails) markBlindSides(out.buildings.slice(firstBuilding));
  copyChunkSurfaceKinds(ctx.surfaceKinds, cx, cy, out.surfaceGrid);
  return ctx.surfaceKinds;
}

/** チャンクの地表種別と、求めたときの入力 */
interface ChunkKindsEntry {
  inputs: readonly unknown[];
  kinds: Map<string, readonly SurfaceKind[]>;
}

/** 道路形状ごとの地表種別（区画・地形などが変わったら求め直す） */
const chunkKindsCache = new WeakMap<RoadLayout, ChunkKindsEntry>();

/**
 * 作るチャンクの番号
 * @param project マッププロジェクト
 * @param filter 作るチャンク（省略時は全部）
 * @returns 番号（行優先）
 */
function targetChunks(project: MapProject, filter?: ReadonlySet<string>): Array<[number, number]> {
  const { chunksX, chunksY } = project.spec;
  return Array.from({ length: chunksX * chunksY }, (_, i): [number, number] => [
    i % chunksX,
    Math.floor(i / chunksX),
  ]).filter((chunk) => !filter || filter.has(chunk.join()));
}

/**
 * 処理名: 周りのチャンクの地表種別の補充
 *
 * 処理概要:
 * 作るチャンクの周り 8 チャンクの地表種別を求め、マップ全体の格子へ書き足す
 *
 * 実装理由:
 * 一部のチャンクだけを作るときも、チャンクの境で水際や公園の縁の形を隣と一致させるため
 * @param project マッププロジェクト
 * @param surface 地形表面
 * @param nodeMap ノード辞書
 * @param chunks 作ったチャンク
 * @param out 生成中の出力先（駅・目印の建物の計画と、書き足す格子）
 */
function fillNeighborKinds(
  project: MapProject,
  surface: TerrainSurface | undefined,
  nodeMap: Map<string, MapNode>,
  chunks: ReadonlyArray<readonly [number, number]>,
  out: EnvOutputAccumulator,
): void {
  const { spec, terrainCells, tileRoles, zoningAreas, objects } = project;
  const inputs = [spec, terrainCells, tileRoles, zoningAreas, objects];
  const layout = getCachedRoadLayout(project.nodes, project.edges);
  let entry = chunkKindsCache.get(layout);
  if (!entry || entry.inputs.some((input, i) => input !== inputs[i])) {
    entry = { inputs, kinds: new Map() };
    chunkKindsCache.set(layout, entry);
  }
  const done = new Set(chunks.map((chunk) => chunk.join()));
  const around = new Set(
    chunks.flatMap(([cx, cy]) => [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => `${cx + dx},${cy + dy}`))),
  );
  const { stationPlan, landmarkPlan, roadSegments } = out;
  for (const [cx, cy] of targetChunks(project, around)) {
    const key = `${cx},${cy}`;
    if (done.has(key)) continue;
    let kinds = entry.kinds.get(key);
    if (!kinds) {
      const scratch = createAccumulator({
        includeVisualDetails: false,
        skipBuildings: true,
        roadSegments,
        surfaceGrid: null,
      });
      kinds = populateChunk(project, surface, nodeMap, cx, cy, Object.assign(scratch, { stationPlan, landmarkPlan }));
      entry.kinds.set(key, kinds);
    }
    copyChunkSurfaceKinds(kinds, cx, cy, out.surfaceGrid);
  }
}

/**
 * チャンク単位でプロシージャル構造物・公園緑地・広場・水域・草パッチ・擁壁を生成する
 * @param project マッププロジェクト
 * @param options 生成オプション
 * @returns プロシージャル環境記述子
 */
export function buildProceduralEnvironment(
  project: MapProject,
  options?: ProceduralEnvironmentOptions,
): ProceduralEnvironmentResult {
  const chunks = generateProceduralEnvironment(project, options);
  let step = chunks.next();
  while (!step.done) step = chunks.next();
  return step.value;
}

/**
 * マップ全体の駅を求めて出力先に付ける（ホームなどの立体は、見た目を作るときだけ結果に含める）
 * @param project マッププロジェクト
 * @param nodeMap ノード辞書
 * @param surface 地形表面
 * @param out 出力先アキュムレータ
 */
function attachStations(
  project: MapProject,
  nodeMap: Map<string, MapNode>,
  surface: TerrainSurface | undefined,
  out: EnvOutputAccumulator,
): void {
  out.stationPlan = planStations(project, nodeMap, surface);
  if (out.includeVisualDetails && out.stationPlan) out.stations = out.stationPlan.structure;
}

/** 地表の仕上げの条件 */
interface GroundFinish {
  /** 作るチャンク（省略時は全部） */
  filter?: ReadonlySet<string>;
  /** 水面セルが渡されておらず、ここで求めるか */
  needsWater: boolean;
  /** 全域の水面セルを求めないか */
  skipGlobal: boolean;
}

/**
 * 全チャンクの種別が決まった後に、水面セルを求め、種別の境界をなだらかにする
 * @param project マッププロジェクト
 * @param surface 地形表面
 * @param nodeMap ノード辞書
 * @param finish 仕上げの条件
 * @param out 出力先（格子が無ければ何もしない）
 */
function finishGround(
  project: MapProject,
  surface: TerrainSurface | undefined,
  nodeMap: Map<string, MapNode>,
  finish: GroundFinish,
  out: EnvOutputAccumulator,
): void {
  const { surfaceGrid } = out;
  if (!surfaceGrid) return;
  const { filter, needsWater, skipGlobal } = finish;
  const chunks = targetChunks(project, filter);
  if (filter) fillNeighborKinds(project, surface, nodeMap, chunks, out);
  if (needsWater && (filter || !skipGlobal)) {
    const cells = collectDualWaterCells(project, surface, surfaceGrid);
    // 一部のチャンクだけを作るときは、その分だけを残す
    out.dualWaterCells = filter
      ? cells.filter((c) => filter.has(`${Math.floor(c.cx / CHUNK_METERS)},${Math.floor(c.cy / CHUNK_METERS)}`))
      : cells;
  }
  smoothGroundEdges(project, surface, surfaceGrid, chunks, out);
}

/**
 * チャンク単位の環境生成を進める。中断や実行間隔は呼び出し元が管理する。
 * @param project マッププロジェクト
 * @param options 生成オプション
 * @yields {void} 1チャンク分の生成後に制御を返す
 * @returns チャンク間で一時停止できる環境生成
 */
export function* generateProceduralEnvironment(
  project: MapProject,
  options?: ProceduralEnvironmentOptions,
): Generator<void, ProceduralEnvironmentResult, void> {
  const includeVisualDetails = options?.includeVisualDetails ?? true;
  const surface = options?.cachedSurface ?? projectSurface(project);
  const nodeMap = new Map<string, MapNode>(project.nodes.map((n) => [n.id, n]));
  const precomputed = project.precomputed;
  const water = options?.cachedDualWaterCells ?? precomputed?.dualWaterCells;
  const skipGlobal = Boolean(options?.skipGlobalWaterAndWalls);
  const out = createAccumulator({
    includeVisualDetails,
    roadSegments: collectRoadSegments(project),
    surfaceGrid: includeVisualDetails ? createEmptySurfaceGrid(project) : null,
  });
  if (water) out.dualWaterCells = water.slice();
  out.carriagewayMask = options?.cachedCarriagewayMask;
  attachStations(project, nodeMap, surface, out);
  out.landmarkPlan = planLandmarks(project, surface);
  if (includeVisualDetails) {
    const river = getRiverLevels(project.nodes, project.edges, surface);
    if (river) out.riverStrips = collectRiverStrips(river);
    out.carriagewayMask ??= buildGroundCarriagewayMask(project, surface);
    if (!skipGlobal) out.retainingWalls = collectRetainingWalls(project, surface);
  }

  yield* populateAllChunks(project, surface, nodeMap, out, options?.chunkKeysFilter);
  finishGround(project, surface, nodeMap, { filter: options?.chunkKeysFilter, needsWater: !water, skipGlobal }, out);
  // 判定用の全体格子は結果に含めない
  out.surfaceGrid = null;
  delete out.stationPlan;
  delete out.landmarkPlan;

  return out;
}

interface SurfaceKindGridCacheEntry {
  nodesRef: MapProject['nodes'];
  edgesRef: MapProject['edges'];
  cellsRef: MapProject['terrainCells'];
  tileRolesRef: MapProject['tileRoles'];
  zonesRef: MapProject['zoningAreas'];
  grid: SurfaceKind[][];
}

const surfaceKindGridCache = new WeakMap<MapProject, SurfaceKindGridCacheEntry>();

/**
 * 公園・広場・水域の各配置ブロック種別グリッド（[gy][gx]）のみを軽量に構築する。
 * WalkSurfaceIndex が公園・広場パッドの接地面高さ (+0.12m) を道路・建物と一致して判定するために実装。
 * 同一プロジェクトに対する重複構築を防ぐため WeakMap でキャッシュする。
 * @param project マッププロジェクト
 * @returns 配置ブロック種別グリッド
 */
export function buildSurfaceKindGrid(project: MapProject): SurfaceKind[][] {
  const cached = surfaceKindGridCache.get(project);
  if (
    cached &&
    cached.nodesRef === project.nodes &&
    cached.edgesRef === project.edges &&
    cached.cellsRef === project.terrainCells &&
    cached.tileRolesRef === project.tileRoles &&
    cached.zonesRef === project.zoningAreas
  ) {
    return cached.grid;
  }
  const surface = projectSurface(project);
  const nodeMap = new Map<string, MapNode>(project.nodes.map((n) => [n.id, n]));
  const grid = createEmptySurfaceGrid(project);
  const out = createAccumulator({
    includeVisualDetails: false,
    skipBuildings: true,
    roadSegments: collectRoadSegments(project),
    surfaceGrid: grid,
  });
  out.stationPlan = planStations(project, nodeMap, surface);
  out.landmarkPlan = planLandmarks(project, surface);
  const chunks = populateAllChunks(project, surface, nodeMap, out);
  while (!chunks.next().done) {
    // 表面種別の判定では全チャンクを同期で処理する。
  }
  surfaceKindGridCache.set(project, {
    nodesRef: project.nodes,
    edgesRef: project.edges,
    cellsRef: project.terrainCells,
    tileRolesRef: project.tileRoles,
    zonesRef: project.zoningAreas,
    grid,
  });
  return grid;
}

/**
 * 全域の水面セルを、描画メッシュを作らずに求める。部分描画でも隣接地形を正しく参照できる。
 * @param project マッププロジェクト
 * @returns チャンク境界を含む全域の水面セル
 */
export function buildProjectDualWaterCells(project: MapProject): readonly DualWaterCellDescriptor[] {
  if (project.precomputed?.dualWaterCells) return project.precomputed.dualWaterCells;
  const surface = projectSurface(project);
  return collectDualWaterCells(project, surface, buildSurfaceKindGrid(project));
}

/**
 * マップエディタ保存・出力時に、データ量が爆発しない範囲で事前計算メタデータを付与する。
 * 配置オブジェクトの地形標高 Z・Dual-Grid 水域セルを事前解決してランタイム負荷を軽減する。
 * 道路線分は曲線レイアウトからランタイムで再構築するため出力しない（旧データの precomputed.roadSegments は再保存時に消える）。
 * @param project 元のマッププロジェクト
 * @returns 事前計算メタデータ付きのマッププロジェクト
 */
export function precomputeMapProject(project: MapProject): MapProject {
  const surface = projectSurface(project);
  const env = buildProceduralEnvironment({ ...project, precomputed: undefined });
  const objects = project.objects?.map((obj) =>
    obj.heightMode === 'manual' || !surface ? obj : { ...obj, z: surface.meshHeightAt(obj.x, obj.y) },
  );

  return {
    ...project,
    objects,
    precomputed: {
      objectZPrebaked: true,
      dualWaterCells: env.dualWaterCells,
    },
  };
}
