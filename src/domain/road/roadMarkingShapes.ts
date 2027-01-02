import { rectPolygon as rect } from '../math/scalar';
export type Vec2 = [number, number];

/** 「止まれ」1 文字の幅・長さ・文字間 [m]（幅 : 長さ = 規定図の 80 : 240） */
const STOP_CHAR_WIDTH = 1.0;

const STOP_CHAR_LENGTH = 3.0;

const STOP_CHAR_GAP = 0.4;

/** 「止まれ」全体の長さ [m] */
export const STOP_TEXT_LENGTH = STOP_CHAR_LENGTH * 3 + STOP_CHAR_GAP * 2;

/** 矢印の全長 [m]（規定図の A） */
export const ARROW_LENGTH = 5;

const DIAMOND_HALF_WIDTH = 0.75;

export const DIAMOND_HALF_LENGTH = 2.5;

const DIAMOND_STROKE = 0.2;

/** 矢印の種類 */
export type ArrowKind = 'straight' | 'straight_left' | 'straight_right' | 'right';

/** 「止まれ」の規定図の文字枠（幅 80 × 長さ 240。規定図の単位） */
const GLYPH_W = 80;

const GLYPH_H = 240;

/**
 * 外側と内側の輪郭の対応点の間を三角形で埋める（「ま」の輪のような曲がった帯）
 * @param outer 外側の点列
 * @param inner 内側の点列（outer と同数）
 * @returns 三角形の列
 */
function ringTriangles(outer: Vec2[], inner: Vec2[]): Vec2[][] {
  const out: Vec2[][] = [];
  for (let i = 0; i + 1 < outer.length; i++) {
    out.push([outer[i], outer[i + 1], inner[i + 1]], [outer[i], inner[i + 1], inner[i]]);
  }
  return out;
}

/** 文字の縦画（幅 15、文字の中心線上） */
const STEM = rect(32.5, 0, 47.5, GLYPH_H);

/**
 * 「止まれ」の字形（規定図の寸法。x = 右へ 0〜80、y = 文字の上端から下へ 0〜240。各多角形は凸）
 * 運転者から見て手前から「れ」「ま」「止」の順（停止線側が「止」）
 */
export const STOP_TEXT_GLYPHS: ReadonlyArray<{ char: string; polys: ReadonlyArray<Vec2[]> }> = [
  {
    char: 'れ',
    polys: [
      STEM,
      rect(0, 50, 32.5, 80),
      [
        [0, 180],
        [32.5, 104],
        [32.5, 141],
        [0, 217],
      ],
      [
        [47.5, 65],
        [57.5, 40],
        [57.5, 80],
        [47.5, 104],
      ],
      rect(57.5, 40, 72.5, 200),
      [
        [57.5, 200],
        [80, 200],
        [80, 230],
        [57.5, 240],
      ],
    ],
  },
  {
    char: 'ま',
    polys: [
      STEM,
      rect(0, 35, GLYPH_W, 65),
      rect(0, 90, GLYPH_W, 120),
      ...ringTriangles(
        [
          [32.5, 151.5],
          [18, 155],
          [5.8, 166],
          [0, 181],
          [0, 208],
          [5.8, 222.6],
          [18, 235],
          [27.8, 238.6],
          [32.5, GLYPH_H],
        ],
        [
          [32.5, 166],
          [25.3, 166.3],
          [16.8, 178],
          [14.4, 192],
          [15.6, 212.7],
          [20, 220],
          [25.3, 224],
          [30, 225],
          [32.5, 225],
        ],
      ),
      [
        [47.5, 151.5],
        [54.6, 154.8],
        [61.9, 158.4],
        [80, 200.4],
        [80, 237.4],
        [47.5, 166],
      ],
    ],
  },
  {
    char: '止',
    polys: [STEM, rect(47.5, 60, GLYPH_W, 90), rect(9, 80, 24, 210), rect(0, 210, GLYPH_W, GLYPH_H)],
  },
];

/**
 * 多角形を反時計回り（x = 右、y = 前方の座標で）にそろえる
 * @param poly 多角形
 * @returns 反時計回りの多角形
 */
function counterClockwise(poly: Vec2[]): Vec2[] {
  let area = 0;
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[(i + 1) % poly.length];
    area += ax * by - bx * ay;
  }
  return area < 0 ? [...poly].reverse() : poly;
}

/**
 * 「止まれ」の多角形（運転者側の文字から。局所原点 = 文字列の手前端の中央。文字の上 = 前方）
 * @returns 文字ごとの多角形列
 */
