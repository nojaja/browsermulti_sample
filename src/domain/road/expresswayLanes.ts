/**
 * 高速道路（高架・取付道路）の車線網（npc_vehicle_ai.md §7.7）
 * 一般道の車線網（LaneNetwork）は歩行者・ミッション・Bot が地上として使うため変えず、高速道路の車線は別に持つ。
 * 一般車の走行だけが、両方を出入口でつないだ車線網（driving）を使う。
 */
import type { MapEdge, MapNode, MapProject } from '../schema/mapSchema';
import { groupEdgesByNode } from './edgeIncidence';
import { isExpressway } from './expressway';
import {
  type Approach,
  collectApproaches,
  connectApproachPair,
  connectLanePair,
  createNearestLane,
  getProjectLaneNetwork,
  isGroundRoad,
  type LaneNetwork,
  type LanePath,
} from './laneNetwork';
import { computeRampOffsets } from './network/EdgeElevation';
import { type ExpresswayFork, findExpresswayFork } from './network/ExpresswayMerge';
import { type LayoutArm, resolveRoadLayout } from './roadLayout';
import { normalizeViaductHeight } from './viaductHeight';

/**
 * 2 つの値の間をつなぐ
 * @param a 始まりの値
 * @param b 終わりの値
 * @param t 割合 (0..1)
 * @returns 値
 */
