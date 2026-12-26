/**
 * 建物の敷地の形・寸法・当たり判定
 */
import { signedArea } from '../../math/bounds';
import {
  CHUNK_METERS,
  type MapNode,
  type MapProject,
  PLACEMENT_BLOCKS_PER_CHUNK,
  PLACEMENT_BLOCK_METERS,
} from '../../schema/mapSchema';
import type { TerrainSurface } from '../../terrain/terrainSurface';
import type { BuildingDesign, PlanRect } from './buildings/BuildingDesign';
import { LOT_GAP } from './buildings/downtownDesigns';
import {
  buildingRect,
  clipPolygonHalfPlane,
  computePolygonCenterAndSize,
  roundAcutePolygonCorners,
} from './PolygonOps';
import { buildProjectingSigns } from './ProjectingSigns';
import { clipPolygonByRoadClearances, computeRoadAlignedPolygon, setbackBuildingFromSidewalk } from './RoadClearance';
import { ROOF_COLORS, ROOF_HEIGHTS, hashInt } from './StructureCatalog';
import type {
  BuildingCollisionPart,
  ChunkGridContext,
  FootprintShape,
  GrassClumpPlacement,
  ProceduralBuildingDescriptor,
  RoadSegmentRef,
  ZoneRole,
} from './StructureTypes';
import { pushGrassClumpsInRect, sampleRectTerrainMinMax } from './SurfacePads';

/** 戸建ての庭に植える草の株数の候補 */
const GARDEN_GRASS_COUNTS = [8, 9, 10, 11, 12, 13, 14] as const;

/**
 * 指定スパンが空きブロックに収まるか判定する
 * @param ctx チャンクグリッド文脈
 * @param bx 左上ブロック X
 * @param by 左上ブロック Y
 * @param role 要求ロール
 * @param zoneId ゾーニング ID
 * @param sw 幅スパン
 * @param sh 奥行スパン
 * @returns 収まる場合 true
 */
function canFitMergeSpan(
  ctx: ChunkGridContext,
  bx: number,
  by: number,
  role: ZoneRole,
  zoneId: string,
  sw: number,
  sh: number,
): boolean {
  const N = PLACEMENT_BLOCKS_PER_CHUNK;
  // 下へはみ出すブロックは用途が無いので、下の照合で外れる
  if (bx + sw > N) return false;
  for (let dy = 0; dy < sh; dy++) {
    const rowOff = (by + dy) * N + bx;
    for (let dx = 0; dx < sw; dx++) {
      const idx = rowOff + dx;
      if (ctx.blocked[idx] || ctx.occupied[idx] || ctx.roles[idx] !== role || ctx.zoneIds[idx] !== zoneId) {
        return false;
      }
    }
  }
  return true;
}

/** 隣のブロックと結合してよい用途 */
const MERGE_ROLES: ReadonlySet<ZoneRole> = new Set(['office', 'commercial', 'industrial', 'station']);

/** 結合する大きさの候補（大きい順。細長い 3×1 は最大級のビルだけ） */
const HUGE_SPANS: ReadonlyArray<[number, number]> = [
  [3, 3],
  [3, 2],
  [2, 3],
  [2, 2],
  [3, 1],
  [1, 3],
  [2, 1],
  [1, 2],
];
const LARGE_SPANS: ReadonlyArray<[number, number]> = [
  [3, 2],
  [2, 3],
  [2, 2],
  [2, 1],
  [1, 2],
];
const MEDIUM_SPANS = LARGE_SPANS.slice(2);
const SMALL_SPANS = LARGE_SPANS.slice(3);

/**
 * ロールとハッシュ値から結合スパン候補列を決定する
 * @param role ロール
 * @param hash ハッシュ値
 * @returns 候補スパン配列
 */
function resolveMergeCandidates(role: ZoneRole, hash: number): ReadonlyArray<[number, number]> {
  if (role === 'office') {
    if (hash % 4 === 0) return HUGE_SPANS;
    return hash % 2 === 0 ? LARGE_SPANS : MEDIUM_SPANS;
  }
  if (hash % 3 === 0) return LARGE_SPANS;
  return hash % 2 === 0 ? MEDIUM_SPANS : SMALL_SPANS;
}

/**
 * 結合する大きさの候補（区画に密度の指定があれば、用途によらず密度で決める）
 * @param role ロール
 * @param density 結合の密度
 * @param hash ハッシュ値
 * @returns 候補（大きい順。結合しないなら空）
 */
