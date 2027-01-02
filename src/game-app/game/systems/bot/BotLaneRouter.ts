import { vectorLength } from '../../../../domain/math/scalar';
import { type LaneHit, type LaneNetwork, type LanePath, lanePointAt } from '../../../../domain/road/laneNetwork';
import type { PathPoint } from './BotPathfinder';

/** 開始・目標位置を車線グラフへ吸着する最大距離 [m] */
const MAX_START_SNAP_DIST = 14.0;
const MAX_GOAL_SNAP_DIST = 40.0;
/** 目標がこの距離以内で車線から離れているときだけ、ウェイポイント末尾に目標点を加える [m]（§14-3） */
const GOAL_APPEND_MAX_DIST = 18.0;
/** グラフ A* 探索で展開する最大車線ノード数（長距離のミッション目的地まで探索できる量。§14-3） */
const MAX_LANE_EXPANSIONS = 512;
/** 車線中心線上のサンプリング間隔 [m] */
const LANE_SAMPLE_STEP_METERS = 6.0;
/** 車体の向きと合わない開始車線（U ターンが必要）に加える経路コスト [m]（§14-3） */
const START_UTURN_PENALTY_METERS = 40.0;

/** 車線探索のオプション */
export interface LaneRouteOptions {
  /**
   * 交差点で車線に関係なく曲がれるようにする（同じ向きの隣の車線から出る右左折・直進の接続路も展開する）。
   * 目的地ミッションで、今いる車線から曲がれない方向が最短のときに大回りしないため（§17-1）。
   */
  freeTurns?: boolean;
}

/** 車線探索で使う矩形境界（プレイ可能境界から余白を差し引いた範囲。§15-1） */
export interface LaneBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/**
 * 点が矩形境界の内側にあるか判定する。
 * @param x X 座標
 * @param y Y 座標
 * @param b 矩形境界
 * @returns 内側なら true
 */
function isInsideBounds(x: number, y: number, b: LaneBounds): boolean {
  return x >= b.minX && x <= b.maxX && y >= b.minY && y <= b.maxY;
}

/**
 * 2D ユークリッド距離を返す。
 * @param ax 始点 X
 * @param ay 始点 Y
 * @param bx 終点 X
 * @param by 終点 Y
 * @returns 距離 [m]
 */
function dist2d(ax: number, ay: number, bx: number, by: number): number {
  return vectorLength(bx - ax, by - ay);
}

/**
 * 開始点からウェイポイント列をたどる折れ線の総延長を返す。
 * @param startX 開始 X 座標
 * @param startY 開始 Y 座標
 * @param points ウェイポイント列
 * @returns 総延長 [m]
 */
function polylineLength(startX: number, startY: number, points: PathPoint[]): number {
  let len = 0;
  let px = startX;
  let py = startY;
  for (const p of points) {
    len += dist2d(px, py, p.x, p.y);
    px = p.x;
    py = p.y;
  }
  return len;
}

/**
 * 1 本の車線経路の指定弧長区間をサンプリングして出力配列へ追加する。
 * @param out 出力先ウェイポイント配列
 * @param path 対象車線または接続路
 * @param startS 開始弧長 [m]
 * @param endS 終了弧長 [m]
 */
function appendLaneSamples(out: PathPoint[], path: LanePath, startS: number, endS: number): void {
  const clampedStart = Math.min(path.length, startS);
  const clampedEnd = Math.max(clampedStart, Math.min(path.length, endS));
  for (let s = clampedStart; s < clampedEnd; s += LANE_SAMPLE_STEP_METERS) {
    const pt = lanePointAt(path, s);
    out.push({ x: pt.x, y: pt.y });
  }
  const endPt = lanePointAt(path, clampedEnd);
  const prev = out[out.length - 1];
  if (!prev || dist2d(prev.x, prev.y, endPt.x, endPt.y) > 0.5) {
    out.push({ x: endPt.x, y: endPt.y });
  }
}

/**
 * 車線列と開始/終了弧長からウェイポイント列を生成する。
 * @param chain 探索で見つかった車線配列
 * @param startS 開始車線上の弧長 [m]
 * @param goalS 目標車線上の弧長 [m]
 * @param goalX 最終目標 X 座標
 * @param goalY 最終目標 Y 座標
 * @param appendGoal 末尾に最終目標点を加えるか（目標が車線から遠いときは車道上で止まる）
 * @returns 車線中心線に沿ったウェイポイント列
 */
