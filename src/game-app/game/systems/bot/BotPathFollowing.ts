import { VEHICLES } from '../../constants';
import type { VehicleActor } from '../../VehicleActor';
import type { IWorldState, PlayerEntity } from '../../WorldTypes';
import { findLaneGraphPath } from '../BotLaneRouter';
import { BotPathfinder, type BotPathfinderWorld, PATHFIND_MAX_TARGET_DIST, type PathPoint } from '../BotPathfinder';
import { footBrakePower } from '../vehicle/VehicleBraking';
import {
  advanceLaneRouteIndex,
  cornerSpeedLimit,
  isInsideTurningCircle,
  pickPursuitPoint,
  pursuitLookahead,
} from './BotPursuit';
import type { BotWorldSense } from './BotWorldSense';

/** {@link BotPathFollowing} がワールドに求めるもの（直接使う項目と、渡し先の部品が使うもの） */
export type BotPathFollowingWorld = Pick<IWorldState, 'laneNetwork' | 'random' | 'roadSurfaces' | 'vehicles'> &
  BotPathfinderWorld;

interface BotPathState {
  targetId: string;
  goalX: number;
  goalY: number;
  waypoints: PathPoint[];
  waypointIndex: number;
  repathTimer: number;
  minCooldown: number;
  inVehicle: boolean;
  /** 車線グラフ由来の経路か（経路上にいる間は再探索せず維持する。§14-3） */
  laneRoute?: boolean;
  /** 探索距離の上限を超える目標へ、途中まで探した経路か */
  isPartial?: boolean;
}

const MAX_REPATHS_PER_TICK = 1;

const VEHICLE_PATH_CLEARANCE = 1.6;

const FOOT_PATH_CLEARANCE = 0.5;

/** 至近ミッション目的地で大回り車線経路を棄却する直線距離上限（m。§16-2） */
const NEAR_MISSION_DETOUR_MAX_DIST = 25.0;

/** 至近ミッション目的地で大回り車線経路とみなす総延長/直線距離倍率（§16-2） */
const NEAR_MISSION_DETOUR_RATIO = 2.5;

/** 通過済みとして飛ばす車体後方ウェイポイントの最大距離（m。§14-4） */
const VEHICLE_BEHIND_WAYPOINT_SKIP_METERS = 8.0;

const VEHICLE_REPATH_BASE_SEC = 1.0;

const VEHICLE_REPATH_JITTER_SEC = 0.3;

/** 車線経路を維持できる、経路の線分までの最大距離（m。減速廃止に伴うカーブ膨らみを許容。§16-1） */
const LANE_ROUTE_KEEP_DIST_METERS = 12.0;

/** 車道の外にいる間の先読み距離の上限（m。§18-2） */
const OFF_ROAD_MAX_LOOKAHEAD_METERS = 8.0;

/** 車道の外にいる間の車速の上限（m/s。§18-2） */
const OFF_ROAD_MAX_SPEED = 14.0;

/** 車線経路の維持判定で見る現在ウェイポイント前後の線分数 */
const LANE_ROUTE_KEEP_LOOKAHEAD = 3;

/**
 * 点から線分までの最短距離を返す。
 * @param px 点 X
 * @param py 点 Y
 * @param a 線分始点
 * @param b 線分終点
 * @returns 距離（m）
 */
function distToSegment(px: number, py: number, a: PathPoint, b: PathPoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  const t = lenSq > 0 ? Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / lenSq)) : 0;
  return Math.hypot(px - (a.x + dx * t), py - (a.y + dy * t));
}

/**
 * 目的地までの経路を探し、たどる点を選ぶ処理。
 */
export class BotPathFollowing {
  private readonly pathfinder: BotPathfinder;

  readonly pathCache = new Map<string, BotPathState>();

  private repathsThisTick = 0;

  /** 全 Bot 共通のタイマーを、このティックで進めたか */
  sharedTimersTicked = false;

