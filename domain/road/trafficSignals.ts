import type { MapEdge, MapNode } from '../schema/mapSchema';
import { getCachedRoadLayout, type LayoutNode } from './roadLayout';

/** 信号交差点の共通定義 */
export interface TrafficSignalJunction {
  nodeId: string;
  x: number;
  y: number;
  radius: number;
  phaseOffsetSec: number;
  isScramble: boolean;
}

/**
 * 処理名: 信号交差点判定
 *
 * 処理概要:
 * ノードがプロシージャル信号機を設置すべき地上交差点であるかを判定する。
 *
 * 実装理由:
 * 道路メッシュの信号機プロップ、ランタイム信号制御ゾーン、NPC車線信号判定で単一の判定条件を共有するため。
 * @param node マップノード
 * @param layoutNode 道路レイアウトノード
 * @param edgeMap エッジ ID からエッジへのマップ
 * @returns 信号機を設置する交差点であれば true
 */
export function isSignalizedJunction(
  node: MapNode,
  layoutNode: LayoutNode,
  edgeMap: Map<string, MapEdge>,
): boolean {
  if (layoutNode.kind !== 'junction') return false;
  if (node.override === 'roundabout') return false;
  if (node.hasTrafficLight === false) return false;
  const roadArms = layoutNode.arms
    .map((arm) => edgeMap.get(arm.edgeId))
    .filter((e): e is MapEdge => !!e && e.kind === 'road');
  if (roadArms.length < 3) return false;
  return roadArms.every((e) => e.elevationMode !== 'viaduct' && e.elevationMode !== 'ramp');
}

/**
 * 処理名: 信号交差点一覧の収集
 *
 * 処理概要:
 * 道路グラフからすべての信号交差点を抽出し、信号制御ゾーンの座標・半径・位相を算出する。
 *
 * 実装理由:
 * 配置物レイヤーの信号機を廃止し、交差点トポロジーから決定論的に信号ゾーンを生成するため。
 * @param nodes マップノード配列
 * @param edges マップエッジ配列
 * @returns 信号交差点一覧
 */
export function collectTrafficSignalJunctions(nodes: MapNode[], edges: MapEdge[]): TrafficSignalJunction[] {
  const layout = getCachedRoadLayout(nodes, edges);
  const edgeMap = new Map(edges.map((e) => [e.id, e]));
  const result: TrafficSignalJunction[] = [];
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    const ln = layout.nodes.get(node.id);
    if (!ln || !isSignalizedJunction(node, ln, edgeMap)) continue;
    const maxMouthDist = ln.arms.reduce(
      (m, a) => Math.max(m, Math.hypot(a.mouth[0] - node.x, a.mouth[1] - node.y)),
      8,
    );
    const isScramble = node.override === 'scramble';
    result.push({
      nodeId: node.id,
      x: node.x,
      y: node.y,
      radius: Math.max(isScramble ? 22 : 14, Math.ceil(maxMouthDist + 6)),
      phaseOffsetSec: (i % 2) * 6,
      isScramble,
    });
  }
  return result;
}
