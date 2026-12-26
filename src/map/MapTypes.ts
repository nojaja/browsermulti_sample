import type { RailPath, StationSite } from '../domain/rail/trainStations';
import type { RailTrack } from '../domain/rail/trainTracks';
import type { BarrierZones } from '../domain/road/barrierZones';
import type { MapId } from './MapSpecs';

export type WeaponId =
  | 'fist'
  | 'pistol'
  | 'dual_pistol'
  | 'smg'
  | 'silenced_smg'
  | 'shotgun'
  | 'flamethrower'
  | 'rocket'
  | 'grenade'
  | 'molotov'
  | 'electro_gun';

export const MAP_TILE_SIZE_METERS = 4.0;

export enum TileType {
  SIDEWALK = 0,
  ROAD = 1,
  BUILDING = 2,
  PARK = 3,
  WATER = 4,
  RAIL = 5,
  PAINT_SHOP = 6,
  CRUSHER = 7,
}

export interface Point2D {
  x: number; // world meters
  y: number; // world meters
}

export interface PickupSpawn {
  id: string;
  x: number;
  y: number;
  kind: 'weapon' | 'armor' | 'health' | 'powerup' | 'vehicle_weapon';
  weaponId?: WeaponId;
  vehicleWeapon?: 'machine_gun' | 'oil_slick' | 'mine';
  powerupType?: 'invuln' | 'invis' | 'electro' | 'hansya';
}

export const ROAD_ARROW_UP = 1;
export const ROAD_ARROW_RIGHT = 2;
export const ROAD_ARROW_DOWN = 4;
export const ROAD_ARROW_LEFT = 8;

export type RoadProfile = 'R1_1L' | 'R1_2L' | 'R2_4L' | 'R3_4L_MED' | 'R4_6L_MED';
export type MedianStyle = 'none' | 'planted_trees' | 'guardrail_lights' | 'expressway_pillars';
export type SidewalkPattern = 'S1_STANDARD' | 'S2_BOULEVARD' | 'S3_COMMERCIAL' | 'S4_ARCADE' | 'S5_WATERFRONT';

export type BiomeId =
  | 'imperial_moat'
  | 'marunouchi_cbd'
  | 'shibuya_neon'
  | 'shinjuku_west'
  | 'akiba_rail'
  | 'bunkyo_hill'
  | 'ueno_shitamachi'
  | 'bay_warehouse';

export type BlockArchetype =
  | 'courtyard'
  | 'parking_lot'
  | 'dense_alley'
  | 'tower_deck'
  | 'station_plaza'
  | 'park_moat'
  | 'pier_warehouse'
  | 'rooftop_cluster';

export const ROAD_PROFILE_WIDTH: Record<RoadProfile, number> = {
  R1_1L: 1,
  R1_2L: 2,
  R2_4L: 4,
  R3_4L_MED: 5,
  R4_6L_MED: 7,
};

export const SIDEWALK_WIDTH: Record<SidewalkPattern, number> = {
  S1_STANDARD: 1,
  S2_BOULEVARD: 2,
  S3_COMMERCIAL: 2,
  S4_ARCADE: 1,
  S5_WATERFRONT: 1,
};

export const SIDEWALK_STYLE_CODE: Record<SidewalkPattern, number> = {
  S1_STANDARD: 1,
  S2_BOULEVARD: 2,
  S3_COMMERCIAL: 3,
  S4_ARCADE: 4,
  S5_WATERFRONT: 5,
};

export const MEDIAN_STYLE_CODE: Record<MedianStyle, number> = {
  none: 0,
  planted_trees: 1,
  guardrail_lights: 2,
  expressway_pillars: 3,
};

export const BIOME_LIST: BiomeId[] = [
  'imperial_moat',
  'marunouchi_cbd',
  'shibuya_neon',
  'shinjuku_west',
  'akiba_rail',
  'bunkyo_hill',
  'ueno_shitamachi',
  'bay_warehouse',
];

export const BIOME_INDEX: Record<BiomeId, number> = {
  imperial_moat: 0,
  marunouchi_cbd: 1,
  shibuya_neon: 2,
  shinjuku_west: 3,
  akiba_rail: 4,
  bunkyo_hill: 5,
  ueno_shitamachi: 6,
  bay_warehouse: 7,
};

export const BIOME_NAMES: Record<BiomeId, string> = {
  imperial_moat: '皇居・日比谷エリア',
  marunouchi_cbd: '丸の内・大手町ビジネス街',
  shibuya_neon: '渋谷・原宿繁華街',
  shinjuku_west: '西新宿高層ビル街',
  akiba_rail: '秋葉原・神田電気街',
  bunkyo_hill: '本郷・文京山の手台地',
  ueno_shitamachi: '上野・御徒町下町',
  bay_warehouse: '芝浦・東京湾岸埠頭',
};

