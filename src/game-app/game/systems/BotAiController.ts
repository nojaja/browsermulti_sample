import { TileType } from '../../../map/MapData';
import { InputAction, type PlayerInputState } from '../../input/InputManager';
import { PLAYER_CONFIG, WEAPONS, type WeaponId } from '../constants';
import type { NpcPedestrian, PickupEntity, PlayerEntity, VehicleActor, IWorldState as WorldState } from '../WorldTypes';
import { FLEE_RULES } from './bot/BotGoalStack';
import { computeMissionApproach, missionArrivalRadius } from './bot/BotMissionApproach';
import { advanceLaneRouteIndex, isInsideTurningCircle, pickPursuitPoint, pursuitLookahead } from './bot/BotPursuit';
import { type BotGoalDebugInfo, type BotGoalDecision, BotScoreStrategist } from './bot/BotScoreStrategist';
import { findLaneGraphPath, type LaneBounds } from './BotLaneRouter';
import { BotPathfinder, PATHFIND_MAX_TARGET_DIST, type PathPoint } from './BotPathfinder';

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
}

const MAX_REPATHS_PER_TICK = 1;
const VEHICLE_PATH_CLEARANCE = 1.6;
const FOOT_PATH_CLEARANCE = 0.5;
const VEHICLE_LOW_HP_RATIO = 0.25;
const VEHICLE_EXIT_COOLDOWN_SEC = 4.0;
const REVERSE_HOLD_SEC = 0.45;
const REVERSE_HOLD_ESCALATED_SEC = 0.85;
const REVERSE_CLEAR_RESET_SEC = 1.0;
const VEHICLE_PROGRESS_WINDOW_SEC = 2.6;
const VEHICLE_MISSION_PROGRESS_WINDOW_SEC = 5.0;
const VEHICLE_MISSION_STUCK_SEC = 2.8;
const VEHICLE_STUCK_SEC = 1.2;
const VEHICLE_PROGRESS_MIN_METERS = 1.5;
const VEHICLE_STEER_DEADZONE_RAD = 0.05;
const VEHICLE_STEER_DAMPING = 0.1;
const VEHICLE_STEER_LOW_GAIN = 1.45;
const VEHICLE_STEER_MIN_GAIN = 0.65;
/** 強制降車した車両を再搭乗候補から除外する期間（秒。§16-2） */
const BOT_STUCK_VEHICLE_BLACKLIST_SEC = 20.0;
/** 車両ミッション目的地への最短到達距離が改善しない許容時間（秒。§16-2） */
const VEHICLE_MISSION_NO_PROGRESS_SEC = 25.0;
/** 至近ミッション目的地で大回り車線経路を棄却する直線距離上限（m。§16-2） */
const NEAR_MISSION_DETOUR_MAX_DIST = 25.0;
/** 至近ミッション目的地で大回り車線経路とみなす総延長/直線距離倍率（§16-2） */
const NEAR_MISSION_DETOUR_RATIO = 2.5;
/** 目標が後方とみなす角度差（§14-4） */
const VEHICLE_TURNAROUND_ANGLE_RAD = Math.PI * 0.6;
/** 切り返しを行う最大車速（m/s。§14-4） */
const VEHICLE_TURNAROUND_MAX_SPEED = 6.0;
/** 切り返しの後退保持時間（秒。§14-4） */
const VEHICLE_TURNAROUND_REVERSE_SEC = 0.8;
/** 切り返し開始から次の切り返しを許可するまでの時間（秒。後退できない場所での後退連発防止。§14-4） */
const VEHICLE_TURNAROUND_COOLDOWN_SEC = 2.3;
/** Bot の移動目標・経路を収めるプレイ可能境界からの内側余白（m。§15-1） */
const BOT_PLAYABLE_MARGIN_METERS = 3.0;
/** 最終目標が旋回円の内側にあるときブレーキで減速する車速の範囲（m/s。§16-2） */
const TURN_CIRCLE_COAST_MIN_SPEED = 5.0;
const TURN_CIRCLE_COAST_MAX_SPEED = 14.0;
/** 通過済みとして飛ばす車体後方ウェイポイントの最大距離（m。§14-4） */
const VEHICLE_BEHIND_WAYPOINT_SKIP_METERS = 8.0;
const VEHICLE_REPATH_BASE_SEC = 1.0;
const VEHICLE_REPATH_JITTER_SEC = 0.3;
/** 車線経路を維持できる、経路の線分までの最大距離（m。減速廃止に伴うカーブ膨らみを許容。§16-1） */
const LANE_ROUTE_KEEP_DIST_METERS = 12.0;
/** 車線経路の維持判定で見る現在ウェイポイント前後の線分数 */
const LANE_ROUTE_KEEP_LOOKAHEAD = 3;
const VEHICLE_HEIGHT_DIFF_EXIT_METERS = 2.0;
const AVOID_SIDE_LOCK_SEC = 1.6;
const AVOID_HOLD_SEC = 0.3;
const SHORT_STUCK_ESCAPE_SEC = 1.4;
const STUCK_RADIUS_METERS = 0.8;
const LONG_STUCK_WINDOW_SEC = 6.0;
const LONG_STUCK_RADIUS_METERS = 5.0;
const OSCILLATION_WINDOW_SEC = 8.0;
const OSCILLATION_NET_DISP_MAX_METERS = 8.0;
const OSCILLATION_TRAVEL_MIN_METERS = 12.0;
/** 車両の往復ループ判定: 正味変位上限・累積移動下限（m。§14-5） */
const VEHICLE_OSCILLATION_NET_DISP_MAX_METERS = 10.0;
const VEHICLE_OSCILLATION_TRAVEL_MIN_METERS = 20.0;

/** 往復ループ判定用の移動ウィンドウ */
interface OscillationWindow {
  windowStartX: number;
  windowStartY: number;
  windowTimer: number;
  windowTravel: number;
  prevX: number;
  prevY: number;
}
const ROAD_ESCAPE_DURATION_SEC = 3.5;
const ROAD_ESCAPE_SEARCH_RADII: readonly number[] = [6, 12, 18, 26, 36, 48];
const ROAD_ESCAPE_DIRECTIONS = 16;
const ROAM_WAYPOINT_REACH_METERS = 4.0;
const ROAM_MIN_DIST_METERS = 24.0;
const ROAM_MAX_DIST_METERS = 56.0;
const EXPLOSIVE_SAFE_RANGE_METERS = 7.5;
const EXPLOSIVE_SHOT_LOS_RADIUS = 0.55;
const FIRE_HOLD_SEC = 0.28;
const TYPE1_TURN_RATE_RAD_PER_SEC = 4.2;
const TYPE1_STEER_DEADZONE_RAD = 0.06;
const TYPE1_STEER_GAIN = 1.8;
const TYPE1_MOVE_START_ANGLE = Math.PI * 0.48;
const TYPE1_MOVE_STOP_ANGLE = Math.PI * 0.68;
const TYPE1_SLOW_TURN_ANGLE = Math.PI * 0.42;
const LOW_HP_SEEK_RATIO = 0.4;
const WEAPON_UPGRADE_SEARCH_DIST = 15.0;
const LOW_AMMO_RATIO = 0.3;
const CLOSE_COMBAT_INTERRUPT_DIST = 12.0;
const TARGET_SWITCH_DIST_DELTA = 6.0;
const AIM_REVERSE_MAX_DIST_METERS = 11.0;
const EVASION_JUMP_CHANCE = 0.3;
/** 進路をふさぐ車両を調べる前方の距離 [m]（§17-10） */
const VEHICLE_HOP_PROBE_METERS = [0.9, 1.8] as const;
/** 前方の判定点の半径 [m] */
const VEHICLE_HOP_PROBE_RADIUS = 0.3;
/** 車両の上面が足元よりこれ以上高ければ進路をふさぐとみなす [m] */
const VEHICLE_HOP_MIN_HEIGHT = 0.25;
/** 乗り込む車両までこの距離以内ではジャンプしない [m] */
const VEHICLE_HOP_ENTER_SUPPRESS_DIST = 8;
const EVASION_JUMP_COOLDOWN_SEC = 1.6;
const EVASION_JUMP_RANGE_METERS = 18.0;
const MISSION_COMBAT_INTERRUPT_DIST = 5.0;
const MISSION_FOOT_THREAT_DIST = 8.0;
const MISSION_VEHICLE_SEARCH_DIST = 48.0;
/** 到着半径に対する停滞判定免除範囲の比率（停車保持中の誤降車防止。§14-1） */
const MISSION_HOLD_STUCK_EXEMPT_RATIO = 1.2;
const MISSION_WAIT_PHASES: ReadonlySet<string> = new Set(['boarding', 'waiting_passenger', 'alighting']);
const POLICE_PED_THREAT_DIST = 16.0;
/** 検知済み警官の脅威継続距離（ヒステリシス。§14-2） */
const POLICE_PED_THREAT_RELEASE_DIST = 20.0;
/** 警官検知が途切れても逃走を保持する時間（秒。§14-2） */
const POLICE_THREAT_HOLD_SEC = 1.0;
/** 確保中の車両から乗り換える最小の距離短縮（m。§14-2） */
const MISSION_VEHICLE_SWITCH_DELTA = 6.0;
const POLICE_VEH_THREAT_DIST = 22.0;
const POLICE_PED_ROLES: ReadonlySet<string> = new Set(['cop', 'swat_trooper', 'agent', 'soldier']);
const SHOT_LOS_STEP_METERS = 0.75;
const SHOT_LOS_RADIUS = 0.2;
const DEFAULT_BULLET_SPEED = 45;
const EXPLOSIVE_WEAPON_IDS: ReadonlySet<string> = new Set(['rocket', 'grenade', 'molotov']);
const BULLET_SPEED_BY_WEAPON: Readonly<Record<string, number>> = {
  rocket: 28,
  flamethrower: 16,
};
const WEAPON_RANK: Readonly<Record<string, number>> = {
  fist: 0,
  pistol: 1,
  dual_pistol: 2,
  smg: 3,
  shotgun: 3,
  flamethrower: 3,
  electro: 3,
  machine_gun: 4,
  rocket: 4,
};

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
 * 目的が相手を倒しに行くもの（狩り・反撃）か。
 * @param strategy 目的
 * @returns 狩り・反撃なら true
 */
function isPursuitGoal(strategy: BotGoalDecision): strategy is { kind: 'hunt' | 'retaliate'; targetId: string } {
  return strategy.kind === 'hunt' || strategy.kind === 'retaliate';
}

/**
 * Bot プレイヤーの意思決定（逃走・武器探索・車両搭乗/轢殺・戦闘）と入力生成を担当するコントローラ。
 */
export class BotAiController {
  private readonly pathfinder: BotPathfinder;
  private readonly pathCache = new Map<string, BotPathState>();
  /** スコア戦の行動選択（性格・イレギュラー行動。game_rules_and_master_data §5.2） */
  private readonly scoreStrategist: BotScoreStrategist;
  private repathsThisTick = 0;

  /**
   * ティック開始時にフレーム内 A* 再計算予算をリセットする。
   */
  beginTick(): void {
    this.repathsThisTick = 0;
  }

  /**
   * Bot の現在の目標と目的スタックを返す（隠しモードの参照モード F4 表示用。replay_and_free_camera_spec §5.2）。
   * @param botId Bot ID
   * @returns 表示用情報（この端末でまだ判断していなければ null）
   */
  describeGoals(botId: string): BotGoalDebugInfo | null {
    const info = this.scoreStrategist.debugInfoOf(botId);
    if (!info) return null;
    return { ...info, pathTargetId: this.pathCache.get(botId)?.targetId ?? null };
  }

  /**
   * BOT AIコントローラの初期化。
   * ワールド状態への参照を保持してBOTの周辺探索と入力生成を行えるようにする。
   * BOT制御ロジックをワールド状態本体から分離するため。
   * @param world ワールド状態インターフェース
   */
  constructor(private readonly world: WorldState) {
    this.pathfinder = new BotPathfinder(world);
    this.scoreStrategist = new BotScoreStrategist(world);
  }

  /**
   * 狩り・反撃を目的にしていなければ、乗車中のミッション遂行入力を返す（§5.2 4.）。
   * @param bot 対象BOTプレイヤー
   * @param strategy スコア戦の判断
   * @param nearestPlayerDist 最寄り他プレイヤーまでの距離
   * @param dt 経過時間（秒）
   * @returns ミッション実行入力（狩り中・対象外時は null）
   */
  private tryComputeVehicleMissionInputUnlessHunting(
    bot: PlayerEntity,
    strategy: BotGoalDecision,
    nearestPlayerDist: number,
    dt: number,
  ): PlayerInputState | null {
    if (isPursuitGoal(strategy)) return null;
    return this.tryComputeVehicleMissionInput(bot, nearestPlayerDist, dt);
  }

  /**
   * 狩り・反撃を目的にしていなければ、徒歩でミッション車両を確保する入力を返す（§5.2 4.）。
   * @param bot 対象BOTプレイヤー
   * @param strategy スコア戦の判断
   * @param nearest 最寄り他プレイヤー情報
   * @param nearest.player 最寄り他プレイヤー
   * @param nearest.dist 最寄り他プレイヤー距離
   * @param dt 経過時間（秒）
   * @returns 車両確保・奪取入力（狩り中・不要時は null）
   */
  private tryComputeMissionVehicleSeekInputUnlessHunting(
    bot: PlayerEntity,
    strategy: BotGoalDecision,
    nearest: { player: PlayerEntity; dist: number },
    dt: number,
  ): PlayerInputState | null {
    if (isPursuitGoal(strategy)) return null;
    return this.tryComputeMissionVehicleSeekInput(bot, nearest, dt);
  }

  /**
   * 乗車中の目的が轢き殺し・逃走なら、その入力を返す（§5.2 4.）。
   * @param bot 対象BOTプレイヤー
   * @param strategy 目的
   * @param dt 経過時間（秒）
   * @returns 運転入力（それ以外の目的・相手不在なら null）
   */
  private tryComputeVehicleGoalInput(
    bot: PlayerEntity,
    strategy: BotGoalDecision,
    dt: number,
  ): PlayerInputState | null {
    if (strategy.kind !== 'run_over' && strategy.kind !== 'flee') return null;
    const target = this.world.players.get(strategy.targetId);
    if (!target) return null;
    if (strategy.kind === 'flee') return this.driveAwayFrom(bot, target.x, target.y, 'flee', dt);
    return this.computeRunOverInput(bot, target, dt);
  }

  /**
   * 轢き殺しの相手へ車で突っ込む入力を返す。ミッションへ向かわず、戦闘のための降車もしない。
   * @param bot 対象BOTプレイヤー
   * @param target 相手
   * @param dt 経過時間（秒）
   * @returns 運転入力
   */
  private computeRunOverInput(bot: PlayerEntity, target: PlayerEntity, dt: number): PlayerInputState {
    bot.botTargetId = target.id;
    bot.botTargetTimer = Math.max(bot.botTargetTimer ?? 0, 1.0);
    bot.botVehiclePhase = 'ram';
    const dist = Math.hypot(target.x - bot.x, target.y - bot.y);
    const moveTarget = this.resolveMoveTargetPoint(bot, target, dist, dt);
    return this.driveBotTowards(bot, moveTarget.x, moveTarget.y, false, dt, this.shouldSuppressRamReverse(bot, dist));
  }

  /**
   * 目的が狩り・反撃なら、その相手を攻撃対象に固定する。
   * @param bot 対象BOTプレイヤー
   * @param strategy 目的
   */
  private lockHuntTarget(bot: PlayerEntity, strategy: BotGoalDecision): void {
    if (!isPursuitGoal(strategy)) return;
    if (bot.botTargetId !== strategy.targetId) bot.botTargetTimer = 0;
    bot.botTargetId = strategy.targetId;
    bot.botTargetTimer = Math.max(bot.botTargetTimer ?? 0, 1.0);
  }

  /**
   * 車両が低HP・誘爆中・カーボム作動中など爆発危険状態かを判定する。
   * @param v 対象車両
   * @returns 危険状態なら true
   */
  private isVehicleDangerous(v: VehicleActor): boolean {
    const lowHp = typeof v.maxHp === 'number' && v.maxHp > 0 && v.hp < v.maxHp * VEHICLE_LOW_HP_RATIO;
    const chainArmed = (v.chainExplosionTimer ?? 0) > 0;
    const bombArmed = (v.bombTimer ?? 0) > 0;
    return lowHp || chainArmed || bombArmed;
  }

