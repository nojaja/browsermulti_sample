/**
 * 道路の線分と、道路から建物までの離れ
 */
import { type Bounds, pointsBounds } from '../../math/bounds';
import { closestPointOnSegment } from '../../math/scalar';
import { SIDEWALK_WIDTH_METERS, roadHalfWidth } from '../../road/profiles';
import { getCachedRoadLayout } from '../../road/roadLayout';
import type { MapNode, MapProject } from '../../schema/mapSchema';
import { buildingRect, clipPolygonHalfPlane, roundAcutePolygonCorners } from './PolygonOps';
import type { RoadSegmentRef } from './StructureTypes';

/** 粗い絞り込みで、距離がちょうど境目の線分を丸め誤差で落とさないための余裕 [m] */
const SEGMENT_REACH_SLACK = 1e-6;

/**
 * 矩形と道路線分の外接矩形が、少なくとも reach だけ離れているか（線分までの正確な距離を求める前の粗い絞り込み）
 * @param b 矩形
 * @param seg 道路線分
 * @param reach 距離 [m]
 * @returns 矩形内のどの点からも線分まで reach 以上あるなら true
 */
function isSegmentBeyond(b: Bounds, seg: RoadSegmentRef, reach: number): boolean {
  const limit = reach + SEGMENT_REACH_SLACK;
  return (
    Math.min(seg.x0, seg.x1) - b.maxX > limit ||
    b.minX - Math.max(seg.x0, seg.x1) > limit ||
    Math.min(seg.y0, seg.y1) - b.maxY > limit ||
    b.minY - Math.max(seg.y0, seg.y1) > limit
  );
}

/**
 * 1 点だけの矩形
 * @param x X 座標
 * @param y Y 座標
 * @returns 矩形
 */
function pointBounds(x: number, y: number): Bounds {
  return { minX: x, maxX: x, minY: y, maxY: y };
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
    const ch = seg.clearanceHalf;
    if (ch === undefined || isSegmentBeyond(bounds, seg, ch) || !hasRoadClearanceViolation(cur, seg, ch)) continue;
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
  const nx = (box.x - cp.x) / cp.dist;
  const ny = (box.y - cp.y) / cp.dist;
  const alongX = Math.abs(nx) >= Math.abs(ny);
  const span = alongX ? box.w : box.d;
  const edgeDist = Math.abs(alongX ? box.x - cp.x : box.y - cp.y) - span * 0.5;
  const trim = Math.min(clearanceHalf - edgeDist, span - 4.0);
  if (trim <= 0.01) return;
  if (alongX) {
    box.w -= trim;
    box.x += Math.sign(nx) * trim * 0.5;
  } else {
    box.d -= trim;
    box.y += Math.sign(ny) * trim * 0.5;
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
 * 道路エッジのサンプリング済み中心線点列（またはフォールバック折れ線）を返す
 * @param e 道路エッジ
 * @param a 始点ノード
 * @param b 終点ノード
 * @param base レイアウト計算済みの中心線（存在する場合）
 * @returns 2D 点列
 */
function resolveEdgeRoadPoints(
  e: MapProject['edges'][number],
  a: MapNode,
  b: MapNode,
  base: ReadonlyArray<readonly [number, number]> | undefined,
): Array<{ x: number; y: number }> {
  if (base && base.length >= 2) return base.map(([x, y]) => ({ x, y }));
  return [{ x: a.x, y: a.y }, ...(e.controlPoints ?? []).map(([x, y]) => ({ x, y })), { x: b.x, y: b.y }];
}

/**
 * プロジェクト内の道路エッジ線分列を収集する
 * @param project マッププロジェクト
 * @param nodeMap ノード辞書
 * @returns 道路線分配列
 */
export function collectRoadSegments(project: MapProject, nodeMap: Map<string, MapNode>): RoadSegmentRef[] {
  const layout = getCachedRoadLayout(project.nodes, project.edges);
  const segs: RoadSegmentRef[] = [];
  for (const e of project.edges) {
    if (e.kind !== 'road') continue;
    const a = nodeMap.get(e.from);
    const b = nodeMap.get(e.to);
    if (!a || !b) continue;
    const pts = resolveEdgeRoadPoints(e, a, b, layout.edges.get(e.id)?.base);
    const clearanceHalf =
      e.elevationMode === 'viaduct'
        ? undefined
        : roadHalfWidth(e.roadProfile) +
          Math.max(SIDEWALK_WIDTH_METERS[e.sidewalkLeft], SIDEWALK_WIDTH_METERS[e.sidewalkRight]) +
          2.0;
    for (let i = 0; i + 1 < pts.length; i++) {
      segs.push({ x0: pts[i].x, y0: pts[i].y, x1: pts[i + 1].x, y1: pts[i + 1].y, clearanceHalf });
    }
  }
  return segs;
}
