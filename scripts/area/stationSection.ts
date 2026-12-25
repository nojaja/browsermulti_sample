/**
 * 線路の一部を切り出して駅の線にする（rail_station §6）
 */
import { type Vec2, evaluateEdgeCenterline, pointAtDistance, polylineLength } from '../../src/domain/road/centerline';
import { splitEdgeAtPoint } from '../../src/domain/road/graphNormalize';
import type { MapEdge, MapNode, RailStationForm } from '../../src/domain/schema/mapSchema';

/** ノードとエッジ */
interface Graph {
  nodes: MapNode[];
  edges: MapEdge[];
}

/** 切り出す駅 */
export interface StationSection {
  id: string;
  name: string;
  /** ホームの中心の位置（線路の始点 = 0、終点 = 1） */
  at: number;
  lengthMeters: number;
  form: RailStationForm;
}

/** 線路 1 本の一部を駅の線にする。始点側の線路は元の ID を保つ */
function cutStation(graph: Graph, edgeId: string, line: Vec2[], section: StationSection): Graph {
  const center = section.at * polylineLength(line);
  const [from, to] = [-0.5, 0.5].map((side) => pointAtDistance(line, center + side * section.lengthMeters).point);
  const tail = splitEdgeAtPoint(graph, edgeId, to, `${section.id}_end`) ?? graph;
  const head = splitEdgeAtPoint(tail, edgeId, from, `${section.id}_start`);
  const target = head ? head.edges.find((e) => e.from === head.nodeId) : tail.edges.find((e) => e.id === edgeId);
  const { nodes, edges } = head ?? tail;
  return {
    nodes,
    edges: edges.map((e) =>
      e === target ? { ...e, kind: 'station', stationName: section.name, stationForm: section.form } : e,
    ),
  };
}

/** 線路 1 本に並ぶ駅を、終点側から順に切り出す */
export function cutStations(graph: Graph, edgeId: string, sections: readonly StationSection[]): Graph {
  const edge = graph.edges.find((e) => e.id === edgeId);
  const [a, b] = [edge?.from, edge?.to].map((id) => graph.nodes.find((n) => n.id === id));
  if (!edge || !a || !b) throw new Error(`線路が見つかりません: ${edgeId}`);
  const line = evaluateEdgeCenterline(edge, a, b);
  return [...sections].sort((p, q) => q.at - p.at).reduce((g, section) => cutStation(g, edgeId, line, section), graph);
}