  /**
   * ティック開始時にフレーム内 A* 再計算予算をリセットする。
   */
  beginTick(): void {
    this.repathsThisTick = 0;
    this.sharedTimersTicked = false;
  }

  /**
   * @param world ワールド状態インターフェース
   * @param sense 周囲の把握
   */
  constructor(
    private readonly world: BotPathFollowingWorld,
    private readonly sense: BotWorldSense,
  ) {
    this.pathfinder = new BotPathfinder(world);
  }

  /** 直近の resolvePathWaypoint が返した点が最終目標か（同ティックの driveBotTowards で 1 回だけ消費。§16-1） */
  botFinalTargetFlag = new Map<string, boolean>();

  /** 直近の resolvePathWaypoint が求めた車速の上限（同ティックの driveBotTowards で 1 回だけ消費。§18-1） */
  readonly botRouteSpeedLimit = new Map<string, number>();

  /**
   * 車両が狭い道で通れない場合（A* が空配列、または近中距離で目標手前で途切れている）か判定する。
   * @param botId BOTのプレイヤーID
   * @param goalX 目標X座標
   * @param goalY 目標Y座標
   * @param checkPartialEnd 途中打ち切りも到達不能とみなすか
   * @param expectedTargetId 期待する目標ID（一致しないキャッシュは無視）
   * @param expectedInVehicle 期待する乗車状態（一致しないキャッシュは無視）
   * @returns 到達不能な場合は true
   */
  isCachedPathUnreachable(
    botId: string,
    goalX?: number,
    goalY?: number,
    checkPartialEnd = false,
    expectedTargetId?: string,
    expectedInVehicle?: boolean,
  ): boolean {
    const cache = this.pathCache.get(botId);
    if (!cache) return false;
    if (expectedTargetId !== undefined && cache.targetId !== expectedTargetId) return false;
    if (expectedInVehicle !== undefined && cache.inVehicle !== expectedInVehicle) return false;
    if (cache.waypoints.length === 0) return true;
    if (cache.isPartial) return false;
    if (checkPartialEnd && goalX !== undefined && goalY !== undefined) {
      const lastWp = cache.waypoints[cache.waypoints.length - 1];
      return Math.hypot(goalX - lastWp.x, goalY - lastWp.y) > 3.0;
    }
    return false;
  }

  /**
   * キャッシュ済み経路が現在フレームでも有効かを判定する。
   * @param cache キャッシュされた経路状態
   * @param goalId 目標エンティティID
   * @param goalX 目標X座標
   * @param goalY 目標Y座標
   * @param dist 目標までの距離
   * @param inVehicle BOTが車両に乗車中か
   * @returns キャッシュが有効な場合は true
   */
  private isPathCacheValid(
    cache: BotPathState | undefined,
    goalId: string,
    goalX: number,
    goalY: number,
    dist: number,
    inVehicle: boolean,
  ): cache is BotPathState {
    if (!cache) return false;
    if (cache.targetId !== goalId || cache.inVehicle !== inVehicle) return false;
    if (cache.repathTimer <= 0) return false;
    if (cache.minCooldown > 0) return true;
    const moveThreshold = Math.max(2.5, dist * 0.15);
    return Math.hypot(goalX - cache.goalX, goalY - cache.goalY) < moveThreshold;
  }

  /**
   * A* 経路探索を用いてターゲットまでの次の中継移動先座標を解決する。
   * ターゲットとの距離が60m以内の場合に障害物を迂回するウェイポイントを返し、それ以遠では直接座標を返す。
   * @param bot 対象BOTプレイヤー
   * @param target ターゲットプレイヤー
   * @param dist ターゲットまでの現在距離（m）
   * @param dt 経過時間（秒）
   * @returns 次に目指すべき移動先座標
   */
  resolveMoveTargetPoint(bot: PlayerEntity, target: PlayerEntity, dist: number, dt: number): PathPoint {
    return this.resolvePathWaypoint(bot, target.id, target.x, target.y, dist, dt, bot.vehicleId);
  }

