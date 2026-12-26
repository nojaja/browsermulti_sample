/**
 * 交差点中央の右折サポート標示（白抜きひし形・右折誘導破線・先端の右折待機停止線）
 */
import type { MapEdge, MapNode } from '../../schema/mapSchema';
import { intersectLines, lerp, quadraticBezierPoint, shiftAlongTangent, type Vec2 } from '../centerline';
import { DECAL_SURFACE_OFFSET } from '../roadDecals';
import { laneBoundaries, laneDashOffsets } from '../roadLanes';
import type { LayoutArm, LayoutNode } from '../roadLayout';
import { isSignalizedJunction } from '../trafficSignals';
import { cumulativeLengths } from './CenterlineProfile';
import { armAngleDiff } from './JunctionLevel';
import { hasCrosswalks } from './LaneMarkings';

/** 中央ひし形の外半径の下限・上限 [m] */
const DIAMOND_MIN_RADIUS = 1.8;
const DIAMOND_MAX_RADIUS = 2.8;
/** 中央ひし形の外半径の口元距離に対する比率 */
const DIAMOND_RADIUS_RATIO = 0.22;
/** 中央ひし形の線幅 [m] */
const DIAMOND_STROKE_WIDTH = 0.3;
/** 右折誘導破線の塗り長・空白長・線幅 [m] */
const GUIDE_DASH_LENGTH = 1.2;
const GUIDE_GAP_LENGTH = 1.0;
const GUIDE_LINE_HALF_WIDTH = 0.11;
/** 右折待機停止線の進行方向の厚み [m]（通常の停止線と同じ 0.45m） */
const RIGHT_TURN_STOP_THICKNESS = 0.45;
/** 線の終わりの短い破線を省く長さ [m] */
const MIN_GUIDE_DASH_LENGTH = 0.35;
/** 右折誘導破線を描画する最小弧長 [m] */
const MIN_GUIDE_ARC_LENGTH = 2.5;
/** 右折誘導破線の口元からの開始オフセット（交差点内側へ）[m] */
const GUIDE_START_INSET = 0.4;
/** 右折先の角度許容幅（-90° ± 45°）[rad] */
const RIGHT_TURN_ANGLE_TOLERANCE = Math.PI / 4;
/** 誘導破線の終わり（右折待機停止線）の曲線上の位置。中央のひし形から離れるまで、この刻みで手前へ戻す */
const STOP_PARAM_MAX = 0.44;
const STOP_PARAM_MIN = 0.22;
const STOP_PARAM_STEP = 0.03;
/** 右折待機停止線と中央ひし形の外半径との間隔 [m] */
const STOP_DIAMOND_GAP = 1.8;
/** 曲線サンプリング分割数 */
const CURVE_SAMPLES = 24;

/** 1 枝分の右折誘導標示計画 */
export interface RightTurnGuidePlan {
  armEdgeId: string;
  targetEdgeId: string;
  dashQuads: Vec2[][];
  stopLineQuad: Vec2[];
}

/** 交差点 1 つ分の右折サポート標示計画 */
export interface RightTurnMarkingPlan {
  center: Vec2;
  diamondOuterRadius: number;
  diamondQuads: Vec2[][];
  guides: RightTurnGuidePlan[];
}

/** 右折誘導線 1 本の 2 次ベジェ曲線（始点・制御点・終点） */
type GuideCurve = [start: Vec2, control: Vec2, end: Vec2];

/**
 * 右折誘導線の上の点
 * @param curve 曲線
 * @param t パラメータ（0〜1）
 * @returns 座標
 */
function pointOnGuide(curve: GuideCurve, t: number): Vec2 {
  return quadraticBezierPoint(curve[0], curve[1], curve[2], t);
}

/**
 * 1 本の線分に沿った矩形（4 頂点）を作る
 * @param a 始点
 * @param b 終点（始点とは異なる点）
 * @param halfW 半幅
 * @returns 4 頂点
 */
export function segmentQuad(a: Vec2, b: Vec2, halfW: number): Vec2[] {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const nx = ((a[1] - b[1]) / len) * halfW;
  const ny = ((b[0] - a[0]) / len) * halfW;
  return [
    [a[0] - nx, a[1] - ny],
    [b[0] - nx, b[1] - ny],
    [b[0] + nx, b[1] + ny],
    [a[0] + nx, a[1] + ny],
  ];
}

/**
 * 地上道路の枝を、交差点へ入る向き・交差点から出る向きに通れるか（一方通行の向きを見る）
 * @param edge エッジ
 * @param nodeId 交差点ノード ID
 * @param isEntering 交差点へ入る向きなら true、出る向きなら false
 * @returns 通れるなら true
 */
