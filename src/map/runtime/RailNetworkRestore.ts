import {
  type RailTrack,
  type RailTrackPoint,
  type TerrainSurface,
  evaluateEdgeCenterline,
  getProjectTerrainSurface,
  normalizeViaductHeight,
} from '../../domain/index';
/**
 * 高架・鉄道の路線をマップのノードとエッジから復元する
 */
import { isRailEdge } from '../../domain/rail/railEdge';
import { buildRailLineTracks, pairRailArms, type RailArm, type RailSection } from '../../domain/rail/railLines';
import type { RailPath } from '../../domain/rail/trainStations';
import type { RailStructure } from '../../domain/rail/trainTracks';
import { pointAtDistance, polylineLength } from '../../domain/road/centerline';
import { resolveEdgeEffectiveMode } from '../../domain/road/network/EdgeElevation';
import { ROAD_LANE_COUNT } from '../../domain/road/profiles';
import type { MapEdge, MapNode, MapProject } from '../../domain/schema/mapSchema';
import { ELEVATION_STEP_METERS, type ElevatedNetwork } from '../MapTypes';

const WAYPOINT_MARKER = '_wp_';

/**
 * 処理名: 高架経由点の路線別グルーピング
 *
 * 処理概要:
 * `<路線ID>_wp_<連番>` ノードを路線 ID ごとにまとめ、連番順に並べる（路線 ID が空のノードは対象外）
 *
 * 実装理由:
 * 旧 v2 形式から変換したマップ（現行の v3 原本）は高架ネットワークを経由点ノードへ展開しているため、路線単位の順序付き経由点列へ戻す必要がある
 * @param nodes v3 マップの全ノード
 * @returns 路線 ID から連番順ノード配列への対応
 */
function groupWaypointNodesByLine(nodes: MapProject['nodes']): Map<string, MapProject['nodes']> {
  const lines = new Map<string, { index: number; node: MapProject['nodes'][number] }[]>();
  for (const node of nodes) {
    const markerAt = node.id.lastIndexOf(WAYPOINT_MARKER);
    if (markerAt <= 0) continue;
    const lineId = node.id.slice(0, markerAt);
    const points = lines.get(lineId) ?? [];
    points.push({ index: Number(node.id.slice(markerAt + WAYPOINT_MARKER.length)), node });
    lines.set(lineId, points);
  }
  const sorted = new Map<string, MapProject['nodes']>();
  for (const [lineId, points] of lines) {
    sorted.set(
      lineId,
      points.sort((a, b) => a.index - b.index).map((p) => p.node),
    );
  }
  return sorted;
}

/**
 * 処理名: 高架ネットワーク復元
 *
 * 処理概要:
 * 路線ごとの経由点列を高架ネットワークへ戻す。
 * 経由エッジが rail なら鉄道、road なら首都高とし、路線 ID が `_loop` で終わる鉄道は外周環状線として扱う。
 *
 * 実装理由:
 * 旧 v2 形式から変換したマップは、elevatedNetworks を路線単位の経由点ノードと viaduct エッジへ展開して保存している。
 * 全経由点を 1 本の環状鉄道へ連結すると、中央線や首都高が地上の線路として道路を分断するため、路線単位で復元する
 * @param project v3 マップ
 * @param ts 1 タイルのメートル数
 * @returns 本体コンパイラ向けの高架ネットワーク配列
 * @internal
 */
export function buildElevatedNetworks(project: MapProject, ts: number): ElevatedNetwork[] {
  const railNodeIds = new Set(project.edges.filter((e) => isRailEdge(e)).flatMap((e) => [e.from, e.to]));
  const networks: ElevatedNetwork[] = [];
  for (const [lineId, points] of groupWaypointNodesByLine(project.nodes)) {
    if (points.length < 2) continue;
    const isRail = points.some((node) => railNodeIds.has(node.id));
    const isLoop = isRail && lineId.endsWith('_loop');
    let type: ElevatedNetwork['type'] = 'expressway_2l';
    if (isRail) type = isLoop ? 'railway_loop' : 'railway_line';
    networks.push({
      id: lineId,
      type,
      elevationOffset: Math.max(1, Math.round(points[0].z / ELEVATION_STEP_METERS)),
      isOuterBoundary: isLoop,
      waypoints: points.map((node): [number, number] => [Math.round(node.x / ts), Math.round(node.y / ts)]),
    });
  }
  return networks;
}

/**
 * 経由点の路線に含まれない rail エッジを線路（ワールド座標）にする。駅の配置に使う
 * @param project マッププロジェクト
 * @returns 線路（端点と制御点を順に結ぶ）
 */