function sampleLaneChain(
  chain: LanePath[],
  startS: number,
  goalS: number,
  goalX: number,
  goalY: number,
  appendGoal: boolean,
): PathPoint[] {
  const out: PathPoint[] = [];
  // 目標が同じ車線の後ろにあるときは、車線をたどらず目標点へ向かう
  const behind = chain.length === 1 && goalS < startS;
  for (const [i, p] of behind ? [] : chain.entries()) {
    const fromS = i === 0 ? startS + 2.0 : 0;
    const toS = i === chain.length - 1 ? goalS : p.length;
    appendLaneSamples(out, p, fromS, toS);
  }
  const last = out[out.length - 1];
  if (appendGoal && (!last || dist2d(last.x, last.y, goalX, goalY) > 1.0)) {
    out.push({ x: goalX, y: goalY });
  }
  return out;
}

/** 車線網の経路を番号で引けるようにした索引と、探索で使い回す作業領域（車線網は作成後に変わらないので、1 度だけ作る） */
interface LaneSearchGraph {
  readonly paths: readonly LanePath[];
  readonly indexOf: ReadonlyMap<string, number>;
  /** 番号ごとの、次に進める経路の番号（初めて使うときに作る） */
  readonly next: Array<readonly number[] | undefined>;
  /** 番号ごとの、隣の車線の行き先も含めた次の経路の番号（初めて使うときに作る。§17-1） */
  readonly freeTurnNext: Array<readonly number[] | undefined>;
  /** 番号ごとの経路の範囲 [minX, maxX, minY, maxY] */
  readonly extents: Float64Array;
  /** 番号ごとの終点 [x, y] */
  readonly ends: Float64Array;
  /** 番号ごとの最後に書いた探索の回数（今の回数と違えば gScore などは無効） */
  readonly visited: Uint32Array;
  /** 番号ごとの探索済みにした探索の回数 */
  readonly closed: Uint32Array;
  readonly gScore: Float64Array;
  readonly fScore: Float64Array;
  /** 番号ごとの 1 つ前の経路の番号（開始車線は -1） */
  readonly cameFrom: Int32Array;
  /** 候補の番号（加えた順） */
  readonly open: number[];
  /** 今の探索の回数 */
  generation: number;
}

const searchGraphs = new WeakMap<LaneNetwork, LaneSearchGraph>();

/** 車線 A* の 1 回の探索条件 */
interface LaneSearchState {
  graph: LaneSearchGraph;
  goalX: number;
  goalY: number;
  /** 境界（null なら制限なし） */
  bounds: LaneBounds | null;
  /** 到達とみなす車線の番号（目標車線。freeTurns なら同じ向きの隣の車線も含む。部分利用のため境界判定から除く） */
  goals: readonly number[];
}

/**
 * 経路ごとの範囲を求める。
 * @param paths 経路の一覧
 * @returns 番号ごとの [minX, maxX, minY, maxY]
 */
function computeLaneExtents(paths: readonly LanePath[]): Float64Array {
  const extents = new Float64Array(paths.length * 4);
  for (const [i, path] of paths.entries()) {
    const at = i * 4;
    extents.set([Infinity, -Infinity, Infinity, -Infinity], at);
    for (const [x, y] of path.points) {
      extents[at] = Math.min(extents[at], x);
      extents[at + 1] = Math.max(extents[at + 1], x);
      extents[at + 2] = Math.min(extents[at + 2], y);
      extents[at + 3] = Math.max(extents[at + 3], y);
    }
  }
  return extents;
}

/**
 * 車線網の索引を返す（車線網ごとに 1 度だけ作る）。
 * @param laneNetwork 車線ネットワーク
 * @returns 索引
 */
function searchGraphOf(laneNetwork: LaneNetwork): LaneSearchGraph {
  const known = searchGraphs.get(laneNetwork);
  if (known) return known;
  const paths = [...laneNetwork.paths.values()];
  const count = paths.length;
  const graph: LaneSearchGraph = {
    paths,
    indexOf: new Map(paths.map((path, i) => [path.id, i])),
    next: [],
    freeTurnNext: [],
    extents: computeLaneExtents(paths),
    ends: new Float64Array(paths.flatMap((path) => path.points[path.points.length - 1])),
    visited: new Uint32Array(count),
    closed: new Uint32Array(count),
    gScore: new Float64Array(count),
    fScore: new Float64Array(count),
    cameFrom: new Int32Array(count),
    open: [],
    generation: 0,
  };
  searchGraphs.set(laneNetwork, graph);
  return graph;
}

/**
 * 経路の全点が矩形境界の内側にあるか判定する。
 * @param graph 車線網の索引
 * @param index 経路の番号
 * @param b 矩形境界
 * @returns 全点が内側なら true
 */
