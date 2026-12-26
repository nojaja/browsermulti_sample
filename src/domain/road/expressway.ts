/**
 * 高速道路の専用の標示と標識の配置（road_geometry_and_junction §9.7）
 *
 * 標示は中心線の弧長と横オフセット（roadMarkings と同じ座標）、標識はワールド座標で決める。
 * 左側通行のため、中心線の向きに進む車はオフセットの負側を走る。
 */
import { rectPolygon as rect } from '../math/scalar';
import type { MapEdge } from '../schema/mapSchema';
import { type Vec2, pointAtDistance, polylineLength, shiftAlongTangent } from './centerline';
import { roadHalfWidth } from './profiles';
import { edgeLineOffset, isOneway } from './roadLanes';
import {
  type EdgeMarkingPlan,
  type PlacedMarkingShape,
  YELLOW_LINE_COLOR_HEX,
  laneOffsets,
  srgbHexToLinear,
} from './roadMarkings';
import { VIADUCT_BARRIER_WIDTH } from './viaductStructure';

/** 本線の最高速度 [km/h] */
export const EXPRESSWAY_SPEED_LIMIT = 60;

/** 地図で高速道路の線を描く色（マップエディタとミニマップで共通） */
export const EXPRESSWAY_LINE_COLOR = '#39966F';

/** 減速帯と合流の矢印を置く線の最小の長さ [m] */
const MARKED_LENGTH_MIN = 60;
/** 合流の矢印: 合流の口元からの距離・傾き [rad]・軸の半幅・矢じりの半幅・長さの半分・矢じりの長さ [m] */
const MERGE_ARROW_DISTANCES = [15, 35] as const;
const MERGE_ARROW_LEAN = 0.35;
const ARROW_SHAFT = 0.11;
const ARROW_HEAD = 0.45;
const ARROW_HALF_LENGTH = 2.5;
const ARROW_HEAD_LENGTH = 1.6;
/** カーブのゼブラ: 対象の半径・曲がりを測る前後の長さ・調べる刻み・最小の長さ（前後の長さの分を含む）・幅・両端で細くする長さ [m] */
const CURVE_RADIUS_MAX = 120;
const CURVE_PROBE = 8;
const CURVE_STEP = 2;
const CURVE_LENGTH_MIN = 22;
const CURVE_ZEBRA_WIDTH = 1.3;
const CURVE_TAPER = 12;
/** 縞の太さ・中央側ほど先へずらす量・置く最小の幅・縁の線の太さ [m] */
const STRIPE_THICKNESS = 0.45;
const STRIPE_SKEW = 0.8;
const STRIPE_WIDTH_MIN = 0.25;
const CURVE_EDGE_LINE = 0.12;
/** 減速帯: 本数・間隔・線の太さ・半幅・停止線（無ければ口元）からの距離 [m] */
const SLOW_BAR_COUNT = 8;
const SLOW_BAR_STEP = 1.5;
const SLOW_BAR_THICKNESS = 0.45;
const SLOW_BAR_HALF_WIDTH = 1.2;
const SLOW_BAR_FROM_STOP = 6;
/** 出入口の中央線の半幅 [m] */
const CENTER_LINE_HALF_WIDTH = 0.1;

/** 出口の標識: 分岐の手前の距離・置く線の最小の長さ [m] */
const EXIT_SIGN_DISTANCE = 60;
const EXIT_SIGN_LENGTH_MIN = 80;
/** 入口の案内と自動車専用の標識の、地上側の口元からの距離・置く線の最小の長さ [m] */
const ENTRANCE_SIGN_DISTANCE = 8;
const MOTOR_ONLY_SIGN_DISTANCE = 14;
const ENTRANCE_LENGTH_MIN = 40;
/** 最高速度の標識: 入口からの距離・間隔・出口までに残す長さ・出口の標識と離す距離 [m] */
const LIMIT_SIGN_FIRST = 90;
const LIMIT_SIGN_STEP = 300;
const LIMIT_SIGN_END_MARGIN = 20;
const LIMIT_SIGN_CLEARANCE = 20;

/** 高速道路の線の端の情報 */
export interface ExpresswayEnd {
  /** 地上の一般道につながるか */
  hasGroundRoad: boolean;
  /** 分かれる出入口の名前（出入口が無ければ undefined、名前が無ければ空） */
  exitName: string | undefined;
  /** 口元から停止線までの距離（停止線が無ければ省略）[m] */
  setback?: number;
  /** この端で本線へ合流するとき、走る向きに見て寄っていく側（右 = 1、左 = -1） */
  mergeSide?: 1 | -1;
}

/** 標識の種類（出口・入口・自動車専用・最高速度） */
export type ExpresswaySignKind = 'exit' | 'entrance' | 'motor_only' | 'speed_limit';