function between(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** 高速道路の車線網 */
export interface ExpresswayLanes {
  /** 高速道路の車線・接続路だけの車線網（出入口で一般道とつなぐ接続路を含む） */
  deck: LaneNetwork;
  /** 一般道と高速道路を出入口でつないだ、一般車の走行用の車線網（最寄りの検索は一般道だけ） */
  driving: LaneNetwork;
}

/**
 * 高架・取付道路の高速道路か
 * @param edge エッジ
 * @returns 高架・取付道路の高速道路なら true
 */
function isExpresswayDeck(edge: MapEdge): boolean {
  return isExpressway(edge) && (edge.elevationMode === 'viaduct' || edge.elevationMode === 'ramp');
}

/** 1 つの接続点で経路をつなぐときの入力 */
interface NodeLinks {
  nodeId: string;
  fork: ExpresswayFork | undefined;
  paths: Map<string, LanePath>;
}

/**
 * 枝の口元が、基準の枝の口元から見て走る向きの右側にあるか
 * @param base 基準の枝
 * @param arm 枝
 * @param outgoing 接続点から出ていく枝か
 * @returns 右側なら true
 */
function isRightOf(base: LayoutArm, arm: LayoutArm, outgoing: boolean): boolean {
  const [dx, dy] = [arm.mouth[0] - base.mouth[0], arm.mouth[1] - base.mouth[1]];
  const cross = base.dir[0] * dy - base.dir[1] * dx;
  return outgoing ? cross > 0 : cross < 0;
}

/**
 * 接続点でつなぐ車線の番号の組
 *
 * 分岐する側へは寄っている側の車線だけから入り、合流する側はどの車線からも寄っている側の車線へ入る。
 * @param fork 合流・分岐（違えば undefined）
 * @param from 入ってくる方向
 * @param to 出ていく方向
 * @returns [入ってくる車線, 出ていく車線] の組
 */
function lanePairs(fork: ExpresswayFork | undefined, from: Approach, to: Approach): Array<[number, number]> {
  const [nIn, nOut] = [from.lanes.length, to.lanes.length];
  const straight = from.lanes.map((_, i): [number, number] => [i, Math.min(i, nOut - 1)]);
  if (!fork || (fork.branch.edgeId !== from.edge.id && fork.branch.edgeId !== to.edge.id)) return straight;
  const right = isRightOf(fork.through, fork.branch, fork.kind === 'diverge');
  if (fork.kind === 'diverge') return [right ? [nIn - 1, nOut - 1] : [0, 0]];
  return straight.map(([i]) => [i, right ? nOut - 1 : 0]);
}

/**
 * 高速道路どうしの接続路を作る
 * @param links 接続点
 * @param from 入ってくる方向
 * @param to 出ていく方向
 */
function connectDecks(links: NodeLinks, from: Approach, to: Approach): void {
  if (from.edge.id === to.edge.id) return;
  for (const [i, j] of lanePairs(links.fork, from, to)) {
    connectLanePair(links.nodeId, from.lanes[i], to.lanes[j], 'straight', j, links.paths);
  }
}

/**
 * 車線の各点の、地面からの高さの目安
 * @param lane 車線
 * @param edge エッジ
 * @param edgesByNode ノード ID → エッジ
 * @returns 高さ [m]
 */
function laneLifts(lane: LanePath, edge: MapEdge, edgesByNode: Map<string, MapEdge[]>): number[] {
  if (edge.elevationMode === 'viaduct') return lane.points.map(() => normalizeViaductHeight(edge.viaductHeightMeters));
  const [atFrom, atTo] = computeRampOffsets(edge, edgesByNode);
  const [start, end] = lane.toNodeId === edge.to ? [atFrom, atTo] : [atTo, atFrom];
  return lane.cum.map((s) => between(start, end, s / lane.length));
}

/**
 * 接続路の高さの目安を、前後の車線の端の高さをつないで入れる
 * @param lanes 接続路へ入る車線（一般道は高さ 0）
 * @param paths 高速道路の経路
 */
function fillConnectorLifts(lanes: Iterable<LanePath>, paths: Map<string, LanePath>): void {
  for (const lane of lanes) {
    const start = lane.lifts?.at(-1) ?? 0;
    for (const id of lane.next) {
      const c = paths.get(id);
      if (c?.kind !== 'connector') continue;
      const end = paths.get(c.next[0])?.lifts?.[0] ?? 0;
      c.lifts = c.cum.map((s) => between(start, end, s / c.length));
    }
  }
}

/**
 * 同じ車線へ入る接続路どうしを、譲り合う相手として結び付ける
 * @param paths 高速道路の経路
 */
function linkMerges(paths: Map<string, LanePath>): void {
  const byTarget = new Map<string, LanePath[]>();
  for (const c of paths.values()) {
    if (c.kind === 'connector' && paths.has(c.next[0])) {
      byTarget.set(c.next[0], [...(byTarget.get(c.next[0]) ?? []), c]);
    }
  }
  for (const group of byTarget.values()) {
    if (group.length < 2) continue;
    for (const c of group) c.mergeIds = group.filter((o) => o !== c).map((o) => o.id);
  }
}

/**
 * 1 方向の車線に高さの目安を入れ、街へ下りない端の停止線を外す
 * @param deck 高速道路の 1 方向
 * @param edgesByNode ノード ID → エッジ
 * @param streetNodes 一般道のある接続点
 */
function fillLaneLifts(deck: Approach, edgesByNode: Map<string, MapEdge[]>, streetNodes: ReadonlySet<string>): void {
  for (const lane of deck.lanes) {
    lane.lifts = laneLifts(lane, deck.edge, edgesByNode);
    // 分岐・合流には信号も一時停止もない。止まるのは街の交差点へ下りる端だけ
    if (!streetNodes.has(deck.toNodeId)) lane.stopS = null;
  }
}

/**
 * 1 つの接続点で、高速道路どうし・高速道路と一般道をつなぐ
 * @param links 接続点
 * @param decks 高速道路の各方向
 * @param streets 一般道の各方向
 */
function connectNode(links: NodeLinks, decks: Approach[], streets: Approach[]): void {
  const { nodeId, paths } = links;
  const deckExits = decks.filter((a) => a.fromNodeId === nodeId);
  const streetExits = streets.filter((a) => a.fromNodeId === nodeId);
  for (const from of decks.filter((a) => a.toNodeId === nodeId)) {
    for (const to of deckExits) connectDecks(links, from, to);
    for (const to of streetExits) connectApproachPair(nodeId, from, to, false, false, paths);
  }
  for (const from of streets.filter((a) => a.toNodeId === nodeId)) {
    for (const to of deckExits) connectApproachPair(nodeId, from, to, false, false, paths);
  }
}

/**
 * 一般道と高速道路の経路を合わせる（一般道の車線網を変えないよう、入口へ進める車線だけ写しに差し替える）
 * @param ground 一般道の車線網
 * @param paths 高速道路の経路
 * @param streetLanes 高速道路の端に接する一般道の車線（高速道路への接続だけを持つ）
 * @returns 合わせた経路
 */
function joinStreetLanes(
  ground: LaneNetwork,
  paths: Map<string, LanePath>,
  streetLanes: Map<string, LanePath>,
): Map<string, LanePath> {
  const driving = new Map([...ground.paths, ...paths]);
  for (const lane of streetLanes.values()) {
    const base = ground.paths.get(lane.id);
    if (base && lane.next.length > 0) driving.set(lane.id, { ...base, next: [...base.next, ...lane.next] });
  }
  return driving;
}

/**
 * 高速道路の車線網を作る
 * @param nodes ノード
 * @param edges エッジ
 * @param ground 一般道の車線網
 * @returns 高速道路の車線網（高速道路の無いマップは null）
 */
export function buildExpresswayLanes(nodes: MapNode[], edges: MapEdge[], ground: LaneNetwork): ExpresswayLanes | null {
  if (!edges.some(isExpresswayDeck)) return null;
  const layout = resolveRoadLayout(nodes, edges);
  const edgeMap = new Map(edges.map((e) => [e.id, e]));
  const edgesByNode = groupEdgesByNode(edges);
  const paths = new Map<string, LanePath>();
  const streetLanes = new Map<string, LanePath>();
  const decks = collectApproaches(nodes, edges, paths, layout, isExpresswayDeck);
  const deckNodes = new Set(decks.flatMap((a) => [a.fromNodeId, a.toNodeId]));
  const streets = collectApproaches(
    nodes,
    edges.filter((e) => deckNodes.has(e.from) || deckNodes.has(e.to)),
    streetLanes,
    layout,
    isGroundRoad,
  );
  const streetNodes = new Set(streets.flatMap((a) => [a.fromNodeId, a.toNodeId]));
  for (const deck of decks) fillLaneLifts(deck, edgesByNode, streetNodes);
  for (const id of deckNodes) {
    const node = layout.nodes.get(id);
    if (node) connectNode({ nodeId: id, fork: findExpresswayFork(node, edgeMap), paths }, decks, streets);
  }
  fillConnectorLifts([...paths.values(), ...streetLanes.values()], paths);
  linkMerges(paths);

  return {
    deck: { paths, crosswalks: [], nodes: ground.nodes, nearestLane: createNearestLane([...paths.values()]) },
    driving: { ...ground, paths: joinStreetLanes(ground, paths, streetLanes) },
  };
}

const cache = new WeakMap<LaneNetwork, ExpresswayLanes | null>();

/**
 * プロジェクトの高速道路の車線網（一般道の車線網と同じ単位でキャッシュする）
 * @param project プロジェクト
 * @returns 高速道路の車線網（高速道路の無いマップは null）
 */
export function getProjectExpresswayLanes(project: Pick<MapProject, 'nodes' | 'edges'>): ExpresswayLanes | null {
  const ground = getProjectLaneNetwork(project);
  let lanes = cache.get(ground);
  if (lanes === undefined) {
    lanes = buildExpresswayLanes(project.nodes, project.edges, ground);
    cache.set(ground, lanes);
  }
  return lanes;
}