export function stopTextPolygons(): Array<{ char: string; polys: Vec2[][] }> {
  const sx = STOP_CHAR_WIDTH / GLYPH_W;
  const sy = STOP_CHAR_LENGTH / GLYPH_H;
  return STOP_TEXT_GLYPHS.map((g, i) => {
    const top = i * (STOP_CHAR_LENGTH + STOP_CHAR_GAP) + STOP_CHAR_LENGTH;
    return {
      char: g.char,
      polys: g.polys.map((poly) =>
        counterClockwise(poly.map(([x, y]): Vec2 => [-STOP_CHAR_WIDTH / 2 + x * sx, top - y * sy])),
      ),
    };
  });
}

/** 矢印の軸の半幅（D = 0.15m） */
const ARROW_SHAFT_HALF = 0.075;

/** 直進矢じりの半幅（F = 0.45m） */
const ARROW_HEAD_HALF = 0.225;

/**
 * 直進の軸と矢じり（矢じりの長さ head）
 * @param head 矢じりの長さ（E = 2.5m / I = 2.2m）
 * @returns 軸の矩形と矢じりの三角形
 */
function straightArrow(head: number): Vec2[][] {
  const base = ARROW_LENGTH - head;
  return [
    rect(-ARROW_SHAFT_HALF, 0, ARROW_SHAFT_HALF, base),
    [
      [-ARROW_HEAD_HALF, base],
      [ARROW_HEAD_HALF, base],
      [0, ARROW_LENGTH],
    ],
  ];
}

/**
 * 直進＋左折の矢印（規定図: I = 2.2、G = 2.2、H = 0.35。横の矢じりは軸から 0.2m の首でつなぐ）
 * @returns 多角形列（軸の左へ張り出す）
 */
function straightLeftArrow(): Vec2[][] {
  const back = -ARROW_SHAFT_HALF - 0.2;
  return [
    ...straightArrow(2.2),
    rect(back, 0.9, -ARROW_SHAFT_HALF, 1.65),
    [
      [back, 0.15],
      [back, 2.35],
      [back - 0.35, 1.25],
    ],
  ];
}

/**
 * 曲がる矢印（規定図: A = 5、B = 2.2、C = 0.75。軸の上端が左へ曲がり、片側だけの矢じりが左前方を指す）
 * @returns 多角形列（左へ曲がる形）
 */
function bentLeftArrow(): Vec2[][] {
  const h = ARROW_SHAFT_HALF;
  const edge = -0.28;
  return [
    rect(-h, 0, h, 3.44),
    [
      [edge, ARROW_LENGTH - 2.2],
      [edge, ARROW_LENGTH],
      [h - 0.75, 3.85],
    ],
    ...ringTriangles(
      [
        [edge, 4.18],
        [-0.08, 4.1],
        [0.04, 3.95],
        [h, 3.75],
        [h, 3.44],
      ],
      [
        [edge, 3.6],
        [-0.2, 3.59],
        [-0.13, 3.53],
        [-0.09, 3.47],
        [-h, 3.44],
      ],
    ),
  ];
}

/**
 * 左右を反転する
 * @param polys 多角形列
 * @returns 反転した多角形列
 */
function mirrorX(polys: Vec2[][]): Vec2[][] {
  return polys.map((p) => p.map(([x, y]): Vec2 => [-x, y]));
}

/**
 * 進行方向矢印の多角形（局所原点 = 矢印の尾。寸法は規定図の実物 m。各多角形は凸・反時計回り）
 * @param kind 種類
 * @returns 多角形列
 */
export function arrowPolygons(kind: ArrowKind): Vec2[][] {
  let polys: Vec2[][];
  if (kind === 'straight') polys = straightArrow(2.5);
  else if (kind === 'straight_left') polys = straightLeftArrow();
  else if (kind === 'straight_right') polys = mirrorX(straightLeftArrow());
  else polys = mirrorX(bentLeftArrow());
  return polys.map(counterClockwise);
}

/**
 * 菱形（横断歩道予告）の輪郭の多角形（局所原点 = 菱形の中心）
 * @returns 4 つの四角形
 */
export function diamondPolygons(): Vec2[][] {
  const outer: Vec2[] = [
    [0, -DIAMOND_HALF_LENGTH],
    [DIAMOND_HALF_WIDTH, 0],
    [0, DIAMOND_HALF_LENGTH],
    [-DIAMOND_HALF_WIDTH, 0],
  ];
  const d = (DIAMOND_HALF_WIDTH * DIAMOND_HALF_LENGTH) / Math.hypot(DIAMOND_HALF_WIDTH, DIAMOND_HALF_LENGTH);
  const k = 1 - DIAMOND_STROKE / d;
  const inner = outer.map(([x, y]): Vec2 => [x * k, y * k]);
  return outer.map((p, i) => {
    const j = (i + 1) % 4;
    return [p, outer[j], inner[j], inner[i]];
  });
}
