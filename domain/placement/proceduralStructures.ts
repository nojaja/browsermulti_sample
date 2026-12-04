import {
  CHUNK_METERS,
  type MapNode,
  type MapProject,
  PLACEMENT_BLOCK_METERS,
  PLACEMENT_BLOCKS_PER_CHUNK,
  TERRAIN_CELL_METERS,
  TERRAIN_CELLS_PER_CHUNK,
} from '../schema/mapSchema';
import { getProjectTerrainSurface } from '../road/roadCorridor';
import { roadHalfWidth } from '../road/profiles';
import { resolveRoadLayout } from '../road/roadLayout';
import { resolveEdgeEffectiveMode } from '../road/roadNetwork';
import { TERRAIN_SUBDIVISIONS, type TerrainSurface } from '../terrain/terrainSurface';
import { computeDualGridMask } from './dualGridWater';
import {
  blockCenter,
  findTopPriorityArea,
  isWorldPointBlockedByGraph,
  snapAngleTo90Deg,
} from './placement';

/** 屋根形状プリセット */
export type RoofShape = 'flat_parapet' | 'gable' | 'hip' | 'shed' | 'stepped_crown';

/** 建物の平面形状パターン */
export type FootprintShape =
  | 'box'
  | 'rounded_barrel'
  | 'tetromino_l'
  | 'tetromino_t'
  | 'tetromino_z';

/** プロシージャル構造物の種別 */
export type StructureKind =
  | 'office_building'
  | 'commercial_building'
  | 'apartment_building'
  | 'mansion_building'
  | 'warehouse'
  | 'detached_house'
  | 'station_complex'
  | 'park_greenery'
  | 'plaza_pavement';

/** 建物1層分のモジュール記述子 */
export interface ProceduralBuildingLayer {
  role: 'base' | 'ground' | 'lower' | 'mid' | 'crown';
  moduleId: string;
  zBottom: number;
  height: number;
  repeatY: number;
  insetMeters: number;
}

/** 建物の物理当たり判定用構成矩形 */
export interface BuildingCollisionPart {
  x: number;
  y: number;
  w: number;
  d: number;
}

/** プロシージャル建物の記述子 */
export interface ProceduralBuildingDescriptor {
  kind: BuildingKind;
  footprintShape: FootprintShape;
  cx: number;
  cy: number;
  bx: number;
  by: number;
  x: number;
  y: number;
  w: number;
  d: number;
  baseZ: number;
  facingRad: number;
  colorHex: number;
  roofShape: RoofShape;
  roofHeight: number;
  roofColorHex: number;
  layers: ProceduralBuildingLayer[];
  collisionParts: BuildingCollisionPart[];
  /** 斜め道路に面した際の道路角度追従フットプリント多角形（台形等） */
  footprintPolygon?: Array<[number, number]>;
}

/** 緑地・庭の草パッチ */
export interface GrassClumpPlacement {
  x: number;
  y: number;
  z: number;
  rotationRad: number;
  scale: number;
  scaleY: number;
}

/** 公園・緑地・広場・水域の地面パッド記述子 */
export interface ParkPadDescriptor {
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  colorHex: number;
  zNW?: number;
  zNE?: number;
  zSW?: number;
  zSE?: number;
}

/** 崖・急段差・護岸の擁壁記述子 */
export interface RetainingWallDescriptor {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  zBottom: number;
  zTop: number;
  batterX: number;
  batterY: number;
}

/** 水域と緑地をカーブでなだらかに接続する岸辺スロープ記述子 */
export interface WaterShoreCurveDescriptor {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  dirX: number;
  dirY: number;
  zLand: number;
  zWater: number;
  widthMeters: number;
}

/** Dual-Grid 方式による水域の表示格子セル記述子 (4隅ビットマスク 1..15。15 = 全面水) */
export interface DualWaterCellDescriptor {
  cx: number;
  cy: number;
  size: number;
  mask: number;
  mode: 'park_curve' | 'plaza_wall';
  zLand: number;
  zWater: number;
  /** 各隅 [NW, NE, SW, SE]（= ワールドブロック中心）の地形表面高さ。隣接セルで共有し段差を出さない */
  zCorners: [number, number, number, number];
  /** 陸側の隅の地面色（公園は緑地色、広場は舗装色。全面水は緑地色） */
  landColorHex: number;
}

/** プロシージャル環境全体の生成結果 */
export interface ProceduralEnvironmentResult {
  buildings: ProceduralBuildingDescriptor[];
  parkPads: ParkPadDescriptor[];
  plazaPads: ParkPadDescriptor[];
  waterPads: ParkPadDescriptor[];
  waterShoreCurves: WaterShoreCurveDescriptor[];
  dualWaterCells: DualWaterCellDescriptor[];
  grassClumps: GrassClumpPlacement[];
  retainingWalls: RetainingWallDescriptor[];
}

interface WeightedOption<T> {
  value: T;
  weight: number;
}

type ZoneRole = 'office' | 'commercial' | 'residential' | 'industrial' | 'park' | 'plaza' | 'water' | 'station';
type SurfaceKind = 'park' | 'plaza' | 'water';
type BuildingKind = Exclude<StructureKind, 'park_greenery' | 'plaza_pavement'>;

interface ChunkGridContext {
  blocked: Uint8Array;
  graphBlocked: Uint8Array;
  steepSlope: Uint8Array;
  occupied: Uint8Array;
  roles: ZoneRole[];
  zoneIds: string[];
  heightMults: Float32Array;
  facings: Float32Array;
  surfaceKinds: SurfaceKind[];
}

/** buildProceduralEnvironment の実行オプション */
export interface ProceduralEnvironmentOptions {
  /** 草パッチ・広場/公園パッド・Dual-Grid 水際・擁壁などの視覚専用要素を生成するか (既定: true) */
  includeVisualDetails?: boolean;
}

type Vec2 = [number, number];

