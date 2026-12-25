/**
 * 街路樹付きの歩道（`S2_BOULEVARD`）の街路樹と植樹桝（visual_update_daytime_tokyo_spec §7.2.1）
 *
 * 断面は車道側から「縁石 → 植樹帯（街灯・植樹桝）→ 歩行帯 → 建物」。
 * 木は公園・緑地の木と同じ形・材質で描くため、配置だけをここで決める。
 * マップデータには保存せず、道路網から決定論的に作る。
 */

import { evenPositions } from '../math/cellGrid';
import { distanceToPolyline, hash2i } from '../math/scalar';
import { evaluateEdgeCenterline, pointAtDistance, polylineLength, type Vec2 } from '../road/centerline';
import { computeRailBallastHalfWidth } from '../road/network/NetworkTypes';
import { roadHalfWidth } from '../road/profiles';
import { getCachedRoadLayout } from '../road/roadLayout';
import type { MapEdge, MapProject, SidewalkPatternId } from '../schema/mapSchema';
import { isRiverEdge, riverWidthOf } from '../water/riverNetwork';
import { PARK_TREE_HEIGHT_MIN, PARK_TREE_RADIUS_MIN, type ParkTreePlacement } from './parkTrees';
import { STREET_LIGHT_END_MARGIN, STREET_LIGHT_SPACING, STREET_LIGHT_STAGGER } from './streetLights';
import { tactileCorners } from './tactilePaving';

/** 街路樹を植える歩道 */
export const TREE_LINED_SIDEWALK: SidewalkPatternId = 'S2_BOULEVARD';
/** 街灯の間（30m）を等分する数。区切りの 1 つは街灯に譲る（木の間隔 10m） */
export const STREET_TREE_SLOTS_PER_LIGHT = 3;
/** 縁石から幹までの距離 [m] */
export const STREET_TREE_CURB_INSET = 1.1;
/** 植樹桝の一辺（縁石ブロックの外側）[m] */
export const TREE_PIT_SIZE = 1.2;
/** 樹冠の半径・高さのばらつき（公園の木の最小値に足す）[m] */
export const STREET_TREE_RADIUS_RANGE = 0.4;
export const STREET_TREE_HEIGHT_RANGE = 1;
/** 配置物・バス停の標識柱から幹を離す距離 [m] */
export const STREET_TREE_CLEARANCE = 2.5;
/** 高架・線路・川の外縁から幹を離す距離 [m] */
export const STREET_TREE_STRUCTURE_MARGIN = 3;

/** 街路樹 1 本（描画に使う値は公園の木と同じ） */
export interface StreetTreePlacement extends ParkTreePlacement {
  edgeId: string;
  side: 'left' | 'right';
  /** 植樹桝の向き（道路に沿った向き）[rad] */
  pitAngle: number;
}

/** 歩道の範囲の判定 */
export interface StreetTreeSurfaces {
  isSidewalk(x: number, y: number): boolean;
}

/** 木を植えられない帯（高架・線路・川） */
interface BlockedBand {
  pts: Vec2[];
  reach: number;
}

/**
 * 木を植えられない帯の半幅
 * @param edge 辺
 * @returns 半幅 [m]（地上の道路なら undefined）
 */
function blockedHalfWidth(edge: MapEdge): number | undefined {
  if (isRiverEdge(edge)) return riverWidthOf(edge) / 2;
  if (edge.kind === 'rail' || edge.kind === 'station') return computeRailBallastHalfWidth(edge.roadProfile);
  if (edge.kind === 'road' && edge.elevationMode !== 'ground') return roadHalfWidth(edge.roadProfile);
  return undefined;
}

/**
 * 高架・線路・川の帯を集める（高架下と橋の上には植えない）
 * @param project マップ
 * @returns 帯
 */
function collectBlockedBands(project: MapProject): BlockedBand[] {
  const nodes = new Map(project.nodes.map((n) => [n.id, n]));
  return project.edges.flatMap((edge) => {
    const half = blockedHalfWidth(edge);
    const from = nodes.get(edge.from);
    const to = nodes.get(edge.to);
    if (half === undefined || !from || !to) return [];
    return [{ pts: evaluateEdgeCenterline(edge, from, to), reach: half + STREET_TREE_STRUCTURE_MARGIN }];
  });
}

/**
 * 道路の片側で木を植える位置（街灯の位置を空けた 10m 間隔）
 * @param length 交差点を除いた区間の長さ [m]
 * @param side 左右
 * @returns 区間の始まりからの距離 [m]
 */
