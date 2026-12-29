/**
 * 線路の道床・枕木・レールと、接続点の継ぎ目・分岐
 */
import { isRailEdge } from '../../rail/railEdge';
import { railTrackOffsets } from '../../rail/railLines';
import type { MapEdge, MapNode } from '../../schema/mapSchema';
import type { DeckArea } from '../barrierOpenings';
import { type Vec2, pointAtDistance, shiftAlongTangent } from '../centerline';
import { type DeckRef, planPortalLegs } from '../expresswayPillars';
import { ROAD_LANE_COUNT } from '../profiles';
import type { LayoutEdge, LayoutNode } from '../roadLayout';
import {
  type GroundRoadRef,
  VIADUCT_DECK_THICKNESS,
  emitRampSkirts,
  emitViaductCornerBarrier,
  emitViaductDeckAndBarriers,
  emitViaductPillars,
} from '../viaductStructure';
import { projectCenterlineZ } from './CenterlineProfile';
import { footingZ, isElevatedJunction, junctionSurfaceZ } from './EdgeElevation';
import { emitEdgeOuterGapWalls } from './GapWalls';
import {
  LINE_SURFACE_OFFSET,
  ROAD_SURFACE_OFFSET,
  SIDEWALK_SURFACE_OFFSET,
  type Sinks,
  type TerrainRef,
  type TriangleSink,
  computeRailBallastHalfWidth,
} from './NetworkTypes';

const RAIL_GAUGE_HALF = 0.72;

const RAIL_HALF_WIDTH = 0.08;

const RAIL_SLEEPER_HALF = 1.25;

const RAIL_SLEEPER_THICK_HALF = 0.14;

const RAIL_SLEEPER_STEP = 1.2;

/** スロープの下に橋脚を置く、路面と地面の最小の高低差 [m]（これより低い所は側面の壁でふさぐ） */
const RAMP_PILLAR_MIN_CLEARANCE = 5;

/**
 * 枕木を、中心線に沿って 1.2m おきに線路の本数分だけ並べる
 * @param pts 中心線
 * @param total 中心線の長さ
 * @param centerZs 中心線各点の標高
 * @param trackOffsets 線路ごとの横の位置
 * @param sleepers 出力先
 */
function emitSleepers(
  pts: Vec2[],
  total: number,
  centerZs: number[],
  trackOffsets: readonly number[],
  sleepers: TriangleSink,
): void {
  const count = Math.ceil(total / RAIL_SLEEPER_STEP - 0.5);
  const starts = Array.from({ length: count }, (_, i) => (i + 0.5) * RAIL_SLEEPER_STEP);
  for (const s of starts) {
    const at = pointAtDistance(pts, s);
    const z = projectCenterlineZ(pts, centerZs, at.point) + SIDEWALK_SURFACE_OFFSET * 0.85;
    /**
     * 枕木の角
     * @param along 中心線に沿う向きの位置
     * @param side 横の位置
     * @returns XY 座標
     */
    const corner = (along: number, side: number): Vec2 => shiftAlongTangent(at, along, side);
    for (const off of trackOffsets) {
      const [plus, minus] = [off + RAIL_SLEEPER_HALF, off - RAIL_SLEEPER_HALF];
      const nearMinus = corner(-RAIL_SLEEPER_THICK_HALF, minus);
      const farPlus = corner(RAIL_SLEEPER_THICK_HALF, plus);
      sleepers.tri(corner(-RAIL_SLEEPER_THICK_HALF, plus), nearMinus, farPlus, [z, z, z]);
      sleepers.tri(nearMinus, corner(RAIL_SLEEPER_THICK_HALF, minus), farPlus, [z, z, z]);
    }
  }
}

/**
 * 接続点で 3 本以上の高架の線路がつながるとき（分岐）、その線路の床版の範囲を返す。
 * 線路どうしが重なる所に壁高欄を置くと列車の通り道をふさぐため、この範囲には置かない（§9.4）。
 * @param connected 接続点につながるエッジ
 * @param layoutEdges レイアウトエッジ
 * @param selfId 除くエッジ（壁高欄を作る線路自身）
 * @returns 壁高欄を置かない床版（分岐でなければ空）
 */
