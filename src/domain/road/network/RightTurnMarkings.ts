/**
 * 交差点中央の右折サポート標示（白抜きひし形・右折誘導破線・先端の右折待機停止線）
 */
import type { MapEdge, MapNode } from '../../schema/mapSchema';
import type { Vec2 } from '../centerline';
import { DECAL_SURFACE_OFFSET } from '../roadDecals';
import { laneBoundaries, laneDashOffsets } from '../roadLanes';
import type { LayoutArm, LayoutNode } from '../roadLayout';
import { isSignalizedJunction } from '../trafficSignals';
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
/** 右折誘導破線を描画する最小弧長 [m] */
const MIN_GUIDE_ARC_LENGTH = 2.5;
/** 右折誘導破線の口元からの開始オフセット（交差点内側へ）[m] */
const GUIDE_START_INSET = 0.4;
/** 右折先の角度許容幅（-90° ± 45°）[rad] */
const RIGHT_TURN_ANGLE_TOLERANCE = Math.PI / 4;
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

/**
 * 角度を (-π, π] へ正規化する
 * @param a 角度 [rad]
 * @returns 正規化済み角度
 */
function normalizeAngle(a: number): number {
  let v = a;
  while (v <= -Math.PI) v += Math.PI * 2;
  while (v > Math.PI) v -= Math.PI * 2;
  return v;
}

/**
 * 2 本の半直線 p0 + u*d0 と p1 + v*d1 の交点を求める（平行・遠すぎる場合は null）
 * @param p0 始点 0
 * @param d0 方向 0
 * @param p1 始点 1
 * @param d1 方向 1
 * @param maxDist 最大距離
 * @returns 交点または null
 */
function intersectLines(p0: Vec2, d0: Vec2, p1: Vec2, d1: Vec2, maxDist: number): Vec2 | null {
  const det = d0[0] * d1[1] - d0[1] * d1[0];
  if (Math.abs(det) < 1e-4) return null;
  const rx = p1[0] - p0[0];
  const ry = p1[1] - p0[1];
  const u = (rx * d1[1] - ry * d1[0]) / det;
  if (u <= 0.2 || u > maxDist) return null;
  return [p0[0] + d0[0] * u, p0[1] + d0[1] * u];
}

/**
 * 2 次ベジェ曲線上の点
 * @param p0 始点
 * @param p1 制御点
 * @param p2 終点
 * @param t パラメータ (0..1)
 * @returns 座標
 */
function quadBezier(p0: Vec2, p1: Vec2, p2: Vec2, t: number): Vec2 {
  const u = 1 - t;
  return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]];
}

/**
 * 1 本の線分に沿った矩形（4 頂点）を作る
 * @param a 始点
 * @param b 終点
 * @param halfW 半幅
 * @returns 4 頂点（長さ 0 の場合は null）
 */
function segmentQuad(a: Vec2, b: Vec2, halfW: number): Vec2[] | null {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  if (len < 1e-4) return null;
  const nx = (-dy / len) * halfW;
  const ny = (dx / len) * halfW;
  return [
    [a[0] - nx, a[1] - ny],
    [b[0] - nx, b[1] - ny],
    [b[0] + nx, b[1] + ny],
    [a[0] + nx, a[1] + ny],
  ];
}

/**
 * 枝が地上道路かつ進入可能か判定する
 * @param edge エッジ
 * @param nodeId 交差点ノード ID
 * @returns 進入可能なら true
 */
function canEnterFromArm(edge: MapEdge | undefined, nodeId: string): edge is MapEdge {
  if (!edge || edge.kind !== 'road' || edge.elevationMode !== 'ground') return false;
  if (edge.roadProfile !== 'R1_1L') return true;
  const dirFrom = edge.onewayDirection === 'backward' ? edge.to : edge.from;
  return dirFrom !== nodeId;
}

/**
 * 枝が地上道路かつ流出可能か判定する
 * @param edge エッジ
 * @param nodeId 交差点ノード ID
 * @returns 流出可能なら true
 */
