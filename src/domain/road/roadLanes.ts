import type { MapEdge, RoadProfileId } from '../schema/mapSchema';
import { roadHalfWidth } from './profiles';

/**
 * 車線の定義（npc_vehicle_ai_spec.md §7.1）
 * 区画線（路肩実線・中央線・中央分離帯の実線・車線破線）を踏まないよう、道路断面ごとに片側の車線の境界と中心を決める。
 * 値は中心線から進行方向左への距離 [m]（左側通行）。描画の車線破線も同じ境界に引く。
 */

/** 片側の車線数 */
const LANES_PER_SIDE: Record<RoadProfileId, number> = {
  R1_1L: 1,
  R1_2L: 1,
  R2_4L: 2,
  R3_4L_MED: 2,
  R4_6L_MED: 3,
};

/** 中央分離帯のある断面（分離帯の実線の外側 0.65m を内側の境界にする） */
const MEDIAN_INNER = 0.65;
export const MEDIAN_PROFILES: ReadonlySet<RoadProfileId> = new Set(['R3_4L_MED', 'R4_6L_MED']);

/**
 * 一方通行の道路か（1 車線の道路と、進行方向を決めた高速道路の 2 車線の線。road_geometry_and_junction §9.7）
 * @param edge 線
 * @returns 一方通行なら true
 */
export function isOneway(edge: Pick<MapEdge, 'roadProfile' | 'roadClass' | 'onewayDirection'>): boolean {
  if (edge.roadProfile === 'R1_1L') return true;
  return edge.roadProfile === 'R1_2L' && edge.roadClass === 'expressway' && edge.onewayDirection !== undefined;
}

/**
 * 路肩実線の中心線からの距離
 * @param profile 道路断面
 * @returns 距離 [m]
 */
export function edgeLineOffset(profile: RoadProfileId): number {
  return Math.max(1.2, roadHalfWidth(profile) - 0.35);
}

/**
 * 片側の車線の境界（外側 = 路肩実線 → 内側 = 中央線または分離帯の実線の外側）
 * 2 車線は従来の車線破線と同じ h/2、3 車線は路肩実線と内側の境界の間を 3 等分する。
 * @param profile 道路断面
 * @returns 境界 [m]（車線数 + 1 個）
 */
export function laneBoundaries(profile: RoadProfileId): number[] {
  const outer = edgeLineOffset(profile);
  if (profile === 'R1_1L') return [outer, -outer];
  const inner = MEDIAN_PROFILES.has(profile) ? MEDIAN_INNER : 0;
  const n = LANES_PER_SIDE[profile];
  if (n === 2) return [outer, roadHalfWidth(profile) * 0.5, inner];
  return Array.from({ length: n + 1 }, (_, i) => outer - ((outer - inner) * i) / n);
}

/**
 * 片側の車線の中心（0 番 = 左 = 路肩側 → 右 = 中央側）
 * @param profile 道路断面
 * @returns 中心 [m]
 */
export function laneCenters(profile: RoadProfileId): number[] {
  const b = laneBoundaries(profile);
  return b.slice(0, -1).map((v, i) => (v + b[i + 1]) / 2);
}

/**
 * 描画する車線破線の位置（片側。路肩実線と内側の境界を除く車線の境界）
 * @param profile 道路断面
 * @returns 距離 [m]
 */
export function laneDashOffsets(profile: RoadProfileId): number[] {
  if (profile === 'R1_1L') return [];
  return laneBoundaries(profile).slice(1, -1);
}
