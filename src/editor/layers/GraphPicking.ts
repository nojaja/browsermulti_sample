/**
 * 道路グラフのノードとエッジの当たり判定・接続先・選択内容
 */
import { nearestPointOnEdge, splitEdgeAtPoint } from '../../domain/index';
import { networkKind } from '../../domain/rail/railEdge';
import { edgeStationSpans } from '../../domain/rail/railStations';
import { canHaveDeckLights, canHaveSoundWall } from '../../domain/road/deckFittings';
import { findMergePair } from '../../domain/road/edgeMerge';
import { isGuardrailEdge } from '../../domain/road/network/WallGuardrails';
import type { MapEdge, MapNode, MapProject } from '../../domain/schema/mapSchema';
import { isRiverEdge, riverWidthOf } from '../../domain/water/riverNetwork';
import type { GraphHoverTarget } from '../GraphEditOps';
import { type EdgeKind, type SelectedItemDetail, editorEdgeKind, toSchemaEdgeKind } from './LayerTypes';

/**
 * 処理名: 高速道路の本線か
 * @param kind 線の種類
 * @returns 上段か下段の本線なら true
 */
export function isDeckKind(kind: EdgeKind): boolean {
  return kind === 'expressway' || kind === 'expressway_lower';
}

/**
 * 処理名: 線どうしがつながるか
 *
 * 処理概要:
 * 同じ種類どうしがつながる（駅は線路とつながる）。高速道路の本線は同じ段の本線と出入口・連絡路につながり、出入口・連絡路はすべての道路とつながる
 * @param kind 配置する線の種類
 * @param edge 相手の線
 * @returns つながるなら true
 */
function connects(kind: EdgeKind, edge: MapEdge): boolean {
  if (networkKind(toSchemaEdgeKind(kind)) !== networkKind(edge.kind)) return false;
  const other = editorEdgeKind(edge);
  if (isDeckKind(kind)) return other === kind || other === 'expressway_ramp';
  return kind !== 'road' || !isDeckKind(other);
}

/**
 * 処理名: グラフ要素のヒット判定
 *
 * 処理概要:
 * 判定半径内で最も近いノードを優先し、無ければ最も近いエッジ上の最近点を返す。
 * 種別を指定した場合は、同じ種別の線と、その種別の線が接続している（または何も接続していない）ノードだけを対象にする
 *
 * 実装理由:
 * 選択・配置時の接続先判定・ホバー表示で同じ判定を使い、見た目と結果を一致させるため。線は同じ種類同士でのみ接続する（駅は線路とつながる）
 * @param p ノードとエッジ
 * @param wx 対象 X
 * @param wy 対象 Y
 * @param hitRadius 判定半径（境界を含む）
 * @param kind 接続相手を絞り込むエッジ種別（省略時はすべて）
 * @returns ヒットした要素と接続位置（無い場合は null）
 */
export function hitGraph(
  p: Pick<MapProject, 'nodes' | 'edges'>,
  wx: number,
  wy: number,
  hitRadius: number,
  kind?: EdgeKind,
): GraphHoverTarget | null {
  const accepts = kind ? new Set(acceptingNodeIds(p, kind)) : null;
  const nodes = accepts ? p.nodes.filter((n) => accepts.has(n.id)) : p.nodes;
  return hitNode(nodes, wx, wy, hitRadius) ?? hitEdge(p, wx, wy, hitRadius, kind);
}

/**
 * 処理名: 最寄りノードのヒット判定
 * @param nodes 判定対象ノード
 * @param wx 対象 X
 * @param wy 対象 Y
 * @param hitRadius 判定半径（境界を含む・同距離は後のノードを優先）
 * @returns 最も近いノード（無い場合は null）
 */
function hitNode(nodes: MapNode[], wx: number, wy: number, hitRadius: number): GraphHoverTarget | null {
  let best: GraphHoverTarget | null = null;
  let bestDist = hitRadius;
  for (const n of nodes) {
    const d = Math.hypot(n.x - wx, n.y - wy);
    if (d <= bestDist) {
      bestDist = d;
      best = { kind: 'node', id: n.id, x: n.x, y: n.y };
    }
  }
  return best;
}

/**
 * 処理名: 最寄りエッジのヒット判定
 * @param p ノードとエッジ
 * @param wx 対象 X
 * @param wy 対象 Y
 * @param hitRadius 判定半径（境界を含む）
 * @param kind 対象を絞り込むエッジ種別（省略時はすべて）
 * @returns 最も近いエッジ上の最近点（無い場合は null）
 */
export function hitEdge(
  p: Pick<MapProject, 'nodes' | 'edges'>,
  wx: number,
  wy: number,
  hitRadius: number,
  kind?: EdgeKind,
): GraphHoverTarget | null {
  let best: GraphHoverTarget | null = null;
  let bestDist = hitRadius;
  const nodeMap = new Map(p.nodes.map((n) => [n.id, n]));
  for (const e of p.edges) {
    const a = nodeMap.get(e.from);
    const b = nodeMap.get(e.to);
    if (!a || !b || (kind && !connects(kind, e))) continue;
    const hit = nearestPointOnEdge(e, a, b, [wx, wy]);
    if (hit.distance <= bestDist) {
      bestDist = hit.distance;
      best = { kind: 'edge', id: e.id, x: hit.point[0], y: hit.point[1] };
    }
  }
  return best;
}

/**
 * 指定種別の線を接続できるノード（つながる線が接続している、または何も接続していないノード。
 * 高速道路と一般道のように、同じ道路でもつながらない線が接続しているノードは除く）
 * @param p ノードとエッジ
 * @param kind エッジ種別
 * @returns 接続できるノード ID
 */