  /**
   * 車線グラフで得たウェイポイント列が静的障害物で塞がれていないか検査する。
   * 事故車両やバリケードで車線が閉塞している場合はグリッド A* へフォールバックするため（タイル種別では棄却しない。§14-3）。
   * @param bot 対象BOTプレイヤー
   * @param waypoints 検査対象のウェイポイント列
   * @param clearanceRadius 衝突余裕半径
   * @returns 通行可能であれば true
   */
  private isLanePathClear(bot: PlayerEntity, waypoints: PathPoint[], clearanceRadius: number): boolean {
    if (waypoints.length === 0) return false;
    let prevX = bot.x;
    let prevY = bot.y;
    const radius = clearanceRadius * 0.6;
    // 末尾（車線から目標への進入区間）は判定しない。タイル種別では棄却しない（§14-3）
    for (let i = 0; i < waypoints.length - 1; i++) {
      const p = waypoints[i];
      if (!this.sense.hasClearShotLine(prevX, prevY, p.x, p.y, bot.z, radius)) {
        return false;
      }
      prevX = p.x;
      prevY = p.y;
    }
    return true;
  }

  /**
   * 乗車中かつ車線ネットワークが利用可能な場合に、通行可能な車線グラフ経路を返す。
   * @param bot 対象BOTプレイヤー
   * @param goalId 目標識別子
   * @param goalX 目標X座標
   * @param goalY 目標Y座標
   * @param inVehicle 乗車中フラグ
   * @param clearanceRadius 衝突余裕半径
   * @returns 通行可能な車線ウェイポイント列（利用不可時は null）
   */
  private tryFindClearLanePath(
    bot: PlayerEntity,
    goalId: string,
    goalX: number,
    goalY: number,
    inVehicle: boolean,
    clearanceRadius: number,
  ): PathPoint[] | null {
    if (!inVehicle || !this.world.laneNetwork) return null;
    const veh = bot.vehicleId ? this.world.vehicles.get(bot.vehicleId) : null;
    const raw = findLaneGraphPath(
      this.world.laneNetwork,
      bot.x,
      bot.y,
      veh ? veh.angle : bot.angle,
      goalX,
      goalY,
      this.sense.getBotBounds(),
      // 目的地ミッションは交差点で車線に関係なく最短方向へ曲がる（§17-1）
      { freeTurns: goalId.startsWith('mission_') },
    );
    if (!raw || !this.isLanePathClear(bot, raw, clearanceRadius)) return null;
    return this.isExcessiveMissionDetour(bot, goalId, goalX, goalY, raw) ? null : raw;
  }

  /**
   * 至近のミッション目的地に対し、車線経路が極端に大回り（ブロック 1 周など）になっていないか判定する（§16-2）。
   * @param bot 対象BOTプレイヤー
   * @param goalId 目標識別子
   * @param goalX 目標X座標
   * @param goalY 目標Y座標
   * @param path 評価する車線経路
   * @returns 大回り経路なら true
   */
  private isExcessiveMissionDetour(
    bot: PlayerEntity,
    goalId: string,
    goalX: number,
    goalY: number,
    path: PathPoint[],
  ): boolean {
    if (!goalId.startsWith('mission_')) return false;
    const directDist = Math.hypot(goalX - bot.x, goalY - bot.y);
    if (directDist > NEAR_MISSION_DETOUR_MAX_DIST || directDist <= 1e-3) return false;
    let len = 0;
    let px = bot.x;
    let py = bot.y;
    for (const p of path) {
      len += Math.hypot(p.x - px, p.y - py);
      px = p.x;
      py = p.y;
    }
    return len > directDist * NEAR_MISSION_DETOUR_RATIO;
  }