export function buildRailEdgePaths(project: MapProject): RailPath[] {
  const nodeById = new Map(project.nodes.map((n) => [n.id, n]));
  const paths: RailPath[] = [];
  for (const e of project.edges) {
    if (!isRailEdge(e) || (e.from.includes(WAYPOINT_MARKER) && e.to.includes(WAYPOINT_MARKER))) continue;
    const a = nodeById.get(e.from);
    const b = nodeById.get(e.to);
    if (!a || !b) continue;
    paths.push({
      edgeId: e.id,
      points: [{ x: a.x, y: a.y }, ...(e.controlPoints ?? []).map(([x, y]) => ({ x, y })), { x: b.x, y: b.y }],
      closed: false,
      trackCount: ROAD_LANE_COUNT[e.roadProfile],
    });
  }
  return paths;
}

/**
 * 鉄道エッジ 1 本を標高付き点列（曲線反映）へサンプリングする。
 * 道路の高架と交わるときに持ち上がるのは道路側だけなので、線路の高さには交差の影響が無い（road_geometry_and_junction §9.2）。
 * @param edge 鉄道エッジ
 * @param nodeById ノード辞書
 * @param surface 地形サーフェス（無ければ null）
 * @returns 標高付き点列
 */
function sampleRailEdgePoints(
  edge: MapEdge,
  nodeById: ReadonlyMap<string, MapNode>,
  surface: TerrainSurface | null,
): RailTrackPoint[] {
  const a = nodeById.get(edge.from) as MapNode;
  const b = nodeById.get(edge.to) as MapNode;
  const centerline = evaluateEdgeCenterline(edge, a, b);
  const isViaduct = edge.elevationMode === 'viaduct';
  const viaductOff = isViaduct ? normalizeViaductHeight(edge.viaductHeightMeters) : 0;
  return centerline.map(([x, y], i) => {
    const fallbackZ = a.z + ((b.z - a.z) * i) / (centerline.length - 1);
    const groundZ = surface ? surface.evaluate(x, y).z : fallbackZ;
    const z = edge.elevationMode === 'custom' ? (edge.customHeightMeters ?? groundZ) : groundZ + viaductOff;
    return { x, y, z };
  });
}

/**
 * 鉄道エッジの構造（高架・トンネル）を返す。トンネルかどうかは、エッジの中央の地面と比べて決める（road_geometry_and_junction §9.5）。
 * @param edge 鉄道エッジ
 * @param nodeById ノード辞書
 * @param surface 地形サーフェス（無ければ null）
 * @returns 線路の構造
 */
function resolveRailStructure(
  edge: MapEdge,
  nodeById: ReadonlyMap<string, MapNode>,
  surface: TerrainSurface | null,
): RailStructure {
  const a = nodeById.get(edge.from) as MapNode;
  const b = nodeById.get(edge.to) as MapNode;
  const line = evaluateEdgeCenterline(edge, a, b);
  const { point } = pointAtDistance(line, polylineLength(line) / 2);
  const groundZ = surface ? surface.evaluate(point[0], point[1]).z : (a.z + b.z) / 2;
  const mode = resolveEdgeEffectiveMode(edge, groundZ);
  return {
    viaduct: mode === 'viaduct',
    tunnel: mode === 'tunnel' || (edge.kind === 'station' && edge.stationForm === 'overtrack'),
  };
}

/**
 * 鉄道エッジのノード ID → 接続エッジ隣接リストを構築する。
 * @param railEdges 鉄道エッジ一覧
 * @returns 隣接リスト辞書
 */
function buildRailAdjacency(railEdges: readonly MapEdge[]): Map<string, MapEdge[]> {
  const adj = new Map<string, MapEdge[]>();
  for (const e of railEdges) {
    for (const id of [e.from, e.to]) {
      const list = adj.get(id);
      if (list) list.push(e);
      else adj.set(id, [e]);
    }
  }
  return adj;
}

/**
 * エッジの接続次数（両端の最小接続数）を返す。
 * @param e 対象エッジ
 * @param adj 隣接リスト
 * @returns 最小次数
 */
function edgeMinDegree(e: MapEdge, adj: ReadonlyMap<string, MapEdge[]>): number {
  return Math.min(...[e.from, e.to].map((id) => (adj.get(id) as MapEdge[]).length));
}

/**
 * 接続点ごとに線路を組にし、「接続点とエッジ → その先につながるエッジ」の対応を作る。
 * @param adj 隣接リスト
 * @param nodeById ノード辞書
 * @returns キーが `接続点 ID|エッジ ID` の対応
 */
function linkRailEdges(
  adj: ReadonlyMap<string, MapEdge[]>,
  nodeById: ReadonlyMap<string, MapNode>,
): Map<string, MapEdge> {
  const links = new Map<string, MapEdge>();
  for (const [nodeId, edges] of adj) {
    const edgeById = new Map(edges.map((e) => [e.id, e]));
    const arms = edges.map((e) => railArmAt(e, nodeId, nodeById));
    for (const [a, b] of pairRailArms(arms)) {
      links.set(`${nodeId}|${a}`, edgeById.get(b) as MapEdge);
      links.set(`${nodeId}|${b}`, edgeById.get(a) as MapEdge);
    }
  }
  return links;
}

/**
 * 接続点から見た鉄道エッジの端（本数と離れる向き）を返す。
 * @param edge 鉄道エッジ
 * @param nodeId 接続点
 * @param nodeById ノード辞書
 * @returns 線路の端
 */