function isLaneInsideBounds(graph: LaneSearchGraph, index: number, b: LaneBounds): boolean {
  const { extents } = graph;
  const at = index * 4;
  return isInsideBounds(extents[at], extents[at + 2], b) && isInsideBounds(extents[at + 1], extents[at + 3], b);
}

/**
 * 候補から推定総コストが最小の経路を取り出す（同じなら先に加えたほう）。
 * @param graph 車線網の索引
 * @returns 経路の番号（空なら -1）
 */
function popLowestScore(graph: LaneSearchGraph): number {
  const { open, fScore } = graph;
  if (open.length === 0) return -1;
  let best = 0;
  for (let i = 1; i < open.length; i++) {
    if (fScore[open[i]] < fScore[open[best]]) best = i;
  }
  const index = open[best];
  open.copyWithin(best, best + 1);
  open.length -= 1;
  return index;
}

/**
 * 開始経路〜到達経路の車線列を復元する。
 * @param graph 車線網の索引
 * @param end 到達経路の番号
 * @returns 順序通りの車線配列
 */
function reconstructLaneChain(graph: LaneSearchGraph, end: number): LanePath[] {
  const chain: LanePath[] = [];
  for (let i = end; i >= 0; i = graph.cameFrom[i]) chain.push(graph.paths[i]);
  return chain.reverse();
}

/**
 * 経路を、より短い道のりで候補に加える。
 * @param state 探索条件
 * @param index 経路の番号
 * @param from 1 つ前の経路の番号（開始車線は -1）
 * @param g 開始車線からの道のり [m]
 */
function openLane(state: LaneSearchState, index: number, from: number, g: number): void {
  const { graph, goalX, goalY } = state;
  if (graph.visited[index] !== graph.generation) {
    graph.visited[index] = graph.generation;
    graph.open.push(index);
  }
  graph.cameFrom[index] = from;
  graph.gScore[index] = g;
  graph.fScore[index] = g + dist2d(graph.ends[index * 2], graph.ends[index * 2 + 1], goalX, goalY);
}

/**
 * 隣接車線候補の評価・スコア更新を行う。
 * @param state 探索条件
 * @param curr 現在の経路の番号
 * @param next 隣接経路の番号
 */
function relaxLaneNeighbor(state: LaneSearchState, curr: number, next: number): void {
  const { graph, bounds } = state;
  if (graph.closed[next] === graph.generation) return;
  if (bounds && !state.goals.includes(next) && !isLaneInsideBounds(graph, next, bounds)) return;
  const g = graph.gScore[curr] + graph.paths[next].length;
  if (graph.visited[next] === graph.generation && g >= graph.gScore[next]) return;
  openLane(state, next, curr, g);
}

/**
 * 同じエッジ・同じ向きの車線（自身を含む左右の並び）を列挙する。
 * @param laneNetwork 車線ネットワーク
 * @param lane 基準の車線
 * @returns 同じ向きの車線
 */
function collectSiblingLanes(laneNetwork: LaneNetwork, lane: LanePath): LanePath[] {
  const out: LanePath[] = [lane];
  for (const dir of ['leftId', 'rightId'] as const) {
    for (let id = lane[dir]; id;) {
      const p = laneNetwork.paths.get(id);
      if (!p) break;
      out.push(p);
      id = p[dir];
    }
  }
  return out;
}

/**
 * 経路 ID を番号に直す（車線網に無い ID は除く）。
 * @param graph 車線網の索引
 * @param ids 経路 ID
 * @returns 経路の番号
 */
function toIndices(graph: LaneSearchGraph, ids: Iterable<string>): number[] {
  const out: number[] = [];
  for (const id of ids) {
    const index = graph.indexOf.get(id);
    if (index !== undefined) out.push(index);
  }
  return out;
}

/**
 * 次に進める経路の番号を返す。freeTurns なら同じ向きの隣の車線の行き先も含める（§17-1）。
 * @param q 探索条件（車線ネットワーク・freeTurns）
 * @param graph 車線網の索引
 * @param curr 現在の経路の番号
 * @returns 次に進める経路の番号
 */
function nextLaneIndices(q: LaneRouteQuery, graph: LaneSearchGraph, curr: number): readonly number[] {
  const cache = q.freeTurns ? graph.freeTurnNext : graph.next;
  const cached = cache[curr];
  if (cached) return cached;
  const path = graph.paths[curr];
  const lanes = q.freeTurns ? collectSiblingLanes(q.laneNetwork, path) : [path];
  const next = toIndices(graph, new Set(lanes.flatMap((lane) => lane.next)));
  cache[curr] = next;
  return next;
}

