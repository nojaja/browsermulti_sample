import { pointInPolygon } from '../math/scalar';
import { roadHalfWidth, SIDEWALK_WIDTH_METERS } from '../road/profiles';
import { getProjectTerrainSurface } from '../road/roadCorridor';
import { getCachedRoadLayout, resolveRoadLayout } from '../road/roadLayout';
import { computeRailBallastHalfWidth, resolveEdgeEffectiveMode } from '../road/roadNetwork';
import { normalizeViaductHeight } from '../road/viaductHeight';
import {
  CHUNK_METERS,
  type MapNode,
  type MapProject,
  PLACEMENT_BLOCK_METERS,
  PLACEMENT_BLOCKS_PER_CHUNK,
  type RetainingWallDescriptor,
  TERRAIN_CELL_METERS,
  TERRAIN_CELLS_PER_CHUNK,
} from '../schema/mapSchema';
import { TERRAIN_SUBDIVISIONS, type TerrainSurface } from '../terrain/terrainSurface';
import { computeDualGridMask } from './dualGridWater';
import {
  buildParkingLotDescriptor,
  type ParkingLotDescriptor,
  type ParkingRect,
  parkingRectsOverlap,
  resolveParkingRoadFacing,
  shouldReplaceBuildingWithParking,
} from './parkingLots';
import { type ParkTreePlacement, pushParkTreeInBlock } from './parkTrees';
import { blockCenter, findTopPriorityArea, isWorldPointBlockedByGraph, snapAngleTo90Deg } from './placement';

/** 屋根形状プリセット */
export type RoofShape = 'flat_parapet' | 'gable' | 'hip' | 'shed' | 'stepped_crown';

/** 建物の平面形状パターン */
export type FootprintShape = 'box' | 'rounded_barrel' | 'tetromino_l' | 'tetromino_t' | 'tetromino_z';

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
  /** トンネル側壁など部分矩形として描画する際のローカル指定矩形 */
  customBox?: { x: number; y: number; w: number; d: number };
}

/** 建物の物理当たり判定用構成矩形 */
export interface BuildingCollisionPart {
  x: number;
  y: number;
  w: number;
  d: number;
}

/** 歩道隣接ビルの中層階袖看板記述子 */
export interface ProjectingSignDescriptor {
  x: number;
  y: number;
  zBottom: number;
  height: number;
  width: number;
  depth: number;
  colorHex: number;
  angleRad?: number;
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
  /** 歩道に隣接したビルの中層階袖看板 */
  projectingSigns?: ProjectingSignDescriptor[];
}

/** 木の幹と道路・歩道の外縁との最小の離れ [m]（樹冠が歩道へ少し張り出すのは許す） */
const PARK_TREE_ROAD_MARGIN = 1.5;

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

export type { RetainingWallDescriptor };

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
  /** タイムズ風の平面パーキング（高層ビル以外を低確率で置換。乗り入れ可能で建物コリジョン非生成） */
  parkingLots: ParkingLotDescriptor[];
  parkPads: ParkPadDescriptor[];
  plazaPads: ParkPadDescriptor[];
  waterPads: ParkPadDescriptor[];
  waterShoreCurves: WaterShoreCurveDescriptor[];
  dualWaterCells: DualWaterCellDescriptor[];
  grassClumps: GrassClumpPlacement[];
  /** 公園の木（visual_update_daytime_tokyo_spec §7.2） */
  parkTrees: ParkTreePlacement[];
  retainingWalls: RetainingWallDescriptor[];
}

interface WeightedOption<T> {
  value: T;
  weight: number;
}

type ZoneRole = 'office' | 'commercial' | 'residential' | 'industrial' | 'park' | 'plaza' | 'water' | 'station';
export type SurfaceKind = 'park' | 'plaza' | 'water';
export type BuildingKind = Exclude<StructureKind, 'park_greenery' | 'plaza_pavement'>;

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

type Vec2 = [number, number];

