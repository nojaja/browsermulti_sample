import { barrierRings } from '../../domain/road/barrierZones';
import { type Vec2, evaluateEdgeCenterline } from '../../domain/road/centerline';
import { EXPRESSWAY_LINE_COLOR, isExpressway } from '../../domain/road/expressway';
import { ROAD_WIDTH_METERS } from '../../domain/road/profiles';
import {
  CHUNK_METERS,
  type MapEdge,
  type MapNode,
  type MapProject,
  projectPlayableBounds,
} from '../../domain/schema/mapSchema';
import { riverWidthOf } from '../../domain/water/riverNetwork';
import { VPAD_UNIT_VAR } from '../input/vpadPlacement';
import type { RadarIndicator } from './RadarIndicator';

/** 表示範囲の一辺 [m]（自機を中心に 3×3 = 9 チャンク分。ui_hud_and_score §3.6） */
const VIEW_METERS = CHUNK_METERS * 3;
/** 表示する面の一辺 [px]（画面上の大きさは CSS で決める） */
export const MINIMAP_CANVAS_PX = 360;
/** 1m あたりの px */
const PX_PER_METER = MINIMAP_CANVAS_PX / VIEW_METERS;
/** 描き置いたグラフを描き直さずに動ける距離 [m] */
const GRAPH_MARGIN_METERS = CHUNK_METERS / 2;
/** グラフを描き置く範囲の、中心から端までの距離 [m] */
const GRAPH_HALF_METERS = VIEW_METERS / 2 + GRAPH_MARGIN_METERS;
const CENTER_PX = MINIMAP_CANVAS_PX / 2;
/** 線の最小の太さ [px] */
const MIN_STROKE_PX = 3;
const PLAYER_DOT_RADIUS_PX = 11;
const STAR_RADIUS_PX = 20;
const SELF_ARROW_RADIUS_PX = 17;
const OUTLINE_COLOR = '#0f172a';
const SELF_OUTLINE_COLOR = '#ffffff';
/** 線路の破線（線と間の長さ [px]。道路や境界線と見分ける） */
const RAIL_DASH_PX = [9, 5];
/** 立入禁止エリアのゼブラ */
const ZEBRA_BASE_COLOR = '#0f172a';
const ZEBRA_STRIPE_COLOR = 'rgba(250, 204, 21, 0.5)';
const ZEBRA_PERIOD_PX = 18;
const ZEBRA_STRIPE_PX = 6;
/** 立入禁止エリアの境界線 */
export const RESTRICTED_BORDER_COLOR = '#facc15';
/** 境界線の太さ [px]（立入禁止側の半分はゼブラに隠れる） */
const RESTRICTED_BORDER_PX = 8;

/** 線の種類ごとの色 */
const EDGE_COLORS = {
  road: '#94a3b8',
  expressway: EXPRESSWAY_LINE_COLOR,
  rail: '#a78bfa',
  station: '#e879f9',
  river: '#1d4ed8',
  sidewalk: '#64748b',
  guardrail: '#f8fafc',
} as const;

/** 描く順（後のものが上に重なる） */
const DRAW_ORDER: readonly MapEdge['kind'][] = ['river', 'sidewalk', 'road', 'guardrail', 'rail', 'station'];

/** ミニマップに描くグラフ */
export type MinimapGraph = Pick<MapProject, 'nodes' | 'edges' | 'spec'>;

/** 表示の中心になる自機 */
export interface MinimapSelf {
  x: number;
  y: number;
  /** 向き [rad] */
  angle: number;
  colorHex: string;
}

/** ミッションの場所 */
export interface MinimapMission {
  x: number;
  y: number;
  colorHex: string;
}

/** ミニマップの面に置く印 */
export interface MinimapMark {
  /** 面の左上からの位置 [px] */
  x: number;
  y: number;
  colorHex: string;
}

/** 1 本の線を描くのに使う値 */
interface MinimapLine {
  edge: MapEdge;
  from: MapNode;
  to: MapNode;
  color: string;
  widthPx: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  /** 中心線（初めて描くときに求める） */
  points: Vec2[] | null;
}

/**
 * グラフの線の色と太さを決める
 * @param edge エッジ
 * @returns 色と太さ（描かない種類なら null）
 */
