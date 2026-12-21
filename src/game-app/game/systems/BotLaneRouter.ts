import { type LaneHit, type LaneNetwork, type LanePath, lanePointAt } from '../../../domain/road/laneNetwork';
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
 * 車線の全点が矩形境界の内側にあるか判定する。
 * @param path 車線
 * @param b 矩形境界
 * @returns 全点が内側なら true
 */
function isLaneInsideBounds(path: LanePath, b: LaneBounds): boolean {
  return path.points.every(([x, y]) => isInsideBounds(x, y, b));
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
  return Math.hypot(bx - ax, by - ay);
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
 * 車線経路の終点座標を取得する。
 * @param path 対象車線または接続路
 * @returns 終点座標
 */
function pathEndPoint(path: LanePath): { x: number; y: number } {
  const last = path.points[path.points.length - 1];
  return { x: last[0], y: last[1] };
}

/**
 * オープンセットから fScore 最小の経路 ID を取り出す。
 * @param open 候補経路 ID の集合
 * @param fScore 各経路 ID の推定総コストマップ
 * @returns 最小コストの経路 ID（空なら null）
 */
function popLowestScore(open: Set<string>, fScore: Map<string, number>): string | null {
  let bestId: string | null = null;
  let bestF = Infinity;
  for (const id of open) {
    const f = fScore.get(id) ?? Infinity;
    if (f < bestF) {
      bestF = f;
      bestId = id;
    }
  }
  if (bestId !== null) open.delete(bestId);
  return bestId;
}

/**
 * 親マップから開始経路〜到達経路の車線列を復元する。
 * @param laneNetwork 車線ネットワーク
 * @param cameFrom 親経路 ID マップ
 * @param endId 到達経路 ID
 * @returns 順序通りの車線配列
 */
function reconstructLaneChain(laneNetwork: LaneNetwork, cameFrom: Map<string, string>, endId: string): LanePath[] {
  const chain: LanePath[] = [];
  let curr: string | undefined = endId;
  for (let guard = 0; guard <= MAX_LANE_EXPANSIONS && curr !== undefined; guard++) {
    const p = laneNetwork.paths.get(curr);
    if (!p) break;
    chain.push(p);
    curr = cameFrom.get(curr);
  }
  return chain.reverse();
}

/**
 * 1 本の車線経路の指定弧長区間をサンプリングして出力配列へ追加する。
 * @param out 出力先ウェイポイント配列
 * @param path 対象車線または接続路
 * @param startS 開始弧長 [m]
 * @param endS 終了弧長 [m]
 */
function appendLaneSamples(out: PathPoint[], path: LanePath, startS: number, endS: number): void {
  const clampedStart = Math.max(0, Math.min(path.length, startS));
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
  appendGoal = true,
): PathPoint[] {
  const out: PathPoint[] = [];
  for (let i = 0; i < chain.length; i++) {
    const p = chain[i];
    const fromS = i === 0 ? Math.min(p.length, startS + 2.0) : 0;
    const toS = i === chain.length - 1 ? goalS : p.length;
    if (i === 0 && i === chain.length - 1 && goalS < startS) continue;
    appendLaneSamples(out, p, fromS, toS);
  }
  const last = out[out.length - 1];
  if (appendGoal && (!last || dist2d(last.x, last.y, goalX, goalY) > 1.0)) {
    out.push({ x: goalX, y: goalY });
  }
  return out;
}

/** 車線 A* 探索で共有する状態オブジェクト */
interface LaneSearchState {
  laneNetwork: LaneNetwork;
  goalX: number;
  goalY: number;
  open: Set<string>;
  closed: Set<string>;
  cameFrom: Map<string, string>;
  gScore: Map<string, number>;
  fScore: Map<string, number>;
  /** 目標車線 ID（部分利用のため境界判定から除く） */
  goalPathId: string;
  /** 境界（null なら制限なし） */
  bounds: LaneBounds | null;
  /** 交差点で車線に関係なく曲がれるか（§17-1） */
  freeTurns: boolean;
  /** 到達とみなす車線 ID（目標車線。freeTurns なら同じ向きの隣の車線も含む） */
  goalIds: Set<string>;
}

/**
 * 隣接車線候補の評価・スコア更新を行う。
 * @param state 探索状態
 * @param currId 現在経路 ID
 * @param nextId 隣接経路 ID
 */
function relaxLaneNeighbor(state: LaneSearchState, currId: string, nextId: string): void {
  if (state.closed.has(nextId)) return;
  const nextPath = state.laneNetwork.paths.get(nextId);
  if (!nextPath) return;
  if (state.bounds && !state.goalIds.has(nextId) && !isLaneInsideBounds(nextPath, state.bounds)) return;
  const tentativeG = (state.gScore.get(currId) ?? Infinity) + nextPath.length;
  if (tentativeG >= (state.gScore.get(nextId) ?? Infinity)) return;
  state.cameFrom.set(nextId, currId);
  state.gScore.set(nextId, tentativeG);
  const endPt = pathEndPoint(nextPath);
  state.fScore.set(nextId, tentativeG + dist2d(endPt.x, endPt.y, state.goalX, state.goalY));
  state.open.add(nextId);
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
    let id = lane[dir];
    for (let guard = 0; id && guard < 8; guard++) {
      const p = laneNetwork.paths.get(id);
      if (!p) break;
      out.push(p);
      id = p[dir];
    }
  }
  return out;
}

