/**
 * 三角形メッシュの、平面図での切り分け
 */

/** メッシュの頂点 [x, 高さ, y] */
export type MeshVertex = [number, number, number];

/** 線上とみなす距離 [m] */
const ON_LINE = 1e-6;

/** 頂点ごとの、直線からの符号付き距離（分けるたびに作らず使い回す） */
const sides: number[] = [];

/**
 * 辺をまたぐ多角形を、`sides` の符号で 2 つに分ける
 * @param polygon 多角形
 * @param negative 負の側の出力先
 * @param positive 正の側の出力先
 */
function splitPolygon(polygon: readonly MeshVertex[], negative: MeshVertex[], positive: MeshVertex[]): void {
  const n = polygon.length;
  for (let i = 0; i < n; i++) {
    const v = polygon[i];
    const k = (i + 1) % n;
    if (sides[i] <= 0) negative.push(v);
    if (sides[i] >= 0) positive.push(v);
    if (sides[i] * sides[k] >= 0) continue;
    const t = sides[i] / (sides[i] - sides[k]);
    const next = polygon[k];
    const cut: MeshVertex = [v[0] + (next[0] - v[0]) * t, v[1] + (next[1] - v[1]) * t, v[2] + (next[2] - v[2]) * t];
    negative.push(cut);
    positive.push(cut);
  }
}

/** 凸多角形で切り分けた結果 */
export interface ConvexCut {
  /** 凸多角形の外に残った部分 */
  outside: Array<readonly MeshVertex[]>;
  /** 凸多角形の中の部分（重ならなければ空。切られなければ元の多角形そのもの） */
  inside: readonly MeshVertex[];
}

/**
 * 多角形を、凸多角形の外と中に切り分ける
 * @param polygon 多角形
 * @param clip 凸多角形（平面図の [x, y]。向きは問わない）
 * @returns 切り分けた結果
 */
export function cutByConvex(polygon: readonly MeshVertex[], clip: ReadonlyArray<readonly [number, number]>): ConvexCut {
  const outside: Array<readonly MeshVertex[]> = [];
  let inside = polygon;
  const turn =
    (clip[1][0] - clip[0][0]) * (clip[2][1] - clip[0][1]) - (clip[1][1] - clip[0][1]) * (clip[2][0] - clip[0][0]);
  for (let i = 0; i < clip.length && inside.length > 0; i++) {
    const a = clip[i];
    const b = clip[(i + 1) % clip.length];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const scale = -Math.sign(turn) / (Math.hypot(dx, dy) || 1);
    let min = Infinity;
    let max = -Infinity;
    for (let j = 0; j < inside.length; j++) {
      const v = inside[j];
      const side = (dx * (v[2] - a[1]) - dy * (v[0] - a[0])) * scale;
      sides[j] = side;
      min = Math.min(min, side);
      max = Math.max(max, side);
    }
    if (max <= ON_LINE) continue;
    if (min >= -ON_LINE) {
      outside.push(inside);
      inside = [];
      continue;
    }
    const within: MeshVertex[] = [];
    const beyond: MeshVertex[] = [];
    splitPolygon(inside, within, beyond);
    outside.push(beyond);
    inside = within;
  }
  return { outside, inside };
}

/**
 * 凸多角形を扇形の三角形に分けて積む
 * @param piece 凸多角形
 * @param out 出力先（x, 高さ, y を 3 頂点ずつ）
 */
export function pushFan(piece: readonly MeshVertex[], out: number[]): void {
  const a = piece[0];
  for (let k = 1; k < piece.length - 1; k++) {
    const b = piece[k];
    const c = piece[k + 1];
    out.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  }
}
