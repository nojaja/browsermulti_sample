import { SUB_CELL_METERS, type TerrainSurface } from './terrainSurface';

/**
 * 平面上の三角形を地形メッシュに密着させる（terrain_elevation_and_road_draping_spec §6.2）
 *
 * 三角形を地形メッシュの三角形（サブ区画を北西-南東の対角線で分けた 2 三角形）でクリップし、
 * 得た凸多角形を扇形に分割して、各頂点の高さを「その地形三角形の平面 + offset」にする。
 * これにより、どの位置でも出力の上面は地形メッシュから offset だけ上になる。
 */

export type Vec2 = [number, number];
/** これより小さい面積（m²）の破片は捨てる */
const MIN_AREA = 1e-8;

/**
 * 多角形の符号付き面積の 2 倍
 * @param poly 多角形
 * @returns 反時計回り（y 下向き座標では時計回り）で正
 */
function signedArea2(poly: Vec2[]): number {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a;
}

/**
 * 点 p が有向辺 a→b のどちら側か（sign で凸多角形の内側を正にそろえる）
 * @param a 辺の始点
 * @param b 辺の終点
 * @param p 点
 * @param sign 凸多角形の向き
 * @returns 内側で正
 */
function sideOf(a: Vec2, b: Vec2, p: Vec2, sign: number): number {
  return sign * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
}

/**
 * 多角形を有向辺 a→b の内側の半平面で切り取る
 * @param input 多角形
 * @param a 辺の始点
 * @param b 辺の終点
 * @param sign 凸多角形の向き
 * @returns 切り取った多角形
 */
export function clipHalfPlane(input: Vec2[], a: Vec2, b: Vec2, sign = 1): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i < input.length; i++) {
    const p = input[i];
    const q = input[(i + 1) % input.length];
    const sp = sideOf(a, b, p, sign);
    const sq = sideOf(a, b, q, sign);
    if (sp >= 0) out.push(p);
    if (sp >= 0 !== sq >= 0) {
      const t = sp / (sp - sq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return out;
}

/**
 * 凸多角形 clip で多角形 subject を切り取る（Sutherland–Hodgman）
 * @param subject 切り取られる多角形
 * @param clip 凸多角形
 * @returns 切り取った多角形（空なら 3 点未満）
 */
function clipConvex(subject: Vec2[], clip: Vec2[]): Vec2[] {
  const sign = Math.sign(signedArea2(clip));
  let out = subject;
  for (let e = 0; e < clip.length && out.length > 0; e++)
    out = clipHalfPlane(out, clip[e], clip[(e + 1) % clip.length], sign);
  return out;
}

/** 地形三角形 1 枚（平面 z = z0 + gx·(x − x0) + gy·(y − y0)） */
interface TerrainTriangle {
  poly: Vec2[];
  z0: number;
  x0: number;
  y0: number;
  gx: number;
  gy: number;
}

/**
 * サブ区画を北西-南東の対角線で分けた 2 つの地形三角形（地形メッシュと同じ）
 * @param surface 地形表面
 * @param sx サブ区画の列
 * @param sy サブ区画の行
 * @returns 地形三角形
 */
function subQuadTriangles(surface: TerrainSurface, sx: number, sy: number): TerrainTriangle[] {
  const s = SUB_CELL_METERS;
  const [nw, ne, sw, se] = surface.subQuadCorners(sx, sy);
  const x0 = sx * s;
  const y0 = sy * s;
  const x1 = x0 + s;
  const y1 = y0 + s;
  return [
    {
      poly: [
        [x0, y0],
        [x1, y0],
        [x1, y1],
      ],
      z0: nw,
      x0,
      y0,
      gx: (ne - nw) / s,
      gy: (se - ne) / s,
    },
    {
      poly: [
        [x0, y0],
        [x1, y1],
        [x0, y1],
      ],
      z0: nw,
      x0,
      y0,
      gx: (se - sw) / s,
      gy: (sw - nw) / s,
    },
  ];
}

/**
 * 地形三角形の平面上の高さ
 * @param t 地形三角形
 * @param p 位置
 * @returns 高さ
 */
function planeZ(t: TerrainTriangle, p: Vec2): number {
  return t.z0 + t.gx * (p[0] - t.x0) + t.gy * (p[1] - t.y0);
}

/**
 * 三角形を 1 枚の地形三角形で切り取り、扇形に分割して積む
 * @param tri 三角形
 * @param t 地形三角形
 * @param offset 地形からの高さ
 * @param out 出力先
 */
function emitClipped(tri: Vec2[], t: TerrainTriangle, offset: number, out: number[]): void {
  const piece = clipConvex(tri, t.poly);
  if (piece.length < 3 || Math.abs(signedArea2(piece)) < MIN_AREA * 2) return;
  for (let i = 1; i + 1 < piece.length; i++) {
    const [p, q, r] = [piece[0], piece[i], piece[i + 1]];
    if (Math.abs(signedArea2([p, q, r])) < MIN_AREA * 2) continue;
    out.push(p[0], planeZ(t, p) + offset, p[1], q[0], planeZ(t, q) + offset, q[1], r[0], planeZ(t, r) + offset, r[1]);
  }
}

/**
 * 三角形を地形メッシュに密着させて out へ [x, 高さ, y] で積む
 * @param surface 地形表面
 * @param a 頂点 A
 * @param b 頂点 B
 * @param c 頂点 C
 * @param offset 地形からの高さ
 * @param out 出力先
 */
export function drapeTriangle(surface: TerrainSurface, a: Vec2, b: Vec2, c: Vec2, offset: number, out: number[]): void {
  const tri: Vec2[] = [a, b, c];
  if (Math.abs(signedArea2(tri)) < MIN_AREA * 2) return;
  const s = SUB_CELL_METERS;
  const sx0 = Math.floor(Math.min(a[0], b[0], c[0]) / s);
  const sx1 = Math.floor(Math.max(a[0], b[0], c[0]) / s);
  const sy0 = Math.floor(Math.min(a[1], b[1], c[1]) / s);
  const sy1 = Math.floor(Math.max(a[1], b[1], c[1]) / s);
  // 覆う範囲の地形が 1 枚の平面なら切り分けずにそのまま載せる（三角形数を増やさない）
  const plane = surface.planeOver(sx0, sy0, sx1, sy1);
  if (plane) {
    for (const p of tri) out.push(p[0], plane.c + plane.gx * p[0] + plane.gy * p[1] + offset, p[1]);
    return;
  }
  for (let sy = sy0; sy <= sy1; sy++) {
    for (let sx = sx0; sx <= sx1; sx++) {
      for (const t of subQuadTriangles(surface, sx, sy)) emitClipped(tri, t, offset, out);
    }
  }
}
