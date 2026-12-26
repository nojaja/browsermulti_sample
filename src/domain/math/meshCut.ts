/**
 * 三角形メッシュの、平面図での切り分け
 */

/** メッシュの頂点 [x, 高さ, y] */
export type MeshVertex = [number, number, number];

/** 線上とみなす距離 [m] */
const ON_LINE = 1e-6;

/**
 * 多角形を直線で 2 つに分ける
 * @param polygon 多角形
 * @param sideOf 直線からの符号付き距離
 * @returns 負の側と正の側（無ければ空）
 */
function splitPolygon(polygon: readonly MeshVertex[], sideOf: (v: MeshVertex) => number): [MeshVertex[], MeshVertex[]] {
  const sides = polygon.map(sideOf);
  if (sides.every((s) => s <= ON_LINE)) return [[...polygon], []];
  if (sides.every((s) => s >= -ON_LINE)) return [[], [...polygon]];
  const negative: MeshVertex[] = [];
  const positive: MeshVertex[] = [];
  polygon.forEach((v, i) => {
    const k = (i + 1) % polygon.length;
    if (sides[i] <= 0) negative.push(v);
    if (sides[i] >= 0) positive.push(v);
    if (sides[i] * sides[k] >= 0) return;
    const t = sides[i] / (sides[i] - sides[k]);
    const next = polygon[k];
    const cut: MeshVertex = [v[0] + (next[0] - v[0]) * t, v[1] + (next[1] - v[1]) * t, v[2] + (next[2] - v[2]) * t];
    negative.push(cut);
    positive.push(cut);
  });
  return [negative, positive];
}

/** 凸多角形で切り分けた結果 */
export interface ConvexCut {
  /** 凸多角形の外に残った部分 */
  outside: MeshVertex[][];
  /** 凸多角形の中の部分（重ならなければ空） */
  inside: MeshVertex[];
}

/**
 * 多角形を、凸多角形の外と中に切り分ける
 * @param polygon 多角形
 * @param clip 凸多角形（平面図の [x, y]。向きは問わない）
 * @returns 切り分けた結果
 */
export function cutByConvex(polygon: readonly MeshVertex[], clip: ReadonlyArray<readonly [number, number]>): ConvexCut {
  const outside: MeshVertex[][] = [];
  let inside = [...polygon];
  const turn =
    (clip[1][0] - clip[0][0]) * (clip[2][1] - clip[0][1]) - (clip[1][1] - clip[0][1]) * (clip[2][0] - clip[0][0]);
  for (let i = 0; i < clip.length && inside.length > 0; i++) {
    const [a, b] = [clip[i], clip[(i + 1) % clip.length]];
    const scale = -Math.sign(turn) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1);
    const [within, beyond] = splitPolygon(
      inside,
      (v) => ((b[0] - a[0]) * (v[2] - a[1]) - (b[1] - a[1]) * (v[0] - a[0])) * scale,
    );
    if (beyond.length > 0) outside.push(beyond);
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
  for (let k = 1; k < piece.length - 1; k++) out.push(...piece[0], ...piece[k], ...piece[k + 1]);
}