  /**
   * 徒歩移動で指定座標が建物・壁または水域により通行不可か判定する。
   * @param x X座標
   * @param y Y座標
   * @param radius 衝突半径
   * @param z 現在Z高度
   * @returns 通行不可なら true
   */
  private isFootPosBlocked(x: number, y: number, radius: number, z?: number): boolean {
    if (this.world.isPointBlocked(x, y, radius, z)) return true;
    const tile = this.world.getTileAtWorld?.(x, y);
    return tile === TileType.WATER;
  }

  /**
   * 最寄り搭乗可能車両検索。
   * 指定座標から最大距離以内にある未爆発・安全・非列車・非ブラックリスト・境界内の車両のうち最も近いものを返す。
   * 素手時や移動時・ミッション時の車両確保判断に利用するため。
   * @param px 基準X座標
   * @param py 基準Y座標
   * @param maxDist 探索最大距離
   * @param allowNpcOccupied NPC 運転車両（警察・他プレイヤー運転車を除く）も奪取対象に含めるか
   * @param skipIds 候補から外す車両 ID（Bot が目的地へ届けた車両。game_rules_and_master_data §5.2 5.）
   * @returns 最寄りの搭乗可能車両（存在しない場合は null）
   */
  findNearestAvailableVehicle(
    px: number,
    py: number,
    maxDist: number,
    allowNpcOccupied = false,
    skipIds?: ReadonlySet<string>,
  ): VehicleActor | null {
    const bounds = this.getBotBounds();
    let best: VehicleActor | null = null;
    let bestDist = maxDist;
    for (const v of this.world.vehicles.values()) {
      if (skipIds?.has(v.id) || !this.isVehicleAvailableForBot(v, bounds, allowNpcOccupied)) continue;
      const d = Math.hypot(v.x - px, v.y - py);
      if (d < bestDist) {
        bestDist = d;
        best = v;
      }
    }
    return best;
  }

  /**
   * 座標が指定矩形境界の内側にあるか判定する。
   * @param x X座標
   * @param y Y座標
   * @param bounds 矩形境界（null なら常に true）
   * @returns 内側なら true
   */
  private isInsideOptionalBounds(x: number, y: number, bounds: LaneBounds | null): boolean {
    return !bounds || (x >= bounds.minX && x <= bounds.maxX && y >= bounds.minY && y <= bounds.maxY);
  }

  /**
   * 指定車両が搭乗候補として有効（未爆発・安全・非ブラックリスト・境界内・搭乗可能）か判定する。
   * @param v 対象車両
   * @param bounds Bot 用プレイ可能境界
   * @param allowNpcOccupied NPC 運転車両の奪取を許可するか
   * @returns 候補なら true
   */
  private isVehicleAvailableForBot(v: VehicleActor, bounds: LaneBounds | null, allowNpcOccupied: boolean): boolean {
    if (v.exploded || v.category === 'train' || this.isVehicleDangerous(v)) return false;
    if ((this.botStuckVehicleBlacklist.get(v.id) ?? 0) > 0) return false;
    return this.isInsideOptionalBounds(v.x, v.y, bounds) && this.isVehicleClaimable(v, allowNpcOccupied);
  }

  /**
   * 車両確保（ミッション用）で目指す車両を、確保中の車両を優先して選ぶ（§14-2）。
   * 確保中の車両が引き続き搭乗可能なら維持し、新しい候補が 6m 以上近い場合のみ切り替える。
   * 毎ティック最寄りを選び直して目標が入れ替わり、徒歩で向き直しを繰り返すのを防ぐため。
   * 自分が目的地へ届けた車両は選ばない（game_rules_and_master_data §5.2 5.）。
   * @param bot 対象BOTプレイヤー
   * @returns 目指す車両（候補なしなら null）
   */
  private pickStickyMissionVehicle(bot: PlayerEntity): VehicleActor | null {
    const delivered = bot.deliveredVehicleIds;
    const nearest = this.findNearestAvailableVehicle(bot.x, bot.y, MISSION_VEHICLE_SEARCH_DIST, true, delivered);
    const keptId = this.botSeekVehicleId.get(bot.id);
    const kept = keptId && !delivered?.has(keptId) ? this.world.vehicles.get(keptId) : undefined;
    const keepValid =
      kept !== undefined &&
      !kept.exploded &&
      !this.isVehicleDangerous(kept) &&
      this.isVehicleClaimable(kept, true) &&
      Math.hypot(kept.x - bot.x, kept.y - bot.y) <= MISSION_VEHICLE_SEARCH_DIST;
    const chosen =
      keepValid &&
      (!nearest ||
        Math.hypot(nearest.x - bot.x, nearest.y - bot.y) >
          Math.hypot(kept.x - bot.x, kept.y - bot.y) - MISSION_VEHICLE_SWITCH_DELTA)
        ? kept
        : nearest;
    if (chosen) this.botSeekVehicleId.set(bot.id, chosen.id);
    else this.botSeekVehicleId.delete(bot.id);
    return chosen;
  }

  /**
   * 指定車両が搭乗・奪取対象として有効か判定する。
   * @param v 対象車両
   * @param allowNpcOccupied NPC 運転車両の奪取を許可するか
   * @returns 搭乗・奪取可能な場合は true
   */
  private isVehicleClaimable(v: VehicleActor, allowNpcOccupied: boolean): boolean {
    if (v.driverId === null) return true;
    if (!allowNpcOccupied || v.isPoliceNpc) return false;
    return !this.world.players.has(v.driverId);
  }

  /**
   * 車両操舵時の後退ヒステリシス状態を更新し、後退継続中なら使用する操舵値を返す。
   * @param bot 対象BOTプレイヤー
   * @param v 乗車中車両（徒歩時は null）
   * @param diff 目標角との角度差
   * @param frontBlocked 前方障害物の有無
   * @param exitCar 降車指示か
   * @param dt 経過時間（秒）
   * @param turnAround 目標が後方かつ低速で切り返しが必要か（§14-4）
   * @returns 後退継続状態（後退しない場合は null）
   */
  private updateVehicleReverseState(
    bot: PlayerEntity,
    v: VehicleActor | null | undefined,
    diff: number,
    frontBlocked: boolean,
    exitCar: boolean,
    dt: number,
    turnAround = false,
  ): { steer: number } | null {
    if (exitCar || !v) {
      this.botVehicleReverse.delete(bot.id);
      this.botVehicleReverseEscalation.delete(bot.id);
      return null;
    }
    const existing = this.botVehicleReverse.get(bot.id);
    if (frontBlocked) {
      const rearBlocked = this.world.isPointBlocked(
        v.x - Math.cos(v.angle) * 2.5,
        v.y - Math.sin(v.angle) * 2.5,
        0.85,
        v.z,
      );
      if (rearBlocked) {
        this.botVehicleReverse.delete(bot.id);
        return null;
      }
      return this.holdReverseWhileBlocked(bot.id, existing, diff, dt);
    }
    if (!existing && turnAround && (this.botTurnaroundCooldown.get(bot.id) ?? 0) <= 0) {
      // 全開旋回ではなく反対操舵で後退して車体の向きを目標へ寄せる
      this.botVehicleReverse.set(bot.id, { timer: VEHICLE_TURNAROUND_REVERSE_SEC, steer: -diff });
      this.botTurnaroundCooldown.set(bot.id, VEHICLE_TURNAROUND_COOLDOWN_SEC);
      return { steer: -diff };
    }
    if (!existing) {
      this.tickReverseClearReset(bot.id, dt);
      return null;
    }
    existing.timer -= dt;
    if (existing.timer <= 0) {
      this.botVehicleReverse.delete(bot.id);
      return null;
    }
    return { steer: existing.steer };
  }

  /**
   * 前方非遮蔽が一定時間継続したときに後退エスカレーション連続回数をリセットする。
   * @param botId BOTのプレイヤーID
   * @param dt 経過時間（秒）
   */
  private tickReverseClearReset(botId: string, dt: number): void {
    const esc = this.botVehicleReverseEscalation.get(botId);
    if (!esc) return;
    esc.clearTimer += dt;
    if (esc.clearTimer >= REVERSE_CLEAR_RESET_SEC) {
      this.botVehicleReverseEscalation.delete(botId);
    }
  }

  /**
   * 前方遮蔽時の後退ステートを維持または再設定する。
   * 連続遮蔽（2回目以降）は保持時間を延長して壁から確実に離脱する。
   * @param botId BOTのプレイヤーID
   * @param existing 既存の後退ステート
   * @param diff 目標角との角度差
   * @param dt 経過時間（秒）
   * @returns 継続する操舵値
   */
  private holdReverseWhileBlocked(
    botId: string,
    existing: { timer: number; steer: number } | undefined,
    diff: number,
    dt: number,
  ): { steer: number } {
    if (existing) {
      existing.timer -= dt;
      if (existing.timer > 0) return { steer: existing.steer };
    } else {
      const esc = this.botVehicleReverseEscalation.get(botId) ?? { streak: 0, clearTimer: 0 };
      esc.streak += 1;
      esc.clearTimer = 0;
      this.botVehicleReverseEscalation.set(botId, esc);
    }
    const streak = this.botVehicleReverseEscalation.get(botId)?.streak ?? 1;
    const holdSec = streak >= 2 ? REVERSE_HOLD_ESCALATED_SEC : REVERSE_HOLD_SEC;
    const fallbackSteer = Math.abs(diff) < 0.15 ? 0.8 : -diff;
    const steer = existing ? existing.steer : fallbackSteer;
    this.botVehicleReverse.set(botId, { timer: holdSec, steer });
    return { steer };
  }

  /**
   * 速度に応じた前進スロットル入力を算出する。
   * Bot は交差点・カーブで一時停止や徐行を行わないため、前進時は常にフルスロットルを返す（§16-1）。
   * @returns 前進スロットル入力（-1）
   */
  private computeForwardThrottle(): number {
    return -1;
  }

  /**
   * BOT車両操舵入力生成。
   * 指定された目標座標へ向かって車両を運転する入力状態を生成し、必要に応じて降車アクションを付与する。
   * 乗車中の体当たり追跡や敵前での降車遷移を統一的に入力へ変換するため。
   * @param bot 対象BOTプレイヤー
   * @param targetX 目標X座標
   * @param targetY 目標Y座標
   * @param exitCar 降車入力を行う場合は true
   * @param dt 経過時間（秒）
   * @param suppressWallReverse 目標が至近の体当たり対象であり奥壁での後退を抑止するか
   * @returns 生成されたプレイヤー入力状態
   */
  driveBotTowards(
    bot: PlayerEntity,
    targetX: number,
    targetY: number,
    exitCar = false,
    dt = 0,
    suppressWallReverse = false,
  ): PlayerInputState {
    const v = bot.vehicleId ? this.world.vehicles.get(bot.vehicleId) : null;
    const baseAngle = v ? v.angle : bot.angle;
    const desired = Math.atan2(targetY - bot.y, targetX - bot.x);
    const diff = Math.atan2(Math.sin(desired - baseAngle), Math.cos(desired - baseAngle));
    const frontBlocked = !suppressWallReverse && Boolean(v) && this.isVehicleFrontBlocked(v as VehicleActor);
    const speed = v ? Math.hypot(v.vx ?? 0, v.vy ?? 0) : 0;
    const turnAround = Boolean(v) && !exitCar && this.canTurnAround(v as VehicleActor, diff, speed);
    const reverseState = this.updateVehicleReverseState(bot, v, diff, frontBlocked, exitCar, dt, turnAround);
    const shouldReverse = reverseState !== null;
    const steerDiff = reverseState ? reverseState.steer : diff;
    const moveX = this.computeVehicleSteer(bot.id, steerDiff, speed, shouldReverse, dt);
    const isFinalTarget = this.takeIsFinalWaypoint(bot.id);
    const moveY = exitCar ? 0 : this.resolveVehicleThrottle(v, speed, shouldReverse, targetX, targetY, isFinalTarget);
    const actions = exitCar && !bot.lastEnterExitPressed ? InputAction.ENTER_EXIT : 0;
    return {
      seq: 0,
      moveX,
      moveY,
      aimAngle: desired,
      actions,
    };
  }

  /**
   * 乗車中のスロットル入力（後退・前進・旋回円内ブレーキ）を決める（§16-1・§16-2）。
   * @param v 乗車中車両（徒歩時は null）
   * @param speed 車速（m/s）
   * @param shouldReverse 後退中か
   * @param targetX 目標X座標
   * @param targetY 目標Y座標
   * @param isFinalTarget 目標点が最終目標か（中間ウェイポイント時は旋回円ブレーキを抑止）
   * @returns moveY（後退・ブレーキは +1、前進は負）
   */
  private resolveVehicleThrottle(
    v: VehicleActor | null | undefined,
    speed: number,
    shouldReverse: boolean,
    targetX: number,
    targetY: number,
    isFinalTarget = true,
  ): number {
    if (shouldReverse) return 1;
    const forward = this.computeForwardThrottle();
    return v && isFinalTarget ? this.capThrottleForPath(v, speed, targetX, targetY, forward) : forward;
  }

  /**
   * 経路選択で設定した「現在の目標点が最終目標か」を取り出す（1 回限り。未設定時は true）。
   * 中間ウェイポイントへの進入時に旋回円ブレーキで失速しないようにするため（§16-1・§16-2）。
   * @param botId BOTのプレイヤーID
   * @returns 最終目標なら true
   */
  private takeIsFinalWaypoint(botId: string): boolean {
    const val = this.botFinalTargetFlag.get(botId);
    this.botFinalTargetFlag.delete(botId);
    return val ?? true;
  }

  /**
   * 車体前方 2.5m が静的障害物で塞がれているか判定する。
   * @param v 乗車中車両
   * @returns 塞がれていれば true
   */
  private isVehicleFrontBlocked(v: VehicleActor): boolean {
    return this.world.isPointBlocked(v.x + Math.cos(v.angle) * 2.5, v.y + Math.sin(v.angle) * 2.5, 0.85, v.z);
  }

  /**
   * 目標が後方かつ低速で車体後方が空いており、切り返し（後退）できるか判定する（§14-4）。
   * @param v 乗車中車両
   * @param diff 目標との角度差（rad）
   * @param speed 車速（m/s）
   * @returns 切り返せるなら true
   */
  private canTurnAround(v: VehicleActor, diff: number, speed: number): boolean {
    if (Math.abs(diff) <= VEHICLE_TURNAROUND_ANGLE_RAD || speed >= VEHICLE_TURNAROUND_MAX_SPEED) return false;
    return !this.world.isPointBlocked(v.x - Math.cos(v.angle) * 2.5, v.y - Math.sin(v.angle) * 2.5, 0.85, v.z);
  }

  /**
   * 最終目標が最小旋回円の内側にある場合のみブレーキで減速する（§16-2）。
   * 交差点・カーブ手前での徐行・一時停止は行わない（§16-1）。
   * @param v 乗車中車両
   * @param speed 車速（m/s）
   * @param targetX 目標X座標
   * @param targetY 目標Y座標
   * @param moveY 前進スロットル入力
   * @returns 調整後の moveY（旋回円内ブレーキ時は +1）
   */
  private capThrottleForPath(v: VehicleActor, speed: number, targetX: number, targetY: number, moveY: number): number {
    return this.shouldBrakeForTurningCircle(v, speed, targetX, targetY) ? 1 : moveY;
  }

  /**
   * 目標が最小旋回円の内側にあり、このまま全舵で回っても届かない速度か判定する（§16-2）。
   * ブレーキで減速して旋回半径を小さくし、目的地周囲の無限周回を防ぐため。
   * @param v 乗車中車両
   * @param speed 車速（m/s）
   * @param targetX 目標X座標
   * @param targetY 目標Y座標
   * @returns ブレーキすべきなら true
   */
  private shouldBrakeForTurningCircle(v: VehicleActor, speed: number, targetX: number, targetY: number): boolean {
    if (speed <= TURN_CIRCLE_COAST_MIN_SPEED || speed > TURN_CIRCLE_COAST_MAX_SPEED) return false;
    return isInsideTurningCircle(v.x, v.y, v.angle, speed, targetX, targetY);
  }

