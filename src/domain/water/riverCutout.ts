/**
 * 地形メッシュから川の帯を切り抜く（river_and_bridge §4）
 */
import { type Bounds, pointsBounds } from '../math/bounds';
import type { RiverNetwork, RiverQuad } from './riverNetwork';

/** メッシュの頂点 [x, 高さ, y] */
type Vertex = [number, number, number];

/** 線上とみなす距離 [m] */
const ON_LINE = 1e-6;

/**
 * 多角形を直線で 2 つに分ける
 * @param polygon 多角形
 * @param sideOf 直線からの符号付き距離
 * @returns 負の側と正の側（無ければ空）
 */
function splitPolygon(polygon: readonly Vertex[], sideOf: (v: Vertex) => number): [Vertex[], Vertex[]] {
  const sides = polygon.map(sideOf);
  if (sides.every((s) => s <= ON_LINE)) return [[...polygon], []];
  if (sides.every((s) => s >= -ON_LINE)) return [[], [...polygon]];
  const negative: Vertex[] = [];
  const positive: Vertex[] = [];
  polygon.forEach((v, i) => {
    const k = (i + 1) % polygon.length;
    if (sides[i] <= 0) negative.push(v);
    if (sides[i] >= 0) positive.push(v);
    if (sides[i] * sides[k] >= 0) return;
    const t = sides[i] / (sides[i] - sides[k]);
    const next = polygon[k];
    const cut: Vertex = [v[0] + (next[0] - v[0]) * t, v[1] + (next[1] - v[1]) * t, v[2] + (next[2] - v[2]) * t];
    negative.push(cut);
    positive.push(cut);
  });
  return [negative, positive];
}

/**
 * 多角形から川の四角形 1 枚を取り除く
 * @param polygon 多角形
 * @param quad 川の四角形
 * @returns 残った多角形
 */
function subtractQuad(polygon: readonly Vertex[], quad: RiverQuad): Vertex[][] {
  const out: Vertex[][] = [];
  let inside = [...polygon];
  const { polygon: q } = quad;
  // 左の縁 → 右の縁の順に一周するので、どの辺から見ても内側は同じ側にある
  const turn = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]);
  for (let i = 0; i < q.length && inside.length > 0; i++) {
    const [a, b] = [q[i], q[(i + 1) % q.length]];
    const scale = -Math.sign(turn) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1);
    const [within, outside] = splitPolygon(
      inside,
      (v) => ((b[0] - a[0]) * (v[2] - a[1]) - (b[1] - a[1]) * (v[0] - a[0])) * scale,
    );
    if (outside.length > 0) out.push(outside);
    inside = within;
  }
  return out;
}

/**
 * 外接矩形が重なるか
 * @param a 矩形
 * @param b 矩形
 * @returns 重なるなら true
 */
function overlaps(a: Bounds, b: Bounds): boolean {
  return a.minX < b.maxX && a.maxX > b.minX && a.minY < b.maxY && a.maxY > b.minY;
}

/**
 * 三角形メッシュから川の帯を切り抜く
 * @param verts 頂点（x, 高さ, y を 3 頂点ずつ）
 * @param network 川（無ければそのまま返す）
 * @returns 切り抜いた頂点
 */
export function cutRivers(verts: number[], network: RiverNetwork | null): number[] {
  if (!network) return verts;
  const quads = network.reaches.flatMap((reach) => reach.quads);
  const out: number[] = [];
  for (let i = 0; i < verts.length; i += 9) {
    const triangle = [0, 3, 6].map((k): Vertex => [verts[i + k], verts[i + k + 1], verts[i + k + 2]]);
    const bounds = pointsBounds(triangle.map(([x, , y]): [number, number] => [x, y]));
    const hits = quads.filter((q) => overlaps(q.bounds, bounds));
    let pieces: Vertex[][] = [triangle];
    for (const quad of hits) pieces = pieces.flatMap((piece) => subtractQuad(piece, quad));
    for (const piece of pieces) {
      for (let k = 1; k < piece.length - 1; k++) out.push(...piece[0], ...piece[k], ...piece[k + 1]);
    }
  }
  return out;
}
