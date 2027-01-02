import { TileType } from '../../../../map/MapData';
import { VEHICLES } from '../../constants';
import type { VehicleActor } from '../../VehicleActor';
import type { IWorldState } from '../../WorldTypes';
import { isAboveStreet } from '../vehicle/VehicleLevels';

/** {@link BotPathfinder} がワールドに求めるもの（直接使う項目） */
export type BotPathfinderWorld = Pick<
  IWorldState,
  'getGroundElevationAt' | 'getTileAtWorld' | 'isPointBlocked' | 'map' | 'vehicles'
>;

export const PATHFIND_CELL_SIZE = 2.0;
export const PATHFIND_MAX_TARGET_DIST = 60.0;
const PATHFIND_MARGIN_METERS = 36.0;
const PATHFIND_MAX_ITERATIONS = 900;
const LOS_STEP_METERS = 0.65;
const HEURISTIC_TIE_BREAK = 1.001;

/** 隣のセルへの X の差（上下左右、斜めの順） */
const STEP_DX = Int8Array.of(1, -1, 0, 0, 1, 1, -1, -1);
/** 隣のセルへの Y の差 */
const STEP_DY = Int8Array.of(0, 0, 1, -1, 1, -1, 1, -1);
/** 隣のセルまでの距離 [セル] */
const STEP_COST = Float64Array.of(1, 1, 1, 1, Math.SQRT2, Math.SQRT2, Math.SQRT2, Math.SQRT2);
// 開始セルに加え、展開する各セルから最大8件を登録する。
const MAX_OPEN_ENTRIES = 1 + PATHFIND_MAX_ITERATIONS * STEP_COST.length;
const MAX_HEAP_DEPTH = Math.ceil(Math.log2(MAX_OPEN_ENTRIES));

export interface PathPoint {
  x: number;
  y: number;
}

export interface PathfinderOptions {
  clearanceRadius: number;
  currentZ?: number;
  excludeVehicleId?: string | null;
  preferRoad?: boolean;
  /** 探索範囲と目標座標を収めるプレイ可能境界（省略時はマップ全体。§16-3） */
  playableBounds?: { minX: number; maxX: number; minY: number; maxY: number } | null;
}

interface GridBounds {
  minCx: number;
  minCy: number;
  cols: number;
  rows: number;
}

interface VehicleObstacleProxy {
  x: number;
  y: number;
  cosNeg: number;
  sinNeg: number;
  halfL: number;
  halfW: number;
  boundRadius: number;
}

interface AStarSearchContext {
  bounds: GridBounds;
  startIdx: number;
  goalIdx: number;
  options: PathfinderOptions;
  vehicles: VehicleObstacleProxy[];
  gen: number;
  blockedCache: Int8Array;
  blockedGen: Uint32Array;
  elevCache: Float32Array;
  elevGen: Uint32Array;
  gScore: Float32Array;
  gScoreGen: Uint32Array;
  cameFrom: Int32Array;
  closedGen: Uint32Array;
  heap: MinScoreHeap;
}

/**
 * A* のオープンリスト用最小ヒープ。
 * グリッドインデックスと推定総コスト(fScore)のペアを O(log N) で管理する。
 * 容量は A* 1 回の探索で登録され得る上限件数までに制限する。
 */
export class MinScoreHeap {
  private indices = new Int32Array(256);
  private scores = new Float64Array(256);
  private size = 0;

  /**
   * ヒープが空かどうかを返す。
   * @returns 空の場合は true
   */
  get isEmpty(): boolean {
    return this.size === 0;
  }

  /**
   * ヒープを空にリセットする（内部 TypedArray バッファは再利用する）。
   */
  clear(): void {
    this.size = 0;
  }

  /**
   * 要素をヒープへ追加する。
   * @param index グリッドセルインデックス
   * @param score 推定総コスト fScore
   */
  push(index: number, score: number): void {
    if (this.size >= this.indices.length) {
      const nextCap = Math.min(this.indices.length * 2, MAX_OPEN_ENTRIES);
      if (nextCap <= this.size) throw new RangeError('A* open set exceeded its capacity');
      const nextIndices = new Int32Array(nextCap);
      nextIndices.set(this.indices);
      this.indices = nextIndices;
      const nextScores = new Float64Array(nextCap);
      nextScores.set(this.scores);
      this.scores = nextScores;
    }
    const pos = this.size;
    this.size = pos + 1;
    this.indices[pos] = index;
    this.scores[pos] = score;
    this.bubbleUp(pos);
  }

  /**
   * 最小スコアの要素を取り出して返す。
   * @returns 最小スコアのセルインデックス（空の場合は -1）
   */
  pop(): number {
    if (this.size === 0) return -1;
    const top = this.indices[0];
    const lastPos = this.size - 1;
    this.size = lastPos;
    this.indices[0] = this.indices[lastPos];
    this.scores[0] = this.scores[lastPos];
    this.sinkDown(0);
    return top;
  }