export function streetTreeStations(length: number, side: 'left' | 'right'): number[] {
  const pitch = STREET_LIGHT_SPACING / STREET_TREE_SLOTS_PER_LIGHT;
  const firstLight = STREET_LIGHT_END_MARGIN + (side === 'right' ? STREET_LIGHT_STAGGER : 0);
  // 右側は最初の街灯より手前にも植えられる分だけ戻って始める
  const before = Math.floor((firstLight - STREET_LIGHT_END_MARGIN) / pitch);
  return evenPositions(firstLight - before * pitch, length - STREET_LIGHT_END_MARGIN, pitch).filter(
    (_, i) => (i - before) % STREET_TREE_SLOTS_PER_LIGHT !== 0,
  );
}

/**
 * 植樹桝の 4 隅
 * @param tree 街路樹
 * @param size 一辺 [m]
 * @returns 4 隅のワールド座標
 */
export function treePitCorners(
  tree: Pick<StreetTreePlacement, 'x' | 'y' | 'pitAngle'>,
  size = TREE_PIT_SIZE,
): Array<[number, number]> {
  return tactileCorners({ x: tree.x, y: tree.y, angle: tree.pitAngle, length: size, width: size });
}

/**
 * 1 つの辺の片側の街路樹の候補
 * @param edge 辺
 * @param base 中心線（交差点を除いた区間）
 * @param side 左右
 * @param seed マップの乱数の種
 * @param groundAt 地面の高さ
 * @returns 街路樹
 */
function treesAlongSide(
  edge: MapEdge,
  base: Vec2[],
  side: 'left' | 'right',
  seed: number,
  groundAt: (x: number, y: number) => number,
): StreetTreePlacement[] {
  if ((side === 'left' ? edge.sidewalkLeft : edge.sidewalkRight) !== TREE_LINED_SIDEWALK) return [];
  const offset = (roadHalfWidth(edge.roadProfile) + STREET_TREE_CURB_INSET) * (side === 'left' ? 1 : -1);
  return streetTreeStations(polylineLength(base), side).map((along) => {
    const { point, tangent } = pointAtDistance(base, along);
    const x = point[0] - tangent[1] * offset;
    const y = point[1] + tangent[0] * offset;
    /**
     * 幹の位置から決まる 0..1 の値
     * @param salt 用途ごとの値
     * @returns 0 以上 1 未満
     */
    const random = (salt: number) => hash2i(Math.round(x * 10), Math.round(y * 10), seed + salt);
    return {
      edgeId: edge.id,
      side,
      x,
      y,
      z: groundAt(x, y),
      canopyRadius: PARK_TREE_RADIUS_MIN + STREET_TREE_RADIUS_RANGE * random(211),
      height: PARK_TREE_HEIGHT_MIN + STREET_TREE_HEIGHT_RANGE * random(223),
      rotationRad: random(227) * Math.PI * 2,
      tint: random(229),
      pitAngle: Math.atan2(tangent[1], tangent[0]),
    };
  });
}

/**
 * 街路樹付きの歩道に沿って木を植える（決定論的）
 * @param project マップ
 * @param groundAt 地面の高さ（歩道の上面を含む）
 * @param obstacles 幹を離す物（バス停の標識柱など。マップの配置物は常に避ける）
 * @param surfaces 歩道の範囲の判定（省略時は判定しない）
 * @returns 街路樹
 */
export function planStreetTrees(
  project: MapProject,
  groundAt: (x: number, y: number) => number,
  obstacles: ReadonlyArray<{ x: number; y: number }> = [],
  surfaces?: StreetTreeSurfaces,
): StreetTreePlacement[] {
  const lined = project.edges.filter(
    (e) =>
      e.kind === 'road' &&
      e.elevationMode === 'ground' &&
      (e.sidewalkLeft === TREE_LINED_SIDEWALK || e.sidewalkRight === TREE_LINED_SIDEWALK),
  );
  if (lined.length === 0) return [];
  const layout = getCachedRoadLayout(project.nodes, project.edges);
  const bands = collectBlockedBands(project);
  const points = [...obstacles, ...(project.objects ?? [])];
  return lined
    .flatMap((edge) => {
      const base = layout.edges.get(edge.id)?.base;
      if (!base || base.length < 2) return [];
      return (['left', 'right'] as const).flatMap((side) =>
        treesAlongSide(edge, base, side, project.spec.seed, groundAt),
      );
    })
    .filter(
      (t) =>
        points.every((p) => Math.hypot(p.x - t.x, p.y - t.y) >= STREET_TREE_CLEARANCE) &&
        bands.every((b) => distanceToPolyline([t.x, t.y], b.pts) >= b.reach) &&
        (!surfaces || treePitCorners(t).every(([x, y]) => surfaces.isSidewalk(x, y))),
    );
}