interface RoadSegmentRef {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

interface CarriagewayEdgeRef {
  points: ReadonlyArray<Vec2>;
  halfWidth: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

interface CarriagewayPolyRef {
  polygon: ReadonlyArray<Vec2>;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

interface GroundCarriagewayMask {
  edges: CarriagewayEdgeRef[];
  junctions: CarriagewayPolyRef[];
}

/** 歩道と揃えた陸側タイル（広場・公園・岸辺陸側）の地形からの高さオフセット [m] */
const TILE_SURFACE_OFFSET = 0.12;
/** 水面タイル・Dual-Grid 水面の地形からの高さオフセット [m] */
const WATER_SURFACE_OFFSET = 0.02;

interface EnvOutputAccumulator {
  includeVisualDetails: boolean;
  roadSegments: RoadSegmentRef[];
  carriagewayMask?: GroundCarriagewayMask;
  buildings: ProceduralBuildingDescriptor[];
  parkPads: ParkPadDescriptor[];
  plazaPads: ParkPadDescriptor[];
  waterPads: ParkPadDescriptor[];
  waterShoreCurves: WaterShoreCurveDescriptor[];
  dualWaterCells: DualWaterCellDescriptor[];
  grassClumps: GrassClumpPlacement[];
  retainingWalls: RetainingWallDescriptor[];
  /** マップ全体の配置ブロックの地表種別 [gy][gx]（Dual-Grid をチャンク境界をまたいで求めるため） */
  surfaceGrid: SurfaceKind[][] | null;
}

const ROLE_STRUCTURE_WEIGHTS: Record<Exclude<ZoneRole, 'water'>, WeightedOption<StructureKind>[]> = {
  office: [
    { value: 'office_building', weight: 62 },
    { value: 'commercial_building', weight: 23 },
    { value: 'plaza_pavement', weight: 8 },
    { value: 'park_greenery', weight: 7 },
  ],
  commercial: [
    { value: 'commercial_building', weight: 58 },
    { value: 'office_building', weight: 18 },
    { value: 'mansion_building', weight: 10 },
    { value: 'plaza_pavement', weight: 7 },
    { value: 'park_greenery', weight: 7 },
  ],
  residential: [
    { value: 'detached_house', weight: 50 },
    { value: 'apartment_building', weight: 25 },
    { value: 'mansion_building', weight: 15 },
    { value: 'park_greenery', weight: 10 },
  ],
  industrial: [
    { value: 'warehouse', weight: 70 },
    { value: 'office_building', weight: 20 },
    { value: 'park_greenery', weight: 10 },
  ],
  park: [{ value: 'park_greenery', weight: 100 }],
  plaza: [{ value: 'plaza_pavement', weight: 100 }],
  station: [{ value: 'station_complex', weight: 100 }],
};

const ROOF_WEIGHTS: Record<BuildingKind, WeightedOption<RoofShape>[]> = {
  office_building: [
    { value: 'flat_parapet', weight: 75 },
    { value: 'stepped_crown', weight: 25 },
  ],
  commercial_building: [
    { value: 'flat_parapet', weight: 85 },
    { value: 'shed', weight: 15 },
  ],
  apartment_building: [
    { value: 'gable', weight: 50 },
    { value: 'hip', weight: 30 },
    { value: 'shed', weight: 20 },
  ],
  mansion_building: [
    { value: 'flat_parapet', weight: 85 },
    { value: 'stepped_crown', weight: 15 },
  ],
  warehouse: [
    { value: 'gable', weight: 55 },
    { value: 'shed', weight: 45 },
  ],
  detached_house: [
    { value: 'gable', weight: 45 },
    { value: 'hip', weight: 35 },
    { value: 'shed', weight: 20 },
  ],
  station_complex: [
    { value: 'flat_parapet', weight: 65 },
    { value: 'stepped_crown', weight: 35 },
  ],
};

const BUILDING_PALETTES: Record<BuildingKind, number[]> = {
  office_building: [0x94a3b8, 0x93c5fd, 0xa5b4fc, 0xcbd5e1, 0x7dd3fc],
  commercial_building: [0xe2e8f0, 0xfde68a, 0xfca5a5, 0xbae6fd, 0xd8b4fe],
  apartment_building: [0xe7e5e4, 0xfef3c7, 0xdbeafe, 0xd6d3d1],
  mansion_building: [0xd6d3d1, 0xcbd5e1, 0xfde68a, 0xe2e8f0],
  warehouse: [0x9ca3af, 0x94a3b8, 0x64748b, 0xa8a29e],
  detached_house: [0xfef9c3, 0xfde68a, 0xe7e5e4, 0xdbf4ff, 0xfecdd3],
  station_complex: [0xe2e8f0, 0xcbd5e1, 0x93c5fd, 0xfde68a],
};

const ROOF_COLORS: Record<RoofShape, number[]> = {
  flat_parapet: [0x64748b, 0x475569],
  stepped_crown: [0x475569, 0x334155],
  gable: [0x9a3412, 0x374151, 0x1e3a8a, 0x14532d],
  hip: [0x7c2d12, 0x334155, 0x3f6212],
  shed: [0x475569, 0x57534e, 0x1e40af],
};

const ROOF_HEIGHTS: Record<RoofShape, number> = {
  gable: 2.4,
  hip: 2.4,
  shed: 1.8,
  stepped_crown: 2.2,
  flat_parapet: 0.4,
};

/**
 * 決定論的整数ハッシュを計算する
 * @param a 入力値 A
 * @param b 入力値 B
 * @param c 入力値 C
 * @param seed シード値
 * @returns 符号なし 32bit ハッシュ
 */
function hashInt(a: number, b: number, c: number, seed: number): number {
  let h = (a * 374761393 + b * 668265263 + c * 1442695041 + seed * 2147483647) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return (h ^ (h >> 16)) >>> 0;
}

/**
 * 重み付きオプション配列から決定論的に 1 つ選ぶ
 * @param options 重み付き候補配列
 * @param hash ハッシュ値
 * @returns 選ばれた値
 */
function pickWeighted<T>(options: WeightedOption<T>[], hash: number): T {
  const total = options.reduce((s, o) => s + o.weight, 0);
  let r = hash % total;
  for (const o of options) {
    if (r < o.weight) return o.value;
    r -= o.weight;
  }
  return options[0].value;
}

/**
 * 文字列のアーキタイプ/ロールを正規化ロールへ変換する
 * @param raw 生ロール文字列
 * @returns 正規化ロール
 */
function normalizeArchetype(raw: string | undefined): ZoneRole {
  const lower = (raw ?? '').toLowerCase();
  if (lower.includes('station')) return 'station';
  if (lower.includes('plaza') || lower.includes('square')) return 'plaza';
  if (lower.includes('park') || lower.includes('green')) return 'park';
  if (lower.includes('water') || lower.includes('river')) return 'water';
  if (lower.includes('res') || lower.includes('house') || lower.includes('suburb')) return 'residential';
  if (lower.includes('ind') || lower.includes('ware') || lower.includes('factory')) return 'industrial';
  if (lower.includes('com') || lower.includes('shop') || lower.includes('retail')) return 'commercial';
  if (lower.includes('off') || lower.includes('down') || lower.includes('cbd')) return 'office';
  return 'commercial';
}

/**
 * 指定ブロックの街区役割・ゾーニングID・高さ倍率を解決する
 * @param project マッププロジェクト
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param bx ブロック X
 * @param by ブロック Y
 * @param wx ワールド X
 * @param wy ワールド Y
 * @returns ロール、ゾーニングID、高さ倍率
 */
function resolveZoneRole(
  project: MapProject,
  cx: number,
  cy: number,
  bx: number,
  by: number,
  wx: number,
  wy: number,
): { role: ZoneRole; zoneId: string; heightMultiplier: number } {
  const N = PLACEMENT_BLOCKS_PER_CHUNK;
  const gx = cx * N + bx;
  const gy = cy * N + by;
  const area = findTopPriorityArea(project.zoningAreas, wx, wy);
  const heightMultiplier = Math.max(0.4, area?.heightMultiplier ?? 1.0);
  const zoneId = area?.id ?? '';

  const explicitTile = project.tileRoles?.[`${gx},${gy}`];
  if (explicitTile !== undefined) {
    return { role: normalizeArchetype(explicitTile), zoneId, heightMultiplier };
  }
  if (area) {
    return { role: normalizeArchetype(area.archetype), zoneId, heightMultiplier };
  }
  if (project.tileRoles !== undefined) {
    return { role: 'plaza', zoneId, heightMultiplier };
  }
  return { role: 'commercial', zoneId, heightMultiplier };
}

/**
 * 矩形内の最低・最高・中心地形標高をサンプリングする
 * @param surface 地形表面
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param w 幅
 * @param d 奥行
 * @returns 標高統計
 */
function sampleRectTerrainMinMax(
  surface: TerrainSurface | undefined,
  cx: number,
  cy: number,
  w: number,
  d: number,
): { minZ: number; maxZ: number; centerZ: number } {
  if (!surface) return { minZ: 0, maxZ: 0, centerZ: 0 };
  const hw = w * 0.5;
  const hd = d * 0.5;
  const pts: Array<[number, number]> = [
    [cx, cy],
    [cx - hw, cy - hd],
    [cx + hw, cy - hd],
    [cx - hw, cy + hd],
    [cx + hw, cy + hd],
  ];
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const [px, py] of pts) {
    const z = surface.meshHeightAt(px, py);
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  return { minZ, maxZ, centerZ: surface.meshHeightAt(cx, cy) };
}

/**
 * 1階部分のモジュールIDを解決する
 * @param kind 建物種別
 * @returns モジュール ID
 */
function resolveGroundModuleId(kind: BuildingKind): string {
  if (kind === 'detached_house' || kind === 'apartment_building') return 'ground_house';
  if (kind === 'office_building') return 'ground_lobby';
  return 'ground_shop';
}

/**
 * 建物の種別と高さ倍率から中層階の階数・モジュールIDを決める
 * @param kind 建物種別
 * @param heightMultiplier 高さ倍率
 * @param hash ハッシュ値
 * @returns 階数とモジュール ID
 */
function resolveMidSpec(kind: BuildingKind, heightMultiplier: number, hash: number): { floors: number; moduleId: string } {
  const mult = Math.max(0.5, Math.min(2.5, heightMultiplier));
  if (kind === 'office_building') {
    return { floors: Math.max(2, Math.round((3 + (hash % 7)) * mult)), moduleId: 'mid_office' };
  }
  if (kind === 'commercial_building' || kind === 'station_complex') {
    return { floors: Math.max(2, Math.round((2 + (hash % 4)) * mult)), moduleId: 'mid_office' };
  }
  if (kind === 'mansion_building') {
    return { floors: Math.max(2, Math.round((2 + (hash % 4)) * mult)), moduleId: 'mid_apartment' };
  }
  if (kind === 'apartment_building') {
    return { floors: 1, moduleId: 'mid_apartment' };
  }
  if (kind === 'warehouse') {
    return { floors: 1, moduleId: 'mid_warehouse' };
  }
  return { floors: hash % 2 === 0 ? 1 : 0, moduleId: 'mid_house' };
}

/**
 * 建物の 5 層（基礎・1F・低層・中層・屋上）を構築する
 * @param kind 建物種別
 * @param roofShape 屋根形状
 * @param minZ 敷地最低標高
 * @param baseZ 接地標高
 * @param heightMultiplier 高さ倍率
 * @param hash ハッシュ値
 * @returns 層記述子配列
 */
function buildBuildingLayers(
  kind: BuildingKind,
  roofShape: RoofShape,
  minZ: number,
  baseZ: number,
  heightMultiplier: number,
  hash: number,
): ProceduralBuildingLayer[] {
  const layers: ProceduralBuildingLayer[] = [];
  const isRes = kind === 'detached_house' || kind === 'apartment_building' || kind === 'mansion_building';
  const baseModule = isRes ? 'base_stone' : 'base_concrete';
  const zSkirtBottom = Math.min(minZ - 2.0, baseZ - 1.2);
  layers.push({
    role: 'base',
    moduleId: baseModule,
    zBottom: zSkirtBottom,
    height: baseZ - zSkirtBottom,
    repeatY: 1,
    insetMeters: 0,
  });

  const groundH = kind === 'detached_house' || kind === 'apartment_building' ? 3.2 : 4.0;
  let cursorZ = baseZ;
  layers.push({
    role: 'ground',
    moduleId: resolveGroundModuleId(kind),
    zBottom: cursorZ,
    height: groundH,
    repeatY: 1,
    insetMeters: 0,
  });
  cursorZ += groundH;

  if (kind === 'office_building' || kind === 'commercial_building' || kind === 'station_complex') {
    const lowerFloors = hash % 3 === 0 ? 2 : 1;
    const lowerH = lowerFloors * 3.4;
    layers.push({
      role: 'lower',
      moduleId: 'lower_sign',
      zBottom: cursorZ,
      height: lowerH,
      repeatY: lowerFloors,
      insetMeters: 0.12,
    });
    cursorZ += lowerH;
  }

  const midSpec = resolveMidSpec(kind, heightMultiplier, hash);
  const midH = midSpec.floors * 3.2;
  layers.push({
    role: 'mid',
    moduleId: midSpec.moduleId,
    zBottom: cursorZ,
    height: midH,
    repeatY: midSpec.floors,
    insetMeters: kind === 'office_building' ? 0.2 : 0.1,
  });
  cursorZ += midH;

  if (roofShape === 'flat_parapet' || roofShape === 'stepped_crown') {
    layers.push({
      role: 'crown',
      moduleId: 'crown_parapet',
      zBottom: cursorZ,
      height: 1.2,
      repeatY: 1,
      insetMeters: roofShape === 'stepped_crown' ? 0.65 : 0.15,
    });
  }
  return layers;
}

/**
 * 歩道・車道を避けて矩形内に草パッチを決定論的に散布する
 * @param project マッププロジェクト
 * @param nodeMap ノード辞書
 * @param out 出力先配列
 * @param surface 地形表面
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param w 幅
 * @param d 奥行
 * @param count 配置試行数
 * @param seed シード値
 */
function pushGrassClumpsInRect(
  project: MapProject,
  nodeMap: Map<string, MapNode>,
  out: GrassClumpPlacement[],
  surface: TerrainSurface | undefined,
  cx: number,
  cy: number,
  w: number,
  d: number,
  count: number,
  seed: number,
): void {
  const hasEdges = project.edges.length > 0;
  for (let i = 0; i < count; i++) {
    const hx = hashInt(i, Math.round(cx), Math.round(cy), seed + 11);
    const hy = hashInt(i, Math.round(cy), Math.round(cx), seed + 29);
    const gx = cx + ((hx % 1000) / 1000 - 0.5) * (w - 0.8);
    const gy = cy + ((hy % 1000) / 1000 - 0.5) * (d - 0.8);
    if (hasEdges) {
      const hit = isWorldPointBlockedByGraph(project, nodeMap, gx, gy);
      if (hit.blocked || hit.minRoadDist < hit.minClearance + 0.9) continue;
    }
    out.push({
      x: gx,
      y: gy,
      z: surface ? surface.meshHeightAt(gx, gy) : 0,
      rotationRad: ((hx % 360) * Math.PI) / 180,
      // 数を減らした分を大きさで補う（0.8〜1.6。collision_dent_shadow_and_vehicle_tuning_spec §4）
      scale: 0.8 + (hy % 81) / 100,
      scaleY: 0.4 + ((hx >> 8) % 200) / 100,
    });
  }
}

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
  if (bx + sw > N || by + sh > N) return false;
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

/**
 * ロールとハッシュ値から結合スパン候補列を決定する
 * @param role ロール
 * @param hash ハッシュ値
 * @returns 候補スパン配列
 */
function resolveMergeCandidates(role: ZoneRole, hash: number): Array<[number, number]> {
  if (role === 'office') {
    if (hash % 3 !== 0) return [[2, 2], [2, 1], [1, 2]];
    if (hash % 6 === 0) return [[2, 1], [1, 2]];
    return [];
  }
  if (hash % 3 === 0) return [[2, 2], [2, 1], [1, 2]];
  if (hash % 2 === 0) return [[2, 1], [1, 2]];
  return [];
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
function tryMergeSpan(ctx: ChunkGridContext, bx: number, by: number, role: ZoneRole, hash: number): [number, number] {
  if (role !== 'office' && role !== 'commercial' && role !== 'industrial' && role !== 'station') return [1, 1];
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
  return sw === 2 && sh === 2 ? SQUARE2_SHAPES[pick] : RECT_SHAPES[pick];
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
        8 + (hash % 7),
        project.spec.seed + bx * 13 + by * 37,
      );
    }
    return { x: bxPos, y: byPos, w: 5.4 + (hash % 15) * 0.1, d: 5.4 + ((hash >> 4) % 15) * 0.1 };
  }
  if (kind === 'apartment_building') {
    return { x: centerX, y: centerY, w: 8.4, d: 5.8 };
  }
  return {
    x: centerX,
    y: centerY,
    w: sw * PLACEMENT_BLOCK_METERS * 0.92,
    d: sh * PLACEMENT_BLOCK_METERS * 0.92,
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
 * @returns 建物記述子
 */
function createBuildingForSpan(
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
): ProceduralBuildingDescriptor {
  const [sw, sh] = span;
  const centerX = cx * CHUNK_METERS + (bx + sw * 0.5) * PLACEMENT_BLOCK_METERS;
  const centerY = cy * CHUNK_METERS + (by + sh * 0.5) * PLACEMENT_BLOCK_METERS;
  const { x: bxPos, y: byPos, w, d } = resolveBuildingDimensions(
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

  const { minZ, centerZ } = sampleRectTerrainMinMax(surface, bxPos, byPos, w, d);
  const footprintShape = resolveFootprintShape(kind, span, hash);
  const footprintPolygon =
    footprintShape === 'box' && kind !== 'detached_house'
      ? computeRoadAlignedPolygon(bxPos, byPos, w, d, roadSegments)
      : undefined;
  const roofShape =
    footprintShape === 'box' && !footprintPolygon ? pickWeighted(ROOF_WEIGHTS[kind], hash >> 3) : 'flat_parapet';
  const palette = BUILDING_PALETTES[kind];
  const roofPalette = ROOF_COLORS[roofShape];
  const layers = buildBuildingLayers(kind, roofShape, minZ, centerZ, heightMultiplier, hash).filter(
    (l) => l.height > 0.05,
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
    collisionParts: buildCollisionParts(bxPos, byPos, w, d, footprintShape),
    ...(footprintPolygon ? { footprintPolygon } : {}),
  };
}

/**
 * セル東側境界の擁壁サブセグメントを収集する
 * @param walls 擁壁出力先
 * @param surface 地形表面
 * @param cellZ 自セル標高
 * @param rightZ 右セル標高
 * @param cx セル X
 * @param cy セル Y
 * @param subStep サブ分割幅
 */
function collectEastBoundaryWalls(
  walls: RetainingWallDescriptor[],
  surface: TerrainSurface,
  cellZ: number,
  rightZ: number,
  cx: number,
  cy: number,
  subStep: number,
): void {
  const diff = Math.abs(cellZ - rightZ);
  if (diff < 0.5) return;
  const xEdge = (cx + 1) * TERRAIN_CELL_METERS;
  const y0 = cy * TERRAIN_CELL_METERS;
  const sxL = cx * TERRAIN_SUBDIVISIONS + TERRAIN_SUBDIVISIONS - 1;
  const sxR = (cx + 1) * TERRAIN_SUBDIVISIONS;
  const batter = TERRAIN_CELL_METERS;
  const dirX = cellZ > rightZ ? 1 : -1;
  for (let sub = 0; sub < TERRAIN_SUBDIVISIONS; sub++) {
    const sy = cy * TERRAIN_SUBDIVISIONS + sub;
    if (surface.isRamp(sxL, sy) || surface.isRamp(sxR, sy)) continue;
    walls.push({
      x0: xEdge,
      y0: y0 + sub * subStep,
      x1: xEdge,
      y1: y0 + (sub + 1) * subStep,
      zBottom: Math.min(cellZ, rightZ),
      zTop: Math.max(cellZ, rightZ),
      batterX: dirX * batter,
      batterY: 0,
    });
  }
}

/**
 * セル南側境界の擁壁サブセグメントを収集する
 * @param walls 擁壁出力先
 * @param surface 地形表面
 * @param cellZ 自セル標高
 * @param bottomZ 下セル標高
 * @param cx セル X
 * @param cy セル Y
 * @param subStep サブ分割幅
 */
function collectSouthBoundaryWalls(
  walls: RetainingWallDescriptor[],
  surface: TerrainSurface,
  cellZ: number,
  bottomZ: number,
  cx: number,
  cy: number,
  subStep: number,
): void {
  const diff = Math.abs(cellZ - bottomZ);
  if (diff < 0.5) return;
  const x0 = cx * TERRAIN_CELL_METERS;
  const yEdge = (cy + 1) * TERRAIN_CELL_METERS;
  const syT = cy * TERRAIN_SUBDIVISIONS + TERRAIN_SUBDIVISIONS - 1;
  const syB = (cy + 1) * TERRAIN_SUBDIVISIONS;
  const batter = TERRAIN_CELL_METERS;
  const dirY = cellZ > bottomZ ? 1 : -1;
  for (let sub = 0; sub < TERRAIN_SUBDIVISIONS; sub++) {
    const sx = cx * TERRAIN_SUBDIVISIONS + sub;
    if (surface.isRamp(sx, syT) || surface.isRamp(sx, syB)) continue;
    walls.push({
      x0: x0 + sub * subStep,
      y0: yEdge,
      x1: x0 + (sub + 1) * subStep,
      y1: yEdge,
      zBottom: Math.min(cellZ, bottomZ),
      zTop: Math.max(cellZ, bottomZ),
      batterX: 0,
      batterY: dirY * batter,
    });
  }
}

/**
 * 1 セル分の東・南境界の擁壁を収集する
 * @param walls 擁壁出力先
 * @param project マッププロジェクト
 * @param surface 地形表面
 * @param cx セル X
 * @param cy セル Y
 * @param totalCellsX X 方向総セル数
 * @param totalCellsY Y 方向総セル数
 * @param subStep サブ分割幅
 */
function collectCellBoundaryWalls(
  walls: RetainingWallDescriptor[],
  project: MapProject,
  surface: TerrainSurface,
  cx: number,
  cy: number,
  totalCellsX: number,
  totalCellsY: number,
  subStep: number,
): void {
  const idx = cy * totalCellsX + cx;
  const cell = project.terrainCells[idx];
  if (!cell) return;
  if (cx + 1 < totalCellsX && !cell.slopeEast) {
    const right = project.terrainCells[idx + 1];
    if (right) collectEastBoundaryWalls(walls, surface, cell.z, right.z, cx, cy, subStep);
  }
  if (cy + 1 < totalCellsY && !cell.slopeSouth) {
    const bottom = project.terrainCells[idx + totalCellsX];
    if (bottom) collectSouthBoundaryWalls(walls, surface, cell.z, bottom.z, cx, cy, subStep);
  }
}

/**
 * 25m 地形セルの非スロープ急段差境界から擁壁記述子を生成する
 * @param project マッププロジェクト
 * @param surface 地形表面（未定義時は空配列）
 * @returns 擁壁記述子配列
 */
export function collectRetainingWalls(
  project: MapProject,
  surface: TerrainSurface | undefined,
): RetainingWallDescriptor[] {
  if (!surface || project.terrainCells.length === 0) return [];
  const totalCellsX = project.spec.chunksX * TERRAIN_CELLS_PER_CHUNK;
  const totalCellsY = project.spec.chunksY * TERRAIN_CELLS_PER_CHUNK;
  const subStep = TERRAIN_CELL_METERS / TERRAIN_SUBDIVISIONS;
  const walls: RetainingWallDescriptor[] = [];

  for (let cy = 0; cy < totalCellsY; cy++) {
    for (let cx = 0; cx < totalCellsX; cx++) {
      collectCellBoundaryWalls(walls, project, surface, cx, cy, totalCellsX, totalCellsY, subStep);
    }
  }
  return walls;
}

/**
 * 2色の 16 進カラーを係数 t (0..1) で線形補間する
 * @param hexA 色 A
 * @param hexB 色 B
 * @param t 補間係数 (0..1)
 * @returns 補間後の 16 進カラー
 */
function lerpColorHex(hexA: number, hexB: number, t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const r = Math.round(((hexA >> 16) & 0xff) * (1 - c) + ((hexB >> 16) & 0xff) * c);
  const g = Math.round(((hexA >> 8) & 0xff) * (1 - c) + ((hexB >> 8) & 0xff) * c);
  const b = Math.round((hexA & 0xff) * (1 - c) + (hexB & 0xff) * c);
  return (r << 16) | (g << 8) | b;
}

/**
 * 座標に基づく連続的な緑地カラーを返す（隣接タイル間の色差を抑える）
 * @param wx ワールド X
 * @param wy ワールド Y
 * @param seed シード値
 * @returns 16 進カラー
 */
function smoothGreenColor(wx: number, wy: number, seed: number): number {
  const wave = 0.5 + 0.5 * Math.sin(wx * 0.03 + (seed % 17)) * Math.cos(wy * 0.03 - (seed % 13));
  return lerpColorHex(0x3f6212, 0x4d7c0f, wave);
}

/**
 * 座標に基づく連続的な広場舗装カラーを返す
 * @param wx ワールド X
 * @param wy ワールド Y
 * @param seed シード値
 * @returns 16 進カラー
 */
function smoothPlazaColor(wx: number, wy: number, seed: number): number {
  const wave = 0.5 + 0.5 * Math.sin(wx * 0.04 + (seed % 11)) * Math.cos(wy * 0.04 + (seed % 7));
  return lerpColorHex(0xcbd5e1, 0xe2e8f0, wave);
}

/**
 * 地面パッド四隅の標高をサンプリングする（地形に埋まらないよう四隅追随させる）
 * @param surface 地形表面
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param w 幅
 * @param d 奥行
 * @param zOffset 高さオフセット
 * @returns 四隅標高と中心標高
 */
function samplePadCorners(
  surface: TerrainSurface | undefined,
  cx: number,
  cy: number,
  w: number,
  d: number,
  zOffset: number,
): { z: number; zNW: number; zNE: number; zSW: number; zSE: number } {
  if (!surface) return { z: zOffset, zNW: zOffset, zNE: zOffset, zSW: zOffset, zSE: zOffset };
  const hw = w * 0.5;
  const hd = d * 0.5;
  return {
    z: surface.meshHeightAt(cx, cy) + zOffset,
    zNW: surface.meshHeightAt(cx - hw, cy - hd) + zOffset,
    zNE: surface.meshHeightAt(cx + hw, cy - hd) + zOffset,
    zSW: surface.meshHeightAt(cx - hw, cy + hd) + zOffset,
    zSE: surface.meshHeightAt(cx + hw, cy + hd) + zOffset,
  };
}

/**
 * 点から線分への最短距離を返す
 * @param px 点 X
 * @param py 点 Y
 * @param x0 始点 X
 * @param y0 始点 Y
 * @param x1 終点 X
 * @param y1 終点 Y
 * @returns 距離 [m]
 */
function pointToSegmentDist(px: number, py: number, x0: number, y0: number, x1: number, y1: number): number {
  const vx = x1 - x0;
  const vy = y1 - y0;
  const lenSq = vx * vx + vy * vy;
  const t = lenSq > 1e-6 ? Math.max(0, Math.min(1, ((px - x0) * vx + (py - y0) * vy) / lenSq)) : 0;
  return Math.hypot(px - (x0 + vx * t), py - (y0 + vy * t));
}

/**
 * 点列のバウンディングボックスを求める
 * @param pts 点列
 * @param pad 余白 [m]
 * @returns AABB
 */
function computePointsBounds(
  pts: ReadonlyArray<Vec2>,
  pad: number,
): { minX: number; maxX: number; minY: number; maxY: number } {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, y] of pts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return { minX: minX - pad, maxX: maxX + pad, minY: minY - pad, maxY: maxY + pad };
}

/**
 * 点が多角形の内部にあるか判定する
 * @param x 点 X
 * @param y 点 Y
 * @param poly 多角形頂点列
 * @returns 内部なら true
 */
function pointInCarriagewayPoly(x: number, y: number, poly: ReadonlyArray<Vec2>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * 矩形が多角形（交差点車道舗装）と重なるか判定する
 * @param x 中心 X
 * @param y 中心 Y
 * @param halfW 半幅
 * @param halfD 半奥行
 * @param radius 矩形の半対角線
 * @param ref 多角形参照
 * @returns 重なる場合 true
 */
function overlapsCarriagewayPoly(
  x: number,
  y: number,
  halfW: number,
  halfD: number,
  radius: number,
  ref: CarriagewayPolyRef,
): boolean {
  if (x + halfW < ref.minX || x - halfW > ref.maxX || y + halfD < ref.minY || y - halfD > ref.maxY) return false;
  const poly = ref.polygon;
  if (pointInCarriagewayPoly(x, y, poly)) return true;
  if (
    pointInCarriagewayPoly(x - halfW, y - halfD, poly) ||
    pointInCarriagewayPoly(x + halfW, y - halfD, poly) ||
    pointInCarriagewayPoly(x - halfW, y + halfD, poly) ||
    pointInCarriagewayPoly(x + halfW, y + halfD, poly)
  ) {
    return true;
  }
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    if (pointToSegmentDist(x, y, poly[j][0], poly[j][1], poly[i][0], poly[i][1]) <= radius) return true;
  }
  return false;
}

/**
 * 矩形が車道ポリラインと重なるか判定する
 * @param x 中心 X
 * @param y 中心 Y
 * @param halfW 半幅
 * @param halfD 半奥行
 * @param radius 矩形の半対角線
 * @param edge 車道参照
 * @returns 重なる場合 true
 */
function overlapsCarriagewayEdge(
  x: number,
  y: number,
  halfW: number,
  halfD: number,
  radius: number,
  edge: CarriagewayEdgeRef,
): boolean {
  if (x + halfW < edge.minX || x - halfW > edge.maxX || y + halfD < edge.minY || y - halfD > edge.maxY) return false;
  const limit = edge.halfWidth + radius;
  const pts = edge.points;
  for (let i = 0; i + 1 < pts.length; i++) {
    if (pointToSegmentDist(x, y, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]) <= limit) return true;
  }
  return false;
}

/**
 * 矩形が地上車道領域（車道帯・交差点舗装）と重なるか判定する
 * @param mask 車道マスク
 * @param x 中心 X
 * @param y 中心 Y
 * @param halfW 半幅
 * @param halfD 半奥行
 * @returns 重なる場合 true
 */
function overlapsCarriageway(
  mask: GroundCarriagewayMask | undefined,
  x: number,
  y: number,
  halfW: number,
  halfD: number,
): boolean {
  if (!mask) return false;
  const radius = Math.hypot(halfW, halfD);
  for (const edge of mask.edges) {
    if (overlapsCarriagewayEdge(x, y, halfW, halfD, radius, edge)) return true;
  }
  for (const j of mask.junctions) {
    if (overlapsCarriagewayPoly(x, y, halfW, halfD, radius, j)) return true;
  }
  return false;
}

/**
 * 地上道路エッジの車道領域参照列を収集する
 * @param layout 道路レイアウト
 * @param edgeMap エッジ辞書
 * @param surface 地形表面
 * @returns 車道エッジ参照列
 */
function collectGroundCarriagewayEdges(
  layout: ReturnType<typeof resolveRoadLayout>,
  edgeMap: Map<string, MapProject['edges'][number]>,
  surface: TerrainSurface | undefined,
): CarriagewayEdgeRef[] {
  const edges: CarriagewayEdgeRef[] = [];
  for (const [edgeId, le] of layout.edges) {
    const e = edgeMap.get(edgeId);
    if (!e || e.kind !== 'road' || le.centerline.length < 2) continue;
    const mid = le.centerline[Math.floor(le.centerline.length / 2)];
    const gz = surface ? surface.heightAt(mid[0], mid[1]) : 0;
    if (resolveEdgeEffectiveMode(e, gz) !== 'ground') continue;
    const hw = roadHalfWidth(e.roadProfile);
    edges.push({ points: le.centerline, halfWidth: hw, ...computePointsBounds(le.centerline, hw) });
  }
  return edges;
}

/**
 * 地上交差点の車道舗装多角形参照列を収集する
 * @param layout 道路レイアウト
 * @param edgeMap エッジ辞書
 * @returns 交差点舗装参照列
 */
function collectGroundJunctionPolys(
  layout: ReturnType<typeof resolveRoadLayout>,
  edgeMap: Map<string, MapProject['edges'][number]>,
): CarriagewayPolyRef[] {
  const junctions: CarriagewayPolyRef[] = [];
  for (const ln of layout.nodes.values()) {
    if (ln.carriageway.length < 3) continue;
    const hasGroundArm = ln.arms.some((arm) => edgeMap.get(arm.edgeId)?.elevationMode !== 'viaduct');
    if (hasGroundArm) junctions.push({ polygon: ln.carriageway, ...computePointsBounds(ln.carriageway, 0) });
  }
  return junctions;
}

/**
 * 地上道路の車道領域マスクを構築する
 * @param project マッププロジェクト
 * @param surface 地形表面
 * @returns 車道領域マスク
 */
function buildGroundCarriagewayMask(project: MapProject, surface: TerrainSurface | undefined): GroundCarriagewayMask {
  const layout = resolveRoadLayout(project.nodes, project.edges);
  const edgeMap = new Map(project.edges.map((e) => [e.id, e]));
  return {
    edges: collectGroundCarriagewayEdges(layout, edgeMap, surface),
    junctions: collectGroundJunctionPolys(layout, edgeMap),
  };
}

/**
 * スロープや起伏上のパッドを細分割して地形へ密着させ、車道と重なるサブパッドは除外する
 * @param surface 地形表面
 * @param out 出力先パッド配列
 * @param wx 中心 X
 * @param wy 中心 Y
 * @param w 幅
 * @param d 奥行
 * @param zOffset 高さオフセット
 * @param colorHex 表示色
 * @param carriagewayMask 地上車道マスク（車道上へタイルが覆いかぶさるのを防ぐため）
 */
function pushAdaptiveSurfacePads(
  surface: TerrainSurface | undefined,
  out: ParkPadDescriptor[],
  wx: number,
  wy: number,
  w: number,
  d: number,
  zOffset: number,
  colorHex: number,
  carriagewayMask?: GroundCarriagewayMask,
): void {
  const base = samplePadCorners(surface, wx, wy, w, d, zOffset);
  const spread = Math.max(base.zNW, base.zNE, base.zSW, base.zSE) - Math.min(base.zNW, base.zNE, base.zSW, base.zSE);
  const hitsRoad = overlapsCarriageway(carriagewayMask, wx, wy, w * 0.5, d * 0.5);
  if (!hitsRoad && (!surface || spread <= 0.05)) {
    out.push({ x: wx, y: wy, ...base, w, d, colorHex });
    return;
  }
  const step = hitsRoad ? 2.0 : 2.5;
  const subX = Math.max(1, Math.round(w / step));
  const subY = Math.max(1, Math.round(d / step));
  const sw = w / subX;
  const sd = d / subY;
  const x0 = wx - w * 0.5;
  const y0 = wy - d * 0.5;
  for (let iy = 0; iy < subY; iy++) {
    for (let ix = 0; ix < subX; ix++) {
      const sx = x0 + (ix + 0.5) * sw;
      const sy = y0 + (iy + 0.5) * sd;
      if (hitsRoad && overlapsCarriageway(carriagewayMask, sx, sy, sw * 0.5, sd * 0.5)) continue;
      const c = samplePadCorners(surface, sx, sy, sw, sd, zOffset);
      out.push({ x: sx, y: sy, ...c, w: sw, d: sd, colorHex });
    }
  }
}

/**
 * 指定ブロックがスロープ有効かつ建物が建てられない急傾斜か判定する
 * @param surface 地形表面
 * @param wx 中心 X
 * @param wy 中心 Y
 * @returns 急傾斜なら true
 */
function isBlockSteepSlope(surface: TerrainSurface | undefined, wx: number, wy: number): boolean {
  if (!surface) return false;
  if (surface.evaluate(wx, wy).slopeRadians > 0.25) return true;
  const { minZ, maxZ } = sampleRectTerrainMinMax(surface, wx, wy, PLACEMENT_BLOCK_METERS * 0.9, PLACEMENT_BLOCK_METERS * 0.9);
  return maxZ - minZ >= 1.5;
}

/** 乗り入れる施設（建物を重ねない配置オブジェクト）の種類と、建物を生成しない半径 [m] */
const DRIVE_IN_FACILITY_KINDS: ReadonlySet<string> = new Set(['paint_shop', 'crusher']);
const FACILITY_CLEARANCE_METERS = 6;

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
  const r = FACILITY_CLEARANCE_METERS;
  for (const obj of project.objects ?? []) {
    if (!DRIVE_IN_FACILITY_KINDS.has(obj.kind)) continue;
    const bx0 = Math.max(0, Math.floor((obj.x - r) / B) - cx * N);
    const bx1 = Math.min(N - 1, Math.floor((obj.x + r) / B) - cx * N);
    const by0 = Math.max(0, Math.floor((obj.y - r) / B) - cy * N);
    const by1 = Math.min(N - 1, Math.floor((obj.y + r) / B) - cy * N);
    for (let by = by0; by <= by1; by++) {
      const rowOff = by * N;
      for (let bx = bx0; bx <= bx1; bx++) {
        blocked[rowOff + bx] = 1;
        graphBlocked[rowOff + bx] = 1;
      }
    }
  }
}

/**
 * チャンク内のブロックマスク・ゾーニング役割・道路向きを構築する
 * @param project マッププロジェクト
 * @param surface 地形表面
 * @param nodeMap ノード辞書
 * @param cx チャンク X
 * @param cy チャンク Y
 * @returns チャンクグリッド文脈
 */
/**
 * 1ブロック分のチャンクグリッド情報を計算して書き込む。
 * @param project マッププロジェクト
 * @param surface 地形表面
 * @param nodeMap ノード辞書
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param bx ブロック X
 * @param by ブロック Y
 * @param ctx 書き込み先チャンクグリッド文脈
 */
function populateChunkBlockContext(
  project: MapProject,
  surface: TerrainSurface | undefined,
  nodeMap: Map<string, MapNode>,
  cx: number,
  cy: number,
  bx: number,
  by: number,
  ctx: ChunkGridContext,
): void {
  const idx = by * PLACEMENT_BLOCKS_PER_CHUNK + bx;
  const [wx, wy] = blockCenter(cx, cy, bx, by);
  const graphHit = isWorldPointBlockedByGraph(project, nodeMap, wx, wy);
  const isSteep = isBlockSteepSlope(surface, wx, wy);
  const zr = resolveZoneRole(project, cx, cy, bx, by, wx, wy);
  ctx.roles[idx] = zr.role;
  ctx.zoneIds[idx] = zr.zoneId;
  ctx.heightMults[idx] = zr.heightMultiplier;
  ctx.graphBlocked[idx] = graphHit.blocked ? 1 : 0;
  ctx.steepSlope[idx] = isSteep ? 1 : 0;
  ctx.blocked[idx] = graphHit.blocked || (zr.role !== 'water' && zr.role !== 'plaza' && isSteep) ? 1 : 0;
  ctx.facings[idx] = snapAngleTo90Deg(graphHit.bestNormal.nx, graphHit.bestNormal.ny);
}

/**
 * チャンク内のブロックマスク・ゾーニング役割・道路向きを構築する。
 * @param project マッププロジェクト
 * @param surface 地形表面
 * @param nodeMap ノード辞書
 * @param cx チャンク X
 * @param cy チャンク Y
 * @returns チャンクグリッド文脈
 */
function buildChunkGridContext(
  project: MapProject,
  surface: TerrainSurface | undefined,
  nodeMap: Map<string, MapNode>,
  cx: number,
  cy: number,
): ChunkGridContext {
  const N = PLACEMENT_BLOCKS_PER_CHUNK;
  const total = N * N;
  const ctx: ChunkGridContext = {
    blocked: new Uint8Array(total),
    graphBlocked: new Uint8Array(total),
    steepSlope: new Uint8Array(total),
    occupied: new Uint8Array(total),
    roles: new Array<ZoneRole>(total).fill('plaza'),
    zoneIds: new Array<string>(total).fill(''),
    heightMults: new Float32Array(total),
    facings: new Float32Array(total),
    surfaceKinds: new Array<SurfaceKind>(total).fill('plaza'),
  };

  for (let by = 0; by < N; by++) {
    for (let bx = 0; bx < N; bx++) {
      populateChunkBlockContext(project, surface, nodeMap, cx, cy, bx, by, ctx);
    }
  }
  blockDriveInFacilities(project, cx, cy, ctx.blocked, ctx.graphBlocked);
  return ctx;
}

/**
 * 公園ブロックと草パッチ（10倍密度・歩道除外）を隙間なく配置する
 * @param project マッププロジェクト
 * @param nodeMap ノード辞書
 * @param surface 地形表面
 * @param ctx チャンクグリッド文脈
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param bx ブロック X
 * @param by ブロック Y
 * @param hash ハッシュ値
 * @param out 出力先アキュムレータ
 */
function placeParkBlock(
  project: MapProject,
  nodeMap: Map<string, MapNode>,
  surface: TerrainSurface | undefined,
  ctx: ChunkGridContext,
  cx: number,
  cy: number,
  bx: number,
  by: number,
  hash: number,
  out: EnvOutputAccumulator,
): void {
  const idx = by * PLACEMENT_BLOCKS_PER_CHUNK + bx;
  ctx.occupied[idx] = 1;
  ctx.surfaceKinds[idx] = 'park';
  if (!out.includeVisualDetails) return;
  const [wx, wy] = blockCenter(cx, cy, bx, by);
  pushAdaptiveSurfacePads(
    surface,
    out.parkPads,
    wx,
    wy,
    PLACEMENT_BLOCK_METERS,
    PLACEMENT_BLOCK_METERS,
    TILE_SURFACE_OFFSET,
    smoothGreenColor(wx, wy, project.spec.seed),
    out.carriagewayMask,
  );
  pushGrassClumpsInRect(
    project,
    nodeMap,
    out.grassClumps,
    surface,
    wx,
    wy,
    PLACEMENT_BLOCK_METERS * 0.96,
    PLACEMENT_BLOCK_METERS * 0.96,
    18 + (hash % 13),
    project.spec.seed + bx * 17 + by * 31,
  );
}

/**
 * 歩行可能な舗装広場パッドをスパン範囲に敷き詰める
 * @param project マッププロジェクト
 * @param surface 地形表面
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param bx ブロック X
 * @param by ブロック Y
 * @param span [sw, sh]
 * @param out 出力先アキュムレータ
 */
function placePlazaSpan(
  project: MapProject,
  surface: TerrainSurface | undefined,
  cx: number,
  cy: number,
  bx: number,
  by: number,
  span: [number, number],
  out: EnvOutputAccumulator,
): void {
  if (!out.includeVisualDetails) return;
  const [sw, sh] = span;
  const w = sw * PLACEMENT_BLOCK_METERS;
  const d = sh * PLACEMENT_BLOCK_METERS;
  const wx = cx * CHUNK_METERS + (bx + sw * 0.5) * PLACEMENT_BLOCK_METERS;
  const wy = cy * CHUNK_METERS + (by + sh * 0.5) * PLACEMENT_BLOCK_METERS;
  pushAdaptiveSurfacePads(
    surface,
    out.plazaPads,
    wx,
    wy,
    w,
    d,
    TILE_SURFACE_OFFSET,
    smoothPlazaColor(wx, wy, project.spec.seed),
    out.carriagewayMask,
  );
}

/**
 * 水域パッドを隙間なく配置する
 * @param surface 地形表面
 * @param ctx チャンクグリッド文脈
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param bx ブロック X
 * @param by ブロック Y
 * @param out 出力先アキュムレータ
 */
function placeWaterBlock(
  surface: TerrainSurface | undefined,
  ctx: ChunkGridContext,
  cx: number,
  cy: number,
  bx: number,
  by: number,
  out: EnvOutputAccumulator,
): void {
  const idx = by * PLACEMENT_BLOCKS_PER_CHUNK + bx;
  ctx.occupied[idx] = 1;
  ctx.surfaceKinds[idx] = 'water';
  const [wx, wy] = blockCenter(cx, cy, bx, by);
  pushAdaptiveSurfacePads(
    surface,
    out.waterPads,
    wx,
    wy,
    PLACEMENT_BLOCK_METERS,
    PLACEMENT_BLOCK_METERS,
    WATER_SURFACE_OFFSET,
    0x0284c7,
  );
}

/**
 * 指定スパンを占有済みとしてマークし、地表種別を記録する
 * @param ctx チャンクグリッド文脈
 * @param bx 左上ブロック X
 * @param by 左上ブロック Y
 * @param span [sw, sh]
 * @param surfaceKind 地表種別
 */
function markSpanOccupied(
  ctx: ChunkGridContext,
  bx: number,
  by: number,
  span: [number, number],
  surfaceKind: SurfaceKind,
): void {
  const N = PLACEMENT_BLOCKS_PER_CHUNK;
  for (let dy = 0; dy < span[1]; dy++) {
    const rowOff = (by + dy) * N + bx;
    for (let dx = 0; dx < span[0]; dx++) {
      ctx.occupied[rowOff + dx] = 1;
      ctx.surfaceKinds[rowOff + dx] = surfaceKind;
    }
  }
}

/**
 * 点 (px, py) から線分への最近接点座標を返す
 * @param px 点 X
 * @param py 点 Y
 * @param seg 線分
 * @returns 最近接点と距離
 */
function closestPointOnSegment(px: number, py: number, seg: RoadSegmentRef): { x: number; y: number; dist: number } {
  const vx = seg.x1 - seg.x0;
  const vy = seg.y1 - seg.y0;
  const lenSq = vx * vx + vy * vy;
  const t = lenSq > 1e-6 ? Math.max(0, Math.min(1, ((px - seg.x0) * vx + (py - seg.y0) * vy) / lenSq)) : 0;
  const x = seg.x0 + vx * t;
  const y = seg.y0 + vy * t;
  return { x, y, dist: Math.hypot(px - x, py - y) };
}

/**
 * 2D 多角形を半平面 (p - origin) · normal <= maxProj でクリッピングする (Sutherland-Hodgman)
 * @param poly 元多角形
 * @param ox 基準点 X
 * @param oy 基準点 Y
 * @param nx 法線 X
 * @param ny 法線 Y
 * @param maxProj 許容最大射影値
 * @returns クリップ後多角形
 */
function clipPolygonHalfPlane(
  poly: ReadonlyArray<[number, number]>,
  ox: number,
  oy: number,
  nx: number,
  ny: number,
  maxProj: number,
): Array<[number, number]> {
  const res: Array<[number, number]> = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = (a[0] - ox) * nx + (a[1] - oy) * ny - maxProj;
    const db = (b[0] - ox) * nx + (b[1] - oy) * ny - maxProj;
    if (da <= 0) res.push(a);
    if ((da <= 0 && db > 0) || (da > 0 && db <= 0)) {
      const t = da / (da - db);
      res.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return res;
}

/**
 * 2D 多角形の面積を靴紐の公式で計算する
 * @param poly 多角形頂点列
 * @returns 面積 (m^2)
 */
function polygonArea(poly: ReadonlyArray<[number, number]>): number {
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i];
    const [x1, y1] = poly[(i + 1) % poly.length];
    sum += x0 * y1 - x1 * y0;
  }
  return Math.abs(sum) * 0.5;
}

