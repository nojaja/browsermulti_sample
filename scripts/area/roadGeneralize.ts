/**
 * 実際の道路・線路の線を、ゲーム用の道路グラフの粗さへまとめる
 *
 * 上下線が別々の線になっている道路は、太く塗ってから中心の骨格を取り出すことで 1 本にする。
 */
import { pointsBounds } from '../../src/domain/math/bounds';

export type Vec = [number, number];

/** 入力の線（ワールド座標） */
export interface SourceLine {
  points: Vec[];
  /** 重要な道路ほど小さい値（0 = 国道など） */
  rank: number;
  lanes: number;
}

/** まとめた後の線 */
export interface GraphEdge {
  from: number;
  to: number;
  points: Vec[];
}

export interface LineGraph {
  nodes: Vec[];
  edges: GraphEdge[];
}

/** 塗る範囲 */
export interface Extent {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

const CELL = 2;
/** マップの端の外まで塗る幅 [m]（端の近くで骨格が縮んだり曲がったりしないようにする） */
const PAINT_MARGIN = 90;
/** 端の手前で終わる線を、マップの端まで延ばす距離 [m] */
const EDGE_REACH = 40;
/** これより近い交差点は 1 つにまとめ、端へ出る枝がこれより短ければ除く [m] */
const MIN_EDGE_LENGTH = 34;
const dist = (a: Vec, b: Vec): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** 点から線分への距離 */
export function segmentDistance(p: Vec, a: Vec, b: Vec): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2));
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t);
}

/** 点から折れ線への距離 */
export function lineDistance(p: Vec, points: readonly Vec[]): number {
  let best = Infinity;
  for (let i = 1; i < points.length; i++) best = Math.min(best, segmentDistance(p, points[i - 1], points[i]));
  return best;
}

export const lineLength = (points: readonly Vec[]): number =>
  points.slice(1).reduce((sum, p, i) => sum + dist(points[i], p), 0);