/**
 * 開始車線から目標車線までの A* 探索ループを実行する。
 * freeTurns なら、目標車線と同じ向きの隣の車線に着いても到達とみなす（右左折の接続路は端の車線にしかつながらないため。§17-1）。
 * @param q 探索条件（車線ネットワーク・目標座標・境界・freeTurns）
 * @param startPath 開始車線
 * @param goalPath 目標車線
 * @returns 探索で見つかった車線列（未到達時は null）
 */
function runLaneAStar(q: LaneRouteQuery, startPath: LanePath, goalPath: LanePath): LanePath[] | null {
  const { laneNetwork, goalX, goalY, bounds, freeTurns } = q;
  const graph = searchGraphOf(laneNetwork);
  const start = graph.indexOf.get(startPath.id);
  if (start === undefined) return null;
  const goalLanes = freeTurns ? collectSiblingLanes(laneNetwork, goalPath) : [goalPath];
  const goals = toIndices(
    graph,
    goalLanes.map((lane) => lane.id),
  );
  const state: LaneSearchState = { graph, goalX, goalY, bounds, goals };
  graph.generation += 1;
  graph.open.length = 0;
  // 開始車線の残りの長さは全候補に共通なので、比較には含めない
  openLane(state, start, -1, 0);

  for (let iter = 0; iter < MAX_LANE_EXPANSIONS; iter++) {
    const curr = popLowestScore(graph);
    if (curr < 0) return null;
    if (goals.includes(curr)) return reconstructLaneChain(graph, curr);
    graph.closed[curr] = graph.generation;
    for (const next of nextLaneIndices(q, graph, curr)) relaxLaneNeighbor(state, curr, next);
  }
  return null;
}

/**
 * 開始位置の車線吸着候補を、車体の向き → 目標方向 → 向きなしの順で重複なく列挙する（§14-3）。
 * 道路と直交する向き（スピン・切り返し中）でも、目標へ進める向きの車線から探索できるようにするため。
 * @param laneNetwork 車線ネットワーク
 * @param x 開始 X 座標
 * @param y 開始 Y 座標
 * @param heading 車体の向き [rad]
 * @param goalX 目標 X 座標
 * @param goalY 目標 Y 座標
 * @returns 吸着距離以内の候補（優先順）
 */
function collectStartLaneCandidates(
  laneNetwork: LaneNetwork,
  x: number,
  y: number,
  heading: number,
  goalX: number,
  goalY: number,
): LaneHit[] {
  const headings: Array<number | undefined> = [heading, Math.atan2(goalY - y, goalX - x), undefined];
  const out: LaneHit[] = [];
  for (const h of headings) {
    const hit = laneNetwork.nearestLane(x, y, h, true);
    if (hit && hit.dist <= MAX_START_SNAP_DIST && !out.some((o) => o.path.id === hit.path.id)) out.push(hit);
  }
  return out;
}

/** 経路候補の評価に共通する探索条件 */
interface LaneRouteQuery {
  laneNetwork: LaneNetwork;
  startX: number;
  startY: number;
  goalX: number;
  goalY: number;
  /** 車体の向きで吸着した車線 ID */
  headingLaneId: string | undefined;
  /** 経路が収まるべき矩形境界（null なら制限なし。§15-1） */
  bounds: LaneBounds | null;
  /** 交差点で車線に関係なく曲がれるか（§17-1） */
  freeTurns: boolean;
}

/**
 * 開始・目標車線の 1 組について経路とコスト（総延長＋向き不一致の U ターン加算）を求める。
 * 境界外のウェイポイントを 1 点でも含む経路は棄却する（§15-1）。
 * @param q 探索条件
 * @param startHit 開始車線の吸着結果
 * @param goalHit 目標車線の吸着結果
 * @returns 経路とコスト（到達不能・境界外を通る場合は null）
 */
function evaluateRoute(
  q: LaneRouteQuery,
  startHit: LaneHit,
  goalHit: LaneHit,
): { route: PathPoint[]; cost: number } | null {
  const route = routeFromStartLane(q, startHit, goalHit);
  if (!route) return null;
  const bounds = q.bounds;
  if (bounds && route.some((wp) => !isInsideBounds(wp.x, wp.y, bounds))) return null;
  const penalty = startHit.path.id === q.headingLaneId ? 0 : START_UTURN_PENALTY_METERS;
  return { route, cost: polylineLength(q.startX, q.startY, route) + penalty };
}