export const ELEVATION_STEP_METERS = 0.5;

/** タイルの標高レベル（0: 地上, 1: 中層, 2: 高層） */
export type ElevationLevel = 0 | 1 | 2;

export interface TopologyAnchor {
  id: string;
  name: string;
  gridPos: { x: number; y: number };
  elevation: ElevationLevel;
  biome: BiomeId;
  hasTrafficLight: boolean;
  prefabRef?: string;
}

export interface TopologyRoad {
  id: string;
  from: string;
  to: string;
  roadProfile: RoadProfile;
  medianStyle: MedianStyle;
  sidewalkLeft: SidewalkPattern;
  sidewalkRight: SidewalkPattern;
  elevation: ElevationLevel;
  overheadStructure?: string;
  trafficDensity: number;
  routingStyle: 'orthogonal_auto' | 'diagonal_allowed';
}

export interface ElevatedNetwork {
  id: string;
  type: 'railway_loop' | 'railway_line' | 'expressway_2l';
  elevationOffset: number;
  isOuterBoundary?: boolean;
  waypoints: Array<[number, number]>;
  rampNodes?: string[];
}

export interface TopologyZone {
  id: string;
  biome: BiomeId;
  baseElevation: 0 | 1 | 2;
  polygon: Array<[number, number]>;
}

export interface BiomePedCounts {
  civilian: number;
  cop: number;
  car_thief: number;
  mugger: number;
  side_by_side_walker: number;
  hansya_member: number;
}

export interface BiomeCarCounts {
  good_car: number;
  bad_car: number;
  police: number;
  hansya_car: number;
}

export interface BiomeSpawnConfig {
  /** 車両出現量 (0〜1000) */
  car_density: number;
  /** 歩行者NPC出現量 (0〜1000, v2互換用) */
  ped_density: number;
  /** 車両出現倍率 (省略時は 1.0) */
  car_multiplier?: number;
  /** 歩行者NPC出現倍率 (省略時は 1.0) */
  ped_multiplier?: number;
  /** 車両カテゴリごとの目標出現台数（v3バイオーム定義） */
  car_counts?: BiomeCarCounts;
  /** 歩行者NPC種別ごとの目標出現人数（v3バイオーム定義） */
  ped_counts?: BiomePedCounts;
  /** 車両種別比率 (1000分率, 省略時はゾーン値を使用) */
  good_car_ratio?: number;
  bad_car_ratio?: number;
  police_car_ratio?: number;
  hansya_car_ratio?: number;
  carthief_ratio?: number;
  /** 歩行者種別比率 (1000分率, 省略時はゾーン値を使用) */
  mugger_ratio?: number;
  side_by_side_walker_ratio?: number;
  hansya_char_ratio?: number;
  police_ped_ratio?: number;
}

export type BiomeSpawnTable = Partial<Record<BiomeId, BiomeSpawnConfig>>;

/**
 * Layer 1: マクロ交通トポロジー (tokyo_topology.json)
 */
export interface TopologyData {
  version: '2.0';
  gridSize: { width: number; height: number };
  chunkSize: number;
  tileMeters: number;
  anchors: TopologyAnchor[];
  roads: TopologyRoad[];
  elevatedNetworks: ElevatedNetwork[];
  zones: TopologyZone[];
  /** バイオームごとの車両・NPC出現量設定 */
  biomeSpawns?: BiomeSpawnTable;
  /** 高架ネットワーク以外の線路（ワールド座標。v3 の rail エッジ）。駅の配置に使う */
  railPaths?: RailPath[];
  /** 運行用の鉄道路線（ワールド座標・高架標高付き） */
  railTracks?: RailTrack[];
  /** 駅の場所（駅ビルの区画の中心。ワールド座標）。駅の配置に使う */
  stationSites?: StationSite[];
}

export interface BlockOverrideEntry {
  biome?: BiomeId;
  archetype: BlockArchetype;
  seed: number;
  heightBias?: number;
}

/**
 * Layer 2: 決定論的ミクロ街区制御 (block_overrides.json)
 */
export interface BlockOverrides {
  blocks: Record<string, BlockOverrideEntry>;
}

export interface ManualPatch {
  x: number;
  y: number;
  tile?: TileType;
  height?: number;
  baseElevation?: 0 | 1 | 2;
  elevatedTile?: number;
  medianTile?: number;
}

