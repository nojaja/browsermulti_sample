import { InputAction, type PlayerInputState } from '../../input/InputManager';
import { PLAYER_CONFIG, WEAPONS, type WeaponId } from '../constants';
import type { VehicleActor } from '../VehicleActor';
import type { IWorldState, PickupEntity, PlayerEntity } from '../WorldTypes';
import { BotFootMovement } from './bot/BotFootMovement';
import { FLEE_RULES } from './bot/BotGoalStack';
import { computeMissionApproach } from './bot/BotMissionApproach';
import { type BotGoalDebugInfo, type BotGoalDecision, BotScoreStrategist } from './bot/BotScoreStrategist';
import { MISSION_WAIT_PHASES } from './bot/BotVehicleDriving';
import { SHOT_LOS_RADIUS } from './bot/BotWorldSense';
import type { LaneBounds } from './BotLaneRouter';
import { type PathPoint } from './BotPathfinder';
import { isAboveStreet } from './vehicle/VehicleLevels';
import { vehicleObbSurfaceDist } from './vehicle/VehicleObbGeometry';

const VEHICLE_EXIT_COOLDOWN_SEC = 4.0;

/** 電動キックボード乗車中に他の車両へ乗り換える探索半径（m） */
const KICKBOARD_UPGRADE_SEARCH_DIST = 40.0;

/** 乗り換えで降りた電動キックボードを再搭乗候補から除外する期間（秒） */
const KICKBOARD_SWITCH_BLACKLIST_SEC = 20.0;

/** 電動キックボードから乗り換える相手の車速の上限（m/s） */
const KICKBOARD_UPGRADE_MAX_SPEED = 3.0;

/** 電動キックボードから乗り換えない緊急車両（現場へ出動中・隊員が活動中のことが多い） */
const KICKBOARD_UPGRADE_EXCLUDED: ReadonlySet<string> = new Set(['ambulance', 'firetruck']);

/** 素手の Bot が相手から逃げ始める距離・逃げるのをやめる距離（m） */
const UNARMED_FLEE_START_DIST = 12.0;
const UNARMED_FLEE_STOP_DIST = 18.0;

/** 乗車操作をする目標車両までの距離（m） */
const ENTER_VEHICLE_DIST = 3.0;

const VEHICLE_HEIGHT_DIFF_EXIT_METERS = 2.0;

const EXPLOSIVE_SAFE_RANGE_METERS = 7.5;

const EXPLOSIVE_SHOT_LOS_RADIUS = 0.55;

const FIRE_HOLD_SEC = 0.28;

const LOW_HP_SEEK_RATIO = 0.4;

const WEAPON_UPGRADE_SEARCH_DIST = 15.0;

const LOW_AMMO_RATIO = 0.3;

const CLOSE_COMBAT_INTERRUPT_DIST = 12.0;

const TARGET_SWITCH_DIST_DELTA = 6.0;

const AIM_REVERSE_MAX_DIST_METERS = 11.0;

const EVASION_JUMP_CHANCE = 0.3;

/** 乗り込む車両までこの距離以内ではジャンプしない [m] */
const VEHICLE_HOP_ENTER_SUPPRESS_DIST = 8;

const EVASION_JUMP_COOLDOWN_SEC = 1.6;

const EVASION_JUMP_RANGE_METERS = 18.0;

const MISSION_COMBAT_INTERRUPT_DIST = 5.0;

const MISSION_FOOT_THREAT_DIST = 8.0;

const MISSION_VEHICLE_SEARCH_DIST = 48.0;

/** 確保中の車両から乗り換える最小の距離短縮（m。§14-2） */
const MISSION_VEHICLE_SWITCH_DELTA = 6.0;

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
export class BotAiController extends BotFootMovement {
  /** スコア戦の行動選択（性格・イレギュラー行動。game_rules_and_master_data §5.2） */
  private readonly scoreStrategist: BotScoreStrategist;

  /** 素手で相手から逃げている最中の Bot */
  private readonly unarmedFleeing = new Set<string>();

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
   * BOT AIコントローラの初期化。
   * ワールド状態への参照を保持してBOTの周辺探索と入力生成を行えるようにする。
   * BOT制御ロジックをワールド状態本体から分離するため。
   * @param world ワールド状態インターフェース
   */
  constructor(world: IWorldState) {
    super(world);
    this.scoreStrategist = new BotScoreStrategist(world);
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
    let bestKickboard: VehicleActor | null = null;
    let bestKickboardDist = maxDist;
    for (const v of this.world.vehicles.values()) {
      if (skipIds?.has(v.id) || !this.isVehicleAvailableForBot(v, bounds, allowNpcOccupied)) continue;
      const d = Math.hypot(v.x - px, v.y - py);
      if (v.category === 'kickboard') {
        if (d < bestKickboardDist) {
          bestKickboardDist = d;
          bestKickboard = v;
        }
      } else if (d < bestDist) {
        bestDist = d;
        best = v;
      }
    }
    return best ?? bestKickboard;
  }

  /**
   * 電動キックボード乗車中に、乗り換え可能な他の車両が近くにあれば降車して乗り換えるか判定する。
   * 降車直後に別の車両へ即座に向かえるよう、ここでは再乗車クールダウンは設定せず元の電動キックボードのみ一時除外する。
   * @param bot 対象BOTプレイヤー
   * @returns 乗り換えのため降車すべきなら true
   */
  private shouldExitKickboardForUpgrade(bot: PlayerEntity): boolean {
    const currentVeh = bot.vehicleId ? this.world.vehicles.get(bot.vehicleId) : null;
    if (!currentVeh || currentVeh.category !== 'kickboard') return false;
    const summary = this.world.vehicleMissions?.getMissionSummaryForVehicle?.(currentVeh.id);
    if (summary && MISSION_WAIT_PHASES.has(summary.phase)) return false;
    if (!this.hasKickboardUpgradeNear(bot)) return false;
    this.botStuckVehicleBlacklist.set(currentVeh.id, KICKBOARD_SWITCH_BLACKLIST_SEC);
    return true;
  }