  /**
   * 指定位置の要素を親と比較しながら上方向へ移動する。
   * @param pos 開始インデックス
   */
  private bubbleUp(pos: number): void {
    const idx = this.indices[pos];
    const score = this.scores[pos];
    for (let depth = 0; depth < MAX_HEAP_DEPTH && pos > 0; depth++) {
      const parent = (pos - 1) >> 1;
      if (this.scores[parent] <= score) break;
      this.indices[pos] = this.indices[parent];
      this.scores[pos] = this.scores[parent];
      pos = parent;
    }
    this.indices[pos] = idx;
    this.scores[pos] = score;
  }

  /**
   * 指定位置の要素を子と比較しながら下方向へ移動する。
   * @param pos 開始インデックス
   */
  private sinkDown(pos: number): void {
    const len = this.size;
    const idx = this.indices[pos];
    const score = this.scores[pos];
    for (let depth = 0; depth < MAX_HEAP_DEPTH; depth++) {
      const left = (pos << 1) + 1;
      if (left >= len) break;
      const right = left + 1;
      let best = left;
      if (right < len && this.scores[right] < this.scores[left]) {
        best = right;
      }
      if (this.scores[best] >= score) break;
      this.indices[pos] = this.indices[best];
      this.scores[pos] = this.scores[best];
      pos = best;
    }
    this.indices[pos] = idx;
    this.scores[pos] = score;
  }
}

/**
 * 車両エンティティから高速OBB判定用プロキシを生成する。
 * @param v 車両エンティティ
 * @returns 事前計算済み障害物プロキシ
 */
function buildVehicleProxy(v: VehicleActor): VehicleObstacleProxy {
  const spec = VEHICLES[v.category];
  const halfL = spec.lengthMeters * 0.5;
  const halfW = spec.widthMeters * 0.5;
  return {
    x: v.x,
    y: v.y,
    // cos は偶関数のため cos(-angle) は cos(angle) と等しい
    cosNeg: Math.cos(v.angle),
    sinNeg: Math.sin(-v.angle),
    halfL,
    halfW,
    boundRadius: Math.hypot(halfL, halfW),
  };
}

/**
 * 指定円と事前計算済み車両OBBプロキシが接触しているか判定する。
 * @param wx 判定中心X座標
 * @param wy 判定中心Y座標
 * @param radius 衝突半径
 * @param v 車両プロキシ
 * @returns 接触している場合は true
 */
function isVehicleProxyHit(wx: number, wy: number, radius: number, v: VehicleObstacleProxy): boolean {
  const dx = wx - v.x;
  const dy = wy - v.y;
  const maxR = v.boundRadius + radius;
  if (dx * dx + dy * dy >= maxR * maxR) return false;

  const localX = dx * v.cosNeg - dy * v.sinNeg;
  const localY = dx * v.sinNeg + dy * v.cosNeg;
  const rx = localX - Math.max(-v.halfL, Math.min(v.halfL, localX));
  const ry = localY - Math.max(-v.halfW, Math.min(v.halfW, localY));
  return rx * rx + ry * ry < radius * radius;
}

const NON_ROAD_VEHICLE_COST_MULT = 2.6;

/** 共線とみなす外積の絶対値の上限（これ以下の曲がりは直進として間引く） */
const COLLINEAR_CROSS_EPSILON = 1e-3;

/**
 * 連続する同方向（共線）の中間ポイントを間引き、見通し線スムージングの負荷を軽減する。
 * 直前に残した点（最初は開始点）→ 現在点 → 次点 の外積が閾値以下なら現在点を除く。
 * 2 点以下の経路はそのまま返し、最終点は常に残す。
 * @param startX 開始X座標
 * @param startY 開始Y座標
 * @param rawPath 生のウェイポイント列
 * @returns 共線間引き後のウェイポイント列
 */
export function pruneCollinearPoints(startX: number, startY: number, rawPath: PathPoint[]): PathPoint[] {
  if (rawPath.length <= 2) return rawPath;
  const pruned: PathPoint[] = [];
  let prevX = startX;
  let prevY = startY;
  for (let i = 0; i < rawPath.length - 1; i++) {
    const curr = rawPath[i];
    const next = rawPath[i + 1];
    const cross = (curr.x - prevX) * (next.y - curr.y) - (curr.y - prevY) * (next.x - curr.x);
    if (Math.abs(cross) > COLLINEAR_CROSS_EPSILON) {
      pruned.push(curr);
      prevX = curr.x;
      prevY = curr.y;
    }
  }
  pruned.push(rawPath[rawPath.length - 1]);
  return pruned;
}

/**
 * ワールド状態を参照し、建物・橋脚・段差・水・車両を回避する A* 経路探索を提供するクラス。
 */