/**
 * 建物中心から最も近い斜め道路を検索する
 * @param bx 建物中心 X
 * @param by 建物中心 Y
 * @param maxReach 探索最大距離 (m)
 * @param roadSegments 道路線分列
 * @returns 最寄り斜め道路への単位法線と距離（該当なし時は null）
 */
function findNearestDiagonalRoadNormal(
  bx: number,
  by: number,
  maxReach: number,
  roadSegments: ReadonlyArray<RoadSegmentRef>,
): { nx: number; ny: number } | null {
  let bestDist = maxReach;
  let bestNx = 0;
  let bestNy = 0;
  for (const seg of roadSegments) {
    const len = Math.hypot(seg.x1 - seg.x0, seg.y1 - seg.y0);
    if (len < 1) continue;
    const ux = (seg.x1 - seg.x0) / len;
    const uy = (seg.y1 - seg.y0) / len;
    if (Math.abs(ux) <= 0.12 || Math.abs(uy) <= 0.12) continue;
    const cp = closestPointOnSegment(bx, by, seg);
    if (cp.dist >= bestDist || cp.dist < 0.5) continue;
    bestDist = cp.dist;
    bestNx = (cp.x - bx) / cp.dist;
    bestNy = (cp.y - by) / cp.dist;
  }
  return bestNx !== 0 || bestNy !== 0 ? { nx: bestNx, ny: bestNy } : null;
}