/**
 * Layer 3: ピンポイント手動パッチ (manual_patches.json)
 */
export interface ManualPatches {
  patches: ManualPatch[];
}

export interface MapBlockInfo {
  id: string;
  biome: BiomeId;
  archetype: BlockArchetype;
  seed: number;
  heightBias: number;
  tileRect: { x: number; y: number; w: number; h: number };
}

export interface ZoneRect {
  x: number; // world meters
  y: number; // world meters
  w: number; // world meters
  h: number; // world meters
}

export interface MapZone {
  id: string;
  name: string;
  rect: ZoneRect;
  car_density: number;
  good_car_ratio: number;
  bad_car_ratio: number;
  police_car_ratio: number;
  hansya_car_ratio: number;
  carthief_ratio: number;
  ped_density: number;
  mugger_ratio: number;
  side_by_side_walker_ratio: number;
  hansya_char_ratio: number;
  police_ped_ratio: number;
  hansyaId?: string;
}

export type FacilityZoneKind = 'police_station' | 'fire_station' | 'hospital' | 'bus_stop' | 'church';

export interface FacilityZone {
  id: string;
  kind: FacilityZoneKind;
  x: number;
  y: number;
  radius: number;
}

export interface TrafficLightZone {
  id: string;
  x: number;
  y: number;
  radius: number;
  cycleSec: number;
  phaseOffsetSec: number;
  /** スクランブル交差点か（全方向赤＋歩行者専用フェーズを持つ） */
  isScramble?: boolean;
}

export interface HansyaZone {
  id: string;
  name: string;
  rect: ZoneRect;
  colorHex: number;
  hostileHansyaIds: string[];
  weapons: {
    basic: WeaponId;
    angry: WeaponId;
    hate: WeaponId;
  };
}

export interface TrainStationZones {
  id: string;
  name: string;
  entry: ZoneRect;
  stop: ZoneRect;
  platform: ZoneRect;
  exit: ZoneRect;
  /** 停まる列車が走る向き [rad]（省略時は、区画を通るすべての列車が停まる） */
  heading?: number;
}

export interface BuildingCollisionBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  /** 建物屋上の上面高さ [m]（省略時は高さ無限大の壁扱い） */
  topZ?: number;
  /** 台形・多角形クリップされた建物の凸多角形頂点列 (ワールド座標) */
  polygon?: ReadonlyArray<readonly [number, number]>;
}

export interface CityMapData {
  id: MapId;
  width: number;
  height: number;
  chunkSize: number;
  tileSize: number;
  tiles: Uint8Array;
  buildingBoxes?: BuildingCollisionBox[];
  heights: Uint8Array;
  baseElevations: Uint8Array;
  slopeTiles: Uint8Array;
  elevatedTiles: Uint8Array;
  elevatedHeights: Uint8Array;
  medianTiles: Uint8Array;
  sidewalkStyles: Uint8Array;
  biomes: Uint8Array;
  /** v3 マップのバイオームインデックス→バイオームID対応表（任意、未設定時は BIOME_LIST を使用） */
  biomeIds?: string[];
  crosswalks: Uint8Array;
  roadMask: Uint8Array;
  roadArrows: Uint8Array;
  stopLines: Uint8Array;
  tunnelBlockers: Uint8Array;
  blocks: MapBlockInfo[];
  topology: TopologyData;
  blockOverrides: BlockOverrides;
  manualPatches: ManualPatches;
  spawnPoints: Point2D[];
  vehicleSpawns: Array<{
    x: number;
    y: number;
    angle: number;
    id?: string;
    z?: number;
    category?: string;
  }>;
  pickupSpawns: PickupSpawn[];
  paintShops: Point2D[];
  crushers: Point2D[];
  trainLoopWaypoints: Point2D[];
  mapZones: MapZone[];
  biomeSpawns: Record<BiomeId, BiomeSpawnConfig>;
  facilityZones: FacilityZone[];
  trafficLightZones: TrafficLightZone[];
  hansyaZones: HansyaZone[];
  trainStations: TrainStationZones[];
  /** 運行用の全鉄道路線（環状線・開放線・v3 rail エッジを含む） */
  railTracks?: RailTrack[];
  /** 車両・徒歩アクターの進行を制限するプレイ可能境界（外周1チャンク除く） */
  playableBounds?: { minX: number; maxX: number; minY: number; maxY: number; hasBorder: boolean };
  /** 立入禁止の柵と、その内側（無ければ null か省略） */
  barriers?: BarrierZones | null;
}
