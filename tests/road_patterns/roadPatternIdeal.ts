import { resolveRoadLayout } from '../../src/domain/road/roadLayout';
import type { MapEdge, MapNode } from '../../src/domain/schema/mapSchema';

/**
 * 浅角度の L 字曲げ（road_geometry_and_junction_spec §4.3）は、元グラフの理想形状から意図的に外れる。
 * 曲げた枝は「曲げ後の中心線」を通る折れ線エッジへ置き換え、その意図した形状に対して破綻を計測するための理想グラフを作る。
 * @param nodes ケースのノード
 * @param edges ケースのエッジ
 * @returns 理想形状の評価に使うエッジ（曲げが無ければ入力のまま）と、曲げたエッジ ID
 */
export function idealEdgesWithBends(nodes: MapNode[], edges: MapEdge[]): { edges: MapEdge[]; bentEdgeIds: string[] } {
  const layout = resolveRoadLayout(nodes, edges);
  const bentEdgeIds = layout.warnings
    .filter((w) => w.code === 'SHALLOW_ARM_BENT' && w.edgeId)
    .map((w) => w.edgeId as string);
  if (bentEdgeIds.length === 0) return { edges, bentEdgeIds };
  const bent = new Set(bentEdgeIds);
  return {
    bentEdgeIds,
    edges: edges.map((e) => {
      const cl = layout.edges.get(e.id)?.centerline;
      if (!bent.has(e.id) || !cl) return e;
      return { ...e, geometryType: 'line', controlPoints: cl.slice(1, -1).map((p): [number, number] => [p[0], p[1]]) };
    }),
  };
}
