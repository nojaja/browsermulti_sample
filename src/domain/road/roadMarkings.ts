import { mulberry32 } from '../math/prng';
import { rectPolygon as rect } from '../math/scalar';
import type { MedianStyleId, RoadProfileId } from '../schema/mapSchema';
import { drapeTriangle } from '../terrain/terrainDrape';
import type { TerrainSurface } from '../terrain/terrainSurface';
import { pointAtDistance } from './centerline';
import { roadHalfWidth } from './profiles';
import { DECAL_SURFACE_OFFSET } from './roadDecals';
import { laneBoundaries, laneCenters, laneDashOffsets } from './roadLanes';

/**
 * 東京らしい路面標示・路面の色付き層・中央分離帯の植栽（visual_update_daytime_tokyo_spec §4.1〜§4.4）
 *
 * エッジごとに「どこに何を置くか」を純粋関数 planEdgeMarkings で決め、emitEdgeMarkings で中心線に沿った三角形へ展開する。
 * 配置は中心線の弧長 s と横オフセット（offsetPolyline と同じ向き。正 = 中心線の進行方向の右）で表す。
 * 左側通行のため、中心線の向きに進む車線はオフセットの負側にある（npc_vehicle_ai_spec §7.1）。
 * 標示の局所座標は x = 運転者の右、y = 前方（交差点の方向）。
 */

export type Vec2 = [number, number];
/** 線形 RGB（0〜1） */
export type LinearRgb = [number, number, number];

/** 車道の色（sRGB。描画側の車道マテリアルと共有） */
export const ROAD_BASE_COLOR_HEX = 0x4a4c50;
/** 歩道の色（sRGB。明るい灰色の舗装。visual_update_daytime_tokyo_spec §3.5） */
export const SIDEWALK_BASE_COLOR_HEX = 0x9c9a94;
/** バス専用レーンの赤茶（sRGB） */
export const BUS_LANE_COLOR_HEX = 0x6b3a32;
/** 停止線付近の進路変更禁止（黄色実線）の色（sRGB。日本の規制標示のオレンジイエロー） */
export const YELLOW_LINE_COLOR_HEX = 0xe5a01d;
/** 停止線付近の進路変更禁止（黄色実線）の長さ（停止線から手前へ）[m] */
export const YELLOW_LINE_LENGTH = 30;
/** 進路変更禁止の黄色実線の半幅（白の車線破線 0.08m を覆う幅）[m] */
const YELLOW_LINE_HALF_WIDTH = 0.09;
/** 進路変更禁止の黄色実線の路面からの高さ（区画線 +0.15m の上、デカール +0.17m の下）[m] */
export const YELLOW_LINE_SURFACE_OFFSET = 0.16;
const MANHOLE_FRAME_HEX = 0x5b6068;
const MANHOLE_LID_HEX = 0x2b2e34;
const CURB_HEX = 0xa8adb3;
const SHRUB_HEX = 0x3f6b35;

/** 色付き層の路面からの高さ（車道 +0.05m と区画線 +0.15m の間） */
export const TINT_SURFACE_OFFSET = 0.1;
/** 車道の路面の地面からの高さ（roadNetwork の ROAD_SURFACE_OFFSET と同じ） */
const ROAD_SURFACE_OFFSET = 0.05;