function mergeCandidates(role: ZoneRole, density: number | undefined, hash: number): ReadonlyArray<[number, number]> {
  if (density !== undefined) {
    const limit = mergeSpanLimit(density, hash);
    return HUGE_SPANS.filter(([sw, sh]) => sw * sh <= limit);
  }
  return MERGE_ROLES.has(role) ? resolveMergeCandidates(role, hash) : [];
}

/** 結合する敷地の広さの上限 [ブロック]（3×3） */
const MAX_SPAN_AREA = 9;

/**
 * 結合の密度から、1 棟にまとめる広さの上限を決める（密度が高いほど、結合する確率と広さが上がる）
 * @param density 結合の密度（0〜1）
 * @param hash ハッシュ値
 * @returns ブロック数（1 なら結合しない）
 */
export function mergeSpanLimit(density: number, hash: number): number {
  const roll = ((hash >>> 9) % 1000) / 1000;
  return roll < density ? 1 + Math.ceil(density * (MAX_SPAN_AREA - 1)) : 1;
}

/**
 * 高密度ゾーンで隣接ブロック結合（2x2 / 2x1 / 1x2）を試行する
 * @param ctx チャンクグリッド文脈
 * @param bx ブロック X
 * @param by ブロック Y
 * @param role ロール
 * @param hash ハッシュ値
 * @returns 決定された [sw, sh] スパン
 */
export function tryMergeSpan(
  ctx: ChunkGridContext,
  bx: number,
  by: number,
  role: ZoneRole,
  hash: number,
): [number, number] {
  const idx = by * PLACEMENT_BLOCKS_PER_CHUNK + bx;
  const zoneId = ctx.zoneIds[idx];
  for (const [sw, sh] of mergeCandidates(role, ctx.mergeDensities[idx], hash)) {
    if (canFitMergeSpan(ctx, bx, by, role, zoneId, sw, sh)) return [sw, sh];
  }
  return [1, 1];
}

/**
 * R面・バレル型（rounded_barrel）建物の8角形フットプリント頂点列を生成する
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param w 幅
 * @param d 奥行
 * @returns 8角形頂点列
 */
export function buildRoundedBarrelPolygon(cx: number, cy: number, w: number, d: number): Array<[number, number]> {
  const hw = w * 0.5;
  const hd = d * 0.5;
  const r = Math.min(hw, hd) * 0.45;
  return [
    [cx - hw + r, cy + hd],
    [cx + hw - r, cy + hd],
    [cx + hw, cy + hd - r],
    [cx + hw, cy - hd + r],
    [cx + hw - r, cy - hd],
    [cx - hw + r, cy - hd],
    [cx - hw, cy - hd + r],
    [cx - hw, cy + hd - r],
  ];
}

/**
 * テトリスミノ形状の構成矩形配列を返す
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param w 全体幅
 * @param d 全体奥行
 * @param shape 平面形状
 * @returns 構成矩形配列
 */
function buildCollisionParts(
  cx: number,
  cy: number,
  w: number,
  d: number,
  shape: FootprintShape,
): BuildingCollisionPart[] {
  const hw = w * 0.25;
  const hd = d * 0.25;
  if (shape === 'tetromino_l') {
    return [
      { x: cx - hw, y: cy, w: w * 0.5, d },
      { x: cx + hw, y: cy + hd, w: w * 0.5, d: d * 0.5 },
    ];
  }
  if (shape === 'tetromino_t') {
    return [
      { x: cx, y: cy - hd, w, d: d * 0.5 },
      { x: cx, y: cy + hd, w: w * 0.5, d: d * 0.5 },
    ];
  }
  if (shape === 'tetromino_z') {
    return [
      { x: cx - hw, y: cy - hd, w: w * 0.5, d: d * 0.5 },
      { x: cx + hw, y: cy + hd, w: w * 0.5, d: d * 0.5 },
      { x: cx, y: cy, w: w * 0.5, d: d * 0.5 },
    ];
  }
  return [{ x: cx, y: cy, w, d }];
}

