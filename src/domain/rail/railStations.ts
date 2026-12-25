/**
 * 駅の線（rail_station §2）
 *
 * 駅の場所・向き・大きさは駅の線から決め、線の全長を駅にする。ホーム・壁高欄の開口・駅ビル・列車の停車位置は、
 * すべてここで求めた同じ範囲を使う。
 */
import { distanceToPolyline } from '../math/scalar';
import type { DeckArea } from '../road/barrierOpenings';
import { type Vec2, pointAtDistance, polylineLength } from '../road/centerline';
import { computeRailBallastHalfWidth } from '../road/network/NetworkTypes';
import { getCachedRoadLayout } from '../road/roadLayout';
import type { MapEdge, MapProject, RailStationForm } from '../schema/mapSchema';
import { STATION_MAX_RAIL_DISTANCE, type StationSite, collectStationSites } from './trainStations';

/** 片側のホームの幅 [m] */
export const PLATFORM_WIDTH = 4.5;
/** 新しい駅の名前 */
export const DEFAULT_STATION_NAME = '新駅';

/** 駅の範囲（駅の線の全長） */
export interface RailStationSpan {
  name: string;
  form: RailStationForm;
  edge: MapEdge;
  /** 駅の線の中心線 */
  pts: Vec2[];
  /** 道床の半幅 [m] */
  halfWidth: number;
}

/**
 * 線 1 本の駅の範囲（線の全長が駅になる）
 * @param edge 線
 * @param centerline 線の中心線
 * @returns 駅の範囲（駅の線でなければ空）
 */
export function edgeStationSpans(edge: MapEdge, centerline: Vec2[]): RailStationSpan[] {
  if (edge.kind !== 'station') return [];
  return [
    {
      name: edge.stationName ?? DEFAULT_STATION_NAME,
      form: edge.stationForm ?? 'elevated',
      edge,
      pts: centerline,
      halfWidth: computeRailBallastHalfWidth(edge.roadProfile),
    },
  ];
}

/**
 * マップのすべての駅の範囲
 * @param project マッププロジェクト
 * @returns 駅の範囲（線の順）
 */
export function collectStationSpans(project: Pick<MapProject, 'nodes' | 'edges'>): RailStationSpan[] {
  if (!project.edges.some((e) => e.kind === 'station')) return [];
  const layout = getCachedRoadLayout(project.nodes, project.edges);
  return project.edges.flatMap((edge) => {
    const centerline = layout.edges.get(edge.id)?.centerline;
    return centerline ? edgeStationSpans(edge, centerline) : [];
  });
}

/**
 * 線路とその両側のホームを合わせた範囲
 * @param span 駅の範囲
 * @returns 中心線と半幅
 */
export function platformArea(span: RailStationSpan): DeckArea {
  return { pts: span.pts, halfWidth: span.halfWidth + PLATFORM_WIDTH };
}

/**
 * 同じ駅名の線がつながっているとき（駅の線を途中で分けたとき）、停車位置を作らない短い方の線か
 * @param span 駅の範囲
 * @param index 駅の番号
 * @param spans マップのすべての駅の範囲
 * @returns 停車位置を作らないなら true
 */
function isShorterPart(span: RailStationSpan, index: number, spans: readonly RailStationSpan[]): boolean {
  const length = polylineLength(span.pts);
  return spans.some((other, i) => {
    const isJoined = [other.edge.from, other.edge.to].some((id) => id === span.edge.from || id === span.edge.to);
    if (i === index || other.name !== span.name || !isJoined) return false;
    const difference = polylineLength(other.pts) - length;
    return difference > 0 || (difference === 0 && i < index);
  });
}

/**
 * 列車が停まる場所。駅の線はその中央、線の無い駅は駅ビルの区画の中心から求める
 * @param project マッププロジェクト
 * @returns 駅の場所（駅の線の近くにある駅ビルの区画は、その駅のものとして除く）
 */
export function resolveStationSites(project: Pick<MapProject, 'nodes' | 'edges' | 'tileRoles'>): StationSite[] {
  const spans = collectStationSpans(project);
  const stops = spans.filter((span, i) => !isShorterPart(span, i, spans));
  const fixed = stops.map(({ name, edge, pts }): StationSite => {
    const { point, tangent } = pointAtDistance(pts, polylineLength(pts) / 2);
    return {
      x: point[0],
      y: point[1],
      edgeId: edge.id,
      name,
      heading: Math.atan2(tangent[1], tangent[0]),
    };
  });
  const painted = collectStationSites(project.tileRoles).filter(({ x, y }) =>
    spans.every((span) => distanceToPolyline([x, y], span.pts) > STATION_MAX_RAIL_DISTANCE),
  );
  return [...fixed, ...painted];
}