  /**
   * 車両操舵量（moveX）をデッドゾーン・速度連動ゲイン・角速度ダンピング（D項）で算出する。
   * @param botId BOTのプレイヤーID
   * @param steerDiff 目標角との角度差（rad）
   * @param speed 現在車速（m/s）
   * @param shouldReverse 後退中かどうか
   * @param dt 経過時間（秒）
   * @returns クランプ済み操舵入力（-1〜1）
   */
  private computeVehicleSteer(
    botId: string,
    steerDiff: number,
    speed: number,
    shouldReverse: boolean,
    dt: number,
  ): number {
    if (!shouldReverse && Math.abs(steerDiff) < VEHICLE_STEER_DEADZONE_RAD) {
      this.botLastSteerError.set(botId, steerDiff);
      return 0;
    }
    const baseGain =
      speed <= 14 ? 2.0 : Math.max(VEHICLE_STEER_MIN_GAIN, VEHICLE_STEER_LOW_GAIN - Math.max(0, speed - 14) * 0.055);
    const steerGain = shouldReverse ? 2.0 : baseGain;
    const prevErr = this.botLastSteerError.get(botId) ?? steerDiff;
    this.botLastSteerError.set(botId, steerDiff);
    const errDelta = steerDiff - prevErr;
    const isWaypointJump = Math.abs(errDelta) > 0.25;
    const applyDamping = !shouldReverse && speed > 14 && !isWaypointJump && dt > 1e-4;
    const dErr = applyDamping ? Math.max(-4, Math.min(4, errDelta / dt)) : 0;
    const damping = dErr * VEHICLE_STEER_DAMPING;
    return Math.max(-1, Math.min(1, steerDiff * steerGain + damping));
  }

  /**
   * 生存中の敵対プレイヤー収集。
   * BOT 自身を除く生存プレイヤーを距離昇順で返す。
   * computeBotInput の探索ロジックを分離して可読性を高めるため切り出している。
   * @param bot 対象BOTプレイヤー
   * @returns 距離順にソートされた他プレイヤー配列
   */
  private collectAliveOpponents(bot: PlayerEntity): Array<{ player: PlayerEntity; dist: number }> {
    const others: Array<{ player: PlayerEntity; dist: number }> = [];
    for (const other of this.world.players.values()) {
      if (other.id === bot.id || !other.alive) continue;
      others.push({ player: other, dist: Math.hypot(other.x - bot.x, other.y - bot.y) });
    }
    others.sort((a, b) => a.dist - b.dist);
    return others;
  }

  /**
   * 乗車中BOTの行動フェーズ更新。
   * ターゲットへ接近した際に体当たり継続または降車攻撃へフェーズを切り替える。
   * computeVehicleBotInput のタイマー・フェーズ遷移ロジックを分離するため切り出している。
   * @param bot 対象BOTプレイヤー
   * @param target 追跡対象プレイヤー
   * @param dist ターゲットまでの距離
   * @param hasWeapon 有効武器を所持しているか
   * @param dt 経過時間（秒）
   */
  private updateBotVehiclePhase(
    bot: PlayerEntity,
    target: PlayerEntity,
    dist: number,
    hasWeapon: boolean,
    dt: number,
  ): void {
    const heightDiff = Math.abs((target.z ?? 0) - (bot.z ?? 0));
    if (hasWeapon && dist <= 20.0 && heightDiff >= VEHICLE_HEIGHT_DIFF_EXIT_METERS) {
      bot.botVehiclePhase = 'exit_attack';
      return;
    }
    if (!bot.botVehiclePhase) {
      bot.botVehiclePhase = 'ram';
      bot.botVehicleDecisionTimer = 2.0;
    }
    if (dist > 16.0) return;

    bot.botVehicleDecisionTimer = Math.max(0, (bot.botVehicleDecisionTimer ?? 0) - dt);
    if (bot.botVehicleDecisionTimer > 0) return;

    const shouldSwitchToExit = hasWeapon && this.world.random.next() < 0.5;
    bot.botVehiclePhase = shouldSwitchToExit ? 'exit_attack' : 'ram';
    if (!shouldSwitchToExit) {
      bot.botVehicleDecisionTimer = 3.0;
    }
  }

  /**
   * 乗車中BOTの入力生成。
   * 車両の危険状態・スタック検知・緊急降車、体当たり追跡、接近後の降車攻撃フェーズ遷移を行う。
   * computeBotInput の車両運転ブランチを分離し認知的複雑度を下げるため切り出している。
   * @param bot 対象BOTプレイヤー
   * @param others 生存中の他プレイヤー一覧
   * @param hasWeapon 有効武器を所持しているか
   * @param dt 経過時間（秒）
   * @returns BOTの入力状態
   */
  /**
   * 乗車中BOTが手配中に警察車両から離脱すべき場合に入力を返す。
   * @param bot 対象BOTプレイヤー
   * @param dt 経過時間（秒）
   * @returns 離脱運転入力（不要時は null）
   */
  private tryComputeVehiclePoliceEvade(bot: PlayerEntity, dt: number): PlayerInputState | null {
    const policeEvade = this.findNearestPoliceVehicleThreat(bot);
    if (!policeEvade) return null;
    return this.driveAwayFrom(bot, policeEvade.x, policeEvade.y, 'police_evade', dt);
  }

  /**
   * 乗車中に指定地点から 40m 離れる方向（境界外なら境界内の中央方向）へ走る入力を返す。
   * @param bot 対象BOTプレイヤー
   * @param fromX 離れる地点X
   * @param fromY 離れる地点Y
   * @param goalId 経路キャッシュの目標識別子
   * @param dt 経過時間（秒）
   * @returns 運転入力
   */
  private driveAwayFrom(bot: PlayerEntity, fromX: number, fromY: number, goalId: string, dt: number): PlayerInputState {
    const dx = bot.x - fromX;
    const dy = bot.y - fromY;
    const len = Math.hypot(dx, dy) || 1;
    let awayX = bot.x + (dx / len) * 40;
    let awayY = bot.y + (dy / len) * 40;
    const bounds = this.getBotBounds();
    if (bounds && (awayX < bounds.minX || awayX > bounds.maxX || awayY < bounds.minY || awayY > bounds.maxY)) {
      const centerX = (bounds.minX + bounds.maxX) * 0.5;
      const centerY = (bounds.minY + bounds.maxY) * 0.5;
      const cx = centerX - bot.x;
      const cy = centerY - bot.y;
      const cLen = Math.hypot(cx, cy) || 1;
      awayX = bot.x + (cx / cLen) * 40;
      awayY = bot.y + (cy / cLen) * 40;
    }
    const clamped = this.clampToBotBounds(awayX, awayY);
    const evadeDist = Math.hypot(clamped.x - bot.x, clamped.y - bot.y);
    const wp = this.resolvePathWaypoint(bot, goalId, clamped.x, clamped.y, evadeDist, dt, bot.vehicleId);
    return this.driveBotTowards(bot, wp.x, wp.y, false, dt);
  }

  /**
   * 乗車中BOTが現在の車両ミッションを遂行すべき場合に入力を返す。
   * 乗降待ちフェーズでは停車し、目的地有効時は A* 経路で走行する。
   * @param bot 対象BOTプレイヤー
   * @param nearestPlayerDist 最寄り他プレイヤーまでの距離
   * @param dt 経過時間（秒）
   * @returns ミッション実行入力（対象外時は null）
   */
  private tryComputeVehicleMissionInput(
    bot: PlayerEntity,
    nearestPlayerDist: number,
    dt: number,
  ): PlayerInputState | null {
    const currentVeh = bot.vehicleId ? this.world.vehicles.get(bot.vehicleId) : null;
    if (!currentVeh) return null;
    const summary = this.world.vehicleMissions?.getMissionSummaryForVehicle?.(currentVeh.id);
    if (!summary) return null;
    if (MISSION_WAIT_PHASES.has(summary.phase)) {
      return { seq: 0, moveX: 0, moveY: 0, aimAngle: bot.angle, actions: 0 };
    }
    if (!summary.hasDestination) return null;
    if (nearestPlayerDist <= MISSION_COMBAT_INTERRUPT_DIST) return null;
    const destDist = Math.hypot(summary.destX - bot.x, summary.destY - bot.y);
    const wp = this.resolvePathWaypoint(
      bot,
      `mission_${currentVeh.id}`,
      summary.destX,
      summary.destY,
      destDist,
      dt,
      currentVeh.id,
    );
    const driveInput = this.driveBotTowards(bot, wp.x, wp.y, false, dt);
    return this.applyMissionApproach(bot, currentVeh, summary.mode, destDist, driveInput);
  }

  /**
   * ミッション目的地接近時の減速・停車・降車指示を運転入力へ反映する（§14-1）。
   * 到着条件（停車・降車）を満たすため、残距離に応じた目標速度を超えないよう前後入力を上書きする。
   * @param bot 対象BOTプレイヤー
   * @param veh 乗車中車両
   * @param mode ミッションモード
   * @param destDist 目的地までの距離（m）
   * @param driveInput 経路追従の運転入力
   * @returns 減速・停車を反映した入力
   */
  private applyMissionApproach(
    bot: PlayerEntity,
    veh: VehicleActor,
    mode: 'delivery' | 'taxi' | 'adtruck' | 'bus',
    destDist: number,
    driveInput: PlayerInputState,
  ): PlayerInputState {
    const forwardSpeed = (veh.vx ?? 0) * Math.cos(veh.angle) + (veh.vy ?? 0) * Math.sin(veh.angle);
    const cmd = computeMissionApproach(mode, destDist, forwardSpeed);
    if (!cmd) return driveInput;
    // 後退切り返し中（moveY > 0）はブレーキより切り返しを優先する
    const moveY = driveInput.moveY > 0 && !cmd.hold ? driveInput.moveY : cmd.moveY;
    const exitPressed = cmd.exit && !bot.lastEnterExitPressed;
    if (cmd.exit) this.botVehicleExitCooldown.set(bot.id, VEHICLE_EXIT_COOLDOWN_SEC);
    return {
      ...driveInput,
      moveX: cmd.hold ? 0 : driveInput.moveX,
      moveY,
      actions: exitPressed ? driveInput.actions | InputAction.ENTER_EXIT : driveInput.actions,
    };
  }

  /**
   * 他プレイヤー不在時の乗車中BOTの入力生成（警察離脱・ミッション遂行・巡回）。
   * @param bot 対象BOTプレイヤー
   * @param dt 経過時間（秒）
   * @returns BOTの入力状態
   */
  private computeIdleVehicleBotInput(bot: PlayerEntity, dt: number): PlayerInputState {
    const evadeInput = this.tryComputeVehiclePoliceEvade(bot, dt);
    if (evadeInput) return evadeInput;
    const missionInput = this.tryComputeVehicleMissionInput(bot, Infinity, dt);
    if (missionInput) return missionInput;
    const roamTarget = this.getOrCreateRoamGoal(bot);
    const roamDist = Math.hypot(roamTarget.x - bot.x, roamTarget.y - bot.y);
    const wp = this.resolvePathWaypoint(bot, 'roam_veh', roamTarget.x, roamTarget.y, roamDist, dt, bot.vehicleId);
    return this.driveBotTowards(bot, wp.x, wp.y, false, dt);
  }

  /**
   * 乗車中BOTの入力生成。
   * 車両の危険状態・スタック検知・緊急降車、警察離脱、轢き殺し・ミッション遂行、体当たり追跡、降車攻撃フェーズ遷移を行う。
   * @param bot 対象BOTプレイヤー
   * @param others 生存中の他プレイヤー一覧
   * @param hasWeapon 有効武器を所持しているか
   * @param dt 経過時間（秒）
   * @returns BOTの入力状態
   */
  private computeVehicleBotInput(
    bot: PlayerEntity,
    others: Array<{ player: PlayerEntity; dist: number }>,
    hasWeapon: boolean,
    dt: number,
  ): PlayerInputState {
    if (this.shouldForceExitCurrentVehicle(bot, hasWeapon, dt)) {
      this.botVehicleExitCooldown.set(bot.id, VEHICLE_EXIT_COOLDOWN_SEC);
      return this.driveBotTowards(bot, bot.x, bot.y, true, dt);
    }

    if (others.length === 0) return this.computeIdleVehicleBotInput(bot, dt);

    // スコア戦で轢き殺し・狩りを目的にした Bot はミッションを中断して相手を追う（§5.2 4.）
    const strategy = this.scoreStrategist.resolve(bot, others, hasWeapon, dt);
    const goalInput = this.tryComputeVehicleGoalInput(bot, strategy, dt);
    if (goalInput) return goalInput;
    this.lockHuntTarget(bot, strategy);
    const target = this.selectBotTarget(bot, others, dt, strategy.kind === 'retaliate');
    const dist = Math.hypot(target.x - bot.x, target.y - bot.y);
    const evadeInput = dist > 25.0 ? this.tryComputeVehiclePoliceEvade(bot, dt) : null;
    if (evadeInput) return evadeInput;
    const missionInput = this.tryComputeVehicleMissionInputUnlessHunting(bot, strategy, others[0].dist, dt);
    if (missionInput) return missionInput;
    this.updateBotVehiclePhase(bot, target, dist, hasWeapon, dt);

    const moveTarget = this.resolveMoveTargetPoint(bot, target, dist, dt);
    const shouldExit = this.shouldExitVehicleForCombat(bot, target, dist, hasWeapon);
    if (shouldExit) {
      this.botVehicleExitCooldown.set(bot.id, VEHICLE_EXIT_COOLDOWN_SEC);
    }
    const suppressWallReverse = this.shouldSuppressRamReverse(bot, dist);
    return this.driveBotTowards(bot, moveTarget.x, moveTarget.y, shouldExit, dt, suppressWallReverse);
  }

  /**
   * 体当たり追跡中にターゲットが至近距離にいる場合、奥の壁による過剰な後退を抑止すべきか判定する。
   * @param bot 対象BOTプレイヤー
   * @param dist ターゲットまでの距離（m）
   * @returns 後退を抑止すべき場合は true
   */
  private shouldSuppressRamReverse(bot: PlayerEntity, dist: number): boolean {
    return bot.botVehiclePhase === 'ram' && dist <= 5.0;
  }

  /**
   * 現在の乗車車両から危険状態またはスタックにより強制降車すべきか判定する。
   * 素手の体当たり継続中は降車しても戦闘不能なため、車両の爆発危険状態のみ強制降車する。
   * @param bot 対象BOTプレイヤー
   * @param hasWeapon 有効武器を所持しているか
   * @param dt 経過時間（秒）
   * @returns 強制降車すべき場合は true
   */
  private shouldForceExitCurrentVehicle(bot: PlayerEntity, hasWeapon: boolean, dt: number): boolean {
    const currentVeh = bot.vehicleId ? this.world.vehicles.get(bot.vehicleId) : null;
    if (currentVeh && this.isVehicleDangerous(currentVeh)) return true;
    const summary = currentVeh ? this.world.vehicleMissions?.getMissionSummaryForVehicle?.(currentVeh.id) : null;
    if (summary && this.isMissionStationaryExpected(bot, summary)) {
      this.clearVehicleStuckTracking(bot.id);
      return false;
    }
    if (!hasWeapon && !summary && bot.botVehiclePhase === 'ram') return false;
    const stuck = this.isVehicleStuckOrNoMissionProgress(bot, summary, dt);
    if (stuck && currentVeh) {
      this.botStuckVehicleBlacklist.set(currentVeh.id, BOT_STUCK_VEHICLE_BLACKLIST_SEC);
      this.botMissionProgress.delete(bot.id);
    }
    return stuck;
  }

  /**
   * 停車保持中の車両停滞・無進展トラッカーをクリアする。
   * @param botId BOTのプレイヤーID
   */
  private clearVehicleStuckTracking(botId: string): void {
    this.botVehicleProgress.delete(botId);
    this.botVehicleStuck.delete(botId);
    this.botMissionProgress.delete(botId);
  }

