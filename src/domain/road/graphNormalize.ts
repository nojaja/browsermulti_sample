import type { MapEdge, MapNode } from '../schema/mapSchema';
import { adaptiveBezierParams, quadraticBezierPoint, type Vec2 } from './centerline';

/** ノード無しで交差する 2 エッジ */
export interface EdgeCrossing {
  edgeA: string;
  edgeB: string;
  point: Vec2;
  /** 分割位置のパラメータ（spline は t、折れ線は「区間番号 + 区間内比率」） */
  paramA: number;
  paramB: number;
}

export interface CrossingOptions {
  /** 指定時はこれらのエッジが関わる交差だけを対象にする */
  edgeIds?: string[];
  /** 指定時は samePlane の代わりにこの条件で交差ペアを絞り込む */
  pairFilter?: (a: MapEdge, b: MapEdge) => boolean;
}

/** 端点からこの距離以内の交点は「接続」とみなし対象外（m） */
const ENDPOINT_TOLERANCE = 1;
/** 同一エッジ組の交点をまとめる距離（m） */
const DUPLICATE_TOLERANCE = 1;
const MAX_SPLITS = 1000;

interface ParamPoint {
  p: Vec2;
  param: number;
}

interface SampledEdge {
  e: MapEdge;
  a: MapNode;
  b: MapNode;
  pts: ParamPoint[];
  box: [number, number, number, number];
}

/**
 * 分割用の生形状サンプル（角丸め前の折れ線、spline は t 付きの適応分割）
 * @param edge エッジ
 * @param a 始点ノード
 * @param b 終点ノード
 * @returns パラメータ付きの点列
 */
function rawSamples(edge: MapEdge, a: MapNode, b: MapNode): ParamPoint[] {
  const pa: Vec2 = [a.x, a.y];
  const pb: Vec2 = [b.x, b.y];
  const controlPoints = edge.controlPoints ?? [];
  if (edge.geometryType === 'spline' && controlPoints.length > 0) {
    const c: Vec2 = [controlPoints[0][0], controlPoints[0][1]];
    return adaptiveBezierParams(pa, c, pb).map((t) => ({ p: quadraticBezierPoint(pa, c, pb, t), param: t }));
  }
  const raw: Vec2[] = [pa, ...controlPoints.map((p): Vec2 => [p[0], p[1]]), pb];
  return raw.map((p, i) => ({ p, param: i }));
}

/**
 * 同一平面にある（交差点を作れる）2 エッジか。高架と地上などの立体交差は対象外
 * @param a エッジ A
 * @param b エッジ B
 * @returns 同一平面なら true
 */
function samePlane(a: MapEdge, b: MapEdge): boolean {
  if (a.kind !== b.kind || a.elevationMode !== b.elevationMode) return false;
  if (a.elevationMode === 'custom') return Math.abs((a.customHeightMeters ?? 0) - (b.customHeightMeters ?? 0)) < 0.5;
  return true;
}

/**
 * エッジを分割用にサンプルし外接矩形を付ける
 * @param nodes ノード
 * @param edges エッジ
 * @returns サンプル済みエッジ
 */
function sampleEdges(nodes: MapNode[], edges: MapEdge[]): SampledEdge[] {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const out: SampledEdge[] = [];
  for (const e of edges) {
    const a = nodeMap.get(e.from);
    const b = nodeMap.get(e.to);
    if (!a || !b || e.from === e.to) continue;
    const pts = rawSamples(e, a, b);
    const xs = pts.map((q) => q.p[0]);
    const ys = pts.map((q) => q.p[1]);
    out.push({ e, a, b, pts, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] });
  }
  return out;
}

/**
 * 2 エッジを交差判定の対象にするか
 * @param A エッジ A
 * @param B エッジ B
 * @param only 対象エッジの絞り込み
 * @param pairFilter ペア絞り込み条件（省略時は samePlane）
 * @returns 判定対象なら true
 */
function isCandidatePair(
  A: SampledEdge,
  B: SampledEdge,
  only: Set<string> | null,
  pairFilter?: (a: MapEdge, b: MapEdge) => boolean,
): boolean {
  if (only && !only.has(A.e.id) && !only.has(B.e.id)) return false;
  if (pairFilter ? !pairFilter(A.e, B.e) : !samePlane(A.e, B.e)) return false;
  return !(A.box[0] > B.box[2] || B.box[0] > A.box[2] || A.box[1] > B.box[3] || B.box[1] > A.box[3]);
}