function canExitToArm(edge: MapEdge | undefined, nodeId: string): edge is MapEdge {
  if (!edge || edge.kind !== 'road' || edge.elevationMode !== 'ground') return false;
  if (edge.roadProfile !== 'R1_1L') return true;
  const dirFrom = edge.onewayDirection === 'backward' ? edge.to : edge.from;
  return dirFrom === nodeId;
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
    if (!canExitToArm(edgeMap.get(cand.edgeId), nodeId)) continue;
    const delta = normalizeAngle(cand.angle - inArm.angle);
    const err = Math.abs(normalizeAngle(delta + Math.PI / 2));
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
 * 2 次ベジェ曲線の 0..tEnd 区間を破線矩形列へ展開する
 * @param p0 始点
 * @param p1 制御点
 * @param p2 終点
 * @param tEnd 終了パラメータ
 * @returns 破線の四角形列
 */
function sampleDashedCurve(p0: Vec2, p1: Vec2, p2: Vec2, tEnd: number): Vec2[][] {
  const pts: Vec2[] = [];
  const cum: number[] = [0];
  for (let i = 0; i <= CURVE_SAMPLES; i++) {
    const pt = quadBezier(p0, p1, p2, (tEnd * i) / CURVE_SAMPLES);
    if (i > 0) cum.push(cum[i - 1] + Math.hypot(pt[0] - pts[i - 1][0], pt[1] - pts[i - 1][1]));
    pts.push(pt);
  }
  const total = cum[cum.length - 1];
  const period = GUIDE_DASH_LENGTH + GUIDE_GAP_LENGTH;
  const out: Vec2[][] = [];
  for (let s0 = 0; s0 + 0.35 < total; s0 += period) {
    const s1 = Math.min(total, s0 + GUIDE_DASH_LENGTH);
    const a = pointOnSamples(pts, cum, s0);
    const b = pointOnSamples(pts, cum, s1);
    const q = segmentQuad(a, b, GUIDE_LINE_HALF_WIDTH);
    if (q) out.push(q);
  }
  return out;
}

/**
 * サンプルポリライン上の弧長 s の点を線形補間で返す
 * @param pts 点列
 * @param cum 累積弧長
 * @param s 弧長
 * @returns 座標
 */
function pointOnSamples(pts: readonly Vec2[], cum: readonly number[], s: number): Vec2 {
  for (let i = 1; i < cum.length; i++) {
    if (cum[i] >= s) {
      const span = cum[i] - cum[i - 1];
      const r = span > 1e-6 ? (s - cum[i - 1]) / span : 0;
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * r, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * r];
    }
  }
  return pts[pts.length - 1];
}

/**
 * 2 点の中点を返す
 * @param a 点 A
 * @param b 点 B
 * @returns 中点
 */
function midpoint(a: Vec2, b: Vec2): Vec2 {
  return [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5];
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
  const tIn: Vec2 = [Math.cos(inArm.angle), Math.sin(inArm.angle)];
  const nIn: Vec2 = [-tIn[1], tIn[0]];
  const dIn: Vec2 = [-tIn[0], -tIn[1]];
  const tOut: Vec2 = [Math.cos(rightArm.angle), Math.sin(rightArm.angle)];
  const nOut: Vec2 = [-tOut[1], tOut[0]];
  const dOutBack: Vec2 = [-tOut[0], -tOut[1]];

  const [inInner, inOuter] = innermostLaneOffsets(inEdge, inArm);
  const [outInner, outOuter] = innermostLaneOffsets(rightEdge, rightArm);

  const sInner: Vec2 = [
    inArm.mouth[0] + dIn[0] * GUIDE_START_INSET + nIn[0] * inInner,
    inArm.mouth[1] + dIn[1] * GUIDE_START_INSET + nIn[1] * inInner,
  ];
  const sOuter: Vec2 = [
    inArm.mouth[0] + dIn[0] * GUIDE_START_INSET + nIn[0] * inOuter,
    inArm.mouth[1] + dIn[1] * GUIDE_START_INSET + nIn[1] * inOuter,
  ];
  // 左側通行のため流出先は -nOut 側
  const eInner: Vec2 = [rightArm.mouth[0] - nOut[0] * outInner, rightArm.mouth[1] - nOut[1] * outInner];
  const eOuter: Vec2 = [rightArm.mouth[0] - nOut[0] * outOuter, rightArm.mouth[1] - nOut[1] * outOuter];

  const maxCtrl = Math.max(inArm.trim, rightArm.trim) * 2.2;
  const cInner = intersectLines(sInner, dIn, eInner, dOutBack, maxCtrl) ?? midpoint(sInner, eInner);
  const cOuter = intersectLines(sOuter, dIn, eOuter, dOutBack, maxCtrl) ?? midpoint(sOuter, eOuter);

  const clearR = diamondR + 1.8;
  let tStop = 0.44;
  for (let step = 0; step < 12; step++) {
    const pIn = quadBezier(sInner, cInner, eInner, tStop);
    const pOut = quadBezier(sOuter, cOuter, eOuter, tStop);
    const mid: Vec2 = [(pIn[0] + pOut[0]) * 0.5, (pIn[1] + pOut[1]) * 0.5];
    const distIn = Math.hypot(pIn[0] - center[0], pIn[1] - center[1]);
    const distMid = Math.hypot(mid[0] - center[0], mid[1] - center[1]);
    if (distIn >= clearR && distMid >= clearR) break;
    tStop -= 0.03;
  }
  if (tStop < 0.22) return null;

  const stopIn = quadBezier(sInner, cInner, eInner, tStop);
  const stopOut = quadBezier(sOuter, cOuter, eOuter, tStop);
  if (Math.hypot(stopIn[0] - sInner[0], stopIn[1] - sInner[1]) < MIN_GUIDE_ARC_LENGTH) return null;

  const stopLineQuad = segmentQuad(stopIn, stopOut, RIGHT_TURN_STOP_THICKNESS * 0.5);
  if (!stopLineQuad) return null;

  return {
    armEdgeId: inArm.edgeId,
    targetEdgeId: rightArm.edgeId,
    dashQuads: [
      ...sampleDashedCurve(sInner, cInner, eInner, tStop),
      ...sampleDashedCurve(sOuter, cOuter, eOuter, tStop),
    ],
    stopLineQuad,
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
    if (!canEnterFromArm(inEdge, nodeId)) continue;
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
  if (!Number.isFinite(minMouthDist) || minMouthDist < 6) return null;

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
function pushWhiteQuad(quad: readonly Vec2[], jz: (p: Vec2) => number, out: number[]): void {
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
