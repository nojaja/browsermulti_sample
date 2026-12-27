import { cellSpan, packCellKey, pushToCell } from '../math/cellGrid';
import { segmentProjectionT, vectorLength } from '../math/scalar';
import type { MapEdge, MapNode, MapProject } from '../schema/mapSchema';
import { offsetPolyline, polylineLength, type Vec2 } from './centerline';
import { planGroundCrosswalks } from './network/JunctionDecals';
import { isOneway, laneCenters } from './roadLanes';
import { type LayoutNode, resolveRoadLayout, type RoadLayout } from './roadLayout';
import { collectTrafficSignalJunctions } from './trafficSignals';

/**
 * 車線ネットワーク（npc_vehicle_ai_spec.md §7.2）
 * 地上の車道エッジごとに、進行方向の左（左側通行）へ車線の中心だけオフセットした車線と、
 * ノードで進入車線の終点と退出車線の始点を 3 次ベジェで結ぶ接続路を作る。NPC 車両はこの経路に沿って走る。
 */

/** 停止線の口元からの距離 [m]（road_geometry_and_junction_spec.md §5: ノードから t + 5.2m） */
export const STOP_LINE_FROM_MOUTH = 5.2;
/** 横断歩道 1 本の直進 pedestrian_crossing の停止線のノードからの距離 [m] */
const STRAIGHT_CROSSING_STOP_FROM_NODE = 3.2;
/** 停止線を描く枝の最短の残り長 [m] */
const MIN_EDGE_LENGTH_FOR_STOP = 8;
/** 直進とみなす向きの差 [rad] */
const STRAIGHT_TOLERANCE = (20 * Math.PI) / 180;
/** 交差点で U ターンとして扱わない（作らない）向きの差 [rad] */
const MAX_TURN = (150 * Math.PI) / 180;
/** 接続路の分割数 */
const CONNECTOR_SAMPLES = 16;
/** 横断歩道の縞の長さ [m]（roadDecals.ts の STRIPE_ALONG） */
const CROSSWALK_DEPTH = 2.4;
/** 最寄り車線検索の空間格子の一辺 [m] */
const GRID = 20;
/** 最寄り車線検索で広げる範囲（中心のマスからのずれ [列, 行]。近い順に 1・9・25・49 マス） */
const SEARCH_SQUARES: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [1, 3, 5, 7].map((side) =>
  Array.from({ length: side * side }, (_, i) => [(i % side) - (side - 1) / 2, Math.floor(i / side) - (side - 1) / 2]),
);

export type LaneTurn = 'straight' | 'left' | 'right' | 'uturn';

/** 車線または接続路 1 本 */
export interface LanePath {
  id: string;
  kind: 'lane' | 'connector';
  /** 車線: エッジ ID（接続路は null） */
  edgeId: string | null;
  /** 接続路: ノード ID（車線は null） */
  nodeId: string | null;
  /** 車線: 始点・終点のノード（進行方向） */
  fromNodeId: string | null;
  toNodeId: string | null;
  /** 車線番号（0 = 左 = 路肩側）と片側の車線数 */
  laneIndex: number;
  laneCount: number;
  points: Vec2[];
  /** 各点までの弧長 */
  cum: number[];
  length: number;
  /** 次に進める経路（車線 → 接続路または車線、接続路 → 車線） */
  next: string[];
  /** 停止線の弧長（停止線の無い車線・接続路は null） */
  stopS: number | null;
  /** 接続路の曲がり方（車線は straight） */
  turn: LaneTurn;
  /** 同じ方向の左右の車線 */
  leftId: string | null;
  rightId: string | null;
  /** 高速道路の経路だけ: 各点の地面からの高さの目安 [m]（npc_vehicle_ai.md §7.7） */
  lifts?: number[];
  /** 高速道路の合流の接続路だけ: 同じ車線へ入る他の接続路（順番に譲り合う） */
  mergeIds?: string[];
}

/** 横断歩道の範囲（歩行者が車道を渡れる場所。npc_vehicle_ai_spec.md §7.6） */
export interface CrosswalkArea {
  /** 中心 */
  x: number;
  y: number;
  /** 枝（車道）の向き [rad]。歩行者はこれと直交する向きに渡る */
  angle: number;
  /** 車道を横切る方向の長さ（横断歩道の幅）[m] */
  width: number;
  /** 車道に沿う方向の長さ（縞の長さ）[m] */
  depth: number;
  /** スクランブル交差点の斜め横断歩道か */
  isScramble?: boolean;
}