export function minimapStrokeOf(edge: MapEdge): { color: string; widthPx: number } | null {
  if (edge.kind === 'barrier') return null;
  if (edge.kind === 'river') {
    return { color: EDGE_COLORS.river, widthPx: Math.max(MIN_STROKE_PX, riverWidthOf(edge) * PX_PER_METER) };
  }
  if (edge.kind !== 'road') return { color: EDGE_COLORS[edge.kind], widthPx: MIN_STROKE_PX };
  return {
    color: isExpressway(edge) ? EDGE_COLORS.expressway : EDGE_COLORS.road,
    widthPx: Math.max(MIN_STROKE_PX, ROAD_WIDTH_METERS[edge.roadProfile] * PX_PER_METER),
  };
}

/**
 * 表示範囲にいる他プレイヤーの点の位置を求める
 * @param indicators 自機から見た他プレイヤーの方角と距離（倒れている・透明な相手は含まない）
 * @returns 点の一覧
 */
export function minimapPlayerDots(indicators: readonly RadarIndicator[]): MinimapMark[] {
  const dots: MinimapMark[] = [];
  for (const { angleRad, distanceMeters, colorHex } of indicators) {
    const dx = Math.cos(angleRad) * distanceMeters;
    const dy = Math.sin(angleRad) * distanceMeters;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > VIEW_METERS / 2) continue;
    dots.push({ x: CENTER_PX + dx * PX_PER_METER, y: CENTER_PX + dy * PX_PER_METER, colorHex });
  }
  return dots;
}

/**
 * ミッションの星の位置を求める（表示範囲の外なら、同じ方角の端に置く）
 * @param self 自機
 * @param mission ミッションの場所
 * @returns 星の位置と色
 */
export function minimapStarOf(self: Pick<MinimapSelf, 'x' | 'y'>, mission: MinimapMission): MinimapMark {
  const dx = (mission.x - self.x) * PX_PER_METER;
  const dy = (mission.y - self.y) * PX_PER_METER;
  const reach = Math.max(Math.abs(dx), Math.abs(dy));
  const limit = CENTER_PX - STAR_RADIUS_PX / 2;
  const scale = reach > limit ? limit / reach : 1;
  return { x: CENTER_PX + dx * scale, y: CENTER_PX + dy * scale, colorHex: mission.colorHex };
}

/**
 * 線を描く順番（高速道路は一般道の上に重ねる）
 * @param edge エッジ
 * @returns 小さいほど先に描く
 */
function drawRank(edge: MapEdge): number {
  return DRAW_ORDER.indexOf(edge.kind) + (isExpressway(edge) ? 0.5 : 0);
}

/**
 * グラフの線を、描く順に並べて用意する
 * @param graph グラフ
 * @returns 線の一覧（端点の無い線と描かない種類は除く）
 */
function buildLines(graph: MinimapGraph): MinimapLine[] {
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  const lines: MinimapLine[] = [];
  for (const edge of graph.edges) {
    const from = nodes.get(edge.from);
    const to = nodes.get(edge.to);
    const stroke = minimapStrokeOf(edge);
    if (!from || !to || !stroke) continue;
    // 曲線は端点と制御点の囲みからはみ出さない
    const xs = [from.x, to.x, ...edge.controlPoints.map((p) => p[0])];
    const ys = [from.y, to.y, ...edge.controlPoints.map((p) => p[1])];
    lines.push({
      edge,
      from,
      to,
      ...stroke,
      minX: Math.min(...xs),
      maxX: Math.max(...xs),
      minY: Math.min(...ys),
      maxY: Math.max(...ys),
      points: null,
    });
  }
  return lines.sort((a, b) => drawRank(a.edge) - drawRank(b.edge));
}

/**
 * 立入禁止エリアの境界の輪を用意する。先頭はプレイ可能エリアの外周（外側が立入禁止）、残りは柵の囲い（内側が立入禁止）
 * @param graph グラフ
 * @returns 輪ごとの頂点 [m]
 */
function buildRestrictedRings(graph: MinimapGraph): Vec2[][] {
  const { minX, minY, maxX, maxY } = projectPlayableBounds(graph);
  const playable: Vec2[] = [
    [minX, minY],
    [maxX, minY],
    [maxX, maxY],
    [minX, maxY],
  ];
  return [playable, ...barrierRings(graph.nodes, graph.edges)];
}

/**
 * 折れ線のパスを作る
 * @param ctx 描画先
 * @param points 頂点 [px]
 */
function tracePath(ctx: CanvasRenderingContext2D, points: readonly Vec2[]): void {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
}

/**
 * 作ったパスを塗って縁取る
 * @param ctx 描画先
 * @param colorHex 塗りの色
 * @param outline 縁の色
 */