/** 折れ線上を一定間隔で並ぶ点 */
export function samplePoints(points: readonly Vec[], step: number): Vec[] {
  const out: Vec[] = [];
  for (let i = 1; i < points.length; i++) {
    const n = Math.max(1, Math.ceil(dist(points[i - 1], points[i]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push([
        points[i - 1][0] + (points[i][0] - points[i - 1][0]) * t,
        points[i - 1][1] + (points[i][1] - points[i - 1][1]) * t,
      ]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

/** 折れ線の点を減らす（Ramer-Douglas-Peucker） */
export function simplifyLine(points: Vec[], tolerance: number): Vec[] {
  if (points.length < 3) return points;
  const last = points[points.length - 1];
  let index = 0;
  let worst = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const d = segmentDistance(points[i], points[0], last);
    if (d > worst) [worst, index] = [d, i];
  }
  if (worst <= tolerance) return [points[0], last];
  return [
    ...simplifyLine(points.slice(0, index + 1), tolerance).slice(0, -1),
    ...simplifyLine(points.slice(index), tolerance),
  ];
}

/** 塗りつぶし用の格子 */
class Mask {
  readonly cols: number;
  readonly rows: number;
  readonly data: Uint8Array;

  constructor(readonly extent: Extent) {
    this.cols = Math.ceil((extent.maxX - extent.minX) / CELL);
    this.rows = Math.ceil((extent.maxY - extent.minY) / CELL);
    this.data = new Uint8Array(this.cols * this.rows);
  }

  /** 折れ線を指定の半径で塗る */
  paint(points: readonly Vec[], radius: number): void {
    const r = Math.ceil(radius / CELL);
    for (const [x, y] of samplePoints(points, CELL)) {
      const cx = Math.floor((x - this.extent.minX) / CELL);
      const cy = Math.floor((y - this.extent.minY) / CELL);
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const px = cx + dx;
          const py = cy + dy;
          // 外周 1 セルは空けておき、細線化で配列の外を見ないようにする
          if (px < 1 || py < 1 || px >= this.cols - 1 || py >= this.rows - 1) continue;
          if ((dx * dx + dy * dy) * CELL * CELL <= radius * radius) this.data[py * this.cols + px] = 1;
        }
      }
    }
  }

  /** 条件に合うセルを塗る（外周 1 セルは空けておく） */
  fill(test: (p: Vec) => boolean): void {
    for (let y = 1; y < this.rows - 1; y++) {
      for (let x = 1; x < this.cols - 1; x++) {
        const i = y * this.cols + x;
        if (test(this.center(i))) this.data[i] = 1;
      }
    }
  }

  /** 指定の面積より小さい穴（上下線の間の隙間など）を埋める */
  fillHoles(maxArea: number): void {
    const seen = new Uint8Array(this.data.length);
    for (let s = 0; s < this.data.length; s++) {
      if (this.data[s] || seen[s]) continue;
      const stack = [s];
      const cells: number[] = [];
      seen[s] = 1;
      while (stack.length > 0) {
        const i = stack.pop() as number;
        cells.push(i);
        const x = i % this.cols;
        for (const j of [x > 0 ? i - 1 : -1, x < this.cols - 1 ? i + 1 : -1, i - this.cols, i + this.cols]) {
          if (j < 0 || j >= this.data.length || seen[j] || this.data[j]) continue;
          seen[j] = 1;
          stack.push(j);
        }
      }
      if (cells.length * CELL * CELL < maxArea) for (const i of cells) this.data[i] = 1;
    }
  }

  /** 8 近傍（北から時計回り）のセル番号 */
  around(i: number): number[] {
    const c = this.cols;
    return [i - c, i - c + 1, i + 1, i + c + 1, i + c, i + c - 1, i - 1, i - c - 1];
  }

  /** 幅 1 の骨格まで細める（Zhang-Suen） */
  thin(): void {
    let changed = true;
    while (changed) {
      changed = false;
      for (const pass of [0, 1]) {
        const remove: number[] = [];
        for (let i = 0; i < this.data.length; i++) {
          if (!this.data[i]) continue;
          const n = this.around(i).map((j) => this.data[j]);
          const count = n.reduce((a, b) => a + b, 0);
          if (count < 2 || count > 6) continue;
          let turns = 0;
          for (let k = 0; k < 8; k++) if (!n[k] && n[(k + 1) % 8]) turns++;
          if (turns !== 1) continue;
          const [a, b] =
            pass === 0 ? [n[0] * n[2] * n[4], n[2] * n[4] * n[6]] : [n[0] * n[2] * n[6], n[0] * n[4] * n[6]];
          if (a === 0 && b === 0) remove.push(i);
        }
        for (const i of remove) this.data[i] = 0;
        if (remove.length > 0) changed = true;
      }
    }
  }

  center(i: number): Vec {
    return [
      this.extent.minX + ((i % this.cols) + 0.5) * CELL,
      this.extent.minY + (Math.floor(i / this.cols) + 0.5) * CELL,
    ];
  }

  /** 骨格を、分岐点・端点を頂点とするグラフにする */
  trace(): LineGraph {
    const neighbors = (i: number): number[] => {
      const n = this.around(i);
      // 縦横でつながる相手がいる斜めの隣は、同じ道の重複なので除く
      return n.filter((j, k) => this.data[j] && (k % 2 === 0 || (!this.data[n[k - 1]] && !this.data[n[(k + 1) % 8]])));
    };
    const nodeOf = new Map<number, number>();
    const nodes: Vec[] = [];
    for (let i = 0; i < this.data.length; i++) {
      if (this.data[i] && neighbors(i).length !== 2) {
        nodeOf.set(i, nodes.length);
        nodes.push(this.center(i));
      }
    }
    const edges: GraphEdge[] = [];
    const used = new Set<string>();
    for (const [start, from] of nodeOf) {
      for (const first of neighbors(start)) {
        if (used.has(`${start}>${first}`)) continue;
        const cells = [start, first];
        while (!nodeOf.has(cells[cells.length - 1])) {
          const [prev, cur] = cells.slice(-2);
          const next = neighbors(cur).find((j) => j !== prev);
          if (next === undefined) break;
          cells.push(next);
        }
        const end = cells[cells.length - 1];
        const to = nodeOf.get(end);
        if (to === undefined) continue;
        used.add(`${start}>${first}`).add(`${end}>${cells[cells.length - 2]}`);
        edges.push({ from, to, points: cells.map((c) => this.center(c)) });
      }
    }
    return { nodes, edges };
  }
}

/** 頂点ごとの接続数 */
function degrees(graph: LineGraph): number[] {
  const deg = graph.nodes.map(() => 0);
  for (const e of graph.edges) {
    deg[e.from]++;
    deg[e.to]++;
  }
  return deg;
}

/** 端点を頂点の位置に合わせ直す */
function snapEnds(graph: LineGraph): void {
  for (const e of graph.edges) {
    e.points = [graph.nodes[e.from], ...e.points.slice(1, -1), graph.nodes[e.to]];
  }
}

/** 移動した頂点を通り過ぎて戻る部分を捨てる（始点から reach までの間で、頂点に最も近づく点から始める） */
function dropOvershoot(points: readonly Vec[], node: Vec, reach: number): Vec[] {
  let best = 0;
  let travelled = 0;
  for (let i = 1; i < points.length - 1; i++) {
    travelled += dist(points[i - 1], points[i]);
    if (travelled > reach) break;
    if (dist(points[i], node) < dist(points[best], node)) best = i;
  }
  // 頂点の直近に残る点は、向きを乱すだけなので除く
  const rest = points.slice(best + 1, -1);
  const far = rest.findIndex((p) => dist(p, node) >= reach * 0.4);
  return [node, ...(far < 0 ? [] : rest.slice(far)), points[points.length - 1]];
}

/** 短い線を縮めて、近すぎる交差点を 1 つにまとめる */
function collapseShortEdges(graph: LineGraph, minLength: number): void {
  for (;;) {
    let best: GraphEdge | undefined;
    for (const e of graph.edges) {
      if (
        e.from !== e.to &&
        dist(graph.nodes[e.from], graph.nodes[e.to]) < minLength &&
        lineLength(e.points) < minLength * 1.6
      ) {
        if (!best || lineLength(e.points) < lineLength(best.points)) best = e;
      }
    }
    if (!best) break;
    const { from, to } = best;
    const deg = degrees(graph);
    const w = deg[from] / (deg[from] + deg[to]);
    graph.nodes[from] = [
      graph.nodes[from][0] * w + graph.nodes[to][0] * (1 - w),
      graph.nodes[from][1] * w + graph.nodes[to][1] * (1 - w),
    ];
    graph.edges = graph.edges.filter((e) => e !== best);
    for (const e of graph.edges) {
      if (e.from === to) e.from = from;
      if (e.to === to) e.to = from;
    }
    for (const e of graph.edges) {
      if (e.from === from) e.points = dropOvershoot(e.points, graph.nodes[from], minLength * 2);
      if (e.to === from) e.points = dropOvershoot([...e.points].reverse(), graph.nodes[from], minLength * 2).reverse();
    }
    snapEnds(graph);
  }
  // 同じ 2 点を結ぶ重複と、小さな輪を除く
  const seen = new Map<string, GraphEdge>();
  for (const e of [...graph.edges].sort((a, b) => lineLength(a.points) - lineLength(b.points))) {
    const key = [Math.min(e.from, e.to), Math.max(e.from, e.to)].join('-');
    const other = seen.get(key);
    const mid = e.points[Math.floor(e.points.length / 2)];
    if (e.from === e.to || (other && lineDistance(mid, other.points) < minLength)) {
      graph.edges = graph.edges.filter((x) => x !== e);
    } else if (!other) seen.set(key, e);
  }
}

/** 接続が 2 本だけの頂点をなくし、前後の線をつなぐ */
function joinThroughNodes(graph: LineGraph): void {
  for (let n = 0; n < graph.nodes.length; n++) {
    const touching = graph.edges.filter((e) => e.from === n || e.to === n);
    if (touching.length !== 2 || touching.some((e) => e.from === e.to)) continue;
    const [a, b] = touching;
    const head = a.to === n ? a.points : [...a.points].reverse();
    const tail = b.from === n ? b.points : [...b.points].reverse();
    const from = a.to === n ? a.from : a.to;
    const to = b.from === n ? b.to : b.from;
    if (from === to) continue;
    graph.edges = graph.edges.filter((e) => e !== a && e !== b);
    graph.edges.push({ from, to, points: [...head, ...tail.slice(1)] });
  }
}

/** マップの中から、最も近い端までの距離（端の上は 0、外は負） */
function edgeDistance([x, y]: Vec, world: Extent): number {
  return Math.min(x - world.minX, world.maxX - x, y - world.minY, world.maxY - y);
}

/** 行き止まりを取り除く（マップの端まで届く道は残す） */
function pruneDeadEnds(graph: LineGraph, world: Extent): void {
  for (;;) {
    const deg = degrees(graph);
    const isDead = (n: number): boolean => deg[n] === 1 && edgeDistance(graph.nodes[n], world) > 0;
    const kept = graph.edges.filter((e) => !isDead(e.from) && !isDead(e.to));
    if (kept.length === graph.edges.length) return;
    graph.edges = kept;
  }
}

/** 交差点の近くの途中点を除き、交差点へまっすぐ入るようにする（近い 2 点を結ぶ短い線はそのまま直線になる） */
function straightenArms(graph: LineGraph, radius: number): void {
  for (const e of graph.edges) {
    const [a, b] = [graph.nodes[e.from], graph.nodes[e.to]];
    e.points = [a, ...e.points.slice(1, -1).filter((p) => dist(p, a) >= radius && dist(p, b) >= radius), b];
  }
}

/** 頂点から出る線の向き */
function edgeDirection(e: GraphEdge, node: number): number {
  const pts = e.from === node ? e.points : [...e.points].reverse();
  const ahead = pts.find((p) => dist(p, pts[0]) >= 30) ?? pts[pts.length - 1];
  return Math.atan2(ahead[1] - pts[0][1], ahead[0] - pts[0][0]);
}

/** 交差点で鋭角に並ぶ 2 本のうち、短い方を取り除く */
function removeAcuteEdges(graph: LineGraph, minAngle: number): void {
  for (;;) {
    let victim: GraphEdge | undefined;
    for (let n = 0; n < graph.nodes.length && !victim; n++) {
      const arms = graph.edges.filter((e) => e.from === n || e.to === n);
      for (let i = 0; i < arms.length && !victim; i++) {
        for (let k = i + 1; k < arms.length && !victim; k++) {
          const diff = Math.abs(edgeDirection(arms[i], n) - edgeDirection(arms[k], n));
          if (Math.min(diff, Math.PI * 2 - diff) >= minAngle) continue;
          victim = lineLength(arms[i].points) < lineLength(arms[k].points) ? arms[i] : arms[k];
        }
      }
    }
    if (!victim) return;
    graph.edges = graph.edges.filter((e) => e !== victim);
  }
}

/** 範囲から外側へ出ている距離（中なら 0） */
function outsideDistance([x, y]: Vec, area: Extent): number {
  return Math.max(0, area.minX - x, x - area.maxX, area.minY - y, y - area.maxY);
}

/** 範囲の外の点を、最も近い端の上へ寄せる */
export function clampToExtent([x, y]: Vec, area: Extent): Vec {
  return [Math.max(area.minX, Math.min(area.maxX, x)), Math.max(area.minY, Math.min(area.maxY, y))];
}

/** 範囲の中の点から、最も近い端へ下ろした点 */
function nearestEdgePoint([x, y]: Vec, area: Extent): Vec {
  const sides: Vec[] = [
    [area.minX, y],
    [area.maxX, y],
    [x, area.minY],
    [x, area.maxY],
  ];
  return sides.reduce((best, p) => (dist(p, [x, y]) < dist(best, [x, y]) ? p : best));
}

/** 中から始まる折れ線の終わりを、マップの端にそろえる（外へ出れば端で切り、わずかに届かなければ延ばす） */
function endAtEdge(points: readonly Vec[], world: Extent): Vec[] {
  const out = points.findIndex((p) => outsideDistance(p, world) > 0);
  if (out > 0) return [...points.slice(0, out), clampToExtent(points[out], world)];
  const last = points[points.length - 1];
  const gap = edgeDistance(last, world);
  return gap > 0 && gap <= EDGE_REACH ? [...points, nearestEdgePoint(last, world)] : [...points];
}

/** 端の手前で終わる道を、マップの端まで延ばす（骨格のひげは延ばさない） */
function extendToEdge(graph: LineGraph, world: Extent): void {
  const deg = degrees(graph);
  for (const e of graph.edges) {
    if (lineLength(e.points) < MIN_EDGE_LENGTH) continue;
    for (const side of ['from', 'to'] as const) {
      const gap = edgeDistance(graph.nodes[e[side]], world);
      if (deg[e[side]] !== 1 || gap <= 0 || gap > EDGE_REACH) continue;
      const end = nearestEdgePoint(graph.nodes[e[side]], world);
      graph.nodes[e[side]] = end;
      e.points = side === 'from' ? [end, ...e.points] : [...e.points, end];
    }
  }
}

/** 折れ線のうち、範囲の中を通る部分だけを取り出す */
export function clipToExtent(points: readonly Vec[], area: Extent): Vec[][] {
  const parts: Vec[][] = [];
  let part: Vec[] = [];
  // 元の頂点も残るよう、線分ごとに細かく刻む
  const dense = points.slice(1).flatMap((b, i) => samplePoints([points[i], b], 2));
  for (const p of dense) {
    if (outsideDistance(p, area) === 0) part.push(p);
    else if (part.length > 0) {
      parts.push(part);
      part = [];
    }
  }
  if (part.length > 0) parts.push(part);
  return parts.filter((line) => lineLength(line) >= 10);
}

/** マップの外を通る部分を除き、道をちょうど端で切る（外へ出て戻る道は、中の部分ごとに分ける） */
function trimOutside(graph: LineGraph, world: Extent): void {
  const addNode = (p: Vec): number => graph.nodes.push(p) - 1;
  graph.edges = graph.edges.flatMap((e): GraphEdge[] => {
    const samples = samplePoints(e.points, 4);
    const isInside = samples.map((p) => outsideDistance(p, world) === 0);
    if (isInside.every(Boolean)) return [e];
    const starts = samples.flatMap((_, i) => (isInside[i] && !isInside[i - 1] ? [i] : []));
    return starts.map((start) => {
      const next = isInside.indexOf(false, start);
      const end = next < 0 ? samples.length : next;
      const points = samples.slice(start, end);
      if (start > 0) points.unshift(clampToExtent(samples[start - 1], world));
      if (end < samples.length) points.push(clampToExtent(samples[end], world));
      return {
        from: start > 0 ? addNode(points[0]) : e.from,
        to: end < samples.length ? addNode(points[points.length - 1]) : e.to,
        points,
      };
    });
  });
}

/** 端の近くの交差点から、マップの端へ出る短い枝を除く（残りが 2 本以上ある交差点だけ） */
function dropEdgeStubs(graph: LineGraph): void {
  for (const e of [...graph.edges]) {
    const deg = degrees(graph);
    const [low, high] = [deg[e.from], deg[e.to]].sort((a, b) => a - b);
    if (low === 1 && high >= 3 && lineLength(e.points) < MIN_EDGE_LENGTH)
      graph.edges = graph.edges.filter((x) => x !== e);
  }
}

/** プレイ可能エリアを通る道につながらない道を除く */
function keepConnected(graph: LineGraph, playable: Extent): void {
  const reached = new Set(
    graph.edges
      .filter((e) => samplePoints(e.points, 4).some((p) => outsideDistance(p, playable) === 0))
      .flatMap((e) => [e.from, e.to]),
  );
  for (let size = -1; size !== reached.size;) {
    size = reached.size;
    for (const e of graph.edges) if (reached.has(e.from) || reached.has(e.to)) reached.add(e.from).add(e.to);
  }
  graph.edges = graph.edges.filter((e) => reached.has(e.from));
}

/** 塗りつぶし用の格子を、マップの端の外まで含めて作る */
function createMask(world: Extent): Mask {
  return new Mask({
    minX: world.minX - PAINT_MARGIN,
    minY: world.minY - PAINT_MARGIN,
    maxX: world.maxX + PAINT_MARGIN,
    maxY: world.maxY + PAINT_MARGIN,
  });
}

/** 使われなくなった頂点を詰める */
function compact(graph: LineGraph): LineGraph {
  const used = [...new Set(graph.edges.flatMap((e) => [e.from, e.to]))].sort((a, b) => a - b);
  const index = new Map(used.map((n, i) => [n, i]));
  return {
    nodes: used.map((n) => graph.nodes[n]),
    edges: graph.edges.map((e) => ({ ...e, from: index.get(e.from) as number, to: index.get(e.to) as number })),
  };
}

/** まっすぐ続く線同士をつなぎ、1 本の通りにする */
export function joinStrokes(lines: readonly SourceLine[]): SourceLine[] {
  const pool = lines.map((l) => ({ ...l, points: [...l.points] }));
  const angle = (a: Vec, b: Vec): number => Math.atan2(b[1] - a[1], b[0] - a[0]);
  for (let i = 0; i < pool.length; i++) {
    for (let k = 0; k < pool.length; k++) {
      const a = pool[i].points;
      if (k === i || pool[k].points.length < 2) continue;
      const end = a[a.length - 1];
      const candidate = pool[k].points;
      const b =
        dist(candidate[0], end) < 0.5
          ? candidate
          : dist(candidate[candidate.length - 1], end) < 0.5
            ? [...candidate].reverse()
            : null;
      if (!b) continue;
      const turn = Math.abs(angle(a[a.length - 2], end) - angle(b[0], b[1]));
      if (Math.min(turn, Math.PI * 2 - turn) > Math.PI / 6) continue;
      pool[i].points = [...a, ...b.slice(1)];
      pool.splice(k, 1);
      if (k < i) i--;
      k = -1;
    }
  }
  return pool;
}

/** 細街路のうち、既にある道から離れて並ぶ長い通りだけを選ぶ */
export function selectMinorStreets(
  majors: readonly SourceLine[],
  minors: readonly SourceLine[],
  spacing: number,
  minLength: number,
): Vec[][] {
  // 向きを変えて 2 回つなぎ、両端とも伸ばす
  const once = joinStrokes(minors).map((l) => ({ ...l, points: [...l.points].reverse() }));
  const strokes = joinStrokes(once).filter((s) => lineLength(s.points) >= minLength);
  strokes.sort((a, b) => lineLength(b.points) - lineLength(a.points) || a.points[0][0] - b.points[0][0]);
  const accepted: Vec[][] = majors.map((m) => m.points);
  const chosen: Vec[][] = [];
  for (const { points } of strokes) {
    const samples = samplePoints(points, 8);
    const box = pointsBounds(points);
    const near = accepted.filter((l) => {
      const b = pointsBounds(l);
      return (
        b.minX - spacing < box.maxX &&
        b.maxX + spacing > box.minX &&
        b.minY - spacing < box.maxY &&
        b.maxY + spacing > box.minY
      );
    });
    const free = samples.filter((p) => near.every((l) => lineDistance(p, l) > spacing)).length;
    if (free / samples.length < 0.55) continue;
    accepted.push(points);
    chosen.push(points);
  }
  return chosen;
}

/** 道路の線を、上下線をまとめた道路グラフにする（プレイ可能エリアの外も、マップの端まで作る） */
export function buildRoadGraph(
  majors: readonly SourceLine[],
  minors: readonly SourceLine[],
  world: Extent,
  playable: Extent,
): LineGraph {
  const mask = createMask(world);
  for (const m of majors) mask.paint(m.points, 13);
  mask.fillHoles(1500);
  for (const points of selectMinorStreets(majors, minors, 38, 90)) mask.paint(points, 5);
  mask.fillHoles(500);
  mask.thin();
  const graph = mask.trace();
  extendToEdge(graph, world);
  pruneDeadEnds(graph, world);
  joinThroughNodes(graph);
  collapseShortEdges(graph, MIN_EDGE_LENGTH);
  pruneDeadEnds(graph, world);
  joinThroughNodes(graph);
  trimOutside(graph, world);
  straightenArms(graph, 30);
  removeAcuteEdges(graph, Math.PI / 6);
  dropEdgeStubs(graph);
  pruneDeadEnds(graph, world);
  keepConnected(graph, playable);
  joinThroughNodes(graph);
  for (const e of graph.edges) e.points = simplifyLine(e.points, 4);
  return compact(graph);
}

/** 複々線などの束を、マップの端から端までの 1 本の線にまとめる */
export function buildTrunkLine(lines: readonly Vec[][], world: Extent, playable: Extent): Vec[] {
  const mask = createMask(world);
  for (const points of lines) mask.paint(points, 14);
  mask.fillHoles(4000);
  mask.thin();
  const best = longestPath(mask.trace());
  // プレイ可能エリアの中から両側へたどり、マップの端で切る
  const middle = best.findIndex((p) => outsideDistance(p, playable) === 0) + 1;
  const head = endAtEdge(best.slice(0, middle).reverse(), world).reverse();
  return simplifyLine([...head, ...endAtEdge(best.slice(middle - 1), world).slice(1)], 5);
}

/** 細長い範囲の骨格のうち、最も長くつながる線（範囲の端より、幅の半分ほど内側で終わる） */
export function skeletonLine(extent: Extent, isInArea: (p: Vec) => boolean): Vec[] {
  const mask = new Mask(extent);
  mask.fill(isInArea);
  mask.thin();
  return longestPath(mask.trace());
}

/** グラフの中で、最も長くつながる線 */
function longestPath(graph: LineGraph): Vec[] {
  // 最も離れた 2 端点を結ぶ最短経路が本線になる
  const shortest = (start: number): { cost: number[]; via: Array<GraphEdge | undefined> } => {
    const cost = graph.nodes.map(() => Infinity);
    const via: Array<GraphEdge | undefined> = graph.nodes.map(() => undefined);
    cost[start] = 0;
    for (let changed = true; changed;) {
      changed = false;
      for (const e of graph.edges) {
        const len = lineLength(e.points);
        for (const [a, b] of [
          [e.from, e.to],
          [e.to, e.from],
        ]) {
          if (cost[a] + len < cost[b] - 1e-6) {
            cost[b] = cost[a] + len;
            via[b] = e;
            changed = true;
          }
        }
      }
    }
    return { cost, via };
  };
  const farthest = (cost: number[]): number =>
    cost.reduce(
      (best, c, i) => (Number.isFinite(c) && c > (Number.isFinite(cost[best]) ? cost[best] : -1) ? i : best),
      0,
    );
  // 途切れた断片ではなく、最も長くつながる塊を選ぶ
  let best: Vec[] = [];
  for (let s = 0; s < graph.nodes.length; s++) {
    const start = farthest(shortest(s).cost);
    const { cost, via } = shortest(start);
    let n = farthest(cost);
    let path: Vec[] = [graph.nodes[n]];
    while (n !== start) {
      const e = via[n] as GraphEdge;
      const pts = e.to === n ? [...e.points].reverse() : e.points;
      path = [...path, ...pts.slice(1)];
      n = e.to === n ? e.from : e.to;
    }
    if (lineLength(path) > lineLength(best)) best = path;
  }
  return best;
}

/** まとめた道路の、元の道路から見た重要度と車線数 */
export function classifyEdge(points: readonly Vec[], sources: readonly SourceLine[]): { rank: number; lanes: number } {
  const samples = samplePoints(points, 12).slice(1, -1);
  const lanes: number[] = [];
  const ranks: number[] = [];
  for (let i = 0; i < samples.length; i++) {
    const a = samples[Math.max(0, i - 1)];
    const b = samples[Math.min(samples.length - 1, i + 1)];
    const len = dist(a, b) || 1;
    const dir: Vec = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    let total = 0;
    let rank = 9;
    for (const s of sources) {
      for (let k = 1; k < s.points.length; k++) {
        const [p, q] = [s.points[k - 1], s.points[k]];
        const segLen = dist(p, q) || 1;
        if (Math.abs((q[0] - p[0]) * dir[0] + (q[1] - p[1]) * dir[1]) / segLen < 0.8) continue;
        if (segmentDistance(samples[i], p, q) > 17) continue;
        // 同じ横断面を通る区間だけを数える（前後につながる区間の二重計上を防ぐ）
        const t = ((samples[i][0] - p[0]) * (q[0] - p[0]) + (samples[i][1] - p[1]) * (q[1] - p[1])) / segLen ** 2;
        if (t < 0 || t >= 1) continue;
        total += s.lanes;
        rank = Math.min(rank, s.rank);
      }
    }
    lanes.push(total);
    ranks.push(rank);
  }
  const median = (v: number[]): number => [...v].sort((x, y) => x - y)[Math.floor(v.length / 2)] ?? 0;
  return { rank: median(ranks), lanes: median(lanes) };
}