/** 「止まれ」1 文字の幅・長さ・文字間 [m]（幅 : 長さ = 規定図の 80 : 240） */
const STOP_CHAR_WIDTH = 1.0;
const STOP_CHAR_LENGTH = 3.0;
const STOP_CHAR_GAP = 0.4;
/** 「止まれ」全体の長さ [m] */
export const STOP_TEXT_LENGTH = STOP_CHAR_LENGTH * 3 + STOP_CHAR_GAP * 2;
/** 「止まれ」の停止線からの距離（文字の前端まで）[m] */
const STOP_TEXT_FROM_STOP_LINE = 2;
/** 矢印の全長 [m]（規定図の A） */
export const ARROW_LENGTH = 5;
/** 矢印の先端の停止線からの距離 [m] */
const ARROW_TIPS_FROM_STOP_LINE = [5, 17] as const;
/** 菱形の横断歩道の中心からの距離 [m] */
const DIAMONDS_FROM_CROSSWALK = [30, 50] as const;
const DIAMOND_HALF_WIDTH = 0.75;
const DIAMOND_HALF_LENGTH = 2.5;
const DIAMOND_STROKE = 0.2;
/** 停止線前の黒ずみの長さ [m]（ゼブラの導流帯・植栽の打ち切りも同じ長さ） */
export const GRIME_LENGTH = 12;
const GRIME_DARKEN = 0.82;
const GRIME_HALF_SPACING = 0.75;
const GRIME_HALF_WIDTH = 0.25;
/** マンホールを置かない端の区間（口元の横断歩道・交差点の隅切りの歩道を避ける）[m] */
export const MANHOLE_END_MARGIN = 6;
const MANHOLE_STEP_MIN = 30;
const MANHOLE_STEP_RANGE = 30;
export const MANHOLE_OUTER_RADIUS = 0.45;
/** マンホールと歩道の縁（車道側の縁石・民地側の端）の最小の間隔 [m] */
const MANHOLE_SIDEWALK_EDGE_GAP = 0.2;
/** マンホールを出す高さ（歩道の面 0.12m の少し上。車道の色付き層・白線より上、歩道より上） */
export const MANHOLE_SURFACE_OFFSET = 0.14;
const MANHOLE_INNER_RADIUS = 0.36;
const MANHOLE_SEGMENTS = 12;
/** 中央分離帯（分離帯の実線の内側）の半幅 [m] */
const MEDIAN_HALF_WIDTH = 0.45;
const CURB_WIDTH = 0.12;
const CURB_HEIGHT = 0.15;
const SHRUB_MIN_HEIGHT = 0.35;
const SHRUB_HEIGHT_RANGE = 0.15;
/** 停止線の無い端で植栽を始める口元からの距離 [m] */
const PLANTER_PLAIN_END_MARGIN = 2;
const MEDIAN_PROFILES: ReadonlySet<RoadProfileId> = new Set(['R3_4L_MED', 'R4_6L_MED']);
const LANES_PER_SIDE: Record<RoadProfileId, number> = { R1_1L: 1, R1_2L: 1, R2_4L: 2, R3_4L_MED: 2, R4_6L_MED: 3 };

/** 矢印の種類 */
export type ArrowKind = 'straight' | 'straight_left' | 'straight_right' | 'right';
/** 白い標示の種類 */
export type MarkingShapeKind =
  | 'stop_text'
  | `arrow_${ArrowKind}`
  | 'diamond'
  | 'median_zebra'
  | 'bus_stop'
  | 'merge_arrow'
  | 'curve_zebra'
  | 'slow_bars';

/** エッジの端の情報 */
export interface EdgeEndContext {
  /** 横断歩道・停止線がある端か */
  hasStopLine: boolean;
  /** 口元から停止線までの距離 [m] */
  stopLineFromMouth: number;
  /** 口元から横断歩道の中心までの距離 [m] */
  crosswalkFromMouth: number;
  /** 信号交差点か */
  signalized: boolean;
  /** 交差点（junction）か（歩行者横断・行き止まり等は false） */
  isJunction: boolean;
}

/** エッジの入力 */
export interface EdgeMarkingInput {
  edgeId: string;
  profile: RoadProfileId;
  /** 口元から口元までの中心線の長さ [m] */
  length: number;
  onewayDirection?: 'forward' | 'backward';
  medianStyle: MedianStyleId;
  /** 地上の道路か（高架・取付道路・トンネル・鉄道は false） */
  ground: boolean;
  /** 歩道の幅 [左（正のオフセット側）, 右（負のオフセット側）] [m] */
  sidewalkWidths: [number, number];
  /** [始点側, 終点側] */
  ends: [EdgeEndContext, EdgeEndContext];
}

/** 白い標示の配置 */
export interface PlacedMarkingShape {
  kind: MarkingShapeKind;
  /** 局所原点の弧長 */
  s: number;
  /** 局所原点の横オフセット */
  offset: number;
  /** 前方が中心線の向きなら 1、逆なら -1 */
  dir: 1 | -1;
  /** 局所座標の凸多角形 */
  polys: Vec2[][];
}

/** 色付きの帯（弧長 s0〜s1、オフセット o0〜o1。色は s0 → s1 で補間） */
export interface TintStrip {
  kind: 'grime' | 'bus_lane' | 'bus_stop_curb' | 'yellow_lane_line';
  s0: number;
  s1: number;
  o0: number;
  o1: number;
  color0: LinearRgb;
  color1: LinearRgb;
}

/** マンホール（歩道の上。offset は中心線からの横オフセット） */
export interface ManholePlacement {
  s: number;
  offset: number;
}

/** 植栽帯の区間 */
export interface PlanterSpan {
  s0: number;
  s1: number;
  seed: number;
}

