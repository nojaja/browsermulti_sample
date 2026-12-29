import type { MergeBlock } from '../../domain/road/edgeMerge';
import { EXPRESSWAY_LINE_COLOR, isExpressway, isExpresswayRamp } from '../../domain/road/expressway';
import { normalizeViaductHeight } from '../../domain/road/viaductHeight';
/**
 * 編集レイヤーの種類・表示名・色と、選択中の項目の内容
 */
import type {
  EdgeElevationMode,
  MapEdge,
  MapNode,
  MapObjectHeightMode,
  MapObjectKind,
  RailStationForm,
  RoadProfileId,
  SidewalkPatternId,
} from '../../domain/schema/mapSchema';
import type { ConnectorType } from '../GraphEditOps';
import type { TutorialSelectionDetail } from './TutorialEditing';
import type { ZoneDetail } from './ZoneEditing';

export type EditorLayer = 'graph' | 'chunk' | 'tile' | 'zone' | 'elevation' | 'object' | 'tutorial';

/** 編集レイヤーの並び（画面のボタンと同じ順） */
export const EDITOR_LAYERS = ['graph', 'chunk', 'tile', 'zone', 'elevation', 'object', 'tutorial'] as const;

/** 線の種類（高速道路の上段・下段と出入口は、スキーマでは道路の設定で表す） */
export type EdgeKind =
  | 'road'
  | 'expressway'
  | 'expressway_lower'
  | 'expressway_ramp'
  | 'sidewalk'
  | 'railway'
  | 'station'
  | 'river'
  | 'barrier'
  | 'guardrail';

/** 道路の種類の選択（`street` = 一般道 = スキーマでは省略） */
export type RoadClassChoice = 'street' | 'expressway';

/** 高架道路の縦断の選択（`follow` = 地形に沿う = スキーマでは省略） */
export type DeckProfileChoice = 'follow' | 'smooth';

export type TileRole = 'residential' | 'commercial' | 'office' | 'park' | 'plaza' | 'water' | 'industrial' | 'station';

export type TileBrushMode = 'pen' | 'rect' | 'circle' | 'fill';

/** タイル層の描画方式の表示名（ペン / 矩形塗りつぶし / 円錐塗りつぶし / 塗りつぶし） */
export const TILE_BRUSH_LABELS: Record<TileBrushMode, string> = {
  pen: 'ペン',
  rect: '矩形塗りつぶし',
  circle: '円錐塗りつぶし',
  fill: '塗りつぶし',
};

export type ElevationBrushShape = 'ellipse' | 'rect';

export type ElevationBrushFillMode = 'gradient' | 'flat';

export const MAX_ELEVATION_METERS = 64;

/** 塗られていない区画の役割 */
export const UNSET_TILE_ROLE: TileRole = 'plaza';

export const EDGE_KIND_COLORS: Record<EdgeKind, string> = {
  road: '#06b6d4',
  expressway: EXPRESSWAY_LINE_COLOR,
  expressway_lower: EXPRESSWAY_LINE_COLOR,
  expressway_ramp: EXPRESSWAY_LINE_COLOR,
  sidewalk: '#10b981',
  railway: '#f59e0b',
  station: '#f97316',
  river: '#3b82f6',
  barrier: '#f43f5e',
  guardrail: '#f8fafc',
};

export const TILE_ROLE_COLORS: Record<TileRole, string> = {
  residential: '#64748b',
  commercial: '#ec4899',
  office: '#38bdf8',
  park: '#22c55e',
  plaza: '#cbd5e1',
  water: '#2563eb',
  industrial: '#a855f7',
  station: '#f97316',
};

/**
 * 標高値を絶対値ベースのグレースケール CSS (0m=黒, MAX_ELEVATION_METERS=白) へ変換する
 * @param z 標高 (m)
 * @param _minZ 旧 API 互換の最小標高（未使用）
 * @param _maxZ 旧 API 互換の最大標高（未使用）
 * @returns `rgb(v, v, v)` 形式の CSS 色
 */
export function elevationToGrayscaleCss(z: number, _minZ = 0, _maxZ = MAX_ELEVATION_METERS): string {
  const t = Math.max(0, Math.min(1, z / MAX_ELEVATION_METERS));
  const v = Math.round(t * 255);
  return `rgb(${v}, ${v}, ${v})`;
}

/** 下段とみなす高さの上限 [m] */
const LOWER_DECK_HEIGHT = 10;

/**
 * 高速道路（上段・下段・出入口）の種類か
 * @param kind 線の種類
 * @returns 高速道路なら true
 */
function isExpresswayKind(kind: EdgeKind): kind is 'expressway' | 'expressway_lower' | 'expressway_ramp' {
  return kind === 'expressway' || kind === 'expressway_lower' || kind === 'expressway_ramp';
}

/**
 * エディタ表記のエッジ種別をスキーマ表記へ変換する
 * @param kind エディタ表記（railway）
 * @returns スキーマ表記（rail）
 */
export function toSchemaEdgeKind(kind: EdgeKind): MapEdge['kind'] {
  if (isExpresswayKind(kind)) return 'road';
  return kind === 'railway' ? 'rail' : kind;
}

/**
 * スキーマ表記のエッジ種別をエディタ表記へ変換する
 * @param kind スキーマ表記（rail）
 * @returns エディタ表記（railway）
 */
export function fromSchemaEdgeKind(kind: MapEdge['kind']): EdgeKind {
  return kind === 'rail' ? 'railway' : kind;
}

