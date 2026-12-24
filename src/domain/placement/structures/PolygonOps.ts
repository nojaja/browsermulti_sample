/**
 * 敷地の多角形の切り取り・角丸め
 */
import { pointsBounds } from '../../math/bounds';

/**
 * 建物の長方形の敷地を、Y の大きい辺から時計回りの頂点列で返す
 * @param x 中心 X
 * @param y 中心 Y
 * @param w 幅
 * @param d 奥行
 * @returns 4 頂点
 */
export function buildingRect(x: number, y: number, w: number, d: number): Array<[number, number]> {
  const [hw, hd] = [w * 0.5, d * 0.5];
  return [
    [x - hw, y + hd],
    [x + hw, y + hd],
    [x + hw, y - hd],
    [x - hw, y - hd],
  ];
}

/**
 * 多角形のバウンディングボックス中心とサイズを返す
 * @param poly 多角形頂点列
 * @returns 中心 (x, y) と幅 w・奥行 d
 */
export function computePolygonCenterAndSize(poly: ReadonlyArray<[number, number]>): {
  x: number;
  y: number;
  w: number;
  d: number;
} {
  const { minX, maxX, minY, maxY } = pointsBounds(poly);
  return { x: (minX + maxX) * 0.5, y: (minY + maxY) * 0.5, w: maxX - minX, d: maxY - minY };
}

/**
 * ポリゴンを重心方向へ一様スケールでインセットする（描画側 insetPolygonRing と同一式）
 * @param poly 多角形頂点列
 * @param insetMeters インセット量 (m)
 * @returns インセット後頂点列
 */
export function insetPolygonRingUniform(
  poly: ReadonlyArray<[number, number]>,
  insetMeters: number,
): Array<[number, number]> {
  if (insetMeters <= 0.001) return poly.map(([x, y]) => [x, y]);
  let cx = 0;
  let cy = 0;
  for (const [px, py] of poly) {
    cx += px;
    cy += py;
  }
  cx /= poly.length;
  cy /= poly.length;
  let maxDist = 0.5;
  for (const [px, py] of poly) maxDist = Math.max(maxDist, Math.hypot(px - cx, py - cy));
  const scale = Math.max(0.25, 1 - insetMeters / maxDist);
  return poly.map(([px, py]) => [cx + (px - cx) * scale, cy + (py - cy) * scale]);
}

/**
 * ポリゴン辺の外向き単位法線ベクトルをワインディング順から求める
 * @param a 辺始点
 * @param b 辺終点
 * @param isCcw ポリゴンが反時計回りなら true
 * @returns 外向き単位法線ベクトル
 */
export function outwardEdgeNormal(a: [number, number], b: [number, number], isCcw: boolean): [number, number] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const edgeLen = Math.hypot(dx, dy);
  if (edgeLen < 1e-6) return [1, 0];
  return isCcw ? [dy / edgeLen, -dx / edgeLen] : [-dy / edgeLen, dx / edgeLen];
}

/**
 * 2D 多角形を半平面 (p - origin) · normal <= maxProj でクリッピングする (Sutherland-Hodgman)
 * @param poly 元多角形
 * @param ox 基準点 X
 * @param oy 基準点 Y
 * @param nx 法線 X
 * @param ny 法線 Y
 * @param maxProj 許容最大射影値
 * @returns クリップ後多角形
 */
export function clipPolygonHalfPlane(
  poly: ReadonlyArray<[number, number]>,
  ox: number,
  oy: number,
  nx: number,
  ny: number,
  maxProj: number,
): Array<[number, number]> {
  const res: Array<[number, number]> = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = (a[0] - ox) * nx + (a[1] - oy) * ny - maxProj;
    const db = (b[0] - ox) * nx + (b[1] - oy) * ny - maxProj;
    if (da <= 0) res.push(a);
    if ((da <= 0 && db > 0) || (da > 0 && db <= 0)) {
      const t = da / (da - db);
      res.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return res;
}

/** 鋭角コーナーを角丸にする上限角度 (30度) */
const ACUTE_CORNER_MAX_RAD = Math.PI / 6;

/** 鋭角コーナー角丸時の最大カットバック距離 [m] */
const ACUTE_CORNER_MAX_TRIM_METERS = 2.0;

/** 鋭角コーナー角丸時のベジェ分割数 */
const ACUTE_CORNER_SEGMENTS = 4;

/**
 * 1 頂点とその前後頂点の成す角が maxAngleRad 以下なら 2 次ベジェ曲線で角丸頂点列を出力する
 * @param prev 前の頂点
 * @param curr 現在の頂点
 * @param next 次の頂点
 * @param maxAngleRad 角丸対象とする最大内角 [rad]
 * @param out 出力先頂点配列
 */
function appendRoundedCornerIfAcute(
  prev: readonly [number, number],
  curr: readonly [number, number],
  next: readonly [number, number],
  maxAngleRad: number,
  out: Array<[number, number]>,
): void {
  const ux = prev[0] - curr[0];
  const uy = prev[1] - curr[1];
  const vx = next[0] - curr[0];
  const vy = next[1] - curr[1];
  const lenU = Math.hypot(ux, uy);
  const lenV = Math.hypot(vx, vy);
  if (lenU < 1e-4 || lenV < 1e-4) {
    out.push([curr[0], curr[1]]);
    return;
  }
  const cosTheta = Math.max(-1, Math.min(1, (ux * vx + uy * vy) / (lenU * lenV)));
  if (Math.acos(cosTheta) > maxAngleRad + 1e-6) {
    out.push([curr[0], curr[1]]);
    return;
  }
  const trim = Math.min(ACUTE_CORNER_MAX_TRIM_METERS, lenU * 0.35, lenV * 0.35);
  const sx = curr[0] + (ux / lenU) * trim;
  const sy = curr[1] + (uy / lenU) * trim;
  const ex = curr[0] + (vx / lenV) * trim;
  const ey = curr[1] + (vy / lenV) * trim;
  for (let s = 0; s <= ACUTE_CORNER_SEGMENTS; s++) {
    const t = s / ACUTE_CORNER_SEGMENTS;
    const omt = 1 - t;
    out.push([
      omt * omt * sx + 2 * omt * t * curr[0] + t * t * ex,
      omt * omt * sy + 2 * omt * t * curr[1] + t * t * ey,
    ]);
  }
}

/**
 * 多角形頂点列のうち内角が maxAngleRad 以下の鋭角コーナーを角丸にする
 * @param poly 入力多角形頂点列
 * @param maxAngleRad 角丸対象とする最大内角 [rad]（既定 30度）
 * @returns 角丸処理後の多角形頂点列
 */
export function roundAcutePolygonCorners(
  poly: ReadonlyArray<[number, number]>,
  maxAngleRad = ACUTE_CORNER_MAX_RAD,
): Array<[number, number]> {
  const n = poly.length;
  if (n < 3) return poly.map(([x, y]) => [x, y]);
  const out: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) {
    appendRoundedCornerIfAcute(poly[(i - 1 + n) % n], poly[i], poly[(i + 1) % n], maxAngleRad, out);
  }
  return out;
}