/**
 * 到達とみなす車線 ID を返す。freeTurns なら目標車線と同じ向きの隣の車線も含める（右左折の接続路は端の車線にしかつながらないため。§17-1）。
 * @param laneNetwork 車線ネットワーク
 * @param goalPathId 目標車線 ID
 * @param freeTurns 交差点で車線に関係なく曲がれるか
 * @returns 到達とみなす車線 ID
 */
function collectGoalIds(laneNetwork: LaneNetwork, goalPathId: string, freeTurns: boolean): Set<string> {
  const goal = laneNetwork.paths.get(goalPathId);
  if (!freeTurns || !goal || goal.kind !== 'lane') return new Set([goalPathId]);
  return new Set(collectSiblingLanes(laneNetwork, goal).map((p) => p.id));
}

/**
 * 指定車線から次に進める経路 ID を返す。freeTurns なら同じ向きの隣の車線の行き先も含める（§17-1）。
 * @param state 探索状態
 * @param currPath 現在の経路
 * @returns 次に進める経路 ID
 */
function nextPathIds(state: LaneSearchState, currPath: LanePath): string[] {
  if (!state.freeTurns || currPath.kind !== 'lane') return currPath.next;
  const ids = new Set<string>();
  for (const lane of collectSiblingLanes(state.laneNetwork, currPath)) {
    for (const id of lane.next) ids.add(id);
  }
  return [...ids];
}

/**
 * 指定車線の隣接車線すべてについてスコア評価と更新を行う。
 * @param state 探索状態
 * @param currId 現在経路 ID
 */
function expandLaneNeighbors(state: LaneSearchState, currId: string): void {
  const currPath = state.laneNetwork.paths.get(currId);
  if (!currPath) return;
  for (const nextId of nextPathIds(state, currPath)) {
    relaxLaneNeighbor(state, currId, nextId);
  }
}

/**
 * 開始車線から目標車線までの A* 探索ループを実行する。
 * @param laneNetwork 車線ネットワーク
 * @param startPathId 開始車線 ID
 * @param startS 開始車線上の弧長 [m]
 * @param goalPathId 目標車線 ID
 * @param goalX 目標 X 座標
 * @param goalY 目標 Y 座標
 * @param bounds 境界外の点を含む車線を展開しない矩形境界（null なら制限なし）
 * @param freeTurns 交差点で車線に関係なく曲がれるか（§17-1）
 * @returns 探索で見つかった車線列（未到達時は null）
 */
function runLaneAStar(
  laneNetwork: LaneNetwork,
  startPathId: string,
  startS: number,
  goalPathId: string,
  goalX: number,
  goalY: number,
  bounds: LaneBounds | null,
  freeTurns: boolean,
): LanePath[] | null {
  const startPath = laneNetwork.paths.get(startPathId);
  if (!startPath) return null;
  const startRem = Math.max(0, startPath.length - startS);
  const startEnd = pathEndPoint(startPath);
  const state: LaneSearchState = {
    laneNetwork,
    goalX,
    goalY,
    open: new Set<string>([startPathId]),
    closed: new Set<string>(),
    cameFrom: new Map<string, string>(),
    gScore: new Map<string, number>([[startPathId, startRem]]),
    fScore: new Map<string, number>([[startPathId, startRem + dist2d(startEnd.x, startEnd.y, goalX, goalY)]]),
    goalPathId,
    bounds,
    freeTurns,
    goalIds: collectGoalIds(laneNetwork, goalPathId, freeTurns),
  };

  for (let iter = 0; iter < MAX_LANE_EXPANSIONS && state.open.size > 0; iter++) {
    const currId = popLowestScore(state.open, state.fScore);
    if (!currId) break;
    if (state.goalIds.has(currId)) {
      const chain = reconstructLaneChain(laneNetwork, state.cameFrom, currId);
      return chain.length > 0 ? chain : null;
    }
    state.closed.add(currId);
    expandLaneNeighbors(state, currId);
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
  const { laneNetwork, goalX, goalY, bounds } = q;
  const appendGoal = goalHit.dist <= GOAL_APPEND_MAX_DIST;
  if (startHit.path.id === goalHit.path.id && goalHit.s >= startHit.s) {
    return sampleLaneChain([startHit.path], startHit.s, goalHit.s, goalX, goalY, appendGoal);
  }
  const chain = runLaneAStar(
    laneNetwork,
    startHit.path.id,
    startHit.s,
    goalHit.path.id,
    goalX,
    goalY,
    bounds,
    q.freeTurns,
  );
  return chain ? sampleLaneChain(chain, startHit.s, goalHit.s, goalX, goalY, appendGoal) : null;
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
  if (goalHits.length === 0) return null;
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