/**
 * 線のエディタでの種類（高速道路の上段・下段と出入口を一般道と区別する）
 * @param edge 線
 * @returns 種類
 */
export function editorEdgeKind(
  edge: Pick<MapEdge, 'kind' | 'roadClass' | 'elevationMode' | 'viaductHeightMeters'>,
): EdgeKind {
  if (isExpresswayRamp(edge)) return 'expressway_ramp';
  if (!isExpressway(edge)) return fromSchemaEdgeKind(edge.kind);
  return normalizeViaductHeight(edge.viaductHeightMeters) <= LOWER_DECK_HEIGHT ? 'expressway_lower' : 'expressway';
}

/**
 * 線の種類を選ぶ配置ボタン（高速道路は「道路配置」、駅は「鉄道配置」のメニューから選ぶ）
 * @param kind 線の種類
 * @returns 配置ボタンの種類
 */
export function edgePlaceKind(kind: EdgeKind): EdgeKind {
  if (isExpresswayKind(kind)) return 'road';
  return kind === 'station' ? 'railway' : kind;
}

/** 新しく置く高速道路と出入口の設定（map_architecture_and_editor の「高速道路」） */
/** 片道 2 車線の一方通行（描いた向きに走る） */
const EXPRESSWAY_LANES = { roadClass: 'expressway', roadProfile: 'R1_2L', onewayDirection: 'forward' } as const;
const EXPRESSWAY_DECK = { ...EXPRESSWAY_LANES, elevationMode: 'viaduct', deckProfile: 'smooth' } as const;
const NEW_EXPRESSWAY_FIELDS: Partial<Record<EdgeKind, Partial<MapEdge>>> = {
  expressway: { ...EXPRESSWAY_DECK, viaductHeightMeters: 20 },
  expressway_lower: { ...EXPRESSWAY_DECK, viaductHeightMeters: LOWER_DECK_HEIGHT },
  expressway_ramp: { ...EXPRESSWAY_LANES, elevationMode: 'ramp' },
};

/**
 * 新しく置く線の、種類ごとに決まる設定
 * @param kind 線の種類
 * @returns 高速道路と出入口の設定（そのほかは空）
 */
export function newExpresswayFields(kind: EdgeKind): Partial<MapEdge> {
  return NEW_EXPRESSWAY_FIELDS[kind] ?? {};
}

export type SelectedItemDetail =
  | ZoneDetail
  | TutorialSelectionDetail
  | {
      kind: 'node';
      id: string;
      x: number;
      y: number;
      z: number;
      override?: MapNode['override'];
      /** ガードレール接続ノード等で交差点バリエーションを「なし」のみに制限する場合 true */
      overrideLockedNone?: boolean;
      /** つながる線がちょうど 2 本のときの、結合できない理由と設定の違い */
      merge?: { block?: MergeBlock; differs: boolean };
    }
  | {
      kind: 'object';
      id: string;
      objectKind: MapObjectKind;
      x: number;
      y: number;
      z: number;
      rotationRad: number;
      heightMode: MapObjectHeightMode;
      weaponId?: string;
      subKind?: string;
      /** 駅名。地下鉄の出入口のときだけ値を持つ */
      stationName?: string;
    }
  | { kind: 'chunk_cell'; cx: number; cy: number; biomeId: string }
  | { kind: 'chunk_range'; minCx: number; maxCx: number; minCy: number; maxCy: number; commonBiomeId: string | null }
  | { kind: 'tile_cell'; bx: number; by: number; role: TileRole }
  | { kind: 'tile_range'; minBx: number; maxBx: number; minBy: number; maxBy: number; commonRole: TileRole | null }
  | {
      kind: 'elevation_cell';
      rx: number;
      ry: number;
      z: number;
      slopeNorth: boolean;
      slopeEast: boolean;
      slopeSouth: boolean;
      slopeWest: boolean;
    }
  | {
      kind: 'elevation_range';
      minRx: number;
      maxRx: number;
      minRy: number;
      maxRy: number;
      commonZ: number | null;
      commonSlopeNorth: boolean | null;
      commonSlopeEast: boolean | null;
      commonSlopeSouth: boolean | null;
      commonSlopeWest: boolean | null;
    }
  | {
      kind: 'edge';
      id: string;
      edgeKind: EdgeKind;
      geometryType: ConnectorType;
      roadProfile: RoadProfileId;
      onewayDirection?: 'forward' | 'backward';
      from: string;
      to: string;
      elevationMode: EdgeElevationMode;
      viaductHeightMeters?: number;
      customHeightMeters?: number;
      /** 川幅 (m)。川のときだけ値を持つ */
      riverWidthMeters?: number;
      /** 駅名と駅の形。駅のときだけ値を持つ（rail_station §6） */
      stationName?: string;
      stationForm?: RailStationForm;
      /** 道路の種類。道路のときだけ値を持つ */
      roadClass?: RoadClassChoice;
      /** 縦断。高架道路のときだけ値を持つ */
      deckProfile?: DeckProfileChoice;
      /** 防音壁の有無。高架道路のときだけ値を持つ */
      soundWall?: boolean;
      /** 照明柱の有無。高架道路と取付道路のときだけ値を持つ */
      deckLights?: boolean;
      /** 出入口の名前。高速道路の出入口のときだけ値を持つ */
      interchangeName?: string;
      sidewalkLeft: SidewalkPatternId;
      sidewalkRight: SidewalkPatternId;
    };

/** グリッド上の矩形範囲（両端を含む） */
export interface GridRange {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}