/** エッジの標示の計画 */
export interface EdgeMarkingPlan {
  shapes: PlacedMarkingShape[];
  strips: TintStrip[];
  manholes: ManholePlacement[];
  planter: PlanterSpan | null;
}

/**
 * sRGB の 16 進色を線形 RGB へ変換する（頂点色は線形で扱う）
 * @param hex 0xRRGGBB
 * @returns 線形 RGB
 */
export function srgbHexToLinear(hex: number): LinearRgb {
  /**
   * sRGB 1 成分を線形へ
   * @param v 0〜255
   * @returns 0〜1
   */
  const lin = (v: number): number => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return [lin((hex >> 16) & 0xff), lin((hex >> 8) & 0xff), lin(hex & 0xff)];
}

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

/**
 * ゼブラの導流帯の多角形（局所原点 = 停止線上の分離帯の中心。手前 = y の負側へ 12m）
 * @returns 平行四辺形の列
 */
function medianZebraPolygons(): Vec2[][] {
  const out: Vec2[][] = [];
  const w = MEDIAN_HALF_WIDTH;
  const shear = w * 2;
  for (let u = 0.3; u + 0.3 + shear <= GRIME_LENGTH; u += 1.2) {
    out.push([
      [-w, -u],
      [-w, -(u + 0.3)],
      [w, -(u + 0.3 + shear)],
      [w, -(u + shear)],
    ]);
  }
  return out;
}

/**
 * 文字列から決定論的な乱数列（mulberry32）を作る
 * @param key 種の文字列
 * @returns 0〜1 の乱数を返す関数
 */
function seededRandom(key: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return mulberry32(h >>> 0);
}

/**
 * 端 k へ流入する車線の進行方向（流入する車線が無ければ null）
 * @param input エッジ
 * @param k 0 = 始点側 / 1 = 終点側
 * @returns 中心線に対する向き
 */
function incomingDir(input: EdgeMarkingInput, k: 0 | 1): 1 | -1 | null {
  const dir: 1 | -1 = k === 1 ? 1 : -1;
  if (input.profile !== 'R1_1L') return dir;
  const forward = input.onewayDirection !== 'backward';
  return forward === (dir === 1) ? dir : null;
}

/**
 * 向き dir に進む車線の中心のオフセット（0 番 = 路肩側）
 * @param profile 道路断面
 * @param dir 中心線に対する向き
 * @returns オフセット列
 */
export function laneOffsets(profile: RoadProfileId, dir: 1 | -1): number[] {
  return laneCenters(profile).map((c) => -dir * c);
}

/**
 * 片側の車線数に応じた矢印の種類（路肩側から）
 * @param lanes 片側の車線数
 * @returns 種類の列
 */
function arrowKindsFor(lanes: number): ArrowKind[] {
  if (lanes >= 3) return ['straight_left', ...Array<ArrowKind>(lanes - 2).fill('straight'), 'right'];
  return ['straight_left', 'straight_right'];
}

/** 端の標示を置くための文脈 */
interface EndPlacement {
  input: EdgeMarkingInput;
  end: EdgeEndContext;
  /** 流入する車線の向き */
  dir: 1 | -1;
  /** 停止線・横断歩道の中心の弧長 */
  sStop: number;
  sCross: number;
  /** 流入する車線の中心のオフセット（路肩側から） */
  lanes: number[];
  plan: EdgeMarkingPlan;
}

/**
 * 停止線（または横断歩道の中心）から手前へ dist の位置に、口元から reach までがエッジの半分以内なら標示を置く
 * @param p 文脈
 * @param kind 種類
 * @param dist 基準から局所原点までの距離（手前が正）
 * @param reach 口元から標示の手前端までの距離
 * @param offset 横オフセット
 * @param polys 多角形
 * @param fromCrosswalk 距離を横断歩道の中心から測るか
 */
function placeShape(
  p: EndPlacement,
  kind: MarkingShapeKind,
  dist: number,
  reach: number,
  offset: number,
  polys: Vec2[][],
  fromCrosswalk = false,
): void {
  if (reach > p.input.length / 2) return;
  const s = (fromCrosswalk ? p.sCross : p.sStop) - p.dir * dist;
  p.plan.shapes.push({ kind, s, offset, dir: p.dir, polys });
}

/**
 * 「止まれ」（信号の無い交差点へ流入する 2 車線以下の道路）
 * @param p 文脈
 */
