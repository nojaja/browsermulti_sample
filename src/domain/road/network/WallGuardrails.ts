/**
 * 65cm 以上の擁壁の上に立てる白いガードレール（標準図の寸法。terrain_elevation_and_road_draping §6.6）
 */
import type { MapEdge, MapNode } from '../../schema/mapSchema';
import { evaluateEdgeCenterline, type Vec2, lerp } from '../centerline';
import type { ViaductBarrierSegment } from '../viaductStructure';

/** 路面からビームの上端までの高さ [m] */
export const WALL_GUARDRAIL_HEIGHT = 0.75;
/** 支柱の間隔 [m] */
const POST_SPACING = 2;
/** 端の支柱から、袖の先までの長さ [m] */
const POST_END_MARGIN = 0.35;
/** 擁壁の縁からビームの中心までの距離 [m] */
const BEAM_INSET = 0.3;
/** これより短い列には立てない [m] */
const MIN_RUN_LENGTH = 1;
/** 1 区切りに入れる支柱の数 */
const POSTS_PER_UNIT = 8;
/** 当たり判定の 1 枚の長さ [m]（坂でも、上端の高さが路面に沿うように） */
const BARRIER_LENGTH = 2;

/** ガードレールを立てる擁壁の上端の 1 区間 */
export interface WallTopSegment {
  p0: Vec2;
  p1: Vec2;
  z0: number;
  z1: number;
  /** 高い側への向き（長さ 1） */
  n0: Vec2;
  n1: Vec2;
}

/** ガードレールの線の上の点 */
export interface GuardrailPoint {
  x: number;
  y: number;
  /** 足元の高さ */
  z: number;
  /** 高い側（ビームの表が向く、人や車が来る側）への向き */
  nx: number;
  ny: number;
}

/** ガードレールの 1 区切り（長い列は、チャンクごとに描けるように区切る） */
export interface WallGuardrail {
  /** ビームの線 */
  line: GuardrailPoint[];
  /** 支柱を立てる所（ビームの線の上） */
  posts: GuardrailPoint[];
  /** 線の始点・終点が、列の端か（端は袖ビームと反射板をつける） */
  isEnd: [boolean, boolean];
}

/** 列をつなぐときの点 */
interface TopPoint {
  p: Vec2;
  z: number;
  n: Vec2;
}

/**
 * つながりを調べるときの鍵（高さが違う所はつなげない）
 * @param t 点
 * @returns 鍵
 */
function topKey(t: TopPoint): string {
  return [t.p[0], t.p[1], t.z].map((v) => Math.round(v * 20)).join(',');
}

/**
 * 端点を共有する区間を、途切れない列にまとめる
 * @param segments 区間
 * @returns 列
 */
function chainSegments(segments: readonly WallTopSegment[]): TopPoint[][] {
  const ends = segments.map((s): [TopPoint, TopPoint] => [
    { p: s.p0, z: s.z0, n: s.n0 },
    { p: s.p1, z: s.z1, n: s.n1 },
  ]);
  const byKey = new Map<string, number[]>();
  ends.forEach((pair, i) => {
    for (const end of pair) byKey.set(topKey(end), [...(byKey.get(topKey(end)) ?? []), i]);
  });
  const used = new Set<number>();
  /**
   * 端から先へ、つながる区間をたどる
   * @param from 端
   * @returns たどった点（端は含まない）
   */
  const follow = (from: TopPoint): TopPoint[] => {
    const out: TopPoint[] = [];
    for (let at = from; ;) {
      const key = topKey(at);
      const next = byKey.get(key)?.find((i) => !used.has(i));
      if (next === undefined) return out;
      used.add(next);
      const [a, b] = ends[next];
      at = topKey(a) === key ? b : a;
      out.push(at);
    }
  };
  return ends.flatMap(([a, b], i) => {
    if (used.has(i)) return [];
    used.add(i);
    const ahead = follow(b);
    return [[...follow(a).reverse(), a, b, ...ahead]];
  });
}

/**
 * 擁壁の上端の点を、ビームの線の点へ移す
 * @param t 擁壁の上端の点
 * @returns ビームの線の点
 */
function toBeamPoint(t: TopPoint): GuardrailPoint {
  const [nx, ny] = t.n;
  return { x: t.p[0] + nx * BEAM_INSET, y: t.p[1] + ny * BEAM_INSET, z: t.z, nx, ny };
}

/**
 * 2 点の間の点
 * @param a 点 A
 * @param b 点 B
 * @param t 割合
 * @returns 間の点
 */
function between(a: GuardrailPoint, b: GuardrailPoint, t: number): GuardrailPoint {
  const [x, y] = lerp([a.x, a.y], [b.x, b.y], t);
  const [nx, ny] = lerp([a.nx, a.ny], [b.nx, b.ny], t);
  const length = Math.hypot(nx, ny) || 1;
  return { x, y, z: a.z + (b.z - a.z) * t, nx: nx / length, ny: ny / length };
}

/**
 * 線の各点までの長さ
 * @param line ビームの線
 * @returns 長さ
 */
function lengthsAlong(line: readonly GuardrailPoint[]): number[] {
  const cum = [0];
  for (let i = 1; i < line.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(line[i].x - line[i - 1].x, line[i].y - line[i - 1].y));
  }
  return cum;
}

/**
 * ビームの線の一部を取り出す
 * @param line ビームの線（2 点以上）
 * @param from 始まりの距離 [m]
 * @param to 終わりの距離 [m]
 * @returns 取り出した線
 */
