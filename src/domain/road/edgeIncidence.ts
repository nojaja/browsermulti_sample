import type { MapEdge } from '../schema/mapSchema';

/**
 * ノードIDごとの接続エッジ辞書を構築する
 * @param edges エッジ
 * @returns ノードID → 接続エッジ配列
 */
export function groupEdgesByNode(edges: readonly MapEdge[]): Map<string, MapEdge[]> {
  const map = new Map<string, MapEdge[]>();
  for (const e of edges) {
    for (const id of [e.from, e.to]) {
      const list = map.get(id);
      if (list) list.push(e);
      else map.set(id, [e]);
    }
  }
  return map;
}