function planStopText(p: EndPlacement): void {
  const narrow = p.input.profile === 'R1_1L' || p.input.profile === 'R1_2L';
  if (!narrow || !p.end.isJunction || p.end.signalized) return;
  const polys = stopTextPolygons().flatMap((g) => g.polys);
  const dist = STOP_TEXT_FROM_STOP_LINE + STOP_TEXT_LENGTH;
  for (const o of p.lanes) placeShape(p, 'stop_text', dist, p.end.stopLineFromMouth + dist, o, polys);
}

/**
 * 進行方向矢印（信号交差点へ流入する片側 2 車線以上の道路）
 * @param p 文脈
 */
function planArrows(p: EndPlacement): void {
  const perSide = LANES_PER_SIDE[p.input.profile];
  if (!p.end.signalized || perSide < 2) return;
  const kinds = arrowKindsFor(perSide);
  p.lanes.forEach((o, i) => {
    for (const tip of ARROW_TIPS_FROM_STOP_LINE) {
      const dist = tip + ARROW_LENGTH;
      placeShape(p, `arrow_${kinds[i]}`, dist, p.end.stopLineFromMouth + dist, o, arrowPolygons(kinds[i]));
    }
  });
}

/**
 * 菱形の横断歩道予告（各流入車線）とゼブラの導流帯（中央分離帯）
 * @param p 文脈
 */
function planDiamondsAndZebra(p: EndPlacement): void {
  for (const o of p.lanes) {
    for (const d of DIAMONDS_FROM_CROSSWALK) {
      placeShape(p, 'diamond', d, p.end.crosswalkFromMouth + d + DIAMOND_HALF_LENGTH, o, diamondPolygons(), true);
    }
  }
  if (MEDIAN_PROFILES.has(p.input.profile)) {
    placeShape(p, 'median_zebra', 0, p.end.stopLineFromMouth + GRIME_LENGTH, 0, medianZebraPolygons());
  }
}

/**
 * 停止線前の黒ずみ（各流入車線のタイヤ位置 2 本。停止線側で暗く、12m 手前で路面色）
 * @param p 文脈
 */
function planGrime(p: EndPlacement): void {
  if (p.end.stopLineFromMouth + GRIME_LENGTH > p.input.length / 2) return;
  const base = srgbHexToLinear(ROAD_BASE_COLOR_HEX);
  const dark = scaleColor(base, GRIME_DARKEN);
  const far = p.sStop - p.dir * GRIME_LENGTH;
  const [near0, near1] = p.dir === 1 ? [base, dark] : [dark, base];
  for (const o of p.lanes) {
    for (const side of [-1, 1]) {
      const c = o + side * GRIME_HALF_SPACING;
      p.plan.strips.push({
        kind: 'grime',
        s0: Math.min(far, p.sStop),
        s1: Math.max(far, p.sStop),
        o0: c - GRIME_HALF_WIDTH,
        o1: c + GRIME_HALF_WIDTH,
        color0: near0,
        color1: near1,
      });
    }
  }
}

/**
 * 停止線付近の進路変更禁止（黄色実線。多車線道路の進入側車線境界に停止線から手前 30m）
 * @param p 文脈
 */
function planYellowLines(p: EndPlacement): void {
  const dashOffsets = laneDashOffsets(p.input.profile);
  if (dashOffsets.length === 0) return;
  const segLen = Math.min(YELLOW_LINE_LENGTH, p.input.length / 2 - p.end.stopLineFromMouth);
  if (segLen < 1) return;
  const color = srgbHexToLinear(YELLOW_LINE_COLOR_HEX);
  const far = p.sStop - p.dir * segLen;
  const s0 = Math.min(far, p.sStop);
  const s1 = Math.max(far, p.sStop);
  for (const d of dashOffsets) {
    const c = -p.dir * d;
    p.plan.strips.push({
      kind: 'yellow_lane_line',
      s0,
      s1,
      o0: c - YELLOW_LINE_HALF_WIDTH,
      o1: c + YELLOW_LINE_HALF_WIDTH,
      color0: color,
      color1: color,
    });
  }
}

/**
 * 端 k の白い標示と黒ずみを計画に積む
 * @param input エッジ
 * @param k 端
 * @param plan 計画
 */
