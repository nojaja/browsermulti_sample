/**
 * 線路の線の種別（rail_station §2）
 *
 * 駅（`station`）は線路（`rail`）の一種で、列車の経路・高架・接続では線路と同じに扱う。
 */
import type { MapEdge } from '../schema/mapSchema';

/**
 * 線がつながる相手を決める種別（駅は線路とつながる）
 * @param kind 線の種別
 * @returns 駅なら線路、そのほかは元の種別
 */
export function networkKind(kind: MapEdge['kind']): Exclude<MapEdge['kind'], 'station'> {
  return kind === 'station' ? 'rail' : kind;
}

/**
 * 列車が通る線か
 * @param edge 線
 * @returns 線路か駅なら true
 */
export function isRailEdge(edge: Pick<MapEdge, 'kind'>): boolean {
  return networkKind(edge.kind) === 'rail';
}