/** 標識 1 本の配置（支柱の足元と、正面の向き） */
export interface ExpresswaySign {
  kind: ExpresswaySignKind;
  x: number;
  y: number;
  z: number;
  /** 正面の向き [rad] */
  facing: number;
  /** 出入口の名前（案内の標識だけ） */
  name: string;
}

/**
 * 高速道路の線か
 * @param edge 線
 * @returns 高速道路の本線か出入口なら true
 */
export function isExpressway(edge: Pick<MapEdge, 'kind' | 'roadClass'>): boolean {
  return edge.kind === 'road' && edge.roadClass === 'expressway';
}

/**
 * 高速道路の出入口（取付道路）か
 * @param edge 線
 * @returns 出入口なら true
 */
export function isExpresswayRamp(edge: Pick<MapEdge, 'kind' | 'roadClass' | 'elevationMode'>): boolean {
  return isExpressway(edge) && edge.elevationMode === 'ramp';
}

/**
 * 線の端の情報を、つながる線から求める
 * @param edge 線
 * @param connected 端のノードにつながる線
 * @param setback 口元から停止線までの距離 [m]
 * @returns 端の情報
 */
export function expresswayEnd(edge: MapEdge, connected: readonly MapEdge[], setback: number): ExpresswayEnd {
  const ramp = connected.find((e) => e.id !== edge.id && isExpresswayRamp(e));
  return {
    hasGroundRoad: connected.some((e) => e.kind === 'road' && e.elevationMode === 'ground'),
    exitName: ramp && (ramp.interchangeName ?? ''),
    setback,
  };
}

/**
 * 車が走る向き（中心線の向き = 1）
 * @param edge 線
 * @returns 向き
 */
function travelDirs(edge: MapEdge): Array<1 | -1> {
  if (!isOneway(edge)) return [1, -1];
  return [edge.onewayDirection === 'backward' ? -1 : 1];
}

/**
 * 向き dir に走る車線の中心のオフセット（一方通行の 2 車線は両側とも同じ向き）
 * @param edge 線
 * @param dir 走る向き
 * @returns オフセット
 */
function expresswayLanes(edge: MapEdge, dir: 1 | -1): number[] {
  const lanes = laneOffsets(edge.roadProfile, dir);
  return edge.roadProfile === 'R1_2L' && isOneway(edge) ? [...lanes, ...lanes.map((o) => -o)] : lanes;
}

/**
 * 入口からの距離の列
 * @param first 最初の距離
 * @param step 間隔
 * @param end 最後の距離の上限
 * @returns 距離
 */
function distances(first: number, step: number, end: number): number[] {
  return Array.from({ length: Math.max(0, Math.floor((end - first) / step) + 1) }, (_, i) => first + i * step);
}

/** 減速帯の横線 1 本（局所原点 = 線の中心） */
const SLOW_BAR = rect(-SLOW_BAR_HALF_WIDTH, -SLOW_BAR_THICKNESS / 2, SLOW_BAR_HALF_WIDTH, SLOW_BAR_THICKNESS / 2);

/**
 * 合流する方向へ傾けた矢印の多角形（局所原点 = 矢印の中心）
 * @param side 寄っていく側（右 = 1、左 = -1）
 * @returns 軸と矢じり
 */
function mergeArrow(side: 1 | -1): Vec2[][] {
  const neck = ARROW_HALF_LENGTH - ARROW_HEAD_LENGTH;
  const [c, s] = [Math.cos(MERGE_ARROW_LEAN), Math.sin(MERGE_ARROW_LEAN) * side];
  const shaft = rect(-ARROW_SHAFT, -ARROW_HALF_LENGTH, ARROW_SHAFT, neck);
  const head: Vec2[] = [
    [-ARROW_HEAD, neck],
    [ARROW_HEAD, neck],
    [0, ARROW_HALF_LENGTH],
  ];
  return [shaft, head].map((poly) => poly.map(([x, y]): Vec2 => [x * c + y * s, y * c - x * s]));
}

/**
 * 合流の手前の矢印
 * @param edge 高速道路の線
 * @param length 長さ [m]
 * @param dir 走る向き
 * @param exit 車が出る側の端
 * @returns 標示（合流する線でなければ空）
 */
function mergeArrowMarks(edge: MapEdge, length: number, dir: 1 | -1, exit: ExpresswayEnd): PlacedMarkingShape[] {
  const { mergeSide } = exit;
  if (!mergeSide) return [];
  return MERGE_ARROW_DISTANCES.flatMap((d) =>
    expresswayLanes(edge, dir).map((offset) => ({
      kind: 'merge_arrow',
      s: dir === 1 ? length - d : d,
      offset,
      dir,
      polys: mergeArrow(mergeSide),
    })),
  );
}