/**
 * 斜め道路に面したビルを道路角度に沿う台形・多角形フットプリントへクリップする
 * @param bx 建物中心 X
 * @param by 建物中心 Y
 * @param w 矩形幅
 * @param d 矩形奥行
 * @param roadSegments 道路線分列
 * @returns 道路角度追従の多角形頂点列（斜め道路に面していない場合は undefined）
 */
function computeRoadAlignedPolygon(
  bx: number,
  by: number,
  w: number,
  d: number,
  roadSegments: ReadonlyArray<RoadSegmentRef>,
): Array<[number, number]> | undefined {
  const normal = findNearestDiagonalRoadNormal(bx, by, Math.max(w, d) * 0.5 + 18, roadSegments);
  if (!normal) return undefined;
  const hw = w * 0.5;
  const hd = d * 0.5;
  const rect: Array<[number, number]> = [
    [bx - hw, by + hd],
    [bx + hw, by + hd],
    [bx + hw, by - hd],
    [bx - hw, by - hd],
  ];
  let sMin = Infinity;
  let sMax = -Infinity;
  for (const [px, py] of rect) {
    const s = (px - bx) * normal.nx + (py - by) * normal.ny;
    sMin = Math.min(sMin, s);
    sMax = Math.max(sMax, s);
  }
  const sClip = sMax - Math.min(3.8, (sMax - sMin) * 0.35);
  const clipped = clipPolygonHalfPlane(rect, bx, by, normal.nx, normal.ny, sClip);
  if (clipped.length < 3 || polygonArea(clipped) < w * d * 0.45) return undefined;
  return clipped;
}

