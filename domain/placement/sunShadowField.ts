import type { SunState } from '../vfx/sunPath';
import { convexHull2D, type ShadowCaster, type ShadowField } from './projectedShadow';

/**
 * 今の太陽で判定する影の場（visual_update_daytime_tokyo_spec §10.6）
 *
 * 影を落とす物体（足元の凸多角形と高さ）を足元の 20m 格子へ登録しておき、
 * 点から太陽の方向へさかのぼる線分が物体の足元を通るかで影の中かを判定する。
 * 太陽の状態は参照を持ち、問い合わせのたびに読むため、太陽が動いても作り直さない。
 * 問い合わせは割り当てをしない。
 */

/** 格子の大きさ [m] */
const CELL_METERS = 20;

interface CasterEntry {
  /** 反時計回りの凸多角形（足元） */
  poly: ReadonlyArray<[number, number]>;
  /** 下端・上端の高さ [m] */
  base: number;
  top: number;
  /** 最後に調べた問い合わせの番号（同じ問い合わせで二度調べない） */
  stamp: number;
}

/**
 * 格子座標のキー
 * @param gx 格子 X
 * @param gy 格子 Y
 * @returns キー
 */
function cellKey(gx: number, gy: number): number {
  return (gy + 32768) * 65536 + (gx + 32768);
}

/**
 * 線分が反時計回りの凸多角形と交わるか（Cyrus–Beck のクリッピング。長さ 0 の線分は点の内外）
 * @param poly 凸多角形
 * @param x0 始点 X
 * @param y0 始点 Y
 * @param x1 終点 X
 * @param y1 終点 Y
 * @returns 交われば true
 */
function segmentHitsConvex(
  poly: ReadonlyArray<[number, number]>,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): boolean {
  const dx = x1 - x0;
  const dy = y1 - y0;
  let uMin = 0;
  let uMax = 1;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const ex = b[0] - a[0];
    const ey = b[1] - a[1];
    // 内側（左）: ex × (q − a) ≥ 0
    const num = ex * (y0 - a[1]) - ey * (x0 - a[0]);
    const den = ex * dy - ey * dx;
    if (den === 0) {
      if (num < 0) return false;
    } else if (den > 0) {
      uMin = Math.max(uMin, -num / den);
    } else {
      uMax = Math.min(uMax, -num / den);
    }
    if (uMin > uMax) return false;
  }
  return true;
}

/**
 * 物体の足元を外接矩形が重なる格子へ登録する
 * @param cells 格子
 * @param e 物体
 */
function register(cells: Map<number, CasterEntry[]>, e: CasterEntry): void {
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const [x, y] of e.poly) {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  for (let gy = Math.floor(minY / CELL_METERS); gy <= Math.floor(maxY / CELL_METERS); gy++) {
    for (let gx = Math.floor(minX / CELL_METERS); gx <= Math.floor(maxX / CELL_METERS); gx++) {
      const key = cellKey(gx, gy);
      const list = cells.get(key);
      if (list) list.push(e);
      else cells.set(key, [e]);
    }
  }
}

/** 格子をたどる状態（[次の境界までの割合, 1 セル分の割合, 進む向き] × X・Y。使い回す） */
const walk = new Float64Array(6);

/**
 * 1 軸のたどり方を書く
 * @param p 始点の座標
 * @param d 線分の長さ（符号付き）
 * @param g 始点のセル
 * @param o 書き込み位置（X = 0、Y = 3）
 */
function initAxis(p: number, d: number, g: number, o: number): void {
  if (d === 0) {
    walk[o] = Number.POSITIVE_INFINITY;
    walk[o + 1] = Number.POSITIVE_INFINITY;
    walk[o + 2] = 0;
    return;
  }
  const next = d > 0 ? g + 1 : g;
  walk[o] = (next * CELL_METERS - p) / d;
  walk[o + 1] = CELL_METERS / Math.abs(d);
  walk[o + 2] = Math.sign(d);
}

/**
 * 線分が通る格子のセルを始点から順にたどる（Amanatides–Woo。割り当てなし）
 * @param x0 始点 X
 * @param y0 始点 Y
 * @param x1 終点 X
 * @param y1 終点 Y
 * @param visit セルを調べる（true で打ち切る）
 * @returns 打ち切ったら true
 */
