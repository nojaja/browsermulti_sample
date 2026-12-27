/**
 * 立入禁止の柵（kind === 'barrier'）で囲んだ範囲（map_architecture_and_editor の「立入禁止の柵」）
 *
 * 柵の線はノードをまたいでつながり、囲い終えた内側へは入れない。囲い終えていない柵は、線そのものだけが通れない。
 */
import { type Bounds, pointsBounds } from '../math/bounds';
import { closestPointOnSegment } from '../math/scalar';
import type { MapEdge, MapNode } from '../schema/mapSchema';
import { evaluateEdgeCenterline, type Vec2 } from './centerline';
import { groupEdgesByNode } from './edgeIncidence';

/** 柵が囲われていないことを示す検査コード（エディタの Linter と lint:map で共通） */
export const BARRIER_NOT_CLOSED = 'BARRIER_NOT_CLOSED';

/** 押し戻した位置と、柵から外へ向かう単位ベクトル */
export interface BarrierPush {
  x: number;
  y: number;
  nx: number;
  ny: number;
}

/** マップ全体の立入禁止の柵 */
export interface BarrierZones {
  /** 柵の線（描画用） */
  lines: readonly Vec2[][];
  /**
   * 円が立入禁止の範囲に触れるか
   * @param x 中心 X
   * @param y 中心 Y
   * @param radius 半径 [m]
   * @returns 触れるなら true
   */
  blocks(x: number, y: number, radius: number): boolean;
  /**
   * 立入禁止の範囲に触れた円を、最も近い柵の外側へ押し戻す
   * @param x 中心 X
   * @param y 中心 Y
   * @param radius 半径 [m]
   * @returns 押し戻した位置（触れていなければ null）
   */
  pushOut(x: number, y: number, radius: number): BarrierPush | null;
}

/** ノードでつながった柵のひとまとまり */
interface BarrierGroup {
  lines: Vec2[][];
  bounds: Bounds;
  /** 囲い終えているか */
  closed: boolean;
}

/**
 * 立入禁止の柵か
 * @param edge エッジ
 * @returns 柵なら true
 */
export function isBarrierEdge(edge: Pick<MapEdge, 'kind'>): boolean {
  return edge.kind === 'barrier';
}

/**
 * 柵がつながりきっていないノード（つながる柵が奇数本。すべてのノードが偶数本なら、どの柵も輪の一部になる）
 * @param nodes ノード
 * @param edges エッジ
 * @returns ノード
 */
export function findOpenBarrierNodes(nodes: readonly MapNode[], edges: readonly MapEdge[]): MapNode[] {
  const incidence = groupEdgesByNode(edges.filter(isBarrierEdge));
  return nodes.filter((n) => (incidence.get(n.id)?.length ?? 0) % 2 === 1);
}

/**
 * ノードでつながる柵ごとに分ける
 * @param edges 柵のエッジ
 * @returns まとまりごとのエッジ
 */
function connectedGroups(edges: readonly MapEdge[]): MapEdge[][] {
  const incidence = groupEdgesByNode(edges);
  const seen = new Set<MapEdge>();
  return edges.flatMap((start) => {
    if (seen.has(start)) return [];
    seen.add(start);
    const group = [start];
    // 走査中に見つけた柵を後ろへ足していく
    for (const edge of group) {
      for (const next of [edge.from, edge.to].flatMap((id) => incidence.get(id) ?? [])) {
        if (seen.has(next)) continue;
        seen.add(next);
        group.push(next);
      }
    }
    return [group];
  });
}

/**
 * 柵を 1 本ずつたどり、始点へ戻るまでの輪にする（たどった柵は残りから除く）
 * @param start 最初の柵
 * @param rest まだたどっていない柵
 * @param nodeMap ノード
 * @returns 輪の頂点
 */
function traceRing(start: MapEdge, rest: Set<MapEdge>, nodeMap: ReadonlyMap<string, MapNode>): Vec2[] {
  const ring: Vec2[] = [];
  let at: string = start.from;
  let edge: MapEdge | undefined = start;
  while (edge) {
    rest.delete(edge);
    const { from, to }: MapEdge = edge;
    const line = evaluateEdgeCenterline(edge, nodeMap.get(from) as MapNode, nodeMap.get(to) as MapNode);
    ring.push(...(from === at ? line : line.reverse()));
    const end: string = from === at ? to : from;
    at = end;
    edge = end === start.from ? undefined : [...rest].find((e) => e.from === end || e.to === end);
  }
  return ring;
}

/**
 * 囲い終えた柵を、1 周ずつの輪に分ける
 * @param group つながった柵（どのノードにも偶数本がつながる）
 * @param nodeMap ノード
 * @returns 輪ごとの頂点
 */
function traceRings(group: readonly MapEdge[], nodeMap: ReadonlyMap<string, MapNode>): Vec2[][] {
  const rest = new Set(group);
  return group.flatMap((start) => (rest.has(start) ? [traceRing(start, rest, nodeMap)] : []));
}

/**
 * 立入禁止の柵で囲い終えた範囲の輪郭を返す（描画用。囲い終えていない柵は含まない）
 * @param nodes ノード
 * @param edges エッジ
 * @returns 輪郭ごとの頂点
 */