function canPassArm(edge: MapEdge | undefined, nodeId: string, isEntering: boolean): edge is MapEdge {
  if (edge?.kind !== 'road' || edge.elevationMode !== 'ground') return false;
  if (edge.roadProfile !== 'R1_1L') return true;
  const startId = edge.onewayDirection === 'backward' ? edge.to : edge.from;
  return (startId !== nodeId) === isEntering;
}

/**
 * 左側通行の右折先となる相手枝を探す（arm.angle から -π/2 方向に最も近い枝）
 * @param inArm 進入枝
 * @param arms 全枝
 * @param nodeId 交差点ノード ID
 * @param edgeMap エッジ辞書
 * @returns 右折先の枝（無ければ null）
 */
function findRightTurnTargetArm(
  inArm: LayoutArm,
  arms: readonly LayoutArm[],
  nodeId: string,
  edgeMap: Map<string, MapEdge>,
): LayoutArm | null {
  let best: LayoutArm | null = null;
  let bestErr = RIGHT_TURN_ANGLE_TOLERANCE;
  for (const cand of arms) {
    if (cand.edgeId === inArm.edgeId) continue;
    if (!canPassArm(edgeMap.get(cand.edgeId), nodeId, false)) continue;
    const err = armAngleDiff(cand, { angle: inArm.angle - Math.PI / 2 });
    if (err <= bestErr) {
      bestErr = err;
      best = cand;
    }
  }
  return best;
}

/**
 * 最も中央寄りの車線の [内側オフセット, 外側オフセット] を返す
 * @param edge エッジ
 * @param arm 枝
 * @returns [内側, 外側]
 */
function innermostLaneOffsets(edge: MapEdge, arm: LayoutArm): [number, number] {
  if (edge.roadProfile === 'R1_1L') {
    const hw = Math.min(1.4, arm.halfWidth * 0.75);
    return [-hw, hw];
  }
  const b = laneBoundaries(edge.roadProfile);
  return [b[b.length - 1], b[b.length - 2]];
}

/**
 * 交差点中央の白抜きひし形（4 辺の四角形）を生成する
 * @param center 中心座標
 * @param outerR 外半径 [m]
 * @param baseAngle 基準角 [rad]
 * @returns 4 枚の四角形
 */
function buildCenterDiamondQuads(center: Vec2, outerR: number, baseAngle: number): Vec2[][] {
  const innerR = Math.max(0.3, outerR - DIAMOND_STROKE_WIDTH * Math.SQRT2);
  const outer: Vec2[] = [];
  const inner: Vec2[] = [];
  for (let k = 0; k < 4; k++) {
    const a = baseAngle + (k * Math.PI) / 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    outer.push([center[0] + c * outerR, center[1] + s * outerR]);
    inner.push([center[0] + c * innerR, center[1] + s * innerR]);
  }
  return [0, 1, 2, 3].map((k) => {
    const next = (k + 1) % 4;
    return [outer[k], outer[next], inner[next], inner[k]];
  });
}

/**
 * 点列に沿った弧長 s の点
 * @param pts 点列
 * @param cum 各点までの弧長
 * @param s 弧長（0〜全長）
 * @returns 座標
 */
function pointOnSamples(pts: readonly Vec2[], cum: readonly number[], s: number): Vec2 {
  const i = Math.max(
    1,
    cum.findIndex((c) => c >= s),
  );
  return lerp(pts[i - 1], pts[i], (s - cum[i - 1]) / (cum[i] - cum[i - 1]));
}

/**
 * 2 次ベジェ曲線の 0..tEnd 区間を破線矩形列へ展開する
 * @param curve 誘導線の曲線
 * @param tEnd 終了パラメータ
 * @returns 破線の四角形列
 */
function sampleDashedCurve(curve: GuideCurve, tEnd: number): Vec2[][] {
  const pts = Array.from({ length: CURVE_SAMPLES + 1 }, (_, i) => pointOnGuide(curve, (tEnd * i) / CURVE_SAMPLES));
  const cum = cumulativeLengths(pts);
  const total = cum[CURVE_SAMPLES];
  const out: Vec2[][] = [];
  for (let s = 0; s + MIN_GUIDE_DASH_LENGTH < total; s += GUIDE_DASH_LENGTH + GUIDE_GAP_LENGTH) {
    const from = pointOnSamples(pts, cum, s);
    const to = pointOnSamples(pts, cum, Math.min(total, s + GUIDE_DASH_LENGTH));
    out.push(segmentQuad(from, to, GUIDE_LINE_HALF_WIDTH));
  }
  return out;
}

