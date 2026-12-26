/**
 * 建物・地面・水辺の記述子と、街区の生成で受け渡す型
 */
import type { GridCell } from '../../math/gridClusters';
import type { StationStructure } from '../../rail/stationStructure';
import type { RetainingWallDescriptor, Streetscape } from '../../schema/mapSchema';
import type { RiverStrip } from '../../water/riverSurface';
import type { GroundCell } from '../dualGridGround';
import type { ForestCrown } from '../forestCanopy';
import type { ParkingLotDescriptor } from '../parkingLots';
import type { ParkTreePlacement } from '../parkTrees';
import type { ExposedWall } from './StationPieces';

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

/** 計算で描く壁の柄（building_variety §5） */
export type WallPattern = 'balcony' | 'tile' | 'louver' | 'signs' | 'concrete';

/** 建物1層分のモジュール記述子 */
export interface ProceduralBuildingLayer {
  role: 'base' | 'ground' | 'lower' | 'mid' | 'crown';
  moduleId: string;
  zBottom: number;
  height: number;
  repeatY: number;
  /** 敷地の縁からの引き込み（後退量を含む） */
  insetMeters: number;
  /** 上階の後退量（後退しない層では省略。building_variety §4） */
  setbackMeters?: number;
  /** 計算で描く壁の柄（省略時は moduleId の外装） */
  wallPattern?: WallPattern;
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
  /** 夜に袖看板をネオンのように明るく光らせるか（繁華街の街並み `nightlife`） */
  neonSigns?: boolean;
  /** 線路の下にあり、屋上に設備を置けない建物（高架下のコンコース。rail_station §4） */
  underDeck?: boolean;
  /** 屋上の縁を付ける壁（省略時は、構成矩形ごとのすべての辺。rail_station §4） */
  roofEdges?: ExposedWall[];
  /** 格子にそろえない建物の向き [rad]。屋上設備もこの向きに並べる（roppongi_plateau_map §6.2） */
  rotationRad?: number;
  /** 窓のない側面の外向きの法線（側面にも窓を持つ型では省略。building_variety §5） */
  blindSides?: Array<[number, number]>;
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

/** 地表の種別が混ざるセルの地面（形と塗り分けは描画時に決める。env_water_grass_and_emergency_vfx_spec §3.5） */
export interface GroundEdgePadDescriptor extends Omit<ParkPadDescriptor, 'colorHex'>, GroundCell {
  parkColorHex: number;
  plazaColorHex: number;
}

/** 岸のレンガの縁の 1 区間（同 §3.6） */
export interface BrickCurbDescriptor {
  /** セルの中心 */
  cx: number;
  cy: number;
  /** 岸線の両端 */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** 両端での、水の側を向く単位ベクトル */
  n0: [number, number];
  n1: [number, number];
  /** 両端の地形の高さ */
  z0: number;
  z1: number;
  /** 両端の、レンガの個数で数えた位置 */
  u0: number;
  u1: number;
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
  /** 種別が混ざるセルの地面 */
  groundEdgePads?: GroundEdgePadDescriptor[];
  /** 広場に面する岸のレンガの縁 */
  brickCurbs?: BrickCurbDescriptor[];
  /** 河川エッジの水面の帯（river_and_bridge §4） */
  riverStrips: RiverStrip[];
  grassClumps: GrassClumpPlacement[];
  /** 公園の木（visual_update_daytime_tokyo_spec §7.2） */
  parkTrees: ParkTreePlacement[];
  /** 森の樹冠（`spec.forestParks` のマップだけ。同 §7.2.2） */
  forestCrowns?: ForestCrown[];
  retainingWalls: RetainingWallDescriptor[];
  /** 駅のホーム・上屋・駅舎（駅の線があるマップだけ。rail_station §3） */
  stations?: StationStructure;
  /** 鉄塔（鉄塔の区画があるマップだけ。roppongi_plateau_map §6.2） */
  latticeTowers?: LatticeTowerDescriptor[];
}

/** 4 本脚の鉄塔 */
export interface LatticeTowerDescriptor {
  /** 中心のあるチャンク */
  cx: number;
  cy: number;
  x: number;
  y: number;
  /** 底面の一辺 [m] */
  size: number;
  height: number;
  /** 底面の範囲の最低標高（脚を地面に埋める） */
  minZ: number;
  baseZ: number;
  rotationRad: number;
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
  /** 区域の街並み（building_variety §1） */
  streetscapes: Array<Streetscape | undefined>;
  /** 結合の密度（区画で省略していれば undefined） */
  mergeDensities: Array<number | undefined>;
  heightMults: Float32Array;
  facings: Float32Array;
  surfaceKinds: SurfaceKind[];
  /** チャンク内の建物に関わり得る道路の線分（全体の並び順のまま） */
  roadSegments: readonly RoadSegmentRef[];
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

/** チャンク 1 つ分の駅 */
export interface StationChunk {
  /** 駅が使うブロック（チャンク内の座標） */
  cells: GridCell[];
  buildings: ProceduralBuildingDescriptor[];
}

/** マップ全体の駅 */
export interface StationPlan {
  chunks: Map<string, StationChunk>;
  /** ホーム・上屋・駅舎と看板 */
  structure: StationStructure;
}

/** チャンク 1 つ分の目印の建物 */
export interface LandmarkChunk {
  /** 敷地のタイル（チャンク内の座標） */
  cells: GridCell[];
  buildings: ProceduralBuildingDescriptor[];
  towers: LatticeTowerDescriptor[];
}

/** マップ全体の目印の建物 */
export interface LandmarkPlan {
  chunks: Map<string, LandmarkChunk>;
  /** 建てた区画の ID と、建物の範囲の面積 [m²]・四隅 */
  built: Array<{ id: string; footprint: number; outline: Array<[number, number]> }>;
  /** 敷地が狭くて建てられなかった区画の ID */
  unbuilt: string[];
}

export interface EnvOutputAccumulator extends ProceduralEnvironmentResult {
  includeVisualDetails: boolean;
  skipBuildings?: boolean;
  roadSegments: RoadSegmentRef[];
  carriagewayMask?: GroundCarriagewayMask;
  /** マップ全体の配置ブロックの地表種別 [gy][gx]（Dual-Grid をチャンク境界をまたいで求めるため） */
  surfaceGrid: SurfaceKind[][] | null;
  /** マップ全体の駅（駅の線があるマップだけ。生成が終わったら消す） */
  stationPlan?: StationPlan;
  /** マップ全体の目印の建物（密度 1 の区画があるマップだけ。生成が終わったら消す） */
  landmarkPlan?: LandmarkPlan;
}
