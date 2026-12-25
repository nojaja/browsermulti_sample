/**
 * 舗装の多角形の三角形分割
 */
import { signedArea } from '../../math/bounds';
import type { Vec2 } from '../centerline';

/**
 * 外積 (b−a)×(c−a)
 * @param a 点 A
 * @param b 点 B
 * @param c 点 C
 * @returns 外積
 */
function cross(a: Vec2, b: Vec2, c: Vec2): number {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

/**
 * 残り頂点列の k 番目が耳か
 * @param poly 多角形
 * @param idx 残り頂点のインデックス列
 * @param k 判定位置
 * @param sign 多角形の向き
 * @returns 耳なら true
 */
function isEar(poly: Vec2[], idx: number[], k: number, sign: number): boolean {
  const i0 = idx[(k + idx.length - 1) % idx.length];
  const i1 = idx[k];
  const i2 = idx[(k + 1) % idx.length];
  const [a, b, c] = [poly[i0], poly[i1], poly[i2]];
  if (cross(a, b, c) * sign <= 1e-12) return false;
  const sides = [
    [a, b],
    [b, c],
    [c, a],
  ];
  const others = idx.filter((j) => j !== i0 && j !== i1 && j !== i2);
  // ほかの頂点が、三角形の内側か辺の上にあれば切り落とせない
  return !others.some((j) => sides.every(([p, q]) => cross(p, q, poly[j]) * sign >= -1e-9));
}

/**
 * 単純多角形を耳刈り法で三角形分割する（耳が見つからない場合は扇形分割）
 * @param poly 多角形
 * @returns 三角形の頂点インデックス
 */
export function triangulate(poly: Vec2[]): Array<[number, number, number]> {
  const n = poly.length;
  const sign = signedArea(poly) >= 0 ? 1 : -1;
  const idx = poly.map((_, i) => i);
  const tris: Array<[number, number, number]> = [];
  for (let rest = n; rest > 3; rest--) {
    const k = idx.findIndex((_, kk) => isEar(poly, idx, kk, sign));
    if (k < 0) break;
    tris.push([idx[(k + idx.length - 1) % idx.length], idx[k], idx[(k + 1) % idx.length]]);
    idx.splice(k, 1);
  }
  if (idx.length === 3) return [...tris, [idx[0], idx[1], idx[2]]];
  return Array.from({ length: n - 2 }, (_, i): [number, number, number] => [0, i + 1, i + 2]);
}