  /**
   * 車両が停滞・往復ループまたはミッション無進展状態にあるか判定する。
   * @param bot 対象BOTプレイヤー
   * @param summary 現在のミッション要約（無ければ null/undefined）
   * @param dt 経過時間（秒）
   * @returns スタック状態なら true
   */
  private isVehicleStuckOrNoMissionProgress(
    bot: PlayerEntity,
    summary: { hasDestination: boolean; destX: number; destY: number } | null | undefined,
    dt: number,
  ): boolean {
    const noProgress = Boolean(
      summary?.hasDestination && this.updateMissionNoProgressCheck(bot, summary.destX, summary.destY, dt),
    );
    return noProgress || this.updateVehicleStuckCheck(bot, dt, Boolean(summary));
  }

  /**
   * 車両ミッションの目的地への最短到達距離が一定時間改善しない場合（中規模ループ等）を検知する（§16-2）。
   * @param bot 対象BOTプレイヤー
   * @param destX 目的地X座標
   * @param destY 目的地Y座標
   * @param dt 経過時間（秒）
   * @returns 無進展タイムアウトに達したら true
   */
  private updateMissionNoProgressCheck(bot: PlayerEntity, destX: number, destY: number, dt: number): boolean {
    const dist = Math.hypot(destX - bot.x, destY - bot.y);
    const prev = this.botMissionProgress.get(bot.id);
    if (!prev || Math.hypot(prev.destX - destX, prev.destY - destY) > 3.0) {
      this.botMissionProgress.set(bot.id, { destX, destY, minDist: dist, timer: 0 });
      return false;
    }
    if (dist + 1.5 < prev.minDist) {
      prev.minDist = dist;
      prev.timer = 0;
      return false;
    }
    prev.timer += dt;
    if (prev.timer < VEHICLE_MISSION_NO_PROGRESS_SEC) return false;
    prev.timer = 0;
    return true;
  }

  /**
   * ミッションの乗降待ち、または到着半径付近での停車保持中で、停止していて当然の状態かを判定する。
   * 停車保持を停滞と誤判定して降車し、到着直前にミッションを放棄するのを防ぐため。
   * @param bot 対象BOTプレイヤー
   * @param summary ミッション要約
   * @param summary.mode ミッションモード
   * @param summary.phase ミッションフェーズ
   * @param summary.hasDestination 目的地有無
   * @param summary.destX 目的地X
   * @param summary.destY 目的地Y
   * @returns 停止が想定される状態なら true
   */
  private isMissionStationaryExpected(
    bot: PlayerEntity,
    summary: {
      mode: 'delivery' | 'taxi' | 'adtruck' | 'bus';
      phase: string;
      hasDestination: boolean;
      destX: number;
      destY: number;
    },
  ): boolean {
    if (MISSION_WAIT_PHASES.has(summary.phase)) return true;
    if (!summary.hasDestination || summary.mode === 'adtruck') return false;
    const dist = Math.hypot(summary.destX - bot.x, summary.destY - bot.y);
    return dist <= missionArrivalRadius(summary.mode) * MISSION_HOLD_STUCK_EXEMPT_RATIO;
  }

  /**
   * 乗車中の戦闘において降車すべきか（攻撃フェーズ到達または経路到達不能）を判定する。
   * @param bot 対象BOTプレイヤー
   * @param target 追跡対象プレイヤー
   * @param dist 対象までの距離（m）
   * @param hasWeapon 有効武器を所持しているか
   * @returns 降車すべき場合は true
   */
  private shouldExitVehicleForCombat(
    bot: PlayerEntity,
    target: PlayerEntity,
    dist: number,
    hasWeapon: boolean,
  ): boolean {
    if (
      hasWeapon &&
      target.vehicleId === null &&
      this.isCachedPathUnreachable(bot.id, target.x, target.y, dist <= 25.0, target.id, Boolean(bot.vehicleId))
    ) {
      return true;
    }
    const heightDiff = Math.abs((target.z ?? 0) - (bot.z ?? 0));
    const exitRange = heightDiff >= VEHICLE_HEIGHT_DIFF_EXIT_METERS ? 20.0 : 16.0;
    return bot.botVehiclePhase === 'exit_attack' && dist <= exitRange;
  }

  /**
   * 最寄り武器ピックアップ検索。
   * リスポーン済みで利用可能な武器ピックアップの中から最も近いものを返す。
   * 素手BOTの探索処理を分離して認知的複雑度を抑えるため切り出している。
   * @param x BOTのX座標
   * @param y BOTのY座標
   * @returns 最寄りの武器ピックアップ（存在しない場合は null）
   */
  /**
   * 指定種別で利用可能な最寄りピックアップを検索する共通ヘルパー。
   * @param x BOTのX座標
   * @param y BOTのY座標
   * @param kind 検索対象ピックアップ種別
   * @returns 最寄りのピックアップ（存在しない場合は null）
   */
  private findNearestPickupByKind(x: number, y: number, kind: PickupEntity['kind']): PickupEntity | null {
    let nearest: PickupEntity | null = null;
    let bestPickDist = Infinity;
    for (const pk of this.world.pickups) {
      if (pk.kind !== kind || pk.respawnTimer > 0) continue;
      const d = Math.hypot(pk.x - x, pk.y - y);
      if (d < bestPickDist) {
        bestPickDist = d;
        nearest = pk;
      }
    }
    return nearest;
  }

  /**
   * 最寄り武器ピックアップ検索。
   * @param x BOTのX座標
   * @param y BOTのY座標
   * @returns 最寄りの武器ピックアップ（存在しない場合は null）
   */
  private findNearestWeaponPickup(x: number, y: number): PickupEntity | null {
    return this.findNearestPickupByKind(x, y, 'weapon');
  }

  /**
   * 素手BOTの行動入力生成。
   * 近くの脅威からの逃走（近隣車両への乗車を含む）および武器ピックアップ探索を行う。
   * computeBotInput の非武装ブランチを分離して複雑度を低減するため切り出している。
   * @param bot 対象BOTプレイヤー
   * @param others 生存中の他プレイヤー一覧
   * @param dt 経過時間（秒）
   * @returns BOTの入力状態
   */
  private botAvoidSide = new Map<string, 1 | -1>();
  private botAvoidSideLock = new Map<string, number>();
  private botAvoidHold = new Map<string, { timer: number; angle: number }>();
  private botVehicleExitCooldown = new Map<string, number>();
  private botVehicleStuck = new Map<string, { x: number; y: number; timer: number }>();
  private botVehicleProgress = new Map<string, { x: number; y: number; timer: number }>();
  private botVehicleReverse = new Map<string, { timer: number; steer: number }>();
  private botVehicleReverseEscalation = new Map<string, { streak: number; clearTimer: number }>();
  private botLastSteerError = new Map<string, number>();
  private botFootMoving = new Map<string, boolean>();
  private botFireHoldTimer = new Map<string, number>();
  private botStuckState = new Map<
    string,
    { x: number; y: number; timer: number; escapeTimer: number; escapeAngle: number }
  >();
  private botAreaStuck = new Map<
    string,
    {
      anchorX: number;
      anchorY: number;
      timer: number;
      escapeTimer: number;
      escapeGoalX: number;
      escapeGoalY: number;
      windowStartX: number;
      windowStartY: number;
      windowTimer: number;
      windowTravel: number;
      prevX: number;
      prevY: number;
    }
  >();
  private botRoamGoal = new Map<string, PathPoint>();
  private botEvasionJumpCooldown = new Map<string, number>();
  private botPoliceLatch = new Map<string, { ped: NpcPedestrian; holdTimer: number; x: number; y: number }>();
  private botSeekVehicleId = new Map<string, string>();
  private botTurnaroundCooldown = new Map<string, number>();
  private botVehicleLoop = new Map<string, OscillationWindow>();
  /** スタック・ループで強制降車した車両の再搭乗ブラックリスト（vehicleId -> 残り秒数。§16-2） */
  private botStuckVehicleBlacklist = new Map<string, number>();
  /** 車両ミッション目的地への最短到達距離追跡（§16-2） */
  private botMissionProgress = new Map<string, { destX: number; destY: number; minDist: number; timer: number }>();
  /** 直近の resolvePathWaypoint が返した点が最終目標か（同ティックの driveBotTowards で 1 回だけ消費。§16-1） */
  private botFinalTargetFlag = new Map<string, boolean>();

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
  private isCachedPathUnreachable(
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
    if (checkPartialEnd && goalX !== undefined && goalY !== undefined) {
      const lastWp = cache.waypoints[cache.waypoints.length - 1];
      return Math.hypot(goalX - lastWp.x, goalY - lastWp.y) > 3.0;
    }
    return false;
  }

  /**
   * 車両乗車中のBOTが狭い道等で停滞しているかを検知する（単一点停滞＋往復低進展の二重監視）。
   * @param bot 対象BOT
   * @param dt 経過時間（秒）
   * @param hasMission 車両ミッション進行中か（猶予延長フラグ）
   * @returns スタック状態なら true
   */
  private updateVehicleStuckCheck(bot: PlayerEntity, dt: number, hasMission = false): boolean {
    if (this.updateVehicleLoopCheck(bot, dt)) {
      this.botVehicleProgress.delete(bot.id);
      this.botVehicleStuck.delete(bot.id);
      return true;
    }
    if (this.updateVehicleProgressWindow(bot, dt, hasMission)) {
      this.botVehicleStuck.delete(bot.id);
      return true;
    }
    const stuckSec = hasMission ? VEHICLE_MISSION_STUCK_SEC : VEHICLE_STUCK_SEC;
    let st = this.botVehicleStuck.get(bot.id);
    if (!st) {
      st = { x: bot.x, y: bot.y, timer: 0 };
      this.botVehicleStuck.set(bot.id, st);
      return false;
    }
    if (Math.hypot(bot.x - st.x, bot.y - st.y) >= 0.6) {
      st.x = bot.x;
      st.y = bot.y;
      st.timer = 0;
      return false;
    }
    st.timer += dt;
    if (st.timer < stuckSec) return false;
    st.timer = 0;
    return true;
  }

  /**
   * 低進展ウィンドウ（一定時間内の移動が最小移動距離未満）を検知する。
   * @param bot 対象BOT
   * @param dt 経過時間（秒）
   * @param hasMission 車両ミッション進行中か（猶予延長フラグ）
   * @returns 低進展ウィンドウ超過時は true
   */
  private updateVehicleProgressWindow(bot: PlayerEntity, dt: number, hasMission: boolean): boolean {
    const progressWindowSec = hasMission ? VEHICLE_MISSION_PROGRESS_WINDOW_SEC : VEHICLE_PROGRESS_WINDOW_SEC;
    const progress = this.botVehicleProgress.get(bot.id);
    if (!progress) {
      this.botVehicleProgress.set(bot.id, { x: bot.x, y: bot.y, timer: 0 });
      return false;
    }
    if (Math.hypot(bot.x - progress.x, bot.y - progress.y) >= VEHICLE_PROGRESS_MIN_METERS) {
      progress.x = bot.x;
      progress.y = bot.y;
      progress.timer = 0;
      return false;
    }
    progress.timer += dt;
    if (progress.timer < progressWindowSec) return false;
    progress.timer = 0;
    return true;
  }

  /**
   * 乗車中のその場往復・旋回（正味変位 < 10m かつ累積移動 >= 20m / 8s）を検知する（§14-5）。
   * 常に 1.5m 以上動くドーナツ旋回や前後往復は進展アンカー方式の停滞判定で検知できないため。
   * @param bot 対象BOT
   * @param dt 経過時間（秒）
   * @returns 往復ループ検知時は true
   */
  private updateVehicleLoopCheck(bot: PlayerEntity, dt: number): boolean {
    let st = this.botVehicleLoop.get(bot.id);
    if (!st) {
      st = { windowStartX: bot.x, windowStartY: bot.y, windowTimer: 0, windowTravel: 0, prevX: bot.x, prevY: bot.y };
      this.botVehicleLoop.set(bot.id, st);
    }
    return this.updateOscillationCheck(
      bot,
      st,
      dt,
      VEHICLE_OSCILLATION_NET_DISP_MAX_METERS,
      VEHICLE_OSCILLATION_TRAVEL_MIN_METERS,
    );
  }

  /**
   * 進行方向前方の進路を塞ぐ車両を検出する
   * @param bot 対象BOT
   * @param moveAngle 進行方向角
   * @returns 前方を塞いでいる車両（なければ null）
   */
  private findBlockingVehicleAhead(bot: PlayerEntity, moveAngle: number): VehicleActor | null {
    const dirX = Math.cos(moveAngle);
    const dirY = Math.sin(moveAngle);
    for (const v of this.world.vehicles.values()) {
      if (v.exploded || v.category === 'train') continue;
      const dx = v.x - bot.x;
      const dy = v.y - bot.y;
      const forward = dx * dirX + dy * dirY;
      const lateral = Math.abs(-dx * dirY + dy * dirX);
      if (forward > 0.3 && forward < 2.4 && lateral < 2.2) {
        return v;
      }
    }
    return null;
  }

  /**
   * 停滞脱出時に1.4mおよび2.8mの連続クリアランスを確認して最良の脱出方向角を選ぶ。
   * @param bot 対象BOTプレイヤー
   * @param desiredAngle 本来の目標進行角
   * @param side 優先回避側（1 または -1）
   * @returns 選択された脱出方向角
   */
  private pickStuckEscapeAngle(bot: PlayerEntity, desiredAngle: number, side: 1 | -1): number {
    const candidates = [
      desiredAngle + side * Math.PI * 0.5,
      desiredAngle - side * Math.PI * 0.5,
      desiredAngle + side * Math.PI * 0.8,
      desiredAngle + Math.PI,
    ];
    let bestCand: number | null = null;
    let bestScore = -1;
    for (const cand of candidates) {
      if (this.isFootPosBlocked(bot.x + Math.cos(cand) * 1.4, bot.y + Math.sin(cand) * 1.4, 0.5, bot.z)) continue;
      const clear2 = !this.isFootPosBlocked(bot.x + Math.cos(cand) * 2.8, bot.y + Math.sin(cand) * 2.8, 0.5, bot.z);
      const score = clear2 ? 2 : 1;
      if (score > bestScore) {
        bestScore = score;
        bestCand = cand;
        if (score === 2) break;
      }
    }
    return bestCand ?? desiredAngle + Math.PI;
  }

  /**
   * BOTの移動停滞（ビル間スタック等）を検知し、必要なら脱出方向角を返す
   * @param bot 対象BOT
   * @param dt 経過時間（秒）
   * @param wantsMove 移動中かどうか
   * @param desiredAngle 本来の目標進行角
   * @returns 脱出動作中の場合は脱出角、通常時は null
   */
  private updateStuckRecovery(bot: PlayerEntity, dt: number, wantsMove: boolean, desiredAngle: number): number | null {
    let st = this.botStuckState.get(bot.id);
    if (!st) {
      st = { x: bot.x, y: bot.y, timer: 0, escapeTimer: 0, escapeAngle: desiredAngle };
      this.botStuckState.set(bot.id, st);
    }
    if (st.escapeTimer > 0) {
      st.escapeTimer = Math.max(0, st.escapeTimer - dt);
      return st.escapeAngle;
    }
    if (!wantsMove || Math.hypot(bot.x - st.x, bot.y - st.y) >= STUCK_RADIUS_METERS) {
      st.x = bot.x;
      st.y = bot.y;
      st.timer = 0;
      return null;
    }
    st.timer += dt;
    if (st.timer < 0.45) return null;

    st.timer = 0;
    st.escapeTimer = SHORT_STUCK_ESCAPE_SEC;
    this.pathCache.delete(bot.id);
    const side = this.botAvoidSide.get(bot.id) ?? 1;
    this.botAvoidSide.set(bot.id, side === 1 ? -1 : 1);
    st.escapeAngle = this.pickStuckEscapeAngle(bot, desiredAngle, side);
    return st.escapeAngle;
  }

  /**
   * 指定半径の円周16点から通行可能な道路タイル座標を1点探す。
   * @param bot 対象BOTプレイヤー
   * @param radius 探索半径（m）
   * @param getTile タイル種別取得関数
   * @returns 道路座標（見つからない場合は null）
   */
  private findRoadPointAtRadius(
    bot: PlayerEntity,
    radius: number,
    getTile: (x: number, y: number) => TileType,
  ): PathPoint | null {
    let fallback: PathPoint | null = null;
    for (let i = 0; i < ROAD_ESCAPE_DIRECTIONS; i++) {
      const angle = (i * Math.PI * 2) / ROAD_ESCAPE_DIRECTIONS;
      const cx = bot.x + Math.cos(angle) * radius;
      const cy = bot.y + Math.sin(angle) * radius;
      if (getTile(cx, cy) !== TileType.ROAD || this.isFootPosBlocked(cx, cy, 0.5, bot.z)) continue;
      if (this.hasClearShotLine(bot.x, bot.y, cx, cy, bot.z)) {
        return { x: cx, y: cy };
      }
      if (!fallback) fallback = { x: cx, y: cy };
    }
    return fallback;
  }

