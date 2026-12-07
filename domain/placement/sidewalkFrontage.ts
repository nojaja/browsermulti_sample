/**
 * 歩道沿いの点（visual_update_daytime_tokyo_spec §9.1・§9.2）
 *
 * 地上の道路エッジの、両端の交差点を除いた中心線に沿って一定間隔で点を取り、
 * 左右の歩道ごとに「縁石の位置」「歩道の幅」「民地側（建物側）への向き」を返す。
 * カラスの街路の止まり場、のぼり旗・日除けの配置の基準に使う。
 */

import { pointAtDistance, polylineLength } from '../road/centerline';
import { ROAD_WIDTH_METERS, SIDEWALK_WIDTH_METERS } from '../road/profiles';
import { getCachedRoadLayout } from '../road/roadLayout';
import type { MapEdge, MapProject, SidewalkPatternId } from '../schema/mapSchema';

/** 歩道沿いの 1 点 */
export interface SidewalkFrontageSample {
  edgeId: string;
  side: 'left' | 'right';
  /** 中心線上の点 */
  cx: number;
  cy: number;
  /** 中心線の向き（from → to の単位ベクトル） */
  tx: number;
  ty: number;
  /** 歩道の側への単位法線（車道 → 歩道 → 民地） */
  nx: number;
  ny: number;
  /** 中心線から縁石までの距離 [m] */
  curbOffset: number;
  /** 歩道の幅 [m] */
  sidewalkWidth: number;
  pattern: SidewalkPatternId;
}

/**
 * 歩道沿いの点を取る対象の道路エッジか（地上の道路のみ）
 * @param edge エッジ
 * @returns 対象なら true
 */
function isGroundRoad(edge: MapEdge): boolean {
  return edge.kind === 'road' && edge.elevationMode === 'ground';
}

/**
 * 1 エッジの片側の点を追加する
 * @param edge エッジ
 * @param base 両端をトリムした中心線
 * @param side 左右
 * @param spacing 間隔 [m]
 * @param endMargin 両端から空ける距離 [m]
 * @param out 出力先
 */
function pushSideSamples(
  edge: MapEdge,
  base: Array<[number, number]>,
  side: 'left' | 'right',
  spacing: number,
  endMargin: number,
  out: SidewalkFrontageSample[],
): void {
  const pattern = side === 'left' ? edge.sidewalkLeft : edge.sidewalkRight;
  const sidewalkWidth = SIDEWALK_WIDTH_METERS[pattern] ?? 0;
  if (sidewalkWidth <= 0) return;
  const len = polylineLength(base);
  const usable = len - endMargin * 2;
  if (usable < 0) return;
  const n = Math.max(1, Math.floor(usable / spacing) + 1);
  const step = n > 1 ? usable / (n - 1) : 0;
  const sign = side === 'left' ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const s = n > 1 ? endMargin + step * i : len / 2;
    const { point, tangent } = pointAtDistance(base, s);
    out.push({
      edgeId: edge.id,
      side,
      cx: point[0],
      cy: point[1],
      tx: tangent[0],
      ty: tangent[1],
      nx: -tangent[1] * sign,
      ny: tangent[0] * sign,
      curbOffset: ROAD_WIDTH_METERS[edge.roadProfile] * 0.5,
      sidewalkWidth,
      pattern,
    });
  }
}

/**
 * 地上の道路の左右の歩道に沿って一定間隔の点を取る
 * @param project マップ
 * @param spacing 間隔 [m]
 * @param endMargin 交差点側の両端から空ける距離 [m]
 * @returns 歩道沿いの点
 */
export function sampleSidewalkFrontage(
  project: MapProject,
  spacing: number,
  endMargin: number,
): SidewalkFrontageSample[] {
  const layout = getCachedRoadLayout(project.nodes, project.edges);
  const out: SidewalkFrontageSample[] = [];
  for (const edge of project.edges) {
    if (!isGroundRoad(edge)) continue;
    const base = layout.edges.get(edge.id)?.base;
    if (!base || base.length < 2) continue;
    pushSideSamples(edge, base, 'left', spacing, endMargin, out);
    pushSideSamples(edge, base, 'right', spacing, endMargin, out);
  }
  return out;
}

/**
 * 歩道沿いの点から、縁石から民地側へ d [m] の位置
 * @param s 歩道沿いの点
 * @param d 縁石からの距離 [m]
 * @param along 道路に沿ったずれ [m]
 * @returns 位置
 */
export function frontagePoint(s: SidewalkFrontageSample, d: number, along = 0): { x: number; y: number } {
  const off = s.curbOffset + d;
  return { x: s.cx + s.nx * off + s.tx * along, y: s.cy + s.ny * off + s.ty * along };
}
