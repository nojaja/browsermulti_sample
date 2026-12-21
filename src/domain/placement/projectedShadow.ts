import { centeredRectPolygon } from '../math/scalar';
import { buildRoundedBarrelPolygon, type ProceduralBuildingDescriptor } from './proceduralStructures';

/**
 * ワールドの投影シャドウ（collision_dent_shadow_and_vehicle_tuning_spec §3）
 *
 * 車両・人物のドロップシャドウ（computeDropShadowOffset）と同じ太陽方向・長さで、
 * 建物・高架・配置物の影を地面へ投影した平面多角形として求める。座標は [ワールド X, ワールド Y]。
 */

/**
 * 影の伸びる方向（ワールド XY の単位ベクトル。+X = 東、+Y = 南）
 * 日本（東京）の午前の太陽は南東にあるため、影は北西 (−X, −Y) へ落とす（visual_update_daytime_tokyo_spec §3.2）。
 */
export const SHADOW_DIR = { x: -Math.SQRT1_2, y: -Math.SQRT1_2 } as const;
/** 高さ 1m あたりの影の長さ [m] */
export const SHADOW_LENGTH_PER_METER = 0.55;

/** 影の向きと長さ（太陽の状態。domain/vfx/sunPath の SunState と同じ形） */
export interface ShadowSunLike {
  /** 影の伸びる向き（単位ベクトル） */
  dirX: number;
  dirY: number;
  /** 高さ 1m あたりの影の長さ [m] */
  lengthPerMeter: number;
}

/** 固定の太陽の影の向きと長さ */
export const FIXED_SHADOW_SUN: ShadowSunLike = {
  dirX: SHADOW_DIR.x,
  dirY: SHADOW_DIR.y,
  lengthPerMeter: SHADOW_LENGTH_PER_METER,
};