/**
 * 目標位置の車線吸着候補を、開始→目標の進行方向 → 向きなしの順で重複なく列挙し、それぞれの反対向きの最寄り車線も加える（§14-3・§17-9）。
 * 向きなしの吸着では対向車線を拾い、U ターンできない道路で探索が失敗するのを防ぐため。
 * 反対向きの車線を加えるのは、最寄りの車線の流れが目標と逆側から来る場合に、その車線へ上流から入るための街区 1 周を避けるため。
 * @param laneNetwork 車線ネットワーク
 * @param startX 開始 X 座標
 * @param startY 開始 Y 座標
 * @param goalX 目標 X 座標
 * @param goalY 目標 Y 座標
 * @returns 吸着距離以内の候補（優先順）
 */
function collectGoalLaneCandidates(
  laneNetwork: LaneNetwork,
  startX: number,
  startY: number,
  goalX: number,
  goalY: number,
): LaneHit[] {
  const out: LaneHit[] = [];
  /**
   * 吸着距離以内で未登録の候補を加える
   * @param hit 吸着結果
   */
  const add = (hit: LaneHit | null): void => {
    if (hit && hit.dist <= MAX_GOAL_SNAP_DIST && !out.some((o) => o.path.id === hit.path.id)) out.push(hit);
  };
  for (const h of [Math.atan2(goalY - startY, goalX - startX), undefined]) {
    add(laneNetwork.nearestLane(goalX, goalY, h, true));
  }
  for (const hit of [...out]) {
    add(laneNetwork.nearestLane(goalX, goalY, lanePointAt(hit.path, hit.s).heading + Math.PI, true));
  }
  return out;
}

/**
 * 1 つの開始車線候補から目標車線までのウェイポイント列を求める。
 * @param q 探索条件（車線ネットワーク・目標座標・境界・freeTurns）
 * @param startHit 開始車線の吸着結果
 * @param goalHit 目標車線の吸着結果
 * @returns ウェイポイント列（到達不能なら null）
 */
function routeFromStartLane(q: LaneRouteQuery, startHit: LaneHit, goalHit: LaneHit): PathPoint[] | null {
  const chain = runLaneAStar(q, startHit.path, goalHit.path);
  if (!chain) return null;
  return sampleLaneChain(chain, startHit.s, goalHit.s, q.goalX, q.goalY, goalHit.dist <= GOAL_APPEND_MAX_DIST);
}

/**
 * `LaneNetwork` グラフ上で開始車線から目標車線までの経路を A* 探索し、車線中心線上のウェイポイント列を返す。
 * 開始・目標の吸着候補の組み合わせのうち、総延長（向きと合わない開始車線は U ターン分を加算）が最小の経路を選ぶ。
 * 開始・目標が車道から離れすぎている場合や到達不能な場合は null を返す。目標が車線から 18m 超離れているときは車道上の最寄り点で終わる。
 * @param laneNetwork 車線ネットワーク
 * @param startX 開始 X 座標
 * @param startY 開始 Y 座標
 * @param startHeading 開始時の車体向き [rad]
 * @param goalX 目標 X 座標
 * @param goalY 目標 Y 座標
 * @param bounds 経路が収まるべき矩形境界（省略時は制限なし。境界外の点を含む経路は返さない。§15-1）
 * @param options 探索オプション（freeTurns: 交差点で車線に関係なく曲がる。§17-1）
 * @returns 車線中心線に沿ったウェイポイント列（探索不可時は null）
 */
export function findLaneGraphPath(
  laneNetwork: LaneNetwork,
  startX: number,
  startY: number,
  startHeading: number,
  goalX: number,
  goalY: number,
  bounds: LaneBounds | null = null,
  options: LaneRouteOptions = {},
): PathPoint[] | null {
  const goalHits = collectGoalLaneCandidates(laneNetwork, startX, startY, goalX, goalY);
  const startHits = collectStartLaneCandidates(laneNetwork, startX, startY, startHeading, goalX, goalY);
  const headingLaneId = laneNetwork.nearestLane(startX, startY, startHeading, true)?.path.id;
  const q: LaneRouteQuery = {
    laneNetwork,
    startX,
    startY,
    goalX,
    goalY,
    headingLaneId,
    bounds,
    freeTurns: options.freeTurns === true,
  };
  let best: { route: PathPoint[]; cost: number } | null = null;
  for (const goalHit of goalHits) {
    for (const startHit of startHits) {
      const cand = evaluateRoute(q, startHit, goalHit);
      if (cand && (!best || cand.cost < best.cost)) best = cand;
    }
  }
  return best ? best.route : null;
}
