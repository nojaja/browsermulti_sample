/**
 * 建物の足元の接地 AO 帯（visual_update_daytime_tokyo_spec §3.4）
 *
 * 建物のフットプリント（凸多角形）の外周から外側へ幅 w の帯を作り、壁際の不透明度 α0 から外側 0 へ減衰させる。
 * 壁際ははっきり濃く、外側へ速く薄くなるよう、距離 0 / 中間 / w の 3 段（2 本の帯）で区切って頂点アルファを線形補間する。
 * 辺ごとに外向き法線で押し出した四角形（帯ごとに 2 三角形）と、凸の角の隙間を埋める扇形（帯ごとに 1〜2 三角形）で構成する。
 */

/** AO 帯の幅 [m] */
export const FOOTPRINT_AO_WIDTH = 2.4;
/** AO 帯の壁際の不透明度（目で分かる濃さ。0.22 では見分けられなかった） */
export const FOOTPRINT_AO_INNER_ALPHA = 0.5;
/** 中間の段の位置（壁からの距離 = 幅 × この比率） */
export const FOOTPRINT_AO_MID_RATIO = 0.3;
/** 中間の段の不透明度（壁際の 4 割。外側へ速く減衰させる） */
export const FOOTPRINT_AO_MID_ALPHA = 0.2;

/** 辺 1 本あたりの頂点数（2 本の帯 × 2 三角形 + 角の扇形 1 + 2 三角形） */
const VERTS_PER_EDGE = 21;

/**
 * 多角形の符号付き面積の 2 倍（正 = 反時計回り）
 * @param pts 頂点列
 * @returns 符号付き面積の 2 倍
 */
function signedArea2(pts: ReadonlyArray<[number, number]>): number {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % pts.length];
    a += x0 * y1 - x1 * y0;
  }
  return a;
}

/**
 * 連続する重複頂点（長さ 0 の辺）を除く
 * @param polygon 頂点列
 * @returns 重複を除いた頂点列
 */
function dedupe(polygon: ReadonlyArray<[number, number]>): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (const p of polygon) {
    const prev = out[out.length - 1];
    if (!prev || prev[0] !== p[0] || prev[1] !== p[1]) out.push([p[0], p[1]]);
  }
  while (out.length > 1 && out[0][0] === out[out.length - 1][0] && out[0][1] === out[out.length - 1][1]) out.pop();
  return out;
}

/**
 * フットプリント外周の AO 帯の三角形列を作る
 * @param polygon フットプリント（凸多角形。巡回の向きは問わない）
 * @param width 帯の幅 [m]（中間の段は width × FOOTPRINT_AO_MID_RATIO）
 * @param innerAlpha 壁際の不透明度（中間の段は innerAlpha × FOOTPRINT_AO_MID_ALPHA / FOOTPRINT_AO_INNER_ALPHA）
 * @returns 三角形頂点列（[x, y, alpha] の並び。3 頂点未満の入力は空）
 */
export function computeFootprintAoRing(
  polygon: ReadonlyArray<[number, number]>,
  width = FOOTPRINT_AO_WIDTH,
  innerAlpha = FOOTPRINT_AO_INNER_ALPHA,
): Float32Array {
  const pts = dedupe(polygon);
  const n = pts.length;
  if (n < 3) return new Float32Array(0);
  // 外向きの単位法線: 反時計回りなら辺ベクトル (dx, dy) の右側 (dy, -dx)
  const orient = signedArea2(pts) >= 0 ? 1 : -1;
  const normals: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % n];
    const len = Math.hypot(x1 - x0, y1 - y0);
    normals.push([((y1 - y0) / len) * orient, (-(x1 - x0) / len) * orient]);
  }
  // 段: [壁からの距離, 不透明度]
  const stops: Array<[number, number]> = [
    [0, innerAlpha],
    [width * FOOTPRINT_AO_MID_RATIO, innerAlpha * (FOOTPRINT_AO_MID_ALPHA / FOOTPRINT_AO_INNER_ALPHA)],
    [width, 0],
  ];
  const out = new Float32Array(n * VERTS_PER_EDGE * 3);
  let o = 0;
  /**
   * 頂点 1 つを書き込む
   * @param x X
   * @param y Y
   * @param a 不透明度
   */
  const push = (x: number, y: number, a: number): void => {
    out[o++] = x;
    out[o++] = y;
    out[o++] = a;
  };
  for (let i = 0; i < n; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % n];
    const [nx, ny] = normals[i];
    const [mx, my] = normals[(i + 1) % n];
    for (let k = 0; k + 1 < stops.length; k++) {
      const [dIn, aIn] = stops[k];
      const [dOut, aOut] = stops[k + 1];
      // 辺の帯（四角形 = 2 三角形）
      push(x0 + nx * dIn, y0 + ny * dIn, aIn);
      push(x1 + nx * dIn, y1 + ny * dIn, aIn);
      push(x1 + nx * dOut, y1 + ny * dOut, aOut);
      push(x0 + nx * dIn, y0 + ny * dIn, aIn);
      push(x1 + nx * dOut, y1 + ny * dOut, aOut);
      push(x0 + nx * dOut, y0 + ny * dOut, aOut);
      // 角（辺 i の終点 = 頂点 i+1）の隙間を、前後の辺の法線で押し出した点で埋める（壁際の段は頂点 1 点に縮むので 1 三角形）
      if (dIn === 0) {
        push(x1, y1, aIn);
      } else {
        push(x1 + nx * dIn, y1 + ny * dIn, aIn);
        push(x1 + mx * dIn, y1 + my * dIn, aIn);
        push(x1 + mx * dOut, y1 + my * dOut, aOut);
        push(x1 + nx * dIn, y1 + ny * dIn, aIn);
      }
      push(x1 + nx * dOut, y1 + ny * dOut, aOut);
      push(x1 + mx * dOut, y1 + my * dOut, aOut);
    }
  }
  return out;
}