/**
 * 進入車線の境界から右折先の車線の境界へ曲がる曲線（制御点は 2 本の境界の延長の交点。遠すぎれば始点と終点の中央）
 * @param inArm 進入枝
 * @param inOffset 進入側の境界の、枝の中心線からの距離 [m]
 * @param outArm 右折先の枝
 * @param outOffset 右折先の境界の、枝の中心線からの距離 [m]
 * @returns 曲線
 */
function guideCurve(inArm: LayoutArm, inOffset: number, outArm: LayoutArm, outOffset: number): GuideCurve {
  const inTangent: Vec2 = [Math.cos(inArm.angle), Math.sin(inArm.angle)];
  const outTangent: Vec2 = [Math.cos(outArm.angle), Math.sin(outArm.angle)];
  const start = shiftAlongTangent({ point: inArm.mouth, tangent: inTangent }, -GUIDE_START_INSET, inOffset);
  // 左側通行のため、流出先は枝の外向きに見て右側
  const end = shiftAlongTangent({ point: outArm.mouth, tangent: outTangent }, 0, -outOffset);
  const maxDist = Math.max(inArm.trim, outArm.trim) * 2.2;
  // 交差点の中へ向かう距離（枝の向きは外向きなので符号が逆）
  const ahead = -(intersectLines(start, inTangent, end, outTangent)?.s ?? 0);
  const control =
    ahead > 0.2 && ahead <= maxDist
      ? shiftAlongTangent({ point: start, tangent: inTangent }, -ahead, 0)
      : lerp(start, end, 0.5);
  return [start, control, end];
}

/**
 * 右折待機停止線の両端を求める（中央のひし形から離れるまで手前へ戻す）
 * @param inner 中央側の誘導線
 * @param outer 路肩側の誘導線
 * @param center 交差点中心
 * @param clearRadius 中心から離す距離 [m]
 * @returns 曲線上の位置と両端（離せる位置が無ければ null）
 */
function findRightTurnStop(
  inner: GuideCurve,
  outer: GuideCurve,
  center: Vec2,
  clearRadius: number,
): { t: number; from: Vec2; to: Vec2 } | null {
  for (let t = STOP_PARAM_MAX; t >= STOP_PARAM_MIN; t -= STOP_PARAM_STEP) {
    const from = pointOnGuide(inner, t);
    const to = pointOnGuide(outer, t);
    const isClear = [from, lerp(from, to, 0.5)].every(
      (p) => Math.hypot(p[0] - center[0], p[1] - center[1]) >= clearRadius,
    );
    if (isClear) return { t, from, to };
  }
  return null;
}

/**
 * 1 枝分の右折誘導破線（2 本）と先端の右折待機停止線を計画する
 * @param inArm 進入枝
 * @param rightArm 右折先の枝
 * @param inEdge 進入エッジ
 * @param rightEdge 右折先エッジ
 * @param center 交差点中心
 * @param diamondR 中央ひし形の外半径
 * @returns 右折誘導計画（収まらない場合は null）
 */
function planArmRightTurnGuide(
  inArm: LayoutArm,
  rightArm: LayoutArm,
  inEdge: MapEdge,
  rightEdge: MapEdge,
  center: Vec2,
  diamondR: number,
): RightTurnGuidePlan | null {
  const [inInner, inOuter] = innermostLaneOffsets(inEdge, inArm);
  const [outInner, outOuter] = innermostLaneOffsets(rightEdge, rightArm);
  const inner = guideCurve(inArm, inInner, rightArm, outInner);
  const outer = guideCurve(inArm, inOuter, rightArm, outOuter);
  const stop = findRightTurnStop(inner, outer, center, diamondR + STOP_DIAMOND_GAP);
  if (!stop || Math.hypot(stop.from[0] - inner[0][0], stop.from[1] - inner[0][1]) < MIN_GUIDE_ARC_LENGTH) return null;
  return {
    armEdgeId: inArm.edgeId,
    targetEdgeId: rightArm.edgeId,
    dashQuads: [...sampleDashedCurve(inner, stop.t), ...sampleDashedCurve(outer, stop.t)],
    stopLineQuad: segmentQuad(stop.from, stop.to, RIGHT_TURN_STOP_THICKNESS * 0.5),
  };
}

/**
 * 片側 2 車線以上の地上道路エッジか判定する
 * @param edge エッジ
 * @returns 多車線の地上道路なら true
 */
function isMultiLaneGroundEdge(edge: MapEdge | undefined): boolean {
  return edge?.kind === 'road' && edge.elevationMode === 'ground' && laneDashOffsets(edge.roadProfile).length > 0;
}

