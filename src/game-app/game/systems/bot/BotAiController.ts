import { InputAction, type PlayerInputState } from '../../../input/InputManager';
import { PLAYER_CONFIG, WEAPONS } from '../../constants';
import type { WeaponId } from '../../GameTypes';
import type { IWorldState, PickupEntity, PlayerEntity } from '../../WorldTypes';
import { BotFootMovement, type BotFootMovementWorld } from './BotFootMovement';
import { FLEE_RULES } from './BotGoalStack';
import type { PathPoint } from './BotPathfinder';
import { BotPathFollowing, type BotPathFollowingWorld } from './BotPathFollowing';
import type { BotGoalDebugInfo, BotGoalDecision } from './BotScoreStrategist';
import { BotVehicleDecisions, type BotVehicleDecisionsWorld } from './BotVehicleDecisions';
import { BotVehicleDriving, type BotVehicleDrivingWorld } from './BotVehicleDriving';
import { computeLeadAimAngle, scoreWeaponPickup, WEAPON_RANK } from './BotWeaponChoice';
import { BotWorldSense, type BotWorldSenseWorld, SHOT_LOS_RADIUS } from './BotWorldSense';

/** {@link BotAiController} がワールドに求めるもの（直接使う項目と、渡し先の部品が使うもの） */
export type BotAiControllerWorld = Pick<IWorldState, 'controlPreset' | 'pickups' | 'players' | 'random'> &
  BotFootMovementWorld &
  BotPathFollowingWorld &
  BotVehicleDecisionsWorld &
  BotVehicleDrivingWorld &
  BotWorldSenseWorld;

/** 素手の Bot が相手から逃げ始める距離・逃げるのをやめる距離（m） */
const UNARMED_FLEE_START_DIST = 12.0;
const UNARMED_FLEE_STOP_DIST = 18.0;

const EXPLOSIVE_SAFE_RANGE_METERS = 7.5;

const EXPLOSIVE_SHOT_LOS_RADIUS = 0.55;

const FIRE_HOLD_SEC = 0.28;

const LOW_HP_SEEK_RATIO = 0.4;

const LOW_AMMO_RATIO = 0.3;

const CLOSE_COMBAT_INTERRUPT_DIST = 12.0;

const AIM_REVERSE_MAX_DIST_METERS = 11.0;

const EVASION_JUMP_CHANCE = 0.3;

const EVASION_JUMP_COOLDOWN_SEC = 1.6;

const EVASION_JUMP_RANGE_METERS = 18.0;

const EXPLOSIVE_WEAPON_IDS: ReadonlySet<string> = new Set(['rocket', 'grenade', 'molotov']);

/**
 * Bot プレイヤーの意思決定（逃走・武器探索・車両搭乗/轢殺・戦闘）と入力生成を担当するコントローラ。
 */
export class BotAiController {
  /** 周囲の把握（当たり・射線・アイテム・警察の脅威） */
  private readonly sense: BotWorldSense;
  /** 経路の追従 */
  private readonly path: BotPathFollowing;
  /** 車の運転 */
  private readonly driving: BotVehicleDriving;
  /** 徒歩の移動 */
  private readonly foot: BotFootMovement;
  /** 車両の選択と乗車中の行動 */
  private readonly decisions: BotVehicleDecisions;

  /**
   * 各処理を、依存する処理だけを渡して組み立てる。
   * @param world ワールド状態インターフェース
   */
  constructor(private readonly world: BotAiControllerWorld) {
    this.sense = new BotWorldSense(world);
    this.path = new BotPathFollowing(world, this.sense);
    this.driving = new BotVehicleDriving(world, this.sense, this.path);
    this.foot = new BotFootMovement(world, this.sense, this.path, this.driving);
    this.decisions = new BotVehicleDecisions(world, this.sense, this.path, this.driving, this.foot);
  }

  /** ティックの開始を知らせ、経路の再計算の回数などを初期化する。 */
  beginTick(): void {
    this.path.beginTick();
  }

  /**
   * Bot の現在の目標と目的スタックを返す（隠しモードの目標表示用）。
   * @param botId Bot ID
   * @returns 表示用情報（この端末でまだ判断していなければ null）
   */
  describeGoals(botId: string): BotGoalDebugInfo | null {
    return this.decisions.describeGoals(botId);
  }

  private botFireHoldTimer = new Map<string, number>();

  private botEvasionJumpCooldown = new Map<string, number>();