function planEndMarkings(input: EdgeMarkingInput, k: 0 | 1, plan: EdgeMarkingPlan): void {
  const end = input.ends[k];
  const dir = incomingDir(input, k);
  if (!end.hasStopLine || dir === null) return;
  const fromStart = k === 0;
  const p: EndPlacement = {
    input,
    end,
    dir,
    sStop: fromStart ? end.stopLineFromMouth : input.length - end.stopLineFromMouth,
    sCross: fromStart ? end.crosswalkFromMouth : input.length - end.crosswalkFromMouth,
    lanes: laneOffsets(input.profile, dir),
    plan,
  };
  planStopText(p);
  planArrows(p);
  planDiamondsAndZebra(p);
  planGrime(p);
  planYellowLines(p);
}

/**
 * バス専用レーンの端の打ち切り長（口元から）
 * @param e 端
 * @param approach 流入側か（流入側は黒ずみの区間も空ける）
 * @returns 長さ
 */
function busLaneCut(e: EdgeEndContext, approach: boolean): number {
  if (!e.hasStopLine) return 0;
  return e.stopLineFromMouth + (approach ? GRIME_LENGTH : 0);
}

/**
 * バス専用レーン（R4_6L_MED の路肩側車線）を計画に積む
 * @param input エッジ
 * @param plan 計画
 */
function planBusLanes(input: EdgeMarkingInput, plan: EdgeMarkingPlan): void {
  if (input.profile !== 'R4_6L_MED') return;
  const [outer, inner] = laneBoundaries(input.profile);
  const color = srgbHexToLinear(BUS_LANE_COLOR_HEX);
  const [start, finish] = input.ends;
  for (const dir of [1, -1] as const) {
    // 向き dir の車線は、始点側・終点側のどちらへ流入するかで打ち切り長が変わる
    const s0 = busLaneCut(start, dir === -1);
    const s1 = input.length - busLaneCut(finish, dir === 1);
    if (s1 - s0 < 1) continue;
    plan.strips.push({ kind: 'bus_lane', s0, s1, o0: -dir * outer, o1: -dir * inner, color0: color, color1: color });
  }
}

/**
 * マンホールを計画に積む。電気・通信・ガス・下水の管路は歩道の下を通るため、車道ではなく左右の歩道の上に置く
 * @param input エッジ
 * @param plan 計画
 */
function planManholes(input: EdgeMarkingInput, plan: EdgeMarkingPlan): void {
  const half = roadHalfWidth(input.profile);
  const minGap = MANHOLE_SIDEWALK_EDGE_GAP + MANHOLE_OUTER_RADIUS;
  // 置ける歩道（縁から 0.2m 離して円が収まる幅がある側）と、縁石から中心までの距離の範囲
  const sides = ([1, -1] as const)
    .map((side) => ({ side, width: input.sidewalkWidths[side === 1 ? 0 : 1] }))
    .filter((w) => w.width >= minGap * 2);
  if (sides.length === 0) return;
  const end = input.length - MANHOLE_END_MARGIN;
  const rnd = seededRandom(`manhole:${input.edgeId}`);
  let s = MANHOLE_END_MARGIN + rnd() * MANHOLE_STEP_MIN;
  // 間隔は MANHOLE_STEP_MIN 以上なので、この本数を超えて置くことはない
  for (let i = 0; i <= end / MANHOLE_STEP_MIN && s <= end; i++) {
    const { side, width } = sides[Math.floor(rnd() * sides.length) % sides.length];
    const fromCurb = minGap + rnd() * (width - minGap * 2);
    plan.manholes.push({ s, offset: side * (half + fromCurb) });
    s += MANHOLE_STEP_MIN + rnd() * MANHOLE_STEP_RANGE;
  }
}

/**
 * 植栽帯の端の打ち切り長（口元から）
 * @param e 端
 * @returns 長さ
 */
function planterCut(e: EdgeEndContext): number {
  return e.hasStopLine ? e.stopLineFromMouth + GRIME_LENGTH : PLANTER_PLAIN_END_MARGIN;
}

/**
 * 中央分離帯の植栽帯（planted_trees の _MED）を計画に積む
 * @param input エッジ
 * @param plan 計画
 */
function planPlanter(input: EdgeMarkingInput, plan: EdgeMarkingPlan): void {
  if (!MEDIAN_PROFILES.has(input.profile) || input.medianStyle !== 'planted_trees') return;
  const s0 = planterCut(input.ends[0]);
  const s1 = input.length - planterCut(input.ends[1]);
  if (s1 - s0 >= 2) plan.planter = { s0, s1, seed: Math.floor(seededRandom(`planter:${input.edgeId}`)() * 1e9) };
}

/**
 * エッジの路面標示・色付き層・植栽帯の配置を決める（決定論的）
 * @param input エッジ
 * @returns 計画
 */