/**
 * 点から線分 (a->b) への最短距離を求める
 * @param px 点 X
 * @param py 点 Y
 * @param a 始点
 * @param b 終点
 * @returns 最短距離
 */
function distPointToEdgeSegment(px: number, py: number, a: MapNode, b: MapNode): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return Infinity;
  const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / lenSq));
  return Math.hypot(px - (a.x + dx * t), py - (a.y + dy * t));
}

/**
 * 駅ブロック上またはごく近傍を鉄道路線が通るか判定し、通る場合は線路高さオフセットを返す
 * @param project マッププロジェクト
 * @param nodeMap ノード辞書
 * @param wx ブロック中心 X
 * @param wy ブロック中心 Y
 * @returns 線路高さオフセット (m)、通らない場合は null
 */
function findRailOffsetOnStationBlock(
  project: MapProject,
  nodeMap: Map<string, MapNode>,
  wx: number,
  wy: number,
): number | null {
  for (const edge of project.edges) {
    if (edge.kind !== 'rail') continue;
    const a = nodeMap.get(edge.from);
    const b = nodeMap.get(edge.to);
    if (!a || !b || distPointToEdgeSegment(wx, wy, a, b) > 9.0) continue;
    if (edge.elevationMode === 'viaduct') return 10.0;
    if (edge.elevationMode === 'custom') return edge.customHeightMeters ?? 8.0;
    return 8.0;
  }
  return null;
}