/**
 * 点が横断歩道の範囲内か
 * @param cw 横断歩道
 * @param x ワールド X
 * @param y ワールド Y
 * @param margin 範囲を広げる量 [m]
 * @returns 範囲内なら true
 */
export function isInCrosswalk(cw: CrosswalkArea, x: number, y: number, margin = 0): boolean {
  const dx = x - cw.x;
  const dy = y - cw.y;
  const along = dx * Math.cos(cw.angle) + dy * Math.sin(cw.angle);
  const across = -dx * Math.sin(cw.angle) + dy * Math.cos(cw.angle);
  return Math.abs(along) <= cw.depth / 2 + margin && Math.abs(across) <= cw.width / 2 + margin;
}

/** 経路上の最寄り点 */
export interface LaneHit {
  path: LanePath;
  s: number;
  dist: number;
}

/** 車線ネットワーク */
export interface LaneNetwork {
  paths: Map<string, LanePath>;
  /** 横断歩道（歩行者が車道を渡れる場所） */
  crosswalks: CrosswalkArea[];
  /** ノードの位置・信号の有無・交差点バリエーション（信号・停止線の判定に使う） */
  nodes: Map<string, { x: number; y: number; hasTrafficLight: boolean; override?: MapNode['override'] }>;
  /**
   * 最寄りの車線（heading を渡すと進行方向が 90° 以内の車線だけ。対向車線を選ばない）
   * @param x ワールド X
   * @param y ワールド Y
   * @param heading 進行方向 [rad]
   * @param includeConnectors 交差点内の接続路も含めるか（車両のスポーン位置用）
   * @returns 最寄り点（車線が無ければ null）
   */
  nearestLane(x: number, y: number, heading?: number, includeConnectors?: boolean): LaneHit | null;
}

/**
 * 弧長の累積
 * @param pts 折れ線
 * @returns 各点までの弧長
 */
