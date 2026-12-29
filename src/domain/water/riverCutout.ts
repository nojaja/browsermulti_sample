/**
 * 地形メッシュから川の帯を切り抜く（river_and_bridge §4）
 */
import { type Bounds, boundsInteriorOverlap } from '../math/bounds';
import { type MeshVertex, cutByConvex, pushFan } from '../math/meshCut';
import type { RiverNetwork, RiverQuad } from './riverNetwork';

/**
 * 頂点の並びの、平面図での外接矩形
 * @param verts 頂点（x, 高さ, y を 1 頂点ずつ）
 * @param from 始めの添字
 * @param to 終わりの添字（含まない）
 * @returns 外接矩形
 */
function trianglesBounds(verts: readonly number[], from: number, to: number): Bounds {
  const b = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
  for (let i = from; i < to; i += 3) {
    b.minX = Math.min(b.minX, verts[i]);
    b.maxX = Math.max(b.maxX, verts[i]);
    b.minY = Math.min(b.minY, verts[i + 2]);
    b.maxY = Math.max(b.maxY, verts[i + 2]);
  }
  return b;
}

/**
 * 三角形 1 枚から川の帯を切り抜いて積む（川に掛からなければそのまま写す）
 * @param verts 頂点
 * @param at 三角形の始めの添字
 * @param quads 川の帯の候補
 * @param out 出力先
 */
function cutTriangle(verts: readonly number[], at: number, quads: readonly RiverQuad[], out: number[]): void {
  const bounds = trianglesBounds(verts, at, at + 9);
  const hits = quads.filter((q) => boundsInteriorOverlap(q.bounds, bounds));
  if (hits.length === 0) {
    for (let k = at; k < at + 9; k++) out.push(verts[k]);
    return;
  }
  const triangle = [0, 3, 6].map((k): MeshVertex => [verts[at + k], verts[at + k + 1], verts[at + k + 2]]);
  let pieces: Array<readonly MeshVertex[]> = [triangle];
  for (const quad of hits) pieces = pieces.flatMap((piece) => cutByConvex(piece, quad.polygon).outside);
  for (const piece of pieces) pushFan(piece, out);
}

/**
 * 三角形メッシュから川の帯を切り抜く
 * @param verts 頂点（x, 高さ, y を 3 頂点ずつ）
 * @param network 川（無ければそのまま返す）
 * @returns 切り抜いた頂点
 */
export function cutRivers(verts: number[], network: RiverNetwork | null): number[] {
  if (!network) return verts;
  const all = trianglesBounds(verts, 0, verts.length);
  const quads = network.reaches.flatMap((reach) => reach.quads).filter((q) => boundsInteriorOverlap(q.bounds, all));
  if (quads.length === 0) return verts;
  const out: number[] = [];
  for (let i = 0; i < verts.length; i += 9) cutTriangle(verts, i, quads, out);
  return out;
}
