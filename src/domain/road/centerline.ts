import type { MapEdge, MapNode } from '../schema/mapSchema';
import { roadHalfWidth } from './profiles';

/** 2D 座標 [x, y]（m） */
export type Vec2 = [number, number];

/** スプライン分割の最大区間長（m） */
const SPLINE_MAX_STEP = 2;
/** スプライン分割 1 区間あたりの最大接線変化（rad）。隣接区間の折れ角を 5° 以下に収めるため余裕を持たせる */
const SPLINE_MAX_TURN = (4 * Math.PI) / 180;
const SPLINE_MIN_SEGMENTS = 8;
const SPLINE_MAX_POINTS = 257;
/** 折れ点の角丸め半径の下限（m） */
const FILLET_MIN_RADIUS = 7;
/** 角丸め曲線 1 分割あたりの最大折れ角（rad） */
const FILLET_STEP_TURN = (5 * Math.PI) / 180;
/** 細分化で 1 本のポリラインへ足す点の目安の上限。極端に長い線は、この数に収まるように間隔を広げる */
const DENSIFY_MAX_STEPS = 512;
/** マイター結合の最大倍率 */
const MITER_LIMIT = 2;

/**
 * 2 点間距離
 * @param a 点 A
 * @param b 点 B
 * @returns 距離（m）
 */
function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

/**
 * 線形補間
 * @param a 始点
 * @param b 終点
 * @param t 比率
 * @returns 補間点
 */
