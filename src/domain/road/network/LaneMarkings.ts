/**
 * 車線・中央線・停止線の手前の実線
 */
import { isRailEdge } from '../../rail/railEdge';
import type { MapEdge, MapNode } from '../../schema/mapSchema';
import { busStopCurbStrips, busStopMarkingShape, overlapsBusStopDiamond, planEdgeBusStopSlots } from '../busStops';
import { type Vec2, offsetPolyline, polylineLength, trimPolyline } from '../centerline';
import { type ExpresswayEnd, isExpressway, planCurveZebra, planExpresswayMarkings } from '../expressway';
import { SIDEWALK_WIDTH_METERS } from '../profiles';
import { isOneway, laneDashOffsets } from '../roadLanes';
import type { LayoutNode } from '../roadLayout';
import { type EdgeEndContext, type EdgeMarkingMeshes, emitEdgeMarkings, planEdgeMarkings } from '../roadMarkings';
import { isSignalizedJunction } from '../trafficSignals';
import { cumulativeLengths, projectCenterlineZ, sliceByDistance } from './CenterlineProfile';
import { isElevatedJunction } from './EdgeElevation';
import { LINE_SURFACE_OFFSET, MEDIAN_PROFILES, type Sinks, TriangleSink } from './NetworkTypes';

/** 横断歩道中心・停止線の口元からの距離（§5） */
export const CROSSWALK_FROM_MOUTH = 2.0;

export const STOP_LINE_FROM_CROSSWALK = 3.2;

/** 横断歩道・停止線を置くのに必要なトリム後の残り長（m） */
export const MIN_MARKED_LENGTH = 8;

/** 横断歩道・停止線を置く端で、車線破線・進路実線を始める距離（停止線位置, 口元から 5.2m） */
export const DASH_SETBACK_FROM_MOUTH = CROSSWALK_FROM_MOUTH + STOP_LINE_FROM_CROSSWALK;

/** 停止線手前で車線境界を実線にする区間長（m） */
const SOLID_APPROACH_METERS = 3.0;

/** 車線の破線の [1 本の長さ, 始点の間隔]（m。3m 塗り / 3m 空白） */
const STREET_DASH = [3, 6] as const;

/** 高速道路の車線の破線（8m 塗り / 12m 空白。road_geometry_and_junction §9.7） */
export const EXPRESSWAY_DASH = [8, 20] as const;

/** 実線の中央線の横の範囲（m。一般道は 1 本、高速道路は二重線） */
const SINGLE_CENTER_LINE: ReadonlyArray<readonly [number, number]> = [[-0.1, 0.1]];
const DOUBLE_CENTER_LINE: ReadonlyArray<readonly [number, number]> = [
  [-0.35, -0.15],
  [0.15, 0.35],
];

/** 1 本の道路で路面表示を描く長さの上限（m。実際のマップの最長の道路は約 2.2km） */
const MARKED_LENGTH_MAX = 6000;

/**
 * 破線（実距離基準）。オフセット後の線に沿って弧長で切り出す
 * @param sink 出力先
 * @param pts 中心線
 * @param off 線の中心オフセット
 * @param halfW 線の半幅
 * @param z 位置 → 路面標高
 * @param dash [1 本の長さ, 始点の間隔]
 */
function addDashedLine(
  sink: TriangleSink,
  pts: Vec2[],
  off: number,
  halfW: number,
  z: (p: Vec2) => number,
  dash: readonly [number, number],
): void {
  const line = offsetPolyline(pts, off);
  const cum = cumulativeLengths(line);
  const len = Math.min(MARKED_LENGTH_MAX, cum[cum.length - 1]);
  for (let s = 0; s + 0.05 < len; s += dash[1]) {
    sink.ribbon(sliceByDistance(line, cum, s, Math.min(len, s + dash[0])), -halfW, halfW, LINE_SURFACE_OFFSET, z);
  }
}

/**
 * 1 本の線（オフセット位置）に対して停止線手前 3m の実線と以降の破線を出力する
 * @param sinks 出力先シンク
 * @param solidSegments 停止線手前実線区間列
 * @param dashPts 破線区間ポリライン
 * @param offset 中心線からの横オフセット (m)
 * @param halfWidth 線幅の半分 (m)
 * @param nearestZ 最近傍標高取得関数
 * @param dash 破線の [1 本の長さ, 始点の間隔]
 */
function emitSolidAndDashedLine(
  sinks: Sinks,
  solidSegments: Vec2[][],
  dashPts: Vec2[] | null,
  offset: number,
  halfWidth: number,
  nearestZ: (p: Vec2) => number,
  dash: readonly [number, number] = STREET_DASH,
): void {
  for (const seg of solidSegments) {
    sinks.lines.ribbon(seg, offset - halfWidth, offset + halfWidth, LINE_SURFACE_OFFSET, nearestZ);
  }
  if (dashPts) addDashedLine(sinks.lines, dashPts, offset, halfWidth, nearestZ, dash);
}