  /**
   * 徒歩で攻撃者から逃げる入力を返す。近くに乗れる車両があれば逃げ込み、無ければ攻撃者と反対方向へ走る（§5.2 4.）。
   * @param bot 対象BOTプレイヤー
   * @param attacker 攻撃者
   * @param dt 経過時間（秒）
   * @returns 入力状態
   */
  private computeFleeOnFootInput(bot: PlayerEntity, attacker: PlayerEntity, dt: number): PlayerInputState {
    const car = this.decisions.findNearestAvailableVehicle(
      bot.x,
      bot.y,
      FLEE_RULES.vehicleSearchDist,
      true,
      bot.deliveredVehicleIds,
    );
    if (car) return this.decisions.buildEnterVehicleInput(bot, car, dt);
    return this.foot.buildSprintAwayInput(bot, Math.atan2(bot.y - attacker.y, bot.x - attacker.x), dt);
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
    const strategy = this.decisions.scoreStrategist.resolve(bot, others, false, dt);
    const fleeFrom = strategy.kind === 'flee' ? this.world.players.get(strategy.targetId) : undefined;
    if (fleeFrom) return this.computeFleeOnFootInput(bot, fleeFrom, dt);
    const nearestThreat = others[0];
    if (nearestThreat && this.updateUnarmedFlee(bot.id, nearestThreat.dist)) {
      const escapeCar = this.decisions.findNearestAvailableVehicle(bot.x, bot.y, 8.0, false, bot.deliveredVehicleIds);
      if (escapeCar) {
        return this.decisions.buildEnterVehicleInput(bot, escapeCar, dt);
      }
      const fleeAngle = Math.atan2(bot.y - nearestThreat.player.y, bot.x - nearestThreat.player.x);
      return this.foot.buildFootMoveInput(bot, fleeAngle, fleeAngle, InputAction.SPRINT);
    }

    const nearestWeapon = this.sense.findNearestWeaponPickup(bot.x, bot.y);
    if (nearestWeapon) {
      return this.foot.buildPathSprintInput(bot, nearestWeapon.id, nearestWeapon.x, nearestWeapon.y, dt);
    }

    return this.foot.computeRoamInput(bot, dt);
  }

