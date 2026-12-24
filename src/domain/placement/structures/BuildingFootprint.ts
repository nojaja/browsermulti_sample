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
import { buildingRect, computePolygonCenterAndSize, roundAcutePolygonCorners } from './PolygonOps';
import { buildProjectingSigns } from './ProjectingSigns';
import { clipPolygonByRoadClearances, computeRoadAlignedPolygon, setbackBuildingFromSidewalk } from './RoadClearance';
import {
  BUILDING_PALETTES,
  ROOF_COLORS,
  ROOF_HEIGHTS,
  ROOF_WEIGHTS,
  buildBuildingLayers,
  pickWeighted,
} from './StructureCatalog';
import type {
  BuildingCollisionPart,
  BuildingKind,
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
  if (!MERGE_ROLES.has(role)) return [1, 1];
  const zoneId = ctx.zoneIds[by * PLACEMENT_BLOCKS_PER_CHUNK + bx];
  for (const [sw, sh] of resolveMergeCandidates(role, hash)) {
    if (canFitMergeSpan(ctx, bx, by, role, zoneId, sw, sh)) return [sw, sh];
  }
  return [1, 1];
}

const SQUARE2_SHAPES: readonly FootprintShape[] = [
  'tetromino_l',
  'tetromino_l',
  'tetromino_t',
  'tetromino_t',
  'tetromino_z',
  'rounded_barrel',
  'rounded_barrel',
  'box',
  'box',
  'box',
];

const RECT_SHAPES: readonly FootprintShape[] = [
  'rounded_barrel',
  'rounded_barrel',
  'box',
  'box',
  'box',
  'box',
  'box',
  'box',
  'box',
  'box',
];

/**
 * 建物種別・スパンから平面形状パターンを決定する
 * @param kind 建物種別
 * @param span 占有スパン
 * @param hash ハッシュ値
 * @returns 平面形状パターン
 */