/**
 * 渋谷駅風の「中層階ホーム + 大屋根 (+ 統合商業ビル)」記述子を生成する
 * @param surface 地形表面
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param bx ブロック X
 * @param by ブロック Y
 * @param railOffset 中層階線路の地上からの高さ [m]
 * @param hash ハッシュ値
 * @returns 駅ホーム建物記述子
 */
function createStationPlatformBuilding(
  surface: TerrainSurface | undefined,
  cx: number,
  cy: number,
  bx: number,
  by: number,
  railOffset: number,
  hash: number,
): ProceduralBuildingDescriptor {
  const B = PLACEMENT_BLOCK_METERS;
  const x = cx * CHUNK_METERS + (bx + 0.5) * B;
  const y = cy * CHUNK_METERS + (by + 0.5) * B;
  const baseZ = surface ? surface.meshHeightAt(x, y) : 0;
  const w = 9.4;
  const d = 9.4;
  const hasIntegratedMall = hash % 2 === 0;
  const layers: ProceduralBuildingLayer[] = [
    // 地上コンコース支柱基部
    { role: 'base', moduleId: 'base_concrete', zBottom: baseZ - 1.0, height: 1.0, repeatY: 1, insetMeters: 0.4 },
    // 中層階ホーム床版（線路高さに合わせる）
    { role: 'lower', moduleId: 'base_stone', zBottom: baseZ + railOffset - 0.8, height: 0.8, repeatY: 1, insetMeters: 0.1 },
    // ホーム屋根・駅舎庇（中層階の電車通過空間を確保して上部に配置）
    { role: 'lower', moduleId: 'lower_sign', zBottom: baseZ + railOffset + 4.2, height: 1.4, repeatY: 1, insetMeters: 0.05 },
  ];
  let topZ = baseZ + railOffset + 5.6;
  if (hasIntegratedMall) {
    const mallFloors = 2 + (hash % 4);
    const mallH = mallFloors * 3.2;
    layers.push({ role: 'mid', moduleId: 'mid_office', zBottom: topZ, height: mallH, repeatY: mallFloors, insetMeters: 0.3 });
    topZ += mallH;
    layers.push({ role: 'crown', moduleId: 'crown_parapet', zBottom: topZ, height: 1.2, repeatY: 1, insetMeters: 0.35 });
  }
  return {
    kind: 'station_complex',
    footprintShape: 'box',
    cx,
    cy,
    bx,
    by,
    x,
    y,
    w,
    d,
    baseZ,
    facingRad: 0,
    colorHex: hasIntegratedMall ? 0xe2e8f0 : 0xcbd5e1,
    roofShape: 'flat_parapet',
    roofHeight: 0.4,
    roofColorHex: 0x475569,
    layers,
    // 中層階の線路を電車が貫通できるよう、ホームブロックの地上当たり判定は空にする
    collisionParts: [],
  };
}