  /**
   * 探索結果に応じた経路キャッシュ再探索間隔（秒）を返す。
   * @param hasPath 経路が見つかったか
   * @param usedLaneGraph 車線グラフ経路を使用したか
   * @returns 再探索間隔（秒）
   */
  private computeRepathDelay(hasPath: boolean, usedLaneGraph: boolean): number {
    if (!hasPath) return 0.55 + this.world.random.next() * 0.25;
    if (usedLaneGraph) return VEHICLE_REPATH_BASE_SEC + this.world.random.next() * VEHICLE_REPATH_JITTER_SEC;
    return 0.35 + this.world.random.next() * 0.15;
  }

  /**
   * BOT用の A* 経路を再計算し、キャッシュへ保存する。
   * @param bot 対象BOTプレイヤー
   * @param goalId 目標識別子
   * @param goalX 目標X座標
   * @param goalY 目標Y座標
   * @param inVehicle BOTが車両に乗車中か
   * @param excludeVehicleId 経路探索時に除外する車両ID
   * @returns 更新された経路キャッシュ状態
   */
  private recomputeBotPath(
    bot: PlayerEntity,
    goalId: string,
    goalX: number,
    goalY: number,
    inVehicle: boolean,
    excludeVehicleId?: string | null,
  ): BotPathState {
    const clearanceRadius = inVehicle ? VEHICLE_PATH_CLEARANCE : FOOT_PATH_CLEARANCE;
    const bounds = this.sense.getBotBounds();
    const laneWaypoints = this.tryFindClearLanePath(bot, goalId, goalX, goalY, inVehicle, clearanceRadius);
    const gridGoal = this.clampGoalForGrid(bot, goalX, goalY);
    const waypoints =
      laneWaypoints ??
      this.pathfinder.findPath(bot.x, bot.y, gridGoal.x, gridGoal.y, {
        clearanceRadius,
        currentZ: bot.z,
        excludeVehicleId,
        preferRoad: inVehicle,
        playableBounds: bounds,
      });
    const cache: BotPathState = {
      targetId: goalId,
      goalX,
      goalY,
      waypoints,
      waypointIndex: 0,
      repathTimer: this.computeRepathDelay(waypoints.length > 0, laneWaypoints !== null),
      minCooldown: 0.15,
      inVehicle,
      laneRoute: laneWaypoints !== null,
    };
    this.pathCache.set(bot.id, cache);
    return cache;
  }

  /**
   * グリッド A* の探索距離上限（PATHFIND_MAX_TARGET_DIST）を超える目標を、自車から目標方向の中間点へ切り詰め、
   * プレイ可能境界の内側へクランプする（§15-1）。
   * @param bot 対象BOTプレイヤー
   * @param goalX 目標X座標
   * @param goalY 目標Y座標
   * @returns 探索用の目標座標
   */
  private clampGoalForGrid(bot: PlayerEntity, goalX: number, goalY: number): PathPoint {
    const dist = Math.hypot(goalX - bot.x, goalY - bot.y);
    if (dist <= PATHFIND_MAX_TARGET_DIST) return this.sense.clampToBotBounds(goalX, goalY);
    const ratio = (PATHFIND_MAX_TARGET_DIST - 2.0) / dist;
    return this.sense.clampToBotBounds(bot.x + (goalX - bot.x) * ratio, bot.y + (goalY - bot.y) * ratio);
  }

