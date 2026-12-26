/**
 * 道路 1 本分の車道・歩道・線の帯と、形状の警告
 */
import { isRailEdge } from '../../rail/railEdge';
import type { MapEdge, MapNode } from '../../schema/mapSchema';
import type { DeckArea } from '../barrierOpenings';
import { type Vec2, offsetPolyline, polylineLength } from '../centerline';
import { ROAD_WIDTH_METERS, SIDEWALK_WIDTH_METERS } from '../profiles';
import { edgeLineOffset } from '../roadLanes';
import type { LayoutEdge } from '../roadLayout';
import type { ViaductCrossingRaise } from '../viaductHeight';
import type { GroundRoadRef } from '../viaductStructure';
import { buildGroundEdgeZAt, edgeParamAt, groundSurfaceAt, projectCenterlineZ } from './CenterlineProfile';
import { computeRampOffsets, edgeSurfaceZ, footingZ } from './EdgeElevation';
import { emitLaneAndCenterMarkings } from './LaneMarkings';
import {
  type GroundNodeLevel,
  LINE_SURFACE_OFFSET,
  MEDIAN_PROFILES,
  type ProceduralRoadMeshData,
  ROAD_SURFACE_OFFSET,
  SIDEWALK_SURFACE_OFFSET,
  type Sinks,
  type TerrainRef,
  holdBackwards,
} from './NetworkTypes';
import { buildRailEdgeRibbons, emitElevatedOrRampStructures } from './RailRibbons';

/**
 * エッジ単位の形状警告（短い分離帯・急カーブ）
 * @param edge エッジ
 * @param a 始点ノード
 * @param b 終点ノード
 * @param warnings 警告の出力先
 */
export function pushEdgeWarnings(
  edge: MapEdge,
  a: MapNode,
  b: MapNode,
  warnings: ProceduralRoadMeshData['warnings'],
): void {
  if (MEDIAN_PROFILES.has(edge.roadProfile) && edge.medianStyle !== 'none' && Math.hypot(b.x - a.x, b.y - a.y) < 20) {
    warnings.push({ code: 'SHORT_MEDIAN_FALLBACK', edgeId: edge.id, x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 });
  }
  const ctrl = edge.controlPoints.at(0);
  if (edge.geometryType !== 'spline' || !ctrl) return;
  const minRadius = ROAD_WIDTH_METERS[edge.roadProfile] * 0.5 + 3.0;
  if (Math.hypot(ctrl[0] - a.x, ctrl[1] - a.y) < minRadius || Math.hypot(b.x - ctrl[0], b.y - ctrl[1]) < minRadius) {
    warnings.push({ code: 'SHARP_CURVE', edgeId: edge.id, x: ctrl[0], y: ctrl[1] });
  }
}

/**
 * 道路エッジの歩道帯・外縁または高架・ランプ構造物を出力する
 * @param edge エッジ
 * @param h 車道半幅
 * @param pts 細分化済み中心線
 * @param zAt 標高取得関数
 * @param groundAt 地面標高取得関数
 * @param terrain 地形
 * @param groundRoads 地上道路参照一覧
 * @param sinks 出力先
 */
function emitRoadSidewalksOrStructures(
  edge: MapEdge,
  h: number,
  pts: Vec2[],
  zAt: (p: Vec2, i: number) => number,
  groundAt: (p: Vec2) => number,
  terrain: TerrainRef,
  groundRoads: GroundRoadRef[],
  sinks: Sinks,
): void {
  if (edge.elevationMode === 'viaduct' || edge.elevationMode === 'ramp') {
    emitElevatedOrRampStructures(edge, h, pts, zAt, groundAt, groundRoads, sinks, [], [], terrain.expresswayDecks);
    return;
  }
  const left = h + SIDEWALK_WIDTH_METERS[edge.sidewalkLeft];
  const right = -h - SIDEWALK_WIDTH_METERS[edge.sidewalkRight];
  sinks.sidewalk.ribbon(pts, h, left, SIDEWALK_SURFACE_OFFSET, zAt);
  sinks.sidewalk.ribbon(pts, right, -h, SIDEWALK_SURFACE_OFFSET, zAt);
  if (edge.elevationMode !== 'ground' || !terrain.surface) return;
  for (const outer of [left, right]) {
    const rim = holdBackwards(pts, offsetPolyline(pts, outer));
    const zs = rim.map((p, i) => zAt(p, i) + SIDEWALK_SURFACE_OFFSET);
    for (let i = 0; i + 1 < rim.length; i++) {
      sinks.outlines.push({ p0: rim[i], p1: rim[i + 1], z0: zs[i], z1: zs[i + 1], side: outer > 0 ? 1 : -1 });
    }
  }
}