export function sliceGuardrail(line: readonly GuardrailPoint[], from: number, to: number): GuardrailPoint[] {
  const cum = lengthsAlong(line);
  /**
   * 距離 s の点
   * @param s 距離
   * @returns 点
   */
  const at = (s: number): GuardrailPoint => {
    let k = 0;
    while (k + 2 < cum.length && cum[k + 1] < s) k++;
    return between(line[k], line[k + 1], (s - cum[k]) / (cum[k + 1] - cum[k]));
  };
  return [at(from), ...line.filter((_, i) => cum[i] > from + 0.01 && cum[i] < to - 0.01), at(to)];
}

/**
 * ビームの線の長さ
 * @param line ビームの線
 * @returns 長さ [m]
 */
export function guardrailLength(line: readonly GuardrailPoint[]): number {
  return lengthsAlong(line)[line.length - 1];
}

/**
 * ビームの線に支柱を等間隔に置き、チャンクごとに描ける長さに区切る
 * @param line 1 列分のビームの線
 * @returns 区切り
 */
function splitIntoUnits(line: readonly GuardrailPoint[]): WallGuardrail[] {
  const total = guardrailLength(line);
  const span = total - POST_END_MARGIN * 2;
  const gaps = Math.max(1, Math.round(span / POST_SPACING));
  const pitch = span / gaps;
  const units: WallGuardrail[] = [];
  for (let first = 0; first <= gaps; first += POSTS_PER_UNIT) {
    // 支柱 1 本だけの半端は、前の区切りに含める
    const last = first + POSTS_PER_UNIT + 1 > gaps ? gaps : first + POSTS_PER_UNIT - 1;
    const isEnd: [boolean, boolean] = [first === 0, last === gaps];
    const from = isEnd[0] ? 0 : POST_END_MARGIN + pitch * (first - 0.5);
    const to = isEnd[1] ? total : POST_END_MARGIN + pitch * (last + 0.5);
    const posts = Array.from({ length: last - first + 1 }, (_, i) => {
      const s = POST_END_MARGIN + pitch * (first + i);
      return sliceGuardrail(line, s, total)[0];
    });
    units.push({ line: sliceGuardrail(line, from, to), posts, isEnd });
    if (isEnd[1]) break;
  }
  return units;
}

/**
 * 擁壁の上端に沿って、ガードレールを計画する
 * @param segments 擁壁の上端
 * @returns ガードレール
 */
export function planWallGuardrails(segments: readonly WallTopSegment[]): WallGuardrail[] {
  return chainSegments(segments).flatMap((chain) => {
    const line: GuardrailPoint[] = [];
    for (const point of chain.map(toBeamPoint)) {
      const last = line[line.length - 1];
      if (!last || Math.hypot(point.x - last.x, point.y - last.y) >= 0.02) line.push(point);
    }
    return line.length < 2 || guardrailLength(line) < MIN_RUN_LENGTH ? [] : splitIntoUnits(line);
  });
}

/**
 * ガードレールエッジかどうかを返す
 * @param edge エッジ
 * @returns kind が 'guardrail' なら true
 */
export function isGuardrailEdge(edge: Pick<MapEdge, 'kind'>): boolean {
  return edge.kind === 'guardrail';
}

/**
 * グラフに手動配置されたガードレール（kind === 'guardrail'）から、描画・当たり判定用のガードレール列を生成する
 * @param nodes マップノード配列
 * @param edges マップエッジ配列
 * @param groundZ ワールド座標の足元高さを返す関数
 * @returns ガードレール列
 */
export function planEdgeGuardrails(
  nodes: readonly MapNode[],
  edges: readonly MapEdge[],
  groundZ: (x: number, y: number) => number,
): WallGuardrail[] {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const out: WallGuardrail[] = [];
  for (const edge of edges) {
    if (!isGuardrailEdge(edge)) continue;
    const from = nodeMap.get(edge.from);
    const to = nodeMap.get(edge.to);
    if (!from || !to) continue;
    const pts = evaluateEdgeCenterline(edge, from, to);
    if (pts.length < 2) continue;
    const line: GuardrailPoint[] = pts.map(([x, y], i) => {
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      const dx = next[0] - prev[0];
      const dy = next[1] - prev[1];
      const len = Math.hypot(dx, dy) || 1;
      // 進行方向の左側を正面法線とする
      return { x, y, z: groundZ(x, y), nx: -dy / len, ny: dx / len };
    });
    if (guardrailLength(line) >= MIN_RUN_LENGTH) {
      out.push(...splitIntoUnits(line));
    }
  }
  return out;
}

/**
 * ガードレールの当たり判定の壁
 * @param rails ガードレール
 * @returns 壁
 */
export function wallGuardrailBarriers(rails: readonly WallGuardrail[]): ViaductBarrierSegment[] {
  return rails.flatMap(({ line }) =>
    line.slice(1).flatMap((b, i) => {
      const a = line[i];
      const count = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / BARRIER_LENGTH);
      return Array.from({ length: count }, (_, k): ViaductBarrierSegment => {
        const [from, to] = [between(a, b, k / count), between(a, b, (k + 1) / count)];
        return {
          x0: from.x,
          y0: from.y,
          x1: to.x,
          y1: to.y,
          zBottom: Math.min(from.z, to.z),
          zTop: Math.max(from.z, to.z) + WALL_GUARDRAIL_HEIGHT,
        };
      });
    }),
  );
}
