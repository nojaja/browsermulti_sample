/** 軸に平行な外接矩形 */
export interface Bounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/**
 * 点列（多角形・折れ線）の外接矩形を求める
 * @param points 点列
 * @returns 外接矩形（点が無ければ min が正、max が負の無限大）
 */
export function pointsBounds(points: ReadonlyArray<readonly [number, number]>): Bounds {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    minX = Math.min(minX, p[0]);
    maxX = Math.max(maxX, p[0]);
    minY = Math.min(minY, p[1]);
    maxY = Math.max(maxY, p[1]);
  }
  return { minX, maxX, minY, maxY };
}

/**
 * 2 つの外接矩形が重なるか（辺が触れるだけでも重なりとする）
 * @param a 矩形 A
 * @param b 矩形 B
 * @returns 重なるなら true
 */
export function boundsOverlap(a: Bounds, b: Bounds): boolean {
  return a.minX <= b.maxX && b.minX <= a.maxX && a.minY <= b.maxY && b.minY <= a.maxY;
}

/**
 * 2 つの外接矩形の内側どうしが重なるか（辺が触れるだけなら重なりとしない）
 * @param a 矩形 A
 * @param b 矩形 B
 * @returns 重なるなら true
 */
export function boundsInteriorOverlap(a: Bounds, b: Bounds): boolean {
  return a.minX < b.maxX && b.minX < a.maxX && a.minY < b.maxY && b.minY < a.maxY;
}

/**
 * 1 点だけの矩形
 * @param x X 座標
 * @param y Y 座標
 * @returns 矩形
 */
export function pointBounds(x: number, y: number): Bounds {
  return { minX: x, maxX: x, minY: y, maxY: y };
}

/**
 * 点が、外接矩形を margin だけ広げた範囲の中か（縁の上も中とする）
 * @param b 外接矩形
 * @param x X 座標
 * @param y Y 座標
 * @param margin 広げる距離
 * @returns 中なら true
 */
export function isWithinBounds(b: Bounds, x: number, y: number, margin: number): boolean {
  return x >= b.minX - margin && x <= b.maxX + margin && y >= b.minY - margin && y <= b.maxY + margin;
}

/**
 * 矩形と線分の外接矩形が、どちらかの軸で limit より離れているか（矩形内のどの点からも線分まで limit より遠い）。
 * 多数の線分を絞り込むために使うので、離れていると分かった時点で打ち切る。
 * @param b 矩形
 * @param seg 線分
 * @param seg.x0 始点 X
 * @param seg.y0 始点 Y
 * @param seg.x1 終点 X
 * @param seg.y1 終点 Y
 * @param limit 距離
 * @returns 離れているなら true
 */
export function isBeyondSegmentBounds(
  b: Bounds,
  seg: { x0: number; y0: number; x1: number; y1: number },
  limit: number,
): boolean {
  return (
    Math.min(seg.x0, seg.x1) - b.maxX > limit ||
    b.minX - Math.max(seg.x0, seg.x1) > limit ||
    Math.min(seg.y0, seg.y1) - b.maxY > limit ||
    b.minY - Math.max(seg.y0, seg.y1) > limit
  );
}

/**
 * 点が、詰めた配列の o 番目からの外接矩形 [最小 X, 最小 Y, 最大 X, 最大 Y] を limit だけ広げた範囲の外にあるか
 * @param b 外接矩形の配列
 * @param o 先頭オフセット
 * @param x X
 * @param y Y
 * @param limit 広げる距離
 * @returns 範囲の外なら true
 */
export function isOutsidePackedBounds(b: Float64Array, o: number, x: number, y: number, limit: number): boolean {
  return x < b[o] - limit || y < b[o + 1] - limit || x > b[o + 2] + limit || y > b[o + 3] + limit;
}

/**
 * 多角形の符号付き面積
 * @param points 頂点列
 * @returns 面積（+X → +Y の向きに回るなら正。3 点未満なら 0）
 */
export function signedArea(points: ReadonlyArray<readonly [number, number]>): number {
  let twice = 0;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const q = points[(i + 1) % points.length];
    twice += p[0] * q[1] - q[0] * p[1];
  }
  return twice / 2;
}