export function railBranchDecks(
  connected: readonly MapEdge[],
  layoutEdges: ReadonlyMap<string, LayoutEdge>,
  selfId?: string,
): DeckArea[] {
  const rails = connected.filter((e) => isRailEdge(e) && (e.elevationMode === 'viaduct' || e.elevationMode === 'ramp'));
  if (rails.length < 3) return [];
  return rails.flatMap((e) => {
    const layoutEdge = layoutEdges.get(e.id);
    if (!layoutEdge || e.id === selfId) return [];
    return [{ pts: layoutEdge.base, halfWidth: computeRailBallastHalfWidth(e.roadProfile) }];
  });
}

/**
 * 高架・ランプの床版・壁高欄・橋脚・スロープスカートを出力する
 * @param edge エッジ
 * @param halfWidth 半幅
 * @param pts 細分化済み中心線
 * @param zAt 標高取得関数
 * @param groundAt 地面標高取得関数
 * @param groundRoads 地上道路参照一覧
 * @param sinks 出力先シンク
 * @param openings 壁高欄を置かない床版（線路の分岐でつながる相手）
 * @param stations 駅のホームの範囲（壁高欄も門型架線柱も置かない）
 * @param decks 高速道路の線の ID → 床版（上段の橋脚が下段をよける）
 */
export function emitElevatedOrRampStructures(
  edge: MapEdge,
  halfWidth: number,
  pts: Vec2[],
  zAt: (p: Vec2, i: number) => number,
  groundAt: (p: Vec2) => number,
  groundRoads: GroundRoadRef[],
  sinks: Sinks,
  openings: readonly DeckArea[] = [],
  stations: readonly DeckArea[] = [],
  decks?: ReadonlyMap<string, DeckRef>,
): void {
  const { viaductVerts, viaductBarriers, viaductDecks, viaductPillars } = sinks;
  const deckCount = viaductDecks.length;
  emitViaductDeckAndBarriers(pts, halfWidth, zAt, viaductVerts, viaductBarriers, viaductDecks, [
    ...openings,
    ...stations,
  ]);
  if (isRailEdge(edge)) {
    for (const deck of viaductDecks.slice(deckCount)) {
      deck.rail = true;
      if (stations.length > 0) deck.portalGaps = stations;
    }
  }
  const isRamp = edge.elevationMode === 'ramp';
  if (isRamp) emitRampSkirts(pts, halfWidth, zAt, groundAt, viaductVerts, viaductBarriers);
  const minClearance = isRamp ? RAMP_PILLAR_MIN_CLEARANCE : undefined;
  const others = decks?.has(edge.id) ? [...decks].filter(([id]) => id !== edge.id).map(([, deck]) => deck) : [];
  emitViaductPillars(pts, zAt, groundAt, groundRoads, viaductVerts, viaductPillars, minClearance, (site) =>
    planPortalLegs(site, groundRoads, others),
  );
}

/**
 * 鉄道エッジ（線路と駅）の道床・高架床版・枕木・車線数に応じたレール群を生成する
 * @param edge 鉄道エッジ
 * @param fallbackZ 地形が無い場合の地面の標高
 * @param pts 細分化済み中心線
 * @param cum 累積弧長配列
 * @param centerZs 中心線各点の標高
 * @param zAtSurface 表面標高取得関数
 * @param terrain 地形参照
 * @param groundRoads 地上道路参照一覧
 * @param sinks 出力先シンク
 * @param openings 壁高欄を置かない床版（分岐でつながる線路）
 * @param stations 駅のホームの範囲
 */
export function buildRailEdgeRibbons(
  edge: MapEdge,
  fallbackZ: number,
  pts: Vec2[],
  cum: number[],
  centerZs: number[],
  zAtSurface: (p: Vec2, i: number) => number,
  terrain: TerrainRef,
  groundRoads: GroundRoadRef[],
  sinks: Sinks,
  openings: readonly DeckArea[],
  stations: readonly DeckArea[] = [],
): void {
  const zAt = edge.elevationMode === 'ground' ? (_p: Vec2, i: number): number => centerZs[i] : zAtSurface;
  const railBallastHalf = computeRailBallastHalfWidth(edge.roadProfile);
  const bedStart = sinks.road.data.length;
  sinks.road.ribbon(pts, -railBallastHalf, railBallastHalf, ROAD_SURFACE_OFFSET, zAt);
  sinks.railBedRanges.push([bedStart, sinks.road.data.length]);
  if (edge.elevationMode === 'ground' && terrain.surface) {
    for (const offset of [railBallastHalf, -railBallastHalf]) {
      emitEdgeOuterGapWalls(sinks.retainingWalls, terrain.surface, pts, zAt, offset, ROAD_SURFACE_OFFSET);
    }
  }
  if (edge.elevationMode === 'viaduct' || edge.elevationMode === 'ramp') {
    emitElevatedOrRampStructures(
      edge,
      railBallastHalf,
      pts,
      zAt,
      (p) => footingZ(terrain, p[0], p[1], fallbackZ),
      groundRoads,
      sinks,
      openings,
      stations,
    );
  }
  const trackOffsets = railTrackOffsets(ROAD_LANE_COUNT[edge.roadProfile]);
  emitSleepers(pts, cum[cum.length - 1], centerZs, trackOffsets, sinks.railSleepers);
  for (const rail of trackOffsets.flatMap((off) => [off - RAIL_GAUGE_HALF, off + RAIL_GAUGE_HALF])) {
    sinks.railTracks.ribbon(pts, rail - RAIL_HALF_WIDTH, rail + RAIL_HALF_WIDTH, LINE_SURFACE_OFFSET, zAt);
  }
}