  /**
   * 周辺同心円上で通行可能な最寄りの道路タイル座標を探索する。
   * @param bot 対象BOTプレイヤー
   * @returns 道路座標（見つからない場合は null）
   */
  private findNearestRoadPoint(bot: PlayerEntity): PathPoint | null {
    const getTile = this.world.getTileAtWorld?.bind(this.world);
    if (!getTile) return null;
    for (const radius of ROAD_ESCAPE_SEARCH_RADII) {
      const hit = this.findRoadPointAtRadius(bot, radius, getTile);
      if (hit) return hit;
    }
    return null;
  }

  /**
   * 周囲8方向の中で最も深く障害物のない座標を返す。
   * @param bot 対象BOTプレイヤー
   * @returns 最も開けた方向の到達目標座標
   */
  private findDeepestOpenPoint(bot: PlayerEntity): PathPoint {
    let bestPt: PathPoint = { x: bot.x, y: bot.y };
    let bestClearDist = 0;
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      let clearDist = 0;
      for (let d = 2; d <= 14; d += 2) {
        if (this.isFootPosBlocked(bot.x + Math.cos(angle) * d, bot.y + Math.sin(angle) * d, 0.5, bot.z)) break;
        clearDist = d;
      }
      if (clearDist > bestClearDist) {
        bestClearDist = clearDist;
        bestPt = { x: bot.x + Math.cos(angle) * clearDist, y: bot.y + Math.sin(angle) * clearDist };
      }
    }
    return bestPt;
  }

  /**
   * 路地・袋小路からの脱出目標（最寄り道路タイル、見つからなければ最も深く開けた方向）を探す。
   * @param bot 対象BOTプレイヤー
   * @returns 脱出目標座標
   */
  private findNearestRoadOrOpenPoint(bot: PlayerEntity): PathPoint {
    return this.findNearestRoadPoint(bot) ?? this.findDeepestOpenPoint(bot);
  }

  /**
   * 脱出目標座標までの A* ウェイポイントへ向かう徒歩入力を生成する。
   * @param bot 対象BOTプレイヤー
   * @param goalX 脱出目標X座標
   * @param goalY 脱出目標Y座標
   * @param dt 経過時間（秒）
   * @param allowShortRecovery 短期スタック脱出の介入を許可するか
   * @returns 脱出移動入力
   */
  private buildRoadEscapeInput(
    bot: PlayerEntity,
    goalX: number,
    goalY: number,
    dt: number,
    allowShortRecovery = true,
  ): PlayerInputState {
    if (!allowShortRecovery) {
      const dist = Math.hypot(goalX - bot.x, goalY - bot.y);
      const wp = this.resolvePathWaypoint(bot, 'road_escape', goalX, goalY, dist, dt);
      const moveAngle = Math.atan2(wp.y - bot.y, wp.x - bot.x);
      return this.buildFootMoveInput(bot, moveAngle, moveAngle, InputAction.SPRINT, true, false, dt);
    }
    return this.buildPathSprintInput(bot, 'road_escape', goalX, goalY, dt);
  }

  /**
   * 長期滞留ステートを取得（未登録時は初期化）する。
   * @param bot 対象BOTプレイヤー
   * @returns 長期滞留ステート
   */
  private getOrCreateAreaStuckState(bot: PlayerEntity) {
    let st = this.botAreaStuck.get(bot.id);
    if (!st) {
      st = {
        anchorX: bot.x,
        anchorY: bot.y,
        timer: 0,
        escapeTimer: 0,
        escapeGoalX: bot.x,
        escapeGoalY: bot.y,
        windowStartX: bot.x,
        windowStartY: bot.y,
        windowTimer: 0,
        windowTravel: 0,
        prevX: bot.x,
        prevY: bot.y,
      };
      this.botAreaStuck.set(bot.id, st);
    }
    return st;
  }

  /**
   * 累積移動距離と正味変位を比較し、同じ壁面沿いを往復する袋小路ループを検知する。
   * @param bot 対象BOTプレイヤー
   * @param st 往復判定ウィンドウ（徒歩の長期滞留ステート／車両の往復ステート）
   * @param dt 経過時間（秒）
   * @param netDispMax 正味変位の上限（m）
   * @param travelMin 累積移動距離の下限（m）
   * @returns 往復ループ検知時は true
   */
  private updateOscillationCheck(
    bot: PlayerEntity,
    st: OscillationWindow,
    dt: number,
    netDispMax = OSCILLATION_NET_DISP_MAX_METERS,
    travelMin = OSCILLATION_TRAVEL_MIN_METERS,
  ): boolean {
    st.windowTravel += Math.hypot(bot.x - st.prevX, bot.y - st.prevY);
    st.prevX = bot.x;
    st.prevY = bot.y;
    st.windowTimer += dt;
    if (st.windowTimer < OSCILLATION_WINDOW_SEC) return false;
    const netDisp = Math.hypot(bot.x - st.windowStartX, bot.y - st.windowStartY);
    const isLooping = netDisp < netDispMax && st.windowTravel >= travelMin;
    st.windowStartX = bot.x;
    st.windowStartY = bot.y;
    st.windowTimer = 0;
    st.windowTravel = 0;
    return isLooping;
  }

  /**
   * 中長期のエリア滞留（ビル囲いの路地等での往復ループ）を検知し、道路復帰脱出モードの入力を返す。
   * @param bot 対象BOTプレイヤー
   * @param dt 経過時間（秒）
   * @param wantsMove 移動中かどうか
   * @returns 脱出入力（通常時は null）
   */
  private tryUpdateLongStuckEscape(bot: PlayerEntity, dt: number, wantsMove: boolean): PlayerInputState | null {
    const st = this.getOrCreateAreaStuckState(bot);
    if (st.escapeTimer > 0) {
      st.escapeTimer = Math.max(0, st.escapeTimer - dt);
      const reachedRoad = this.world.getTileAtWorld?.(bot.x, bot.y) === TileType.ROAD;
      const reachedGoal = Math.hypot(st.escapeGoalX - bot.x, st.escapeGoalY - bot.y) <= 2.5;
      if (reachedRoad || reachedGoal || st.escapeTimer <= 0) {
        st.escapeTimer = 0;
        st.anchorX = bot.x;
        st.anchorY = bot.y;
        st.timer = 0;
        st.windowStartX = bot.x;
        st.windowStartY = bot.y;
        st.windowTimer = 0;
        st.windowTravel = 0;
        st.prevX = bot.x;
        st.prevY = bot.y;
        return null;
      }
      return this.buildRoadEscapeInput(bot, st.escapeGoalX, st.escapeGoalY, dt, false);
    }
    const oscillating = wantsMove && this.updateOscillationCheck(bot, st, dt);
    if (!oscillating) {
      if (!wantsMove || Math.hypot(bot.x - st.anchorX, bot.y - st.anchorY) >= LONG_STUCK_RADIUS_METERS) {
        st.anchorX = bot.x;
        st.anchorY = bot.y;
        st.timer = 0;
        return null;
      }
      st.timer += dt;
      if (st.timer < LONG_STUCK_WINDOW_SEC) return null;
    }

    const goal = this.findNearestRoadOrOpenPoint(bot);
    st.escapeGoalX = goal.x;
    st.escapeGoalY = goal.y;
    st.escapeTimer = ROAD_ESCAPE_DURATION_SEC;
    st.timer = 0;
    this.pathCache.delete(bot.id);
    this.botStuckState.delete(bot.id);
    return this.buildRoadEscapeInput(bot, goal.x, goal.y, dt, false);
  }

  /**
   * 巡回目標をプレイ可能境界の内側（無ければマップ端から 10m 内側）へクランプする（§15-1）。
   * @param x 候補X座標
   * @param y 候補Y座標
   * @returns クランプ後の座標
   */
  private clampRoamGoal(x: number, y: number): PathPoint {
    if (this.getBotBounds()) return this.clampToBotBounds(x, y);
    const mapWidth = this.world.map ? this.world.map.width * this.world.map.tileSize : 0;
    const mapHeight = this.world.map ? this.world.map.height * this.world.map.tileSize : 0;
    if (mapWidth <= 20 || mapHeight <= 20) return { x, y };
    return { x: Math.max(10, Math.min(mapWidth - 10, x)), y: Math.max(10, Math.min(mapHeight - 10, y)) };
  }

  /**
   * Bot の移動目標・経路を収める矩形（プレイ可能境界から余白 3m を差し引いた範囲）を返す（§15-1）。
   * Bot が運転する車両は境界でクランプされるため、境界外の目標・経路は境界際の停止（スタック）を招く。
   * @returns 境界（境界なしのマップでは null）
   */
  private getBotBounds(): LaneBounds | null {
    const pb = this.world.map?.playableBounds;
    if (!pb?.hasBorder) return null;
    const m = BOT_PLAYABLE_MARGIN_METERS;
    if (pb.maxX - pb.minX <= m * 2 || pb.maxY - pb.minY <= m * 2) return null;
    return { minX: pb.minX + m, maxX: pb.maxX - m, minY: pb.minY + m, maxY: pb.maxY - m };
  }

  /**
   * 座標を Bot 用の境界の内側へクランプする（境界なしならそのまま。§15-1）。
   * @param x X座標
   * @param y Y座標
   * @returns クランプ後の座標
   */
  private clampToBotBounds(x: number, y: number): PathPoint {
    const b = this.getBotBounds();
    if (!b) return { x, y };
    return { x: Math.max(b.minX, Math.min(b.maxX, x)), y: Math.max(b.minY, Math.min(b.maxY, y)) };
  }

  /**
   * 巡回（ローミング）用の決定論的な目標座標を取得・更新する。
   * @param bot 対象BOTプレイヤー
   * @returns 巡回目標座標
   */
  private getOrCreateRoamGoal(bot: PlayerEntity): PathPoint {
    const existing = this.botRoamGoal.get(bot.id);
    if (existing && Math.hypot(existing.x - bot.x, existing.y - bot.y) > ROAM_WAYPOINT_REACH_METERS) {
      return existing;
    }
    for (let attempt = 0; attempt < 6; attempt++) {
      const angle = this.world.random.next() * Math.PI * 2;
      const dist = ROAM_MIN_DIST_METERS + this.world.random.next() * (ROAM_MAX_DIST_METERS - ROAM_MIN_DIST_METERS);
      const { x: gx, y: gy } = this.clampRoamGoal(bot.x + Math.cos(angle) * dist, bot.y + Math.sin(angle) * dist);
      if (!this.isFootPosBlocked(gx, gy, 0.6, bot.z)) {
        const pt = { x: gx, y: gy };
        this.botRoamGoal.set(bot.id, pt);
        return pt;
      }
    }
    const fallback = this.findNearestRoadOrOpenPoint(bot);
    this.botRoamGoal.set(bot.id, fallback);
    return fallback;
  }

  /**
   * 指定目標までの A* ウェイポイントへ、停滞脱出判定付きでスプリント移動する入力を生成する。
   * @param bot 対象BOTプレイヤー
   * @param goalId 目標識別子
   * @param goalX 目標X座標
   * @param goalY 目標Y座標
   * @param dt 経過時間（秒）
   * @returns 移動入力状態
   */
  private buildPathSprintInput(
    bot: PlayerEntity,
    goalId: string,
    goalX: number,
    goalY: number,
    dt: number,
  ): PlayerInputState {
    const dist = Math.hypot(goalX - bot.x, goalY - bot.y);
    const wp = this.resolvePathWaypoint(bot, goalId, goalX, goalY, dist, dt);
    const rawMoveAngle = Math.atan2(wp.y - bot.y, wp.x - bot.x);
    const recovery = this.updateStuckRecovery(bot, dt, true, rawMoveAngle);
    const moveAngle = recovery ?? rawMoveAngle;
    return this.buildFootMoveInput(bot, moveAngle, moveAngle, InputAction.SPRINT, true, Boolean(recovery), dt);
  }

  /**
   * 他プレイヤー不在時の巡回（ローミング）移動入力を生成する。
   * @param bot 対象BOTプレイヤー
   * @param dt 経過時間（秒）
   * @returns 巡回入力状態
   */
  private computeRoamInput(bot: PlayerEntity, dt: number): PlayerInputState {
    const goal = this.getOrCreateRoamGoal(bot);
    return this.buildPathSprintInput(bot, 'roam', goal.x, goal.y, dt);
  }

  /**
   * 障害物回避角の保持タイマーを進め、保持中であれば保持角を返す。
   * @param botId BOTのプレイヤーID
   * @param rawAngle 本来の目標進行角
   * @param dt 経過時間（秒）
   * @returns 保持角または本来の目標進行角
   */
  private consumeAvoidHold(botId: string, rawAngle: number, dt: number): number {
    const hold = this.botAvoidHold.get(botId);
    if (!hold) return rawAngle;
    hold.timer -= dt;
    if (hold.timer > 0) return hold.angle;
    this.botAvoidHold.delete(botId);
    return rawAngle;
  }

  /**
   * 優先回避側とロック状態から回避候補オフセット角の一覧を構築する。
   * @param pref 優先回避側（1 または -1）
   * @param locked 回避側ロック中か
   * @returns 候補オフセット角配列（rad）
   */
  private buildAvoidOffsets(pref: 1 | -1, locked: boolean): number[] {
    if (locked) {
      return [
        pref * 0.42 * Math.PI,
        pref * 0.65 * Math.PI,
        pref * 0.85 * Math.PI,
        -pref * 0.42 * Math.PI,
        -pref * 0.65 * Math.PI,
        -pref * 0.85 * Math.PI,
      ];
    }
    return [
      pref * 0.42 * Math.PI,
      -pref * 0.42 * Math.PI,
      pref * 0.65 * Math.PI,
      -pref * 0.65 * Math.PI,
      pref * 0.85 * Math.PI,
      -pref * 0.85 * Math.PI,
    ];
  }

  /**
   * 徒歩進行方向前方の建物・壁を事前検知し、衝突前に左右の空き方向へ回避する。
   * 障害物境界での ON/OFF チャタリングを防ぐため、回避開始後は短時間回避角を保持する。
   * @param bot 対象BOT
   * @param rawAngle 目標進行角
   * @param dt 経過時間（秒）
   * @returns 回避後の進行角
   */
  private steerAroundBuilding(bot: PlayerEntity, rawAngle: number, dt: number): number {
    const frontNear = this.isFootPosBlocked(
      bot.x + Math.cos(rawAngle) * 0.85,
      bot.y + Math.sin(rawAngle) * 0.85,
      0.5,
      bot.z,
    );
    const frontFar = this.isFootPosBlocked(
      bot.x + Math.cos(rawAngle) * 1.4,
      bot.y + Math.sin(rawAngle) * 1.4,
      0.55,
      bot.z,
    );
    if (!frontNear && !frontFar) {
      return this.consumeAvoidHold(bot.id, rawAngle, dt);
    }

    const pref = this.botAvoidSide.get(bot.id) ?? 1;
    const locked = (this.botAvoidSideLock.get(bot.id) ?? 0) > 0;
    const offsets = this.buildAvoidOffsets(pref, locked);
    for (const off of offsets) {
      const cand = rawAngle + off;
      if (this.isFootPosBlocked(bot.x + Math.cos(cand) * 1.3, bot.y + Math.sin(cand) * 1.3, 0.45, bot.z)) {
        continue;
      }
      this.botAvoidSide.set(bot.id, off >= 0 ? 1 : -1);
      this.botAvoidSideLock.set(bot.id, AVOID_SIDE_LOCK_SEC);
      this.botAvoidHold.set(bot.id, { timer: AVOID_HOLD_SEC, angle: cand });
      return cand;
    }
    return rawAngle;
  }

  /**
   * 徒歩 type1 旋回入力（moveX）をデッドゾーンとオーバーシュート防止クランプ付きで算出する。
   * @param diff 目標角との角度差（rad）
   * @param dt 経過時間（秒）
   * @returns クランプ済み旋回入力（-1〜1）
   */
  private computeType1MoveX(diff: number, dt: number): number {
    const absDiff = Math.abs(diff);
    if (absDiff < TYPE1_STEER_DEADZONE_RAD) return 0;
    const maxTurn = dt > 0 ? absDiff / (TYPE1_TURN_RATE_RAD_PER_SEC * dt) : 1;
    const mag = Math.min(1, maxTurn, absDiff * TYPE1_STEER_GAIN);
    return diff > 0 ? mag : -mag;
  }

  /**
   * type1 旋回移動の前進入力（moveY）をヒステリシス付きで算出する。
   * @param botId BOTのプレイヤーID
   * @param absDiff 目標角との角度差絶対値（rad）
   * @param canMove 移動可能フラグ
   * @returns 前進スロットル（-1 / -0.45 / 0）
   */
  private computeType1MoveY(botId: string, absDiff: number, canMove: boolean): number {
    const prevMoving = this.botFootMoving.get(botId) ?? false;
    const threshold = prevMoving ? TYPE1_MOVE_STOP_ANGLE : TYPE1_MOVE_START_ANGLE;
    const keepMoving = canMove && absDiff <= threshold;
    this.botFootMoving.set(botId, keepMoving);
    if (!keepMoving) return 0;
    return absDiff > TYPE1_SLOW_TURN_ANGLE ? -0.45 : -1;
  }

  /**
   * 操作モード (type1 旋回 / casual ダイレクト) に応じた徒歩移動入力を生成する
   * @param bot 対象BOT
   * @param rawMoveAngle 目標進行角
   * @param aimAngle 照準角
   * @param rawActions アクションビットマスク（進路をふさぐ車両があればジャンプを加える）
   * @param canMove 移動するか
   * @param skipSteer 建物回避ステアリングをスキップするか（脱出行動時）
   * @param dt 経過時間（秒）
   * @param allowVehicleHop 進路をふさぐ車両をジャンプで越えてよいか（乗り込む車両の手前では false。§17-10）
   * @returns 生成されたプレイヤー入力状態
   */
  private buildFootMoveInput(
    bot: PlayerEntity,
    rawMoveAngle: number,
    aimAngle: number,
    rawActions: number,
    canMove = true,
    skipSteer = false,
    dt = 1 / 60,
    allowVehicleHop = true,
  ): PlayerInputState {
    if (skipSteer) {
      this.botAvoidHold.delete(bot.id);
    }
    const moveAngle = canMove && !skipSteer ? this.steerAroundBuilding(bot, rawMoveAngle, dt) : rawMoveAngle;
    const actions =
      canMove && allowVehicleHop ? rawActions | this.resolveVehicleHopAction(bot, moveAngle, rawActions) : rawActions;
    if ((this.world.controlPreset ?? 'type1') === 'type1') {
      const targetAngle = canMove ? moveAngle : aimAngle;
      const diff = Math.atan2(Math.sin(targetAngle - bot.angle), Math.cos(targetAngle - bot.angle));
      const moveX = this.computeType1MoveX(diff, dt);
      const moveY = this.computeType1MoveY(bot.id, Math.abs(diff), canMove);
      return {
        seq: 0,
        moveX,
        moveY,
        aimAngle,
        actions: actions | InputAction.TANK_MODE,
      };
    }
    return {
      seq: 0,
      moveX: canMove ? Math.cos(moveAngle) : 0,
      moveY: canMove ? Math.sin(moveAngle) : 0,
      aimAngle,
      actions,
    };
  }

  /**
   * 進む向きのすぐ先が車両の上ならジャンプで越える（§17-10）。
   * 車体の大きさ・向きを問わないよう、前方の判定点が車両の上面の内側かで調べる。ジャンプは押し始めでだけ跳ぶので、前のティックで押していれば押さない。
   * @param bot 対象BOTプレイヤー
   * @param moveAngle 進む向き [rad]
   * @param actions すでに決まっているアクション（ジャンプ・乗降を含むなら何もしない）
   * @returns 追加するアクション（JUMP_HANDBRAKE または 0）
   */
  private resolveVehicleHopAction(bot: PlayerEntity, moveAngle: number, actions: number): number {
    if (bot.lastJumpPressed || (actions & (InputAction.JUMP_HANDBRAKE | InputAction.ENTER_EXIT)) !== 0) return 0;
    // 車両の上面を引けない簡易ワールド（単体テストのモック等）では判定しない
    if (typeof this.world.getVehicleTopAtPoint !== 'function') return 0;
    const dirX = Math.cos(moveAngle);
    const dirY = Math.sin(moveAngle);
    const blocked = VEHICLE_HOP_PROBE_METERS.some((d) => {
      const top = this.world.getVehicleTopAtPoint(bot.x + dirX * d, bot.y + dirY * d, VEHICLE_HOP_PROBE_RADIUS);
      return top !== null && top > bot.z + VEHICLE_HOP_MIN_HEIGHT;
    });
    return blocked ? InputAction.JUMP_HANDBRAKE : 0;
  }

  /**
   * 徒歩で攻撃者から逃げる入力を返す。近くに乗れる車両があれば逃げ込み、無ければ攻撃者と反対方向へ走る（§5.2 4.）。
   * @param bot 対象BOTプレイヤー
   * @param attacker 攻撃者
   * @param dt 経過時間（秒）
   * @returns 入力状態
   */
  private computeFleeOnFootInput(bot: PlayerEntity, attacker: PlayerEntity, dt: number): PlayerInputState {
    const car = this.findNearestAvailableVehicle(
      bot.x,
      bot.y,
      FLEE_RULES.vehicleSearchDist,
      true,
      bot.deliveredVehicleIds,
    );
    if (car) return this.buildEnterVehicleInput(bot, car, dt);
    return this.buildSprintAwayInput(bot, Math.atan2(bot.y - attacker.y, bot.x - attacker.x), dt);
  }

  /**
   * 指定の向きへ、停滞脱出付きで走って逃げる入力を返す（進む向きと向く向きを同じにする）。
   * @param bot 対象BOTプレイヤー
   * @param awayAngle 逃げる向き [rad]
   * @param dt 経過時間（秒）
   * @returns 入力状態
   */
  private buildSprintAwayInput(bot: PlayerEntity, awayAngle: number, dt: number): PlayerInputState {
    const recovery = this.updateStuckRecovery(bot, dt, true, awayAngle);
    const fleeAngle = recovery ?? awayAngle;
    return this.buildFootMoveInput(bot, fleeAngle, fleeAngle, InputAction.SPRINT, true, Boolean(recovery));
  }

  /**
   * 非武装BOTの逃走・武器探索入力を生成する。
   * @param bot 対象BOTプレイヤー
   * @param others 生存中の他プレイヤー一覧
   * @param dt 経過時間（秒）
   * @returns BOTの入力状態
   */
  private computeUnarmedBotInput(
    bot: PlayerEntity,
    others: Array<{ player: PlayerEntity; dist: number }>,
    dt: number,
  ): PlayerInputState {
    // 攻撃されたら攻撃者から逃げる（§5.2 4.）
    const strategy = this.scoreStrategist.resolve(bot, others, false, dt);
    const fleeFrom = strategy.kind === 'flee' ? this.world.players.get(strategy.targetId) : undefined;
    if (fleeFrom) return this.computeFleeOnFootInput(bot, fleeFrom, dt);
    const nearestThreat = others[0];
    if (nearestThreat && nearestThreat.dist <= 12.0) {
      const escapeCar = this.findNearestAvailableVehicle(bot.x, bot.y, 8.0, false, bot.deliveredVehicleIds);
      if (escapeCar) {
        return this.buildEnterVehicleInput(bot, escapeCar, dt);
      }
      const fleeAngle = Math.atan2(bot.y - nearestThreat.player.y, bot.x - nearestThreat.player.x);
      return this.buildFootMoveInput(bot, fleeAngle, fleeAngle, InputAction.SPRINT);
    }

    const nearestWeapon = this.findNearestWeaponPickup(bot.x, bot.y);
    if (nearestWeapon) {
      return this.buildPathSprintInput(bot, nearestWeapon.id, nearestWeapon.x, nearestWeapon.y, dt);
    }

    return this.computeRoamInput(bot, dt);
  }

  /**
   * 武装BOTの追跡・攻撃入力生成。
   * ターゲット選定後、遠距離なら車両乗車、射程内なら射撃を行う入力を返す。
   * computeBotInput の武装戦闘ブランチを分離するため切り出している。
   * @param bot 対象BOTプレイヤー
   * @param others 生存中の他プレイヤー一覧
   * @param dt 経過時間（秒）
   * @returns BOTの入力状態
   */
  /**
   * 最寄り回復ピックアップ検索。
   * リスポーン済みで利用可能な回復ピックアップの中から最も近いものを返す。
   * @param x BOTのX座標
   * @param y BOTのY座標
   * @returns 最寄りの回復ピックアップ（存在しない場合は null）
   */
  private findNearestHealthPickup(x: number, y: number): PickupEntity | null {
    return this.findNearestPickupByKind(x, y, 'health');
  }

  /**
   * HP 40% 以下のときに最寄り回復アイテムへ向かう入力を返す。
   * @param bot 対象BOTプレイヤー
   * @param dt 経過時間（秒）
   * @returns 回復移動入力（対象外またはアイテム不在時は null）
   */
  private trySeekHealthPickupInput(bot: PlayerEntity, dt: number): PlayerInputState | null {
    if (bot.hp > PLAYER_CONFIG.maxHp * LOW_HP_SEEK_RATIO) return null;
    const healthPickup = this.findNearestHealthPickup(bot.x, bot.y);
    if (!healthPickup) return null;
    const healDist = Math.hypot(healthPickup.x - bot.x, healthPickup.y - bot.y);
    const wp = this.resolvePathWaypoint(bot, healthPickup.id, healthPickup.x, healthPickup.y, healDist, dt);
    const moveAngle = Math.atan2(wp.y - bot.y, wp.x - bot.x);
    return this.buildFootMoveInput(bot, moveAngle, moveAngle, InputAction.SPRINT);
  }

  /**
   * ターゲットが遠距離または車両乗車中の場合に最寄りの安全な空車へ乗車する入力を返す。
   * @param bot 対象BOTプレイヤー
   * @param target 追跡対象プレイヤー
   * @param dist 対象までの距離（m）
   * @param dt 経過時間（秒）
   * @returns 車両乗車移動入力（不要または車両不在時は null）
   */
  private tryEnterChaseVehicleInput(
    bot: PlayerEntity,
    target: PlayerEntity,
    dist: number,
    dt: number,
  ): PlayerInputState | null {
    const exitCooldown = this.botVehicleExitCooldown.get(bot.id) ?? 0;
    if (exitCooldown > 0 || (dist <= 20.0 && target.vehicleId === null)) return null;
    const searchRadius = target.vehicleId !== null ? 36.0 : Math.min(32.0, dist * 0.85);
    const nearCar = this.findNearestAvailableVehicle(bot.x, bot.y, searchRadius, false, bot.deliveredVehicleIds);
    return nearCar ? this.buildEnterVehicleInput(bot, nearCar, dt) : null;
  }

  /**
   * 射線上に壁・建物等の遮蔽物がないか簡易ステップ判定で検査する。
   * @param x1 始点X座標
   * @param y1 始点Y座標
   * @param x2 終点X座標
   * @param y2 終点Y座標
   * @param z 判定高度
   * @param radius 射線チェック半径
   * @returns 射線が通る場合は true
   */
  private hasClearShotLine(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    z?: number,
    radius = SHOT_LOS_RADIUS,
  ): boolean {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist <= 0.5) return true;
    const steps = Math.max(1, Math.floor(dist / SHOT_LOS_STEP_METERS));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this.world.isPointBlocked(x1 + dx * t, y1 + dy * t, radius, z)) {
        return false;
      }
    }
    return true;
  }

  /**
   * 武器の弾速を考慮した偏差射撃（リード照準）角を算出する。
   * @param bot 対象BOTプレイヤー
   * @param target ターゲットプレイヤー
   * @param weaponId 使用武器ID
   * @returns 照準角（rad）
   */
  private computeLeadAimAngle(bot: PlayerEntity, target: PlayerEntity, weaponId: string): number {
    const dx = target.x - bot.x;
    const dy = target.y - bot.y;
    const dist = Math.hypot(dx, dy);
    const speed = BULLET_SPEED_BY_WEAPON[weaponId] ?? DEFAULT_BULLET_SPEED;
    const leadTime = Math.min(0.8, dist / speed);
    const leadX = dx + (target.vx ?? 0) * leadTime;
    const leadY = dy + (target.vy ?? 0) * leadTime;
    return Math.atan2(leadY, leadX);
  }

  /**
   * 武器ピックアップ候補の優先スコアを算出する（対象外なら null）。
   * @param bot 対象BOTプレイヤー
   * @param pk 評価対象ピックアップ
   * @param currentRank 現在武器のランク
   * @param lowAmmo 弾薬低下中か
   * @returns スコア（対象外は null）
   */
  private scoreWeaponPickup(bot: PlayerEntity, pk: PickupEntity, currentRank: number, lowAmmo: boolean): number | null {
    if (pk.kind !== 'weapon' || pk.respawnTimer > 0) return null;
    const d = Math.hypot(pk.x - bot.x, pk.y - bot.y);
    if (d > WEAPON_UPGRADE_SEARCH_DIST) return null;
    const pkWeaponId = (pk as { weaponId?: string }).weaponId;
    if (!pkWeaponId) return null;
    const pkRank = WEAPON_RANK[pkWeaponId] ?? 2;
    const minRank = lowAmmo ? currentRank : currentRank + 1;
    if (pkRank < minRank) return null;
    return pkRank * 10 - d;
  }

  /**
   * 現在武器が低性能または弾薬低下している場合に、近距離の上位武器ピックアップへ向かう入力を返す。
   * @param bot 対象BOTプレイヤー
   * @param activeSlot 現在の武装スロット
   * @param activeSlot.id 現在武器ID
   * @param activeSlot.ammo 現在残弾数
   * @param dt 経過時間（秒）
   * @returns 武器回収入力（不要または不在時は null）
   */
  private trySeekUpgradeWeaponInput(
    bot: PlayerEntity,
    activeSlot: { id: string; ammo: number },
    dt: number,
  ): PlayerInputState | null {
    const currentRank = WEAPON_RANK[activeSlot.id] ?? 2;
    const maxAmmo = WEAPONS[activeSlot.id as WeaponId]?.maxAmmo ?? Infinity;
    const lowAmmo = Number.isFinite(maxAmmo) && maxAmmo > 0 && activeSlot.ammo / maxAmmo < LOW_AMMO_RATIO;
    if (currentRank > 1 && !lowAmmo) return null;

    let best: PickupEntity | null = null;
    let bestScore = -Infinity;
    for (const pk of this.world.pickups) {
      const score = this.scoreWeaponPickup(bot, pk, currentRank, lowAmmo);
      if (score !== null && score > bestScore) {
        bestScore = score;
        best = pk;
      }
    }
    if (!best) return null;
    const pkDist = Math.hypot(best.x - bot.x, best.y - bot.y);
    const wp = this.resolvePathWaypoint(bot, best.id, best.x, best.y, pkDist, dt);
    const moveAngle = Math.atan2(wp.y - bot.y, wp.x - bot.x);
    return this.buildFootMoveInput(bot, moveAngle, moveAngle, InputAction.SPRINT);
  }

  /**
   * 現在のターゲットが徒歩で到達不能な場合に、他の到達可能な生存ターゲットへ切り替える。
   * @param bot 対象BOTプレイヤー
   * @param currentTarget 現在のターゲット
   * @param others 生存中の他プレイヤー一覧（切り替え先の候補）
   * @param dt 経過時間（秒）
   * @param pinned 現在のターゲットに固定するか（反撃中は切り替えない。§5.2 4.）
   * @returns 確定したターゲットと移動先座標
   */
  private resolveReachableFootTarget(
    bot: PlayerEntity,
    currentTarget: PlayerEntity,
    others: Array<{ player: PlayerEntity; dist: number }>,
    dt: number,
    pinned = false,
  ): { target: PlayerEntity; moveTarget: PathPoint } {
    const dist = Math.hypot(currentTarget.x - bot.x, currentTarget.y - bot.y);
    const moveTarget = this.resolveMoveTargetPoint(bot, currentTarget, dist, dt);
    const isUnreachable = this.isCachedPathUnreachable(
      bot.id,
      currentTarget.x,
      currentTarget.y,
      true,
      currentTarget.id,
      false,
    );
    if (pinned || !isUnreachable || others.length <= 1) {
      return { target: currentTarget, moveTarget };
    }
    for (const cand of others) {
      if (cand.player.id === currentTarget.id) continue;
      bot.botTargetId = cand.player.id;
      bot.botTargetTimer = 4.0;
      this.pathCache.delete(bot.id);
      const altWp = this.resolveMoveTargetPoint(bot, cand.player, cand.dist, dt);
      return { target: cand.player, moveTarget: altWp };
    }
    return { target: currentTarget, moveTarget };
  }

  /**
   * 手配中に近傍の警察系歩行 NPC（視線が通る最寄り個体）を新規検知する。
   * @param bot 対象BOTプレイヤー
   * @returns 最寄りの警察脅威個体と距離（なければ null）
   */
  private scanPolicePedThreat(bot: PlayerEntity): { ped: NpcPedestrian; dist: number } | null {
    const peds = this.world.npcManager?.pedestrians;
    if (!peds) return null;
    let best: { ped: NpcPedestrian; dist: number } | null = null;
    let bestDist = POLICE_PED_THREAT_DIST;
    for (const ped of peds) {
      if (!this.isActivePolicePed(ped)) continue;
      const d = Math.hypot(ped.x - bot.x, ped.y - bot.y);
      if (d >= bestDist) continue;
      if (!this.hasClearShotLine(bot.x, bot.y, ped.x, ped.y, bot.z)) continue;
      bestDist = d;
      best = { ped, dist: d };
    }
    return best;
  }

  /**
   * 警察系の行動可能な歩行 NPC か判定する。
   * @param ped 歩行 NPC
   * @returns 脅威対象なら true
   */
  private isActivePolicePed(ped: NpcPedestrian): boolean {
    return ped.alive && !ped.downed && POLICE_PED_ROLES.has(ped.role);
  }

  /**
   * 手配中の警察歩行 NPC 脅威を、検知ヒステリシスと逃走保持付きで返す（§14-2）。
   * 新規検知は 16m・視線必須、検知済み個体は 20m まで視線不要で継続し、途切れても 1.0s は直前位置からの逃走を保持する。
   * 16m 境界で「逃走⇔目標接近」が毎ティック反転し、type1 旋回で停止連打になるのを防ぐため（保持タイマーは tickBotTimers で更新）。
   * @param bot 対象BOTプレイヤー
   * @returns 警察脅威（なければ null）
   */
  private findNearestPolicePedThreat(bot: PlayerEntity): { x: number; y: number; dist: number } | null {
    if (bot.wantedLevel <= 0) {
      this.botPoliceLatch.delete(bot.id);
      return null;
    }
    const fresh = this.scanPolicePedThreat(bot);
    if (fresh) {
      this.botPoliceLatch.set(bot.id, {
        ped: fresh.ped,
        holdTimer: POLICE_THREAT_HOLD_SEC,
        x: fresh.ped.x,
        y: fresh.ped.y,
      });
      return { x: fresh.ped.x, y: fresh.ped.y, dist: fresh.dist };
    }
    const latch = this.botPoliceLatch.get(bot.id);
    if (!latch) return null;
    const continued = this.continueLatchedPoliceThreat(bot, latch);
    if (continued) return continued;
    if (latch.holdTimer > 0) {
      return { x: latch.x, y: latch.y, dist: Math.hypot(latch.x - bot.x, latch.y - bot.y) };
    }
    this.botPoliceLatch.delete(bot.id);
    return null;
  }

  /**
   * 検知済みの警官が継続距離（20m）以内で行動可能なら、視線を問わず脅威として継続する。
   * @param bot 対象BOTプレイヤー
   * @param latch 検知済み警官の保持状態
   * @param latch.ped 検知済み警官
   * @param latch.x 直近の警官X座標
   * @param latch.y 直近の警官Y座標
   * @returns 継続する脅威（解除なら null）
   */
  private continueLatchedPoliceThreat(
    bot: PlayerEntity,
    latch: { ped: NpcPedestrian; x: number; y: number },
  ): { x: number; y: number; dist: number } | null {
    if (!this.isActivePolicePed(latch.ped)) return null;
    const d = Math.hypot(latch.ped.x - bot.x, latch.ped.y - bot.y);
    if (d >= POLICE_PED_THREAT_RELEASE_DIST) return null;
    latch.x = latch.ped.x;
    latch.y = latch.ped.y;
    return { x: latch.ped.x, y: latch.ped.y, dist: d };
  }

  /**
   * 手配中に近傍で追跡中の警察車両を検索する。
   * @param bot 対象BOTプレイヤー
   * @returns 最寄りの警察車両脅威（なければ null）
   */
  private findNearestPoliceVehicleThreat(bot: PlayerEntity): VehicleActor | null {
    if (bot.wantedLevel <= 0) return null;
    let best: VehicleActor | null = null;
    let bestDist = POLICE_VEH_THREAT_DIST;
    for (const v of this.world.vehicles.values()) {
      if (v.exploded || !v.isPoliceNpc) continue;
      if (v.policeTargetId !== bot.id && !v.sirenActive) continue;
      const d = Math.hypot(v.x - bot.x, v.y - bot.y);
      if (d < bestDist) {
        bestDist = d;
        best = v;
      }
    }
    return best;
  }

  /**
   * 手配中の BOT が近傍の警察脅威に対して応戦（カイト射撃）または離脱すべき場合に入力を返す。
   * @param bot 対象BOTプレイヤー
   * @param activeWeaponId 使用武器ID
   * @param nearestPlayerDist 最寄り敵プレイヤーまでの距離
   * @param dt 経過時間（秒）
   * @returns 警察対応入力（不要時は null）
   */
  /**
   * 低手配度（自然解除可能な Lv.1、または低 HP の Lv.2）で警察への攻撃を避けて逃走を最優先すべきか判定する。
   * @param bot 対象BOTプレイヤー
   * @returns 逃走を最優先すべきなら true
   */
  private shouldEvadePoliceInsteadOfFight(bot: PlayerEntity): boolean {
    if (bot.wantedLevel === 1) return true;
    return bot.wantedLevel === 2 && bot.hp <= PLAYER_CONFIG.maxHp * LOW_HP_SEEK_RATIO;
  }

  /**
   * 手配中の BOT が近傍の警察歩行 NPC へ応戦または離脱する入力を組み立てる。
   * @param bot 対象BOTプレイヤー
   * @param pedThreat 最寄りの警察歩行 NPC 情報
   * @param pedThreat.x 警官X座標
   * @param pedThreat.y 警官Y座標
   * @param pedThreat.dist 警官距離
   * @param activeWeaponId 使用武器ID
   * @param dt 経過時間（秒）
   * @returns 警察歩行 NPC 対応入力
   */
  private buildPolicePedThreatInput(
    bot: PlayerEntity,
    pedThreat: { x: number; y: number; dist: number },
    activeWeaponId: string,
    dt: number,
  ): PlayerInputState {
    const aimAngle = Math.atan2(pedThreat.y - bot.y, pedThreat.x - bot.x);
    const kiteAngle = aimAngle + Math.PI;
    if (this.shouldEvadePoliceInsteadOfFight(bot)) return this.buildSprintAwayInput(bot, kiteAngle, dt);
    const range = WEAPONS[activeWeaponId as WeaponId]?.rangeMeters ?? 18;
    const shouldFire = !EXPLOSIVE_WEAPON_IDS.has(activeWeaponId) || pedThreat.dist >= EXPLOSIVE_SAFE_RANGE_METERS;
    const firePolice = shouldFire && pedThreat.dist <= Math.min(22, range);
    if (firePolice && (this.world.controlPreset ?? 'type1') === 'type1') {
      return this.buildFootMoveInput(bot, aimAngle, aimAngle, InputAction.FIRE, false, true);
    }
    const recovery = this.updateStuckRecovery(bot, dt, true, kiteAngle);
    const actions = firePolice ? InputAction.FIRE : InputAction.SPRINT;
    return this.buildFootMoveInput(bot, recovery ?? kiteAngle, aimAngle, actions, true, Boolean(recovery));
  }

  /**
   * 手配中の BOT が近傍の警察脅威に対して応戦または離脱すべき場合に入力を返す。
   * @param bot 対象BOTプレイヤー
   * @param activeWeaponId 使用武器ID
   * @param nearestPlayerDist 最寄り敵プレイヤーまでの距離
   * @param dt 経過時間（秒）
   * @returns 警察対応入力（不要時は null）
   */
  private tryComputePoliceThreatInput(
    bot: PlayerEntity,
    activeWeaponId: string,
    nearestPlayerDist: number,
    dt: number,
  ): PlayerInputState | null {
    if (bot.wantedLevel <= 0) return null;
    const evadeOnly = this.shouldEvadePoliceInsteadOfFight(bot);
    const pedThreat = this.findNearestPolicePedThreat(bot);
    if (pedThreat && (evadeOnly || pedThreat.dist < nearestPlayerDist)) {
      return this.buildPolicePedThreatInput(bot, pedThreat, activeWeaponId, dt);
    }
    if (!evadeOnly && nearestPlayerDist <= CLOSE_COMBAT_INTERRUPT_DIST) return null;
    const vehThreat = this.findNearestPoliceVehicleThreat(bot);
    if (!vehThreat) return null;
    const awayAngle = Math.atan2(bot.y - vehThreat.y, bot.x - vehThreat.x);
    const recovery = this.updateStuckRecovery(bot, dt, true, awayAngle);
    return this.buildFootMoveInput(bot, recovery ?? awayAngle, awayAngle, InputAction.SPRINT, true, Boolean(recovery));
  }

  /**
   * 武装BOTの追跡・攻撃入力生成。
   * 回復探索・武器アップグレード・車両乗車判断・射撃判断・移動入力組み立てを行う。
   * @param bot 対象BOTプレイヤー
   * @param others 生存中の他プレイヤー一覧
   * @param dt 経過時間（秒）
   * @returns BOTの入力状態
   */
  /**
   * 武装BOTが近接脅威のない状況で回復・武器強化・警察対応を優先すべき場合に入力を返す。
   * @param bot 対象BOTプレイヤー
   * @param activeSlot 現在の武装スロット
   * @param activeSlot.id 現在武器ID
   * @param activeSlot.ammo 現在残弾数
   * @param nearest 最寄り他プレイヤー情報
   * @param nearest.player 最寄り他プレイヤー
   * @param nearest.dist 最寄り他プレイヤー距離
   * @param dt 経過時間（秒）
   * @returns 優先入力（通常交戦時は null）
   */
  private tryComputeArmedPriorityInput(
    bot: PlayerEntity,
    activeSlot: { id: string; ammo: number },
    nearest: { player: PlayerEntity; dist: number },
    dt: number,
  ): PlayerInputState | null {
    if (this.shouldEvadePoliceInsteadOfFight(bot)) {
      const evadeInput = this.tryComputePoliceThreatInput(bot, activeSlot.id, nearest.dist, dt);
      if (evadeInput) return evadeInput;
    }
    const hasCloseThreat =
      nearest.dist <= CLOSE_COMBAT_INTERRUPT_DIST &&
      this.hasClearShotLine(bot.x, bot.y, nearest.player.x, nearest.player.y, bot.z);
    if (hasCloseThreat) return null;
    const healInput = this.trySeekHealthPickupInput(bot, dt);
    if (healInput) return healInput;
    const upgradeInput = this.trySeekUpgradeWeaponInput(bot, activeSlot, dt);
    if (upgradeInput) return upgradeInput;
    return this.tryComputePoliceThreatInput(bot, activeSlot.id, nearest.dist, dt);
  }

  /**
   * 武装BOTの追跡・攻撃入力生成。
   * 回復探索・武器アップグレード・警察対応・車両乗車判断・射撃判断・移動入力組み立てを行う。
   * @param bot 対象BOTプレイヤー
   * @param others 生存中の他プレイヤー一覧
   * @param dt 経過時間（秒）
   * @returns BOTの入力状態
   */
  /**
   * 他プレイヤー不在時の武装BOT自律行動（回復・武器強化・警察対応・車両確保・巡回）を算出する。
   * @param bot 対象BOTプレイヤー
   * @param activeSlot 現在の武装スロット
   * @param activeSlot.id 現在武器ID
   * @param activeSlot.ammo 現在残弾数
   * @param dt 経過時間（秒）
   * @returns BOTの入力状態
   */
  private computeIdleArmedBotInput(
    bot: PlayerEntity,
    activeSlot: { id: string; ammo: number },
    dt: number,
  ): PlayerInputState {
    const policeInput = this.tryComputePoliceThreatInput(bot, activeSlot.id, Infinity, dt);
    if (policeInput) return policeInput;
    const healInput = this.trySeekHealthPickupInput(bot, dt);
    if (healInput) return healInput;
    const upgradeInput = this.trySeekUpgradeWeaponInput(bot, activeSlot, dt);
    if (upgradeInput) return upgradeInput;
    const exitCooldown = this.botVehicleExitCooldown.get(bot.id) ?? 0;
    if (exitCooldown <= 0) {
      const nearCar = this.pickStickyMissionVehicle(bot);
      if (nearCar) return this.buildEnterVehicleInput(bot, nearCar, dt);
    }
    return this.computeRoamInput(bot, dt);
  }

  /**
   * 武装・徒歩 Bot が他プレイヤー生存中でも至近脅威がいなければ近傍の車両を確保・奪取してミッションへ向かう入力を返す。
   * @param bot 対象BOTプレイヤー
   * @param nearest 最寄り他プレイヤー情報
   * @param nearest.player 最寄り他プレイヤー
   * @param nearest.dist 最寄り他プレイヤー距離
   * @param dt 経過時間（秒）
   * @returns 車両確保・奪取入力（不要または車両不在時は null）
   */
  private tryComputeMissionVehicleSeekInput(
    bot: PlayerEntity,
    nearest: { player: PlayerEntity; dist: number },
    dt: number,
  ): PlayerInputState | null {
    const exitCooldown = this.botVehicleExitCooldown.get(bot.id) ?? 0;
    if (exitCooldown > 0) return null;
    if (
      nearest.dist <= MISSION_FOOT_THREAT_DIST &&
      this.hasClearShotLine(bot.x, bot.y, nearest.player.x, nearest.player.y, bot.z)
    ) {
      return null;
    }
    const nearCar = this.pickStickyMissionVehicle(bot);
    return nearCar ? this.buildEnterVehicleInput(bot, nearCar, dt) : null;
  }

  /**
   * 武装BOTの追跡・攻撃入力生成。
   * 回復探索・武器アップグレード・警察対応・車両確保/ミッション・車両乗車判断・射撃判断・移動入力組み立てを行う。
   * @param bot 対象BOTプレイヤー
   * @param others 生存中の他プレイヤー一覧
   * @param dt 経過時間（秒）
   * @returns BOTの入力状態
   */
  private computeArmedBotInput(
    bot: PlayerEntity,
    others: Array<{ player: PlayerEntity; dist: number }>,
    dt: number,
  ): PlayerInputState {
    const activeSlot = bot.weapons[bot.activeWeaponIndex] ?? bot.weapons[0];
    if (others.length === 0) {
      return this.computeIdleArmedBotInput(bot, activeSlot, dt);
    }

    const strategy = this.scoreStrategist.resolve(bot, others, true, dt);
    const preludeInput = this.tryComputeArmedPreludeInput(bot, strategy, activeSlot, others[0], dt);
    if (preludeInput) return preludeInput;
    this.lockHuntTarget(bot, strategy);

    const pinned = strategy.kind === 'retaliate';
    const initialTarget = this.selectBotTarget(bot, others, dt, pinned);
    const initialDist = Math.hypot(initialTarget.x - bot.x, initialTarget.y - bot.y);

    const chaseCarInput = this.tryEnterChaseVehicleInput(bot, initialTarget, initialDist, dt);
    if (chaseCarInput) return chaseCarInput;

    const resolved = this.resolveReachableFootTarget(bot, initialTarget, others, dt, pinned);
    const target = resolved.target;
    const moveTarget = resolved.moveTarget;
    const dx = target.x - bot.x;
    const dy = target.y - bot.y;
    const dist = Math.hypot(dx, dy);
    const aimTargetAngle = this.computeLeadAimAngle(bot, target, activeSlot.id);
    const moveDx = moveTarget.x - bot.x;
    const moveDy = moveTarget.y - bot.y;
    const moveDist = Math.hypot(moveDx, moveDy);
    const hasDirectLine = Math.hypot(moveTarget.x - target.x, moveTarget.y - target.y) < 0.5;
    const isExplosive = EXPLOSIVE_WEAPON_IDS.has(activeSlot.id);
    const losRadius = isExplosive ? EXPLOSIVE_SHOT_LOS_RADIUS : SHOT_LOS_RADIUS;
    const hasShotLine = this.hasClearShotLine(bot.x, bot.y, target.x, target.y, bot.z, losRadius);

    const range = WEAPONS[activeSlot.id]?.rangeMeters ?? 18;
    const tooCloseForExplosive = isExplosive && dist < EXPLOSIVE_SAFE_RANGE_METERS;
    const leadClear =
      !isExplosive ||
      this.hasClearShotLine(
        bot.x,
        bot.y,
        bot.x + Math.cos(aimTargetAngle) * Math.min(dist, EXPLOSIVE_SAFE_RANGE_METERS),
        bot.y + Math.sin(aimTargetAngle) * Math.min(dist, EXPLOSIVE_SAFE_RANGE_METERS),
        bot.z,
        EXPLOSIVE_SHOT_LOS_RADIUS,
      );
    const rawShouldFire =
      !tooCloseForExplosive &&
      hasShotLine &&
      leadClear &&
      (hasDirectLine || dist <= 10.0) &&
      dist <= Math.min(22, range);
    const fireHold = Math.max(0, (this.botFireHoldTimer.get(bot.id) ?? 0) - dt);
    const shouldFire = rawShouldFire || (!tooCloseForExplosive && leadClear && fireHold > 0);
    this.botFireHoldTimer.set(bot.id, rawShouldFire ? FIRE_HOLD_SEC : fireHold);
    return this.buildArmedMoveInput(bot, dist, moveDx, moveDy, moveDist, aimTargetAngle, shouldFire, dt);
  }

  /**
   * 武装・徒歩 Bot の目的に応じた前段の入力（回復・武器強化・警察対応、ミッション車両の確保）を返す。
   * 反撃中は回復・武器強化・警察対応より攻撃者を優先し、狩り・反撃中はミッション車両を探さない（§5.2 4.）。
   * @param bot 対象BOTプレイヤー
   * @param strategy 目的
   * @param activeSlot 現在の武装スロット
   * @param activeSlot.id 現在武器ID
   * @param activeSlot.ammo 現在残弾数
   * @param nearest 最寄り他プレイヤー情報
   * @param nearest.player 最寄り他プレイヤー
   * @param nearest.dist 最寄り他プレイヤー距離
   * @param dt 経過時間（秒）
   * @returns 前段の入力（相手を追う場合は null）
   */
  private tryComputeArmedPreludeInput(
    bot: PlayerEntity,
    strategy: BotGoalDecision,
    activeSlot: { id: string; ammo: number },
    nearest: { player: PlayerEntity; dist: number },
    dt: number,
  ): PlayerInputState | null {
    if (strategy.kind !== 'retaliate') {
      const priorityInput = this.tryComputeArmedPriorityInput(bot, activeSlot, nearest, dt);
      if (priorityInput) return priorityInput;
    }
    return this.tryComputeMissionVehicleSeekInputUnlessHunting(bot, strategy, nearest, dt);
  }

  /**
   * 進行方向前方の車両に対するジャンプまたは乗車アクションを決定する
   * @param bot 対象BOT
   * @param dist ターゲットまでの距離
   * @param moveAngle 移動方向角
   * @returns 追加アクションビットマスク
   */
  private resolveBlockingVehicleAction(bot: PlayerEntity, dist: number, moveAngle: number): number {
    const blockingVeh = this.findBlockingVehicleAhead(bot, moveAngle);
    if (!blockingVeh) return 0;
    const canEnter =
      blockingVeh.driverId === null &&
      (this.botVehicleExitCooldown.get(bot.id) ?? 0) <= 0 &&
      (dist > 14 || this.world.random.next() < 0.5);
    if (canEnter && !bot.lastEnterExitPressed) return InputAction.ENTER_EXIT;
    if (!bot.lastJumpPressed) return InputAction.JUMP_HANDBRAKE;
    return 0;
  }

  /**
   * 交戦中の回避ジャンプを3割の確率で判定してアクションビットを返す。
   * @param bot 対象BOTプレイヤー
   * @param dist ターゲットまでの距離
   * @param shouldFire 射撃交戦中か
   * @returns 追加アクションビット（JUMP_HANDBRAKE または 0）
   */
  private maybeEvasionJumpAction(bot: PlayerEntity, dist: number, shouldFire: boolean): number {
    if (!shouldFire || dist > EVASION_JUMP_RANGE_METERS || bot.lastJumpPressed) return 0;
    if ((this.botEvasionJumpCooldown.get(bot.id) ?? 0) > 0) return 0;
    this.botEvasionJumpCooldown.set(bot.id, EVASION_JUMP_COOLDOWN_SEC);
    return this.world.random.next() < EVASION_JUMP_CHANCE ? InputAction.JUMP_HANDBRAKE : 0;
  }

  /**
   * 射撃・照準時の「止まって狙う」／「後進しながら狙う」入力を生成する。
   * 近距離かつ後方に障害物がない場合は後進しつつ照準し、それ以外は停止して方向を定める。
   * @param bot 対象BOTプレイヤー
   * @param dist ターゲットまでの距離
   * @param targetAngle 照準方向角
   * @param extraActions 発砲・回避ジャンプ等のアクションビット
   * @param dt 経過時間（秒）
   * @returns プレイヤー入力状態
   */
  private buildAimMoveInput(
    bot: PlayerEntity,
    dist: number,
    targetAngle: number,
    extraActions: number,
    dt = 1 / 60,
  ): PlayerInputState {
    const backAngle = targetAngle + Math.PI;
    const canReverse =
      dist <= AIM_REVERSE_MAX_DIST_METERS &&
      !this.isFootPosBlocked(bot.x + Math.cos(backAngle) * 1.8, bot.y + Math.sin(backAngle) * 1.8, 0.5, bot.z);

    if ((this.world.controlPreset ?? 'type1') === 'type1') {
      const diff = Math.atan2(Math.sin(targetAngle - bot.angle), Math.cos(targetAngle - bot.angle));
      const moveX = this.computeType1MoveX(diff, dt);
      const moveY = canReverse && Math.abs(diff) <= Math.PI * 0.58 ? 1 : 0;
      return {
        seq: 0,
        moveX,
        moveY,
        aimAngle: targetAngle,
        actions: extraActions | InputAction.TANK_MODE,
      };
    }

    return {
      seq: 0,
      moveX: canReverse ? Math.cos(backAngle) : 0,
      moveY: canReverse ? Math.sin(backAngle) : 0,
      aimAngle: targetAngle,
      actions: extraActions,
    };
  }

  /**
   * 武装BOTの移動・射撃入力オブジェクトを組み立てる。
   * @param bot 対象BOTプレイヤー
   * @param dist ターゲットまでの距離
   * @param moveDx 移動先へのX差分
   * @param moveDy 移動先へのY差分
   * @param moveDist 移動先までの距離
   * @param targetAngle ターゲット方向の角度
   * @param shouldFire 射撃を行うか
   * @param dt 経過時間（秒）
   * @returns 生成されたプレイヤー入力状態
   */
  private buildArmedMoveInput(
    bot: PlayerEntity,
    dist: number,
    moveDx: number,
    moveDy: number,
    moveDist: number,
    targetAngle: number,
    shouldFire: boolean,
    dt = 1 / 60,
  ): PlayerInputState {
    const evasionJump = this.maybeEvasionJumpAction(bot, dist, shouldFire);
    if (shouldFire) {
      return this.buildAimMoveInput(bot, dist, targetAngle, InputAction.FIRE | evasionJump, dt);
    }

    const canMove = dist > 4 && moveDist > 0.1;
    const rawMoveAngle = moveDist > 0.1 ? Math.atan2(moveDy, moveDx) : targetAngle;
    const recoveryAngle = this.updateStuckRecovery(bot, dt, canMove, rawMoveAngle);
    const effectiveMoveAngle = recoveryAngle ?? rawMoveAngle;
    const aimAngle = moveDist <= 0.1 ? targetAngle : effectiveMoveAngle;
    let actions = InputAction.SPRINT | evasionJump;
    if (canMove && !recoveryAngle) {
      actions |= this.resolveBlockingVehicleAction(bot, dist, effectiveMoveAngle);
    }
    return this.buildFootMoveInput(bot, effectiveMoveAngle, aimAngle, actions, canMove, Boolean(recoveryAngle), dt);
  }

  /**
   * BOT ごとのクールダウン・保持タイマーを経過時間ぶん進める。
   * 分岐によって更新漏れが起きないよう、毎ティック入力生成の冒頭で一括更新するため。
   * @param botId BOTのプレイヤーID
   * @param dt 経過時間（秒）
   */
  private tickBotTimers(botId: string, dt: number): void {
    const timerMaps = [
      this.botVehicleExitCooldown,
      this.botAvoidSideLock,
      this.botEvasionJumpCooldown,
      this.botTurnaroundCooldown,
    ];
    for (const timers of timerMaps) {
      const remain = timers.get(botId) ?? 0;
      if (remain > 0) timers.set(botId, Math.max(0, remain - dt));
    }
    for (const [vehId, remain] of this.botStuckVehicleBlacklist) {
      const next = remain - dt;
      if (next <= 0) this.botStuckVehicleBlacklist.delete(vehId);
      else this.botStuckVehicleBlacklist.set(vehId, next);
    }
    const latch = this.botPoliceLatch.get(botId);
    if (latch) latch.holdTimer -= dt;
  }

  /**
   * BOT入力状態算出。
   * 所持武器や乗車状態に応じて車両操縦・素手探索・武装戦闘の入力を生成する。
   * 毎フレームのBOT行動決定を一元的にディスパッチするため。
   * @param bot 対象BOTプレイヤー
   * @param dt 経過時間（秒）
   * @returns 生成されたプレイヤー入力状態
   */
  computeBotInput(bot: PlayerEntity, dt = 1 / 60): PlayerInputState {
    const weaponIdx = bot.weapons.findIndex((w) => w.id !== 'fist' && w.ammo > 0);
    const hasWeapon = weaponIdx >= 0;
    if (hasWeapon && bot.weapons[bot.activeWeaponIndex]?.id === 'fist') {
      bot.activeWeaponIndex = weaponIdx;
    }

    const others = this.collectAliveOpponents(bot);

    this.tickBotTimers(bot.id, dt);

    if (bot.vehicleId) {
      return this.computeVehicleBotInput(bot, others, hasWeapon, dt);
    }

    // 徒歩時は車両用フェーズをリセット
    bot.botVehiclePhase = undefined;
    bot.botVehicleDecisionTimer = 0;
    this.botVehicleStuck.delete(bot.id);
    this.botVehicleProgress.delete(bot.id);
    this.botVehicleLoop.delete(bot.id);
    this.botVehicleReverse.delete(bot.id);
    this.botVehicleReverseEscalation.delete(bot.id);
    this.botLastSteerError.delete(bot.id);
    this.botMissionProgress.delete(bot.id);

    const longEscapeInput = this.tryUpdateLongStuckEscape(bot, dt, true);
    if (longEscapeInput) return longEscapeInput;

    if (!hasWeapon) {
      return this.computeUnarmedBotInput(bot, others, dt);
    }
    return this.computeArmedBotInput(bot, others, dt);
  }

  /**
   * BOT攻撃ターゲット選択。
   * 現在のターゲットが生存中かつ切替タイマーが残っていれば維持し、それ以外は上位候補から再抽選する。
   * ターゲットの頻繁な切り替わりを防ぎつつ複数相手へ自然に反応させるため。
   * @param bot 対象BOTプレイヤー
   * @param others 距離順の生存他プレイヤー一覧
   * @param dt 経過時間（秒）
   * @param pinned 現在のターゲットに固定するか（反撃中は近くの別の相手へ切り替えない。§5.2 4.）
   * @returns 選択されたターゲットプレイヤー
   */
  private selectBotTarget(
    bot: PlayerEntity,
    others: Array<{ player: PlayerEntity; dist: number }>,
    dt: number,
    pinned = false,
  ): PlayerEntity {
    bot.botTargetTimer = Math.max(0, (bot.botTargetTimer ?? 0) - dt);
    const nearest = others[0];
    const currentTarget = bot.botTargetId ? this.world.players.get(bot.botTargetId) : undefined;
    if (pinned && currentTarget?.alive) return currentTarget;
    if (currentTarget?.alive && bot.botTargetTimer > 0) {
      const currentDist = Math.hypot(currentTarget.x - bot.x, currentTarget.y - bot.y);
      const shouldSwitchToCloser =
        nearest.player.id !== currentTarget.id &&
        nearest.dist + TARGET_SWITCH_DIST_DELTA < currentDist &&
        nearest.dist <= 16.0 &&
        this.hasClearShotLine(bot.x, bot.y, nearest.player.x, nearest.player.y, bot.z);
      if (!shouldSwitchToCloser) {
        return currentTarget;
      }
      bot.botTargetId = nearest.player.id;
      bot.botTargetTimer = 4.0;
      return nearest.player;
    }
    const candidates = others.slice(0, Math.min(2, others.length));
    const chosen = candidates[Math.floor(this.world.random.next() * candidates.length)].player;
    bot.botTargetId = chosen.id;
    bot.botTargetTimer = 4.0;
    return chosen;
  }

  /**
   * 車両搭乗移動入力生成。
   * 指定車両に向かって A* 経路探索で走行し、搭乗可能距離に入った際に乗降アクションを入力する。
   * 素手時や遠距離移動時の車両確保行動を共通化するため。
   * @param bot 対象BOTプレイヤー
   * @param car 搭乗対象の車両エンティティ
   * @param dt 経過時間（秒）
   * @returns 生成されたプレイヤー入力状態
   */
  private buildEnterVehicleInput(bot: PlayerEntity, car: VehicleActor, dt: number): PlayerInputState {
    const carDist = Math.hypot(car.x - bot.x, car.y - bot.y);
    const wp = this.resolvePathWaypoint(bot, car.id, car.x, car.y, carDist, dt, car.id);
    const angleToWp = Math.atan2(wp.y - bot.y, wp.x - bot.x);
    const enterAction = carDist <= 3.0 && !bot.lastEnterExitPressed ? InputAction.ENTER_EXIT : 0;
    // 乗り込む車両の手前では、その車両を跳び越えない（§17-10）
    const allowHop = carDist > VEHICLE_HOP_ENTER_SUPPRESS_DIST;
    return this.buildFootMoveInput(
      bot,
      angleToWp,
      angleToWp,
      InputAction.SPRINT | enterAction,
      true,
      false,
      dt,
      allowHop,
    );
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
  private resolveMoveTargetPoint(bot: PlayerEntity, target: PlayerEntity, dist: number, dt: number): PathPoint {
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
      if (!this.hasClearShotLine(prevX, prevY, p.x, p.y, bot.z, radius)) {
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
      this.getBotBounds(),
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
    const bounds = this.getBotBounds();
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
    if (dist <= PATHFIND_MAX_TARGET_DIST) return this.clampToBotBounds(goalX, goalY);
    const ratio = (PATHFIND_MAX_TARGET_DIST - 2.0) / dist;
    return this.clampToBotBounds(bot.x + (goalX - bot.x) * ratio, bot.y + (goalY - bot.y) * ratio);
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
  private resolvePathWaypoint(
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
    const eff = useRawGoal ? this.clampToBotBounds(goalX, goalY) : this.clampGoalForGrid(bot, goalX, goalY);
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
    return pickPursuitPoint(bot.x, bot.y, wps, cache.waypointIndex, pursuitLookahead(speed));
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