  /**
   * 指定目標座標までの A* ウェイポイントをキャッシュ付きで解決する。
   * @param bot 対象BOTプレイヤー
   * @param goalId 目標識別子
   * @param goalX 目標X座標
   * @param goalY 目標Y座標
   * @param dist 目標までの現在距離（m）
   * @param dt 経過時間（秒）
   * @param excludeVehicleId 経路探索時に除外する車両ID
   * @returns 次に目指すべき移動先座標
   */
  resolvePathWaypoint(
    bot: PlayerEntity,
    goalId: string,
    goalX: number,
    goalY: number,
    dist: number,
    dt: number,
    excludeVehicleId?: string | null,
  ): PathPoint {
    const inVehicle = Boolean(bot.vehicleId);
    // 乗車中で車線ネットワークがあれば実目標で車線経路を探索する（グリッド A* 時のみ切り詰め。§14-3）
    const useRawGoal = inVehicle && Boolean(this.world.laneNetwork);
    const eff = useRawGoal ? this.sense.clampToBotBounds(goalX, goalY) : this.clampGoalForGrid(bot, goalX, goalY);
    const effGoalX = eff.x;
    const effGoalY = eff.y;
    const validDist = useRawGoal ? dist : Math.min(dist, PATHFIND_MAX_TARGET_DIST);
    let cache = this.pathCache.get(bot.id);
    if (cache) {
      cache.repathTimer -= dt;
      cache.minCooldown = Math.max(0, cache.minCooldown - dt);
      this.extendKeptLaneRoute(bot, cache, goalId, effGoalX, effGoalY);
    }

    if (!this.isPathCacheValid(cache, goalId, effGoalX, effGoalY, validDist, inVehicle)) {
      if (this.repathsThisTick < MAX_REPATHS_PER_TICK) {
        this.repathsThisTick++;
        cache = this.recomputeBotPath(bot, goalId, effGoalX, effGoalY, inVehicle, excludeVehicleId);
        cache.isPartial = !inVehicle && dist > PATHFIND_MAX_TARGET_DIST;
      } else if (!cache) {
        return { x: effGoalX, y: effGoalY };
      }
    }

    return this.pickActiveWaypoint(bot, cache, inVehicle, effGoalX, effGoalY);
  }

  /**
   * 車線経路の再探索時期が来ても、目標が動かず車両が経路上にいるなら再探索を先送りする（§14-3）。
   * 約 1 秒ごとの再探索で毎回異なるルートが選ばれ、U ターンを繰り返して同じ区域を回るのを防ぐため。
   * @param bot 対象BOTプレイヤー
   * @param cache 経路キャッシュ
   * @param goalId 目標識別子
   * @param goalX 目標X座標
   * @param goalY 目標Y座標
   */
  private extendKeptLaneRoute(
    bot: PlayerEntity,
    cache: BotPathState,
    goalId: string,
    goalX: number,
    goalY: number,
  ): void {
    if (!cache.laneRoute || cache.repathTimer > 0 || cache.targetId !== goalId || !bot.vehicleId) return;
    if (Math.hypot(goalX - cache.goalX, goalY - cache.goalY) >= 2.5) return;
    const wps = cache.waypoints;
    const from = Math.max(1, cache.waypointIndex - 1);
    const end = Math.min(wps.length, cache.waypointIndex + LANE_ROUTE_KEEP_LOOKAHEAD);
    for (let i = from; i < end; i++) {
      if (distToSegment(bot.x, bot.y, wps[i - 1], wps[i]) <= LANE_ROUTE_KEEP_DIST_METERS) {
        cache.repathTimer = VEHICLE_REPATH_BASE_SEC;
        return;
      }
    }
  }