/**
 * 出入口を地上へ下る車線の減速帯
 * @param edge 高速道路の線
 * @param length 長さ [m]
 * @param dir 走る向き
 * @param exit 車が出る側の端
 * @returns 標示（地上へ下る車線でなければ空）
 */
function slowBarMarks(edge: MapEdge, length: number, dir: 1 | -1, exit: ExpresswayEnd): PlacedMarkingShape[] {
  if (!isExpresswayRamp(edge) || !exit.hasGroundRoad) return [];
  const first = (exit.setback ?? 0) + SLOW_BAR_FROM_STOP;
  return distances(first, SLOW_BAR_STEP, first + (SLOW_BAR_COUNT - 1) * SLOW_BAR_STEP).flatMap((d) => {
    const s = dir === 1 ? length - d : d;
    return expresswayLanes(edge, dir).map((offset) => ({
      kind: 'slow_bars',
      s,
      offset,
      dir,
      polys: [SLOW_BAR],
    }));
  });
}

/** 急なカーブの区間 */
interface CurveSpan {
  s0: number;
  s1: number;
  /** 外側（中心線の向きに見て右 = 1、左 = -1） */
  outer: 1 | -1;
}

/**
 * 中心線の曲がり（右へ曲がるほど大きい正の値）
 * @param pts 中心線
 * @param s 弧長
 * @returns 1 / 半径 [1/m]
 */
function curvatureAt(pts: Vec2[], s: number): number {
  const [a, b] = [s - CURVE_PROBE, s + CURVE_PROBE].map((d) => pointAtDistance(pts, d).tangent);
  return Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]) / (2 * CURVE_PROBE);
}

/**
 * 半径の小さいカーブの区間を探す
 * @param pts 中心線
 * @param length 長さ [m]
 * @returns 区間
 */
function findCurves(pts: Vec2[], length: number): CurveSpan[] {
  const spans: CurveSpan[] = [];
  for (const s of distances(CURVE_PROBE, CURVE_STEP, length - CURVE_PROBE)) {
    const k = curvatureAt(pts, s);
    if (Math.abs(k) * CURVE_RADIUS_MAX <= 1) continue;
    const outer = k > 0 ? -1 : 1;
    const last = spans.at(-1);
    if (last?.outer === outer && s - last.s1 <= CURVE_STEP) last.s1 = s;
    else spans.push({ s0: s, s1: s, outer });
  }
  return spans.filter((c) => c.s1 - c.s0 >= CURVE_LENGTH_MIN);
}

/**
 * カーブの外側のゼブラ（曲がった線から外れないよう、縞を 1 本ずつ線に沿わせる）
 * @param edge 高速道路の線
 * @param pts 口元から口元までの中心線
 * @returns 標示
 */
export function planCurveZebra(edge: MapEdge, pts: Vec2[]): PlacedMarkingShape[] {
  const length = polylineLength(pts);
  const edgeLine = edgeLineOffset(edge.roadProfile);
  return findCurves(pts, length).flatMap(({ s0, s1, outer }) => {
    const [from, to] = [Math.max(0, s0 - CURVE_TAPER), Math.min(length, s1 + CURVE_TAPER)];
    return distances(from, CURVE_STEP, to).flatMap((s): PlacedMarkingShape[] => {
      const width = CURVE_ZEBRA_WIDTH * Math.min(1, (s - from) / CURVE_TAPER, (to - s) / CURVE_TAPER);
      if (width < STRIPE_WIDTH_MIN) return [];
      const [half, thick] = [width / 2, STRIPE_THICKNESS / 2];
      const skew = (STRIPE_SKEW * width) / CURVE_ZEBRA_WIDTH / 2;
      const inner = -outer * half;
      const stripe: Vec2[] = [
        [-half, -thick - skew * outer],
        [half, -thick + skew * outer],
        [half, thick + skew * outer],
        [-half, thick - skew * outer],
      ];
      const line = rect(inner - CURVE_EDGE_LINE / 2, -CURVE_STEP / 2, inner + CURVE_EDGE_LINE / 2, CURVE_STEP / 2);
      return [{ kind: 'curve_zebra', s, offset: outer * (edgeLine - half), dir: 1, polys: [stripe, line] }];
    });
  });
}

/**
 * 高速道路の標示の配置を決める
 * @param edge 高速道路の線
 * @param length 口元から口元までの長さ [m]
 * @param ends 始点側・終点側の端
 * @returns 標示の計画
 */
