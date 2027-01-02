import { InputAction, type PlayerInputState } from '../../../input/InputManager';
import type { VehicleActor } from '../../VehicleActor';
import type { IWorldState, PlayerEntity } from '../../WorldTypes';
import { isAboveStreet } from '../vehicle/VehicleLevels';
import { vehicleObbSurfaceDist } from '../vehicle/VehicleObbGeometry';
import type { BotFootMovement } from './BotFootMovement';
import type { LaneBounds } from './BotLaneRouter';
import { computeMissionApproach } from './BotMissionApproach';
import type { BotPathFollowing } from './BotPathFollowing';
import {
  type BotGoalDebugInfo,
  type BotGoalDecision,
  BotScoreStrategist,
  type BotScoreStrategistWorld,
} from './BotScoreStrategist';
import { type BotVehicleDriving, MISSION_WAIT_PHASES } from './BotVehicleDriving';
import type { BotWorldSense } from './BotWorldSense';

/** {@link BotVehicleDecisions} がワールドに求めるもの（直接使う項目と、渡し先の部品が使うもの） */
export type BotVehicleDecisionsWorld = Pick<
  IWorldState,
  'getGroundElevationAt' | 'players' | 'random' | 'vehicleMissions' | 'vehicles'
> &
  BotScoreStrategistWorld;

const VEHICLE_EXIT_COOLDOWN_SEC = 4.0;

/** 電動キックボード乗車中に他の車両へ乗り換える探索半径（m） */
const KICKBOARD_UPGRADE_SEARCH_DIST = 40.0;

/** 乗り換えで降りた電動キックボードを再搭乗候補から除外する期間（秒） */
const KICKBOARD_SWITCH_BLACKLIST_SEC = 20.0;

/** 電動キックボードから乗り換える相手の車速の上限（m/s） */
const KICKBOARD_UPGRADE_MAX_SPEED = 3.0;

/** 電動キックボードから乗り換えない緊急車両（現場へ出動中・隊員が活動中のことが多い） */
const KICKBOARD_UPGRADE_EXCLUDED: ReadonlySet<string> = new Set(['ambulance', 'firetruck']);

/** 乗車操作をする目標車両までの距離（m） */
const ENTER_VEHICLE_DIST = 3.0;

const VEHICLE_HEIGHT_DIFF_EXIT_METERS = 2.0;

const TARGET_SWITCH_DIST_DELTA = 6.0;

/** 乗り込む車両までこの距離以内ではジャンプしない [m] */
const VEHICLE_HOP_ENTER_SUPPRESS_DIST = 8;

const MISSION_COMBAT_INTERRUPT_DIST = 5.0;

const MISSION_FOOT_THREAT_DIST = 8.0;

const MISSION_VEHICLE_SEARCH_DIST = 48.0;

/** 確保中の車両から乗り換える最小の距離短縮（m。§14-2） */
const MISSION_VEHICLE_SWITCH_DELTA = 6.0;

/**
 * 目的が相手を倒しに行くもの（狩り・反撃）か。
 * @param strategy 目的
 * @returns 狩り・反撃なら true
 */
function isPursuitGoal(strategy: BotGoalDecision): strategy is { kind: 'hunt' | 'retaliate'; targetId: string } {
  return strategy.kind === 'hunt' || strategy.kind === 'retaliate';
}

/** Bot の車両選択・乗降・追跡と乗車中の行動を決定する。 */
export class BotVehicleDecisions {
  /** スコア戦の行動選択（性格・イレギュラー行動。game_rules_and_master_data §5.2） */
  readonly scoreStrategist: BotScoreStrategist;

  /** 素手で相手から逃げている最中の Bot */
  readonly unarmedFleeing = new Set<string>();

