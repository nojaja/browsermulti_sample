/**
 * 首都高（高架の自動車専用道路）を、地上の道路とは別のグラフとして取り込む（roppongi_plateau_map §5）
 *
 * 上りと下り・連絡路を、走る向きの付いた別々の線にする。
 */
import { nearestPointOnEdge, splitEdgeAtPoint } from '../../src/domain/index';
import type { MapEdge, MapNode } from '../../src/domain/schema/mapSchema';
import { clampToExtent, type Extent, simplifyLine, type Vec } from './roadGeneralize';

/** 高架の線 1 本（走る向きに並べた OSM の線をつなぐ） */
export interface ExpresswayLine {
  id: string;
  /** 高さ [m]（省略すると、つながる高架どうしの高さを渡す連絡路になる） */
  heightMeters?: number;
  /** 左右に防音壁を立てるか（高架だけ） */
  soundWall?: true;
  /** OSM の線の番号（走る順） */
  ways: number[];
}

/** 出入口（どちらも走る向きに書く） */
export interface ExpresswayRamp {
  id: string;
  /** 案内標識に出す名前 */
  name: string;
  /** 入口（地上 → 高架）か、出口（高架 → 地上）か */
  kind: 'entrance' | 'exit';
  /** つなぐ高架の線の ID */
  line: string;
  /** 始まり・途中・終わりの位置 */
  path: Vec[];
}

/** 首都高の設定 */
export interface ExpresswayPlan {
  /** 本線・連絡路・出入口に照明柱を立てるか */
  deckLights?: true;
  lines: ExpresswayLine[];
  ramps: ExpresswayRamp[];
}

interface Graph {
  nodes: MapNode[];
  edges: MapEdge[];
}

/** 出入口の端と、つなぐ相手との最大の距離 [m] */
const RAMP_REACH = 40;
/** 地上の既存の交差点につなぐ距離 [m]（これより遠ければ、道路を分割して交差点を作る） */
const JUNCTION_REACH = 12;
/** 同じ点とみなす距離 [m] */
const SAME_POINT = 1;
/** 元の線から離れてよい距離 [m]（並ぶ床版がぶつからないよう小さくする） */
const LINE_TOLERANCE = 0.25;

const round2 = (v: number): number => Math.round(v * 100) / 100;
const dist = (a: Vec, b: Vec): number => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** 一方通行の高速道路に共通の設定 */
const EXPRESSWAY_FIELDS = {
  kind: 'road',
  geometryType: 'line',
  medianStyle: 'none',
  sidewalkLeft: 'S1_STANDARD',
  sidewalkRight: 'S1_STANDARD',
  roadClass: 'expressway',
  roadProfile: 'R1_2L',
  onewayDirection: 'forward',
} as const;

/** 高架の線の一部 */
interface Section {
  line: ExpresswayLine;
  points: Vec[];
}

/** OSM の線を、走る順につなぐ */
function joinWays(line: ExpresswayLine, ways: ReadonlyMap<number, Vec[]>): Vec[] {
  return line.ways.reduce<Vec[]>((points, id) => {
    const way = ways.get(id);
    if (!way) throw new Error(`首都高の線が見つかりません: ${line.id}（${id}）`);
    const last = points.at(-1);
    if (!last) return [...way];
    if (dist(last, way[0]) > SAME_POINT) throw new Error(`首都高の線がつながっていません: ${line.id}（${id}）`);
    return [...points, ...way.slice(1)];
  }, []);
}