  /**
   * 素手の Bot が最寄りの相手から逃げるかを、開始と解除の距離を分けて決める。
   * 1 つの距離で決めると、その境界で「逃走」と「目標へ接近」が毎ティック入れ替わるため。
   * @param botId BOTのプレイヤーID
   * @param dist 最寄りの相手までの距離（m）
   * @returns 逃げるなら true
   */
  private updateUnarmedFlee(botId: string, dist: number): boolean {
    const limit = this.decisions.unarmedFleeing.has(botId) ? UNARMED_FLEE_STOP_DIST : UNARMED_FLEE_START_DIST;
    if (dist > limit) {
      this.decisions.unarmedFleeing.delete(botId);
      return false;
    }
    this.decisions.unarmedFleeing.add(botId);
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
    const healthPickup = this.sense.findNearestHealthPickup(bot.x, bot.y);
    if (!healthPickup) return null;
    const healDist = Math.hypot(healthPickup.x - bot.x, healthPickup.y - bot.y);
    const wp = this.path.resolvePathWaypoint(bot, healthPickup.id, healthPickup.x, healthPickup.y, healDist, dt);
    const moveAngle = Math.atan2(wp.y - bot.y, wp.x - bot.x);
    return this.foot.buildFootMoveInput(bot, moveAngle, moveAngle, InputAction.SPRINT);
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
    const exitCooldown = this.decisions.botVehicleExitCooldown.get(bot.id) ?? 0;
    if (exitCooldown > 0 || (dist <= 20.0 && target.vehicleId === null)) return null;
    const searchRadius = target.vehicleId !== null ? 36.0 : Math.min(32.0, dist * 0.85);
    const nearCar = this.decisions.findNearestAvailableVehicle(
      bot.x,
      bot.y,
      searchRadius,
      false,
      bot.deliveredVehicleIds,
    );
    return nearCar ? this.decisions.buildEnterVehicleInput(bot, nearCar, dt) : null;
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
      const score = scoreWeaponPickup(bot, pk, currentRank, lowAmmo);
      if (score !== null && score > bestScore) {
        bestScore = score;
        best = pk;
      }
    }
    if (!best) return null;
    const pkDist = Math.hypot(best.x - bot.x, best.y - bot.y);
    const wp = this.path.resolvePathWaypoint(bot, best.id, best.x, best.y, pkDist, dt);
    const moveAngle = Math.atan2(wp.y - bot.y, wp.x - bot.x);
    return this.foot.buildFootMoveInput(bot, moveAngle, moveAngle, InputAction.SPRINT);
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
    const moveTarget = this.path.resolveMoveTargetPoint(bot, currentTarget, dist, dt);
    const isUnreachable = this.path.isCachedPathUnreachable(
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
      this.path.pathCache.delete(bot.id);
      const altWp = this.path.resolveMoveTargetPoint(bot, cand.player, cand.dist, dt);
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
    if (this.shouldEvadePoliceInsteadOfFight(bot)) return this.foot.buildSprintAwayInput(bot, kiteAngle, dt);
    const range = WEAPONS[activeWeaponId as WeaponId]?.rangeMeters ?? 18;
    const shouldFire = !EXPLOSIVE_WEAPON_IDS.has(activeWeaponId) || pedThreat.dist >= EXPLOSIVE_SAFE_RANGE_METERS;
    const firePolice = shouldFire && pedThreat.dist <= Math.min(22, range);
    if (firePolice && (this.world.controlPreset ?? 'type1') === 'type1') {
      return this.foot.buildFootMoveInput(bot, aimAngle, aimAngle, InputAction.FIRE, false, true);
    }
    const recovery = this.foot.updateStuckRecovery(bot, dt, true, kiteAngle);
    const actions = firePolice ? InputAction.FIRE : InputAction.SPRINT;
    return this.foot.buildFootMoveInput(bot, recovery ?? kiteAngle, aimAngle, actions, true, Boolean(recovery));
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
    const pedThreat = this.sense.findNearestPolicePedThreat(bot);
    if (pedThreat && (evadeOnly || pedThreat.dist < nearestPlayerDist)) {
      return this.buildPolicePedThreatInput(bot, pedThreat, activeWeaponId, dt);
    }
    if (!evadeOnly && nearestPlayerDist <= CLOSE_COMBAT_INTERRUPT_DIST) return null;
    const vehThreat = this.sense.findNearestPoliceVehicleThreat(bot);
    if (!vehThreat) return null;
    const awayAngle = Math.atan2(bot.y - vehThreat.y, bot.x - vehThreat.x);
    const recovery = this.foot.updateStuckRecovery(bot, dt, true, awayAngle);
    return this.foot.buildFootMoveInput(
      bot,
      recovery ?? awayAngle,
      awayAngle,
      InputAction.SPRINT,
      true,
      Boolean(recovery),
    );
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
      this.sense.hasClearShotLine(bot.x, bot.y, nearest.player.x, nearest.player.y, bot.z);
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
    const exitCooldown = this.decisions.botVehicleExitCooldown.get(bot.id) ?? 0;
    if (exitCooldown <= 0) {
      const nearCar = this.decisions.pickStickyMissionVehicle(bot);
      if (nearCar) return this.decisions.buildEnterVehicleInput(bot, nearCar, dt);
    }
    return this.foot.computeRoamInput(bot, dt);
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

    const strategy = this.decisions.scoreStrategist.resolve(bot, others, true, dt);
    const preludeInput = this.tryComputeArmedPreludeInput(bot, strategy, activeSlot, others[0], dt);
    if (preludeInput) return preludeInput;
    this.decisions.lockHuntTarget(bot, strategy);

    const pinned = strategy.kind === 'retaliate';
    const initialTarget = this.decisions.selectBotTarget(bot, others, dt, pinned);
    const initialDist = Math.hypot(initialTarget.x - bot.x, initialTarget.y - bot.y);

    const chaseCarInput = this.tryEnterChaseVehicleInput(bot, initialTarget, initialDist, dt);
    if (chaseCarInput) return chaseCarInput;

    const resolved = this.resolveReachableFootTarget(bot, initialTarget, others, dt, pinned);
    const target = resolved.target;
    const moveTarget = resolved.moveTarget;
    const dx = target.x - bot.x;
    const dy = target.y - bot.y;
    const dist = Math.hypot(dx, dy);
    const aimTargetAngle = computeLeadAimAngle(bot, target, activeSlot.id);
    const moveDx = moveTarget.x - bot.x;
    const moveDy = moveTarget.y - bot.y;
    const moveDist = Math.hypot(moveDx, moveDy);
    const hasDirectLine = Math.hypot(moveTarget.x - target.x, moveTarget.y - target.y) < 0.5;
    const isExplosive = EXPLOSIVE_WEAPON_IDS.has(activeSlot.id);
    const losRadius = isExplosive ? EXPLOSIVE_SHOT_LOS_RADIUS : SHOT_LOS_RADIUS;
    const hasShotLine = this.sense.hasClearShotLine(bot.x, bot.y, target.x, target.y, bot.z, losRadius);

    const range = WEAPONS[activeSlot.id]?.rangeMeters ?? 18;
    const tooCloseForExplosive = isExplosive && dist < EXPLOSIVE_SAFE_RANGE_METERS;
    const leadClear =
      !isExplosive ||
      this.sense.hasClearShotLine(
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
    return this.decisions.tryComputeMissionVehicleSeekInputUnlessHunting(bot, strategy, nearest, dt);
  }

  /**
   * 進行方向前方の車両に対するジャンプまたは乗車アクションを決定する
   * @param bot 対象BOT
   * @param dist ターゲットまでの距離
   * @param moveAngle 移動方向角
   * @returns 追加アクションビットマスク
   */
  private resolveBlockingVehicleAction(bot: PlayerEntity, dist: number, moveAngle: number): number {
    const blockingVeh = this.sense.findBlockingVehicleAhead(bot, moveAngle);
    if (!blockingVeh) return 0;
    const canEnter =
      blockingVeh.driverId === null &&
      (this.decisions.botVehicleExitCooldown.get(bot.id) ?? 0) <= 0 &&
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
      !this.sense.isFootPosBlocked(bot.x + Math.cos(backAngle) * 1.8, bot.y + Math.sin(backAngle) * 1.8, 0.5, bot.z);

    if ((this.world.controlPreset ?? 'type1') === 'type1') {
      const diff = Math.atan2(Math.sin(targetAngle - bot.angle), Math.cos(targetAngle - bot.angle));
      const moveX = this.foot.computeType1MoveX(diff, dt);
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
    const recoveryAngle = this.foot.updateStuckRecovery(bot, dt, canMove, rawMoveAngle);
    const effectiveMoveAngle = recoveryAngle ?? rawMoveAngle;
    const aimAngle = moveDist <= 0.1 ? targetAngle : effectiveMoveAngle;
    let actions = InputAction.SPRINT | evasionJump;
    if (canMove && !recoveryAngle) {
      actions |= this.resolveBlockingVehicleAction(bot, dist, effectiveMoveAngle);
    }
    return this.foot.buildFootMoveInput(
      bot,
      effectiveMoveAngle,
      aimAngle,
      actions,
      canMove,
      Boolean(recoveryAngle),
      dt,
    );
  }

  /**
   * BOT ごとのクールダウン・保持タイマーを経過時間ぶん進める。
   * 分岐によって更新漏れが起きないよう、毎ティック入力生成の冒頭で一括更新するため。
   * @param botId BOTのプレイヤーID
   * @param dt 経過時間（秒）
   */
  private tickBotTimers(botId: string, dt: number): void {
    const timerMaps = [
      this.decisions.botVehicleExitCooldown,
      this.foot.botAvoidSideLock,
      this.botEvasionJumpCooldown,
      this.driving.botTurnaroundCooldown,
    ];
    for (const timers of timerMaps) {
      const remain = timers.get(botId) ?? 0;
      if (remain > 0) timers.set(botId, Math.max(0, remain - dt));
    }
    if (!this.path.sharedTimersTicked) {
      this.path.sharedTimersTicked = true;
      this.tickVehicleBlacklist(dt);
    }
    const latch = this.sense.botPoliceLatch.get(botId);
    if (latch) latch.holdTimer -= dt;
  }

  /**
   * 一時除外した車両の残り時間を進める（全 Bot 共通なので 1 ティックに 1 回だけ呼ぶ）。
   * @param dt 経過時間（秒）
   */
  private tickVehicleBlacklist(dt: number): void {
    for (const [vehId, remain] of this.driving.botStuckVehicleBlacklist) {
      const next = remain - dt;
      if (next <= 0) this.driving.botStuckVehicleBlacklist.delete(vehId);
      else this.driving.botStuckVehicleBlacklist.set(vehId, next);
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

    const others = this.sense.collectAliveOpponents(bot);

    this.tickBotTimers(bot.id, dt);
    // 乗り降りの動作中は操作を受け付けないので、停滞の検知なども進めずに待つ（player_controls.md §5.5）
    if (bot.boarding) return { seq: 0, moveX: 0, moveY: 0, aimAngle: bot.angle, actions: 0 };

    if (bot.vehicleId) {
      return this.decisions.computeVehicleBotInput(bot, others, hasWeapon, dt);
    }

    // 徒歩時は車両用フェーズをリセット
    bot.botVehiclePhase = undefined;
    bot.botVehicleDecisionTimer = 0;
    this.driving.botVehicleStuck.delete(bot.id);
    this.driving.botVehicleProgress.delete(bot.id);
    this.driving.botVehicleLoop.delete(bot.id);
    this.driving.botVehicleReverse.delete(bot.id);
    this.driving.botVehicleReverseEscalation.delete(bot.id);
    this.driving.botLastSteerError.delete(bot.id);
    this.driving.botMissionProgress.delete(bot.id);

    const longEscapeInput = this.foot.tryUpdateLongStuckEscape(bot, dt, true);
    if (longEscapeInput) return longEscapeInput;

    if (!hasWeapon) {
      return this.computeUnarmedBotInput(bot, others, dt);
    }
    return this.computeArmedBotInput(bot, others, dt);
  }
}