export function barrierRings(nodes: readonly MapNode[], edges: readonly MapEdge[]): Vec2[][] {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const barriers = edges.filter((e) => isBarrierEdge(e) && nodeMap.has(e.from) && nodeMap.has(e.to));
  const open = new Set(findOpenBarrierNodes(nodes, barriers).map((n) => n.id));
  return connectedGroups(barriers)
    .filter((group) => !group.some((e) => open.has(e.from) || open.has(e.to)))
    .flatMap((group) => traceRings(group, nodeMap));
}

/**
 * 点から +X へ伸ばした半直線が、折れ線と交わる回数
 * @param line 折れ線
 * @param x 点 X
 * @param y 点 Y
 * @returns 回数
 */
function countCrossings(line: readonly Vec2[], x: number, y: number): number {
  let count = 0;
  for (let i = 1; i < line.length; i++) {
    const [[ax, ay], [bx, by]] = [line[i - 1], line[i]];
    if (ay > y !== by > y && x < ax + ((y - ay) * (bx - ax)) / (by - ay)) count++;
  }
  return count;
}

/**
 * 点が囲いの内側か（柵の線との交差の偶奇で決める）
 * @param group 柵のまとまり
 * @param x 点 X
 * @param y 点 Y
 * @returns 内側なら true
 */
function isInside(group: BarrierGroup, x: number, y: number): boolean {
  return group.closed && group.lines.reduce((sum, line) => sum + countCrossings(line, x, y), 0) % 2 === 1;
}

/**
 * 柵の上で最も近い点
 * @param group 柵のまとまり
 * @param x 点 X
 * @param y 点 Y
 * @returns 最も近い点と距離
 */
function closestOnGroup(group: BarrierGroup, x: number, y: number): { x: number; y: number; dist: number } {
  let best = { x, y, dist: Infinity };
  for (const line of group.lines) {
    for (let i = 1; i < line.length; i++) {
      const hit = closestPointOnSegment(x, y, ...line[i - 1], ...line[i]);
      if (hit.dist < best.dist) best = hit;
    }
  }
  return best;
}

/**
 * 点が、まとまりの外接矩形を radius だけ広げた範囲の中か
 * @param group 柵のまとまり
 * @param x 点 X
 * @param y 点 Y
 * @param radius 広げる距離
 * @returns 中なら true
 */
function isNear(group: BarrierGroup, x: number, y: number, radius: number): boolean {
  const { bounds } = group;
  return x > bounds.minX - radius && x < bounds.maxX + radius && y > bounds.minY - radius && y < bounds.maxY + radius;
}

/**
 * 1 つのまとまりから押し戻す
 * @param group 柵のまとまり
 * @param x 中心 X
 * @param y 中心 Y
 * @param radius 半径 [m]
 * @returns 押し戻した位置（触れていなければ null）
 */
function pushOutOf(group: BarrierGroup, x: number, y: number, radius: number): BarrierPush | null {
  if (!isNear(group, x, y, radius)) return null;
  const inside = isInside(group, x, y);
  const hit = closestOnGroup(group, x, y);
  if (!inside && hit.dist >= radius) return null;
  // 柵の真上では向きが決まらないので、外接矩形の中心から離れる向きにする
  const { minX, maxX, minY, maxY } = group.bounds;
  const from = hit.dist > 1e-6 ? { x: hit.x, y: hit.y } : { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
  const side = inside && hit.dist > 1e-6 ? -1 : 1;
  const length = Math.hypot(x - from.x, y - from.y) || 1;
  const [nx, ny] = [((x - from.x) / length) * side, ((y - from.y) / length) * side];
  return { x: hit.x + nx * radius, y: hit.y + ny * radius, nx, ny };
}

/**
 * マップの立入禁止の柵を集める
 * @param nodes ノード
 * @param edges エッジ
 * @returns 柵（無ければ null）
 */
export function buildBarrierZones(nodes: readonly MapNode[], edges: readonly MapEdge[]): BarrierZones | null {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const barriers = edges.filter((e) => isBarrierEdge(e) && nodeMap.has(e.from) && nodeMap.has(e.to));
  if (barriers.length === 0) return null;
  const open = new Set(findOpenBarrierNodes(nodes, barriers).map((n) => n.id));
  const groups = connectedGroups(barriers).map((group): BarrierGroup => {
    const lines = group.map((e) =>
      evaluateEdgeCenterline(e, nodeMap.get(e.from) as MapNode, nodeMap.get(e.to) as MapNode),
    );
    return {
      lines,
      bounds: pointsBounds(lines.flat()),
      closed: !group.some((e) => open.has(e.from) || open.has(e.to)),
    };
  });
  return {
    lines: groups.flatMap((g) => g.lines),
    /** @inheritdoc */
    blocks: (x, y, radius) =>
      groups.some((g) => isNear(g, x, y, radius) && (isInside(g, x, y) || closestOnGroup(g, x, y).dist < radius)),
    /** @inheritdoc */
    pushOut: (x, y, radius) =>
      groups.reduce<BarrierPush | null>((push, g) => pushOutOf(g, push?.x ?? x, push?.y ?? y, radius) ?? push, null),
  };
}
