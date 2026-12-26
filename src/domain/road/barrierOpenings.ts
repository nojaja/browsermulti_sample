/**
 * 高架の線路の分岐で、ほかの線路の床版の上を横切る壁高欄を開ける範囲の計算（road_geometry_and_junction §9.4）
 */
import { type Bounds, isBeyondSegmentBounds, pointsBounds } from '../math/bounds';
import type { Vec2 } from './centerline';

/** 壁高欄を置かない床版（線路が通る範囲） */
export interface DeckArea {
  pts: Vec2[];
  halfWidth: number;
}

/** 壁高欄の区間の中の、残す範囲（0 = 始点、1 = 終点） */
export type BarrierSpan = [number, number];

/** 壁高欄が床版に入る・出る位置を探す刻み [m] */
const SCAN_STEP = 0.5;
/** 床版の縁に重なる壁高欄（自分の縁の続き）を残すための余裕 [m] */
const EDGE_TOLERANCE = 0.01;
/** 刻みの中の境目を 2 分探索で詰める回数（0.5m を 1mm 未満まで） */
const BISECT_STEPS = 10;

/**
 * 点が床版の内側にあるか（床版の両端より先は外側とみなす）
 * @param p 点
 * @param deck 床版
 * @returns 内側なら true
 */
export function isInsideDeck(p: Vec2, deck: DeckArea): boolean {
  const last = deck.pts.length - 2;
  for (let i = 0; i <= last; i++) {
    const [a, b] = [deck.pts[i], deck.pts[i + 1]];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy);
    // 途中の折れ目の外側は、手前の区間を終点で止めた距離で拾う
    if (t < 0 || (i === last && t > 1)) continue;
    const k = Math.min(1, t);
    if (Math.hypot(p[0] - a[0] - dx * k, p[1] - a[1] - dy * k) < deck.halfWidth - EDGE_TOLERANCE) return true;
  }
  return false;
}

/**
 * 床版が、壁高欄の範囲から幅の半分より離れているか（刻みごとの判定の前に、無関係な床版を外す）
 * @param wall 壁高欄の範囲
 * @param deck 床版
 * @returns 離れていれば true
 */
function isDeckBeyond(wall: Bounds, deck: DeckArea): boolean {
  const { minX: x0, minY: y0, maxX: x1, maxY: y1 } = pointsBounds(deck.pts);
  return isBeyondSegmentBounds(wall, { x0, y0, x1, y1 }, deck.halfWidth);
}

/**
 * 線分の壁高欄のうち、どの床版の内側にも入らない範囲を返す
 * @param p0 始点
 * @param p1 終点
 * @param decks 壁高欄を置かない床版
 * @returns 残す範囲（始点からの順）
 */
export function visibleBarrierSpans(p0: Vec2, p1: Vec2, decks: readonly DeckArea[]): BarrierSpan[] {
  const wall: Bounds = pointsBounds([p0, p1]);
  const near = decks.filter((deck) => !isDeckBeyond(wall, deck));
  if (near.length === 0) return [[0, 1]];
  /**
   * 線分上の位置が床版の外か
   * @param t 位置（0 = 始点、1 = 終点）
   * @returns 外なら true
   */
  const isOpen = (t: number): boolean => {
    const p: Vec2 = [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t];
    return !near.some((deck) => isInsideDeck(p, deck));
  };
  const steps = Math.max(1, Math.ceil(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / SCAN_STEP));
  const spans: BarrierSpan[] = [];
  let start = isOpen(0) ? 0 : null;
  for (let i = 1; i <= steps; i++) {
    const wasOpen = start !== null;
    if (isOpen(i / steps) === wasOpen) continue;
    const edge = findCrossing((i - 1) / steps, i / steps, (t) => isOpen(t) === wasOpen);
    if (start !== null) spans.push([start, edge]);
    start = wasOpen ? null : edge;
  }
  if (start !== null) spans.push([start, 1]);
  return spans;
}

/**
 * 判定が変わる位置を 2 分探索で求める
 * @param from 判定が変わる前の位置
 * @param to 判定が変わった後の位置
 * @param isBefore まだ変わっていないか
 * @returns 境目
 */
function findCrossing(from: number, to: number, isBefore: (t: number) => boolean): number {
  let [lo, hi] = [from, to];
  for (let i = 0; i < BISECT_STEPS; i++) {
    const mid = (lo + hi) / 2;
    if (isBefore(mid)) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