function railArmAt(edge: MapEdge, nodeId: string, nodeById: ReadonlyMap<string, MapNode>): RailArm {
  const line = evaluateEdgeCenterline(edge, nodeById.get(edge.from) as MapNode, nodeById.get(edge.to) as MapNode);
  if (edge.from !== nodeId) line.reverse();
  const [dx, dy] = [line[1][0] - line[0][0], line[1][1] - line[0][1]];
  const len = Math.hypot(dx, dy) || 1;
  return { edgeId: edge.id, trackCount: ROAD_LANE_COUNT[edge.roadProfile], dir: [dx / len, dy / len] };
}

/** 路線をたどる向きをそろえた鉄道エッジ */
interface DirectedRailEdge {
  edge: MapEdge;
  /** 引いた向きと逆にたどるか */
  reversed: boolean;
}

/**
 * 接続点でのつながりを 1 つ取り出す（同じつながりは 2 度たどらない）。
 * @param links 接続点ごとのつながり（取り出したものを除く）
 * @param nodeId 接続点
 * @param edge 接続点に着いたエッジ
 * @returns 先につながるエッジ（行き止まりなら undefined）
 */
function takeRailLink(links: Map<string, MapEdge>, nodeId: string, edge: MapEdge): MapEdge | undefined {
  const key = `${nodeId}|${edge.id}`;
  const next = links.get(key);
  links.delete(key);
  return next;
}

/**
 * 鉄道エッジの片方の端から、つながる線路を行き止まりか開始エッジまでたどる。
 * @param start 開始エッジ
 * @param fromNode たどり始める端のノード ID
 * @param links 接続点ごとのつながり（たどったものを除く）
 * @returns たどった順のエッジと、開始エッジへ戻ったか
 */
function followRailLinks(
  start: MapEdge,
  fromNode: string,
  links: Map<string, MapEdge>,
): { path: DirectedRailEdge[]; closed: boolean } {
  const path: DirectedRailEdge[] = [];
  let node = fromNode;
  let edge = takeRailLink(links, node, start);
  while (edge && edge !== start) {
    const reversed = edge.from !== node;
    path.push({ edge, reversed });
    node = reversed ? edge.from : edge.to;
    edge = takeRailLink(links, node, edge);
  }
  return { path, closed: edge === start };
}

/**
 * 開始エッジを含む路線 1 本を、引いた向きに関係なく両方向へたどる。
 * @param start 開始エッジ（路線の向きは、このエッジを引いた向き）
 * @param links 接続点ごとのつながり（たどったものを除く）
 * @returns 路線の向きに並べたエッジと、環状線か
 */
function traceRailLine(start: MapEdge, links: Map<string, MapEdge>): { path: DirectedRailEdge[]; closed: boolean } {
  const self: DirectedRailEdge = { edge: start, reversed: false };
  if (start.from === start.to) return { path: [self], closed: true };
  const ahead = followRailLinks(start, start.to, links);
  if (ahead.closed) return { path: [self, ...ahead.path], closed: true };
  const behind = followRailLinks(start, start.from, links)
    .path.map(({ edge, reversed }) => ({ edge, reversed: !reversed }))
    .reverse();
  return { path: [...behind, self, ...ahead.path], closed: false };
}

/**
 * プロジェクト内の全 rail エッジを、連結関係・高架橋の個別高さ込みの運行路線へ変換する。
 * 1 本の線路は往復、2 本以上は 2 本ずつ上り・下りの組になる（road_geometry_and_junction §9.5）。
 * @param project マッププロジェクト
 * @returns 列車が走る線路（1 本ごと）
 */
export function buildRailEdgeTracks(project: MapProject): RailTrack[] {
  const nodeById = new Map(project.nodes.map((n) => [n.id, n]));
  const railEdges = project.edges.filter((e) => isRailEdge(e) && nodeById.has(e.from) && nodeById.has(e.to));
  if (railEdges.length === 0) return [];
  const surface = project.terrainCells.length > 0 ? getProjectTerrainSurface(project) : null;
  const adj = buildRailAdjacency(railEdges);
  const links = linkRailEdges(buildRailAdjacency(railEdges.filter((e) => e.from !== e.to)), nodeById);
  const sorted = [...railEdges].sort((a, b) => edgeMinDegree(a, adj) - edgeMinDegree(b, adj));

  const used = new Set<string>();
  return sorted.flatMap((start) => {
    if (used.has(start.id)) return [];
    const { path, closed } = traceRailLine(start, links);
    const sections = path.map(({ edge, reversed }): RailSection => {
      used.add(edge.id);
      const points = sampleRailEdgePoints(edge, nodeById, surface);
      if (reversed) points.reverse();
      const structure = resolveRailStructure(edge, nodeById, surface);
      return { points, trackCount: ROAD_LANE_COUNT[edge.roadProfile], structure };
    });
    return buildRailLineTracks(start.id, sections, closed);
  });
}
