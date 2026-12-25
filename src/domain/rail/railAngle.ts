/**
 * 鉄道グラフの接続角度制限（急カーブ防止・Lint 検出）を行う純粋ドメインモジュール。
 */

import type { MapEdge, MapNode } from '../schema/mapSchema';
import { isRailEdge } from './railEdge';

/**
 * 鉄道エッジ同士の最小許容内角 [deg]。
 * 全長 20m 車両の走行および高架橋ジオメトリ破綻防止のため、120° 未満（折れ角 60° 超）を禁止する。
 */
export const RAIL_MIN_INTERIOR_ANGLE_DEG = 120;

/** 鉄道急カーブ警告 */
export interface RailAngleWarning {
  code: 'RAIL_SHARP_ANGLE';
  nodeId: string;
  edgeId: string;
  otherEdgeId: string;
  x: number;
  y: number;
  /** 2 本のエッジがなす内角 [deg]（0〜180） */
  angleDeg: number;
}

interface Dir2D {
  x: number;
  y: number;
}

/**
 * ノードからエッジ方向へ出るベクトルを返す。
 * @param node 基準ノード
 * @param edge 接続エッジ
 * @param nodeById ノード辞書
 * @returns 方向ベクトル（相手のノードが無ければ null）
 */
function outgoingRailDir(node: MapNode, edge: MapEdge, nodeById: ReadonlyMap<string, MapNode>): Dir2D | null {
  const fromNode = edge.from === node.id;
  const other = nodeById.get(fromNode ? edge.to : edge.from);
  if (!other) return null;

  const [tx, ty] = edge.controlPoints.at(fromNode ? 0 : -1) ?? [other.x, other.y];
  return { x: tx - node.x, y: ty - node.y };
}

/**
 * 2 つのベクトルがなす内角 [deg] を計算する。
 * @param a ベクトル A
 * @param b ベクトル B
 * @returns 内角（0〜180°。長さ 0 のベクトルは向きが無いため 180°）
 */
function interiorAngleDeg(a: Dir2D, b: Dir2D): number {
  const [dot, cross] = [a.x * b.x + a.y * b.y, a.x * b.y - a.y * b.x];
  if (dot === 0 && cross === 0) return 180;
  return (Math.abs(Math.atan2(cross, dot)) * 180) / Math.PI;
}

/**
 * 単一ノードに接続する鉄道エッジ対の角度違反を列挙する。
 * @param node 対象ノード
 * @param edges 全エッジ
 * @param nodeById ノード辞書
 * @returns 警告一覧（違反が無ければ空配列）
 */
function warningsAtNode(
  node: MapNode,
  edges: readonly MapEdge[],
  nodeById: ReadonlyMap<string, MapNode>,
): RailAngleWarning[] {
  const dirs = edges
    .filter((e) => isRailEdge(e) && (e.from === node.id || e.to === node.id))
    .map((edge) => ({ edge, dir: outgoingRailDir(node, edge, nodeById) }))
    .filter((item): item is { edge: MapEdge; dir: Dir2D } => item.dir !== null);

  return dirs
    .flatMap((a, i) => dirs.slice(i + 1).map((b) => ({ a, b, angleDeg: interiorAngleDeg(a.dir, b.dir) })))
    .filter(({ angleDeg }) => angleDeg < RAIL_MIN_INTERIOR_ANGLE_DEG)
    .map(({ a, b, angleDeg }) => ({
      code: 'RAIL_SHARP_ANGLE',
      nodeId: node.id,
      edgeId: a.edge.id,
      otherEdgeId: b.edge.id,
      x: node.x,
      y: node.y,
      angleDeg,
    }));
}

/**
 * グラフ全体から鉄道の角度制限違反（内角 120° 未満）を検出する。
 * @param nodes ノード配列
 * @param edges エッジ配列
 * @returns 鉄道急カーブ警告一覧
 */
export function collectRailSharpAngleWarnings(
  nodes: readonly MapNode[],
  edges: readonly MapEdge[],
): RailAngleWarning[] {
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  return nodes.flatMap((node) => warningsAtNode(node, edges, nodeById));
}

/**
 * 指定ノードおよび隣接ノード ID の集合を収集する。
 * @param edges エッジ配列
 * @param nodeId 対象ノード ID
 * @returns 影響ノード ID 集合
 */
function collectAffectedRailNodeIds(edges: readonly MapEdge[], nodeId: string): Set<string> {
  const ids = new Set<string>([nodeId]);
  for (const e of edges) {
    if (!isRailEdge(e)) continue;
    if (e.from === nodeId) ids.add(e.to);
    if (e.to === nodeId) ids.add(e.from);
  }
  return ids;
}

/**
 * 指定ノードおよびその隣接ノードにおける最小の鉄道接続内角を返す。
 * エディタでノードを移動した際に角度制限違反の新規発生／悪化を防ぐ判定に用いる。
 * @param nodes ノード配列
 * @param edges エッジ配列
 * @param nodeId 対象ノード ID
 * @returns 最小内角 [deg]（違反が無ければ 180）
 */
export function minRailAngleAroundNode(nodes: readonly MapNode[], edges: readonly MapEdge[], nodeId: string): number {
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const affected = collectAffectedRailNodeIds(edges, nodeId);
  const warnings = nodes.filter((n) => affected.has(n.id)).flatMap((n) => warningsAtNode(n, edges, nodeById));
  return Math.min(180, ...warnings.map((w) => w.angleDeg));
}
