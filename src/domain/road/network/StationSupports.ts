import { distanceToPolyline } from '../../math/scalar';
/**
 * 高架の駅のホームを支える柱（rail_station §3）
 */
import { isRailEdge } from '../../rail/railEdge';
import { PLATFORM_WIDTH, type RailStationSpan } from '../../rail/railStations';
import type { MapEdge } from '../../schema/mapSchema';
import { type Vec2, pointAtDistance, polylineLength, shiftAlongTangent } from '../centerline';
import type { RoadLayout } from '../roadLayout';
import { type GroundRoadRef, VIADUCT_DECK_THICKNESS, pushAxisBox } from '../viaductStructure';
import { edgeSurfaceZ, groundZ } from './EdgeElevation';
import { type Sinks, type TerrainRef, computeRailBallastHalfWidth } from './NetworkTypes';

/** 柱の間隔・太さ・ホームの外側の縁からの距離 [m] */
const SUPPORT_INTERVAL = 16;
const SUPPORT_SIZE = 0.8;
const SUPPORT_EDGE_INSET = 0.9;
/** 柱を立てる、線路と地面の最小の高低差 [m] */
const MIN_SUPPORT_CLEARANCE = 4;
/** 柱の中心と、道路・ほかの線路の縁との間 [m] */
const SUPPORT_MARGIN = 1;

/** 線路の配置 */
interface SupportGraph {
  layout: RoadLayout;
  edgeMap: ReadonlyMap<string, MapEdge>;
}

/**
 * 柱を立てられる場所か（道路・川・ほかの線路をふさがない）
 * @param p 柱の中心
 * @param selfId 駅のある線路
 * @param terrain 地形参照
 * @param groundRoads 地上道路参照一覧
 * @param graph 線路の配置
 * @returns 立てられるなら true
 */
function canStandAt(
  p: Vec2,
  selfId: string,
  terrain: TerrainRef,
  groundRoads: readonly GroundRoadRef[],
  graph: SupportGraph,
): boolean {
  // 川の外では null、川の無いマップでは関数そのものが無い
  if ((terrain.riverBedAt?.(p[0], p[1]) ?? null) !== null) return false;
  if (groundRoads.some((r) => distanceToPolyline(p, r.pts) < r.halfWidth + r.sidewalkWidth + SUPPORT_MARGIN)) {
    return false;
  }
  return [...graph.layout.edges.values()].every(({ edgeId, centerline }) => {
    const edge = graph.edgeMap.get(edgeId);
    if (!edge || !isRailEdge(edge) || edgeId === selfId) return true;
    const reach = computeRailBallastHalfWidth(edge.roadProfile) + PLATFORM_WIDTH + SUPPORT_MARGIN;
    return distanceToPolyline(p, centerline) > reach;
  });
}

/**
 * ホームの両側に、地面からホームの床までの柱を等間隔に立てる
 * @param spans 線路のホームのある範囲
 * @param fallbackZ 地形が無い場合の地面の標高
 * @param terrain 地形参照
 * @param groundRoads 地上道路参照一覧
 * @param graph 線路の配置
 * @param sinks 出力先
 */
export function emitStationSupports(
  spans: readonly RailStationSpan[],
  fallbackZ: number,
  terrain: TerrainRef,
  groundRoads: readonly GroundRoadRef[],
  graph: SupportGraph,
  sinks: Sinks,
): void {
  for (const span of spans) emitSpanSupports(span, fallbackZ, terrain, groundRoads, graph, sinks);
}

/**
 * 駅 1 つ分の柱を立てる
 * @param span ホームのある範囲
 * @param fallbackZ 地形が無い場合の地面の標高
 * @param terrain 地形参照
 * @param groundRoads 地上道路参照一覧
 * @param graph 線路の配置
 * @param sinks 出力先
 */
function emitSpanSupports(
  span: RailStationSpan,
  fallbackZ: number,
  terrain: TerrainRef,
  groundRoads: readonly GroundRoadRef[],
  graph: SupportGraph,
  sinks: Sinks,
): void {
  const { edge, pts } = span;
  const reach = span.halfWidth + PLATFORM_WIDTH - SUPPORT_EDGE_INSET;
  const count = Math.floor(polylineLength(pts) / SUPPORT_INTERVAL);
  for (const s of Array.from({ length: count }, (_, i) => (i + 0.5) * SUPPORT_INTERVAL)) {
    const at = pointAtDistance(pts, s);
    const zTop = edgeSurfaceZ(edge, terrain, at.point, fallbackZ) - VIADUCT_DECK_THICKNESS;
    for (const offset of [reach, -reach]) {
      const [x, y] = shiftAlongTangent(at, 0, offset);
      const zBottom = groundZ(terrain, x, y, fallbackZ);
      if (zTop - zBottom < MIN_SUPPORT_CLEARANCE || !canStandAt([x, y], edge.id, terrain, groundRoads, graph)) continue;
      pushAxisBox(sinks.viaductVerts, x, y, SUPPORT_SIZE, SUPPORT_SIZE, zBottom, zTop);
      sinks.viaductPillars.push({ x, y, w: SUPPORT_SIZE, d: SUPPORT_SIZE, zBottom, zTop, kind: 'column' });
    }
  }
}
