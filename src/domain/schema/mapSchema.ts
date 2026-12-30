import type { TutorialConfig } from './tutorialSchema';

export {
  createDefaultTutorialConfig,
  createDefaultTutorialStep,
  extractGlyphTokens,
  GLYPH_ACTION_IDS,
  type GlyphActionId,
  TUTORIAL_OBJECTIVE_TYPES,
  TUTORIAL_SUCCESS_EFFECTS,
  type TutorialConfig,
  type TutorialEnemyNpcSpawn,
  type TutorialObjectiveType,
  type TutorialStep,
  type TutorialSuccessEffect,
  type TutorialTargetZone,
  type TutorialVehicleSpawn,
} from './tutorialSchema';

export const CHUNK_METERS = 200;
export const REGION_CHUNKS = 4;
export const REGION_METERS = CHUNK_METERS * REGION_CHUNKS;
export const TERRAIN_CELL_METERS = 25;
export const TERRAIN_CELLS_PER_CHUNK = CHUNK_METERS / TERRAIN_CELL_METERS;
export const PLACEMENT_BLOCK_METERS = 10;
export const PLACEMENT_BLOCKS_PER_CHUNK = CHUNK_METERS / PLACEMENT_BLOCK_METERS;

export const DEFAULT_WORLD_CHUNKS_X = 20;
export const DEFAULT_WORLD_CHUNKS_Y = 30;
/** 外周の進入禁止エリア（ボーダー）の幅 [チャンク] */
export const BORDER_CHUNKS = 1;

/** プレイ可能エリアのワールド座標境界 */
export interface PlayableWorldBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  hasBorder: boolean;
}

/**
 * マップのチャンク数からプレイ可能エリア（外周1チャンクの進入禁止エリアを除いた領域）の境界を返す
 * @param chunksX 横チャンク数
 * @param chunksY 縦チャンク数
 * @param hasBorderPadding 外周1チャンクの境界パディングを持つか
 * @returns プレイ可能エリアの矩形境界
 */
export function getPlayableWorldBounds(
  chunksX: number,
  chunksY: number,
  hasBorderPadding = false,
): PlayableWorldBounds {
  const hasBorder = Boolean(hasBorderPadding) && chunksX >= 3 && chunksY >= 3;
  if (!hasBorder) {
    return {
      minX: 0,
      maxX: chunksX * CHUNK_METERS,
      minY: 0,
      maxY: chunksY * CHUNK_METERS,
      hasBorder: false,
    };
  }
  const margin = BORDER_CHUNKS * CHUNK_METERS;
  return {
    minX: margin,
    maxX: chunksX * CHUNK_METERS - margin,
    minY: margin,
    maxY: chunksY * CHUNK_METERS - margin,
    hasBorder: true,
  };
}

/**
 * マップのプレイ可能エリア（境界チャンクを除いた範囲）
 * @param project マップ
 * @returns プレイ可能エリアの矩形境界
 */
export function projectPlayableBounds(project: Pick<MapProject, 'spec'>): PlayableWorldBounds {
  return getPlayableWorldBounds(project.spec.chunksX, project.spec.chunksY, Boolean(project.spec.hasBorderPadding));
}

export type RoadProfileId = 'R1_1L' | 'R1_2L' | 'R2_4L' | 'R3_4L_MED' | 'R4_6L_MED';
export type MedianStyleId = 'none' | 'planted_trees' | 'guardrail_lights' | 'expressway_pillars';
export type SidewalkPatternId = 'S1_STANDARD' | 'S2_BOULEVARD' | 'S3_COMMERCIAL' | 'S4_ARCADE' | 'S5_WATERFRONT';
export type EdgeGeometryKind = 'line' | 'spline';
export type EdgeElevationMode = 'ground' | 'viaduct' | 'ramp' | 'custom';
export type AssetRenderMode = 'mesh_3d' | 'sprite_stack';

export interface AssetManifestItem {
  assetId: string;
  renderMode: AssetRenderMode;
  modelPath?: string;
  spriteSheetPath?: string;
  boundsMeters: [number, number, number];
  spanBlocks: [number, number];
  previewColor: string;
  alignToRoad?: boolean;
  foundationSkirtMeters?: number;
  scaleFactor?: number;
  sourceHash: string;
}

export interface AssetManifest {
  version: string;
  items: Record<string, AssetManifestItem>;
}

export interface BlueprintSlot {
  assetId: string;
  weight: number;
  span: [number, number];
  alignToRoad: boolean;
  isFallback?: boolean;
}

