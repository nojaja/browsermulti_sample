/**
 * 建物・地面・水辺の記述子と、街区の生成で受け渡す型
 */
import type { RetainingWallDescriptor } from '../../schema/mapSchema';
import type { ParkingLotDescriptor } from '../parkingLots';
import type { ParkTreePlacement } from '../parkTrees';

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

export type ZoneRole = 'office' | 'commercial' | 'residential' | 'industrial' | 'park' | 'plaza' | 'water' | 'station';

export type SurfaceKind = 'park' | 'plaza' | 'water';

export type BuildingKind = Exclude<StructureKind, 'park_greenery' | 'plaza_pavement'>;

export interface ChunkGridContext {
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

export type Vec2 = [number, number];

export interface RoadSegmentRef {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  clearanceHalf?: number;
}

export interface CarriagewayEdgeRef {
  points: ReadonlyArray<Vec2>;
  halfWidth: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface CarriagewayPolyRef {
  polygon: ReadonlyArray<Vec2>;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface GroundCarriagewayMask {
  edges: CarriagewayEdgeRef[];
  junctions: CarriagewayPolyRef[];
}

export interface EnvOutputAccumulator extends ProceduralEnvironmentResult {
  includeVisualDetails: boolean;
  skipBuildings?: boolean;
  roadSegments: RoadSegmentRef[];
  carriagewayMask?: GroundCarriagewayMask;
  /** マップ全体の配置ブロックの地表種別 [gy][gx]（Dual-Grid をチャンク境界をまたいで求めるため） */
  surfaceGrid: SurfaceKind[][] | null;
}