/**
 * 線分 p→p+r と q→q+v の交点パラメータ
 * @param p 線分 1 の始点
 * @param r 線分 1 の方向ベクトル
 * @param q 線分 2 の始点
 * @param v 線分 2 の方向ベクトル
 * @returns 両線分上の比率 t, u（交差しなければ null）
 */
function segmentHit(p: Vec2, r: Vec2, q: Vec2, v: Vec2): { t: number; u: number } | null {
  const den = r[0] * v[1] - r[1] * v[0];
  if (Math.abs(den) < 1e-9) return null;
  const t = ((q[0] - p[0]) * v[1] - (q[1] - p[1]) * v[0]) / den;
  const u = ((q[0] - p[0]) * r[1] - (q[1] - p[1]) * r[0]) / den;
  return t < 0 || t > 1 || u < 0 || u > 1 ? null : { t, u };
}

/**
 * 2 エッジ間のノード無し交点を列挙する
 * @param A エッジ A
 * @param B エッジ B
 * @returns 交点一覧
 */
function crossingsBetween(A: SampledEdge, B: SampledEdge): EdgeCrossing[] {
  const ends = [A.a, A.b, B.a, B.b];
  const found: EdgeCrossing[] = [];
  for (let s = 0; s < A.pts.length - 1; s++) {
    const p = A.pts[s].p;
    const r: Vec2 = [A.pts[s + 1].p[0] - p[0], A.pts[s + 1].p[1] - p[1]];
    for (let k = 0; k < B.pts.length - 1; k++) {
      const q = B.pts[k].p;
      const hit = segmentHit(p, r, q, [B.pts[k + 1].p[0] - q[0], B.pts[k + 1].p[1] - q[1]]);
      if (!hit) continue;
      const point: Vec2 = [p[0] + r[0] * hit.t, p[1] + r[1] * hit.t];
      const nearEnd = ends.some((n) => Math.hypot(n.x - point[0], n.y - point[1]) < ENDPOINT_TOLERANCE);
      const dup = found.some((f) => Math.hypot(f.point[0] - point[0], f.point[1] - point[1]) < DUPLICATE_TOLERANCE);
      if (nearEnd || dup) continue;
      found.push({
        edgeA: A.e.id,
        edgeB: B.e.id,
        point,
        paramA: A.pts[s].param + (A.pts[s + 1].param - A.pts[s].param) * hit.t,
        paramB: B.pts[k].param + (B.pts[k + 1].param - B.pts[k].param) * hit.u,
      });
    }
  }
  return found;
}

/**
 * 同一平面でノード無しに交差するエッジ組を列挙する（road_geometry_and_junction_spec §7）
 * @param nodes ノード
 * @param edges エッジ
 * @param options 対象エッジの絞り込み
 * @returns 交差一覧
 */
export function findEdgeCrossings(nodes: MapNode[], edges: MapEdge[], options: CrossingOptions = {}): EdgeCrossing[] {
  const only = options.edgeIds ? new Set(options.edgeIds) : null;
  const items = sampleEdges(nodes, edges);
  const out: EdgeCrossing[] = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      if (isCandidatePair(items[i], items[j], only, options.pairFilter))
        out.push(...crossingsBetween(items[i], items[j]));
    }
  }
  return out;
}

/**
 * 既存 ID と重複しない ID
 * @param base 基準 ID
 * @param used 使用済み ID
 * @param firstPlain 基準 ID が未使用ならそのまま使うか（false なら常に連番を付ける）
 * @returns 一意な ID
 */
function uniqueId(base: string, used: Set<string>, firstPlain: boolean): string {
  if (firstPlain && !used.has(base)) return base;
  for (let n = 1; ; n++) {
    const id = firstPlain ? `${base}_${n}` : `${base}${n}`;
    if (!used.has(id)) return id;
  }
}

/**
 * エッジをパラメータ位置で 2 本に分割する（前半は元 ID を保持）
 * spline は de Casteljau 法で制御点を求め直し、折れ線は制御点を前後に振り分ける。
 * @param edge 分割するエッジ
 * @param a 始点ノード
 * @param b 終点ノード
 * @param param 分割位置のパラメータ
 * @param mid 挿入ノード
 * @param secondId 後半エッジの ID
 * @returns 前半・後半のエッジ
 */
