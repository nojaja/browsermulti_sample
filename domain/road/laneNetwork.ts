import type { MapEdge, MapNode, MapProject } from '../schema/mapSchema';
import { offsetPolyline, polylineLength, type Vec2 } from './centerline';
import { laneCenters } from './roadLanes';
import { type LayoutNode, resolveRoadLayout } from './roadLayout';
import { buildRoadNetworkGeometry } from './roadNetwork';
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
  for (let i = 1; i < pts.length; i++) out.push(out[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return out;
}

/**
 * 経路上の弧長 s の位置と向き（範囲外は端に留める）
 * @param path 経路
 * @param s 弧長
 * @returns 位置と向き [rad]
 */
export function lanePointAt(path: Pick<LanePath, 'points' | 'cum' | 'length'>, s: number): { x: number; y: number; heading: number } {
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

/**
 * 経路上の最寄り点
 * @param path 経路
 * @param x ワールド X
 * @param y ワールド Y
 * @returns 弧長と距離
 */
export function projectOnLane(path: LanePath, x: number, y: number): { s: number; dist: number } {
  // 区間ごとの結果オブジェクト・分割代入配列を作らずに最寄り区間を求める（毎フレーム全車両から呼ばれるホットパス）
  const pts = path.points;
  let bestS = 0;
  let bestDist = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len2 = dx * dx + dy * dy;
    const t = len2 > 0 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / len2)) : 0;
    const dist = Math.hypot(x - (a[0] + dx * t), y - (a[1] + dy * t));
    if (dist < bestDist) {
      bestDist = dist;
      bestS = path.cum[i] + t * Math.sqrt(len2);
    }
  }
  return { s: bestS, dist: bestDist };
}

/**
 * 区間 i への射影
 * @param path 経路
 * @param i 区間番号
 * @param x ワールド X
 * @param y ワールド Y
 * @returns 弧長と距離
 */
function projectOnSegment(path: LanePath, i: number, x: number, y: number): { s: number; dist: number } {
  const a = path.points[i];
  const b = path.points[i + 1];
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  const t = len2 > 0 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / len2)) : 0;
  return { s: path.cum[i] + t * Math.sqrt(len2), dist: Math.hypot(x - (a[0] + dx * t), y - (a[1] + dy * t)) };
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
  out[0] = p0;
  out[out.length - 1] = p3;
  return out;
}

/** エッジ 1 方向の車線群 */
interface Approach {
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
function stopLineS(lane: LanePath, ln: LayoutNode | undefined, node: MapNode | undefined, edgeId: string, edgeBaseLength: number): number | null {
  if (!ln || !node || node.override === 'no_crosswalk') return null;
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
  const centers = laneCenters(edge.roadProfile);
  const baseLength = polylineLength(base);
  const out: Approach[] = [];
  let directions: Array<readonly [Vec2[], string, string]>;
  if (edge.roadProfile === 'R1_1L') {
    directions =
      edge.onewayDirection === 'backward'
        ? [[[...base].reverse(), edge.to, edge.from]]
        : [[base, edge.from, edge.to]];
  } else {
    directions = [
      [base, edge.from, edge.to],
      [[...base].reverse(), edge.to, edge.from],
    ];
  }
  for (const [pts, from, to] of directions) {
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
        offsetPolyline(pts as Vec2[], -c),
      ),
    );
    lanes.forEach((l, i) => {
      l.leftId = lanes[i - 1]?.id ?? null;
      l.rightId = lanes[i + 1]?.id ?? null;
      l.stopS = stopLineS(l, layoutNodes.get(to), nodeMap.get(to), edge.id, baseLength);
    });
    out.push({ edge, fromNodeId: from, toNodeId: to, lanes });
  }
  return out;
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
  if (turn === 'straight' || degree2) return Array.from({ length: nIn }, (_, i): [number, number] => [i, Math.min(i, nOut - 1)]);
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
function connectLanePair(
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
 * 流入アプローチと流出アプローチを接続する
 * @param nodeId ノード ID
 * @param inc 流入アプローチ
 * @param out 流出アプローチ
 * @param isDeadEnd 行き止まり折り返しか
 * @param degree2 流出先が 2 方向か
 * @param paths 追加先
 */
function connectApproachPair(
  nodeId: string,
  inc: Approach,
  out: Approach,
  isDeadEnd: boolean,
  degree2: boolean,
  paths: Map<string, LanePath>,
): void {
  if (out.edge.id === inc.edge.id && !isDeadEnd) return;
  const tin = endTangent(inc.lanes[0].points, true);
  const tout = endTangent(out.lanes[0].points, false);
  const delta = wrap(Math.atan2(tout[1], tout[0]) - Math.atan2(tin[1], tin[0]));
  const turn: LaneTurn = isDeadEnd ? 'uturn' : classifyTurn(delta);
  if (!isDeadEnd && Math.abs(delta) > MAX_TURN) return;
  for (const [i, j] of laneMapping(turn, inc.lanes.length, out.lanes.length, degree2 && !isDeadEnd)) {
    connectLanePair(nodeId, inc.lanes[i], out.lanes[j], turn, j, paths);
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
  }
}

/**
 * 最寄り車線検索の空間格子
 * @param lanes 車線・接続路
 * @returns 格子 → (車線, 区間番号)
 */
function buildGrid(lanes: LanePath[]): Map<string, Array<[LanePath, number]>> {
  const grid = new Map<string, Array<[LanePath, number]>>();
  for (const lane of lanes) {
    for (let i = 0; i + 1 < lane.points.length; i++) {
      const [a, b] = [lane.points[i], lane.points[i + 1]];
      for (let gy = Math.floor(Math.min(a[1], b[1]) / GRID); gy <= Math.floor(Math.max(a[1], b[1]) / GRID); gy++) {
        for (let gx = Math.floor(Math.min(a[0], b[0]) / GRID); gx <= Math.floor(Math.max(a[0], b[0]) / GRID); gx++) {
          const key = `${gx},${gy}`;
          const list = grid.get(key) ?? [];
          list.push([lane, i]);
          grid.set(key, list);
        }
      }
    }
  }
  return grid;
}

/**
 * 全地上道路エッジからアプローチと車線を収集する
 * @param nodes ノード
 * @param edges エッジ
 * @param paths 車線マップ
 * @returns アプローチ配列
 */
function collectApproaches(nodes: MapNode[], edges: MapEdge[], paths: Map<string, LanePath>): Approach[] {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const layout = resolveRoadLayout(nodes, edges);
  const approaches: Approach[] = [];
  for (const edge of edges) {
    if (edge.kind !== 'road' || edge.elevationMode !== 'ground') continue;
    const le = layout.edges.get(edge.id);
    if (!le || polylineLength(le.base) < 1) continue;
    for (const ap of buildEdgeLanes(edge, le.base, layout.nodes, nodeMap)) {
      approaches.push(ap);
      for (const l of ap.lanes) paths.set(l.id, l);
    }
  }
  return approaches;
}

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
  for (const [lane, i] of entries) {
    if (lane.kind === 'connector' && !includeConnectors) continue;
    const [a, b] = [lane.points[i], lane.points[i + 1]];
    if (heading !== undefined && Math.cos(Math.atan2(b[1] - a[1], b[0] - a[0]) - heading) <= 0) continue;
    const hit = projectOnSegment(lane, i, x, y);
    if (!best || hit.dist < best.dist) best = { path: lane, s: hit.s, dist: hit.dist };
  }
  return best;
}