/**
 * 鉄道のみ接続するノード（接続・分岐点）の隣接アーム間で道床・高架床版・壁高欄の隙間を埋める。
 * @param ln レイアウトノード
 * @param node 対象ノード
 * @param armEdges 接続する鉄道エッジ一覧
 * @param edgeMap エッジ ID → エッジ
 * @param layoutEdges レイアウトエッジ
 * @param terrain 地形参照
 * @param sinks メッシュ出力先
 */
export function emitRailNodeJoint(
  ln: LayoutNode,
  node: MapNode,
  armEdges: MapEdge[],
  edgeMap: Map<string, MapEdge>,
  layoutEdges: Map<string, LayoutEdge>,
  terrain: TerrainRef,
  sinks: Sinks,
): void {
  const n = ln.arms.length;
  if (n < 2) return;
  const center: Vec2 = [node.x, node.y];
  const isViaductJunc = isElevatedJunction(armEdges);
  const z = junctionSurfaceZ(armEdges, terrain, center, node.z);
  const openings = railBranchDecks(armEdges, layoutEdges);

  for (let i = 0; i < n; i++) {
    emitRailArmGapCap(ln.arms[i], ln.arms[(i + 1) % n], center, z, isViaductJunc, edgeMap, sinks, openings);
  }
}

/**
 * 隣接する 2 本の鉄道アーム端部の隙間を埋める道床三角形・高架床版底面・壁高欄を出力する。
 * @param a アーム A
 * @param b アーム B（反時計回り側）
 * @param center ノード中心座標
 * @param z 路面標高
 * @param isViaductJunc 高架ノードか否か
 * @param edgeMap エッジ辞書
 * @param sinks メッシュ出力先
 * @param openings 壁高欄を置かない床版（分岐でつながる線路）
 */
function emitRailArmGapCap(
  a: LayoutNode['arms'][number],
  b: LayoutNode['arms'][number],
  center: Vec2,
  z: number,
  isViaductJunc: boolean,
  edgeMap: Map<string, MapEdge>,
  sinks: Sinks,
  openings: readonly DeckArea[],
): void {
  const edgeA = edgeMap.get(a.edgeId);
  const edgeB = edgeMap.get(b.edgeId);
  if (!edgeA || !edgeB) return;
  const hwA = computeRailBallastHalfWidth(edgeA.roadProfile);
  const hwB = computeRailBallastHalfWidth(edgeB.roadProfile);
  const pA: Vec2 = [center[0] - a.dir[1] * hwA, center[1] + a.dir[0] * hwA];
  const pB: Vec2 = [center[0] + b.dir[1] * hwB, center[1] - b.dir[0] * hwB];
  if (Math.hypot(pB[0] - pA[0], pB[1] - pA[1]) < 0.05) return;

  const surfaceZ = z + ROAD_SURFACE_OFFSET;
  sinks.road.tri(center, pA, pB, [surfaceZ, surfaceZ, surfaceZ]);
  sinks.railBedRanges.push([sinks.road.data.length - 9, sinks.road.data.length]);
  if (!isViaductJunc) return;

  const botZ = z - VIADUCT_DECK_THICKNESS;
  sinks.viaductVerts.push(center[0], botZ, center[1], pB[0], botZ, pB[1], pA[0], botZ, pA[1]);
  emitViaductCornerBarrier([pA, pB], () => z, sinks.viaductVerts, sinks.viaductBarriers, openings);
}
