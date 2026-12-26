/**
 * 道路の線分と、道路から建物までの離れ
 */
import { type Bounds, isBeyondSegmentBounds, pointBounds, pointsBounds } from '../../math/bounds';
import { closestPointOnSegment } from '../../math/scalar';
import { SIDEWALK_WIDTH_METERS, roadHalfWidth } from '../../road/profiles';
import { getCachedRoadLayout } from '../../road/roadLayout';
import type { MapProject } from '../../schema/mapSchema';
import { buildingRect, clipPolygonHalfPlane, roundAcutePolygonCorners } from './PolygonOps';
import type { RoadSegmentRef } from './StructureTypes';

/** 粗い絞り込みで、距離がちょうど境目の線分を丸め誤差で落とさないための余裕 [m] */
const SEGMENT_REACH_SLACK = 1e-6;

/**
 * 建物の形・袖看板・駐車場の向きに関わり得る道路の、建物の中心からの距離の上限 [m]。
 * 最も遠くまで見るのは袖看板で、建物の中心から「大きさの半分＋18m」以内に道路があるときに、壁に最も近い道路を探す。
 */
const BUILDING_ROAD_REACH = 80;

/**
 * 範囲内に中心がある建物に関わり得る道路の線分だけを選ぶ（建物ごとに全線分を調べないため）
 * @param segments 道路線分列
 * @param area 建物の中心がある範囲
 * @returns 線分（元の並び順）
 */
export function roadSegmentsAround(segments: readonly RoadSegmentRef[], area: Bounds): RoadSegmentRef[] {
  return segments.filter((seg) => !isSegmentBeyond(area, seg, BUILDING_ROAD_REACH));
}

/**
 * 矩形と道路線分の外接矩形が、少なくとも reach だけ離れているか（線分までの正確な距離を求める前の粗い絞り込み）
 * @param b 矩形
 * @param seg 道路線分
 * @param reach 距離 [m]
 * @returns 矩形内のどの点からも線分まで reach 以上あるなら true
 */
function isSegmentBeyond(b: Bounds, seg: RoadSegmentRef, reach: number): boolean {
  return isBeyondSegmentBounds(b, seg, reach + SEGMENT_REACH_SLACK);
}

/**
 * 多角形のいずれかの頂点が道路クリアランス内へ侵入しているか判定する
 * @param poly 多角形頂点列
 * @param seg 道路線分
 * @param ch 道路クリアランス半幅 [m]
 * @returns 侵入していれば true
 */
function hasRoadClearanceViolation(poly: ReadonlyArray<[number, number]>, seg: RoadSegmentRef, ch: number): boolean {
  for (const [px, py] of poly) {
    if (ch - closestPointOnRoad(px, py, seg).dist > 0.05) return true;
  }
  return false;
}

/**
 * 多角形の全頂点が道路クリアランス外へ収まるよう、侵害する道路線分の半平面でクリップする
 * @param poly 初期多角形
 * @param bx 元の建物中心 X
 * @param by 元の建物中心 Y
 * @param roadSegments 道路線分列
 * @returns クリップ後多角形と更新フラグ（削除すべきほど小さい場合は 'remove'）
 */
export function clipPolygonByRoadClearances(
  poly: ReadonlyArray<[number, number]>,
  bx: number,
  by: number,
  roadSegments: ReadonlyArray<RoadSegmentRef>,
): { poly: Array<[number, number]>; clipped: boolean } | 'remove' {
  let cur: Array<[number, number]> = poly.map(([x, y]) => [x, y]);
  let clipped = false;
  // 切り取りで多角形は縮むだけなので、元の外接矩形から遠い道路は最後まで無関係
  const bounds = pointsBounds(poly);
  for (const seg of roadSegments) {
    const ch = seg.clearanceHalf ?? 0;
    if (isSegmentBeyond(bounds, seg, ch) || !hasRoadClearanceViolation(cur, seg, ch)) continue;
    // 元の建物中心を基準に、道路中心線から建物側を向く法線を決める
    const refCp = closestPointOnRoad(bx, by, seg);
    if (refCp.dist < 1e-4) return 'remove';
    const nx = (refCp.x - bx) / refCp.dist;
    const ny = (refCp.y - by) / refCp.dist;
    // 建物側条件: (p - refCp) · (-n) >= ch  <=>  (p - refCp) · n <= -ch
    const next = clipPolygonHalfPlane(cur, refCp.x, refCp.y, nx, ny, -ch);
    clipped = true;
    if (next.length < 3) return 'remove';
    cur = next;
  }
  return { poly: cur, clipped };
}