export function planEdgeMarkings(input: EdgeMarkingInput): EdgeMarkingPlan {
  const plan: EdgeMarkingPlan = { shapes: [], strips: [], manholes: [], planter: null };
  if (!input.ground) return plan;
  planEndMarkings(input, 0, plan);
  planEndMarkings(input, 1, plan);
  planBusLanes(input, plan);
  planManholes(input, plan);
  planPlanter(input, plan);
  return plan;
}

/** 展開結果（[x, 高さ, y] の三角形列と、頂点ごとの線形 RGB） */
export interface EdgeMarkingMeshes {
  white: number[];
  tintVertices: number[];
  tintColors: number[];
  planterVertices: number[];
  planterColors: number[];
}

/** 中心線上の位置・接線・法線（法線 = offsetPolyline の正の向き） */
interface Frame {
  p: Vec2;
  t: Vec2;
  n: Vec2;
}

/**
 * 弧長 s の位置の枠
 * @param pts 中心線
 * @param s 弧長
 * @returns 枠
 */
function frameAt(pts: Vec2[], s: number): Frame {
  const at = pointAtDistance(pts, s);
  return { p: at.point, t: at.tangent, n: [-at.tangent[1], at.tangent[0]] };
}

/**
 * 枠からオフセットした点
 * @param f 枠
 * @param o オフセット
 * @returns 点
 */
function offsetPoint(f: Frame, o: number): Vec2 {
  return [f.p[0] + f.n[0] * o, f.p[1] + f.n[1] * o];
}

/** 展開の文脈（地面の高さ・密着させる地形・出力先） */
interface EmitContext {
  surfaceAt: (p: Vec2) => number;
  drape?: TerrainSurface;
  out: EdgeMarkingMeshes;
}

/**
 * 地面に密着した平面の三角形を出す
 * @param ctx 文脈
 * @param out 頂点の出力先
 * @param a 頂点 A
 * @param b 頂点 B
 * @param c 頂点 C
 * @param offset 地面からの高さ
 */
function emitFlatTriangle(ctx: EmitContext, out: number[], a: Vec2, b: Vec2, c: Vec2, offset: number): void {
  if (ctx.drape) {
    drapeTriangle(ctx.drape, a, b, c, offset, out);
    return;
  }
  for (const p of [a, b, c]) out.push(p[0], ctx.surfaceAt(p) + offset, p[1]);
}

/**
 * 頂点色付きの平面の三角形を色付き層へ出す（地形で切り分けられた頂点の色は重心座標で補間する）
 * @param ctx 文脈
 * @param a 頂点 A
 * @param b 頂点 B
 * @param c 頂点 C
 * @param ca A の色
 * @param cb B の色
 * @param cc C の色
 * @param offset 地面からの高さ（既定は車道の色付き層。マンホールは歩道の面）
 */
function emitTintTriangle(
  ctx: EmitContext,
  a: Vec2,
  b: Vec2,
  c: Vec2,
  ca: LinearRgb,
  cb: LinearRgb,
  cc: LinearRgb,
  offset = TINT_SURFACE_OFFSET,
): void {
  const v = ctx.out.tintVertices;
  const start = v.length;
  emitFlatTriangle(ctx, v, a, b, c, offset);
  const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
  for (let i = start; i < v.length; i += 3) {
    let wa = 1 / 3;
    let wb = 1 / 3;
    if (Math.abs(det) > 1e-12) {
      wa = ((b[1] - c[1]) * (v[i] - c[0]) + (c[0] - b[0]) * (v[i + 2] - c[1])) / det;
      wb = ((c[1] - a[1]) * (v[i] - c[0]) + (a[0] - c[0]) * (v[i + 2] - c[1])) / det;
    }
    const wc = 1 - wa - wb;
    for (let k = 0; k < 3; k++) ctx.out.tintColors.push(ca[k] * wa + cb[k] * wb + cc[k] * wc);
  }
}

/**
 * 標示 1 件を出す（色があれば色付き層、無ければ白い層）
 * @param ctx 文脈
 * @param pts 中心線
 * @param shape 標示
 */