function resolveFootprintShape(kind: BuildingKind, span: [number, number], hash: number): FootprintShape {
  if (kind !== 'office_building' && kind !== 'commercial_building') return 'box';
  const [sw, sh] = span;
  const pick = (hash >> 6) % 10;
  return sw >= 2 && sh >= 2 ? SQUARE2_SHAPES[pick] : RECT_SHAPES[pick];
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

/**
 * 建物種別に応じたフットプリント中心とサイズを算出する
 * @param project マッププロジェクト
 * @param nodeMap ノード辞書
 * @param surface 地形表面
 * @param centerX ブロック中心 X
 * @param centerY ブロック中心 Y
 * @param bx ブロック X
 * @param by ブロック Y
 * @param sw 幅スパン
 * @param sh 奥行スパン
 * @param kind 建物種別
 * @param hash ハッシュ値
 * @param grassOut 草パッチ出力先
 * @returns 座標・幅・奥行
 */
function resolveBuildingDimensions(
  project: MapProject,
  nodeMap: Map<string, MapNode>,
  surface: TerrainSurface | undefined,
  centerX: number,
  centerY: number,
  bx: number,
  by: number,
  sw: number,
  sh: number,
  kind: BuildingKind,
  hash: number,
  grassOut: GrassClumpPlacement[] | undefined,
): { x: number; y: number; w: number; d: number } {
  if (kind === 'detached_house') {
    const bxPos = centerX + (((hash >> 8) % 3) - 1) * 0.6;
    const byPos = centerY + (((hash >> 10) % 3) - 1) * 0.6;
    if (grassOut) {
      pushGrassClumpsInRect(
        project,
        nodeMap,
        grassOut,
        surface,
        centerX,
        centerY,
        PLACEMENT_BLOCK_METERS * 0.94,
        PLACEMENT_BLOCK_METERS * 0.94,
        GARDEN_GRASS_COUNTS[hash % GARDEN_GRASS_COUNTS.length],
        project.spec.seed + bx * 13 + by * 37,
      );
    }
    return { x: bxPos, y: byPos, w: 5.4 + (hash % 15) * 0.1, d: 5.4 + ((hash >> 4) % 15) * 0.1 };
  }
  if (kind === 'apartment_building') {
    return { x: centerX, y: centerY, w: 8.0, d: 5.8 };
  }
  return {
    x: centerX,
    y: centerY,
    w: sw * PLACEMENT_BLOCK_METERS - 2.0,
    d: sh * PLACEMENT_BLOCK_METERS - 2.0,
  };
}

/**
 * 歩道クリアランスを考慮して建物の平面多角形と矩形サイズを確定する
 * @param bxPos 初期中心 X
 * @param byPos 初期中心 Y
 * @param w 初期幅
 * @param d 初期奥行
 * @param kind 建物種別
 * @param initialShape 初期平面形状
 * @param roadSegments 道路線分列
 * @returns 調整後の位置・形状・多角形（歩道と干渉して生成不可なら null）
 */
function resolveRoadClearedFootprint(
  bxPos: number,
  byPos: number,
  w: number,
  d: number,
  kind: BuildingKind,
  initialShape: FootprintShape,
  roadSegments: ReadonlyArray<RoadSegmentRef>,
): {
  x: number;
  y: number;
  w: number;
  d: number;
  footprintShape: FootprintShape;
  footprintPolygon?: Array<[number, number]>;
} | null {
  const alignedPoly =
    initialShape === 'box' && kind !== 'detached_house'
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

/**
 * スパンに対応する建物記述子を生成する
 * @param project マッププロジェクト
 * @param nodeMap ノード辞書
 * @param surface 地形表面
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param bx ブロック X
 * @param by ブロック Y
 * @param span 占有スパン
 * @param kind 建物種別
 * @param heightMultiplier 高さ倍率
 * @param facingRad 正面向き
 * @param hash ハッシュ値
 * @param roadSegments 道路線分配列
 * @param grassOut 草パッチ出力先
 * @returns 建物記述子（歩道と干渉して生成不可な場合は null）
 */
export function createBuildingForSpan(
  project: MapProject,
  nodeMap: Map<string, MapNode>,
  surface: TerrainSurface | undefined,
  cx: number,
  cy: number,
  bx: number,
  by: number,
  span: [number, number],
  kind: BuildingKind,
  heightMultiplier: number,
  facingRad: number,
  hash: number,
  roadSegments: ReadonlyArray<RoadSegmentRef>,
  grassOut: GrassClumpPlacement[] | undefined,
): ProceduralBuildingDescriptor | null {
  const [sw, sh] = span;
  const centerX = cx * CHUNK_METERS + (bx + sw * 0.5) * PLACEMENT_BLOCK_METERS;
  const centerY = cy * CHUNK_METERS + (by + sh * 0.5) * PLACEMENT_BLOCK_METERS;
  const rawDim = resolveBuildingDimensions(
    project,
    nodeMap,
    surface,
    centerX,
    centerY,
    bx,
    by,
    sw,
    sh,
    kind,
    hash,
    grassOut,
  );
  const setbackDim = setbackBuildingFromSidewalk(rawDim.x, rawDim.y, rawDim.w, rawDim.d, roadSegments);
  const initialShape = resolveFootprintShape(kind, span, hash);
  const cleared = resolveRoadClearedFootprint(
    setbackDim.x,
    setbackDim.y,
    setbackDim.w,
    setbackDim.d,
    kind,
    initialShape,
    roadSegments,
  );
  if (!cleared) return null;
  const { x: bxPos, y: byPos, w, d, footprintShape, footprintPolygon } = cleared;

  const { minZ, centerZ } = sampleRectTerrainMinMax(surface, bxPos, byPos, w, d);
  const roofShape =
    footprintShape === 'box' && !footprintPolygon ? pickWeighted(ROOF_WEIGHTS[kind], hash >> 3) : 'flat_parapet';
  const palette = BUILDING_PALETTES[kind];
  const roofPalette = ROOF_COLORS[roofShape];
  const layers = buildBuildingLayers(kind, roofShape, minZ, centerZ, heightMultiplier, hash).filter(
    (l) => l.height > 0.05,
  );
  const collisionParts = buildCollisionParts(bxPos, byPos, w, d, footprintShape);
  const projectingSigns = buildProjectingSigns(
    bxPos,
    byPos,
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
    cx,
    cy,
    bx,
    by,
    x: bxPos,
    y: byPos,
    w,
    d,
    baseZ: centerZ,
    facingRad,
    colorHex: palette[hash % palette.length],
    roofShape,
    roofHeight: ROOF_HEIGHTS[roofShape],
    roofColorHex: roofPalette[(hash >> 5) % roofPalette.length],
    layers,
    collisionParts,
    ...(footprintPolygon ? { footprintPolygon } : {}),
    ...(projectingSigns ? { projectingSigns } : {}),
  };
}
