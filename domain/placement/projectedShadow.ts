import type { ProceduralBuildingDescriptor } from './proceduralStructures';

/**
 * ワールドの投影シャドウ（collision_dent_shadow_and_vehicle_tuning_spec §3）
 *
 * 車両・人物のドロップシャドウ（computeDropShadowOffset）と同じ太陽方向・長さで、
 * 建物・高架・配置物の影を地面へ投影した平面多角形として求める。座標は [ワールド X, ワールド Y]。
 */

/** 影の伸びる方向（ワールド XY の単位ベクトル） */
export const SHADOW_DIR = { x: Math.SQRT1_2, y: Math.SQRT1_2 } as const;
/** 高さ 1m あたりの影の長さ [m] */
export const SHADOW_LENGTH_PER_METER = 0.55;

/** 影を落とす物体（足元の凸多角形と高さ） */
export interface ShadowCaster {
  polygon: Array<[number, number]>;
  height: number;
}

/**
 * 外積の z 成分（o→a と o→b）
 * @param o 基点
 * @param a 点 A
 * @param b 点 B
 * @returns 外積
 */
function cross(o: [number, number], a: [number, number], b: [number, number]): number {
  return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
}

/**
 * 2D 凸包（Andrew の単調連鎖法。反時計回り・同一直線上の点は除く）
 * @param points 点群
 * @returns 凸包の頂点列
 */
