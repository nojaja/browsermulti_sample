/**
 * 地形メッシュから川の帯を切り抜く（river_and_bridge §4）
 */
import { boundsInteriorOverlap, pointsBounds } from '../math/bounds';
import { type MeshVertex, cutByConvex, pushFan } from '../math/meshCut';
import type { RiverNetwork } from './riverNetwork';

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
    const triangle = [0, 3, 6].map((k): MeshVertex => [verts[i + k], verts[i + k + 1], verts[i + k + 2]]);
    const bounds = pointsBounds(triangle.map(([x, , y]): [number, number] => [x, y]));
    const hits = quads.filter((q) => boundsInteriorOverlap(q.bounds, bounds));
    let pieces: MeshVertex[][] = [triangle];
    for (const quad of hits) pieces = pieces.flatMap((piece) => cutByConvex(piece, quad.polygon).outside);
    for (const piece of pieces) pushFan(piece, out);
  }
  return out;
}