/** 影を落とす物体（足元の凸多角形と高さ） */
export interface ShadowCaster {
  polygon: Array<[number, number]>;
  /** 上端の高さ（地面から）[m] */
  height: number;
  /** 下端の高さ（地面から。宙に浮いた物体＝ラーメン橋脚の梁など。省略時は 0 = 地面に立つ）[m] */
  baseHeight?: number;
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
 * @param baseHeightMeters 下端の高さ [m]（宙に浮いた物体。省略時は地面に立つ）
 * @returns 影の多角形
 */
export function computeProjectedShadowPolygon(
  footprint: ReadonlyArray<[number, number]>,
  heightMeters: number,
  baseHeightMeters = 0,
): Array<[number, number]> {
  /**
   * 高さ h の断面を地面へ投影する
   * @param h 高さ [m]
   * @returns 投影した外形
   */
  const project = (h: number): Array<[number, number]> => {
    const len = Math.max(0, h) * SHADOW_LENGTH_PER_METER;
    return footprint.map(([x, y]): [number, number] => [x + SHADOW_DIR.x * len, y + SHADOW_DIR.y * len]);
  };
  return convexHull2D([...project(baseHeightMeters), ...project(heightMeters)]);
}

/**
 * 建物の影を落とす物体（当たり矩形ごと。台形等は footprintPolygon、角を斜めに切った rounded_barrel は描画・当たり判定と同じ 8 角形）と高さ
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
  if (b.footprintShape === 'rounded_barrel') {
    return [{ polygon: buildRoundedBarrelPolygon(b.x, b.y, b.w, b.d), height }];
  }
  return b.collisionParts.map((p) => ({
    polygon: centeredRectPolygon(p.x, p.y, p.w, p.d),
    height,
  }));
}

/**
 * 太陽光（DirectionalLight）の位置を投影影の向きから求める（visual_update_daytime_tokyo_spec §3.2）
 *
 * 光と影の向きを一致させるため、影の向き SHADOW_DIR と長さ SHADOW_LENGTH_PER_METER を正とし、
 * 水平成分 = -SHADOW_DIR × SHADOW_LENGTH_PER_METER、鉛直成分 = 1 の向きに distance 離して置く（仰角 ≈ 61.2°）。
 * @param distance 光源までの距離 [m]（光源の注視点は原点）
 * @returns Three.js 座標（x = ワールド X、y = 高さ、z = ワールド Y）の位置
 */
export function computeSunLightPosition(distance: number): { x: number; y: number; z: number } {
  const hx = -SHADOW_DIR.x * SHADOW_LENGTH_PER_METER;
  const hz = -SHADOW_DIR.y * SHADOW_LENGTH_PER_METER;
  const k = distance / Math.hypot(hx, 1, hz);
  return { x: hx * k, y: k, z: hz * k };
}

/** 影を貼る地面からの高さ [m]（歩道と車道の段差 0.07m をまたぐ三角形の潜りを防ぐ） */
export const SHADOW_GROUND_OFFSET = 0.085;

/**
 * 頂点配列 verts のオフセット t にある三角形の各頂点の地面からの高さを返す（minHeight 未満があれば null）
 * @param verts 三角形頂点列
 * @param t 先頭インデックス
 * @param groundAt 地面の高さ関数
 * @param minHeight 最低高さ [m]
 * @returns 3 頂点の高さ配列、または条件未満なら null
 */
export function elevatedTriangleHeights(
  verts: Float32Array,
  t: number,
  groundAt: (x: number, y: number) => number,
  minHeight: number,
): [number, number, number] | null {
  let elevated = true;
  const hs: [number, number, number] = [0, 0, 0];
  for (let k = 0; k < 3; k++) {
    const x = verts[t + k * 3];
    const y = verts[t + k * 3 + 2];
    const h = verts[t + k * 3 + 1] - groundAt(x, y);
    if (h < minHeight) elevated = false;
    hs[k] = h;
  }
  return elevated ? hs : null;
}

/**
 * 地面から minHeight 以上高い三角形（高架の床版など）を、頂点ごとの高さに応じて太陽と反対へずらして地面へ投影する
 * @param verts 三角形頂点列（[x, 高さ, y] の並び）
 * @param groundAt 地面の高さ
 * @param minHeight 影を落とす最低の高さ [m]（地上の道路などは除く）
 * @param heightsOut 渡せば、出力の頂点ごとの地面からの高さを足す（影を今の太陽へずらすため。visual_update_daytime_tokyo_spec §10.6）
 * @returns 投影した三角形頂点列（[x, 高さ, y]。高さは地面 + SHADOW_GROUND_OFFSET）
 */
export function projectElevatedTrianglesToGround(
  verts: Float32Array,
  groundAt: (x: number, y: number) => number,
  minHeight: number,
  heightsOut?: number[],
): Float32Array {
  const out: number[] = [];
  for (let t = 0; t + 8 < verts.length; t += 9) {
    const hs = elevatedTriangleHeights(verts, t, groundAt, minHeight);
    if (!hs) continue;
    for (let k = 0; k < 3; k++) {
      const len = hs[k] * SHADOW_LENGTH_PER_METER;
      const x = verts[t + k * 3] + SHADOW_DIR.x * len;
      const y = verts[t + k * 3 + 2] + SHADOW_DIR.y * len;
      out.push(x, groundAt(x, y) + SHADOW_GROUND_OFFSET, y);
      heightsOut?.push(hs[k]);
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

const tmpBoxPtsX = new Float64Array(8);
const tmpBoxPtsY = new Float64Array(8);
const tmpBoxOrder = new Int32Array(8);
const tmpHullIdx = new Int32Array(16);

/**
 * 固定長バッファ上の 2D 点群に対する外積の z 成分。
 * @param xs X 配列
 * @param ys Y 配列
 * @param oi 基点インデックス
 * @param ai 点 A インデックス
 * @param bi 点 B インデックス
 * @returns 外積
 */
function crossIndexed(xs: Float64Array, ys: Float64Array, oi: number, ai: number, bi: number): number {
  return (xs[ai] - xs[oi]) * (ys[bi] - ys[oi]) - (ys[ai] - ys[oi]) * (xs[bi] - xs[oi]);
}

/**
 * 8 点のインデックス配列を (x, y) 昇順に挿入ソートする。
 */
function sortTmpBoxOrder(): void {
  for (let i = 0; i < 8; i++) tmpBoxOrder[i] = i;
  for (let i = 1; i < 8; i++) {
    const key = tmpBoxOrder[i];
    const kx = tmpBoxPtsX[key];
    const ky = tmpBoxPtsY[key];
    let j = i - 1;
    while (j >= 0) {
      const oj = tmpBoxOrder[j];
      const ox = tmpBoxPtsX[oj];
      if (ox < kx || (ox === kx && tmpBoxPtsY[oj] <= ky)) break;
      tmpBoxOrder[j + 1] = oj;
      j--;
    }
    tmpBoxOrder[j + 1] = key;
  }
}

/**
 * ソート済みインデックス列から片側凸包チェーンを構築して tmpHullIdx へ書き込む。
 * @param start 開始位置
 * @param end 終了位置（到達しない）
 * @param step 進行方向 (+1 / -1)
 * @param outOffset tmpHullIdx の書き込み開始オフセット
 * @returns 書き込んだ頂点数
 */
function buildHalfHull(start: number, end: number, step: number, outOffset: number): number {
  let len = 0;
  let i = start;
  while (i !== end) {
    const p = tmpBoxOrder[i];
    while (
      len >= 2 &&
      crossIndexed(tmpBoxPtsX, tmpBoxPtsY, tmpHullIdx[outOffset + len - 2], tmpHullIdx[outOffset + len - 1], p) <= 0
    ) {
      len--;
    }
    tmpHullIdx[outOffset + len++] = p;
    i += step;
  }
  return len;
}

/**
 * 向き付きの箱（車両など）の投影シャドウの頂点を、配列アロケーションなしで出力配列へ書き込む（最大 8 頂点）。
 * 頂点数が 8 未満の場合は最後の頂点を複製して埋める。
 * @param outX 出力 X 座標バッファ（長さ 8 以上）
 * @param outY 出力 Y 座標バッファ（長さ 8 以上）
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param angle 向き [rad]（+X 前方）
 * @param length 全長 [m]
 * @param width 幅 [m]
 * @param bottomHeight 下端の地面からの高さ [m]
 * @param topHeight 上端の地面からの高さ [m]
 * @param sun 影の向きと長さ（省略時は固定の太陽。visual_update_daytime_tokyo_spec §10.6）
 * @returns 書き込んだ実頂点数（最大 8）
 */
export function fillOrientedBoxShadowPositions(
  outX: Float64Array,
  outY: Float64Array,
  cx: number,
  cy: number,
  angle: number,
  length: number,
  width: number,
  bottomHeight: number,
  topHeight: number,
  sun: ShadowSunLike = FIXED_SHADOW_SUN,
): number {
  const fx = Math.cos(angle);
  const fy = Math.sin(angle);
  const hl = length * 0.5;
  const hw = width * 0.5;
  const lenB = Math.max(0, bottomHeight) * sun.lengthPerMeter;
  const lenT = Math.max(0, topHeight) * sun.lengthPerMeter;
  const oxB = sun.dirX * lenB;
  const oyB = sun.dirY * lenB;
  const oxT = sun.dirX * lenT;
  const oyT = sun.dirY * lenT;

  const x0 = cx + fx * hl - fy * hw;
  const y0 = cy + fy * hl + fx * hw;
  const x1 = cx + fx * hl + fy * hw;
  const y1 = cy + fy * hl - fx * hw;
  const x2 = cx - fx * hl + fy * hw;
  const y2 = cy - fy * hl - fx * hw;
  const x3 = cx - fx * hl - fy * hw;
  const y3 = cy - fy * hl + fx * hw;

  tmpBoxPtsX[0] = x0 + oxB;
  tmpBoxPtsY[0] = y0 + oyB;
  tmpBoxPtsX[1] = x1 + oxB;
  tmpBoxPtsY[1] = y1 + oyB;
  tmpBoxPtsX[2] = x2 + oxB;
  tmpBoxPtsY[2] = y2 + oyB;
  tmpBoxPtsX[3] = x3 + oxB;
  tmpBoxPtsY[3] = y3 + oyB;
  tmpBoxPtsX[4] = x0 + oxT;
  tmpBoxPtsY[4] = y0 + oyT;
  tmpBoxPtsX[5] = x1 + oxT;
  tmpBoxPtsY[5] = y1 + oyT;
  tmpBoxPtsX[6] = x2 + oxT;
  tmpBoxPtsY[6] = y2 + oyT;
  tmpBoxPtsX[7] = x3 + oxT;
  tmpBoxPtsY[7] = y3 + oyT;

  sortTmpBoxOrder();
  const lowerLen = buildHalfHull(0, 8, 1, 0);
  const upperLen = buildHalfHull(7, -1, -1, 8);

  let count = 0;
  for (let i = 0; i < lowerLen - 1; i++) {
    const idx = tmpHullIdx[i];
    outX[count] = tmpBoxPtsX[idx];
    outY[count] = tmpBoxPtsY[idx];
    count++;
  }
  for (let i = 0; i < upperLen - 1; i++) {
    const idx = tmpHullIdx[8 + i];
    outX[count] = tmpBoxPtsX[idx];
    outY[count] = tmpBoxPtsY[idx];
    count++;
  }
  const lastX = outX[count - 1];
  const lastY = outY[count - 1];
  for (let i = count; i < 8; i++) {
    outX[i] = lastX;
    outY[i] = lastY;
  }
  return count;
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

interface ShadowPolygonEntry {
  poly: ReadonlyArray<[number, number]>;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/**
 * 2D 格子座標を単一整数キーへエンコードする。
 * @param gx 格子 X
 * @param gy 格子 Y
 * @returns 整数キー
 */
function encodeShadowCellKey(gx: number, gy: number): number {
  return (gy + 32768) * 65536 + (gx + 32768);
}

/**
 * 点が多角形の中か（交差数判定。巻き方向は問わない）
 * @param poly 多角形
 * @param x 点 X
 * @param y 点 Y
 * @returns 中なら true
 */
export function pointInPolygon(poly: ReadonlyArray<[number, number]>, x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * 多角形の AABB 付きエントリを生成する。
 * @param poly 多角形
 * @returns 外接矩形付きエントリ
 */
function buildShadowPolygonEntry(poly: ReadonlyArray<[number, number]>): ShadowPolygonEntry {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < poly.length; i++) {
    const px = poly[i][0];
    const py = poly[i][1];
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }
  return { poly, minX, maxX, minY, maxY };
}

/**
 * 多角形を外接矩形が重なる空間格子のセルへ登録する
 * @param cells セル → 多角形エントリ一覧
 * @param poly 多角形
 */
function registerPolygonInCells(cells: Map<number, ShadowPolygonEntry[]>, poly: ReadonlyArray<[number, number]>): void {
  const C = SHADOW_FIELD_CELL_METERS;
  const entry = buildShadowPolygonEntry(poly);
  const gx0 = Math.floor(entry.minX / C);
  const gx1 = Math.floor(entry.maxX / C);
  const gy0 = Math.floor(entry.minY / C);
  const gy1 = Math.floor(entry.maxY / C);
  for (let gy = gy0; gy <= gy1; gy++) {
    for (let gx = gx0; gx <= gx1; gx++) {
      const key = encodeShadowCellKey(gx, gy);
      const list = cells.get(key);
      if (list) list.push(entry);
      else cells.set(key, [entry]);
    }
  }
}

/**
 * AABB チェック付きで点が影多角形エントリ内に含まれるか判定する。
 * @param e 影多角形エントリ
 * @param x ワールド X
 * @param y ワールド Y
 * @returns 含まれる場合は true
 */
function isPointInShadowEntry(e: ShadowPolygonEntry, x: number, y: number): boolean {
  if (x < e.minX || x > e.maxX || y < e.minY || y > e.maxY) return false;
  return pointInPolygon(e.poly, x, y);
}

/**
 * 影の多角形群から影の場を作る（20m の空間格子へ外接矩形で登録）
 * @param polygons 影の多角形（建物の影の凸包・高架の影の三角形など）
 * @returns 影の場
 */
export function createShadowField(polygons: ReadonlyArray<ReadonlyArray<[number, number]>>): ShadowField {
  const C = SHADOW_FIELD_CELL_METERS;
  const cells = new Map<number, ShadowPolygonEntry[]>();
  let count = 0;
  for (let i = 0; i < polygons.length; i++) {
    const poly = polygons[i];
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
      const list = cells.get(encodeShadowCellKey(Math.floor(x / C), Math.floor(y / C)));
      if (!list) return false;
      for (let i = 0; i < list.length; i++) {
        if (isPointInShadowEntry(list[i], x, y)) return true;
      }
      return false;
    },
  };
}