/** 折れ線の、マップに入る部分（ちょうど端で切る） */
function clipToWorld(points: Vec[], world: Extent): Vec[] {
  const { minX, minY, maxX, maxY } = world;
  const inside = ([x, y]: Vec): boolean => x >= minX && x <= maxX && y >= minY && y <= maxY;
  // 長い区間の途中で切れるよう、細かく刻んでから範囲に入る所を残す
  const dense = points.slice(1).flatMap((b, i): Vec[] => {
    const a = points[i];
    const n = Math.max(1, Math.ceil(dist(a, b) / 5));
    return Array.from({ length: n }, (_, k): Vec => [
      a[0] + ((b[0] - a[0]) * (k + 1)) / n,
      a[1] + ((b[1] - a[1]) * (k + 1)) / n,
    ]);
  });
  const all = [points[0], ...dense];
  const first = all.findIndex(inside);
  if (first < 0) return [];
  // 端をまたぐ 1 点も取り、端の上へ寄せる
  const end = all.length - [...all].reverse().findIndex(inside);
  const crossing = all.slice(Math.max(0, first - 1), end + 1).map((p) => clampToExtent(p, world));
  return crossing.filter((p, i) => i === 0 || dist(p, crossing[i - 1]) > 0);
}

/** 折れ線を、点に最も近い位置で分ける（端に近ければ分けない） */
function splitLine(points: Vec[], at: Vec): Vec[][] {
  const i = points.reduce((best, p, k) => (dist(p, at) < dist(points[best], at) ? k : best), 0);
  const isEnd = dist(points[i], points[0]) <= SAME_POINT || dist(points[i], points[points.length - 1]) <= SAME_POINT;
  return isEnd ? [points] : [points.slice(0, i + 1), points.slice(i)];
}

/** 線の部分を、点の近くを通るものだけ分ける */
function splitSections(sections: Section[], at: Vec, reach: number, lineId?: string): Section[] {
  return sections.flatMap((s) => {
    const isTarget = lineId === undefined || s.line.id === lineId;
    if (!isTarget || Math.min(...s.points.map((p) => dist(p, at))) > reach) return [s];
    return splitLine(s.points, at).map((points) => ({ ...s, points }));
  });
}

/** 点をまとめて接続点にする */
class NodePool {
  readonly nodes: MapNode[] = [];

  /** 同じ位置の接続点を返す（無ければ作る） */
  at(p: Vec): MapNode {
    const found = this.nodes.find((n) => dist([n.x, n.y], p) <= SAME_POINT);
    if (found) return found;
    const node: MapNode = {
      id: `expwy_n${this.nodes.length}`,
      x: round2(p[0]),
      y: round2(p[1]),
      z: 0,
      override: 'none',
    };
    this.nodes.push(node);
    return node;
  }
}

/** 折れ線の途中の点 */
function controlPointsOf(points: readonly Vec[]): Vec[] {
  return points.slice(1, -1).map(([x, y]): Vec => [round2(x), round2(y)]);
}

/** マップの中で行き止まりになる線を、無くなるまで捨てる（出入口の端は行き止まりとみなさない） */
function dropDeadEnds(sections: Section[], keep: readonly Vec[], world: Extent): Section[] {
  const isOpenEnd = (p: Vec, all: Section[]): boolean => {
    const inside = p[0] > world.minX && p[0] < world.maxX && p[1] > world.minY && p[1] < world.maxY;
    const joined = all.filter((s) =>
      [s.points[0], s.points[s.points.length - 1]].some((q) => dist(p, q) <= SAME_POINT),
    );
    return inside && joined.length < 2 && keep.every((k) => dist(k, p) > SAME_POINT);
  };
  const rest = sections.filter(
    (s) => ![s.points[0], s.points[s.points.length - 1]].some((p) => isOpenEnd(p, sections)),
  );
  return rest.length === sections.length ? rest : dropDeadEnds(rest, keep, world);
}

/** 出入口の高架側の端に最も近い、つなぐ線の上の点 */
function deckPoint(sections: readonly Section[], ramp: ExpresswayRamp): Vec {
  const end = ramp.kind === 'exit' ? ramp.path[0] : ramp.path[ramp.path.length - 1];
  const [best] = sections
    .filter((s) => s.line.id === ramp.line)
    .flatMap((s) => s.points)
    .sort((a, b) => dist(a, end) - dist(b, end));
  if (!best || dist(best, end) > RAMP_REACH) throw new Error(`首都高の出入口をつなぐ高架がありません: ${ramp.id}`);
  return best;
}

