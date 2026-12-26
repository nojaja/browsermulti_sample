/**
 * 路面と地形の段差をふさぐ壁
 */
import type { RetainingWallDescriptor } from '../../schema/mapSchema';
import type { TerrainSurface } from '../../terrain/terrainSurface';
import { type Vec2, lerp, offsetPolyline } from '../centerline';
import type { LayoutNode } from '../roadLayout';
import { type GroundNodeLevel, SIDEWALK_SURFACE_OFFSET, type Sinks, holdBackwards } from './NetworkTypes';

/** 道路外縁と地形のギャップを擁壁で埋める最小標高差（m） */
const GAP_WALL_MIN_DIFF = 0.03;

/**
 * 道路外縁と地形のギャップが最小閾値以上なら擁壁記述子を 1 本追加する
 * @param walls 擁壁出力先
 * @param p0 始点座標
 * @param p1 終点座標
 * @param zr0 始点の道路外縁高さ
 * @param zr1 終点の道路外縁高さ
 * @param zg0 始点の地形高さ
 * @param zg1 終点の地形高さ
 */
function pushFlatGapWall(
  walls: RetainingWallDescriptor[],
  p0: Vec2,
  p1: Vec2,
  zr0: number,
  zr1: number,
  zg0: number,
  zg1: number,
): void {
  if (Math.max(Math.abs(zr0 - zg0), Math.abs(zr1 - zg1)) >= GAP_WALL_MIN_DIFF) {
    walls.push({
      x0: p0[0],
      y0: p0[1],
      x1: p1[0],
      y1: p1[1],
      zBottom: Math.min(zr0, zg0),
      zTop: Math.max(zr0, zg0),
      zBottom1: Math.min(zr1, zg1),
      zTop1: Math.max(zr1, zg1),
      batterX: 0,
      batterY: 0,
      noRail: true,
    });
  }
}

/**
 * 1 区間分の道路外縁と地形表面の間のギャップ擁壁を生成する（盛土・切土反転時は零点で分割）
 * @param walls 擁壁出力先
 * @param surface 地形表面
 * @param p0 始点座標
 * @param p1 終点座標
 * @param zr0 始点の道路外縁高さ
 * @param zr1 終点の道路外縁高さ
 */
function emitGapWallSegment(
  walls: RetainingWallDescriptor[],
  surface: TerrainSurface,
  p0: Vec2,
  p1: Vec2,
  zr0: number,
  zr1: number,
): void {
  const zg0 = surface.meshHeightAt(p0[0], p0[1]);
  const zg1 = surface.meshHeightAt(p1[0], p1[1]);
  const d0 = zr0 - zg0;
  const d1 = zr1 - zg1;
  if (d0 * d1 < 0) {
    // 高低が入れ替わる点では、路面と地形が同じ高さになる
    const t = Math.abs(d0) / (Math.abs(d0) + Math.abs(d1));
    const pm = lerp(p0, p1, t);
    const zm = zr0 + (zr1 - zr0) * t;
    pushFlatGapWall(walls, p0, pm, zr0, zm, zg0, zm);
    pushFlatGapWall(walls, pm, p1, zm, zr1, zm, zg1);
    return;
  }
  pushFlatGapWall(walls, p0, p1, zr0, zr1, zg0, zg1);
}

/**
 * 中心線から指定オフセットした道路外縁ポリラインに沿って地形とのギャップ擁壁を生成する
 * @param walls 擁壁出力先
 * @param surface 地形表面
 * @param pts 細分化済み中心線
 * @param zAt 外縁の点（中心線の i 番目に対応）の路面標高
 * @param offset 中心線からのオフセット (m)
 * @param zSurfaceOffset 外縁上面の高さオフセット (m)
 */
export function emitEdgeOuterGapWalls(
  walls: RetainingWallDescriptor[],
  surface: TerrainSurface,
  pts: Vec2[],
  zAt: (p: Vec2, i: number) => number,
  offset: number,
  zSurfaceOffset: number,
): void {
  const outer = holdBackwards(pts, offsetPolyline(pts, offset));
  for (let i = 0; i < outer.length - 1; i++) {
    emitGapWallSegment(
      walls,
      surface,
      outer[i],
      outer[i + 1],
      zAt(outer[i], i) + zSurfaceOffset,
      zAt(outer[i + 1], i + 1) + zSurfaceOffset,
    );
  }
}

/**
 * 交差点隅歩道の外縁と地形のギャップを擁壁で埋める
 * @param ln レイアウトノード
 * @param surface 地形表面
 * @param level 交差点路面標高モデル
 * @param sinks 出力先
 */
export function emitJunctionCornerGapWalls(
  ln: LayoutNode,
  surface: TerrainSurface,
  level: GroundNodeLevel,
  sinks: Sinks,
): void {
  for (const corner of ln.sidewalkCorners) {
    for (let k = 0; k < corner.outer.length - 1; k++) {
      const p0 = corner.outer[k];
      const p1 = corner.outer[k + 1];
      emitGapWallSegment(
        sinks.retainingWalls,
        surface,
        p0,
        p1,
        level.zAt(p0) + SIDEWALK_SURFACE_OFFSET,
        level.zAt(p1) + SIDEWALK_SURFACE_OFFSET,
      );
    }
  }
}