/**
 * 道路の中央線と車線境界線（停止線〜横断歩道間は非描画、停止線手前 3m は実線、4 車線中央線は実線）を出力する
 * @param edge 道路エッジ
 * @param pts 細分化済み中心線
 * @param len 中心線全長 (m)
 * @param dashSetback 始点・終点のセットバック距離 (m)
 * @param nearestZ 最近傍標高取得関数
 * @param sinks 出力先シンク
 */
export function emitLaneAndCenterMarkings(
  edge: MapEdge,
  pts: Vec2[],
  len: number,
  dashSetback: [number, number],
  nearestZ: (p: Vec2) => number,
  sinks: Sinks,
): void {
  if (edge.roadProfile === 'R1_1L') return;
  if (len - dashSetback[0] - dashSetback[1] < 1) return;
  const laneOffsets = laneDashOffsets(edge.roadProfile);
  const solidSegments = buildApproachSolidSegments(pts, len, dashSetback);
  const dashTrim0 = dashSetback[0] > 0 ? dashSetback[0] + SOLID_APPROACH_METERS : 0;
  const dashTrim1 = dashSetback[1] > 0 ? dashSetback[1] + SOLID_APPROACH_METERS : 0;
  const dashPts = len - dashTrim0 - dashTrim1 >= 1 ? trimPolyline(pts, dashTrim0, dashTrim1) : null;

  // 車線破線は車線の境界に引く（npc_vehicle_ai_spec.md §7.1。6 車線は片側 2 本）
  const dash = isExpressway(edge) ? EXPRESSWAY_DASH : STREET_DASH;
  if (hasDashedCenter(edge, laneOffsets.length)) {
    emitSolidAndDashedLine(sinks, solidSegments, dashPts, 0, 0.1, nearestZ, dash);
  }
  const centerPts = trimPolyline(pts, dashSetback[0], dashSetback[1]);
  for (const [o0, o1] of solidCenterLines(edge, laneOffsets.length)) {
    sinks.lines.ribbon(centerPts, o0, o1, LINE_SURFACE_OFFSET, nearestZ);
  }
  for (const d of laneOffsets) {
    emitSolidAndDashedLine(sinks, solidSegments, dashPts, d, 0.08, nearestZ, dash);
    emitSolidAndDashedLine(sinks, solidSegments, dashPts, -d, 0.08, nearestZ, dash);
  }
}

/**
 * 白い実線の中央線の横の範囲（片側 2 車線の道路だけ。中央分離帯があれば引かない）
 * @param edge 道路エッジ
 * @param boundaries 片側の車線の境界の数
 * @returns 横の範囲
 */
function solidCenterLines(edge: MapEdge, boundaries: number): ReadonlyArray<readonly [number, number]> {
  if (boundaries !== 1 || MEDIAN_PROFILES.has(edge.roadProfile)) return [];
  return isExpressway(edge) ? DOUBLE_CENTER_LINE : SINGLE_CENTER_LINE;
}

/**
 * 白い破線の中央線を引く道路か（対面通行の高速道路の出入口の黄色の中央線は planExpresswayMarkings が引く）
 * @param edge 道路エッジ
 * @param boundaries 片側の車線の境界の数
 * @returns 引くなら true
 */
function hasDashedCenter(edge: MapEdge, boundaries: number): boolean {
  if (isExpressway(edge)) return isOneway(edge);
  return boundaries !== 1 && !MEDIAN_PROFILES.has(edge.roadProfile);
}

/**
 * 高速道路の線に、専用の標示を出す（road_geometry_and_junction §9.7）
 * @param edge 高速道路の線
 * @param pts 細分化済み中心線
 * @param centerZs 中心線各点の標高
 * @param ends 始点側・終点側の端の情報
 * @param out 出力先
 */
export function buildExpresswayMarkings(
  edge: MapEdge,
  pts: Vec2[],
  centerZs: number[],
  ends: [ExpresswayEnd, ExpresswayEnd],
  out: EdgeMarkingMeshes,
): void {
  const plan = planExpresswayMarkings(edge, Math.min(MARKED_LENGTH_MAX, polylineLength(pts)), ends);
  plan.shapes.push(...planCurveZebra(edge, pts));
  emitEdgeMarkings(plan, pts, (p) => projectCenterlineZ(pts, centerZs, p), undefined, out);
}

/**
 * 停止線手前 3m の実線区間ポリライン列を切り出す（両端のセットバックの間は 1m 以上あること）
 * @param pts 中心線ポリライン
 * @param len 全長 (m)
 * @param dashSetback 始点・終点のセットバック距離 (m)
 * @returns 実線区間のポリライン配列
 */