/** 建物を建てる敷地 */
export interface BuildingSite {
  project: MapProject;
  nodeMap: Map<string, MapNode>;
  surface: TerrainSurface | undefined;
  /** チャンクと、チャンク内の左上のブロック */
  cx: number;
  cy: number;
  bx: number;
  by: number;
  /** 占有する配置ブロックの数 [幅, 奥行] */
  span: [number, number];
  heightMultiplier: number;
  /** 正面（道路側）の向き */
  facingRad: number;
  hash: number;
  roadSegments: ReadonlyArray<RoadSegmentRef>;
  /** 庭の草の出力先 */
  grassOut: GrassClumpPlacement[] | undefined;
}

/**
 * 庭に草を植える
 * @param site 敷地
 * @param x 敷地の中心 X
 * @param y 敷地の中心 Y
 */
function plantGarden(site: BuildingSite, x: number, y: number): void {
  const { project, nodeMap, surface, bx, by, hash, grassOut } = site;
  if (!grassOut) return;
  pushGrassClumpsInRect(
    project,
    nodeMap,
    grassOut,
    surface,
    x,
    y,
    PLACEMENT_BLOCK_METERS * 0.94,
    PLACEMENT_BLOCK_METERS * 0.94,
    GARDEN_GRASS_COUNTS[hash % GARDEN_GRASS_COUNTS.length],
    project.spec.seed + bx * 13 + by * 37,
  );
}

/** 道路を避けて確定した平面 */
interface ClearedFootprint extends PlanRect {
  footprintShape: FootprintShape;
  footprintPolygon?: Array<[number, number]>;
}

/**
 * 歩道クリアランスを考慮して建物の平面多角形と矩形サイズを確定する
 * @param bxPos 初期中心 X
 * @param byPos 初期中心 Y
 * @param w 初期幅
 * @param d 初期奥行
 * @param followsRoadAngle 斜めの道路に合わせて角を落とすか
 * @param initialShape 初期平面形状
 * @param roadSegments 道路線分列
 * @returns 調整後の位置・形状・多角形（歩道と干渉して生成不可なら null）
 */
function resolveRoadClearedFootprint(
  bxPos: number,
  byPos: number,
  w: number,
  d: number,
  followsRoadAngle: boolean,
  initialShape: FootprintShape,
  roadSegments: ReadonlyArray<RoadSegmentRef>,
): ClearedFootprint | null {
  const alignedPoly =
    initialShape === 'box' && followsRoadAngle
      ? computeRoadAlignedPolygon(bxPos, byPos, w, d, roadSegments)
      : undefined;
  const clearanceResult = clipPolygonByRoadClearances(
    alignedPoly ?? buildingRect(bxPos, byPos, w, d),
    bxPos,
    byPos,
    roadSegments,
  );
  if (clearanceResult === 'remove') return null;
  if (!clearanceResult.clipped) {
    return { x: bxPos, y: byPos, w, d, footprintShape: initialShape, footprintPolygon: alignedPoly };
  }
  const poly = roundAcutePolygonCorners(clearanceResult.poly);
  const newArea = Math.abs(signedArea(poly));
  const bbox = computePolygonCenterAndSize(poly);
  if (newArea < Math.max(24, w * d * 0.35) || bbox.w < 4.0 || bbox.d < 4.0) {
    return null;
  }
  return {
    x: bbox.x,
    y: bbox.y,
    w: bbox.w,
    d: bbox.d,
    footprintShape: 'box',
    footprintPolygon: poly,
  };
}

/** 分けた敷地の最小の一辺 [m]・最小の面積 [m²] */
const MIN_LOT_SIDE = 4;
const MIN_LOT_AREA = 20;

/**
 * 平面を表通りに沿って分ける（狭すぎる敷地ができるなら分けない）
 * @param plan 平面
 * @param alongX 東西に並べるか
 * @param count 棟数
 * @returns 分けた平面
 */
function splitIntoLots(plan: ClearedFootprint, alongX: boolean, count: number): ClearedFootprint[] {
  if (count <= 1) return [plan];
  const { x, y, w, d, footprintPolygon } = plan;
  const ring = footprintPolygon ?? buildingRect(x, y, w, d);
  const frontage = alongX ? w : d;
  const width = (frontage - LOT_GAP * (count - 1)) / count;
  const [nx, ny] = alongX ? [1, 0] : [0, 1];
  const lots: ClearedFootprint[] = [];
  for (let i = 0; i < count; i++) {
    const from = -frontage / 2 + i * (width + LOT_GAP);
    const half = clipPolygonHalfPlane(ring, x, y, nx, ny, from + width);
    const poly = clipPolygonHalfPlane(half, x, y, -nx, -ny, -from);
    if (poly.length < 3 || Math.abs(signedArea(poly)) < MIN_LOT_AREA) return [plan];
    const box = computePolygonCenterAndSize(poly);
    if (Math.min(box.w, box.d) < MIN_LOT_SIDE) return [plan];
    lots.push({ ...box, footprintShape: 'box', ...(footprintPolygon ? { footprintPolygon: poly } : {}) });
  }
  return lots;
}