/**
 * 枝の車道・歩道・区画線を口元から口元まで連続帯で生成する
 * @param edge エッジ
 * @param ends 始点・終点ノード
 * @param le レイアウトエッジ
 * @param pts 細分化済み中心線
 * @param cum 累積弧長配列
 * @param centerZs 中心線各点の標高
 * @param terrain 地形
 * @param sinks 出力先
 * @param dashSetback 始点側・終点側で車線破線を口元から後退させる距離
 * @param edgesByNode ノードID → 接続エッジ配列
 * @param groundRoads 地上道路参照一覧
 * @param junctionLevelZ 地上交差点路面標高マップ
 * @param crossingRaises 異種高架交差による嵩上げ交点一覧
 * @param openings 壁高欄を置かない床版（線路の分岐でつながる相手）
 * @param stations 駅のホームの範囲
 */
export function buildEdgeRibbons(
  edge: MapEdge,
  ends: [MapNode, MapNode],
  le: LayoutEdge,
  pts: Vec2[],
  cum: number[],
  centerZs: number[],
  terrain: TerrainRef,
  sinks: Sinks,
  dashSetback: [number, number],
  edgesByNode: Map<string, MapEdge[]>,
  groundRoads: GroundRoadRef[],
  junctionLevelZ: Map<string, GroundNodeLevel>,
  crossingRaises: ReadonlyArray<ViaductCrossingRaise> | undefined,
  openings: readonly DeckArea[],
  stations: readonly DeckArea[] = [],
): void {
  const len = cum[cum.length - 1];
  if (len < 0.05) return;
  const [a, b] = ends;
  const totalLen = polylineLength(le.centerline) || 1;
  const rampOffsets = computeRampOffsets(edge, edgesByNode);
  /**
   * 中心線インデックス位置の表面標高を返す
   * @param p 座標
   * @param i インデックス
   * @returns 標高
   */
  const zAtSurface = (p: Vec2, i: number): number => {
    const t = edgeParamAt(edge, le, cum[i], totalLen, len);
    return edgeSurfaceZ(edge, terrain, p, a.z + (b.z - a.z) * t, t, rampOffsets, crossingRaises);
  };
  const [fromLevel, toLevel] = [edge.from, edge.to].map((id) => (terrain.surface ? junctionLevelZ.get(id) : undefined));
  const zAt = edge.elevationMode === 'ground' ? buildGroundEdgeZAt(pts, cum, centerZs, fromLevel, toLevel) : zAtSurface;
  const nearestZ =
    edge.elevationMode === 'ground'
      ? groundSurfaceAt(pts, cum, centerZs, fromLevel, toLevel)
      : (p: Vec2): number => projectCenterlineZ(pts, centerZs, p);

  if (isRailEdge(edge)) {
    buildRailEdgeRibbons(edge, a.z, pts, cum, centerZs, zAtSurface, terrain, groundRoads, sinks, openings, stations);
    return;
  }

  // 地上道路も中心線標高を基準に横断面を水平化し、ねじれを防ぐ
  const h = ROAD_WIDTH_METERS[edge.roadProfile] * 0.5;
  sinks.road.ribbon(pts, -h, h, ROAD_SURFACE_OFFSET, zAt);
  emitRoadSidewalksOrStructures(
    edge,
    h,
    pts,
    zAt,
    (p) => footingZ(terrain, p[0], p[1], a.z),
    terrain,
    groundRoads,
    sinks,
  );

  const edgeLine = edgeLineOffset(edge.roadProfile);
  for (const at of [edgeLine, -edgeLine]) {
    sinks.lines.ribbon(pts, at - 0.09, at + 0.09, LINE_SURFACE_OFFSET, zAt);
  }
  if (MEDIAN_PROFILES.has(edge.roadProfile)) {
    sinks.lines.ribbon(pts, 0.45, 0.65, LINE_SURFACE_OFFSET, zAt);
    sinks.lines.ribbon(pts, -0.65, -0.45, LINE_SURFACE_OFFSET, zAt);
  }
  // 横断歩道のある端では、車線破線が縞の下から覗かないよう横断歩道の先から始める
  emitLaneAndCenterMarkings(edge, pts, len, dashSetback, nearestZ, sinks);
}
