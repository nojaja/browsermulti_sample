import type { MergeBlock } from '../../domain/road/edgeMerge';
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

export type EditorLayer = 'graph' | 'chunk' | 'tile' | 'elevation' | 'object';

export type EdgeKind = 'road' | 'sidewalk' | 'railway' | 'station' | 'river';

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
  sidewalk: '#10b981',
  railway: '#f59e0b',
  station: '#f97316',
  river: '#3b82f6',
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

/**
 * エディタ表記のエッジ種別をスキーマ表記へ変換する
 * @param kind エディタ表記（railway）
 * @returns スキーマ表記（rail）
 */
export function toSchemaEdgeKind(kind: EdgeKind): MapEdge['kind'] {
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

export type SelectedItemDetail =
  | {
      kind: 'node';
      id: string;
      x: number;
      y: number;
      z: number;
      override?: MapNode['override'];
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