interface RoadSegmentRef {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  clearanceHalf?: number;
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

interface EnvOutputAccumulator extends ProceduralEnvironmentResult {
  includeVisualDetails: boolean;
  skipBuildings?: boolean;
  roadSegments: RoadSegmentRef[];
  carriagewayMask?: GroundCarriagewayMask;
  /** マップ全体の配置ブロックの地表種別 [gy][gx]（Dual-Grid をチャンク境界をまたいで求めるため） */
  surfaceGrid: SurfaceKind[][] | null;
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
 * 全チャンクに対して {@link populateChunk} を順番に実行する
 * @param project マッププロジェクト
 * @param surface 地形表面
 * @param nodeMap ノード辞書
 * @param out 出力先
 */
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
  office_building: [0xe6e8eb, 0xd4d8de, 0xc0c6ce, 0xa8b0ba, 0xdadce0],
  commercial_building: [0xf0f1f3, 0xe4e6e9, 0xdce0e5, 0xe7e7e7, 0xd8dde4],
  apartment_building: [0xe7e4dc, 0xdcd7cd, 0xcfcac0, 0xd4d4d8],
  mansion_building: [0xe6e2da, 0xd6cfc4, 0xc6bdb0, 0xdcdad6, 0xbeb2a4, 0xd2cac2],
  warehouse: [0x9ca3af, 0x94a3b8, 0x64748b, 0xa8a29e],
  detached_house: [0xfef9c3, 0xfde68a, 0xe7e5e4, 0xdbf4ff, 0xfecdd3],
  station_complex: [0xe2e8f0, 0xcbd5e1, 0xd4d8de, 0xe6e2da],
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

/** 建物の最高高さ（地面から屋上面まで）[m]（visual_update_daytime_tokyo_spec §5.3） */
export const MAX_BUILDING_HEIGHT = 60;
/** 中層階 1 階の高さ・最上層（パラペット）の高さ [m] */
const MID_FLOOR_HEIGHT = 3.2;
const CROWN_HEIGHT = 1.2;
/** 事務所ビルのうち高層棟にする割合（ハッシュの剰余）と、足す中層階の階数 */
const OFFICE_TOWER_MOD = 5;
const OFFICE_TOWER_EXTRA_FLOORS = 4;

/**
 * 建物の種別とハッシュから中層階のモジュールIDを決める
 * @param kind 建物種別
 * @param hash ハッシュ値
 * @returns モジュール ID
 */
function resolveMidModuleId(kind: BuildingKind, hash: number): string {
  if (kind === 'office_building') return (hash >> 3) % 3 === 0 ? 'mid_office_ribbon' : 'mid_office';
  if (kind === 'commercial_building') return (hash >> 3) % 2 === 0 ? 'mid_commercial_glass' : 'mid_office';
  if (kind === 'station_complex') return 'mid_office';
  if (kind === 'mansion_building' || kind === 'apartment_building') return 'mid_apartment';
  if (kind === 'warehouse') return 'mid_warehouse';
  return 'mid_house';
}

/**
 * 建物の種別と高さ倍率から中層階の階数・モジュールIDを決める
 * @param kind 建物種別
 * @param heightMultiplier 高さ倍率
 * @param hash ハッシュ値
 * @returns 階数とモジュール ID
 */
function resolveMidSpec(
  kind: BuildingKind,
  heightMultiplier: number,
  hash: number,
): { floors: number; moduleId: string } {
  const mult = Math.max(0.5, Math.min(2.5, heightMultiplier));
  const moduleId = resolveMidModuleId(kind, hash);
  if (kind === 'office_building') {
    const tower = Math.floor(hash / 7) % OFFICE_TOWER_MOD === 0 ? OFFICE_TOWER_EXTRA_FLOORS : 0;
    return { floors: Math.max(2, Math.round((3 + (hash % 7)) * mult)) + tower, moduleId };
  }
  if (kind === 'commercial_building' || kind === 'station_complex' || kind === 'mansion_building') {
    return { floors: Math.max(2, Math.round((2 + (hash % 4)) * mult)), moduleId };
  }
  if (kind === 'apartment_building' || kind === 'warehouse') {
    return { floors: 1, moduleId };
  }
  return { floors: hash % 2 === 0 ? 1 : 0, moduleId };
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
  const crownH = roofShape === 'flat_parapet' || roofShape === 'stepped_crown' ? CROWN_HEIGHT : 0;
  const maxMidFloors = Math.floor((MAX_BUILDING_HEIGHT - (cursorZ - baseZ) - crownH + 1e-6) / MID_FLOOR_HEIGHT);
  const midFloors = Math.min(midSpec.floors, Math.max(0, maxMidFloors));
  const midH = midFloors * MID_FLOOR_HEIGHT;
  layers.push({
    role: 'mid',
    moduleId: midSpec.moduleId,
    zBottom: cursorZ,
    height: midH,
    repeatY: midFloors,
    insetMeters: kind === 'office_building' ? 0.2 : 0.1,
  });
  cursorZ += midH;

  if (roofShape === 'flat_parapet' || roofShape === 'stepped_crown') {
    layers.push({
      role: 'crown',
      moduleId: 'crown_parapet',
      zBottom: cursorZ,
      height: CROWN_HEIGHT,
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
    if (hash % 4 === 0)
      return [
        [3, 3],
        [3, 2],
        [2, 3],
        [2, 2],
        [3, 1],
        [1, 3],
        [2, 1],
        [1, 2],
      ];
    if (hash % 2 === 0)
      return [
        [3, 2],
        [2, 3],
        [2, 2],
        [2, 1],
        [1, 2],
      ];
    return [
      [2, 2],
      [2, 1],
      [1, 2],
    ];
  }
  if (hash % 3 === 0)
    return [
      [3, 2],
      [2, 3],
      [2, 2],
      [2, 1],
      [1, 2],
    ];
  if (hash % 2 === 0)
    return [
      [2, 2],
      [2, 1],
      [1, 2],
    ];
  return [
    [2, 1],
    [1, 2],
  ];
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
        8 + (hash % 7),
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
    w: Math.max(4.0, sw * PLACEMENT_BLOCK_METERS - 2.0),
    d: Math.max(4.0, sh * PLACEMENT_BLOCK_METERS - 2.0),
  };
}

/**
 * 多角形のいずれかの頂点が道路クリアランス内へ侵入しているか判定する
 * @param poly 多角形頂点列
 * @param seg 道路線分
 * @param ch 道路クリアランス半幅 [m]
 * @returns 侵入していれば true
 */
function hasRoadClearanceViolation(poly: ReadonlyArray<[number, number]>, seg: RoadSegmentRef, ch: number): boolean {
  for (const [px, py] of poly) {
    if (ch - closestPointOnSegment(px, py, seg).dist > 0.05) return true;
  }
  return false;
}

/**
 * 多角形の全頂点が道路クリアランス外へ収まるよう、侵害する道路線分の半平面でクリップする
 * @param poly 初期多角形
 * @param bx 元の建物中心 X
 * @param by 元の建物中心 Y
 * @param roadSegments 道路線分列
 * @returns クリップ後多角形と更新フラグ（削除すべきほど小さい場合は 'remove'）
 */
function clipPolygonByRoadClearances(
  poly: ReadonlyArray<[number, number]>,
  bx: number,
  by: number,
  roadSegments: ReadonlyArray<RoadSegmentRef>,
): { poly: Array<[number, number]>; clipped: boolean } | 'remove' {
  let cur: Array<[number, number]> = poly.map(([x, y]) => [x, y]);
  let clipped = false;
  for (const seg of roadSegments) {
    const ch = seg.clearanceHalf;
    if (ch === undefined || !hasRoadClearanceViolation(cur, seg, ch)) continue;
    // 元の建物中心を基準に、道路中心線から建物側を向く法線を決める
    const refCp = closestPointOnSegment(bx, by, seg);
    if (refCp.dist < 1e-4) return 'remove';
    const nx = (refCp.x - bx) / refCp.dist;
    const ny = (refCp.y - by) / refCp.dist;
    // 建物側条件: (p - refCp) · (-n) >= ch  <=>  (p - refCp) · n <= -ch
    const next = clipPolygonHalfPlane(cur, refCp.x, refCp.y, nx, ny, -ch);
    clipped = true;
    if (next.length < 3) return 'remove';
    cur = next;
  }
  return { poly: cur, clipped };
}

/**
 * 多角形のバウンディングボックス中心とサイズを返す
 * @param poly 多角形頂点列
 * @returns 中心 (x, y) と幅 w・奥行 d
 */
function computePolygonCenterAndSize(poly: ReadonlyArray<[number, number]>): {
  x: number;
  y: number;
  w: number;
  d: number;
} {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [px, py] of poly) {
    minX = Math.min(minX, px);
    maxX = Math.max(maxX, px);
    minY = Math.min(minY, py);
    maxY = Math.max(maxY, py);
  }
  return { x: (minX + maxX) * 0.5, y: (minY + maxY) * 0.5, w: maxX - minX, d: maxY - minY };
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
  const hw = w * 0.5;
  const hd = d * 0.5;
  const baseRect: Array<[number, number]> = [
    [bxPos - hw, byPos + hd],
    [bxPos + hw, byPos + hd],
    [bxPos + hw, byPos - hd],
    [bxPos - hw, byPos - hd],
  ];
  const alignedPoly =
    initialShape === 'box' && kind !== 'detached_house'
      ? computeRoadAlignedPolygon(bxPos, byPos, w, d, roadSegments)
      : undefined;
  const clearanceResult = clipPolygonByRoadClearances(alignedPoly ?? baseRect, bxPos, byPos, roadSegments);
  if (clearanceResult === 'remove') return null;
  if (!clearanceResult.clipped) {
    return { x: bxPos, y: byPos, w, d, footprintShape: initialShape, footprintPolygon: alignedPoly };
  }
  const poly = roundAcutePolygonCorners(clearanceResult.poly);
  const origArea = Math.max(1e-4, w * d);
  const newArea = polygonArea(poly);
  const bbox = computePolygonCenterAndSize(poly);
  if (newArea < Math.max(24, origArea * 0.35) || bbox.w < 4.0 || bbox.d < 4.0) {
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

const SIGN_COLORS = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0xe2e8f0, 0xec4899] as const;

/**
 * 単一道路線分に対する建物後退をミュータブルに適用する
 * @param box 建物矩形（x, y, w, d）
 * @param box.x 建物中心 X
 * @param box.y 建物中心 Y
 * @param box.w 建物幅
 * @param box.d 建物奥行
 * @param seg 道路線分（clearanceHalf 設定済み）
 */
function applyRoadSetbackForSegment(box: { x: number; y: number; w: number; d: number }, seg: RoadSegmentRef): void {
  const clearanceHalf = seg.clearanceHalf;
  if (clearanceHalf === undefined) return;
  const cp = closestPointOnSegment(box.x, box.y, seg);
  if (cp.dist <= 1e-4 || cp.dist >= clearanceHalf + Math.max(box.w, box.d) * 0.5) return;
  const nx = (box.x - cp.x) / cp.dist;
  const ny = (box.y - cp.y) / cp.dist;
  const alongX = Math.abs(nx) >= Math.abs(ny);
  const span = alongX ? box.w : box.d;
  const edgeDist = Math.abs(alongX ? box.x - cp.x : box.y - cp.y) - span * 0.5;
  const trim = Math.min(clearanceHalf - edgeDist, span - 4.0);
  if (trim <= 0.01) return;
  if (alongX) {
    box.w -= trim;
    box.x += Math.sign(nx) * trim * 0.5;
  } else {
    box.d -= trim;
    box.y += Math.sign(ny) * trim * 0.5;
  }
}

/**
 * 歩道外縁とビルの間に 2.0m 以上のマージンを確保するよう建物端をセットバックする
 * @param bx 建物中心 X
 * @param by 建物中心 Y
 * @param w 建物幅
 * @param d 建物奥行
 * @param roadSegments 道路線分列
 * @returns 調整後の位置・サイズ
 */
function setbackBuildingFromSidewalk(
  bx: number,
  by: number,
  w: number,
  d: number,
  roadSegments: ReadonlyArray<RoadSegmentRef>,
): { x: number; y: number; w: number; d: number } {
  const box = { x: bx, y: by, w, d };
  for (const seg of roadSegments) {
    if (seg.clearanceHalf !== undefined) {
      applyRoadSetbackForSegment(box, seg);
    }
  }
  return box;
}

/**
 * 建物が歩道付き道路の近傍にあるか判定する
 * @param bx 建物中心 X
 * @param by 建物中心 Y
 * @param maxDist 最大探索距離
 * @param roadSegments 道路線分列
 * @returns 道路近傍なら true
 */
function isNearAnyRoad(bx: number, by: number, maxDist: number, roadSegments: ReadonlyArray<RoadSegmentRef>): boolean {
  for (const seg of roadSegments) {
    if (closestPointOnSegment(bx, by, seg).dist <= maxDist) return true;
  }
  return false;
}

const SIGN_PROTRUDE_METERS = 1.0;
const SIGN_WALL_EMBED_METERS = 0.18;

/**
 * 縦並びの袖看板配列を生成する
 * @param sx 配置X
 * @param sy 配置Y
 * @param startZ 開始Z
 * @param angleRad 壁法線方向の回転角 (rad)
 * @param hash ハッシュ値
 * @returns 袖看板配列
 */
function createVerticalSignStack(
  sx: number,
  sy: number,
  startZ: number,
  angleRad: number,
  hash: number,
): ProjectingSignDescriptor[] {
  const stackCount = (hash >> 9) % 5 === 0 ? 1 : 2 + ((hash >> 10) % 2);
  const signH = 1.35;
  const gap = 0.25;
  const signs: ProjectingSignDescriptor[] = [];
  for (let i = 0; i < stackCount; i++) {
    signs.push({
      x: sx,
      y: sy,
      zBottom: startZ + i * (signH + gap),
      height: signH,
      width: SIGN_PROTRUDE_METERS,
      depth: 0.28,
      angleRad,
      colorHex: SIGN_COLORS[(hash >> (4 + i * 3)) % SIGN_COLORS.length],
    });
  }
  return signs;
}

/**
 * 指定座標から道路線分群への最短距離を算出する
 * @param px X座標
 * @param py Y座標
 * @param roadSegments 道路線分列
 * @returns 最短距離 (m)
 */
function minDistToRoadSegments(px: number, py: number, roadSegments: ReadonlyArray<RoadSegmentRef>): number {
  let minDist = Infinity;
  for (const seg of roadSegments) {
    const d = closestPointOnSegment(px, py, seg).dist;
    if (d < minDist) minDist = d;
  }
  return minDist;
}

/**
 * ポリゴンを重心方向へ一様スケールでインセットする（描画側 insetPolygonRing と同一式）
 * @param poly 多角形頂点列
 * @param insetMeters インセット量 (m)
 * @returns インセット後頂点列
 */
function insetPolygonRingUniform(poly: ReadonlyArray<[number, number]>, insetMeters: number): Array<[number, number]> {
  if (insetMeters <= 0.001) return poly.map(([x, y]) => [x, y]);
  let cx = 0;
  let cy = 0;
  for (const [px, py] of poly) {
    cx += px;
    cy += py;
  }
  cx /= poly.length;
  cy /= poly.length;
  let maxDist = 0.5;
  for (const [px, py] of poly) maxDist = Math.max(maxDist, Math.hypot(px - cx, py - cy));
  const scale = Math.max(0.25, 1 - insetMeters / maxDist);
  return poly.map(([px, py]) => [cx + (px - cx) * scale, cy + (py - cy) * scale]);
}

/**
 * ポリゴンの符号付き面積を求める（正なら反時計回り）
 * @param poly 多角形頂点列
 * @returns 符号付き面積の2倍
 */
function polygonSignedArea2(poly: ReadonlyArray<[number, number]>): number {
  let area2 = 0;
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[(i + 1) % poly.length];
    area2 += ax * by - bx * ay;
  }
  return area2;
}

/**
 * ポリゴン辺の外向き単位法線ベクトルをワインディング順から求める
 * @param a 辺始点
 * @param b 辺終点
 * @param isCcw ポリゴンが反時計回りなら true
 * @returns 外向き単位法線ベクトル
 */
function outwardEdgeNormal(a: [number, number], b: [number, number], isCcw: boolean): [number, number] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const edgeLen = Math.hypot(dx, dy);
  if (edgeLen < 1e-6) return [1, 0];
  return isCcw ? [dy / edgeLen, -dx / edgeLen] : [-dy / edgeLen, dx / edgeLen];
}

/**
 * ポリゴンをインセットし、道路に最も近い壁面のアンカー座標と外向き法線を求める
 * @param poly 建物フットプリント多角形
 * @param insetMeters インセット量
 * @param hash ハッシュ値
 * @param roadSegments 道路線分列
 * @returns 壁面アンカー情報（有効辺がない場合は null）
 */
function resolvePolygonSignAnchor(
  poly: ReadonlyArray<[number, number]>,
  insetMeters: number,
  hash: number,
  roadSegments: ReadonlyArray<RoadSegmentRef>,
): { sx: number; sy: number; angleRad: number } | null {
  if (poly.length < 3 || roadSegments.length === 0) return null;
  const insetPoly = insetPolygonRingUniform(poly, insetMeters);
  const isCcw = polygonSignedArea2(insetPoly) >= 0;

  let bestEdge: { mx: number; my: number; nx: number; ny: number; len: number; dist: number } | null = null;
  for (let i = 0; i < insetPoly.length; i++) {
    const a = insetPoly[i];
    const b = insetPoly[(i + 1) % insetPoly.length];
    const edgeLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (edgeLen < 1.5) continue;
    const mx = (a[0] + b[0]) * 0.5;
    const my = (a[1] + b[1]) * 0.5;
    const dist = minDistToRoadSegments(mx, my, roadSegments);
    if (!bestEdge || dist < bestEdge.dist) {
      const [nx, ny] = outwardEdgeNormal(a, b, isCcw);
      bestEdge = { mx, my, nx, ny, len: edgeLen, dist };
    }
  }
  if (!bestEdge) return null;
  const tx = -bestEdge.ny;
  const ty = bestEdge.nx;
  const maxSlide = Math.max(0, bestEdge.len * 0.5 - 1.2);
  const slide = (((hash >> 11) % 3) - 1) * Math.min(1.5, maxSlide);
  const protrudeCenter = SIGN_PROTRUDE_METERS * 0.5 - SIGN_WALL_EMBED_METERS;
  return {
    sx: bestEdge.mx + tx * slide + bestEdge.nx * protrudeCenter,
    sy: bestEdge.my + ty * slide + bestEdge.ny * protrudeCenter,
    angleRad: Math.atan2(bestEdge.ny, bestEdge.nx),
  };
}

/**
 * 指定座標が他の矩形パーツ内部に含まれているか判定する
 * @param rects 矩形パーツ一覧
 * @param px 判定 X 座標
 * @param py 判定 Y 座標
 * @param selfIdx 自身のパーツインデックス
 * @returns 他パーツ内部なら true
 */
function isPointInsideOtherRect(
  rects: ReadonlyArray<{ x: number; y: number; hw: number; hd: number }>,
  px: number,
  py: number,
  selfIdx: number,
): boolean {
  return rects.some(
    (r, idx) => idx !== selfIdx && Math.abs(px - r.x) < r.hw - 0.05 && Math.abs(py - r.y) < r.hd - 0.05,
  );
}

/**
 * 1つの矩形パーツの4面のうち他パーツに隠れていない最短道路距離の面を返す
 * @param rects 矩形パーツ一覧
 * @param idx 対象パーツインデックス
 * @param roadSegments 道路線分列
 * @returns 最短距離の壁面情報（全滅時は null）
 */
function findExposedPartFace(
  rects: ReadonlyArray<{ x: number; y: number; hw: number; hd: number }>,
  idx: number,
  roadSegments: ReadonlyArray<RoadSegmentRef>,
): { mx: number; my: number; nx: number; ny: number; span: number; dist: number } | null {
  const r = rects[idx];
  const faces: Array<[number, number, number, number, number]> = [
    [r.x + r.hw, r.y, 1, 0, r.hd * 2],
    [r.x - r.hw, r.y, -1, 0, r.hd * 2],
    [r.x, r.y + r.hd, 0, 1, r.hw * 2],
    [r.x, r.y - r.hd, 0, -1, r.hw * 2],
  ];
  let best: { mx: number; my: number; nx: number; ny: number; span: number; dist: number } | null = null;
  for (const [mx, my, nx, ny, span] of faces) {
    if (isPointInsideOtherRect(rects, mx + nx * 0.2, my + ny * 0.2, idx)) continue;
    const dist = minDistToRoadSegments(mx, my, roadSegments);
    if (!best || dist < best.dist) {
      best = { mx, my, nx, ny, span, dist };
    }
  }
  return best;
}

/**
 * 複数矩形統合ビル（テトロミノ型等）の露出外壁から道路に最も近い壁面アンカーを算出する
 * @param parts 構成矩形配列
 * @param insetMeters インセット量
 * @param hash ハッシュ値
 * @param roadSegments 道路線分列
 * @returns 壁面アンカー情報（有効面がない場合は null）
 */
function resolvePartsSignAnchor(
  parts: ReadonlyArray<{ x: number; y: number; w: number; d: number }>,
  insetMeters: number,
  hash: number,
  roadSegments: ReadonlyArray<RoadSegmentRef>,
): { sx: number; sy: number; angleRad: number } | null {
  if (parts.length === 0 || roadSegments.length === 0) return null;
  const rects = parts.map((p) => ({
    x: p.x,
    y: p.y,
    hw: Math.max(1.2, p.w - insetMeters * 2) * 0.5,
    hd: Math.max(1.2, p.d - insetMeters * 2) * 0.5,
  }));

  let best: { mx: number; my: number; nx: number; ny: number; span: number; dist: number } | null = null;
  for (let i = 0; i < rects.length; i++) {
    const candidate = findExposedPartFace(rects, i, roadSegments);
    if (candidate && (!best || candidate.dist < best.dist)) {
      best = candidate;
    }
  }
  if (!best) return null;
  const maxSlide = Math.max(0, best.span * 0.5 - 1.2);
  const slide = (((hash >> 11) % 3) - 1) * Math.min(1.5, maxSlide);
  const protrudeCenter = SIGN_PROTRUDE_METERS * 0.5 - SIGN_WALL_EMBED_METERS;
  return {
    sx: best.mx + -best.ny * slide + best.nx * protrudeCenter,
    sy: best.my + best.nx * slide + best.ny * protrudeCenter,
    angleRad: Math.atan2(best.ny, best.nx),
  };
}

/**
 * 軸並行箱ビルの道路側壁面アンカー座標と外向き角度を算出する
 * @param bx 建物中心 X
 * @param by 建物中心 Y
 * @param w 建物幅
 * @param d 建物奥行
 * @param facingRad 建物の向き
 * @param insetMeters インセット量
 * @param hash ハッシュ値
 * @returns 壁面アンカー情報
 */
function resolveAxisSignAnchor(
  bx: number,
  by: number,
  w: number,
  d: number,
  facingRad: number,
  insetMeters: number,
  hash: number,
): { sx: number; sy: number; angleRad: number } {
  const dirX = Math.round(Math.cos(facingRad));
  const dirY = Math.round(Math.sin(facingRad));
  const alongX = Math.abs(dirX) >= Math.abs(dirY);
  const nx = alongX ? Math.sign(dirX) || 1 : 0;
  const ny = alongX ? 0 : Math.sign(dirY) || 1;
  const protrudeCenter = SIGN_PROTRUDE_METERS * 0.5 - SIGN_WALL_EMBED_METERS;
  const wallDist = (alongX ? w : d) * 0.5 - insetMeters + protrudeCenter;
  const lateralSpan = Math.max(0.5, (alongX ? d : w) * 0.25);
  const offset = (((hash >> 11) % 3) - 1) * lateralSpan * 0.6;
  return {
    sx: bx + nx * wallDist + (alongX ? 0 : offset),
    sy: by + ny * wallDist + (alongX ? offset : 0),
    angleRad: Math.atan2(ny, nx),
  };
}

/**
 * 歩道に隣接する建物の低層階に縦並びの袖看板（新宿雑居ビル風）をランダム配置する
 * @param bx 建物中心 X
 * @param by 建物中心 Y
 * @param w 建物幅
 * @param d 建物奥行
 * @param facingRad 建物の向き
 * @param kind 建物種別
 * @param layers 建物の層構成
 * @param hash ハッシュ値
 * @param roadSegments 道路線分列
 * @param footprintPolygon 斜め道路追従多角形（存在する場合）
 * @param collisionParts 複数矩形構成パーツ配列（存在する場合）
 * @returns 袖看板配列（非対象時は undefined）
 */
function buildProjectingSigns(
  bx: number,
  by: number,
  w: number,
  d: number,
  facingRad: number,
  kind: BuildingKind,
  layers: ProceduralBuildingLayer[],
  hash: number,
  roadSegments: ReadonlyArray<RoadSegmentRef>,
  footprintPolygon?: ReadonlyArray<[number, number]>,
  collisionParts?: ReadonlyArray<{ x: number; y: number; w: number; d: number }>,
): ProjectingSignDescriptor[] | undefined {
  if (kind === 'detached_house' || kind === 'warehouse') return undefined;
  const lower = layers.find((l) => l.role === 'lower');
  const baseLayer = lower ?? layers.find((l) => l.role === 'ground');
  if (!baseLayer || (hash >> 7) % 10 >= 8) return undefined;
  if (!isNearAnyRoad(bx, by, Math.max(w, d) * 0.5 + 18.0, roadSegments)) return undefined;

  const startZ = lower ? lower.zBottom + 0.25 : baseLayer.zBottom + baseLayer.height + 0.25;
  const polyAnchor =
    footprintPolygon && footprintPolygon.length >= 3
      ? resolvePolygonSignAnchor(footprintPolygon, baseLayer.insetMeters, hash, roadSegments)
      : null;
  const partsAnchor =
    !polyAnchor && collisionParts && collisionParts.length > 0
      ? resolvePartsSignAnchor(collisionParts, baseLayer.insetMeters, hash, roadSegments)
      : null;
  const anchor =
    polyAnchor ?? partsAnchor ?? resolveAxisSignAnchor(bx, by, w, d, facingRad, baseLayer.insetMeters, hash);
  return createVerticalSignStack(anchor.sx, anchor.sy, startZ, anchor.angleRad, hash);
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
  return pointInPolygon(x, y, poly);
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
export function buildGroundCarriagewayMask(
  project: MapProject,
  surface: TerrainSurface | undefined,
): GroundCarriagewayMask {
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
  const { minZ, maxZ } = sampleRectTerrainMinMax(
    surface,
    wx,
    wy,
    PLACEMENT_BLOCK_METERS * 0.9,
    PLACEMENT_BLOCK_METERS * 0.9,
  );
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
  pushParkTreeInBlock(
    {
      cx: wx,
      cy: wy,
      size: PLACEMENT_BLOCK_METERS,
      seed: project.spec.seed,
      /**
       * 幹を置いてよい点か
       * @param x X
       * @param y Y
       * @returns 置いてよければ true
       */
      isClear: (x, y) => isTreeTrunkClear(project, nodeMap, x, y),
      /**
       * 木は公園の地面パッド（地形 + TILE_SURFACE_OFFSET）の上に立てる（影がパッドに埋もれないように）
       * @param x X
       * @param y Y
       * @returns 根元の高さ
       */
      groundAt: (x, y) => (surface ? surface.meshHeightAt(x, y) : 0) + TILE_SURFACE_OFFSET,
    },
    out.parkTrees,
  );
}

/**
 * 木の幹を置いてよい点か（道路・歩道から草より広く離す）
 * @param project マッププロジェクト
 * @param nodeMap ノード辞書
 * @param x X
 * @param y Y
 * @returns 置いてよければ true
 */
function isTreeTrunkClear(project: MapProject, nodeMap: Map<string, MapNode>, x: number, y: number): boolean {
  if (project.edges.length === 0) return true;
  const hit = isWorldPointBlockedByGraph(project, nodeMap, x, y);
  return !hit.blocked && hit.minRoadDist >= hit.minClearance + PARK_TREE_ROAD_MARGIN;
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

/** 鋭角コーナーを角丸にする上限角度 (30度) */
const ACUTE_CORNER_MAX_RAD = Math.PI / 6;
/** 鋭角コーナー角丸時の最大カットバック距離 [m] */
const ACUTE_CORNER_MAX_TRIM_METERS = 2.0;
/** 鋭角コーナー角丸時のベジェ分割数 */
const ACUTE_CORNER_SEGMENTS = 4;

/**
 * 1 頂点とその前後頂点の成す角が maxAngleRad 以下なら 2 次ベジェ曲線で角丸頂点列を出力する
 * @param prev 前の頂点
 * @param curr 現在の頂点
 * @param next 次の頂点
 * @param maxAngleRad 角丸対象とする最大内角 [rad]
 * @param out 出力先頂点配列
 */
function appendRoundedCornerIfAcute(
  prev: readonly [number, number],
  curr: readonly [number, number],
  next: readonly [number, number],
  maxAngleRad: number,
  out: Array<[number, number]>,
): void {
  const ux = prev[0] - curr[0];
  const uy = prev[1] - curr[1];
  const vx = next[0] - curr[0];
  const vy = next[1] - curr[1];
  const lenU = Math.hypot(ux, uy);
  const lenV = Math.hypot(vx, vy);
  if (lenU < 1e-4 || lenV < 1e-4) {
    out.push([curr[0], curr[1]]);
    return;
  }
  const cosTheta = Math.max(-1, Math.min(1, (ux * vx + uy * vy) / (lenU * lenV)));
  if (Math.acos(cosTheta) > maxAngleRad + 1e-6) {
    out.push([curr[0], curr[1]]);
    return;
  }
  const trim = Math.min(ACUTE_CORNER_MAX_TRIM_METERS, lenU * 0.35, lenV * 0.35);
  const sx = curr[0] + (ux / lenU) * trim;
  const sy = curr[1] + (uy / lenU) * trim;
  const ex = curr[0] + (vx / lenV) * trim;
  const ey = curr[1] + (vy / lenV) * trim;
  for (let s = 0; s <= ACUTE_CORNER_SEGMENTS; s++) {
    const t = s / ACUTE_CORNER_SEGMENTS;
    const omt = 1 - t;
    out.push([
      omt * omt * sx + 2 * omt * t * curr[0] + t * t * ex,
      omt * omt * sy + 2 * omt * t * curr[1] + t * t * ey,
    ]);
  }
}

/**
 * 多角形頂点列のうち内角が maxAngleRad 以下の鋭角コーナーを角丸にする
 * @param poly 入力多角形頂点列
 * @param maxAngleRad 角丸対象とする最大内角 [rad]（既定 30度）
 * @returns 角丸処理後の多角形頂点列
 */
export function roundAcutePolygonCorners(
  poly: ReadonlyArray<[number, number]>,
  maxAngleRad = ACUTE_CORNER_MAX_RAD,
): Array<[number, number]> {
  const n = poly.length;
  if (n < 3) return poly.map(([x, y]) => [x, y]);
  const out: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) {
    appendRoundedCornerIfAcute(poly[(i - 1 + n) % n], poly[i], poly[(i + 1) % n], maxAngleRad, out);
  }
  return out;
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
  return roundAcutePolygonCorners(clipped);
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
): { offset: number; alongX: boolean; railHalfWidth: number; railCenterX: number; railCenterY: number } | null {
  for (const edge of project.edges) {
    if (edge.kind !== 'rail') continue;
    const a = nodeMap.get(edge.from);
    const b = nodeMap.get(edge.to);
    if (!a || !b || distPointToEdgeSegment(wx, wy, a, b) > 9.0) continue;
    const alongX = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y);
    let offset = 8.0;
    if (edge.elevationMode === 'viaduct') offset = normalizeViaductHeight(edge.viaductHeightMeters);
    else if (edge.elevationMode === 'custom') offset = edge.customHeightMeters ?? 8.0;
    const railHalfWidth = computeRailBallastHalfWidth(edge.roadProfile);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = Math.max(1e-6, dx * dx + dy * dy);
    const t = Math.max(0, Math.min(1, ((wx - a.x) * dx + (wy - a.y) * dy) / lenSq));
    return {
      offset,
      alongX,
      railHalfWidth,
      railCenterX: a.x + dx * t,
      railCenterY: a.y + dy * t,
    };
  }
  return null;
}

/**
 * 連結駅成分を通過する鉄道エッジ情報を検索する
 * @param project マッププロジェクト
 * @param nodeMap ノード辞書
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param comp 連結ブロック座標配列
 * @returns 線路情報（存在しない場合は null）
 */
function findRailInStationComponent(
  project: MapProject,
  nodeMap: Map<string, MapNode>,
  cx: number,
  cy: number,
  comp: ReadonlyArray<{ bx: number; by: number }>,
): { offset: number; alongX: boolean; railHalfWidth: number; railCenterX: number; railCenterY: number } | null {
  for (const b of comp) {
    const [wx, wy] = blockCenter(cx, cy, b.bx, b.by);
    const info = findRailOffsetOnStationBlock(project, nodeMap, wx, wy);
    if (info) return info;
  }
  return null;
}

/**
 * 線路貫通型の駅ビル層構成（基礎・1F共有＋四角トンネル＋上層商業ビル）を構築する
 * @param baseZ 接地標高
 * @param w 建物幅
 * @param d 建物奥行
 * @param railInfo 線路情報
 * @param railInfo.offset 線路高さオフセット
 * @param railInfo.alongX X軸方向か否か
 * @param railInfo.railHalfWidth 線路道床半幅 (m)
 * @param railInfo.railCenterX 線路中心 X
 * @param railInfo.railCenterY 線路中心 Y
 * @param tx トンネル中心 X
 * @param ty トンネル中心 Y
 * @param wallThick 側壁厚
 * @param hash ハッシュ値
 * @returns 駅ビル層配列
 */
function buildRailStationLayers(
  baseZ: number,
  w: number,
  d: number,
  railInfo: { offset: number; alongX: boolean; railHalfWidth: number; railCenterX: number; railCenterY: number },
  tx: number,
  ty: number,
  wallThick: number,
  hash: number,
): ProceduralBuildingLayer[] {
  const tunnelInnerHalf = railInfo.railHalfWidth + 1.2;
  const tunnelZ = baseZ + railInfo.offset;
  const tunnelH = 5.2;
  const wallOffset = tunnelInnerHalf + wallThick * 0.5;
  const wallBoxA = railInfo.alongX
    ? { x: tx, y: ty - wallOffset, w, d: wallThick }
    : { x: tx - wallOffset, y: ty, w: wallThick, d };
  const wallBoxB = railInfo.alongX
    ? { x: tx, y: ty + wallOffset, w, d: wallThick }
    : { x: tx + wallOffset, y: ty, w: wallThick, d };
  const baseLayers = buildBuildingLayers('station_complex', 'flat_parapet', baseZ, baseZ, 1.0, hash);
  const sharedBase = baseLayers.find((l) => l.role === 'base')!;
  const sharedGround = baseLayers.find((l) => l.role === 'ground')!;
  const groundTop = sharedGround.zBottom + sharedGround.height;
  const tunnelFloorBottom = tunnelZ - 0.8;
  const mallFloors = 2 + (hash % 4);
  const mallH = mallFloors * 3.2;
  const topZ = tunnelZ + tunnelH + 1.4;
  const layers: ProceduralBuildingLayer[] = [sharedBase, sharedGround];
  if (tunnelFloorBottom > groundTop + 0.1) {
    layers.push({
      role: 'lower',
      moduleId: 'lower_sign',
      zBottom: groundTop,
      height: tunnelFloorBottom - groundTop,
      repeatY: 1,
      insetMeters: 0.12,
    });
  }
  layers.push(
    { role: 'lower', moduleId: 'base_stone', zBottom: tunnelFloorBottom, height: 0.8, repeatY: 1, insetMeters: 0.05 },
    {
      role: 'mid',
      moduleId: 'mid_office',
      zBottom: tunnelZ,
      height: tunnelH,
      repeatY: 1,
      insetMeters: 0,
      customBox: wallBoxA,
    },
    {
      role: 'mid',
      moduleId: 'mid_office',
      zBottom: tunnelZ,
      height: tunnelH,
      repeatY: 1,
      insetMeters: 0,
      customBox: wallBoxB,
    },
    { role: 'lower', moduleId: 'lower_sign', zBottom: tunnelZ + tunnelH, height: 1.4, repeatY: 1, insetMeters: 0.05 },
    { role: 'mid', moduleId: 'mid_office', zBottom: topZ, height: mallH, repeatY: mallFloors, insetMeters: 0.3 },
    { role: 'crown', moduleId: 'crown_parapet', zBottom: topZ + mallH, height: 1.2, repeatY: 1, insetMeters: 0.35 },
  );
  return layers;
}

/**
 * 線路を跨ぐ駅ビルの地上当たり判定矩形配列を構築する
 * @param baseZ 建物基準標高
 * @param railOffset 線路高さオフセット
 * @param tunnelInnerHalf トンネル内半幅
 * @param wallThick 側壁厚
 * @param alongX 東西線路かどうか
 * @param tx 駅中心 X
 * @param ty 駅中心 Y
 * @param w 駅幅
 * @param d 駅奥行
 * @returns 当たり判定矩形配列
 */
function buildRailStationCollisionParts(
  baseZ: number,
  railOffset: number,
  tunnelInnerHalf: number,
  wallThick: number,
  alongX: boolean,
  tx: number,
  ty: number,
  w: number,
  d: number,
): BuildingCollisionPart[] {
  const tunnelFloorBottom = baseZ + railOffset - 0.8;
  if (tunnelFloorBottom > baseZ + 3.0) {
    return [{ x: tx, y: ty, w, d }];
  }
  const wallOffset = tunnelInnerHalf + wallThick * 0.5;
  return alongX
    ? [
        { x: tx, y: ty - wallOffset, w, d: wallThick },
        { x: tx, y: ty + wallOffset, w, d: wallThick },
      ]
    : [
        { x: tx - wallOffset, y: ty, w: wallThick, d },
        { x: tx + wallOffset, y: ty, w: wallThick, d },
      ];
}

/**
 * 隣接駅タイル群（連結成分）から統合された 1 つの駅ビル（`station_complex`）を生成する
 * @param surface 地形表面
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param comp 連結ブロック座標配列
 * @param railInfo 線路情報（線路が通らない場合は null）
 * @param seed シード値
 * @param roadSegments 道路線分列
 * @returns 統合駅ビル記述子
 */
function createMergedStationBuilding(
  surface: TerrainSurface | undefined,
  cx: number,
  cy: number,
  comp: ReadonlyArray<{ bx: number; by: number }>,
  railInfo: { offset: number; alongX: boolean; railHalfWidth: number; railCenterX: number; railCenterY: number } | null,
  seed: number,
  roadSegments: ReadonlyArray<RoadSegmentRef>,
): ProceduralBuildingDescriptor {
  const B = PLACEMENT_BLOCK_METERS;
  let minBx = Infinity;
  let maxBx = -Infinity;
  let minBy = Infinity;
  let maxBy = -Infinity;
  for (const b of comp) {
    minBx = Math.min(minBx, b.bx);
    maxBx = Math.max(maxBx, b.bx);
    minBy = Math.min(minBy, b.by);
    maxBy = Math.max(maxBy, b.by);
  }
  const rawX = cx * CHUNK_METERS + (minBx + maxBx + 1) * 0.5 * B;
  const rawY = cy * CHUNK_METERS + (minBy + maxBy + 1) * 0.5 * B;
  const rawW = Math.max(8.0, (maxBx - minBx + 1) * B - 1.2);
  const rawD = Math.max(8.0, (maxBy - minBy + 1) * B - 1.2);
  const cleared = setbackBuildingFromSidewalk(rawX, rawY, rawW, rawD, roadSegments);
  const { x, y, w: baseW, d: baseD } = cleared;
  const baseZ = surface ? surface.meshHeightAt(x, y) : 0;
  const hash = hashInt(cx * 31 + minBx, cy * 31 + minBy, comp.length, seed);

  if (!railInfo) {
    const layers = buildBuildingLayers('station_complex', 'flat_parapet', baseZ, baseZ, 1.0, hash);
    return {
      kind: 'station_complex',
      footprintShape: 'box',
      cx,
      cy,
      bx: minBx,
      by: minBy,
      x,
      y,
      w: baseW,
      d: baseD,
      baseZ,
      facingRad: 0,
      colorHex: 0xe2e8f0,
      roofShape: 'flat_parapet',
      roofHeight: 0.4,
      roofColorHex: 0x475569,
      layers,
      collisionParts: [{ x, y, w: baseW, d: baseD }],
    };
  }

  const tunnelInnerHalf = railInfo.railHalfWidth + 1.2;
  const rawTx = railInfo.alongX ? x : railInfo.railCenterX;
  const rawTy = railInfo.alongX ? railInfo.railCenterY : y;
  const rawSpanW = railInfo.alongX ? baseW : Math.max(baseW, tunnelInnerHalf * 2 + 3.6);
  const rawSpanD = railInfo.alongX ? Math.max(baseD, tunnelInnerHalf * 2 + 3.6) : baseD;
  const stationCleared = setbackBuildingFromSidewalk(rawTx, rawTy, rawSpanW, rawSpanD, roadSegments);
  const tx = stationCleared.x;
  const ty = stationCleared.y;
  const w = stationCleared.w;
  const d = stationCleared.d;
  const wallThick = Math.max(1.8, ((railInfo.alongX ? d : w) - tunnelInnerHalf * 2) * 0.5);
  const stationCollisionParts = buildRailStationCollisionParts(
    baseZ,
    railInfo.offset,
    tunnelInnerHalf,
    wallThick,
    railInfo.alongX,
    tx,
    ty,
    w,
    d,
  );
  const layers = buildRailStationLayers(baseZ, w, d, railInfo, tx, ty, wallThick, hash);
  return {
    kind: 'station_complex',
    footprintShape: 'box',
    cx,
    cy,
    bx: minBx,
    by: minBy,
    x: tx,
    y: ty,
    w,
    d,
    baseZ,
    facingRad: 0,
    colorHex: 0xe2e8f0,
    roofShape: 'flat_parapet',
    roofHeight: 0.4,
    roofColorHex: 0x475569,
    layers,
    collisionParts: stationCollisionParts,
  };
}

/**
 * 指定ブロックが駅ビル統合成分へ参加可能か判定する
 * @param project マッププロジェクト
 * @param nodeMap ノード辞書
 * @param ctx チャンクグリッド文脈
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param bx ブロック X
 * @param by ブロック Y
 * @returns 参加可能なら true
 */
function canJoinStationBlock(
  project: MapProject,
  nodeMap: Map<string, MapNode>,
  ctx: ChunkGridContext,
  cx: number,
  cy: number,
  bx: number,
  by: number,
): boolean {
  const N = PLACEMENT_BLOCKS_PER_CHUNK;
  if (bx < 0 || by < 0 || bx >= N || by >= N) return false;
  const idx = by * N + bx;
  if (ctx.occupied[idx] || ctx.roles[idx] !== 'station' || ctx.steepSlope[idx]) return false;
  if (!ctx.graphBlocked[idx]) return true;
  const [wx, wy] = blockCenter(cx, cy, bx, by);
  return findRailOffsetOnStationBlock(project, nodeMap, wx, wy) !== null;
}

/**
 * 開始ブロックから 4 近傍 BFS で隣接駅ブロックの連結成分を収集する
 * @param project マッププロジェクト
 * @param nodeMap ノード辞書
 * @param ctx チャンクグリッド文脈
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param sx 開始ブロック X
 * @param sy 開始ブロック Y
 * @param visited 訪問済みフラグ配列
 * @returns 連結成分ブロック配列
 */
function collectStationBfsComponent(
  project: MapProject,
  nodeMap: Map<string, MapNode>,
  ctx: ChunkGridContext,
  cx: number,
  cy: number,
  sx: number,
  sy: number,
  visited: Uint8Array,
): Array<{ bx: number; by: number }> {
  const N = PLACEMENT_BLOCKS_PER_CHUNK;
  const comp: Array<{ bx: number; by: number }> = [];
  const queue: Array<{ bx: number; by: number }> = [{ bx: sx, by: sy }];
  visited[sy * N + sx] = 1;
  while (queue.length > 0) {
    const cur = queue.pop()!;
    comp.push(cur);
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = cur.bx + dx;
      const ny = cur.by + dy;
      if (!canJoinStationBlock(project, nodeMap, ctx, cx, cy, nx, ny)) continue;
      const nIdx = ny * N + nx;
      if (visited[nIdx]) continue;
      visited[nIdx] = 1;
      queue.push({ bx: nx, by: ny });
    }
  }
  return comp;
}