export class BotPathfinder {
  private searchGen = 0;
  private gScoreBuf = new Float32Array(0);
  private gScoreGenBuf = new Uint32Array(0);
  private cameFromBuf = new Int32Array(0);
  private closedGenBuf = new Uint32Array(0);
  private blockedCacheBuf = new Int8Array(0);
  private blockedGenBuf = new Uint32Array(0);
  private elevCacheBuf = new Float32Array(0);
  private elevGenBuf = new Uint32Array(0);
  private readonly sharedHeap = new MinScoreHeap();

  /**
   * 経路探索器の初期化。
   * @param world ワールド状態インターフェース
   */
  constructor(private readonly world: BotPathfinderWorld) {}

  /**
   * 2点間の経路探索を実行する。
   * 障害物がない場合は直接ゴールを返し、障害物がある場合は A* と見通し線スムージングでウェイポイント列を返す。
   * @param startX 開始X座標
   * @param startY 開始Y座標
   * @param goalX 目標X座標
   * @param goalY 目標Y座標
   * @param options クリアランスや除外車両などのオプション
   * @returns 目標までのウェイポイント配列（到達不能時は空配列）
   */
  findPath(startX: number, startY: number, goalX: number, goalY: number, options: PathfinderOptions): PathPoint[] {
    const pb = options.playableBounds;
    const effGoalX = pb ? Math.max(pb.minX, Math.min(pb.maxX, goalX)) : goalX;
    const effGoalY = pb ? Math.max(pb.minY, Math.min(pb.maxY, goalY)) : goalY;
    const bounds = this.computeGridBounds(startX, startY, effGoalX, effGoalY, pb);
    const vehicles = this.collectNearbyVehicles(bounds, options.excludeVehicleId);

    if (
      !options.preferRoad &&
      this.hasLineOfSightFast(startX, startY, effGoalX, effGoalY, options.clearanceRadius, vehicles, options.currentZ)
    ) {
      return [{ x: effGoalX, y: effGoalY }];
    }

    const startCx = this.worldToCell(startX);
    const startCy = this.worldToCell(startY);
    const goalCx = this.worldToCell(effGoalX);
    const goalCy = this.worldToCell(effGoalY);
    const rawPath = this.runAStar(bounds, startCx, startCy, goalCx, goalCy, options, vehicles);
    if (rawPath.length === 0) return [];

    // ゴールセルに到達できた場合のみ最終点を正確なゴール座標に補正する
    const lastPt = rawPath[rawPath.length - 1];
    if (Math.hypot(effGoalX - lastPt.x, effGoalY - lastPt.y) <= PATHFIND_CELL_SIZE * 1.5) {
      rawPath[rawPath.length - 1] = { x: effGoalX, y: effGoalY };
    }
    const pruned = pruneCollinearPoints(startX, startY, rawPath);
    if (options.preferRoad) {
      return this.smoothPath(startX, startY, pruned, options.clearanceRadius, vehicles, options.currentZ, true);
    }
    return this.smoothPath(startX, startY, pruned, options.clearanceRadius, vehicles, options.currentZ);
  }

  /**
   * 2点間に障害物・段差のない見通し線が存在するか判定する。
   * @param x1 始点X座標
   * @param y1 始点Y座標
   * @param x2 終点X座標
   * @param y2 終点Y座標
   * @param clearanceRadius 衝突余裕半径
   * @param nearbyVehicles 周辺の車両リスト
   * @param initialZ 始点のZ高度（省略時は地面高度）
   * @returns 見通し線が通る場合は true
   */
  hasLineOfSight(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    clearanceRadius: number,
    nearbyVehicles: VehicleActor[],
    initialZ?: number,
  ): boolean {
    const proxies = nearbyVehicles.map(buildVehicleProxy);
    return this.hasLineOfSightFast(x1, y1, x2, y2, clearanceRadius, proxies, initialZ);
  }

  /**
   * 事前計算済み車両プロキシを用いて高速に見通し線を判定する。
   * @param x1 始点X座標
   * @param y1 始点Y座標
   * @param x2 終点X座標
   * @param y2 終点Y座標
   * @param clearanceRadius 衝突余裕半径
   * @param vehicles 事前計算済み車両プロキシ配列
   * @param initialZ 始点のZ高度（省略時は地面高度）
   * @param requireRoad 道路タイル上のみを見通し線として許可するか
   * @returns 見通し線が通る場合は true
   */
  private hasLineOfSightFast(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    clearanceRadius: number,
    vehicles: VehicleObstacleProxy[],
    initialZ?: number,
    requireRoad = false,
  ): boolean {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist <= 0.1) return true;