/**
 * 指定半径の格子リング内から最寄り車線を探索する
 * @param grid 空間格子
 * @param x X 座標
 * @param y Y 座標
 * @param r 格子半径
 * @param heading 進行方向フィルタ
 * @param includeConnectors 接続路を含めるか
 * @returns 最良ヒット
 */
function searchGridRing(
  grid: Map<string, Array<[LanePath, number]>>,
  x: number,
  y: number,
  r: number,
  heading: number | undefined,
  includeConnectors: boolean,
): LaneHit | null {
  let best: LaneHit | null = null;
  const gx0 = Math.floor(x / GRID);
  const gy0 = Math.floor(y / GRID);
  for (let gy = gy0 - r; gy <= gy0 + r; gy++) {
    for (let gx = gx0 - r; gx <= gx0 + r; gx++) {
      const entries = grid.get(`${gx},${gy}`);
      if (entries) {
        best = pickBetterHitInCell(entries, x, y, heading, includeConnectors, best);
      }
    }
  }
  return best;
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
    if (incoming.length > 0 && outgoing.length > 0) connectNode(node.id, incoming, outgoing, paths);
  }

  const grid = buildGrid([...paths.values()]);
  // 横断歩道は描画と同じ配置（road_geometry_and_junction_spec.md §5）を使う
  const crosswalks = buildRoadNetworkGeometry(
    nodes,
    edges.filter((e) => e.kind === 'road' && e.elevationMode === 'ground'),
  ).layer3DecalPlacements
    .filter((d) => d.kind === 'crosswalk' || d.kind === 'scramble_crosswalk')
    .map((d) => ({
      x: d.x,
      y: d.y,
      angle: d.angle,
      width: d.width ?? 6,
      depth: CROSSWALK_DEPTH,
      isScramble: d.kind === 'scramble_crosswalk',
    }));
  const signalNodeIds = new Set(collectTrafficSignalJunctions(nodes, edges).map((s) => s.nodeId));
  return {
    paths,
    crosswalks,
    nodes: new Map(
      nodes.map((n) => [n.id, { x: n.x, y: n.y, hasTrafficLight: signalNodeIds.has(n.id), override: n.override }]),
    ),
    /**
     * 指定座標から最寄りの車線を返す
     * @param x X 座標
     * @param y Y 座標
     * @param heading 進行方向フィルタ
     * @param includeConnectors 接続路を含めるか
     * @returns 最寄り車線ヒット
     */
    nearestLane(x: number, y: number, heading?: number, includeConnectors = false): LaneHit | null {
      let best: LaneHit | null = null;
      for (let r = 0; r <= 3 && !best; r++) {
        best = searchGridRing(grid, x, y, r, heading, includeConnectors);
      }
      return best;
    },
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