export function lerp(a: Vec2, b: Vec2, t: number): Vec2 {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

/**
 * 2 次ベジェ曲線上の点
 * @param a 始点
 * @param c 制御点
 * @param b 終点
 * @param t パラメータ（0〜1）
 * @returns 曲線上の点
 */
export function quadraticBezierPoint(a: Vec2, c: Vec2, b: Vec2, t: number): Vec2 {
  const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
}

/**
 * 2 次ベジェ曲線の接線方向（rad）
 * @param a 始点
 * @param c 制御点
 * @param b 終点
 * @param t パラメータ
 * @returns 接線角度
 */
function quadraticBezierAngle(a: Vec2, c: Vec2, b: Vec2, t: number): number {
  const dx = 2 * (1 - t) * (c[0] - a[0]) + 2 * t * (b[0] - c[0]);
  const dy = 2 * (1 - t) * (c[1] - a[1]) + 2 * t * (b[1] - c[1]);
  return Math.atan2(dy, dx);
}

/**
 * 2 角度の差（0〜π）
 * @param a 角度 A（rad）
 * @param b 角度 B（rad）
 * @returns 差（rad）
 */
function angleGap(a: number, b: number): number {
  const d = Math.abs(a - b) % (Math.PI * 2);
  return Math.min(d, Math.PI * 2 - d);
}

/**
 * 区間の +n 側単位法線
 * @param p 始点
 * @param q 終点
 * @returns 法線（長さ 0 の区間は null）
 */
function segmentNormal(p: Vec2, q: Vec2): Vec2 | null {
  const l = dist(p, q);
  return l < 1e-9 ? null : [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
}

/**
 * 2 次ベジェを「区間長」と「接線変化」の上限を満たすよう適応分割したパラメータ列
 * @param a 始点
 * @param c 制御点
 * @param b 終点
 * @returns 昇順のパラメータ列（0 と 1 を含む）
 */
export function adaptiveBezierParams(a: Vec2, c: Vec2, b: Vec2): number[] {
  let ts = Array.from({ length: SPLINE_MIN_SEGMENTS + 1 }, (_, i) => i / SPLINE_MIN_SEGMENTS);
  for (let pass = 0; pass < 8 && ts.length < SPLINE_MAX_POINTS; pass++) {
    const next: number[] = [ts[0]];
    let changed = false;
    for (let i = 1; i < ts.length; i++) {
      const t0 = ts[i - 1];
      const t1 = ts[i];
      const tooLong = dist(quadraticBezierPoint(a, c, b, t0), quadraticBezierPoint(a, c, b, t1)) > SPLINE_MAX_STEP;
      const tooBent = angleGap(quadraticBezierAngle(a, c, b, t0), quadraticBezierAngle(a, c, b, t1)) > SPLINE_MAX_TURN;
      if ((tooLong || tooBent) && next.length + (ts.length - i) < SPLINE_MAX_POINTS) {
        next.push((t0 + t1) / 2);
        changed = true;
      }
      next.push(t1);
    }
    ts = next;
    if (!changed) break;
  }
  return ts;
}

/**
 * 2 点の中点
 * @param p 点 P
 * @param q 点 Q
 * @returns 中点
 */
function midpoint(p: Vec2, q: Vec2): Vec2 {
  return [(p[0] + q[0]) * 0.5, (p[1] + q[1]) * 0.5];
}

/** 線上のパラメータ付きの点 */
export interface ParamPoint {
  p: Vec2;
  param: number;
}

/**
 * 2 次 B-スプラインの区間列を評価する（制御点 1 点なら 2 次ベジェ）。描画と当たり判定・交差検出の単一ソース
 * @param a 始点
 * @param controls 制御点列（1 点以上）
 * @param b 終点
 * @returns 適応分割された中心線（param は「区間番号 + 区間内のベジェパラメータ」、区間数は制御点の数）
 */
export function sampleSpline(a: Vec2, controls: Array<[number, number]>, b: Vec2): ParamPoint[] {
  const pts: ParamPoint[] = [{ p: a, param: 0 }];
  for (let i = 0; i < controls.length; i++) {
    const c: Vec2 = [controls[i][0], controls[i][1]];
    const segStart = i === 0 ? a : midpoint([controls[i - 1][0], controls[i - 1][1]], c);
    const segEnd = i === controls.length - 1 ? b : midpoint(c, [controls[i + 1][0], controls[i + 1][1]]);
    const ts = adaptiveBezierParams(segStart, c, segEnd).slice(1);
    pts.push(...ts.map((t) => ({ p: quadraticBezierPoint(segStart, c, segEnd, t), param: i + t })));
  }
  return pts;
}

/**
 * エッジ中心線のポリラインを評価する（道路メッシュ・占有判定の単一ソース）
 * spline は 1 点なら 2 次ベジェ、2 点以上なら区分的 2 次ベジェスプライン、
 * 制御点付きの line は折れ点を角丸めする。
 * @param edge エッジ
 * @param from 始点ノード
 * @param to 終点ノード
 * @returns 始点→終点の中心線
 */
export function evaluateEdgeCenterline(edge: MapEdge, from: MapNode, to: MapNode): Vec2[] {
  const a: Vec2 = [from.x, from.y];
  const b: Vec2 = [to.x, to.y];
  if (edge.geometryType === 'spline' && edge.controlPoints.length > 0) {
    return sampleSpline(a, edge.controlPoints, b).map((q) => q.p);
  }
  const raw: Vec2[] = [a, ...edge.controlPoints.map((p): Vec2 => [p[0], p[1]]), b];
  if (raw.length <= 2) return raw;
  return filletPolyline(raw, Math.max(FILLET_MIN_RADIUS, roadHalfWidth(edge.roadProfile) + 1));
}

/**
 * ポリライン全長
 * @param pts ポリライン
 * @returns 弧長（m）
 */
export function polylineLength(pts: Vec2[]): number {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += dist(pts[i - 1], pts[i]);
  return total;
}

/**
 * 線に沿う向きと横の向きにずらした位置
 * @param at 線の上の位置と単位接線
 * @param at.point 位置
 * @param at.tangent 単位接線
 * @param along 線に沿う向きの距離 [m]
 * @param side 横（左が正）の距離 [m]
 * @returns ずらした位置
 */
export function shiftAlongTangent(at: { point: Vec2; tangent: Vec2 }, along: number, side: number): Vec2 {
  const { point, tangent } = at;
  return [point[0] + tangent[0] * along - tangent[1] * side, point[1] + tangent[1] * along + tangent[0] * side];
}

/**
 * 始点から弧長 s の位置と単位接線
 * @param pts ポリライン
 * @param s 弧長（範囲外はクランプ）
 * @returns 位置と単位接線
 */
export function pointAtDistance(pts: Vec2[], s: number): { point: Vec2; tangent: Vec2 } {
  if (pts.length === 0) return { point: [0, 0], tangent: [1, 0] };
  if (pts.length === 1) return { point: [pts[0][0], pts[0][1]], tangent: [1, 0] };
  let remain = Math.max(0, s);
  let lastTangent: Vec2 = [1, 0];
  for (let i = 1; i < pts.length; i++) {
    const seg = dist(pts[i - 1], pts[i]);
    if (seg < 1e-9) continue;
    lastTangent = [(pts[i][0] - pts[i - 1][0]) / seg, (pts[i][1] - pts[i - 1][1]) / seg];
    if (remain <= seg) return { point: lerp(pts[i - 1], pts[i], remain / seg), tangent: lastTangent };
    remain -= seg;
  }
  const last = pts[pts.length - 1];
  return { point: [last[0], last[1]], tangent: lastTangent };
}

/**
 * 両端を弧長で切り詰める（合計が全長の 98% を超える場合は比例縮小する）
 * @param pts ポリライン
 * @param startDist 始点側の切り詰め長
 * @param endDist 終点側の切り詰め長
 * @returns 切り詰め後のポリライン
 */
export function trimPolyline(pts: Vec2[], startDist: number, endDist: number): Vec2[] {
  const len = polylineLength(pts);
  let t0 = Math.max(0, startDist);
  let t1 = Math.max(0, endDist);
  if (t0 + t1 > len * 0.98) {
    const k = (len * 0.98) / (t0 + t1);
    t0 *= k;
    t1 *= k;
  }
  return slicePolyline(pts, t0, len - t1);
}

/**
 * 弧長 from から to までを取り出す
 * @param pts ポリライン
 * @param from 取り出す範囲の始まり（m）
 * @param to 取り出す範囲の終わり（m）
 * @returns 取り出したポリライン
 */
export function slicePolyline(pts: Vec2[], from: number, to: number): Vec2[] {
  const out: Vec2[] = [pointAtDistance(pts, from).point];
  let acc = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    acc += dist(pts[i - 1], pts[i]);
    if (acc > from + 1e-6 && acc < to - 1e-6) out.push([pts[i][0], pts[i][1]]);
  }
  out.push(pointAtDistance(pts, to).point);
  return out;
}

/**
 * マイター結合で左右へオフセットする（正は +n = (-dy, dx) 側）
 * @param pts ポリライン
 * @param d オフセット量（m）
 * @returns オフセット後のポリライン
 */
export function offsetPolyline(pts: Vec2[], d: number): Vec2[] {
  const n = pts.length;
  const out: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const n1 = i > 0 ? segmentNormal(pts[i - 1], pts[i]) : null;
    const n2 = i < n - 1 ? segmentNormal(pts[i], pts[i + 1]) : null;
    const a = n1 ?? n2 ?? [0, 0];
    const b = n2 ?? n1 ?? [0, 0];
    let mx = a[0] + b[0];
    let my = a[1] + b[1];
    const ml = Math.hypot(mx, my) || 1;
    mx /= ml;
    my /= ml;
    const k = Math.min(MITER_LIMIT, 1 / Math.max(1 / MITER_LIMIT, mx * a[0] + my * a[1]));
    out.push([pts[i][0] + mx * d * k, pts[i][1] + my * d * k]);
  }
  return out;
}