    const steps = Math.ceil(dist / LOS_STEP_METERS);
    let prevZ = initialZ ?? this.world.getGroundElevationAt(x1, y1);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const wx = x1 + dx * t;
      const wy = y1 + dy * t;
      if (requireRoad && this.world.getTileAtWorld(wx, wy) !== TileType.ROAD) {
        return false;
      }
      if (this.isWorldPosBlockedFast(wx, wy, clearanceRadius, vehicles, prevZ)) {
        return false;
      }
      if (i < steps) {
        prevZ = this.world.getGroundElevationAt(wx, wy);
      }
    }
    return true;
  }

  /**
   * 指定ワールド座標が静的障害物・段差・水・車両によって遮蔽されているか判定する。
   * @param wx ワールドX座標
   * @param wy ワールドY座標
   * @param clearanceRadius 衝突余裕半径
   * @param vehicles 事前計算済み車両プロキシ配列
   * @param currentZ 現在高度（省略時は段差判定をスキップ）
   * @returns 遮蔽されている場合は true
   */
  private isWorldPosBlockedFast(
    wx: number,
    wy: number,
    clearanceRadius: number,
    vehicles: VehicleObstacleProxy[],
    currentZ?: number,
  ): boolean {
    if (this.world.getTileAtWorld(wx, wy) === TileType.WATER) {
      return true;
    }
    if (this.world.isPointBlocked(wx, wy, clearanceRadius, currentZ)) {
      return true;
    }
    for (let i = 0; i < vehicles.length; i++) {
      if (isVehicleProxyHit(wx, wy, clearanceRadius, vehicles[i])) {
        return true;
      }
    }
    return false;
  }

  /**
   * 探索範囲のグリッド境界を算出する。
   * @param startX 開始X座標
   * @param startY 開始Y座標
   * @param goalX 目標X座標
   * @param goalY 目標Y座標
   * @param playableBounds 探索範囲を制限するプレイ可能境界（省略時はマップ全体）
   * @returns クランプされたグリッド境界
   */
  private computeGridBounds(
    startX: number,
    startY: number,
    goalX: number,
    goalY: number,
    playableBounds?: { minX: number; maxX: number; minY: number; maxY: number } | null,
  ): GridBounds {
    const map = this.world.map;
    const minLimitX = playableBounds ? Math.max(0, Math.ceil(playableBounds.minX / PATHFIND_CELL_SIZE)) : 0;
    const minLimitY = playableBounds ? Math.max(0, Math.ceil(playableBounds.minY / PATHFIND_CELL_SIZE)) : 0;
    const maxMapX = Math.floor((map.width * map.tileSize) / PATHFIND_CELL_SIZE) - 1;
    const maxMapY = Math.floor((map.height * map.tileSize) / PATHFIND_CELL_SIZE) - 1;
    const maxCellX = playableBounds
      ? Math.min(maxMapX, Math.floor((playableBounds.maxX - PATHFIND_CELL_SIZE * 0.5) / PATHFIND_CELL_SIZE))
      : maxMapX;
    const maxCellY = playableBounds
      ? Math.min(maxMapY, Math.floor((playableBounds.maxY - PATHFIND_CELL_SIZE * 0.5) / PATHFIND_CELL_SIZE))
      : maxMapY;
    const minCx = Math.max(minLimitX, this.worldToCell(Math.min(startX, goalX) - PATHFIND_MARGIN_METERS));
    const minCy = Math.max(minLimitY, this.worldToCell(Math.min(startY, goalY) - PATHFIND_MARGIN_METERS));
    const maxCx = Math.min(maxCellX, this.worldToCell(Math.max(startX, goalX) + PATHFIND_MARGIN_METERS));
    const maxCy = Math.min(maxCellY, this.worldToCell(Math.max(startY, goalY) + PATHFIND_MARGIN_METERS));
    return {
      minCx,
      minCy,
      cols: Math.max(1, maxCx - minCx + 1),
      rows: Math.max(1, maxCy - minCy + 1),
    };
  }

  /**
   * 探索境界内に存在する障害物車両をプロキシ化して収集する。
   * @param bounds グリッド境界
   * @param excludeVehicleId 除外する車両ID
   * @returns 境界内の車両プロキシ配列
   */
  private collectNearbyVehicles(bounds: GridBounds, excludeVehicleId?: string | null): VehicleObstacleProxy[] {
    const minX = bounds.minCx * PATHFIND_CELL_SIZE - 6;
    const minY = bounds.minCy * PATHFIND_CELL_SIZE - 6;
    const maxX = (bounds.minCx + bounds.cols) * PATHFIND_CELL_SIZE + 6;
    const maxY = (bounds.minCy + bounds.rows) * PATHFIND_CELL_SIZE + 6;
    const list: VehicleObstacleProxy[] = [];
    for (const v of this.world.vehicles.values()) {
      if (v.id === excludeVehicleId) continue;
      if (v.x >= minX && v.x <= maxX && v.y >= minY && v.y <= maxY && !isAboveStreet(this.world, v)) {
        list.push(buildVehicleProxy(v));
      }
    }
    return list;
  }

  /**
   * ワールド座標をグリッドセル座標へ変換する。
   * @param w ワールド座標
   * @returns セル座標
   */
  private worldToCell(w: number): number {
    return Math.floor(w / PATHFIND_CELL_SIZE);
  }

  /**
   * グリッドセル座標をセル中心のワールド座標へ変換する。
   * @param c セル座標
   * @returns セル中心のワールド座標
   */
  private cellToWorld(c: number): number {
    return (c + 0.5) * PATHFIND_CELL_SIZE;
  }

  /**
   * 探索用 TypedArray バッファを必要サイズで確保し、世代カウンタを進めることで O(1) リセットする。
   * @param total 必要セル総数
   */
  private ensureSearchBuffers(total: number): void {
    if (this.gScoreBuf.length < total) {
      this.gScoreBuf = new Float32Array(total);
      this.gScoreGenBuf = new Uint32Array(total);
      this.cameFromBuf = new Int32Array(total);
      this.closedGenBuf = new Uint32Array(total);
      this.blockedCacheBuf = new Int8Array(total);
      this.blockedGenBuf = new Uint32Array(total);
      this.elevCacheBuf = new Float32Array(total);
      this.elevGenBuf = new Uint32Array(total);
    }
    if (this.searchGen >= 0x7ffffff0) {
      this.searchGen = 0;
      this.gScoreGenBuf.fill(0);
      this.closedGenBuf.fill(0);
      this.blockedGenBuf.fill(0);
      this.elevGenBuf.fill(0);
    }
    this.searchGen++;
    this.sharedHeap.clear();
  }

  /**
   * A* 探索を実行し、開始セルから目標セルまでのワールド座標列を返す。
   * @param bounds グリッド境界
   * @param startCx 開始セルX
   * @param startCy 開始セルY
   * @param goalCx 目標セルX
   * @param goalCy 目標セルY
   * @param options 探索オプション
   * @param vehicles 周辺車両プロキシリスト
   * @returns ウェイポイント配列
   */
  private runAStar(
    bounds: GridBounds,
    startCx: number,
    startCy: number,
    goalCx: number,
    goalCy: number,
    options: PathfinderOptions,
    vehicles: VehicleObstacleProxy[],
  ): PathPoint[] {
    const total = bounds.cols * bounds.rows;
    const clampedGoal = this.clampCellToBounds(bounds, goalCx, goalCy);
    const clampedStart = this.clampCellToBounds(bounds, startCx, startCy);
    const startIdx = (clampedStart.cy - bounds.minCy) * bounds.cols + (clampedStart.cx - bounds.minCx);
    const goalIdx = (clampedGoal.cy - bounds.minCy) * bounds.cols + (clampedGoal.cx - bounds.minCx);

    this.ensureSearchBuffers(total);
    const gen = this.searchGen;
    this.blockedGenBuf[startIdx] = gen;
    this.blockedCacheBuf[startIdx] = 0;
    this.blockedGenBuf[goalIdx] = gen;
    this.blockedCacheBuf[goalIdx] = 0;

    this.gScoreGenBuf[startIdx] = gen;
    this.gScoreBuf[startIdx] = 0;
    this.sharedHeap.push(startIdx, this.heuristic(clampedStart.cx, clampedStart.cy, clampedGoal.cx, clampedGoal.cy));

    const ctx: AStarSearchContext = {
      bounds,
      startIdx,
      goalIdx,
      options,
      vehicles,
      gen,
      blockedCache: this.blockedCacheBuf,
      blockedGen: this.blockedGenBuf,
      elevCache: this.elevCacheBuf,
      elevGen: this.elevGenBuf,
      gScore: this.gScoreBuf,
      gScoreGen: this.gScoreGenBuf,
      cameFrom: this.cameFromBuf,
      closedGen: this.closedGenBuf,
      heap: this.sharedHeap,
    };

    return this.executeAStarLoop(ctx, clampedGoal.cx, clampedGoal.cy);
  }

  /**
   * A* メインループを実行してパスを再構築する。
   * ゴールに到達できない場合でも、探索した中で最もゴールに近いセルまでのパスを返す。
   * @param ctx 探索コンテキスト
   * @param goalCx 目標セルX
   * @param goalCy 目標セルY
   * @returns ウェイポイント配列
   */
  private executeAStarLoop(ctx: AStarSearchContext, goalCx: number, goalCy: number): PathPoint[] {
    let iterations = 0;
    let bestIdx = ctx.startIdx;
    let bestH = Infinity;
    const { gen } = ctx;

    for (
      let popped = 0;
      popped < MAX_OPEN_ENTRIES && iterations < PATHFIND_MAX_ITERATIONS && !ctx.heap.isEmpty;
      popped++
    ) {
      const currIdx = ctx.heap.pop();
      if (currIdx === ctx.goalIdx) {
        return this.reconstructPath(ctx, currIdx, iterations + 1);
      }
      if (ctx.closedGen[currIdx] === gen) continue;
      ctx.closedGen[currIdx] = gen;
      iterations++;

      const currCx = ctx.bounds.minCx + (currIdx % ctx.bounds.cols);
      const currCy = ctx.bounds.minCy + Math.floor(currIdx / ctx.bounds.cols);
      const h = this.heuristic(currCx, currCy, goalCx, goalCy);
      if (currIdx !== ctx.startIdx && h < bestH) {
        bestH = h;
        bestIdx = currIdx;
      }

      this.expandNeighbors(ctx, currIdx, goalCx, goalCy);
    }
    return bestIdx !== ctx.startIdx ? this.reconstructPath(ctx, bestIdx, iterations) : [];
  }

  /**
   * 現在セルの8近傍を展開し、通行可能な隣接セルのスコアを更新する。
   * @param ctx 探索コンテキスト
   * @param currIdx 現在セルインデックス
   * @param goalCx 目標セルX
   * @param goalCy 目標セルY
   */
  private expandNeighbors(ctx: AStarSearchContext, currIdx: number, goalCx: number, goalCy: number): void {
    const { bounds } = ctx;
    const localX = currIdx % bounds.cols;
    const localY = Math.floor(currIdx / bounds.cols);
    const currWx = this.cellToWorld(bounds.minCx + localX);
    const currWy = this.cellToWorld(bounds.minCy + localY);
    const currZ =
      currIdx === ctx.startIdx && ctx.options.currentZ !== undefined
        ? ctx.options.currentZ
        : this.getCellElevationCached(ctx, currIdx, currWx, currWy);

    // 1 回の探索で最大 7200 回まわるので、方向ごとの配列を取り出さずに番号で読む
    for (let dir = 0; dir < STEP_COST.length; dir++) {
      const dx = STEP_DX[dir];
      const dy = STEP_DY[dir];
      const cost = STEP_COST[dir];
      this.tryRelaxNeighbor(ctx, currIdx, localX, localY, currWx, currWy, currZ, dx, dy, cost, goalCx, goalCy);
    }
  }

  /**
   * 道路優先オプションに応じたステップコスト倍率を返す。
   * @param ctx 探索コンテキスト
   * @param wx 遷移先ワールドX
   * @param wy 遷移先ワールドY
   * @returns ステップコスト倍率
   */
  private getStepCostMultiplier(ctx: AStarSearchContext, wx: number, wy: number): number {
    if (!ctx.options.preferRoad) return 1;
    return this.world.getTileAtWorld(wx, wy) === TileType.ROAD ? 1 : NON_ROAD_VEHICLE_COST_MULT;
  }

  /**
   * 単一の隣接セルを評価し、通行可能であればスコアを更新してヒープへ追加する。
   * @param ctx 探索コンテキスト
   * @param currIdx 現在セルインデックス
   * @param localX 現在ローカルX
   * @param localY 現在ローカルY
   * @param currWx 現在ワールドX
   * @param currWy 現在ワールドY
   * @param currZ 現在高度
   * @param dx X方向オフセット
   * @param dy Y方向オフセット
   * @param stepCost 移動コスト
   * @param goalCx 目標セルX
   * @param goalCy 目標セルY
   */
  private tryRelaxNeighbor(
    ctx: AStarSearchContext,
    currIdx: number,
    localX: number,
    localY: number,
    currWx: number,
    currWy: number,
    currZ: number,
    dx: number,
    dy: number,
    stepCost: number,
    goalCx: number,
    goalCy: number,
  ): void {
    const { bounds, gen } = ctx;
    const nLx = localX + dx;
    const nLy = localY + dy;
    if (nLx < 0 || nLy < 0 || nLx >= bounds.cols || nLy >= bounds.rows) return;
    const nIdx = nLy * bounds.cols + nLx;
    if (ctx.closedGen[nIdx] === gen) return;

    const currG = ctx.gScore[currIdx];
    const prevG = ctx.gScoreGen[nIdx] === gen ? ctx.gScore[nIdx] : Infinity;
    const tentativeG = currG + stepCost;
    if (tentativeG >= prevG) return;

    if (this.isCellBlockedCached(ctx, nLx, nLy)) return;
    if (dx !== 0 && dy !== 0 && !this.canStepDiagonally(ctx, localX, localY, dx, dy)) return;

    const nWx = this.cellToWorld(bounds.minCx + nLx);
    const nWy = this.cellToWorld(bounds.minCy + nLy);
    const weightedTentativeG = currG + stepCost * this.getStepCostMultiplier(ctx, nWx, nWy);
    if (weightedTentativeG >= prevG) return;

    if (this.isStepTransitionBlocked(ctx, nIdx, currWx, currWy, currZ, nWx, nWy)) {
      return;
    }

    ctx.cameFrom[nIdx] = currIdx;
    ctx.gScoreGen[nIdx] = gen;
    ctx.gScore[nIdx] = weightedTentativeG;
    const h = this.heuristic(bounds.minCx + nLx, bounds.minCy + nLy, goalCx, goalCy);
    ctx.heap.push(nIdx, weightedTentativeG + h);
  }

  /**
   * 隣接セル間の移動において中間点遮蔽および段差・スロープ遷移の可否を判定する。
   * @param ctx 探索コンテキスト
   * @param nIdx 隣接セルインデックス
   * @param currWx 現在ワールドX
   * @param currWy 現在ワールドY
   * @param currZ 現在高度
   * @param nWx 隣接ワールドX
   * @param nWy 隣接ワールドY
   * @returns 遷移が遮蔽されている場合は true
   */
  private isStepTransitionBlocked(
    ctx: AStarSearchContext,
    nIdx: number,
    currWx: number,
    currWy: number,
    currZ: number,
    nWx: number,
    nWy: number,
  ): boolean {
    const midX = (currWx + nWx) * 0.5;
    const midY = (currWy + nWy) * 0.5;
    if (this.isWorldPosBlockedFast(midX, midY, ctx.options.clearanceRadius, ctx.vehicles, currZ)) {
      return true;
    }
    const nextZ = this.getCellElevationCached(ctx, nIdx, nWx, nWy);
    if (nextZ > currZ + 0.65) {
      const midZ = this.world.getGroundElevationAt(midX, midY);
      return this.world.isPointBlocked(nWx, nWy, ctx.options.clearanceRadius, midZ);
    }
    return false;
  }

  /**
   * 斜め移動時に角抜けが発生しないか隣接2セルの通行可否を確認する。
   * @param ctx 探索コンテキスト
   * @param localX 現在ローカルX
   * @param localY 現在ローカルY
   * @param dx X移動量
   * @param dy Y移動量
   * @returns 斜め移動可能な場合は true
   */
  private canStepDiagonally(ctx: AStarSearchContext, localX: number, localY: number, dx: number, dy: number): boolean {
    return !this.isCellBlockedCached(ctx, localX + dx, localY) && !this.isCellBlockedCached(ctx, localX, localY + dy);
  }

  /**
   * キャッシュを参照してローカルセルの地面高度を取得する。
   * @param ctx 探索コンテキスト
   * @param idx セルインデックス
   * @param wx ワールドX座標
   * @param wy ワールドY座標
   * @returns 地面高度（m）
   */
  private getCellElevationCached(ctx: AStarSearchContext, idx: number, wx: number, wy: number): number {
    if (ctx.elevGen[idx] === ctx.gen) return ctx.elevCache[idx];
    const elev = this.world.getGroundElevationAt(wx, wy);
    ctx.elevGen[idx] = ctx.gen;
    ctx.elevCache[idx] = elev;
    return elev;
  }

  /**
   * キャッシュを参照してローカルセルが遮蔽されているか判定する。
   * @param ctx 探索コンテキスト
   * @param localX ローカルX座標
   * @param localY ローカルY座標
   * @returns 遮蔽されている場合は true
   */
  private isCellBlockedCached(ctx: AStarSearchContext, localX: number, localY: number): boolean {
    const idx = localY * ctx.bounds.cols + localX;
    if (ctx.blockedGen[idx] === ctx.gen) return ctx.blockedCache[idx] === 1;
    const wx = this.cellToWorld(ctx.bounds.minCx + localX);
    const wy = this.cellToWorld(ctx.bounds.minCy + localY);
    const blocked = this.isWorldPosBlockedFast(wx, wy, ctx.options.clearanceRadius, ctx.vehicles);
    ctx.blockedGen[idx] = ctx.gen;
    ctx.blockedCache[idx] = blocked ? 1 : 0;
    return blocked;
  }

  /**
   * セル座標を探索境界内にクランプする。
   * @param bounds グリッド境界
   * @param cx セルX
   * @param cy セルY
   * @returns クランプ後のセル座標
   */
  private clampCellToBounds(bounds: GridBounds, cx: number, cy: number): { cx: number; cy: number } {
    return {
      cx: Math.max(bounds.minCx, Math.min(bounds.minCx + bounds.cols - 1, cx)),
      cy: Math.max(bounds.minCy, Math.min(bounds.minCy + bounds.rows - 1, cy)),
    };
  }

  /**
   * オクタイル距離（タイブレーク付き許容ヒューリスティック）を返す。
   * @param ax 始点セルX
   * @param ay 始点セルY
   * @param bx 終点セルX
   * @param by 終点セルY
   * @returns ヒューリスティックコスト
   */
  private heuristic(ax: number, ay: number, bx: number, by: number): number {
    const dx = Math.abs(ax - bx);
    const dy = Math.abs(ay - by);
    const minD = Math.min(dx, dy);
    const maxD = Math.max(dx, dy);
    return (minD * Math.SQRT2 + (maxD - minD)) * HEURISTIC_TIE_BREAK;
  }

  /**
   * 親ポインタ配列から開始点→目標点のウェイポイント配列を再構築する。
   * 探索済みセル数で逆引きを制限し、親リンクが開始セルへ戻れない場合は経路を破棄する。
   * @param ctx 探索コンテキスト
   * @param endIdx 目標セルインデックス
   * @param maxCells 経路に含まれ得る探索済みセル数
   * @returns 順序通りのウェイポイント配列
   */
  private reconstructPath(ctx: AStarSearchContext, endIdx: number, maxCells: number): PathPoint[] {
    const { bounds, cameFrom, startIdx } = ctx;
    const path: PathPoint[] = [];
    let curr = endIdx;
    for (let count = 0; count < maxCells; count++) {
      const localX = curr % bounds.cols;
      const localY = Math.floor(curr / bounds.cols);
      path.push({
        x: this.cellToWorld(bounds.minCx + localX),
        y: this.cellToWorld(bounds.minCy + localY),
      });
      if (curr === startIdx) {
        // 先頭は開始セル自身なので、経路に他のセルがあれば除外する。
        if (path.length > 1) path.pop();
        return path.reverse();
      }
      curr = cameFrom[curr];
    }
    return [];
  }

  /**
   * 現在のアンカー位置から見通し線が通る最遠ウェイポイントのインデックスを探索する。
   * @param anchorX アンカーX座標
   * @param anchorY アンカーY座標
   * @param anchorZ アンカーZ高度
   * @param rawPath 生のウェイポイント列
   * @param cursor 現在の開始インデックス
   * @param clearanceRadius 衝突余裕半径
   * @param vehicles 周辺車両プロキシリスト
   * @param requireRoad 道路タイル上のみを見通し線として許可するか
   * @returns 見通し線が通る最遠インデックス
   */
  private findFurthestVisibleIndex(
    anchorX: number,
    anchorY: number,
    anchorZ: number,
    rawPath: PathPoint[],
    cursor: number,
    clearanceRadius: number,
    vehicles: VehicleObstacleProxy[],
    requireRoad: boolean,
  ): number {
    const lastIdx = rawPath.length - 1;
    if (
      this.hasLineOfSightFast(
        anchorX,
        anchorY,
        rawPath[lastIdx].x,
        rawPath[lastIdx].y,
        clearanceRadius,
        vehicles,
        anchorZ,
        requireRoad,
      )
    ) {
      return lastIdx;
    }
    let furthest = cursor;
    let lo = cursor + 1;
    let hi = lastIdx - 1;
    // 候補の区間は1回につき最大半分に縮む。
    for (let candidates = hi - lo + 1; candidates > 0 && lo <= hi; candidates = Math.floor(candidates / 2)) {
      const mid = (lo + hi) >> 1;
      if (
        this.hasLineOfSightFast(
          anchorX,
          anchorY,
          rawPath[mid].x,
          rawPath[mid].y,
          clearanceRadius,
          vehicles,
          anchorZ,
          requireRoad,
        )
      ) {
        furthest = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return furthest;
  }

  /**
   * 見通し線（String Pulling）を用いて冗長な中間ウェイポイントを間引く。
   * @param startX 開始X座標
   * @param startY 開始Y座標
   * @param rawPath A* で得られたウェイポイント列
   * @param clearanceRadius 衝突余裕半径
   * @param vehicles 周辺車両プロキシリスト
   * @param initialZ 開始点のZ高度
   * @param requireRoad 道路タイル上のみを見通し線として許可するか
   * @returns スムージングされたウェイポイント配列
   */
  private smoothPath(
    startX: number,
    startY: number,
    rawPath: PathPoint[],
    clearanceRadius: number,
    vehicles: VehicleObstacleProxy[],
    initialZ?: number,
    requireRoad = false,
  ): PathPoint[] {
    const smoothed: PathPoint[] = [];
    let anchorX = startX;
    let anchorY = startY;
    let anchorZ = initialZ ?? this.world.getGroundElevationAt(startX, startY);
    let cursor = 0;

    for (let remaining = rawPath.length; remaining > 0 && cursor < rawPath.length; remaining--) {
      const furthest = this.findFurthestVisibleIndex(
        anchorX,
        anchorY,
        anchorZ,
        rawPath,
        cursor,
        clearanceRadius,
        vehicles,
        requireRoad,
      );
      const chosen = rawPath[furthest];
      smoothed.push(chosen);
      anchorX = chosen.x;
      anchorY = chosen.y;
      anchorZ = this.world.getGroundElevationAt(chosen.x, chosen.y);
      cursor = furthest + 1;
    }
    return cursor === rawPath.length ? smoothed : rawPath;
  }
}
