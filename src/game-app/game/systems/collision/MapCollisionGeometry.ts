import type { ViaductBarrierSegment } from '../../../../domain/road/viaductStructure';
import type { RetainingWallDescriptor } from '../../../../domain/schema/mapSchema';
import { pointInPolygon } from '../../../../map/MapCompiler';
import type { BuildingCollisionBox } from '../../../../map/MapData';
/**
 * 建物ボックスの有効性判定（TileType.BUILDING 確認）に使う内部代表座標の X（多角形は頂点の平均。オブジェクトを生成しない）
 * @param box 建物ボックス
 * @returns 代表座標 X
 */
export function boxReferenceX(box: BuildingCollisionBox): number {
  const poly = box.polygon;
  if (poly && poly.length >= 3) {
    let sx = 0;
    for (const pt of poly) sx += pt[0];
    return sx / poly.length;
  }
  return (box.minX + box.maxX) * 0.5;
}

/**
 * 建物ボックスの有効性判定に使う内部代表座標の Y（boxReferenceX と対。オブジェクトを生成しない）
 * @param box 建物ボックス
 * @returns 代表座標 Y
 */
export function boxReferenceY(box: BuildingCollisionBox): number {
  const poly = box.polygon;
  if (poly && poly.length >= 3) {
    let sy = 0;
    for (const pt of poly) sy += pt[1];
    return sy / poly.length;
  }
  return (box.minY + box.maxY) * 0.5;
}

/**
 * 円 (cx, cy, radius) と凸多角形が交差するか厳密に判定する（R面・斜め壁との隙間を無くすため）
 * @param cx 円中心 X
 * @param cy 円中心 Y
 * @param radius 円半径
 * @param poly 凸多角形頂点列
 * @returns 交差する場合は true
 */
export function circleIntersectsConvexPolygon(
  cx: number,
  cy: number,
  radius: number,
  poly: ReadonlyArray<readonly [number, number]>,
): boolean {
  if (pointInPolygon(cx, cy, poly)) return true;
  const rSq = radius * radius;
  for (let i = 0; i < poly.length; i++) {
    // 分割代入は頂点ごとに反復子を作るため、添字で読む
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const ax = a[0];
    const ay = a[1];
    const dx = b[0] - ax;
    const dy = b[1] - ay;
    const lenSq = dx * dx + dy * dy;
    const t = lenSq > 1e-9 ? Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / lenSq)) : 0;
    const distSq = (cx - (ax + dx * t)) ** 2 + (cy - (ay + dy * t)) ** 2;
    if (distSq < rSq) return true;
  }
  return false;
}

/** 擁壁・高架の壁の当たり判定の厚さの半分 [m] */
export const WALL_HALF_THICKNESS = 0.15;

/** 平面の線分で表した壁 */
export type WallSegment = Pick<ViaductBarrierSegment, 'x0' | 'y0' | 'x1' | 'y1'>;

/**
 * 範囲の中央に最も近い、壁に沿った位置
 * @param w 壁
 * @param minX 範囲の最小 X
 * @param maxX 範囲の最大 X
 * @param minY 範囲の最小 Y
 * @param maxY 範囲の最大 Y
 * @returns 壁に沿った位置（0〜1。範囲に掛からない壁・長さの無い壁は -1）
 */
export function wallPositionInRect(w: WallSegment, minX: number, maxX: number, minY: number, maxY: number): number {
  // 大半の壁は離れているので、外接範囲から調べる
  if (maxX <= Math.min(w.x0, w.x1) - WALL_HALF_THICKNESS || minX >= Math.max(w.x0, w.x1) + WALL_HALF_THICKNESS)
    return -1;
  if (maxY <= Math.min(w.y0, w.y1) - WALL_HALF_THICKNESS || minY >= Math.max(w.y0, w.y1) + WALL_HALF_THICKNESS)
    return -1;
  const dx = w.x1 - w.x0;
  const dy = w.y1 - w.y0;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return -1;
  return Math.max(0, Math.min(1, (((minX + maxX) * 0.5 - w.x0) * dx + ((minY + maxY) * 0.5 - w.y0) * dy) / lenSq));
}

/**
 * 擁壁が、車両の高さで進路をふさぐか
 * @param w 擁壁
 * @param t 擁壁に沿った位置（0〜1）
 * @param actorZ 車両の高さ [m]
 * @returns ふさぐなら true
 */
export function isWallAtHeight(w: RetainingWallDescriptor, t: number, actorZ: number): boolean {
  const zb = w.zBottom + ((w.zBottom1 ?? w.zBottom) - w.zBottom) * t;
  const zt = w.zTop + ((w.zTop1 ?? w.zTop) - w.zTop) * t;
  return actorZ >= zb - 0.5 && zt > actorZ + 0.65;
}