export function convexHull2D(points: ReadonlyArray<[number, number]>): Array<[number, number]> {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (pts.length <= 2) return pts;
  const lower: Array<[number, number]> = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: Array<[number, number]> = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

/**
 * 足元の多角形と、それを高さ分だけ太陽と反対へずらした多角形の凸包（= 凸な物体の影）
 * @param footprint 足元の多角形
 * @param heightMeters 高さ [m]
 * @returns 影の多角形
 */
export function computeProjectedShadowPolygon(
  footprint: ReadonlyArray<[number, number]>,
  heightMeters: number,
): Array<[number, number]> {
  const len = Math.max(0, heightMeters) * SHADOW_LENGTH_PER_METER;
  const ox = SHADOW_DIR.x * len;
  const oy = SHADOW_DIR.y * len;
  const shifted = footprint.map(([x, y]): [number, number] => [x + ox, y + oy]);
  return convexHull2D([...footprint, ...shifted]);
}

/**
 * 建物の影を落とす物体（当たり矩形ごと。台形等は footprintPolygon）と高さ
 * 高さ = 各層の上端の最大値 + 屋根の高さ。
 * @param b 建物記述子
 * @returns 影を落とす物体
 */
export function buildingShadowCasters(b: ProceduralBuildingDescriptor): ShadowCaster[] {
  const top = b.layers.reduce((m, l) => Math.max(m, l.zBottom + l.height), 0);
  const height = top + (b.roofHeight ?? 0);
  if (b.footprintPolygon && b.footprintPolygon.length >= 3) {
    return [{ polygon: convexHull2D(b.footprintPolygon), height }];
  }
  return b.collisionParts.map((p) => ({
    polygon: [
      [p.x - p.w / 2, p.y - p.d / 2],
      [p.x + p.w / 2, p.y - p.d / 2],
      [p.x + p.w / 2, p.y + p.d / 2],
      [p.x - p.w / 2, p.y + p.d / 2],
    ],
    height,
  }));
}

/** 影を貼る地面からの高さ [m] */
export const SHADOW_GROUND_OFFSET = 0.06;

/**
 * 地面から minHeight 以上高い三角形（高架の床版など）を、頂点ごとの高さに応じて太陽と反対へずらして地面へ投影する
 * @param verts 三角形頂点列（[x, 高さ, y] の並び）
 * @param groundAt 地面の高さ
 * @param minHeight 影を落とす最低の高さ [m]（地上の道路などは除く）
 * @returns 投影した三角形頂点列（[x, 高さ, y]。高さは地面 + SHADOW_GROUND_OFFSET）
 */
export function projectElevatedTrianglesToGround(
  verts: Float32Array,
  groundAt: (x: number, y: number) => number,
  minHeight: number,
): Float32Array {
  const out: number[] = [];
  for (let t = 0; t + 8 < verts.length; t += 9) {
    let elevated = true;
    const hs: number[] = [];
    for (let k = 0; k < 3; k++) {
      const x = verts[t + k * 3];
      const y = verts[t + k * 3 + 2];
      const h = verts[t + k * 3 + 1] - groundAt(x, y);
      if (h < minHeight) elevated = false;
      hs.push(h);
    }
    if (!elevated) continue;
    for (let k = 0; k < 3; k++) {
      const len = hs[k] * SHADOW_LENGTH_PER_METER;
      const x = verts[t + k * 3] + SHADOW_DIR.x * len;
      const y = verts[t + k * 3 + 2] + SHADOW_DIR.y * len;
      out.push(x, groundAt(x, y) + SHADOW_GROUND_OFFSET, y);
    }
  }
  return new Float32Array(out);
}

/** 建物・高架の影の中にある草・車両・人物の明るさ係数（shadow_sfx_and_casual_controls_spec §1.4） */
export const IN_SHADOW_BRIGHTNESS = 0.55;

/**
 * 向き付きの箱（車両など）の投影シャドウ
 * 足元の矩形を下端の高さ分ずらした矩形と、上端の高さ分ずらした矩形の凸包（ジャンプ中は足元から離れる）。
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param angle 向き [rad]（+X 前方）
 * @param length 全長 [m]
 * @param width 幅 [m]
 * @param bottomHeight 下端の地面からの高さ [m]
 * @param topHeight 上端の地面からの高さ [m]
 * @returns 影の多角形（最大 8 頂点）
 */
export function computeOrientedBoxShadowPolygon(
  cx: number,
  cy: number,
  angle: number,
  length: number,
  width: number,
  bottomHeight: number,
  topHeight: number,
): Array<[number, number]> {
  const fx = Math.cos(angle);
  const fy = Math.sin(angle);
  const hl = length / 2;
  const hw = width / 2;
  const corners: Array<[number, number]> = [
    [cx + fx * hl - fy * hw, cy + fy * hl + fx * hw],
    [cx + fx * hl + fy * hw, cy + fy * hl - fx * hw],
    [cx - fx * hl + fy * hw, cy - fy * hl - fx * hw],
    [cx - fx * hl - fy * hw, cy - fy * hl + fx * hw],
  ];
  /**
   * 足元の矩形を高さ h の影の長さだけずらす
   * @param h 高さ [m]
   * @returns ずらした矩形
   */
  const shift = (h: number): Array<[number, number]> => {
    const len = Math.max(0, h) * SHADOW_LENGTH_PER_METER;
    return corners.map(([x, y]): [number, number] => [x + SHADOW_DIR.x * len, y + SHADOW_DIR.y * len]);
  };
  return convexHull2D([...shift(bottomHeight), ...shift(topHeight)]);
}

/** 影の場（点が建物・高架の影の中か） */
export interface ShadowField {
  /** 登録した影の多角形の数 */
  readonly polygonCount: number;
  /**
   * 点が影の中か
   * @param x ワールド X
   * @param y ワールド Y
   * @returns 影の中なら true
   */
  isShadowedAt(x: number, y: number): boolean;
}

/** 影の場の空間格子の大きさ [m] */
const SHADOW_FIELD_CELL_METERS = 20;

/**
 * 点が多角形の中か（交差数判定。巻き方向は問わない）
 * @param poly 多角形
 * @param x 点 X
 * @param y 点 Y
 * @returns 中なら true
 */
function pointInPolygon(poly: ReadonlyArray<[number, number]>, x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * 多角形を外接矩形が重なる空間格子のセルへ登録する
 * @param cells セル → 多角形一覧
 * @param poly 多角形
 */
function registerPolygonInCells(
  cells: Map<string, Array<ReadonlyArray<[number, number]>>>,
  poly: ReadonlyArray<[number, number]>,
): void {
  const C = SHADOW_FIELD_CELL_METERS;
  const xs = poly.map(([x]) => x);
  const ys = poly.map(([, y]) => y);
  const gx0 = Math.floor(Math.min(...xs) / C);
  const gx1 = Math.floor(Math.max(...xs) / C);
  for (let gy = Math.floor(Math.min(...ys) / C); gy <= Math.floor(Math.max(...ys) / C); gy++) {
    for (let gx = gx0; gx <= gx1; gx++) {
      const key = `${gx},${gy}`;
      const list = cells.get(key);
      if (list) list.push(poly);
      else cells.set(key, [poly]);
    }
  }
}

/**
 * 影の多角形群から影の場を作る（20m の空間格子へ外接矩形で登録）
 * @param polygons 影の多角形（建物の影の凸包・高架の影の三角形など）
 * @returns 影の場
 */
export function createShadowField(polygons: ReadonlyArray<ReadonlyArray<[number, number]>>): ShadowField {
  const C = SHADOW_FIELD_CELL_METERS;
  const cells = new Map<string, Array<ReadonlyArray<[number, number]>>>();
  let count = 0;
  for (const poly of polygons) {
    if (poly.length < 3) continue;
    count++;
    registerPolygonInCells(cells, poly);
  }
  return {
    polygonCount: count,
    /**
     * 点が影の中か
     * @param x ワールド X
     * @param y ワールド Y
     * @returns 影の中なら true
     */
    isShadowedAt(x: number, y: number): boolean {
      const list = cells.get(`${Math.floor(x / C)},${Math.floor(y / C)}`);
      return !!list && list.some((poly) => pointInPolygon(poly, x, y));
    },
  };
}
