/**
 * 接続点で分かれた 2 本の線を 1 本にまとめる（map_architecture_and_editor のハサミ・結合）
 */
import type { MapEdge, MapNode } from '../schema/mapSchema';
import { type Vec2, evaluateEdgeCenterline, polylineLength } from './centerline';
import { nearestPointOnEdge } from './graphNormalize';

/** ノードとエッジ */
interface Graph {
  nodes: MapNode[];
  edges: MapEdge[];
}

/** 結合できない理由（`kind` = 線の種類が違う、`loop` = 結合すると輪になる） */
export type MergeBlock = 'kind' | 'loop';

/** 接続点につながる 2 本の線 */
export interface MergePair {
  edges: [MapEdge, MapEdge];
  /** 結合できない理由（結合できるなら undefined） */
  block?: MergeBlock;
  /** 太さや高さなどの設定が違うか */
  differs: boolean;
}

/** 結合した線にそのまま引き継ぐ設定 */
const SETTING_KEYS = [
  'roadProfile',
  'elevationMode',
  'viaductHeightMeters',
  'deckProfile',
  'soundWall',
  'deckLights',
  'roadClass',
  'interchangeName',
  'customHeightMeters',
  'riverWidthMeters',
  'stationName',
  'stationForm',
  'medianStyle',
  'sidewalkLeft',
  'sidewalkRight',
] as const satisfies ReadonlyArray<keyof MapEdge>;

/** 分ける前の形に戻せたとみなす誤差 [m]（まっすぐな線の途中とみなす誤差は、その 10 分の 1） */
const SHAPE_TOLERANCE = 0.5;

/**
 * 線のもう一方の端
 * @param edge 線
 * @param nodeId 片方の端
 * @returns もう一方の端のノード ID
 */
function farEnd(edge: MapEdge, nodeId: string): string {
  return edge.from === nodeId ? edge.to : edge.from;
}

/**
 * 接続点につながる線がちょうど 2 本のとき、その組を返す
 * @param edges エッジ
 * @param nodeId 接続点
 * @returns 2 本の線（2 本でなければ null）
 */
export function findMergePair(edges: readonly MapEdge[], nodeId: string): MergePair | null {
  const connected = edges.filter((e) => e.from === nodeId || e.to === nodeId);
  if (connected.length !== 2 || connected.some((e) => e.from === e.to)) return null;
  const [a, b] = connected;
  const differs = SETTING_KEYS.some((key) => a[key] !== b[key]);
  if (a.kind !== b.kind) return { edges: [a, b], block: 'kind', differs };
  if (farEnd(a, nodeId) === farEnd(b, nodeId)) return { edges: [a, b], block: 'loop', differs };
  return { edges: [a, b], differs };
}

/**
 * 線の長さ
 * @param edge 線
 * @param nodeById ノード辞書
 * @returns 長さ [m]
 */
function edgeLength(edge: MapEdge, nodeById: ReadonlyMap<string, MapNode>): number {
  const [a, b] = [nodeById.get(edge.from), nodeById.get(edge.to)];
  return a && b ? polylineLength(evaluateEdgeCenterline(edge, a, b)) : 0;
}

/**
 * 1 点の制御点を持つ曲線を途中で分けたものなら、分ける前の制御点を求める
 * @param start 始点
 * @param c1 前半の制御点
 * @param mid 分けた位置
 * @param c2 後半の制御点
 * @param end 終点
 * @returns 分ける前の制御点（1 つの曲線を分けたものでなければ null）
 */
function originalControl(start: Vec2, c1: Vec2, mid: Vec2, c2: Vec2, end: Vec2): Vec2 | null {
  const t = Math.hypot(mid[0] - c1[0], mid[1] - c1[1]) / Math.hypot(c2[0] - c1[0], c2[1] - c1[1]);
  if (!(t > 0.01 && t < 0.99)) return null;
  const fromStart: Vec2 = [start[0] + (c1[0] - start[0]) / t, start[1] + (c1[1] - start[1]) / t];
  const fromEnd: Vec2 = [end[0] + (c2[0] - end[0]) / (1 - t), end[1] + (c2[1] - end[1]) / (1 - t)];
  const gap = Math.hypot(fromStart[0] - fromEnd[0], fromStart[1] - fromEnd[1]);
  return gap < SHAPE_TOLERANCE ? fromStart : null;
}

/**
 * 結合した線の制御点を、接続点のいちばん近くを通る形に決める
 * @param merged 制御点の無い、結合後の線
 * @param ends 始点と終点
 * @param mid 接続点
 * @param before 接続点より前の制御点
 * @param after 接続点より後の制御点
 * @returns 制御点
 */
function mergedControls(
  merged: MapEdge,
  ends: [MapNode, MapNode],
  mid: Vec2,
  before: Vec2[],
  after: Vec2[],
): MapEdge['controlPoints'] {
  const [start, end] = ends;
  const isSingleCurve = merged.geometryType === 'spline' && before.length === 1 && after.length === 1;
  const original = isSingleCurve ? originalControl([start.x, start.y], before[0], mid, after[0], [end.x, end.y]) : null;
  if (original) return [original];
  const [plain, bent] = [
    [...before, ...after],
    [...before, mid, ...after],
  ].map((controlPoints) => ({
    controlPoints,
    distance: nearestPointOnEdge({ ...merged, controlPoints }, start, end, mid).distance,
  }));
  return plain.distance < Math.max(SHAPE_TOLERANCE / 10, bent.distance) ? plain.controlPoints : bent.controlPoints;
}

/**
 * 接続点でつながる 2 本の線を 1 本にまとめ、接続点を消す。
 * 設定が同じなら先にある線、違えば長い方の線の ID・向き・設定を引き継ぐ。
 * @param graph ノードとエッジ
 * @param nodeId 接続点
 * @returns 結合後のノード・エッジと、結合した線の ID（結合できなければ null）
 */
export function mergeEdgesAtNode(graph: Graph, nodeId: string): (Graph & { edgeId: string }) | null {
  const pair = findMergePair(graph.edges, nodeId);
  if (!pair || pair.block) return null;
  const nodeById = new Map(graph.nodes.map((n) => [n.id, n]));
  const [first, second] = pair.edges;
  const isSecondBase = pair.differs && edgeLength(second, nodeById) > edgeLength(first, nodeById);
  const [base, other] = isSecondBase ? [second, first] : [first, second];
  const isForward = base.to === nodeId;
  const ids = isForward ? [base.from, farEnd(other, nodeId)] : [farEnd(other, nodeId), base.to];
  const [start, mid, end] = [ids[0], nodeId, ids[1]].map((id) => nodeById.get(id));
  if (!start || !mid || !end) return null;
  // 相手の線の制御点を、引き継ぐ線の向きにそろえる
  const isAligned = isForward ? other.from === nodeId : other.to === nodeId;
  const others = isAligned ? other.controlPoints : [...other.controlPoints].reverse();
  const [before, after] = isForward ? [base.controlPoints, others] : [others, base.controlPoints];
  const isCurve = [base, other].some((e) => e.geometryType === 'spline' && e.controlPoints.length > 0);
  const merged: MapEdge = { ...base, from: start.id, to: end.id, geometryType: isCurve ? 'spline' : 'line' };
  merged.controlPoints = mergedControls(merged, [start, end], [mid.x, mid.y], before, after);
  return {
    nodes: graph.nodes.filter((n) => n.id !== nodeId),
    edges: graph.edges.filter((e) => e !== other).map((e) => (e === base ? merged : e)),
    edgeId: base.id,
  };
}