  /**
   * Bot の現在の目標と目的スタックを返す（隠しモードの参照モード F4 表示用。replay_and_free_camera.md §5.2）。
   * @param botId Bot ID
   * @returns 表示用情報（この端末でまだ判断していなければ null）
   */
  describeGoals(botId: string): BotGoalDebugInfo | null {
    const info = this.scoreStrategist.debugInfoOf(botId);
    if (!info) return null;
    return { ...info, pathTargetId: this.path.pathCache.get(botId)?.targetId ?? null };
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
  tryComputeMissionVehicleSeekInputUnlessHunting(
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
   * @param world ワールド状態インターフェース
   * @param sense 周囲の把握
   * @param path 経路の追従
   * @param driving 車の運転
   * @param foot 徒歩の移動
   */
  constructor(
    private readonly world: BotVehicleDecisionsWorld,
    private readonly sense: BotWorldSense,
    private readonly path: BotPathFollowing,
    private readonly driving: BotVehicleDriving,
    private readonly foot: BotFootMovement,
  ) {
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
    const moveTarget = this.path.resolveMoveTargetPoint(bot, target, dist, dt);
    return this.driving.driveBotTowards(
      bot,
      moveTarget.x,
      moveTarget.y,
      false,
      dt,
      this.driving.shouldSuppressRamReverse(bot, dist),
    );
  }

  /**
   * 目的が狩り・反撃なら、その相手を攻撃対象に固定する。
   * @param bot 対象BOTプレイヤー
   * @param strategy 目的
   */
  lockHuntTarget(bot: PlayerEntity, strategy: BotGoalDecision): void {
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
    const bounds = this.sense.getBotBounds();
    /**
     * 搭乗候補として有効か
     * @param v 車両
     * @returns 有効なら true
     */
    const isAvailable = (v: VehicleActor): boolean =>
      !skipIds?.has(v.id) && this.isVehicleAvailableForBot(v, bounds, allowNpcOccupied);
    // 電動キックボードは、他の車両が 1 台も無いときだけ選ぶ
    return (
      this.findNearestOfKind(px, py, maxDist, false, isAvailable) ??
      this.findNearestOfKind(px, py, maxDist, true, isAvailable)
    );
  }

  /**
   * 電動キックボードか、それ以外の車両から、条件に合う最寄りの 1 台を返す
   * 条件の判定は接地高さの検索を伴うので、いまの候補より近い車両だけ調べる。
   * @param px 基準X座標
   * @param py 基準Y座標
   * @param maxDist 探索最大距離
   * @param kickboard 電動キックボードを探すなら true、それ以外を探すなら false
   * @param isAvailable 搭乗候補として有効かを返す関数
   * @returns 最寄りの車両（無ければ null）
   */
  private findNearestOfKind(
    px: number,
    py: number,
    maxDist: number,
    kickboard: boolean,
    isAvailable: (v: VehicleActor) => boolean,
  ): VehicleActor | null {
    let best: VehicleActor | null = null;
    let bestDist = maxDist;
    for (const v of this.world.vehicles.values()) {
      if ((v.category === 'kickboard') !== kickboard) continue;
      const d = Math.hypot(v.x - px, v.y - py);
      if (d >= bestDist || !isAvailable(v)) continue;
      bestDist = d;
      best = v;
    }
    return best;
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
    this.driving.botStuckVehicleBlacklist.set(currentVeh.id, KICKBOARD_SWITCH_BLACKLIST_SEC);
    return true;
  }

  /**
   * 電動キックボードから乗り換えられる車両（無人または低速。緊急車両を除く）が近くにあるか判定する。
   * 走り去る車を見て降りても追いつけず、また乗る繰り返しになるのを防ぐため、車速で絞る。
   * @param bot 対象BOTプレイヤー
   * @returns 乗り換え先があれば true
   */
  private hasKickboardUpgradeNear(bot: PlayerEntity): boolean {
    const bounds = this.sense.getBotBounds();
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
    if (v.exploded || v.category === 'train' || this.sense.isVehicleDangerous(v)) return false;
    if ((this.driving.botStuckVehicleBlacklist.get(v.id) ?? 0) > 0) return false;
    if (!this.sense.isInsideOptionalBounds(v.x, v.y, bounds)) return false;
    if (!this.sense.isVehicleClaimable(v, allowNpcOccupied)) return false;
    // 高架の上の車へは、下の道を走る Bot からはたどり着けない（接地高さの検索を伴うので最後に調べる）
    return !isAboveStreet(this.world, v);
  }

  /**
   * 車両確保（ミッション用）で目指す車両を、確保中の車両を優先して選ぶ（§14-2）。
   * 確保中の車両が引き続き搭乗可能なら維持し、新しい候補が 6m 以上近い場合のみ切り替える。
   * 毎ティック最寄りを選び直して目標が入れ替わり、徒歩で向き直しを繰り返すのを防ぐため。
   * 自分が目的地へ届けた車両は選ばない（game_rules_and_master_data §5.2 5.）。
   * @param bot 対象BOTプレイヤー
   * @returns 目指す車両（候補なしなら null）
   */
  pickStickyMissionVehicle(bot: PlayerEntity): VehicleActor | null {
    const delivered = bot.deliveredVehicleIds;
    const nearest = this.findNearestAvailableVehicle(bot.x, bot.y, MISSION_VEHICLE_SEARCH_DIST, true, delivered);
    const keptId = this.botSeekVehicleId.get(bot.id);
    const kept = keptId && !delivered?.has(keptId) ? this.world.vehicles.get(keptId) : undefined;
    const keepValid =
      kept !== undefined &&
      this.isVehicleAvailableForBot(kept, this.sense.getBotBounds(), true) &&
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
    const policeEvade = this.sense.findNearestPoliceVehicleThreat(bot);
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
    const bounds = this.sense.getBotBounds();
    if (bounds && (awayX < bounds.minX || awayX > bounds.maxX || awayY < bounds.minY || awayY > bounds.maxY)) {
      const centerX = (bounds.minX + bounds.maxX) * 0.5;
      const centerY = (bounds.minY + bounds.maxY) * 0.5;
      const cx = centerX - bot.x;
      const cy = centerY - bot.y;
      const cLen = Math.hypot(cx, cy) || 1;
      awayX = bot.x + (cx / cLen) * 40;
      awayY = bot.y + (cy / cLen) * 40;
    }
    const clamped = this.sense.clampToBotBounds(awayX, awayY);
    const evadeDist = Math.hypot(clamped.x - bot.x, clamped.y - bot.y);
    const wp = this.path.resolvePathWaypoint(bot, goalId, clamped.x, clamped.y, evadeDist, dt, bot.vehicleId);
    return this.driving.driveBotTowards(bot, wp.x, wp.y, false, dt);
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
    const wp = this.path.resolvePathWaypoint(
      bot,
      `mission_${currentVeh.id}`,
      summary.destX,
      summary.destY,
      destDist,
      dt,
      currentVeh.id,
    );
    const driveInput = this.driving.driveBotTowards(bot, wp.x, wp.y, false, dt);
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
    const roamTarget = this.foot.getOrCreateRoamGoal(bot);
    const roamDist = Math.hypot(roamTarget.x - bot.x, roamTarget.y - bot.y);
    const wp = this.path.resolvePathWaypoint(bot, 'roam_veh', roamTarget.x, roamTarget.y, roamDist, dt, bot.vehicleId);
    return this.driving.driveBotTowards(bot, wp.x, wp.y, false, dt);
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
  computeVehicleBotInput(
    bot: PlayerEntity,
    others: Array<{ player: PlayerEntity; dist: number }>,
    hasWeapon: boolean,
    dt: number,
  ): PlayerInputState {
    if (this.driving.shouldForceExitCurrentVehicle(bot, hasWeapon, dt)) {
      this.botVehicleExitCooldown.set(bot.id, VEHICLE_EXIT_COOLDOWN_SEC);
      return this.driving.driveBotTowards(bot, bot.x, bot.y, true, dt);
    }
    if (this.shouldExitKickboardForUpgrade(bot)) {
      return this.driving.driveBotTowards(bot, bot.x, bot.y, true, dt);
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

    const moveTarget = this.path.resolveMoveTargetPoint(bot, target, dist, dt);
    const shouldExit = this.shouldExitVehicleForCombat(bot, target, dist, hasWeapon);
    if (shouldExit) {
      this.botVehicleExitCooldown.set(bot.id, VEHICLE_EXIT_COOLDOWN_SEC);
    }
    const suppressWallReverse = this.driving.shouldSuppressRamReverse(bot, dist);
    return this.driving.driveBotTowards(bot, moveTarget.x, moveTarget.y, shouldExit, dt, suppressWallReverse);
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
      this.path.isCachedPathUnreachable(bot.id, target.x, target.y, dist <= 25.0, target.id, Boolean(bot.vehicleId))
    ) {
      return true;
    }
    const heightDiff = Math.abs((target.z ?? 0) - (bot.z ?? 0));
    const exitRange = heightDiff >= VEHICLE_HEIGHT_DIFF_EXIT_METERS ? 20.0 : 16.0;
    return bot.botVehiclePhase === 'exit_attack' && dist <= exitRange;
  }

  botVehicleExitCooldown = new Map<string, number>();

  private botSeekVehicleId = new Map<string, string>();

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
      this.sense.hasClearShotLine(bot.x, bot.y, nearest.player.x, nearest.player.y, bot.z)
    ) {
      return null;
    }
    const nearCar = this.pickStickyMissionVehicle(bot);
    return nearCar ? this.buildEnterVehicleInput(bot, nearCar, dt) : null;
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
  selectBotTarget(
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
        this.sense.hasClearShotLine(bot.x, bot.y, nearest.player.x, nearest.player.y, bot.z);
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
      const isExcluded = (this.driving.botStuckVehicleBlacklist.get(v.id) ?? 0) > 0;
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
  buildEnterVehicleInput(bot: PlayerEntity, car: VehicleActor, dt: number): PlayerInputState {
    const carDist = Math.hypot(car.x - bot.x, car.y - bot.y);
    const wp = this.path.resolvePathWaypoint(bot, car.id, car.x, car.y, carDist, dt, car.id);
    const angleToWp = Math.atan2(wp.y - bot.y, wp.x - bot.x);
    const canEnter = carDist <= ENTER_VEHICLE_DIST && !this.isUnwantedVehicleCloser(bot, car);
    const enterAction = canEnter && !bot.lastEnterExitPressed ? InputAction.ENTER_EXIT : 0;
    // 乗り込む車両の手前では、その車両を跳び越えない（§17-10）
    const allowHop = carDist > VEHICLE_HOP_ENTER_SUPPRESS_DIST;
    return this.foot.buildFootMoveInput(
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