function fillWithOutline(ctx: CanvasRenderingContext2D, colorHex: string, outline: string): void {
  ctx.fillStyle = colorHex;
  ctx.strokeStyle = outline;
  ctx.lineWidth = MIN_STROKE_PX;
  ctx.fill();
  ctx.stroke();
}

/**
 * 星を描く
 * @param ctx 描画先
 * @param star 位置と色
 */
function drawStar(ctx: CanvasRenderingContext2D, star: MinimapMark): void {
  const points = Array.from({ length: 10 }, (_, i): Vec2 => {
    const radius = i % 2 === 0 ? STAR_RADIUS_PX : STAR_RADIUS_PX * 0.45;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    return [star.x + Math.cos(angle) * radius, star.y + Math.sin(angle) * radius];
  });
  tracePath(ctx, points);
  ctx.closePath();
  fillWithOutline(ctx, star.colorHex, OUTLINE_COLOR);
}

/**
 * 自機を、向いている方向を指す矢印で中央に描く
 * @param ctx 描画先
 * @param self 自機
 */
function drawSelf(ctx: CanvasRenderingContext2D, self: MinimapSelf): void {
  const corners: ReadonlyArray<readonly [number, number]> = [
    [0, 1],
    [2.5, 0.85],
    [Math.PI, 0.35],
    [-2.5, 0.85],
  ];
  const points = corners.map(([turn, reach]): Vec2 => {
    const radius = SELF_ARROW_RADIUS_PX * reach;
    return [CENTER_PX + Math.cos(self.angle + turn) * radius, CENTER_PX + Math.sin(self.angle + turn) * radius];
  });
  tracePath(ctx, points);
  ctx.closePath();
  fillWithOutline(ctx, self.colorHex, SELF_OUTLINE_COLOR);
}

/**
 * 面の全体に斜めの縞を引く
 * @param ctx 描画先
 * @param size 面の一辺 [px]
 * @param origin 面の左上のワールド座標の和 [px]（描き直しても縞が地面に対して動かないようにする）
 */
function drawZebraStripes(ctx: CanvasRenderingContext2D, size: number, origin: number): void {
  ctx.beginPath();
  const first = -(((origin % ZEBRA_PERIOD_PX) + ZEBRA_PERIOD_PX) % ZEBRA_PERIOD_PX);
  for (let sum = first; sum <= size * 2 + ZEBRA_PERIOD_PX; sum += ZEBRA_PERIOD_PX) {
    ctx.moveTo(sum, 0);
    ctx.lineTo(sum - size, size);
  }
  ctx.strokeStyle = ZEBRA_STRIPE_COLOR;
  ctx.lineWidth = ZEBRA_STRIPE_PX;
  ctx.stroke();
}

/**
 * 正方形の描画面を作る
 * @param sizePx 一辺 [px]
 * @returns 描画面
 */
function createSquareCanvas(sizePx: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = sizePx;
  canvas.height = sizePx;
  return canvas;
}

/**
 * 自機を中心に周囲 9 チャンクを描くミニマップ（ui_hud_and_score §3.6）。北が上。
 * グラフは一回り広く裏の面へ描き置き、毎フレームはずらして重ねるだけにする。
 */
export class Minimap {
  readonly canvas = createSquareCanvas(MINIMAP_CANVAS_PX);
  private readonly graphCanvas = createSquareCanvas(GRAPH_HALF_METERS * 2 * PX_PER_METER);
  private readonly ctx = this.canvas.getContext('2d');
  private readonly graphCtx = this.graphCanvas.getContext('2d');
  private readonly lines: MinimapLine[];
  private readonly restrictedRings: Vec2[][];
  /** グラフを描き置いた範囲の中心（未描画なら null） */
  private graphCenter: { x: number; y: number } | null = null;

  /**
   * ミニマップを作る
   * @param graph マップのグラフ（無ければ印だけを描く）
   */
  constructor(graph: MinimapGraph | null) {
    this.canvas.className = 'hud-minimap';
    this.lines = graph ? buildLines(graph) : [];
    this.restrictedRings = graph ? buildRestrictedRings(graph) : [];
  }

  /**
   * 案F のスティックを避けるため、タッチ操作の論理 1px の実寸を CSS へ渡す
   * @param scale 論理 1px の実寸 [px]（案F 以外は null）
   */
  setTouchUnit(scale: number | null): void {
    if (scale === null) this.canvas.style.removeProperty(VPAD_UNIT_VAR);
    else this.canvas.style.setProperty(VPAD_UNIT_VAR, `${scale}px`);
  }

