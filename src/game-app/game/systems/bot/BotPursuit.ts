import type { PathPoint } from '../BotPathfinder';

/** 先読み距離の下限（m。§15-2） */
export const PURSUIT_MIN_LOOKAHEAD_METERS = 6.0;
/** 先読み距離の上限（m。§15-2） */
const PURSUIT_MAX_LOOKAHEAD_METERS = 16.0;
/** 先読み距離の車速係数（秒。§15-2） */
const PURSUIT_LOOKAHEAD_PER_SPEED = 0.6;
/** 先読みを打ち切る急な折れ点の折れ角（rad。§15-2） */
const PURSUIT_SHARP_VERTEX_RAD = 0.6;
/** 最小旋回円の半径下限（m。§15-3） */
const TURN_CIRCLE_MIN_RADIUS_METERS = 3.5;
/** 最小旋回円の半径の車速係数（秒。§15-3） */
const TURN_CIRCLE_RADIUS_PER_SPEED = 0.5;

/**
 * 車速に応じた先読み距離 `clamp(速度 × 0.6, 6, 16)` を返す（§15-2）。
 * @param speed 車速（m/s）
 * @returns 先読み距離（m）
 */
export function pursuitLookahead(speed: number): number {
  return Math.max(
    PURSUIT_MIN_LOOKAHEAD_METERS,
    Math.min(PURSUIT_MAX_LOOKAHEAD_METERS, speed * PURSUIT_LOOKAHEAD_PER_SPEED),
  );
}

/**
 * 点を線分 a→b へ射影したときの線分パラメータ t（0 = a、1 = b。範囲外もそのまま返す）。
 * @param px 点 X
 * @param py 点 Y
 * @param a 線分始点
 * @param b 線分終点
 * @returns 射影パラメータ（線分長 0 のときは 1）
 */
export function segmentProgress(px: number, py: number, a: PathPoint, b: PathPoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 1e-9) return 1;
  return ((px - a.x) * dx + (py - a.y) * dy) / lenSq;
}

/**
 * 点が車両の最小旋回円（半径 `max(3.5, 速度 × 0.5)` m の左右の円）の内側にあるか判定する（§15-3）。
 * 旋回円の内側の点は、その速度のまま全舵で回り続けても到達できない（周回する）ため。
 * @param x 車両 X
 * @param y 車両 Y
 * @param angle 車体の向き（rad）
 * @param speed 車速（m/s）
 * @param px 判定する点 X
 * @param py 判定する点 Y
 * @returns 旋回円の内側なら true
 */
export function isInsideTurningCircle(
  x: number,
  y: number,
  angle: number,
  speed: number,
  px: number,
  py: number,
): boolean {
  const radius = Math.max(TURN_CIRCLE_MIN_RADIUS_METERS, speed * TURN_CIRCLE_RADIUS_PER_SPEED);
  const dx = px - x;
  const dy = py - y;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const forward = dx * c + dy * s;
  const lateral = -dx * s + dy * c;
  return Math.hypot(forward, Math.abs(lateral) - radius) < radius;
}

/**
 * 車線経路のウェイポイント番号を、自車の射影が通過した分だけ進める（§15-2）。
 * 番号 i（> 0）は直前の線分 (i-1)→i への射影が終点を越えたら、番号 0 は線分 0→1 への射影が始点を越えたら通過とする。
 * 最終ウェイポイントは呼び出し側の到達判定に任せるため進めない。
 * @param px 自車 X
 * @param py 自車 Y
 * @param waypoints ウェイポイント列
 * @param index 現在のウェイポイント番号
 * @returns 更新後のウェイポイント番号
 */
export function advanceLaneRouteIndex(px: number, py: number, waypoints: PathPoint[], index: number): number {
  let i = index;
  while (i < waypoints.length - 1) {
    const passed =
      i === 0
        ? segmentProgress(px, py, waypoints[0], waypoints[1]) >= 0
        : segmentProgress(px, py, waypoints[i - 1], waypoints[i]) >= 1;
    if (!passed) break;
    i++;
  }
  return i;
}

/**
 * 頂点での折れ角が急か（折れ角 0.6 rad 超）を判定する。
 * @param prev 頂点の手前の点
 * @param vertex 頂点
 * @param next 頂点の次の点
 * @returns 急な折れ点なら true
 */
function isSharpVertex(prev: PathPoint, vertex: PathPoint, next: PathPoint | undefined): boolean {
  if (!next) return false;
  const a1 = Math.atan2(vertex.y - prev.y, vertex.x - prev.x);
  const a2 = Math.atan2(next.y - vertex.y, next.x - vertex.x);
  return Math.abs(Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1))) > PURSUIT_SHARP_VERTEX_RAD;
}

/**
 * 先読みの起点（現在ウェイポイントへ入る線分への自車の射影点。番号 0 なら自車位置）を返す。
 * @param px 自車 X
 * @param py 自車 Y
 * @param waypoints ウェイポイント列
 * @param index 現在のウェイポイント番号
 * @returns 起点
 */
function pursuitStartPoint(px: number, py: number, waypoints: PathPoint[], index: number): PathPoint {
  if (index === 0) return { x: px, y: py };
  const a = waypoints[index - 1];
  const b = waypoints[index];
  const t = Math.max(0, Math.min(1, segmentProgress(px, py, a, b)));
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/**
 * 経路上で起点から先読み距離だけ進んだ点（先読み追従の目標点）を返す（§15-2）。
 * 途中に急な折れ点があり自車からその折れ点までが 6m を超える場合は折れ点を返す（交差点の角を大きく切り込まないため）。
 * @param px 自車 X
 * @param py 自車 Y
 * @param waypoints ウェイポイント列（1 点以上）
 * @param index 現在のウェイポイント番号
 * @param lookahead 先読み距離（m）
 * @returns 目標点
 */
export function pickPursuitPoint(
  px: number,
  py: number,
  waypoints: PathPoint[],
  index: number,
  lookahead: number,
): PathPoint {
  let prev = pursuitStartPoint(px, py, waypoints, index);
  let budget = lookahead;
  for (let j = index; j < waypoints.length; j++) {
    const wp = waypoints[j];
    const leg = Math.hypot(wp.x - prev.x, wp.y - prev.y);
    if (leg >= budget) {
      const r = leg > 1e-9 ? budget / leg : 0;
      return { x: prev.x + (wp.x - prev.x) * r, y: prev.y + (wp.y - prev.y) * r };
    }
    budget -= leg;
    const sharp = isSharpVertex(prev, wp, waypoints[j + 1]);
    if (sharp && Math.hypot(wp.x - px, wp.y - py) > PURSUIT_MIN_LOOKAHEAD_METERS) return wp;
    prev = wp;
  }
  return waypoints[waypoints.length - 1];
}