function splitEdge(
  edge: MapEdge,
  a: MapNode,
  b: MapNode,
  param: number,
  mid: MapNode,
  secondId: string,
): [MapEdge, MapEdge] {
  if (edge.geometryType === 'spline' && edge.controlPoints.length === 1) {
    const [cx, cy] = edge.controlPoints[0];
    const t = Math.min(1, Math.max(0, param));
    const c1: [number, number] = [a.x + (cx - a.x) * t, a.y + (cy - a.y) * t];
    const c2: [number, number] = [cx + (b.x - cx) * t, cy + (b.y - cy) * t];
    return [
      { ...edge, to: mid.id, controlPoints: [c1] },
      { ...edge, id: secondId, from: mid.id, controlPoints: [c2] },
    ];
  }
  const k = Math.max(0, Math.min(edge.controlPoints.length, Math.round(param * edge.controlPoints.length)));
  const splitIndex = edge.geometryType === 'spline' ? k : Math.floor(param);
  return [
    {
      ...edge,
      to: mid.id,
      controlPoints: edge.controlPoints.slice(0, splitIndex).map((p): [number, number] => [p[0], p[1]]),
    },
    {
      ...edge,
      id: secondId,
      from: mid.id,
      controlPoints: edge.controlPoints.slice(splitIndex).map((p): [number, number] => [p[0], p[1]]),
    },
  ];
}

/**
 * 分割パラメータからエッジ上の z を線形補間する
 * @param edge エッジ
 * @param a 始点ノード
 * @param b 終点ノード
 * @param param 分割位置のパラメータ
 * @returns 標高
 */
function zAt(edge: MapEdge, a: MapNode, b: MapNode, param: number): number {
  const isSpline = edge.geometryType === 'spline' && edge.controlPoints.length > 0;
  const frac = isSpline ? param : param / (edge.controlPoints.length + 1);
  return a.z + (b.z - a.z) * Math.min(1, Math.max(0, frac));
}

interface SplitState {
  nodes: MapNode[];
  edges: MapEdge[];
  usedNodeIds: Set<string>;
  usedEdgeIds: Set<string>;
  only: Set<string> | null;
}

/**
 * 1 つの交点にノードを挿入し両エッジを分割する
 * @param state 分割中のグラフ（破壊的に更新）
 * @param x 交点
 * @returns 挿入ノード ID（分割できなければ null）
 */
function applyCrossing(state: SplitState, x: EdgeCrossing): string | null {
  const nodeMap = new Map(state.nodes.map((n) => [n.id, n]));
  const targets = [
    { edge: state.edges.find((e) => e.id === x.edgeA), param: x.paramA },
    { edge: state.edges.find((e) => e.id === x.edgeB), param: x.paramB },
  ].map((t) => ({ ...t, a: t.edge && nodeMap.get(t.edge.from), b: t.edge && nodeMap.get(t.edge.to) }));
  const [ta] = targets;
  if (targets.some((t) => !t.edge || !t.a || !t.b) || !ta.edge || !ta.a || !ta.b) return null;

  const mid: MapNode = {
    id: uniqueId(`${x.edgeA}_x_${x.edgeB}`, state.usedNodeIds, true),
    x: x.point[0],
    y: x.point[1],
    z: zAt(ta.edge, ta.a, ta.b, x.paramA),
  };
  state.usedNodeIds.add(mid.id);
  state.nodes.push(mid);
  for (const t of targets) {
    if (!t.edge || !t.a || !t.b) continue;
    const secondId = uniqueId(`${t.edge.id}_p`, state.usedEdgeIds, false);
    state.usedEdgeIds.add(secondId);
    state.edges.splice(state.edges.indexOf(t.edge), 1, ...splitEdge(t.edge, t.a, t.b, t.param, mid, secondId));
    if (state.only?.has(t.edge.id)) state.only.add(secondId);
  }
  return mid.id;
}

/**
 * 交点にノードを挿入して両エッジを分割する（交差がなくなるまで繰り返す）
 * @param graph ノードとエッジ
 * @param graph.nodes ノード
 * @param graph.edges エッジ
 * @param options 対象エッジの絞り込み（分割後の片割れも対象に含め続ける）
 * @returns 分割後のノード・エッジと挿入ノード ID
 */