/**
 * 単一道路線分に対する建物後退をミュータブルに適用する
 * @param box 建物矩形（x, y, w, d）
 * @param box.x 建物中心 X
 * @param box.y 建物中心 Y
 * @param box.w 建物幅
 * @param box.d 建物奥行
 * @param seg 道路線分（clearanceHalf 設定済み）
 */
function applyRoadSetbackForSegment(box: { x: number; y: number; w: number; d: number }, seg: RoadSegmentRef): void {
  const clearanceHalf = seg.clearanceHalf;
  if (clearanceHalf === undefined) return;
  const reach = clearanceHalf + Math.max(box.w, box.d) * 0.5;
  if (isSegmentBeyond(pointBounds(box.x, box.y), seg, reach)) return;
  const cp = closestPointOnRoad(box.x, box.y, seg);
  if (cp.dist <= 1e-4 || cp.dist >= reach) return;
  const dx = box.x - cp.x;
  const dy = box.y - cp.y;
  const alongX = Math.abs(dx) >= Math.abs(dy);
  const span = alongX ? box.w : box.d;
  const edgeDist = Math.abs(alongX ? dx : dy) - span * 0.5;
  const trim = Math.min(clearanceHalf - edgeDist, span - 4.0);
  if (trim <= 0.01) return;
  if (alongX) {
    box.w -= trim;
    box.x += Math.sign(dx) * trim * 0.5;
  } else {
    box.d -= trim;
    box.y += Math.sign(dy) * trim * 0.5;
  }
}

/**
 * 歩道外縁とビルの間に 2.0m 以上のマージンを確保するよう建物端をセットバックする
 * @param bx 建物中心 X
 * @param by 建物中心 Y
 * @param w 建物幅
 * @param d 建物奥行
 * @param roadSegments 道路線分列
 * @returns 調整後の位置・サイズ
 */
export function setbackBuildingFromSidewalk(
  bx: number,
  by: number,
  w: number,
  d: number,
  roadSegments: ReadonlyArray<RoadSegmentRef>,
): { x: number; y: number; w: number; d: number } {
  const box = { x: bx, y: by, w, d };
  for (const seg of roadSegments) applyRoadSetbackForSegment(box, seg);
  return box;
}

/**
 * 建物が歩道付き道路の近傍にあるか判定する
 * @param bx 建物中心 X
 * @param by 建物中心 Y
 * @param maxDist 最大探索距離
 * @param roadSegments 道路線分列
 * @returns 道路近傍なら true
 */
export function isNearAnyRoad(
  bx: number,
  by: number,
  maxDist: number,
  roadSegments: ReadonlyArray<RoadSegmentRef>,
): boolean {
  return minDistToRoadSegments(bx, by, roadSegments) <= maxDist;
}

/**
 * 指定座標から道路線分群への最短距離を算出する
 * @param px X座標
 * @param py Y座標
 * @param roadSegments 道路線分列
 * @returns 最短距離 (m)
 */
export function minDistToRoadSegments(px: number, py: number, roadSegments: ReadonlyArray<RoadSegmentRef>): number {
  const point = pointBounds(px, py);
  let best = Infinity;
  for (const seg of roadSegments) {
    if (!isSegmentBeyond(point, seg, best)) best = Math.min(best, closestPointOnRoad(px, py, seg).dist);
  }
  return best;
}

/**
 * 点 (px, py) から道路線分への最近接点座標を返す
 * @param px 点 X
 * @param py 点 Y
 * @param seg 線分
 * @returns 最近接点と距離
 */
function closestPointOnRoad(px: number, py: number, seg: RoadSegmentRef): { x: number; y: number; dist: number } {
  return closestPointOnSegment(px, py, seg.x0, seg.y0, seg.x1, seg.y1);
}