function cumulative(pts: Vec2[]): number[] {
  const out = [0];
  for (let i = 1; i < pts.length; i++)
    out.push(out[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return out;
}

/**
 * 経路上の弧長 s の位置と向き（範囲外は端に留める）
 * @param path 経路
 * @param s 弧長
 * @returns 位置と向き [rad]
 */
export function lanePointAt(
  path: Pick<LanePath, 'points' | 'cum' | 'length'>,
  s: number,
): { x: number; y: number; heading: number } {
  const { points: p, cum } = path;
  if (p.length === 1) return { x: p[0][0], y: p[0][1], heading: 0 };
  const t = Math.max(0, Math.min(path.length, s));
  let i = 0;
  while (i < cum.length - 2 && cum[i + 1] < t) i++;
  const seg = cum[i + 1] - cum[i] || 1;
  const f = (t - cum[i]) / seg;
  const [a, b] = [p[i], p[i + 1]];
  return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, heading: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}

/** 経路への射影の結果（弧長と距離） */
export interface LaneProjection {
  s: number;
  dist: number;
}

/** 二乗距離で区間を除外するときの余裕（平方根と二乗の丸めの差で、最寄りの区間を落とさないため） */
const SQUARED_DIST_SLACK = 1 + 1e-9;
/** 弧長で区間を飛ばすときの余裕（弧長の累積の丸めで、最寄りの区間を飛ばさないため）[m] */
const ARC_SKIP_MARGIN = 1e-6;

/**
 * 経路上の最寄り点を求める（距離が limit 未満のときだけ）
 * 毎フレーム全車両から呼ばれるため、遠い区間は距離の計算ごと省き、結果は渡された出力先へ書く。
 * @param path 経路
 * @param x ワールド X
 * @param y ワールド Y
 * @param limit 距離の上限（これ以上離れた区間は調べない）[m]
 * @param out 出力先（最寄り点が無ければ弧長 0・距離 limit）
 * @returns 最寄り点の距離が limit 未満なら true
 */
export function projectOnLaneWithin(path: LanePath, x: number, y: number, limit: number, out: LaneProjection): boolean {
  const { points: pts, cum } = path;
  out.s = 0;
  out.dist = limit;
  let maxSq = limit * limit * SQUARED_DIST_SLACK;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const t = segmentProjectionT(x, y, a[0], a[1], b[0], b[1]);
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const ex = x - (a[0] + dx * t);
    const ey = y - (a[1] + dy * t);
    const sq = ex * ex + ey * ey;
    if (sq > maxSq) {
      // 経路に沿って d 進んでも点との距離は d までしか縮まらないので、届かない区間は弧長の比較だけで飛ばす
      const unreachable = cum[i + 1] + Math.sqrt(sq) - out.dist - ARC_SKIP_MARGIN;
      while (i + 2 < cum.length && cum[i + 2] <= unreachable) i++;
      continue;
    }
    const dist = Math.sqrt(sq);
    if (dist < out.dist) {
      out.dist = dist;
      out.s = cum[i] + t * vectorLength(dx, dy);
      maxSq = dist * dist * SQUARED_DIST_SLACK;
    }
  }
  return out.dist < limit;
}

/**
 * 経路上の最寄り点
 * @param path 経路
 * @param x ワールド X
 * @param y ワールド Y
 * @returns 弧長と距離
 */
export function projectOnLane(path: LanePath, x: number, y: number): LaneProjection {
  const out = { s: 0, dist: Infinity };
  projectOnLaneWithin(path, x, y, Infinity, out);
  return out;
}

/**
 * 区間 i への射影
 * @param path 経路
 * @param i 区間番号
 * @param x ワールド X
 * @param y ワールド Y
 * @param out 弧長と距離の書き込み先
 */
function projectOnSegment(path: LanePath, i: number, x: number, y: number, out: LaneProjection): void {
  const a = path.points[i];
  const b = path.points[i + 1];
  const t = segmentProjectionT(x, y, a[0], a[1], b[0], b[1]);
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  out.s = path.cum[i] + t * vectorLength(dx, dy);
  out.dist = vectorLength(x - (a[0] + dx * t), y - (a[1] + dy * t));
}

/** 経路ごとの折れ線の外接矩形 [minX, minY, maxX, maxY]（経路は生成後に変更されないため一度だけ求める） */
const laneBoundsCache = new WeakMap<LanePath, Float64Array>();

/**
 * 経路の折れ線の外接矩形
 * @param path 経路
 * @returns [minX, minY, maxX, maxY]
 */
export function laneBounds(path: LanePath): Float64Array {
  let b = laneBoundsCache.get(path);
  if (b) return b;
  b = new Float64Array([Infinity, Infinity, -Infinity, -Infinity]);
  for (const p of path.points) {
    if (p[0] < b[0]) b[0] = p[0];
    if (p[1] < b[1]) b[1] = p[1];
    if (p[0] > b[2]) b[2] = p[0];
    if (p[1] > b[3]) b[3] = p[1];
  }
  laneBoundsCache.set(path, b);
  return b;
}

/**
 * 点が経路の外接矩形を margin だけ広げた範囲内にあるか（projectOnLane の前の粗い除外）
 * 範囲外なら経路までの距離は必ず margin より大きいので、`projectOnLane(...).dist < margin` は false になる。
 * @param path 経路
 * @param x ワールド X
 * @param y ワールド Y
 * @param margin 広げる幅 [m]
 * @returns 範囲内なら true
 */
export function isNearLaneBounds(path: LanePath, x: number, y: number, margin: number): boolean {
  const b = laneBounds(path);
  return x >= b[0] - margin && y >= b[1] - margin && x <= b[2] + margin && y <= b[3] + margin;
}

/**
 * 角度の正規化 (-π, π]
 * @param a 角度
 * @returns 正規化した角度
 */
function wrap(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

/**
 * 経路を作る
 * @param base 経路の共通項目
 * @param points 折れ線
 * @returns 経路
 */
function makePath(base: Omit<LanePath, 'points' | 'cum' | 'length'>, points: Vec2[]): LanePath {
  const cum = cumulative(points);
  return { ...base, points, cum, length: cum[cum.length - 1] };
}

/**
 * 3 次ベジェの接続路の点列（両端で車線の接線とつながる）
 * @param p0 始点（進入車線の終点）
 * @param t0 始点での向き（単位ベクトル）
 * @param p3 終点（退出車線の始点）
 * @param t3 終点での向き（単位ベクトル）
 * @returns 点列
 */
function connectorPoints(p0: Vec2, t0: Vec2, p3: Vec2, t3: Vec2): Vec2[] {
  const d = Math.hypot(p3[0] - p0[0], p3[1] - p0[1]);
  const k = d * 0.4;
  const p1: Vec2 = [p0[0] + t0[0] * k, p0[1] + t0[1] * k];
  const p2: Vec2 = [p3[0] - t3[0] * k, p3[1] - t3[1] * k];
  const out: Vec2[] = [];
  for (let i = 0; i <= CONNECTOR_SAMPLES; i++) {
    const t = i / CONNECTOR_SAMPLES;
    const u = 1 - t;
    out.push([
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ]);
  }
  return out;
}

/** エッジ 1 方向の車線群 */
export interface Approach {
  edge: MapEdge;
  fromNodeId: string;
  toNodeId: string;
  lanes: LanePath[];
}

/**
 * 経路の始点・終点の単位接線
 * @param pts 点列
 * @param atEnd 終点側か
 * @returns 単位ベクトル
 */
function endTangent(pts: Vec2[], atEnd: boolean): Vec2 {
  const [a, b] = atEnd ? [pts[pts.length - 2], pts[pts.length - 1]] : [pts[0], pts[1]];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
}

/**
 * 停止線の弧長（交差点・横断歩道ノードへ向かう車線のみ）
 * @param lane 車線
 * @param ln 終点ノードのレイアウト
 * @param node 終点ノード
 * @param edgeId エッジ ID
 * @param edgeBaseLength 枝のトリム後の長さ
 * @returns 弧長（停止線が無ければ null）
 */
function stopLineS(
  lane: LanePath,
  ln: LayoutNode | undefined,
  node: MapNode | undefined,
  edgeId: string,
  edgeBaseLength: number,
): number | null {
  if (!ln || node?.override === 'no_crosswalk') return null;
  if (ln.kind !== 'junction' && ln.kind !== 'pedestrian_crossing') return null;
  if (edgeBaseLength < MIN_EDGE_LENGTH_FOR_STOP) return null;
  let fromMouth = STOP_LINE_FROM_MOUTH;
  const straightCrossing =
    ln.kind === 'pedestrian_crossing' &&
    ln.arms.length === 2 &&
    Math.abs(wrap(ln.arms[0].angle - ln.arms[1].angle)) >= (160 * Math.PI) / 180;
  if (straightCrossing) {
    const arm = ln.arms.find((a) => a.edgeId === edgeId);
    fromMouth = Math.max(0, STRAIGHT_CROSSING_STOP_FROM_NODE - (arm?.trim ?? 0));
  }
  const s = lane.length - fromMouth;
  return s > 1 ? s : null;
}

/**
 * 片側の車線の中心（一方通行の高速道路は、両側の車線を同じ向きに使う）
 * @param edge エッジ
 * @returns 中心線から進行方向左への距離 [m]（左の車線から順）
 */
function edgeLaneCenters(edge: MapEdge): number[] {
  const centers = laneCenters(edge.roadProfile);
  if (edge.roadProfile === 'R1_1L' || !isOneway(edge)) return centers;
  return [...centers, ...centers.map((c) => -c).reverse()];
}

/**
 * 1 本のエッジの両方向の車線
 * @param edge エッジ
 * @param base トリム後の中心線（from → to）
 * @param layoutNodes ノードのレイアウト
 * @param nodeMap ノード
 * @returns 方向ごとの車線
 */
function buildEdgeLanes(
  edge: MapEdge,
  base: Vec2[],
  layoutNodes: Map<string, LayoutNode>,
  nodeMap: Map<string, MapNode>,
): Approach[] {
  const centers = edgeLaneCenters(edge);
  const baseLength = polylineLength(base);
  const forward = { pts: base, from: edge.from, to: edge.to };
  const backward = { pts: [...base].reverse(), from: edge.to, to: edge.from };
  let directions = [forward, backward];
  if (isOneway(edge)) directions = [edge.onewayDirection === 'backward' ? backward : forward];
  return directions.map(({ pts, from, to }) => {
    const lanes = centers.map((c, i) =>
      makePath(
        {
          id: `${edge.id}>${to}#${i}`,
          kind: 'lane',
          edgeId: edge.id,
          nodeId: null,
          fromNodeId: from,
          toNodeId: to,
          laneIndex: i,
          laneCount: centers.length,
          next: [],
          stopS: null,
          turn: 'straight',
          leftId: null,
          rightId: null,
        },
        // 進行方向の左へ（offsetPolyline の正は右）
        offsetPolyline(pts, -c),
      ),
    );
    lanes.forEach((l, i) => {
      l.leftId = lanes[i - 1]?.id ?? null;
      l.rightId = lanes[i + 1]?.id ?? null;
      l.stopS = stopLineS(l, layoutNodes.get(to), nodeMap.get(to), edge.id, baseLength);
    });
    return { edge, fromNodeId: from, toNodeId: to, lanes };
  });
}

/**
 * 進入と退出の向きの差から曲がり方
 * @param delta 向きの差（正 = 右へ。Y 軸が南向きの座標系）
 * @returns 曲がり方
 */
function classifyTurn(delta: number): LaneTurn {
  if (Math.abs(delta) <= STRAIGHT_TOLERANCE) return 'straight';
  return delta < 0 ? 'left' : 'right';
}

/**
 * 進入車線の番号 → 退出車線の番号（曲がり方ごと）
 * @param turn 曲がり方
 * @param nIn 進入側の車線数
 * @param nOut 退出側の車線数
 * @param degree2 度数 2 のノード（曲がっていても車線をそのままつなぐ）
 * @returns [進入, 退出] の組
 */
function laneMapping(turn: LaneTurn, nIn: number, nOut: number, degree2: boolean): Array<[number, number]> {
  if (turn === 'uturn') return Array.from({ length: nIn }, (_, i): [number, number] => [i, 0]);
  if (turn === 'straight' || degree2)
    return Array.from({ length: nIn }, (_, i): [number, number] => [i, Math.min(i, nOut - 1)]);
  if (turn === 'left') return [[0, 0]];
  return [[nIn - 1, nOut - 1]];
}

/**
 * 1組の車線同士を接続路または直接リンクで結ぶ
 * @param nodeId ノード ID
 * @param a 流入車線
 * @param b 流出車線
 * @param turn 旋回種別
 * @param laneIndex 流出側車線番号
 * @param paths 追加先
 */
export function connectLanePair(
  nodeId: string,
  a: LanePath,
  b: LanePath,
  turn: LaneTurn,
  laneIndex: number,
  paths: Map<string, LanePath>,
): void {
  const p0 = a.points[a.points.length - 1];
  const p3 = b.points[0];
  if (Math.hypot(p3[0] - p0[0], p3[1] - p0[1]) < 0.05) {
    a.next.push(b.id);
    return;
  }
  const c = makePath(
    {
      id: `${a.id}@${nodeId}>${b.id}`,
      kind: 'connector',
      edgeId: null,
      nodeId,
      fromNodeId: nodeId,
      toNodeId: nodeId,
      laneIndex,
      laneCount: b.laneCount,
      next: [b.id],
      stopS: null,
      turn,
      leftId: null,
      rightId: null,
    },
    connectorPoints(p0, endTangent(a.points, true), p3, endTangent(b.points, false)),
  );
  paths.set(c.id, c);
  a.next.push(c.id);
}

/**
 * 流入アプローチから流出アプローチへ進むときの向きの差
 * @param inc 流入アプローチ
 * @param out 流出アプローチ
 * @returns 向きの差 [rad]（正 = 右へ）
 */
function approachDelta(inc: Approach, out: Approach): number {
  const tin = endTangent(inc.lanes[0].points, true);
  const tout = endTangent(out.lanes[0].points, false);
  return wrap(Math.atan2(tout[1], tout[0]) - Math.atan2(tin[1], tin[0]));
}

/**
 * 流入アプローチと流出アプローチを接続する
 * @param nodeId ノード ID
 * @param inc 流入アプローチ
 * @param out 流出アプローチ
 * @param isDeadEnd 行き止まり折り返しか
 * @param degree2 流出先が 2 方向か
 * @param paths 追加先
 */
export function connectApproachPair(
  nodeId: string,
  inc: Approach,
  out: Approach,
  isDeadEnd: boolean,
  degree2: boolean,
  paths: Map<string, LanePath>,
): void {
  if (out.edge.id === inc.edge.id && !isDeadEnd) return;
  const delta = approachDelta(inc, out);
  const turn: LaneTurn = isDeadEnd ? 'uturn' : classifyTurn(delta);
  if (!isDeadEnd && Math.abs(delta) > MAX_TURN) return;
  for (const [i, j] of laneMapping(turn, inc.lanes.length, out.lanes.length, degree2)) {
    connectLanePair(nodeId, inc.lanes[i], out.lanes[j], turn, j, paths);
  }
}

/**
 * 鋭角の枝しか無く、どの車線もつながらなかった流入アプローチを、曲がる角度が最も小さい枝へつなぐ
 * @param nodeId ノード ID
 * @param inc 流入アプローチ
 * @param outgoing 流出アプローチ
 * @param paths 追加先
 */
function connectSharpestBranch(
  nodeId: string,
  inc: Approach,
  outgoing: Approach[],
  paths: Map<string, LanePath>,
): void {
  const branches = outgoing
    .filter((out) => out.edge.id !== inc.edge.id)
    .map((out) => ({ out, delta: approachDelta(inc, out) }))
    .sort((a, b) => Math.abs(a.delta) - Math.abs(b.delta));
  const best = branches.at(0);
  if (!best) return;
  const turn = classifyTurn(best.delta);
  for (const [i, j] of laneMapping(turn, inc.lanes.length, best.out.lanes.length, true)) {
    connectLanePair(nodeId, inc.lanes[i], best.out.lanes[j], turn, j, paths);
  }
}

/**
 * どこにもつながらない車線を、隣の車線と同じ枝へつなぐ（直進先の無い T 字路の中央車線など）
 * 次の経路が無い車線に入った車両は、終点を狙ったまま回り続けてしまうため。
 * @param nodeId ノード ID
 * @param lane つながっていない車線
 * @param neighbor 接続済みの隣の車線
 * @param isRightNeighbor 右隣の車線に合わせるか
 * @param paths 追加先
 */
function followNeighborLane(
  nodeId: string,
  lane: LanePath,
  neighbor: LanePath,
  isRightNeighbor: boolean,
  paths: Map<string, LanePath>,
): void {
  const via = paths.get(neighbor.next[0]);
  const joined = via?.kind === 'connector' ? paths.get(via.next[0]) : via;
  if (!via || !joined) return;
  const besideId = isRightNeighbor ? joined.leftId : joined.rightId;
  const target = (besideId ? paths.get(besideId) : undefined) ?? joined;
  connectLanePair(nodeId, lane, target, via.turn, target.laneIndex, paths);
}

/**
 * 流入アプローチの、次の経路が無い車線をすべてつなぐ
 * @param nodeId ノード ID
 * @param inc 流入アプローチ
 * @param outgoing 流出アプローチ
 * @param paths 追加先
 */
function connectStrandedLanes(nodeId: string, inc: Approach, outgoing: Approach[], paths: Map<string, LanePath>): void {
  const { lanes } = inc;
  if (lanes.every((lane) => lane.next.length === 0)) {
    connectSharpestBranch(nodeId, inc, outgoing, paths);
    return;
  }
  // 右の車線から順に見て、右隣（すでにつながっている）を優先する
  for (let i = lanes.length - 1; i >= 0; i--) {
    if (lanes[i].next.length > 0) continue;
    const right = lanes.slice(i + 1).find((lane) => lane.next.length > 0);
    const left = lanes
      .slice(0, i)
      .filter((lane) => lane.next.length > 0)
      .at(-1);
    const neighbor = right ?? left;
    if (neighbor) followNeighborLane(nodeId, lanes[i], neighbor, right !== undefined, paths);
  }
}

/**
 * ノードの接続路
 * @param nodeId ノード ID
 * @param incoming ノードへ向かう方向の車線群
 * @param outgoing ノードから出る方向の車線群
 * @param paths 追加先
 */
function connectNode(nodeId: string, incoming: Approach[], outgoing: Approach[], paths: Map<string, LanePath>): void {
  const degree2 = outgoing.length === 2;
  for (const inc of incoming) {
    const isDeadEnd = outgoing.length === 1 && outgoing[0].edge.id === inc.edge.id;
    for (const out of outgoing) {
      connectApproachPair(nodeId, inc, out, isDeadEnd, degree2, paths);
    }
    connectStrandedLanes(nodeId, inc, outgoing, paths);
  }
}

/**
 * 最寄り車線検索の空間格子
 * @param lanes 車線・接続路
 * @returns 格子 → (車線, 区間番号)
 */
function buildGrid(lanes: LanePath[]): Map<number, Array<[LanePath, number]>> {
  const grid = new Map<number, Array<[LanePath, number]>>();
  for (const lane of lanes) {
    for (let i = 0; i + 1 < lane.points.length; i++) {
      const [a, b] = [lane.points[i], lane.points[i + 1]];
      for (const gy of cellSpan(a[1], b[1], GRID)) {
        for (const gx of cellSpan(a[0], b[0], GRID)) {
          pushToCell(grid, packCellKey(gx, gy), [lane, i]);
        }
      }
    }
  }
  return grid;
}

/**
 * 地上の車道か（車線と横断歩道を作る対象）
 * @param edge エッジ
 * @returns 地上の車道なら true
 */
export function isGroundRoad(edge: MapEdge): boolean {
  return edge.kind === 'road' && edge.elevationMode === 'ground';
}

/**
 * 対象の道路エッジからアプローチと車線を収集する
 * @param nodes ノード
 * @param edges エッジ
 * @param paths 車線マップ
 * @param layout 道路のレイアウト
 * @param isTarget 車線を作るエッジか
 * @returns アプローチ配列
 */
export function collectApproaches(
  nodes: MapNode[],
  edges: MapEdge[],
  paths: Map<string, LanePath>,
  layout: RoadLayout = resolveRoadLayout(nodes, edges),
  isTarget: (edge: MapEdge) => boolean = isGroundRoad,
): Approach[] {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const approaches: Approach[] = [];
  for (const edge of edges) {
    if (!isTarget(edge)) continue;
    const le = layout.edges.get(edge.id);
    if (!le || polylineLength(le.base) < 1) continue;
    for (const ap of buildEdgeLanes(edge, le.base, layout.nodes, nodeMap)) {
      approaches.push(ap);
      for (const l of ap.lanes) paths.set(l.id, l);
    }
  }
  return approaches;
}

/** 候補の区間への射影の書き込み先（候補ごとに結果を作らず使い回す） */
const segmentHit: LaneProjection = { s: 0, dist: 0 };

/**
 * 格子セル内の候補からより近い車線を選ぶ
 * @param entries セル内の (車線, 区間番号) 配列
 * @param x X 座標
 * @param y Y 座標
 * @param heading 進行方向フィルタ
 * @param includeConnectors 接続路を含めるか
 * @param currentBest 現在の最良候補
 * @returns 更新後の最良候補
 */
function pickBetterHitInCell(
  entries: Array<[LanePath, number]>,
  x: number,
  y: number,
  heading: number | undefined,
  includeConnectors: boolean,
  currentBest: LaneHit | null,
): LaneHit | null {
  let best = currentBest;
  for (const entry of entries) {
    const lane = entry[0];
    const i = entry[1];
    if (lane.kind === 'connector' && !includeConnectors) continue;
    const a = lane.points[i];
    const b = lane.points[i + 1];
    if (heading !== undefined && Math.cos(Math.atan2(b[1] - a[1], b[0] - a[0]) - heading) <= 0) continue;
    projectOnSegment(lane, i, x, y, segmentHit);
    if (!best || segmentHit.dist < best.dist) best = { path: lane, s: segmentHit.s, dist: segmentHit.dist };
  }
  return best;
}

/**
 * 中心のマスからのずれで指定した範囲のマスから、最寄りの車線を探す
 * @param grid 空間格子
 * @param x X 座標
 * @param y Y 座標
 * @param square 調べるマス（中心のマスからのずれ）
 * @param heading 進行方向フィルタ
 * @param includeConnectors 接続路を含めるか
 * @returns 最良ヒット
 */
function searchGridSquare(
  grid: Map<number, Array<[LanePath, number]>>,
  x: number,
  y: number,
  square: ReadonlyArray<readonly [number, number]>,
  heading: number | undefined,
  includeConnectors: boolean,
): LaneHit | null {
  let best: LaneHit | null = null;
  const gx0 = Math.floor(x / GRID);
  const gy0 = Math.floor(y / GRID);
  for (const [dx, dy] of square) {
    const entries = grid.get(packCellKey(gx0 + dx, gy0 + dy));
    if (entries) best = pickBetterHitInCell(entries, x, y, heading, includeConnectors, best);
  }
  return best;
}

/**
 * 最寄りの車線の検索を作る
 * @param lanes 対象の車線・接続路
 * @returns 最寄りの車線の検索
 */
export function createNearestLane(lanes: LanePath[]): LaneNetwork['nearestLane'] {
  const grid = buildGrid(lanes);
  return (x, y, heading, includeConnectors = false) => {
    for (const square of SEARCH_SQUARES) {
      const hit = searchGridSquare(grid, x, y, square, heading, includeConnectors);
      if (hit) return hit;
    }
    return null;
  };
}

/**
 * 地上の道路の横断歩道を集める
 * @param nodes ノード
 * @param edges 地上の道路のエッジ
 * @returns 横断歩道
 */
function collectCrosswalks(nodes: MapNode[], edges: MapEdge[]): LaneNetwork['crosswalks'] {
  const layout = resolveRoadLayout(nodes, edges);
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const edgeMap = new Map(edges.map((e) => [e.id, e]));
  return [...layout.nodes].flatMap(([id, ln]) => {
    const node = nodeMap.get(id);
    if (!node) return [];
    return planGroundCrosswalks(ln, node, layout.edges, edgeMap).map((d) => ({
      x: d.x,
      y: d.y,
      angle: d.angle,
      width: d.width ?? 6,
      depth: CROSSWALK_DEPTH,
      isScramble: d.kind === 'scramble_crosswalk',
    }));
  });
}

/**
 * 車線ネットワークの構築
 * @param nodes ノード
 * @param edges エッジ（地上の車道だけを使う）
 * @returns 車線ネットワーク
 */
export function buildLaneNetwork(nodes: MapNode[], edges: MapEdge[]): LaneNetwork {
  const paths = new Map<string, LanePath>();
  const approaches = collectApproaches(nodes, edges, paths);
  for (const node of nodes) {
    const incoming = approaches.filter((a) => a.toNodeId === node.id);
    const outgoing = approaches.filter((a) => a.fromNodeId === node.id);
    connectNode(node.id, incoming, outgoing, paths);
  }

  // 横断歩道は描画と同じ配置（road_geometry_and_junction_spec.md §5）を使う
  const crosswalks = collectCrosswalks(nodes, edges.filter(isGroundRoad));
  const signalNodeIds = new Set(collectTrafficSignalJunctions(nodes, edges).map((s) => s.nodeId));
  return {
    paths,
    crosswalks,
    nodes: new Map(
      nodes.map((n) => [n.id, { x: n.x, y: n.y, hasTrafficLight: signalNodeIds.has(n.id), override: n.override }]),
    ),
    nearestLane: createNearestLane([...paths.values()]),
  };
}

export type LaneProject = Pick<MapProject, 'nodes' | 'edges'>;
const cache = new WeakMap<object, { nodes: MapNode[]; edges: MapEdge[]; net: LaneNetwork }>();

/**
 * プロジェクトの車線ネットワーク（キャッシュ付き。ノード・エッジの配列が差し替わったら作り直す）
 * @param project プロジェクト
 * @returns 車線ネットワーク
 */
export function getProjectLaneNetwork(project: LaneProject): LaneNetwork {
  const hit = cache.get(project);
  if (hit && hit.nodes === project.nodes && hit.edges === project.edges) return hit.net;
  const net = buildLaneNetwork(project.nodes, project.edges);
  cache.set(project, { nodes: project.nodes, edges: project.edges, net });
  return net;
}