export interface MapNode {
  id: string;
  x: number;
  y: number;
  z: number;
  hasTrafficLight?: boolean;
  override?: 'scramble' | 'roundabout' | 'no_crosswalk' | 'none';
}

/** 駅の形（rail_station §2）: `elevated` = 高架駅、`overtrack` = 線路の上に人工地盤と駅舎を載せる駅 */
export type RailStationForm = 'elevated' | 'overtrack';

export interface MapEdge {
  id: string;
  /**
   * `station` は線路の一種で、線の全長が駅になる（rail_station §2）。
   * `barrier` は立入禁止の柵で、囲った内側へ入れなくする（map_architecture_and_editor の「立入禁止の柵」）。
   * `guardrail` は任意の場所に置く白いガードレール（車・徒歩は通れずジャンプで飛び越えられる）。
   */
  kind: 'road' | 'rail' | 'station' | 'sidewalk' | 'river' | 'barrier' | 'guardrail';
  from: string;
  to: string;
  geometryType: EdgeGeometryKind;
  controlPoints: Array<[number, number]>;
  elevationMode: EdgeElevationMode;
  /** 高架橋 (viaduct) の地形からのオフセット高さ (m)。最小 10m・10m 区切り（省略時は 10m） */
  viaductHeightMeters?: number;
  /** 高架道路の縦断。`smooth` = 地形の起伏をならす（省略時は地形に沿う。road_geometry_and_junction §9.6） */
  deckProfile?: 'smooth';
  /** 道路の種類。`expressway` = 高速道路（専用の標示・標識を付ける。省略時は一般道。road_geometry_and_junction §9.7） */
  roadClass?: 'expressway';
  /** 高架道路の左右に防音壁を立てるか（省略時は壁高欄だけ。road_geometry_and_junction §9.8） */
  soundWall?: true;
  /** 高架道路・取付道路に照明柱を立てるか（省略時は立てない。同 §9.8） */
  deckLights?: true;
  /** 高速道路の出入口の名前。取付道路 (ramp) のときだけ案内標識に出す */
  interchangeName?: string;
  customHeightMeters?: number;
  /** 川幅 (m)。kind が 'river' のときだけ使う（省略時は 20m。river_and_bridge §2） */
  riverWidthMeters?: number;
  /** 駅名（「駅」は付けない）。kind が 'station' のときだけ使う */
  stationName?: string;
  /** 駅の形。kind が 'station' のときだけ使う（省略時は高架駅） */
  stationForm?: RailStationForm;
  roadProfile: RoadProfileId;
  /** 1車線一方通行 (R1_1L) 時の進行方向（省略時は 'forward' = from -> to） */
  onewayDirection?: 'forward' | 'backward';
  medianStyle: MedianStyleId;
  sidewalkLeft: SidewalkPatternId;
  sidewalkRight: SidewalkPatternId;
}

/** 街並み（事務所・商業ビルの型の選び方。building_variety §1） */
export type Streetscape = 'electric_town' | 'hillside' | 'nightlife' | 'business_tower';

/** 密度 1 の区画に建てる建物の型（roppongi_plateau_map §6.2） */
export type LandmarkDesignId = 'mega_tower' | 'slab_tower' | 'lattice_tower';

export interface ZoningArea {
  id: string;
  priority: number;
  biome: string;
  archetype: string;
  heightMultiplier: number;
  /** 建ぺい率（0〜1）。記録用で、建物の生成には使わない（map_architecture_and_editor §2.2） */
  density: number;
  seed: number;
  polygon: Array<[number, number]>;
  fixedBlueprintId?: string;
  /** 街並み（省略時は標準の建物だけを使う） */
  streetscape?: Streetscape;
  /** 結合の密度（0〜1）。1 は区画のつながったタイルをすべて 1 棟にする（省略時は従来の結合。roppongi_plateau_map §6.2） */
  mergeDensity?: number;
  /** 建物の向き [度]（密度 1 の区画だけ。省略時は最寄りの道路に沿わせる） */
  rotationDeg?: number;
  /** 建物の高さ [m]（密度 1 の区画だけ。省略時は高さ倍率から決める） */
  heightMeters?: number;
  /** 建物の型（密度 1 の区画だけ。省略時は用途から決める） */
  buildingDesign?: LandmarkDesignId;
}

export interface TerrainCell {
  z: number;
  slopeNorth?: boolean;
  slopeEast: boolean;
  slopeSouth: boolean;
  slopeWest?: boolean;
}

export interface ManualStamp {
  id: string;
  x: number;
  y: number;
  z: number;
  rotationRad: number;
  assetId: string;
}

