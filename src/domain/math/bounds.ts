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
  for (const [x, y] of points) {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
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
 * 多角形の符号付き面積
 * @param points 頂点列
 * @returns 面積（+X → +Y の向きに回るなら正。3 点未満なら 0）
 */
export function signedArea(points: ReadonlyArray<readonly [number, number]>): number {
  let twice = 0;
  for (let i = 0; i < points.length; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[(i + 1) % points.length];
    twice += x0 * y1 - x1 * y0;
  }
  return twice / 2;
}