  /**
   * 電動キックボードから乗り換えられる車両（無人または低速。緊急車両を除く）が近くにあるか判定する。
   * 走り去る車を見て降りても追いつけず、また乗る繰り返しになるのを防ぐため、車速で絞る。
   * @param bot 対象BOTプレイヤー
   * @returns 乗り換え先があれば true
   */
  private hasKickboardUpgradeNear(bot: PlayerEntity): boolean {
    const bounds = this.getBotBounds();
    for (const v of this.world.vehicles.values()) {
      if (v.category === 'kickboard' || KICKBOARD_UPGRADE_EXCLUDED.has(v.category)) continue;
      if (Math.hypot(v.x - bot.x, v.y - bot.y) >= KICKBOARD_UPGRADE_SEARCH_DIST) continue;
      const isCatchable = v.driverId === null || Math.hypot(v.vx, v.vy) <= KICKBOARD_UPGRADE_MAX_SPEED;
      if (!isCatchable || bot.deliveredVehicleIds?.has(v.id)) continue;
      if (this.isVehicleAvailableForBot(v, bounds, true)) return true;
    }
    return false;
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
    // 高架の上の車へは、下の道を走る Bot からはたどり着けない
    if (isAboveStreet(this.world, v)) return false;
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
      this.isVehicleAvailableForBot(kept, this.getBotBounds(), true) &&
      // 電動キックボードは、他の車両が見つかるまでのつなぎ
      (kept.category !== 'kickboard' || nearest?.category === 'kickboard') &&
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
    if (this.shouldExitKickboardForUpgrade(bot)) {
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

  private botVehicleExitCooldown = new Map<string, number>();

  private botFireHoldTimer = new Map<string, number>();

  private botEvasionJumpCooldown = new Map<string, number>();

  private botSeekVehicleId = new Map<string, string>();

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
    if (nearestThreat && this.updateUnarmedFlee(bot.id, nearestThreat.dist)) {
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
   * 素手の Bot が最寄りの相手から逃げるかを、開始と解除の距離を分けて決める。
   * 1 つの距離で決めると、その境界で「逃走」と「目標へ接近」が毎ティック入れ替わるため。
   * @param botId BOTのプレイヤーID
   * @param dist 最寄りの相手までの距離（m）
   * @returns 逃げるなら true
   */
  private updateUnarmedFlee(botId: string, dist: number): boolean {
    const limit = this.unarmedFleeing.has(botId) ? UNARMED_FLEE_STOP_DIST : UNARMED_FLEE_START_DIST;
    if (dist > limit) {
      this.unarmedFleeing.delete(botId);
      return false;
    }
    this.unarmedFleeing.add(botId);
    return true;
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
    if (!this.sharedTimersTicked) {
      this.sharedTimersTicked = true;
      this.tickVehicleBlacklist(dt);
    }
    const latch = this.botPoliceLatch.get(botId);
    if (latch) latch.holdTimer -= dt;
  }

  /**
   * 一時除外した車両の残り時間を進める（全 Bot 共通なので 1 ティックに 1 回だけ呼ぶ）。
   * @param dt 経過時間（秒）
   */
  private tickVehicleBlacklist(dt: number): void {
    for (const [vehId, remain] of this.botStuckVehicleBlacklist) {
      const next = remain - dt;
      if (next <= 0) this.botStuckVehicleBlacklist.delete(vehId);
      else this.botStuckVehicleBlacklist.set(vehId, next);
    }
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
    // 乗り降りの動作中は操作を受け付けないので、停滞の検知なども進めずに待つ（player_controls.md §5.5）
    if (bot.boarding) return { seq: 0, moveX: 0, moveY: 0, aimAngle: bot.angle, actions: 0 };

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
   * 乗車操作をすると、目標ではなく乗りたくない車両に乗ってしまう位置か判定する。
   * 乗車操作は車体の表面が最も近い車両に乗るため、一時除外中の車両・電動キックボードが目標より近ければ乗らない。
   * @param bot 対象BOTプレイヤー
   * @param car 搭乗対象の車両エンティティ
   * @returns 乗りたくない車両の方が近ければ true
   */
  private isUnwantedVehicleCloser(bot: PlayerEntity, car: VehicleActor): boolean {
    for (const v of this.world.vehicles.values()) {
      if (v.id === car.id || v.exploded) continue;
      const isExcluded = (this.botStuckVehicleBlacklist.get(v.id) ?? 0) > 0;
      const isSpareKickboard = v.category === 'kickboard' && car.category !== 'kickboard';
      if (!isExcluded && !isSpareKickboard) continue;
      if (vehicleObbSurfaceDist(bot.x, bot.y, v) < vehicleObbSurfaceDist(bot.x, bot.y, car)) return true;
    }
    return false;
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
    const canEnter = carDist <= ENTER_VEHICLE_DIST && !this.isUnwantedVehicleCloser(bot, car);
    const enterAction = canEnter && !bot.lastEnterExitPressed ? InputAction.ENTER_EXIT : 0;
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
}