function walkCells(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  visit: (gx: number, gy: number) => boolean,
): boolean {
  let gx = Math.floor(x0 / CELL_METERS);
  let gy = Math.floor(y0 / CELL_METERS);
  const steps = Math.abs(Math.floor(x1 / CELL_METERS) - gx) + Math.abs(Math.floor(y1 / CELL_METERS) - gy);
  initAxis(x0, x1 - x0, gx, 0);
  initAxis(y0, y1 - y0, gy, 3);
  for (let i = 0; i <= steps; i++) {
    if (visit(gx, gy)) return true;
    if (walk[0] < walk[3]) {
      walk[0] += walk[1];
      gx += walk[2];
    } else {
      walk[3] += walk[4];
      gy += walk[5];
    }
  }
  return false;
}

/**
 * 今の太陽で判定する影の場を作る
 * @param casters 影を落とす物体（宙に浮いた板は baseHeight = height）
 * @param sun 太陽の状態（参照を持ち、問い合わせのたびに読む）
 * @returns 影の場
 */
export function createSunShadowField(casters: ReadonlyArray<ShadowCaster>, sun: Readonly<SunState>): ShadowField {
  const cells = new Map<number, CasterEntry[]>();
  let maxTop = 0;
  let count = 0;
  for (const c of casters) {
    const poly = convexHull2D(c.polygon);
    if (poly.length < 3 || c.height <= 0) continue;
    const entry: CasterEntry = { poly, base: Math.max(0, c.baseHeight ?? 0), top: c.height, stamp: -1 };
    register(cells, entry);
    maxTop = Math.max(maxTop, entry.top);
    count++;
  }
  // 問い合わせ中の点と高さ 1m あたりの影のずれ（セルを調べる関数が読む）
  let query = 0;
  let qx = 0;
  let qy = 0;
  let sx = 0;
  let sy = 0;

  /**
   * 格子の 1 セルの物体を調べる（点から太陽へさかのぼる線分が物体の足元を通るか）
   * @param gx 格子 X
   * @param gy 格子 Y
   * @returns 影の中なら true
   */
  const hitInCell = (gx: number, gy: number): boolean => {
    const list = cells.get(cellKey(gx, gy));
    if (!list) return false;
    for (const e of list) {
      if (e.stamp === query) continue;
      e.stamp = query;
      if (segmentHitsConvex(e.poly, qx - sx * e.base, qy - sy * e.base, qx - sx * e.top, qy - sy * e.top)) {
        return true;
      }
    }
    return false;
  };

  return {
    polygonCount: count,
    /**
     * 点が影の中か（点から太陽の方向へ、最も高い物体の影の長さまで格子をたどる）
     * @param x ワールド X
     * @param y ワールド Y
     * @returns 影の中なら true
     */
    isShadowedAt(x: number, y: number): boolean {
      if (sun.strength <= 0 || count === 0) return false;
      query++;
      qx = x;
      qy = y;
      sx = sun.dirX * sun.lengthPerMeter;
      sy = sun.dirY * sun.lengthPerMeter;
      return walkCells(x, y, x - sx * maxTop, y - sy * maxTop, hitInCell);
    },
  };
}

/**
 * 地面から minHeight 以上高い三角形（高架の床版など）を、宙に浮いた板の影を落とす物体にする
 * （高さは 3 頂点の平均。下端 = 上端）
 * @param verts 三角形頂点列（[x, 高さ, y] の並び）
 * @param groundAt 地面の高さ
 * @param minHeight 影を落とす最低の高さ [m]
 * @returns 影を落とす物体
 */
export function elevatedTriangleCasters(
  verts: Float32Array,
  groundAt: (x: number, y: number) => number,
  minHeight: number,
): ShadowCaster[] {
  const out: ShadowCaster[] = [];
  for (let t = 0; t + 8 < verts.length; t += 9) {
    let sum = 0;
    let elevated = true;
    const polygon: Array<[number, number]> = [];
    for (let k = 0; k < 3; k++) {
      const x = verts[t + k * 3];
      const y = verts[t + k * 3 + 2];
      const h = verts[t + k * 3 + 1] - groundAt(x, y);
      if (h < minHeight) elevated = false;
      sum += h;
      polygon.push([x, y]);
    }
    if (elevated) out.push({ polygon, height: sum / 3, baseHeight: sum / 3 });
  }
  return out;
}
