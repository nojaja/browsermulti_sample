/**
 * 交差点の車道の舗装と、隅の歩道・壁高欄
 */
import type { Vec2 } from '../centerline';
import type { LayoutNode } from '../roadLayout';
import { emitViaductCornerBarrier } from '../viaductStructure';
import {
  type GroundNodeLevel,
  ROAD_SURFACE_OFFSET,
  SIDEWALK_SURFACE_OFFSET,
  type Sinks,
  type TriangleSink,
} from './NetworkTypes';
import { triangulate } from './PolygonTriangulation';

/**
 * 交差点の車道多角形を三角形分割して出力する（fanCenter 指定時は中心から扇形分割）
 * @param poly 車道多角形
 * @param jz 位置 → 路面標高
 * @param roadSink 車道メッシュ出力先
 * @param fanCenter 扇形分割の中心座標
 */
function emitJunctionCarriageway(
  poly: Vec2[],
  jz: (p: Vec2) => number,
  roadSink: TriangleSink,
  fanCenter?: Vec2,
): void {
  if (fanCenter) {
    const zc = jz(fanCenter) + ROAD_SURFACE_OFFSET;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      roadSink.tri(fanCenter, a, b, [zc, jz(a) + ROAD_SURFACE_OFFSET, jz(b) + ROAD_SURFACE_OFFSET]);
    }
    return;
  }
  for (const [i0, i1, i2] of triangulate(poly)) {
    const [z0, z1, z2] = [i0, i1, i2].map((i) => jz(poly[i]) + ROAD_SURFACE_OFFSET);
    roadSink.tri(poly[i0], poly[i1], poly[i2], [z0, z1, z2]);
  }
}

/**
 * 交差点の車道舗装（三角形分割）と隅の歩道（高架時は壁高欄）を生成する
 * @param ln レイアウトノード
 * @param jz 位置 → 交差点の路面標高
 * @param sinks 出力先
 * @param viaductMode 高架レベルの交差点か
 * @param fanCenter 扇形分割の中心座標（指定時は外周頂点と中心で三角形分割する）
 */
export function buildJunctionSurfaces(
  ln: LayoutNode,
  jz: (p: Vec2) => number,
  sinks: Sinks,
  viaductMode: boolean,
  fanCenter?: Vec2,
): void {
  emitJunctionCarriageway(ln.carriageway, jz, sinks.road, fanCenter);
  if (viaductMode) {
    for (const corner of ln.sidewalkCorners) {
      emitViaductCornerBarrier(corner.inner, jz, sinks.viaductVerts, sinks.viaductBarriers);
    }
    return;
  }
  for (const corner of ln.sidewalkCorners) {
    for (let k = 0; k < corner.inner.length - 1; k++) {
      const [i0, i1, o0, o1] = [corner.inner[k], corner.inner[k + 1], corner.outer[k], corner.outer[k + 1]];
      const [zi0, zi1, zo0, zo1] = [i0, i1, o0, o1].map((p) => jz(p) + SIDEWALK_SURFACE_OFFSET);
      sinks.sidewalk.tri(i0, o0, i1, [zi0, zo0, zi1]);
      sinks.sidewalk.tri(o0, o1, i1, [zo0, zo1, zi1]);
    }
  }
}

/**
 * 交差点の隅の歩道の外縁を、段差を処理する線として記録する
 * @param ln レイアウトノード
 * @param level 交差点の路面標高（地上の交差点でなければ undefined。何も記録しない）
 * @param sinks 出力先
 */
export function emitJunctionOutlines(ln: LayoutNode, level: GroundNodeLevel | undefined, sinks: Sinks): void {
  if (!level) return;
  for (const { inner, outer } of ln.sidewalkCorners) {
    for (let k = 0; k + 1 < outer.length; k++) {
      const [p0, p1, q] = [outer[k], outer[k + 1], inner[k]];
      // 内側（車道の側）が左にあれば、道路の外は右
      const turn = (p1[0] - p0[0]) * (q[1] - p0[1]) - (p1[1] - p0[1]) * (q[0] - p0[0]);
      const [z0, z1] = [p0, p1].map((p) => level.zAt(p) + SIDEWALK_SURFACE_OFFSET);
      sinks.outlines.push({ p0, p1, z0, z1, side: turn > 0 ? -1 : 1 });
    }
  }
}