/**
 * 確定した平面に建物を立ち上げる
 * @param site 敷地
 * @param design 建物の型
 * @param plan 平面
 * @param hash 棟のハッシュ値
 * @returns 建物記述子
 */
function raiseBuilding(
  site: BuildingSite,
  design: BuildingDesign,
  plan: ClearedFootprint,
  hash: number,
): ProceduralBuildingDescriptor {
  const { surface, facingRad, roadSegments } = site;
  const { kind } = design;
  const { x, y, w, d, footprintShape, footprintPolygon } = plan;
  const { minZ, centerZ } = sampleRectTerrainMinMax(surface, x, y, w, d);
  const roofShape = footprintShape === 'box' && !footprintPolygon ? design.roofShape(hash) : 'flat_parapet';
  const roofPalette = ROOF_COLORS[roofShape];
  const { heightMultiplier } = site;
  const layers = design
    .buildLayers(roofShape, { minZ, baseZ: centerZ, heightMultiplier, hash, shortSide: Math.min(w, d) })
    .filter((l) => l.height > 0.05);
  const collisionParts = buildCollisionParts(x, y, w, d, footprintShape);
  const projectingSigns = buildProjectingSigns(
    x,
    y,
    w,
    d,
    facingRad,
    kind,
    layers,
    hash,
    roadSegments,
    footprintPolygon,
    footprintShape.startsWith('tetromino_') ? collisionParts : undefined,
  );

  return {
    kind,
    footprintShape,
    cx: site.cx,
    cy: site.cy,
    bx: site.bx,
    by: site.by,
    x,
    y,
    w,
    d,
    baseZ: centerZ,
    facingRad,
    colorHex: design.wallColor(hash),
    roofShape,
    roofHeight: ROOF_HEIGHTS[roofShape],
    roofColorHex: roofPalette[(hash >> 5) % roofPalette.length],
    layers,
    collisionParts,
    ...(footprintPolygon ? { footprintPolygon } : {}),
    ...(projectingSigns ? { projectingSigns } : {}),
    ...(design.hasBlindSides ? { blindSides: [] } : {}),
  };
}

/**
 * 敷地に、指定した型の建物を建てる
 * @param site 敷地
 * @param design 建物の型
 * @returns 建物記述子（歩道と干渉して建てられない場合は空。敷地を分ける型では複数）
 */
export function createBuildingsForSpan(site: BuildingSite, design: BuildingDesign): ProceduralBuildingDescriptor[] {
  const { cx, cy, bx, by, span, facingRad, hash, roadSegments } = site;
  const [sw, sh] = span;
  const centerX = cx * CHUNK_METERS + (bx + sw * 0.5) * PLACEMENT_BLOCK_METERS;
  const centerY = cy * CHUNK_METERS + (by + sh * 0.5) * PLACEMENT_BLOCK_METERS;
  if (design.hasGarden) plantGarden(site, centerX, centerY);
  const lot = {
    x: centerX,
    y: centerY,
    w: sw * PLACEMENT_BLOCK_METERS - 2.0,
    d: sh * PLACEMENT_BLOCK_METERS - 2.0,
  };
  const raw = design.plan(lot, hash);
  const setback = setbackBuildingFromSidewalk(raw.x, raw.y, raw.w, raw.d, roadSegments);
  const cleared = resolveRoadClearedFootprint(
    setback.x,
    setback.y,
    setback.w,
    setback.d,
    design.followsRoadAngle,
    design.footprintShape(span, hash),
    roadSegments,
  );
  if (!cleared) return [];
  const alongX = Math.abs(Math.sin(facingRad)) > Math.abs(Math.cos(facingRad));
  const count = design.lotCount(alongX ? cleared.w : cleared.d, hash);
  const lots = splitIntoLots(cleared, alongX, count);
  return lots.map((plan, i) => raiseBuilding(site, design, plan, lots.length > 1 ? hashInt(hash, i, 1, 0) : hash));
}