function emitShape(ctx: EmitContext, pts: Vec2[], shape: PlacedMarkingShape): void {
  const f = frameAt(pts, shape.s);
  const origin = offsetPoint(f, shape.offset);
  const fwd: Vec2 = [f.t[0] * shape.dir, f.t[1] * shape.dir];
  const right: Vec2 = [-fwd[1], fwd[0]];
  for (const poly of shape.polys) {
    const w = poly.map(([x, y]): Vec2 => [
      origin[0] + right[0] * x + fwd[0] * y,
      origin[1] + right[1] * x + fwd[1] * y,
    ]);
    for (let i = 1; i + 1 < w.length; i++) {
      emitFlatTriangle(ctx, ctx.out.white, w[0], w[i], w[i + 1], DECAL_SURFACE_OFFSET);
    }
  }
}

/**
 * 弧長 s0〜s1 を最大 step 刻みに分けた弧長列
 * @param s0 開始
 * @param s1 終了
 * @param step 最大の刻み
 * @returns 弧長列（両端を含む）
 */
function stations(s0: number, s1: number, step: number): number[] {
  const n = Math.max(1, Math.ceil((s1 - s0) / step));
  return Array.from({ length: n + 1 }, (_, i) => s0 + ((s1 - s0) * i) / n);
}

/**
 * 色付きの帯を出す
 * @param ctx 文脈
 * @param pts 中心線
 * @param strip 帯
 */
function emitStrip(ctx: EmitContext, pts: Vec2[], strip: TintStrip): void {
  const ss = stations(strip.s0, strip.s1, 2);
  const surfaceOffset = strip.kind === 'yellow_lane_line' ? YELLOW_LINE_SURFACE_OFFSET : TINT_SURFACE_OFFSET;
  /**
   * 弧長 s の色
   * @param s 弧長
   * @returns 色
   */
  const colorAt = (s: number): LinearRgb => {
    const t = strip.s1 > strip.s0 ? (s - strip.s0) / (strip.s1 - strip.s0) : 0;
    return [0, 1, 2].map((k) => strip.color0[k] + (strip.color1[k] - strip.color0[k]) * t) as LinearRgb;
  };
  for (let i = 0; i + 1 < ss.length; i++) {
    const fa = frameAt(pts, ss[i]);
    const fb = frameAt(pts, ss[i + 1]);
    const ca = colorAt(ss[i]);
    const cb = colorAt(ss[i + 1]);
    const l0 = offsetPoint(fa, strip.o0);
    const r0 = offsetPoint(fa, strip.o1);
    const l1 = offsetPoint(fb, strip.o0);
    const r1 = offsetPoint(fb, strip.o1);
    emitTintTriangle(ctx, l0, r0, l1, ca, ca, cb, surfaceOffset);
    emitTintTriangle(ctx, r0, r1, l1, ca, cb, cb, surfaceOffset);
  }
}

/**
 * マンホール（コンクリート枠の輪 + 鉄蓋の円。重ならない）を出す
 * @param ctx 文脈
 * @param pts 中心線
 * @param m マンホール
 */
function emitManhole(ctx: EmitContext, pts: Vec2[], m: ManholePlacement): void {
  const c = offsetPoint(frameAt(pts, m.s), m.offset);
  const frame = srgbHexToLinear(MANHOLE_FRAME_HEX);
  const lid = srgbHexToLinear(MANHOLE_LID_HEX);
  /**
   * 円周上の点
   * @param i 分割番号
   * @param r 半径
   * @returns 点
   */
  const ring = (i: number, r: number): Vec2 => {
    const a = (i / MANHOLE_SEGMENTS) * Math.PI * 2;
    return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
  };
  for (let i = 0; i < MANHOLE_SEGMENTS; i++) {
    const o0 = ring(i, MANHOLE_OUTER_RADIUS);
    const o1 = ring(i + 1, MANHOLE_OUTER_RADIUS);
    const i0 = ring(i, MANHOLE_INNER_RADIUS);
    const i1 = ring(i + 1, MANHOLE_INNER_RADIUS);
    emitTintTriangle(ctx, o0, o1, i1, frame, frame, frame, MANHOLE_SURFACE_OFFSET);
    emitTintTriangle(ctx, o0, i1, i0, frame, frame, frame, MANHOLE_SURFACE_OFFSET);
    emitTintTriangle(ctx, c, i0, i1, lid, lid, lid, MANHOLE_SURFACE_OFFSET);
  }
}

/**
 * 立体の四角形（頂点 4 つ・高さ付き）を植栽の出力へ積む
 * @param out 出力先
 * @param q 4 頂点 [x, 高さ, y]
 * @param color 色
 */
function pushQuad(out: EdgeMarkingMeshes, q: ReadonlyArray<readonly [number, number, number]>, color: LinearRgb): void {
  for (const i of [0, 1, 2, 0, 2, 3]) {
    out.planterVertices.push(q[i][0], q[i][1], q[i][2]);
    out.planterColors.push(color[0], color[1], color[2]);
  }
}