export type MapObjectKind =
  | 'pickup_weapon'
  | 'pickup_health'
  | 'pickup_armor'
  | 'pickup_powerup'
  | 'lamp'
  | 'vending'
  | 'paint_shop'
  | 'crusher'
  | 'subway_entrance'
  | 'vehicle';

export type MapObjectHeightMode = 'terrain' | 'manual';

export interface MapObjectPlacement {
  id: string;
  kind: MapObjectKind;
  x: number;
  y: number;
  z: number;
  rotationRad?: number;
  heightMode?: MapObjectHeightMode;
  subKind?: string;
  weaponId?: string;
  /** 駅名（「駅」は付けない）。kind が 'subway_entrance' のときだけ使う */
  stationName?: string;
}

export interface BiomeDefinition {
  id: string;
  name: string;
  color?: string;
  /** @deprecated 車種別台数が全て未指定の場合に限り車両プールの事前確保に使う。 */
  carDensity?: number;
  carMultiplier?: number;
  /** @deprecated 以下の車種比率は旧データの互換用。通常交通の目標台数は各 Count で指定する。 */
  goodCarRatio?: number;
  badCarRatio?: number;
  policeCarRatio?: number;
  hansyaCarRatio?: number;
  /** 高級・スポーツ車の目標出現台数 */
  goodCarCount?: number;
  /** 一般・商用車の目標出現台数 */
  badCarCount?: number;
  /** パトカーの目標出現台数 */
  policeCarCount?: number;
  /** 反社勢車の目標出現台数 */
  hansyaCarCount?: number;
  /** 一般市民の目標出現人数 */
  civilianCount?: number;
  /** 警官（徒歩）の目標出現人数 */
  policePedCount?: number;
  /** 車泥棒の目標出現人数 */
  carthiefCount?: number;
  /** スリの目標出現人数 */
  muggerCount?: number;
  /** 横並び歩きの目標出現人数 */
  sideBySideWalkerCount?: number;
  /** 反社勢の目標出現人数 */
  hansyaCharCount?: number;
}

export interface MapSpecMeta {
  id?: string;
  name: string;
  description: string;
  chunksX: number;
  chunksY: number;
  seed: number;
  hasCircularTrain: boolean;
  hasBorderPadding?: boolean;
  /** 公園・緑地のタイルが並ぶ所を森にするか（省略時はまばらな木。visual_update_daytime_tokyo_spec §7.2.2） */
  forestParks?: boolean;
  biomes: BiomeDefinition[];
}

export interface MapPrecomputedData {
  /** 地形に沿う配置オブジェクトの z 座標が事前解決済みか */
  objectZPrebaked?: boolean;
  /**
   * 旧形式で事前抽出していた道路線分リスト。
   * @deprecated ランタイムは参照せず precomputeMapProject も出力しない。既存マップ JSON の読み込み互換のためだけに残す。
   */
  roadSegments?: Array<{ x0: number; y0: number; x1: number; y1: number }>;
  /** 事前計算済みの Dual-Grid 水域セル */
  dualWaterCells?: Array<{
    cx: number;
    cy: number;
    size: number;
    mask: number;
    mode: 'park_curve' | 'plaza_wall';
    zLand: number;
    zWater: number;
    zCorners: [number, number, number, number];
    landColorHex: number;
  }>;
}

export interface MapProject {
  version: string;
  id?: string;
  spec: MapSpecMeta;
  nodes: MapNode[];
  edges: MapEdge[];
  zoningAreas: ZoningArea[];
  terrainCells: TerrainCell[];
  objects?: MapObjectPlacement[];
  chunkBiomes?: Record<string, string>;
  tileRoles?: Record<string, string>;
  precomputed?: MapPrecomputedData;
  /** チュートリアル進行設定（チュートリアルマップで使用） */
  tutorial?: TutorialConfig;
}

/** 崖・急段差・護岸・道路ギャップの擁壁記述子 */
export interface RetainingWallDescriptor {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  zBottom: number;
  zTop: number;
  /** 終点側下端の標高（省略時は zBottom） */
  zBottom1?: number;
  /** 終点側上端の標高（省略時は zTop） */
  zTop1?: number;
  batterX: number;
  batterY: number;
  /** 上端の安全柵を出さない（道路外縁と地形のギャップ埋め用） */
  noRail?: boolean;
}

export interface ChunkSummary {
  cx: number;
  cy: number;
  biome: string;
  avgElevation: number;
  congestionFactor: number;
  lastUpdatedTick: number;
}