/**
 * 駅ブロック上を線路が通る場合に中層階ホームを配置する
 * @param project マッププロジェクト
 * @param nodeMap ノード辞書
 * @param surface 地形表面
 * @param ctx チャンクグリッド文脈
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param bx ブロック X
 * @param by ブロック Y
 * @param hash ハッシュ値
 * @param out 出力先アキュムレータ
 * @returns 配置した場合は true
 */
function tryPlaceStationPlatform(
  project: MapProject,
  nodeMap: Map<string, MapNode>,
  surface: TerrainSurface | undefined,
  ctx: ChunkGridContext,
  cx: number,
  cy: number,
  bx: number,
  by: number,
  hash: number,
  out: EnvOutputAccumulator,
): boolean {
  const [wx, wy] = blockCenter(cx, cy, bx, by);
  const railOffset = findRailOffsetOnStationBlock(project, nodeMap, wx, wy);
  if (railOffset === null) return false;
  markSpanOccupied(ctx, bx, by, [1, 1], 'plaza');
  placePlazaSpan(project, surface, cx, cy, bx, by, [1, 1], out);
  out.buildings.push(createStationPlatformBuilding(surface, cx, cy, bx, by, railOffset, hash));
  return true;
}

/**
 * 1 ブロックに水域・広場・公園・駅・建物を配置する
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

  if (role === 'station' && tryPlaceStationPlatform(project, nodeMap, surface, ctx, cx, cy, bx, by, hash, out)) {
    return;
  }
  if (ctx.graphBlocked[idx]) {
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
  out.buildings.push(
    createBuildingForSpan(
      project,
      nodeMap,
      surface,
      cx,
      cy,
      bx,
      by,
      span,
      kind,
      ctx.heightMults[idx],
      ctx.facings[idx],
      hash,
      out.roadSegments,
      out.includeVisualDetails ? out.grassClumps : undefined,
    ),
  );
}

/**
 * マップ全体の格子から地表種別を参照する（マップ外は最寄りの端のブロック。端まで続く水域に偽の岸を作らない）
 * @param grid マップ全体の地表種別 [gy][gx]
 * @param gx グローバルブロック X
 * @param gy グローバルブロック Y
 * @returns 地表種別
 */
function sampleSurfaceGrid(grid: SurfaceKind[][], gx: number, gy: number): SurfaceKind {
  const y = Math.max(0, Math.min(grid.length - 1, gy));
  const row = grid[y];
  return row[Math.max(0, Math.min(row.length - 1, gx))];
}