  /**
   * 現在の状態を描く
   * @param self 自機
   * @param indicators 自機から見た他プレイヤーの方角と距離
   * @param missions ミッションの場所
   */
  update(self: MinimapSelf, indicators: readonly RadarIndicator[], missions: readonly MinimapMission[]): void {
    const { ctx } = this;
    if (!ctx) return;
    const center = this.prepareGraph(self);
    ctx.clearRect(0, 0, MINIMAP_CANVAS_PX, MINIMAP_CANVAS_PX);
    ctx.drawImage(
      this.graphCanvas,
      (center.x - self.x - GRAPH_MARGIN_METERS) * PX_PER_METER,
      (center.y - self.y - GRAPH_MARGIN_METERS) * PX_PER_METER,
    );
    for (const mission of missions) drawStar(ctx, minimapStarOf(self, mission));
    for (const dot of minimapPlayerDots(indicators)) {
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, PLAYER_DOT_RADIUS_PX, 0, Math.PI * 2);
      fillWithOutline(ctx, dot.colorHex, OUTLINE_COLOR);
    }
    drawSelf(ctx, self);
  }

  /**
   * 描き置いたグラフが表示範囲を覆っていなければ、自機を中心に描き直す
   * @param self 自機の位置
   * @returns 描き置いた範囲の中心
   */
  private prepareGraph(self: Pick<MinimapSelf, 'x' | 'y'>): { x: number; y: number } {
    const last = this.graphCenter;
    if (last && Math.max(Math.abs(self.x - last.x), Math.abs(self.y - last.y)) <= GRAPH_MARGIN_METERS) return last;
    const center = { x: self.x, y: self.y };
    this.graphCenter = center;
    this.drawGraph(center);
    return center;
  }

  /**
   * グラフを裏の面へ描く
   * @param center 範囲の中心
   * @param center.x ワールド X
   * @param center.y ワールド Y
   */
  private drawGraph(center: { x: number; y: number }): void {
    const ctx = this.graphCtx;
    if (!ctx) return;
    const left = center.x - GRAPH_HALF_METERS;
    const top = center.y - GRAPH_HALF_METERS;
    const size = GRAPH_HALF_METERS * 2;
    ctx.clearRect(0, 0, this.graphCanvas.width, this.graphCanvas.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const line of this.lines) {
      const pad = line.widthPx / PX_PER_METER;
      const isOutsideX = line.maxX + pad < left || line.minX - pad > left + size;
      const isOutsideY = line.maxY + pad < top || line.minY - pad > top + size;
      if (isOutsideX || isOutsideY) continue;
      line.points ??= evaluateEdgeCenterline(line.edge, line.from, line.to);
      tracePath(
        ctx,
        line.points.map(([x, y]): Vec2 => [(x - left) * PX_PER_METER, (y - top) * PX_PER_METER]),
      );
      ctx.strokeStyle = line.color;
      ctx.lineWidth = line.widthPx;
      ctx.lineCap = line.edge.kind === 'rail' ? 'butt' : 'round';
      ctx.setLineDash(line.edge.kind === 'rail' ? RAIL_DASH_PX : []);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    this.drawRestrictedAreas(ctx, left, top);
  }

  /**
   * 立入禁止エリアをゼブラで塗り、境界線を引く
   * @param ctx 裏の面
   * @param left 裏の面の左端のワールド X
   * @param top 裏の面の上端のワールド Y
   */
  private drawRestrictedAreas(ctx: CanvasRenderingContext2D, left: number, top: number): void {
    const size = this.graphCanvas.width;
    const rings = this.restrictedRings.map((ring) =>
      ring.map(([x, y]): Vec2 => [(x - left) * PX_PER_METER, (y - top) * PX_PER_METER]),
    );
    // 境界線を先に引き、立入禁止エリア同士が接する所の線はゼブラで隠す
    ctx.strokeStyle = RESTRICTED_BORDER_COLOR;
    ctx.lineWidth = RESTRICTED_BORDER_PX;
    for (const ring of rings) {
      tracePath(ctx, ring);
      ctx.closePath();
      ctx.stroke();
    }
    rings.forEach((ring, index) => {
      ctx.save();
      tracePath(ctx, ring);
      ctx.closePath();
      // 外周は、面全体から内側をくり抜いた外側を塗る
      if (index === 0) ctx.rect(0, 0, size, size);
      ctx.clip('evenodd');
      ctx.fillStyle = ZEBRA_BASE_COLOR;
      ctx.fillRect(0, 0, size, size);
      drawZebraStripes(ctx, size, (left + top) * PX_PER_METER);
      ctx.restore();
    });
  }
}