  /**
   * 経路キャッシュから車速に応じた先読み距離で次に目指すウェイポイントを選ぶ。
   * @param bot 対象BOTプレイヤー
   * @param cache 経路キャッシュ
   * @param inVehicle 乗車中フラグ
   * @param effGoalX 有効目標X座標
   * @param effGoalY 有効目標Y座標
   * @returns 次のウェイポイント（末尾到達時は有効目標座標）
   */
  private pickActiveWaypoint(
    bot: PlayerEntity,
    cache: BotPathState,
    inVehicle: boolean,
    effGoalX: number,
    effGoalY: number,
  ): PathPoint {
    const veh = inVehicle && bot.vehicleId ? this.world.vehicles.get(bot.vehicleId) : null;
    const speed = veh ? Math.hypot(veh.vx ?? 0, veh.vy ?? 0) : 0;
    const straightReach = inVehicle ? Math.max(2.6, Math.min(14.0, speed * 0.45)) : 1.2;
    if (veh) this.updateRouteSpeedLimit(bot, veh, cache);
    if (veh && cache.laneRoute)
      return this.pickLaneRoutePursuitPoint(bot, cache, speed, straightReach, effGoalX, effGoalY);
    while (cache.waypointIndex < cache.waypoints.length) {
      const wp = cache.waypoints[cache.waypointIndex];
      if (!this.isWaypointPassed(bot, veh, cache, straightReach)) {
        this.markFinalWaypointFlag(bot.id, inVehicle, cache.waypointIndex >= cache.waypoints.length - 1);
        return wp;
      }
      cache.waypointIndex++;
    }
    this.markFinalWaypointFlag(bot.id, inVehicle, true);
    return { x: effGoalX, y: effGoalY };
  }

  /**
   * 車道の外にいるか（車道の情報がないマップでは常に false）。
   * @param bot 対象BOTプレイヤー
   * @returns 車道の外なら true
   */
  private isOffRoad(bot: PlayerEntity): boolean {
    return this.world.roadSurfaces?.isRoad(bot.x, bot.y) === false;
  }

  /**
   * 経路の先のカーブと車道外への逸脱に合わせた車速の上限を記録する（§18-1・§18-2）。
   * @param bot 対象BOTプレイヤー
   * @param veh 乗車中車両
   * @param cache 経路キャッシュ
   */
  private updateRouteSpeedLimit(bot: PlayerEntity, veh: VehicleActor, cache: BotPathState): void {
    const spec = VEHICLES[veh.category];
    const brake = footBrakePower(spec);
    const limit = cornerSpeedLimit(bot.x, bot.y, cache.waypoints, cache.waypointIndex, spec.turnRate, brake);
    const offRoad = cache.laneRoute && this.isOffRoad(bot);
    this.botRouteSpeedLimit.set(bot.id, offRoad ? Math.min(limit, OFF_ROAD_MAX_SPEED) : limit);
  }

  /**
   * 乗車中に返却ウェイポイントが最終目標かどうかを記録する（§16-1）。
   * @param botId BOTのプレイヤーID
   * @param inVehicle 乗車中フラグ
   * @param isFinal 最終目標なら true
   */
  private markFinalWaypointFlag(botId: string, inVehicle: boolean, isFinal: boolean): void {
    if (inVehicle) this.botFinalTargetFlag.set(botId, isFinal);
  }

  /**
   * 車線経路を先読み追従するときの目標点を返す（§15-2）。
   * ウェイポイントの通過は線分への射影で判定し、狙う点は経路上で先読み距離だけ先の点とする（蛇行・周回の抑制）。
   * @param bot 対象BOTプレイヤー
   * @param cache 経路キャッシュ（車線経路）
   * @param speed 車速（m/s）
   * @param straightReach 最終ウェイポイントの到達判定距離（m）
   * @param effGoalX 有効目標X座標
   * @param effGoalY 有効目標Y座標
   * @returns 目標点（最終ウェイポイント到達後は有効目標座標）
   */
  private pickLaneRoutePursuitPoint(
    bot: PlayerEntity,
    cache: BotPathState,
    speed: number,
    straightReach: number,
    effGoalX: number,
    effGoalY: number,
  ): PathPoint {
    const wps = cache.waypoints;
    if (cache.waypointIndex >= wps.length) return { x: effGoalX, y: effGoalY };
    cache.waypointIndex = advanceLaneRouteIndex(bot.x, bot.y, wps, cache.waypointIndex);
    const last = wps[wps.length - 1];
    if (cache.waypointIndex === wps.length - 1 && Math.hypot(last.x - bot.x, last.y - bot.y) <= straightReach) {
      cache.waypointIndex = wps.length;
      this.botFinalTargetFlag.set(bot.id, true);
      return { x: effGoalX, y: effGoalY };
    }
    this.botFinalTargetFlag.set(bot.id, cache.waypointIndex >= wps.length - 1);
    const lookahead = pursuitLookahead(speed);
    const reach = this.isOffRoad(bot) ? Math.min(OFF_ROAD_MAX_LOOKAHEAD_METERS, lookahead) : lookahead;
    return pickPursuitPoint(bot.x, bot.y, wps, cache.waypointIndex, reach);
  }