/**
 * 地表種別ごとの地面色（Dual-Grid の岸・陸側の塗り用。パッドと同じ空間ノイズ色）
 * @param kind 地表種別
 * @param wx ワールド X
 * @param wy ワールド Y
 * @param seed シード値
 * @returns 16 進カラー
 */
function surfaceGroundColor(kind: SurfaceKind, wx: number, wy: number, seed: number): number {
  return kind === 'plaza' ? smoothPlazaColor(wx, wy, seed) : smoothGreenColor(wx, wy, seed);
}

/**
 * Dual-Grid 表示格子の 1 セル分を判定し、水を含むセルなら記述子を返す
 * @param project マッププロジェクト
 * @param surface 地形表面
 * @param grid マップ全体の地表種別
 * @param dx 表示格子 X（セルの隅 = グローバルブロック dx, dx+1）
 * @param dy 表示格子 Y
 * @returns セル記述子（水を含まなければ null）
 */
function buildDualWaterCellAt(
  project: MapProject,
  surface: TerrainSurface | undefined,
  grid: SurfaceKind[][],
  dx: number,
  dy: number,
): DualWaterCellDescriptor | null {
  const kinds: SurfaceKind[] = [
    sampleSurfaceGrid(grid, dx, dy),
    sampleSurfaceGrid(grid, dx + 1, dy),
    sampleSurfaceGrid(grid, dx, dy + 1),
    sampleSurfaceGrid(grid, dx + 1, dy + 1),
  ];
  const mask = computeDualGridMask(
    kinds[0] === 'water',
    kinds[1] === 'water',
    kinds[2] === 'water',
    kinds[3] === 'water',
  );
  if (mask === 0) return null;

  const B = PLACEMENT_BLOCK_METERS;
  const cellCx = (dx + 1) * B;
  const cellCy = (dy + 1) * B;
  const h = B * 0.5;
  const cornerXY: Array<[number, number]> = [
    [cellCx - h, cellCy - h],
    [cellCx + h, cellCy - h],
    [cellCx - h, cellCy + h],
    [cellCx + h, cellCy + h],
  ];
  /**
   * 地形表面の高さ（地形無しは 0）
   * @param x ワールド X
   * @param y ワールド Y
   * @returns 高さ [m]
   */
  const zAt = (x: number, y: number) => (surface ? surface.meshHeightAt(x, y) : 0);
  const zCorners = cornerXY.map(([x, y]) => zAt(x, y)) as [number, number, number, number];
  const landIdx = kinds.findIndex((k) => k !== 'water');
  const landColorHex =
    landIdx >= 0
      ? surfaceGroundColor(kinds[landIdx], cornerXY[landIdx][0], cornerXY[landIdx][1], project.spec.seed)
      : smoothGreenColor(cellCx, cellCy, project.spec.seed);
  const baseZ = zAt(cellCx, cellCy);
  return {
    cx: cellCx,
    cy: cellCy,
    size: B,
    mask,
    mode: kinds.includes('park') ? 'park_curve' : 'plaza_wall',
    zLand: baseZ + TILE_SURFACE_OFFSET,
    zWater: baseZ + WATER_SURFACE_OFFSET,
    zCorners,
    landColorHex,
  };
}

/**
 * Dual-Grid 方式でマップ全体の水域の表示格子セル（マスク 1〜15）を収集する
 * チャンク単位ではなくマップ全体の格子で判定し、チャンク境界をまたぐ水域も正しく繋ぐ（env_water_grass_and_emergency_vfx_spec §3）。
 * @param project マッププロジェクト
 * @param surface 地形表面
 * @param out 出力先アキュムレータ
 */
function collectDualWaterCells(project: MapProject, surface: TerrainSurface | undefined, out: EnvOutputAccumulator): void {
  const grid = out.surfaceGrid;
  if (!grid || grid.length === 0) return;
  const W = grid[0].length;
  const H = grid.length;
  for (let dy = -1; dy < H; dy++) {
    for (let dx = -1; dx < W; dx++) {
      const cell = buildDualWaterCellAt(project, surface, grid, dx, dy);
      if (cell) out.dualWaterCells.push(cell);
    }
  }
}

/**
 * チャンクの地表種別をマップ全体の格子へ書き写す
 * @param ctx チャンクグリッド文脈
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param out 出力先アキュムレータ
 */
function copyChunkSurfaceKinds(ctx: ChunkGridContext, cx: number, cy: number, out: EnvOutputAccumulator): void {
  const grid = out.surfaceGrid;
  if (!grid) return;
  const N = PLACEMENT_BLOCKS_PER_CHUNK;
  for (let by = 0; by < N; by++) {
    const rowOff = by * N;
    const dstRow = grid[cy * N + by];
    for (let bx = 0; bx < N; bx++) dstRow[cx * N + bx] = ctx.surfaceKinds[rowOff + bx];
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
 */
function populateChunk(
  project: MapProject,
  surface: TerrainSurface | undefined,
  nodeMap: Map<string, MapNode>,
  cx: number,
  cy: number,
  out: EnvOutputAccumulator,
): void {
  const N = PLACEMENT_BLOCKS_PER_CHUNK;
  const ctx = buildChunkGridContext(project, surface, nodeMap, cx, cy);
  for (let by = 0; by < N; by++) {
    for (let bx = 0; bx < N; bx++) {
      placeSingleBlock(project, nodeMap, surface, ctx, cx, cy, bx, by, out);
    }
  }
  copyChunkSurfaceKinds(ctx, cx, cy, out);
}

/**
 * プロジェクト内の道路エッジ線分列を収集する
 * @param project マッププロジェクト
 * @param nodeMap ノード辞書
 * @returns 道路線分配列
 */
function collectRoadSegments(project: MapProject, nodeMap: Map<string, MapNode>): RoadSegmentRef[] {
  const segs: RoadSegmentRef[] = [];
  for (const e of project.edges) {
    if (e.kind !== 'road') continue;
    const a = nodeMap.get(e.from);
    const b = nodeMap.get(e.to);
    if (!a || !b) continue;
    const pts: Array<{ x: number; y: number }> = [
      { x: a.x, y: a.y },
      ...(e.controlPoints ?? []).map(([x, y]) => ({ x, y })),
      { x: b.x, y: b.y },
    ];
    for (let i = 0; i + 1 < pts.length; i++) {
      segs.push({ x0: pts[i].x, y0: pts[i].y, x1: pts[i + 1].x, y1: pts[i + 1].y });
    }
  }
  return segs;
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
  const includeVisualDetails = options?.includeVisualDetails ?? true;
  const surface = project.terrainCells.length > 0 ? getProjectTerrainSurface(project) : undefined;
  const nodeMap = new Map<string, MapNode>(project.nodes.map((n) => [n.id, n]));
  const precomputed = project.precomputed;
  const out: EnvOutputAccumulator = {
    includeVisualDetails,
    roadSegments: precomputed?.roadSegments ?? collectRoadSegments(project, nodeMap),
    carriagewayMask: includeVisualDetails ? buildGroundCarriagewayMask(project, surface) : undefined,
    buildings: [],
    parkPads: [],
    plazaPads: [],
    waterPads: [],
    waterShoreCurves: [],
    dualWaterCells: precomputed?.dualWaterCells ? precomputed.dualWaterCells.slice() : [],
    grassClumps: [],
    retainingWalls: includeVisualDetails ? collectRetainingWalls(project, surface) : [],
    surfaceGrid: includeVisualDetails
      ? Array.from({ length: project.spec.chunksY * PLACEMENT_BLOCKS_PER_CHUNK }, () =>
          Array<SurfaceKind>(project.spec.chunksX * PLACEMENT_BLOCKS_PER_CHUNK).fill('plaza'),
        )
      : null,
  };

  for (let cy = 0; cy < project.spec.chunksY; cy++) {
    for (let cx = 0; cx < project.spec.chunksX; cx++) {
      populateChunk(project, surface, nodeMap, cx, cy, out);
    }
  }
  if (!precomputed?.dualWaterCells) {
    collectDualWaterCells(project, surface, out);
  }
  // 判定用の全体格子は結果に含めない
  out.surfaceGrid = null;

  return out;
}

/**
 * マップエディタ保存・出力時に、データ量が爆発しない範囲で事前計算メタデータを付与する。
 * 配置オブジェクトの地形標高 Z・道路線分・Dual-Grid 水域セルを事前解決してランタイム負荷を軽減する。
 * @param project 元のマッププロジェクト
 * @returns 事前計算メタデータ付きのマッププロジェクト
 */
export function precomputeMapProject(project: MapProject): MapProject {
  const surface = project.terrainCells.length > 0 ? getProjectTerrainSurface(project) : undefined;
  const nodeMap = new Map<string, MapNode>(project.nodes.map((n) => [n.id, n]));
  const roadSegments = collectRoadSegments(project, nodeMap);
  const env = buildProceduralEnvironment({ ...project, precomputed: undefined });
  const objects = project.objects?.map((obj) =>
    obj.heightMode === 'manual' || !surface ? obj : { ...obj, z: surface.meshHeightAt(obj.x, obj.y) },
  );

  return {
    ...project,
    ...(objects ? { objects } : {}),
    precomputed: {
      objectZPrebaked: true,
      roadSegments,
      dualWaterCells: env.dualWaterCells,
    },
  };
}
