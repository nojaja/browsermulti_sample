/**
 * 緊急救助用スペース（R）・緊急離着陸場（H）の標示の形（visual_update_daytime_tokyo_spec §5.1）
 * 一辺 s の正方形の中心に、外径 0.72s・線幅 0.035s の円と、高さ 0.4s の文字を置く。文字は北（-Y）が上。
 */

export type Vec2 = [number, number];

/** 円の外径・線幅・分割数（一辺に対する比） */
const RING_OUTER = 0.36;
const RING_WIDTH = 0.035;
export const HELIPAD_RING_SEGMENTS = 16;
/** 文字の高さ（一辺に対する比）。字形は幅 6 × 高さ 10 の格子で作る */
const LETTER_HEIGHT = 0.4;
const GLYPH_W = 6;
const GLYPH_H = 10;

/**
 * 格子の矩形
 * @param x0 左
 * @param y0 上
 * @param x1 右
 * @param y1 下
 * @returns 4 隅
 */
function cell(x0: number, y0: number, x1: number, y1: number): Vec2[] {
  return [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
}

/** 字形（凸多角形の列。格子座標、y は下向き） */
const GLYPHS: Readonly<Record<'R' | 'H', Vec2[][]>> = {
  R: [
    cell(0, 0, 1.3, 10),
    cell(1.3, 0, 4.6, 1.3),
    [
      [4.6, 0],
      [5.9, 1.3],
      [5.9, 4],
      [4.6, 5.3],
    ],
    cell(1.3, 4, 4.6, 5.3),
    [
      [2.4, 5.3],
      [3.9, 5.3],
      [6, 10],
      [4.5, 10],
    ],
  ],
  H: [cell(0, 0, 1.3, 10), cell(4.7, 0, 6, 10), cell(1.3, 4.35, 4.7, 5.65)],
};

/**
 * 円の線（四角形の列）
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param s 一辺
 * @returns 四角形の列
 */
export function helipadRingQuads(cx: number, cy: number, s: number): Vec2[][] {
  const ro = RING_OUTER * s;
  const ri = ro - RING_WIDTH * s;
  const n = HELIPAD_RING_SEGMENTS;
  /**
   * 半径 r の i 番目の点
   * @param r 半径
   * @param i 番号
   * @returns 点
   */
  const at = (r: number, i: number): Vec2 => [
    cx + r * Math.cos((i / n) * Math.PI * 2),
    cy + r * Math.sin((i / n) * Math.PI * 2),
  ];
  return Array.from({ length: n }, (_, i) => [at(ro, i), at(ro, i + 1), at(ri, i + 1), at(ri, i)]);
}

/**
 * 文字の凸多角形の列
 * @param mark 文字
 * @param cx 中心 X
 * @param cy 中心 Y
 * @param s 一辺
 * @returns 凸多角形の列
 */
export function helipadLetterPolygons(mark: 'R' | 'H', cx: number, cy: number, s: number): Vec2[][] {
  const k = (LETTER_HEIGHT * s) / GLYPH_H;
  return GLYPHS[mark].map((poly) =>
    poly.map(([gx, gy]): Vec2 => [cx + (gx - GLYPH_W / 2) * k, cy + (gy - GLYPH_H / 2) * k]),
  );
}