  /**
   * 現在のウェイポイントを通過済み（到達または車体後方）とみなせるか判定する。
   * @param bot 対象BOTプレイヤー
   * @param veh 乗車中車両（徒歩時は null）
   * @param cache 経路キャッシュ
   * @param straightReach 直線区間の到達判定距離（m）
   * @returns 通過済みなら true
   */
  private isWaypointPassed(
    bot: PlayerEntity,
    veh: VehicleActor | null | undefined,
    cache: BotPathState,
    straightReach: number,
  ): boolean {
    const wp = cache.waypoints[cache.waypointIndex];
    const nextWp = cache.waypoints[cache.waypointIndex + 1];
    if (!nextWp) return Math.hypot(wp.x - bot.x, wp.y - bot.y) <= straightReach;
    if (veh && this.isWaypointBehindVehicle(veh, wp)) return true;
    if (veh && this.isWaypointInTurningCircle(veh, wp)) return true;
    const reachThreshold = veh && this.isSharpCorner(bot.x, bot.y, wp, nextWp) ? 2.6 : straightReach;
    return Math.hypot(wp.x - bot.x, wp.y - bot.y) <= reachThreshold;
  }

  /**
   * ウェイポイントが自車の最小旋回円の内側（このまま回っても届かない位置）にあるか判定する（§15-3）。
   * @param veh 乗車中車両
   * @param wp 判定対象のウェイポイント
   * @returns 旋回円の内側なら true
   */
  private isWaypointInTurningCircle(veh: VehicleActor, wp: PathPoint): boolean {
    const speed = Math.hypot(veh.vx ?? 0, veh.vy ?? 0);
    return isInsideTurningCircle(veh.x, veh.y, veh.angle, speed, wp.x, wp.y);
  }

  /**
   * ウェイポイントが車体後方の近距離（通過済み）にあるか判定する（§14-4）。
   * 距離のみの到達判定で後方の点へ引き返す（その場旋回する）のを防ぐため。
   * @param veh 乗車中車両
   * @param wp 判定対象のウェイポイント
   * @returns 車体後方 8m 以内なら true
   */
  private isWaypointBehindVehicle(veh: VehicleActor, wp: PathPoint): boolean {
    const dx = wp.x - veh.x;
    const dy = wp.y - veh.y;
    if (Math.hypot(dx, dy) > VEHICLE_BEHIND_WAYPOINT_SKIP_METERS) return false;
    return dx * Math.cos(veh.angle) + dy * Math.sin(veh.angle) < 0;
  }

  /**
   * 現在位置からウェイポイントを経由して次ウェイポイントへ向かう角度変化が大きいか（急カーブか）を判定する。
   * @param px 現在X座標
   * @param py 現在Y座標
   * @param wp 現在のウェイポイント
   * @param nextWp 次のウェイポイント
   * @returns 急カーブ（角度差 0.35 rad 超）なら true
   */
  private isSharpCorner(px: number, py: number, wp: PathPoint, nextWp: PathPoint): boolean {
    const a1 = Math.atan2(wp.y - py, wp.x - px);
    const a2 = Math.atan2(nextWp.y - wp.y, nextWp.x - wp.x);
    const diff = Math.abs(Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1)));
    return diff > 0.35;
  }
}