export function splitEdgesAtCrossings(
  graph: { nodes: MapNode[]; edges: MapEdge[] },
  options: CrossingOptions = {},
): { nodes: MapNode[]; edges: MapEdge[]; insertedNodeIds: string[] } {
  const state: SplitState = {
    nodes: [...graph.nodes],
    edges: [...graph.edges],
    usedNodeIds: new Set(graph.nodes.map((n) => n.id)),
    usedEdgeIds: new Set(graph.edges.map((e) => e.id)),
    only: options.edgeIds ? new Set(options.edgeIds) : null,
  };
  const insertedNodeIds: string[] = [];
  for (let iter = 0; iter < MAX_SPLITS; iter++) {
    const xs = findEdgeCrossings(state.nodes, state.edges, state.only ? { edgeIds: [...state.only] } : {});
    const inserted = xs.length > 0 ? applyCrossing(state, xs[0]) : null;
    if (!inserted) break;
    insertedNodeIds.push(inserted);
  }
  return { nodes: state.nodes, edges: state.edges, insertedNodeIds };
}

/** エッジ上の最近点 */
export interface EdgePointHit {
  point: Vec2;
  /** 分割位置のパラメータ（spline は t、折れ線は「区間番号 + 区間内比率」） */
  param: number;
  distance: number;
}

/**
 * 点に最も近いエッジ上の点（角丸め前の生形状で判定）
 * @param edge エッジ
 * @param a 始点ノード
 * @param b 終点ノード
 * @param p 対象点
 * @returns 最近点・パラメータ・距離
 */
export function nearestPointOnEdge(edge: MapEdge, a: MapNode, b: MapNode, p: Vec2): EdgePointHit {
  const pts = rawSamples(edge, a, b);
  let best: EdgePointHit = {
    point: pts[0].p,
    param: pts[0].param,
    distance: Math.hypot(p[0] - pts[0].p[0], p[1] - pts[0].p[1]),
  };
  for (let i = 1; i < pts.length; i++) {
    const s = pts[i - 1];
    const e = pts[i];
    const vx = e.p[0] - s.p[0];
    const vy = e.p[1] - s.p[1];
    const lenSq = vx * vx + vy * vy;
    const u = lenSq > 1e-9 ? Math.max(0, Math.min(1, ((p[0] - s.p[0]) * vx + (p[1] - s.p[1]) * vy) / lenSq)) : 0;
    const q: Vec2 = [s.p[0] + vx * u, s.p[1] + vy * u];
    const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (d < best.distance) best = { point: q, param: s.param + (e.param - s.param) * u, distance: d };
  }
  return best;
}

/**
 * エッジ上の点（最近点へ射影）にノードを挿入して 2 本に分割する（前半は元 ID を保持）
 * @param graph ノードとエッジ
 * @param graph.nodes ノード
 * @param graph.edges エッジ
 * @param edgeId 分割するエッジ ID
 * @param point 分割したい位置（エッジ上の最近点へ射影する）
 * @param nodeId 挿入ノードの基準 ID（重複時は連番を付ける）
 * @returns 分割後のノード・エッジと挿入ノード ID（エッジが無い・端点に一致する場合は null）
 */
export function splitEdgeAtPoint(
  graph: { nodes: MapNode[]; edges: MapEdge[] },
  edgeId: string,
  point: Vec2,
  nodeId: string,
): { nodes: MapNode[]; edges: MapEdge[]; nodeId: string } | null {
  const target = graph.edges.find((e) => e.id === edgeId);
  const a = target && graph.nodes.find((n) => n.id === target.from);
  const b = target && graph.nodes.find((n) => n.id === target.to);
  if (!target || !a || !b) return null;
  const hit = nearestPointOnEdge(target, a, b, point);
  const nearEnd = [a, b].some((n) => Math.hypot(n.x - hit.point[0], n.y - hit.point[1]) <= ENDPOINT_TOLERANCE);
  if (nearEnd) return null;
  const mid: MapNode = {
    id: uniqueId(nodeId, new Set(graph.nodes.map((n) => n.id)), true),
    x: hit.point[0],
    y: hit.point[1],
    z: zAt(target, a, b, hit.param),
  };
  const secondId = uniqueId(`${target.id}_p`, new Set(graph.edges.map((e) => e.id)), false);
  const edges = [...graph.edges];
  edges.splice(edges.indexOf(target), 1, ...splitEdge(target, a, b, hit.param, mid, secondId));
  return { nodes: [...graph.nodes, mid], edges, nodeId: mid.id };
}