/**
 * 連結駅成分の各ブロックを広場パッドとして占有登録する
 * @param project マッププロジェクト
 * @param surface 地形表面
 * @param ctx チャンクグリッド文脈
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param comp 駅ブロック連結成分
 * @param out 出力先アキュムレータ
 */
function markStationComponentPads(
  project: MapProject,
  surface: TerrainSurface | undefined,
  ctx: ChunkGridContext,
  cx: number,
  cy: number,
  comp: Array<{ bx: number; by: number }>,
  out: EnvOutputAccumulator,
): void {
  for (const b of comp) {
    markSpanOccupied(ctx, b.bx, b.by, [1, 1], 'plaza');
    placePlazaSpan(project, surface, cx, cy, b.bx, b.by, [1, 1], out);
  }
}

/**
 * チャンク内の隣接 station ブロックを連結成分ごとに 1 つの統合駅ビルへまとめる
 * @param project マッププロジェクト
 * @param nodeMap ノード辞書
 * @param surface 地形表面
 * @param ctx チャンクグリッド文脈
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param out 出力先アキュムレータ
 */
function placeMergedStationComplexes(
  project: MapProject,
  nodeMap: Map<string, MapNode>,
  surface: TerrainSurface | undefined,
  ctx: ChunkGridContext,
  cx: number,
  cy: number,
  out: EnvOutputAccumulator,
): void {
  const N = PLACEMENT_BLOCKS_PER_CHUNK;
  const visited = new Uint8Array(N * N);
  for (let sy = 0; sy < N; sy++) {
    for (let sx = 0; sx < N; sx++) {
      if (visited[sy * N + sx] || !canJoinStationBlock(project, nodeMap, ctx, cx, cy, sx, sy)) continue;
      const comp = collectStationBfsComponent(project, nodeMap, ctx, cx, cy, sx, sy, visited);
      markStationComponentPads(project, surface, ctx, cx, cy, comp, out);
      if (out.skipBuildings) continue;
      const railInfo = findRailInStationComponent(project, nodeMap, cx, cy, comp);
      out.buildings.push(
        createMergedStationBuilding(surface, cx, cy, comp, railInfo, project.spec.seed, out.roadSegments),
      );
    }
  }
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
 * @param out 出力アキュムレータ
 */
function emitBuildingOrParking(building: ProceduralBuildingDescriptor, hash: number, out: EnvOutputAccumulator): void {
  if (shouldReplaceBuildingWithParking(building, hash)) {
    const rect = { x: building.x, y: building.y, w: building.w, d: building.d };
    const roadFacing = resolveParkingRoadFacing(rect, out.roadSegments);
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
  if (out.skipBuildings) return;
  const building = createBuildingForSpan(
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
  );
  if (!building) return;
  emitBuildingOrParking(building, hash, out);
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
 * @param grid 地表種別の格子
 * @returns 水面セル
 */
function collectDualWaterCells(
  project: MapProject,
  surface: TerrainSurface | undefined,
  grid: SurfaceKind[][] | null,
): DualWaterCellDescriptor[] {
  const cells: DualWaterCellDescriptor[] = [];
  if (!grid || grid.length === 0) return cells;
  const W = grid[0].length;
  const H = grid.length;
  for (let dy = -1; dy < H; dy++) {
    for (let dx = -1; dx < W; dx++) {
      const cell = buildDualWaterCellAt(project, surface, grid, dx, dy);
      if (cell) cells.push(cell);
    }
  }
  return cells;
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
  placeMergedStationComplexes(project, nodeMap, surface, ctx, cx, cy, out);
  for (let by = 0; by < N; by++) {
    for (let bx = 0; bx < N; bx++) {
      placeSingleBlock(project, nodeMap, surface, ctx, cx, cy, bx, by, out);
    }
  }
  copyChunkSurfaceKinds(ctx, cx, cy, out);
}

/**
 * 道路エッジのサンプリング済み中心線点列（またはフォールバック折れ線）を返す
 * @param e 道路エッジ
 * @param a 始点ノード
 * @param b 終点ノード
 * @param base レイアウト計算済みの中心線（存在する場合）
 * @returns 2D 点列
 */
function resolveEdgeRoadPoints(
  e: MapProject['edges'][number],
  a: MapNode,
  b: MapNode,
  base: ReadonlyArray<readonly [number, number]> | undefined,
): Array<{ x: number; y: number }> {
  if (base && base.length >= 2) return base.map(([x, y]) => ({ x, y }));
  return [{ x: a.x, y: a.y }, ...(e.controlPoints ?? []).map(([x, y]) => ({ x, y })), { x: b.x, y: b.y }];
}

/**
 * プロジェクト内の道路エッジ線分列を収集する
 * @param project マッププロジェクト
 * @param nodeMap ノード辞書
 * @returns 道路線分配列
 */
function collectRoadSegments(project: MapProject, nodeMap: Map<string, MapNode>): RoadSegmentRef[] {
  const layout = getCachedRoadLayout(project.nodes, project.edges);
  const segs: RoadSegmentRef[] = [];
  for (const e of project.edges) {
    if (e.kind !== 'road') continue;
    const a = nodeMap.get(e.from);
    const b = nodeMap.get(e.to);
    if (!a || !b) continue;
    const pts = resolveEdgeRoadPoints(e, a, b, layout.edges.get(e.id)?.base);
    const clearanceHalf =
      e.elevationMode === 'viaduct'
        ? undefined
        : roadHalfWidth(e.roadProfile) +
          Math.max(SIDEWALK_WIDTH_METERS[e.sidewalkLeft], SIDEWALK_WIDTH_METERS[e.sidewalkRight]) +
          2.0;
    for (let i = 0; i + 1 < pts.length; i++) {
      segs.push({ x0: pts[i].x, y0: pts[i].y, x1: pts[i + 1].x, y1: pts[i + 1].y, clearanceHalf });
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
  const chunks = generateProceduralEnvironment(project, options);
  let step = chunks.next();
  while (!step.done) step = chunks.next();
  return step.value;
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
  const surface =
    options?.cachedSurface ?? (project.terrainCells.length > 0 ? getProjectTerrainSurface(project) : undefined);
  const nodeMap = new Map<string, MapNode>(project.nodes.map((n) => [n.id, n]));
  const precomputed = project.precomputed;
  const water = options?.cachedDualWaterCells ?? precomputed?.dualWaterCells;
  const skipGlobal = Boolean(options?.skipGlobalWaterAndWalls);
  const out: EnvOutputAccumulator = {
    includeVisualDetails,
    roadSegments: collectRoadSegments(project, nodeMap),
    carriagewayMask:
      options?.cachedCarriagewayMask ??
      (includeVisualDetails ? buildGroundCarriagewayMask(project, surface) : undefined),
    buildings: [],
    parkingLots: [],
    parkPads: [],
    plazaPads: [],
    waterPads: [],
    waterShoreCurves: [],
    dualWaterCells: water?.slice() ?? [],
    grassClumps: [],
    parkTrees: [],
    retainingWalls: includeVisualDetails && !skipGlobal ? collectRetainingWalls(project, surface) : [],
    surfaceGrid: includeVisualDetails && !water ? createEmptySurfaceGrid(project) : null,
  };

  yield* populateAllChunks(project, surface, nodeMap, out, options?.chunkKeysFilter);
  if (!water && !skipGlobal) {
    out.dualWaterCells = collectDualWaterCells(project, surface, out.surfaceGrid);
  }
  // 判定用の全体格子は結果に含めない
  out.surfaceGrid = null;

  return out;
}

interface SurfaceKindGridCacheEntry {
  nodesRef: MapProject['nodes'];
  edgesRef: MapProject['edges'];
  cellsRef: MapProject['terrainCells'];
  tileRolesRef: MapProject['tileRoles'];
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
    cached.tileRolesRef === project.tileRoles
  ) {
    return cached.grid;
  }
  const surface = project.terrainCells.length > 0 ? getProjectTerrainSurface(project) : undefined;
  const nodeMap = new Map<string, MapNode>(project.nodes.map((n) => [n.id, n]));
  const out: EnvOutputAccumulator = {
    includeVisualDetails: false,
    skipBuildings: true,
    roadSegments: collectRoadSegments(project, nodeMap),
    buildings: [],
    parkingLots: [],
    parkPads: [],
    plazaPads: [],
    waterPads: [],
    waterShoreCurves: [],
    dualWaterCells: [],
    grassClumps: [],
    parkTrees: [],
    retainingWalls: [],
    surfaceGrid: createEmptySurfaceGrid(project),
  };
  const chunks = populateAllChunks(project, surface, nodeMap, out);
  while (!chunks.next().done) {
    // 表面種別の判定では全チャンクを同期で処理する。
  }
  const grid = out.surfaceGrid ?? [];
  surfaceKindGridCache.set(project, {
    nodesRef: project.nodes,
    edgesRef: project.edges,
    cellsRef: project.terrainCells,
    tileRolesRef: project.tileRoles,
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
  const surface = project.terrainCells.length > 0 ? getProjectTerrainSurface(project) : undefined;
  return collectDualWaterCells(project, surface, buildSurfaceKindGrid(project));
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
