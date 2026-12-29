/**
 * 河川エッジ（kind === 'river'）から川の帯を作る（river_and_bridge §2・§3）
 */
import { type Bounds, pointsBounds } from '../math/bounds';
import { densifyPolyline, evaluateEdgeCenterline, offsetPolyline, polylineLength, type Vec2 } from '../road/centerline';
import { groupEdgesByNode } from '../road/edgeIncidence';
import { type TriangleGrid, TriangleGridBuilder, triangleGridContains } from '../road/triangleGrid';
import type { MapEdge, MapNode } from '../schema/mapSchema';

/** 川幅の既定値・下限・上限 [m] */
export const RIVER_DEFAULT_WIDTH = 20;
const RIVER_MIN_WIDTH = 6;
const RIVER_MAX_WIDTH = 80;

/** 帯を四角形に分ける長さの上限 [m] */
const QUAD_LENGTH = 25;

/** 川の帯の四角形（左の縁の 2 点、右の縁の 2 点を一周する順） */
export interface RiverQuad {
  polygon: [Vec2, Vec2, Vec2, Vec2];
  bounds: Bounds;
}

/** 折れ目なくつながる 1 本の川 */
export interface RiverReach {
  line: Vec2[];
  halfWidth: number;
  /** つながっている川の番号（水面の高さをそろえる単位） */
  group: number;
  /** 始点・終点が行き止まりか */
  deadEnds: [boolean, boolean];
  quads: RiverQuad[];
}

/** マップ全体の川 */
export interface RiverNetwork {
  reaches: RiverReach[];
  /** 点が川の帯の中か */
  contains(x: number, y: number): boolean;
}

/**
 * 河川エッジか
 * @param edge エッジ
 * @returns 河川なら true
 */
export function isRiverEdge(edge: Pick<MapEdge, 'kind'>): boolean {
  return edge.kind === 'river';
}

/**
 * 川幅（未指定・数値以外は既定値、範囲外は収める）
 * @param edge エッジ
 * @returns 川幅 [m]
 */
export function riverWidthOf(edge: Pick<MapEdge, 'riverWidthMeters'>): number {
  const width = edge.riverWidthMeters;
  if (width === undefined || !Number.isFinite(width)) return RIVER_DEFAULT_WIDTH;
  return Math.min(RIVER_MAX_WIDTH, Math.max(RIVER_MIN_WIDTH, width));
}

/** ノードごとの河川エッジ */
type Incidence = ReadonlyMap<string, readonly MapEdge[]>;

/** つなぎ終えた川の線と両端のノード */
interface Chain {
  line: Vec2[];
  width: number;
  ends: [string, string];
}

/**
 * ノードをまたいで 1 本につなげる、まだ使っていない次のエッジ
 * @param nodeId 端のノード
 * @param width 川幅
 * @param incidence ノードごとの河川エッジ
 * @param unused 未使用のエッジ
 * @returns 次のエッジ（同じ幅の 2 本だけがつながるノードでなければ undefined）
 */
function nextEdge(
  nodeId: string,
  width: number,
  incidence: Incidence,
  unused: ReadonlySet<MapEdge>,
): MapEdge | undefined {
  const at = incidence.get(nodeId) ?? [];
  if (at.length !== 2) return undefined;
  return at.find((e) => unused.has(e) && riverWidthOf(e) === width);
}

/**
 * エッジを起点に、終点側へ伸ばせるだけ伸ばした線を作る
 * @param chain 伸ばす線（書き換える）
 * @param nodes ノード辞書
 * @param incidence ノードごとの河川エッジ
 * @param unused 未使用のエッジ（使ったものを取り除く）
 */
function extendChain(
  chain: Chain,
  nodes: ReadonlyMap<string, MapNode>,
  incidence: Incidence,
  unused: Set<MapEdge>,
): void {
  let next = nextEdge(chain.ends[1], chain.width, incidence, unused);
  while (next) {
    unused.delete(next);
    const line = riverEdgeLine(next, nodes);
    const isForward = next.from === chain.ends[1];
    chain.line.push(...(isForward ? line : line.reverse()).slice(1));
    chain.ends[1] = isForward ? next.to : next.from;
    next = nextEdge(chain.ends[1], chain.width, incidence, unused);
  }
}

/**
 * 川のエッジの中心線
 * @param edge エッジ
 * @param nodes ノード辞書
 * @returns 点列（端のノードが無ければ空）
 */
export function riverEdgeLine(edge: MapEdge, nodes: ReadonlyMap<string, MapNode>): Vec2[] {
  const [a, b] = [nodes.get(edge.from), nodes.get(edge.to)];
  return a && b ? evaluateEdgeCenterline(edge, a, b) : [];
}