/**
 * 折れ点を 2 次ベジェで丸める
 * @param pts ポリライン
 * @param radius 丸め半径（隣接区間長の 1/2 が上限）
 * @returns 角丸め後のポリライン
 */
export function filletPolyline(pts: Vec2[], radius: number): Vec2[] {
  const raw = pts.filter((p, i) => i === 0 || dist(pts[i - 1], p) > 1e-6);
  if (raw.length <= 2) return raw.map((p): Vec2 => [p[0], p[1]]);
  const out: Vec2[] = [[raw[0][0], raw[0][1]]];
  for (let i = 1; i < raw.length - 1; i++) {
    const p = raw[i];
    const a = raw[i - 1];
    const b = raw[i + 1];
    const la = dist(p, a);
    const lb = dist(p, b);
    const turn = angleGap(Math.atan2(p[1] - a[1], p[0] - a[0]), Math.atan2(b[1] - p[1], b[0] - p[0]));
    if (turn < 1e-3) {
      out.push([p[0], p[1]]);
      continue;
    }
    const rr = Math.min(radius, la / 2, lb / 2);
    const p0 = lerp(p, a, rr / la);
    const p1 = lerp(p, b, rr / lb);
    const steps = Math.max(2, Math.ceil(turn / FILLET_STEP_TURN));
    for (let k = 0; k <= steps; k++) out.push(quadraticBezierPoint(p0, p, p1, k / steps));
  }
  const last = raw[raw.length - 1];
  out.push([last[0], last[1]]);
  return out.filter((p, i) => i === 0 || dist(out[i - 1], p) > 1e-6);
}

/**
 * 区間長が maxStep 以下になるよう細分化する
 * （全長が maxStep の DENSIFY_MAX_STEPS 倍を超える線では、点が増えすぎないように間隔を広げる）
 * @param pts ポリライン
 * @param maxStep 最大区間長（m）
 * @returns 細分化後のポリライン
 */
export function densifyPolyline(pts: Vec2[], maxStep: number): Vec2[] {
  if (pts.length < 2) return pts.map((p): Vec2 => [p[0], p[1]]);
  const out: Vec2[] = [[pts[0][0], pts[0][1]]];
  const step = Math.max(maxStep, polylineLength(pts) / DENSIFY_MAX_STEPS);
  for (let i = 1; i < pts.length; i++) {
    const steps = Math.max(1, Math.ceil(dist(pts[i - 1], pts[i]) / step));
    for (let k = 1; k <= steps; k++) out.push(lerp(pts[i - 1], pts[i], k / steps));
  }
  return out;
}

/**
 * 2 直線 p + s·u と q + r·v の交点パラメータ
 * @param p 直線 1 の通過点
 * @param u 直線 1 の方向
 * @param q 直線 2 の通過点
 * @param v 直線 2 の方向
 * @returns パラメータ s, r（平行なら null）
 */
export function intersectLines(p: Vec2, u: Vec2, q: Vec2, v: Vec2): { s: number; r: number } | null {
  const den = u[0] * v[1] - u[1] * v[0];
  if (Math.abs(den) < 1e-6) return null;
  const wx = q[0] - p[0];
  const wy = q[1] - p[1];
  return { s: (wx * v[1] - wy * v[0]) / den, r: (wx * u[1] - wy * u[0]) / den };
}