export function acceptingNodeIds(p: Pick<MapProject, 'nodes' | 'edges'>, kind: EdgeKind): string[] {
  const network = networkKind(toSchemaEdgeKind(kind));
  const used = new Set<string>();
  const same = new Set<string>();
  const blocked = new Set<string>();
  for (const e of p.edges) {
    for (const id of [e.from, e.to]) {
      used.add(id);
      if (networkKind(e.kind) === network) (connects(kind, e) ? same : blocked).add(id);
    }
  }
  return p.nodes.filter((n) => !blocked.has(n.id) && (same.has(n.id) || !used.has(n.id))).map((n) => n.id);
}

/**
 * 処理名: 線端の接続先解決
 *
 * 処理概要:
 * ノードに当たればそのノード、線に当たればその位置で線を分割した接続ノード、どちらでもなければ新規の末端ノードを返す
 *
 * 実装理由:
 * 〇〇配置で「既存線にホバー中は接続・それ以外は接続無しの末端」を始点・終点で共通に扱うため
 * @param g 解決中のノード・エッジ
 * @param g.nodes ノード
 * @param g.edges エッジ
 * @param x 端点 X
 * @param y 端点 Y
 * @param hitRadius 判定半径
 * @param newNodeId 新規ノードを作る場合の ID
 * @param kind 配置する線の種別（同じ種別の線・ノードにだけ接続する）
 * @param defaultOverride 新規ノード作成時のデフォルト交差点種別
 * @returns 更新後のノード・エッジと端点ノード ID
 */
export function resolveEndpoint(
  g: Pick<MapProject, 'nodes' | 'edges'>,
  x: number,
  y: number,
  hitRadius: number,
  newNodeId: string,
  kind: EdgeKind,
  defaultOverride?: MapNode['override'],
): Pick<MapProject, 'nodes' | 'edges'> & { nodeId: string } {
  const hit = hitGraph(g, x, y, hitRadius, kind);
  if (hit?.kind === 'node') return { ...g, nodeId: hit.id };
  if (hit?.kind === 'edge') {
    const split = splitEdgeAtPoint(g, hit.id, [hit.x, hit.y], newNodeId);
    const deck = g.edges.find((e) => e.id === hit.id);
    if (split && deck && isDeckKind(editorEdgeKind(deck))) {
      // 高速道路の分岐・合流は交差点にしない
      const nodes = split.nodes.map((n): MapNode => (n.id === split.nodeId ? { ...n, override: 'none' } : n));
      return { ...split, nodes };
    }
    if (split) return split;
  }
  const newNode: MapNode = {
    id: newNodeId,
    x: Math.round(x),
    y: Math.round(y),
    z: 0,
    ...(defaultOverride ? { override: defaultOverride } : {}),
  };
  return { nodes: [...g.nodes, newNode], edges: g.edges, nodeId: newNodeId };
}

/**
 * 処理名: ノード選択詳細
 * @param edges エッジ（つながる線の数を調べる）
 * @param node ノード
 * @returns 右パネル表示用の選択アイテム
 */
export function nodeDetail(edges: readonly MapEdge[], node: MapNode): SelectedItemDetail {
  const { id, x, y, z, override } = node;
  const pair = findMergePair(edges, id);
  const merge = pair && { ...(pair.block && { block: pair.block }), differs: pair.differs };
  const overrideLockedNone = edges.some((e) => isGuardrailEdge(e) && (e.from === id || e.to === id));
  return {
    kind: 'node',
    id,
    x,
    y,
    z,
    override: overrideLockedNone ? 'none' : override,
    ...(overrideLockedNone && { overrideLockedNone: true }),
    ...(merge && { merge }),
  };
}

/**
 * 処理名: 道路の種類の選択詳細
 * @param edge エッジ
 * @returns 道路の種類・縦断・防音壁・照明柱・出入口の名前のうち、線に合う項目
 */
function roadClassDetail(
  edge: MapEdge,
): Pick<
  Extract<SelectedItemDetail, { kind: 'edge' }>,
  'roadClass' | 'deckProfile' | 'soundWall' | 'deckLights' | 'interchangeName'
> {
  if (edge.kind !== 'road') return {};
  return {
    roadClass: edge.roadClass ?? 'street',
    ...(edge.elevationMode === 'viaduct' && { deckProfile: edge.deckProfile ?? 'follow' }),
    ...(canHaveSoundWall(edge) && { soundWall: edge.soundWall === true }),
    ...(canHaveDeckLights(edge) && { deckLights: edge.deckLights === true }),
    ...(editorEdgeKind(edge) === 'expressway_ramp' && { interchangeName: edge.interchangeName ?? '' }),
  };
}

/**
 * 処理名: エッジ選択詳細
 * @param edge エッジ
 * @returns 右パネル表示用の選択アイテム
 */
export function edgeDetail(edge: MapEdge): SelectedItemDetail {
  const [station] = edgeStationSpans(edge, []);
  return {
    kind: 'edge',
    id: edge.id,
    edgeKind: editorEdgeKind(edge),
    geometryType: edge.geometryType,
    roadProfile: edge.roadProfile,
    onewayDirection: edge.onewayDirection,
    from: edge.from,
    to: edge.to,
    elevationMode: edge.elevationMode,
    viaductHeightMeters: edge.viaductHeightMeters,
    customHeightMeters: edge.customHeightMeters,
    ...(isRiverEdge(edge) ? { riverWidthMeters: riverWidthOf(edge) } : {}),
    ...(station ? { stationName: station.name, stationForm: station.form } : {}),
    ...roadClassDetail(edge),
    sidewalkLeft: edge.sidewalkLeft,
    sidewalkRight: edge.sidewalkRight,
  };
}