/**
 * 河川エッジを、折れ目なくつながる線へまとめる
 * @param edges 河川エッジ
 * @param nodes ノード辞書
 * @param incidence ノードごとの河川エッジ
 * @returns 川の線
 */
function buildChains(edges: readonly MapEdge[], nodes: ReadonlyMap<string, MapNode>, incidence: Incidence): Chain[] {
  const unused = new Set(edges);
  const chains: Chain[] = [];
  for (const edge of edges) {
    if (!unused.delete(edge)) continue;
    const chain: Chain = { line: riverEdgeLine(edge, nodes), width: riverWidthOf(edge), ends: [edge.from, edge.to] };
    for (let side = 0; side < 2; side++) {
      extendChain(chain, nodes, incidence, unused);
      chain.line.reverse();
      chain.ends.reverse();
    }
    chains.push(chain);
  }
  return chains;
}

/**
 * ノードを共有する川に同じ番号を付ける
 * @param chains 川の線
 * @returns 川ごとの番号
 */
function groupChains(chains: readonly Chain[]): number[] {
  const groups = chains.map((_, i) => i);
  chains.forEach((chain, i) => {
    for (let k = 0; k < i; k++) {
      if (!chains[k].ends.some((id) => chain.ends.includes(id))) continue;
      const [from, to] = [groups[k], groups[i]];
      groups.forEach((g, n) => {
        if (g === from) groups[n] = to;
      });
    }
  });
  return groups;
}

/**
 * 線を左右へ広げた四角形の列
 * @param line 中心線
 * @param halfWidth 川幅の半分
 * @returns 四角形
 */
function buildQuads(line: Vec2[], halfWidth: number): RiverQuad[] {
  const pts = densifyPolyline(line, QUAD_LENGTH);
  const [left, right] = [offsetPolyline(pts, halfWidth), offsetPolyline(pts, -halfWidth)];
  return pts.slice(1).map((_, i) => {
    const polygon: RiverQuad['polygon'] = [left[i], left[i + 1], right[i + 1], right[i]];
    return { polygon, bounds: pointsBounds(polygon) };
  });
}

/**
 * 川ごとの高さを持つ、帯の三角形の格子
 * @param reaches 川
 * @param heightOf 川の高さ
 * @returns 三角形の格子
 */
export function buildRiverGrid(reaches: readonly RiverReach[], heightOf: (reach: RiverReach) => number): TriangleGrid {
  const builder = new TriangleGridBuilder();
  for (const reach of reaches) {
    const z = heightOf(reach);
    for (const { polygon } of reach.quads) {
      const [a, b, c, d] = polygon;
      const v = Float32Array.from([a, b, c, a, c, d].flatMap(([x, y]) => [x, z, y]));
      builder.add(v, 0);
      builder.add(v, 9);
    }
  }
  return builder.build();
}

/**
 * 河川エッジから川の帯を作る
 * @param nodes ノード
 * @param edges エッジ
 * @returns 川（河川エッジが無ければ null）
 */
function buildRiverNetwork(nodes: readonly MapNode[], edges: readonly MapEdge[]): RiverNetwork | null {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const rivers = edges.filter((e) => isRiverEdge(e) && polylineLength(riverEdgeLine(e, nodeMap)) > 0.5);
  if (rivers.length === 0) return null;
  const incidence = groupEdgesByNode(rivers);
  const chains = buildChains(rivers, nodeMap, incidence);
  const groups = groupChains(chains);
  const reaches = chains.map(({ line, width, ends }, i): RiverReach => {
    const [start, end] = ends.map((id) => incidence.get(id)?.length === 1);
    const halfWidth = width / 2;
    return { line, halfWidth, group: groups[i], deadEnds: [start, end], quads: buildQuads(line, halfWidth) };
  });
  const grid = buildRiverGrid(reaches, () => 0);
  return {
    reaches,
    /**
     * 点が川の帯の中か
     * @param x ワールド X
     * @param y ワールド Y
     * @returns 中なら true
     */
    contains: (x, y) => triangleGridContains(grid, x, y),
  };
}

const cache = new WeakMap<readonly MapEdge[], { nodes: readonly MapNode[]; network: RiverNetwork | null }>();

/**
 * 川の帯をキャッシュ付きで返す（ノードかエッジの配列が差し替わったら作り直す）
 * @param nodes ノード
 * @param edges エッジ
 * @returns 川（河川エッジが無ければ null）
 */
export function getRiverNetwork(nodes: readonly MapNode[], edges: readonly MapEdge[]): RiverNetwork | null {
  const hit = cache.get(edges);
  if (hit?.nodes === nodes) return hit.network;
  const network = buildRiverNetwork(nodes, edges);
  cache.set(edges, { nodes, network });
  return network;
}