/**
 * 交差点の全進入枝について右折誘導標示計画を集める
 * @param ln レイアウトノード
 * @param nodeId 交差点ノード ID
 * @param edgeMap エッジ辞書
 * @param center 交差点中心
 * @param diamondR 中央ひし形の外半径
 * @returns ガイド計画一覧
 */
function collectRightTurnGuides(
  ln: LayoutNode,
  nodeId: string,
  edgeMap: Map<string, MapEdge>,
  center: Vec2,
  diamondR: number,
): RightTurnGuidePlan[] {
  const guides: RightTurnGuidePlan[] = [];
  for (const inArm of ln.arms) {
    const inEdge = edgeMap.get(inArm.edgeId);
    if (!canPassArm(inEdge, nodeId, true)) continue;
    const rightArm = findRightTurnTargetArm(inArm, ln.arms, nodeId, edgeMap);
    const rightEdge = rightArm ? edgeMap.get(rightArm.edgeId) : undefined;
    if (!rightArm || !rightEdge) continue;
    const guide = planArmRightTurnGuide(inArm, rightArm, inEdge, rightEdge, center, diamondR);
    if (guide) guides.push(guide);
  }
  return guides;
}

/**
 * 交差点 1 つ分の右折サポート標示（中央ひし形・右折誘導破線・右折待機停止線）を計画する
 * @param ln レイアウトノード
 * @param node ノード
 * @param edgeMap エッジ辞書
 * @returns 計画（対象外の交差点は null）
 */
export function planRightTurnMarkings(
  ln: LayoutNode,
  node: MapNode,
  edgeMap: Map<string, MapEdge>,
): RightTurnMarkingPlan | null {
  if (node.override === 'scramble' || !hasCrosswalks(ln, node)) return null;
  if (!isSignalizedJunction(node, ln, edgeMap)) return null;
  const multiLaneCount = ln.arms.filter((arm) => isMultiLaneGroundEdge(edgeMap.get(arm.edgeId))).length;
  if (multiLaneCount < 2) return null;

  const center: Vec2 = [node.x, node.y];
  const minMouthDist = ln.arms.reduce(
    (m, a) => Math.min(m, Math.hypot(a.mouth[0] - center[0], a.mouth[1] - center[1])),
    Infinity,
  );
  if (minMouthDist < 6) return null;

  const diamondOuterRadius = Math.max(
    DIAMOND_MIN_RADIUS,
    Math.min(DIAMOND_MAX_RADIUS, minMouthDist * DIAMOND_RADIUS_RATIO),
  );
  const widestArm = ln.arms.reduce((a, b) => (b.halfWidth > a.halfWidth ? b : a));
  const diamondQuads = buildCenterDiamondQuads(center, diamondOuterRadius, widestArm.angle);
  const guides = collectRightTurnGuides(ln, node.id, edgeMap, center, diamondOuterRadius);
  if (guides.length === 0) return null;
  return { center, diamondOuterRadius, diamondQuads, guides };
}

/**
 * 凸四角形 1 枚を三角形 2 枚として白い標示メッシュへ積む
 * @param quad 4 頂点
 * @param jz 位置 → 路面標高
 * @param out 出力先
 */
export function pushWhiteQuad(quad: readonly Vec2[], jz: (p: Vec2) => number, out: number[]): void {
  const [a, b, c, d] = quad;
  const za = jz(a) + DECAL_SURFACE_OFFSET;
  const zb = jz(b) + DECAL_SURFACE_OFFSET;
  const zc = jz(c) + DECAL_SURFACE_OFFSET;
  const zd = jz(d) + DECAL_SURFACE_OFFSET;
  out.push(a[0], za, a[1], b[0], zb, b[1], c[0], zc, c[1], a[0], za, a[1], c[0], zc, c[1], d[0], zd, d[1]);
}

/**
 * 交差点中央の右折サポート標示を白い標示メッシュへ出力する
 * @param ln レイアウトノード
 * @param node ノード
 * @param edgeMap エッジ辞書
 * @param jz 位置 → 交差点路面標高
 * @param outWhite 白い標示メッシュ出力先（sinks.markings.white）
 */
export function emitRightTurnMarkings(
  ln: LayoutNode,
  node: MapNode,
  edgeMap: Map<string, MapEdge>,
  jz: (p: Vec2) => number,
  outWhite: number[],
): void {
  const plan = planRightTurnMarkings(ln, node, edgeMap);
  if (!plan) return;
  for (const q of plan.diamondQuads) pushWhiteQuad(q, jz, outWhite);
  for (const g of plan.guides) {
    for (const q of g.dashQuads) pushWhiteQuad(q, jz, outWhite);
    pushWhiteQuad(g.stopLineQuad, jz, outWhite);
  }
}