/**
 * 色の明るさを変える
 * @param c 色
 * @param k 倍率
 * @returns 新しい色
 */
function scaleColor(c: LinearRgb, k: number): LinearRgb {
  return [c[0] * k, c[1] * k, c[2] * k];
}

/**
 * 中央分離帯の植栽帯（縁石 + 1m ごとの低木）を出す
 * @param ctx 文脈
 * @param pts 中心線
 * @param span 区間
 */
function emitPlanter(ctx: EmitContext, pts: Vec2[], span: PlanterSpan): void {
  const rnd = seededRandom(`shrub:${span.seed}`);
  const curb = srgbHexToLinear(CURB_HEX);
  const shrub = srgbHexToLinear(SHRUB_HEX);
  const ss = stations(span.s0, span.s1, 1);
  const inner = MEDIAN_HALF_WIDTH - CURB_WIDTH;
  for (let i = 0; i + 1 < ss.length; i++) {
    const fa = frameAt(pts, ss[i]);
    const fb = frameAt(pts, ss[i + 1]);
    const ga = ctx.surfaceAt(fa.p) + ROAD_SURFACE_OFFSET;
    const gb = ctx.surfaceAt(fb.p) + ROAD_SURFACE_OFFSET;
    /**
     * 枠 f・オフセット o・高さ h の頂点
     * @param f 枠
     * @param o オフセット
     * @param h 高さ
     * @returns [x, 高さ, y]
     */
    const v = (f: Frame, o: number, h: number): [number, number, number] => {
      const p = offsetPoint(f, o);
      return [p[0], h, p[1]];
    };
    const ct = CURB_HEIGHT;
    for (const side of [-1, 1]) {
      const oo = side * MEDIAN_HALF_WIDTH;
      const oi = side * inner;
      pushQuad(ctx.out, [v(fa, oo, ga + ct), v(fb, oo, gb + ct), v(fb, oi, gb + ct), v(fa, oi, ga + ct)], curb);
      pushQuad(ctx.out, [v(fa, oo, ga), v(fb, oo, gb), v(fb, oo, gb + ct), v(fa, oo, ga + ct)], scaleColor(curb, 0.8));
    }
    const h = SHRUB_MIN_HEIGHT + rnd() * SHRUB_HEIGHT_RANGE;
    const tone = 0.85 + rnd() * 0.3;
    const top = scaleColor(shrub, tone);
    const side = scaleColor(shrub, tone * 0.7);
    pushQuad(ctx.out, [v(fa, -inner, ga + h), v(fb, -inner, gb + h), v(fb, inner, gb + h), v(fa, inner, ga + h)], top);
    for (const o of [-inner, inner]) {
      pushQuad(ctx.out, [v(fa, o, ga + ct), v(fb, o, gb + ct), v(fb, o, gb + h), v(fa, o, ga + h)], side);
    }
    for (const [f, g] of [
      [fa, ga],
      [fb, gb],
    ] as const) {
      pushQuad(ctx.out, [v(f, -inner, g + ct), v(f, inner, g + ct), v(f, inner, g + h), v(f, -inner, g + h)], side);
    }
  }
}

/**
 * 計画を中心線に沿った三角形へ展開する
 * @param plan 計画
 * @param pts 口元から口元までの中心線
 * @param surfaceAt 地面の高さ（drape が無い場合の平面の高さ、植栽の高さの基準）
 * @param drape 平面の標示・色付き層を密着させる地形
 * @param out 出力先（省略時は新しく作る。複数エッジの結果を 1 つへ積むときに渡す）
 * @returns 三角形列（out を渡した場合は out）
 */
export function emitEdgeMarkings(
  plan: EdgeMarkingPlan,
  pts: Vec2[],
  surfaceAt: (p: Vec2) => number,
  drape?: TerrainSurface,
  out: EdgeMarkingMeshes = { white: [], tintVertices: [], tintColors: [], planterVertices: [], planterColors: [] },
): EdgeMarkingMeshes {
  const ctx: EmitContext = { surfaceAt, drape, out };
  for (const s of plan.shapes) emitShape(ctx, pts, s);
  for (const s of plan.strips) emitStrip(ctx, pts, s);
  for (const m of plan.manholes) emitManhole(ctx, pts, m);
  if (plan.planter) emitPlanter(ctx, pts, plan.planter);
  return out;
}