function buildApproachSolidSegments(pts: Vec2[], len: number, dashSetback: [number, number]): Vec2[][] {
  const segs: Vec2[][] = [];
  if (dashSetback[0] > 0) {
    const e0 = Math.min(len - dashSetback[1], dashSetback[0] + SOLID_APPROACH_METERS);
    segs.push(trimPolyline(pts, dashSetback[0], len - e0));
  }
  if (dashSetback[1] > 0) {
    const s1 = Math.max(dashSetback[0] + SOLID_APPROACH_METERS, len - dashSetback[1] - SOLID_APPROACH_METERS);
    const e1 = len - dashSetback[1];
    if (e1 - s1 >= 0.5) segs.push(trimPolyline(pts, s1, dashSetback[1]));
  }
  return segs;
}

/**
 * 路面標示の計画に渡す端の情報（visual_update_daytime_tokyo_spec §4.2）
 * @param ln 端のレイアウトノード
 * @param node 端のノード
 * @param setback 口元から停止線までの距離（横断歩道・停止線が無い端は 0）
 * @param edgeMap エッジ辞書
 * @returns 端の情報
 */
export function edgeEndContext(
  ln: LayoutNode | undefined,
  node: MapNode,
  setback: number,
  edgeMap: Map<string, MapEdge>,
): EdgeEndContext {
  return {
    hasStopLine: setback > 0,
    stopLineFromMouth: setback,
    crosswalkFromMouth: CROSSWALK_FROM_MOUTH,
    signalized: ln ? isSignalizedJunction(node, ln, edgeMap) : false,
    isJunction: ln?.kind === 'junction',
  };
}

/**
 * 地上の道路エッジに、東京らしい路面標示・色付き層・中央分離帯の植栽を出す（visual_update_daytime_tokyo_spec §4）
 * @param edge エッジ
 * @param pts 細分化済み中心線
 * @param centerZs 中心線各点の標高
 * @param ends 始点側・終点側の端の情報
 * @param out 出力先
 */
export function buildEdgeMarkings(
  edge: MapEdge,
  pts: Vec2[],
  centerZs: number[],
  ends: [EdgeEndContext, EdgeEndContext],
  out: EdgeMarkingMeshes,
): void {
  if (isRailEdge(edge) || isExpressway(edge) || edge.elevationMode !== 'ground') return;
  const length = Math.min(MARKED_LENGTH_MAX, polylineLength(pts));
  if (length < 1) return;
  const sidewalkWidths: [number, number] = [
    SIDEWALK_WIDTH_METERS[edge.sidewalkLeft],
    SIDEWALK_WIDTH_METERS[edge.sidewalkRight],
  ];
  const plan = planEdgeMarkings({
    edgeId: edge.id,
    profile: edge.roadProfile,
    length,
    onewayDirection: edge.onewayDirection,
    medianStyle: edge.medianStyle,
    ground: true,
    sidewalkWidths,
    ends,
  });
  const busStopSlots = planEdgeBusStopSlots(
    edge.id,
    edge.roadProfile,
    length,
    true,
    edge.onewayDirection,
    sidewalkWidths,
    pts,
  );
  // 信号アリのひし形標示とバス停が重複する場合はバス停を優先してひし形を除外する
  plan.shapes = plan.shapes.filter((s) => !overlapsBusStopDiamond(s, busStopSlots));
  for (const slot of busStopSlots) {
    plan.shapes.push(busStopMarkingShape(slot));
    plan.strips.push(...busStopCurbStrips(slot));
  }
  emitEdgeMarkings(plan, pts, (p) => projectCenterlineZ(pts, centerZs, p), undefined, out);
}

/**
 * 横断歩道・停止線を置く種類のノードか
 * @param ln レイアウトノード
 * @param node ノード
 * @returns 置く種類なら true
 */
export function hasCrosswalks(ln: LayoutNode, node: MapNode): boolean {
  if (node.override === 'no_crosswalk') return false;
  return ln.kind === 'junction' || ln.kind === 'pedestrian_crossing';
}

/**
 * 端の車線破線を口元からどれだけ後退させるか（横断歩道を置く端のみ）
 * @param ln 端のレイアウトノード
 * @param node 端のノード
 * @param edgesByNode ノードID → 接続エッジ配列
 * @returns 後退量（m）
 */
export function dashSetbackAt(ln: LayoutNode | undefined, node: MapNode, edgesByNode: Map<string, MapEdge[]>): number {
  if (!ln || !hasCrosswalks(ln, node)) return 0;
  return isElevatedJunction(edgesByNode.get(node.id) ?? []) ? 0 : DASH_SETBACK_FROM_MOUTH;
}