/**
 * 建物中心から最も近い斜め道路を検索する
 * @param bx 建物中心 X
 * @param by 建物中心 Y
 * @param maxReach 探索最大距離 (m)
 * @param roadSegments 道路線分列
 * @returns 最寄り斜め道路への単位法線と距離（該当なし時は null）
 */
function findNearestDiagonalRoadNormal(
  bx: number,
  by: number,
  maxReach: number,
  roadSegments: ReadonlyArray<RoadSegmentRef>,
): { nx: number; ny: number } | null {
  let bestDist = maxReach;
  let best: { nx: number; ny: number } | null = null;
  const center = pointBounds(bx, by);
  for (const seg of roadSegments) {
    if (isSegmentBeyond(center, seg, bestDist)) continue;
    const len = Math.hypot(seg.x1 - seg.x0, seg.y1 - seg.y0);
    if (len < 1) continue;
    const ux = (seg.x1 - seg.x0) / len;
    const uy = (seg.y1 - seg.y0) / len;
    if (Math.abs(ux) <= 0.12 || Math.abs(uy) <= 0.12) continue;
    const cp = closestPointOnRoad(bx, by, seg);
    if (cp.dist >= bestDist || cp.dist < 0.5) continue;
    bestDist = cp.dist;
    best = { nx: (cp.x - bx) / cp.dist, ny: (cp.y - by) / cp.dist };
  }
  return best;
}

/**
 * 斜め道路に面したビルを道路角度に沿う台形・多角形フットプリントへクリップする
 * @param bx 建物中心 X
 * @param by 建物中心 Y
 * @param w 矩形幅
 * @param d 矩形奥行
 * @param roadSegments 道路線分列
 * @returns 道路角度追従の多角形頂点列（斜め道路に面していない場合は undefined）
 */
export function computeRoadAlignedPolygon(
  bx: number,
  by: number,
  w: number,
  d: number,
  roadSegments: ReadonlyArray<RoadSegmentRef>,
): Array<[number, number]> | undefined {
  const normal = findNearestDiagonalRoadNormal(bx, by, Math.max(w, d) * 0.5 + 18, roadSegments);
  if (!normal) return undefined;
  const { nx, ny } = normal;
  // 中心から、道路に最も近い角までの距離（法線方向）
  const reach = (Math.abs(nx) * w + Math.abs(ny) * d) * 0.5;
  const cutDepth = Math.min(3.8, reach * 0.7);
  return roundAcutePolygonCorners(clipPolygonHalfPlane(buildingRect(bx, by, w, d), bx, by, nx, ny, reach - cutDepth));
}

/**
 * 折れ線を、同じ半幅の線分に分ける
 * @param pts 折れ線
 * @param clearanceHalf 建物を建てない範囲の半幅 [m]（省略時は制限しない）
 * @returns 線分
 */
export function polylineSegments(
  pts: ReadonlyArray<readonly [number, number]>,
  clearanceHalf: number | undefined,
): RoadSegmentRef[] {
  return pts.slice(1).map(([x1, y1], i) => ({ x0: pts[i][0], y0: pts[i][1], x1, y1, clearanceHalf }));
}

/**
 * プロジェクト内の道路エッジ線分列を収集する
 * @param project マッププロジェクト
 * @returns 道路線分配列（端のノードが無いエッジは含めない）
 */
export function collectRoadSegments(project: MapProject): RoadSegmentRef[] {
  const layout = getCachedRoadLayout(project.nodes, project.edges);
  const segs: RoadSegmentRef[] = [];
  for (const e of project.edges) {
    if (e.kind !== 'road') continue;
    const pts = layout.edges.get(e.id)?.base ?? [];
    const clearanceHalf =
      e.elevationMode === 'viaduct'
        ? undefined
        : roadHalfWidth(e.roadProfile) +
          Math.max(SIDEWALK_WIDTH_METERS[e.sidewalkLeft], SIDEWALK_WIDTH_METERS[e.sidewalkRight]) +
          2.0;
    segs.push(...polylineSegments(pts, clearanceHalf));
  }
  return segs;
}