export function planExpresswayMarkings(
  edge: MapEdge,
  length: number,
  ends: readonly [ExpresswayEnd, ExpresswayEnd],
): EdgeMarkingPlan {
  const color = srgbHexToLinear(YELLOW_LINE_COLOR_HEX);
  const plan: EdgeMarkingPlan = { shapes: [], strips: [], manholes: [], planter: null };
  const [s0, s1] = [ends[0].setback ?? 0, length - (ends[1].setback ?? 0)];
  if (edge.roadProfile === 'R1_2L' && !isOneway(edge) && s1 > s0) {
    const [o0, o1] = [-CENTER_LINE_HALF_WIDTH, CENTER_LINE_HALF_WIDTH];
    plan.strips.push({ kind: 'yellow_lane_line', s0, s1, o0, o1, color0: color, color1: color });
  }
  if (length < MARKED_LENGTH_MIN) return plan;
  for (const dir of travelDirs(edge)) {
    const exit = ends[dir === 1 ? 1 : 0];
    plan.shapes.push(...mergeArrowMarks(edge, length, dir, exit), ...slowBarMarks(edge, length, dir, exit));
  }
  return plan;
}

/** 入口からの距離で表した標識の位置 */
type SignSpot = [kind: ExpresswaySignKind, distance: number, name: string];

/**
 * 出入口を上る車へ向けた標識の位置
 * @param edge 出入口の線
 * @param length 長さ [m]
 * @param entry 車が入る側の端
 * @returns 位置
 */
function rampSignSpots(edge: MapEdge, length: number, entry: ExpresswayEnd): SignSpot[] {
  if (!entry.hasGroundRoad || length < ENTRANCE_LENGTH_MIN) return [];
  return [
    ['entrance', ENTRANCE_SIGN_DISTANCE, edge.interchangeName ?? ''],
    ['motor_only', MOTOR_ONLY_SIGN_DISTANCE, ''],
  ];
}

/**
 * 本線を走る車へ向けた標識の位置
 * @param length 長さ [m]
 * @param exit 車が出る側の端
 * @returns 位置
 */
function deckSignSpots(length: number, exit: ExpresswayEnd): SignSpot[] {
  const spots: SignSpot[] = [];
  const exitAt = length - EXIT_SIGN_DISTANCE;
  const hasExit = exit.exitName !== undefined && length >= EXIT_SIGN_LENGTH_MIN;
  if (hasExit) spots.push(['exit', exitAt, exit.exitName ?? '']);
  for (const d of distances(LIMIT_SIGN_FIRST, LIMIT_SIGN_STEP, length - LIMIT_SIGN_END_MARGIN)) {
    if (!hasExit || Math.abs(d - exitAt) >= LIMIT_SIGN_CLEARANCE) spots.push(['speed_limit', d, '']);
  }
  return spots;
}

/**
 * 中心線上の弧長の位置の標高
 * @param pts 中心線
 * @param zs 中心線の各点の標高
 * @param s 弧長
 * @returns 標高 [m]
 */
export function heightAt(pts: readonly Vec2[], zs: readonly number[], s: number): number {
  let rest = s;
  for (let i = 0; i + 1 < pts.length; i++) {
    const len = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    if (rest <= len && len > 0) return zs[i] + ((zs[i + 1] - zs[i]) * rest) / len;
    rest -= len;
  }
  return zs[pts.length - 1];
}

/**
 * 高速道路の標識の配置を決める（支柱は壁高欄の上。正面は進んでくる車へ向ける）
 * @param edge 高速道路の線
 * @param pts 口元から口元までの中心線
 * @param centerZs 中心線の各点の標高
 * @param ends 始点側・終点側の端
 * @returns 標識
 */
export function planExpresswaySigns(
  edge: MapEdge,
  pts: Vec2[],
  centerZs: readonly number[],
  ends: readonly [ExpresswayEnd, ExpresswayEnd],
): ExpresswaySign[] {
  const length = polylineLength(pts);
  const side = roadHalfWidth(edge.roadProfile) + VIADUCT_BARRIER_WIDTH / 2;
  return travelDirs(edge).flatMap((dir) => {
    const [entry, exit] = dir === 1 ? ends : [ends[1], ends[0]];
    const spots = isExpresswayRamp(edge) ? rampSignSpots(edge, length, entry) : deckSignSpots(length, exit);
    return spots.map(([kind, distance, name]): ExpresswaySign => {
      const s = dir === 1 ? distance : length - distance;
      const at = pointAtDistance(pts, s);
      const [x, y] = shiftAlongTangent(at, 0, -dir * side);
      const facing = Math.atan2(-dir * at.tangent[1], -dir * at.tangent[0]);
      return { kind, x, y, z: heightAt(pts, centerZs, s), facing, name };
    });
  });
}