/** 出入口の地上側をつなぐ交差点（近くに無ければ、最も近い道路を分割して作る） */
function connectStreet(graph: Graph, ramp: ExpresswayRamp): Graph & { nodeId: string } {
  const end = ramp.kind === 'exit' ? ramp.path[ramp.path.length - 1] : ramp.path[0];
  const streets = graph.edges.filter((e) => e.kind === 'road' && e.elevationMode === 'ground');
  const ids = new Set(streets.flatMap((e) => [e.from, e.to]));
  const [node] = graph.nodes.filter((n) => ids.has(n.id)).sort((a, b) => dist([a.x, a.y], end) - dist([b.x, b.y], end));
  if (node && dist([node.x, node.y], end) <= JUNCTION_REACH) return { ...graph, nodeId: node.id };
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  const [hit] = streets
    .map((e) => ({ id: e.id, ...nearestPointOnEdge(e, nodes.get(e.from) as MapNode, nodes.get(e.to) as MapNode, end) }))
    .sort((a, b) => a.distance - b.distance);
  const split =
    hit && hit.distance <= RAMP_REACH && splitEdgeAtPoint(graph, hit.id, hit.point, `expwy_street_${ramp.id}`);
  if (!split) throw new Error(`首都高の出入口をつなぐ道路がありません: ${ramp.id}`);
  return split;
}

/** 出入口を 1 本加える */
function addRamp(graph: Graph, ramp: ExpresswayRamp, deck: MapNode, lights?: true): Graph {
  const { nodeId, ...street } = connectStreet(graph, ramp);
  const [from, to] = ramp.kind === 'exit' ? [deck.id, nodeId] : [nodeId, deck.id];
  const edge: MapEdge = {
    ...EXPRESSWAY_FIELDS,
    id: `expwy_ramp_${ramp.id}`,
    from,
    to,
    controlPoints: controlPointsOf(ramp.path),
    elevationMode: 'ramp',
    interchangeName: ramp.name,
    ...(lights && { deckLights: true }),
  };
  return { ...street, edges: [...street.edges, edge] };
}

/** 高速道路の線を加え、出入口で地上の道路へつなぐ */
export function addExpressway(
  graph: Graph,
  ways: ReadonlyMap<number, Vec[]>,
  plan: ExpresswayPlan,
  world: Extent,
): Graph {
  const lines = plan.lines.map((line): Section => ({ line, points: clipToWorld(joinWays(line, ways), world) }));
  const drawn = lines.filter((s) => s.points.length > 1);
  const exits = plan.ramps.map((ramp) => deckPoint(drawn, ramp));
  // ほかの線の端と、出入口がつながる位置で分ける
  const ends = drawn.flatMap(({ points }) => [points[0], points[points.length - 1]]);
  const atEnds = ends.reduce((all, p) => splitSections(all, p, SAME_POINT), drawn);
  const atRamps = exits.reduce((all, p, i) => splitSections(all, p, SAME_POINT, plan.ramps[i].line), atEnds);
  const sections = dropDeadEnds(atRamps, exits, world);

  const pool = new NodePool();
  const decks = sections.map(({ line, points }, i): MapEdge => {
    const deck = line.heightMeters !== undefined;
    return {
      ...EXPRESSWAY_FIELDS,
      id: `expwy_${line.id}_${sections.slice(0, i).filter((s) => s.line === line).length}`,
      from: pool.at(points[0]).id,
      to: pool.at(points[points.length - 1]).id,
      controlPoints: controlPointsOf(simplifyLine(points, LINE_TOLERANCE)),
      elevationMode: deck ? 'viaduct' : 'ramp',
      ...(deck && { viaductHeightMeters: line.heightMeters, deckProfile: 'smooth' }),
      ...(deck && line.soundWall && { soundWall: true }),
      ...(plan.deckLights && { deckLights: true }),
    };
  });
  const base: Graph = { nodes: [...graph.nodes], edges: [...graph.edges] };
  const joined = plan.ramps.reduce((g, ramp, i) => addRamp(g, ramp, pool.at(exits[i]), plan.deckLights), base);
  return { nodes: [...joined.nodes, ...pool.nodes], edges: [...joined.edges, ...decks] };
}
