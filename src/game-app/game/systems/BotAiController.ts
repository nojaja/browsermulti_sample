import { TileType } from '../../../map/MapData';
import { InputAction, type PlayerInputState } from '../../input/InputManager';
import { PLAYER_CONFIG, WEAPONS, type WeaponId } from '../constants';
import type { PickupEntity, PlayerEntity, VehicleActor, IWorldState as WorldState } from '../WorldTypes';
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
}

const MAX_REPATHS_PER_TICK = 1;
const VEHICLE_PATH_CLEARANCE = 1.6;
const FOOT_PATH_CLEARANCE = 0.5;
const VEHICLE_LOW_HP_RATIO = 0.25;
const VEHICLE_EXIT_COOLDOWN_SEC = 4.0;
const REVERSE_HOLD_SEC = 0.45;
const VEHICLE_PROGRESS_WINDOW_SEC = 2.6;
const VEHICLE_PROGRESS_MIN_METERS = 1.5;
const VEHICLE_HEIGHT_DIFF_EXIT_METERS = 2.0;
const AVOID_SIDE_LOCK_SEC = 0.7;
const STUCK_RADIUS_METERS = 0.8;
const EXPLOSIVE_SAFE_RANGE_METERS = 7.5;
const LOW_HP_SEEK_RATIO = 0.4;
const WEAPON_UPGRADE_SEARCH_DIST = 15.0;
const LOW_AMMO_RATIO = 0.3;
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
 * Bot プレイヤーの意思決定（逃走・武器探索・車両搭乗/轢殺・戦闘）と入力生成を担当するコントローラ。
 */
export class BotAiController {
  private readonly pathfinder: BotPathfinder;
  private readonly pathCache = new Map<string, BotPathState>();
  private repathsThisTick = 0;

  /**
   * ティック開始時にフレーム内 A* 再計算予算をリセットする。
   */
  beginTick(): void {
    this.repathsThisTick = 0;
  }

  /**
   * BOT AIコントローラの初期化。
   * ワールド状態への参照を保持してBOTの周辺探索と入力生成を行えるようにする。
   * BOT制御ロジックをワールド状態本体から分離するため。
   * @param world ワールド状態インターフェース
   */
  constructor(private readonly world: WorldState) {
    this.pathfinder = new BotPathfinder(world);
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
   * 指定座標から最大距離以内にある未爆発・安全・無人・非列車の車両のうち最も近いものを返す。
   * 素手時や移動時の車両確保判断に利用するため。
   * @param px 基準X座標
   * @param py 基準Y座標
   * @param maxDist 探索最大距離
   * @returns 最寄りの搭乗可能車両（存在しない場合は null）
   */
  findNearestAvailableVehicle(px: number, py: number, maxDist: number): VehicleActor | null {
    let best: VehicleActor | null = null;
    let bestDist = maxDist;
    for (const v of this.world.vehicles.values()) {
      if (v.exploded || v.category === 'train' || v.driverId !== null || this.isVehicleDangerous(v)) continue;
      const d = Math.hypot(v.x - px, v.y - py);
      if (d < bestDist) {
        bestDist = d;
        best = v;
      }
    }
    return best;
  }

  /**
   * 車両操舵時の後退ヒステリシス状態を更新し、後退継続中なら使用する操舵値を返す。
   * @param bot 対象BOTプレイヤー
   * @param v 乗車中車両（徒歩時は null）
   * @param diff 目標角との角度差
   * @param frontBlocked 前方障害物の有無
   * @param exitCar 降車指示か
   * @param dt 経過時間（秒）
   * @returns 後退継続状態（後退しない場合は null）
   */
  private updateVehicleReverseState(
    bot: PlayerEntity,
    v: VehicleActor | null | undefined,
    diff: number,
    frontBlocked: boolean,
    exitCar: boolean,
    dt: number,
  ): { steer: number } | null {
    if (exitCar || !v) {
      this.botVehicleReverse.delete(bot.id);
      return null;
    }
    const existing = this.botVehicleReverse.get(bot.id);
    if (frontBlocked) {
      return this.holdReverseWhileBlocked(bot.id, existing, diff, dt);
    }
    if (!existing) return null;
    existing.timer -= dt;
    if (existing.timer <= 0) {
      this.botVehicleReverse.delete(bot.id);
      return null;
    }
    return { steer: existing.steer };
  }

  /**
   * 前方遮蔽時の後退ステートを維持または再設定する。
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
    }
    const fallbackSteer = Math.abs(diff) < 0.15 ? 0.8 : -diff;
    const steer = existing ? existing.steer : fallbackSteer;
    this.botVehicleReverse.set(botId, { timer: REVERSE_HOLD_SEC, steer });
    return { steer };
  }

  /**
   * 速度と操舵角に応じたスロットル入力（前進時）を算出する。
   * @param speed 現在車速（m/s）
   * @param steerDiff 操舵角度差（rad）
   * @returns 前進スロットル入力（-1〜0）
   */
  private computeForwardThrottle(speed: number, steerDiff: number): number {
    const absAngle = Math.abs(steerDiff);
    if (speed > 10 && absAngle > 0.6) {
      return -Math.max(0.35, 1.0 - (absAngle - 0.6) * 0.6);
    }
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
   * @returns 生成されたプレイヤー入力状態
   */
  driveBotTowards(bot: PlayerEntity, targetX: number, targetY: number, exitCar = false, dt = 0): PlayerInputState {
    const v = bot.vehicleId ? this.world.vehicles.get(bot.vehicleId) : null;
    const baseAngle = v ? v.angle : bot.angle;
    const desired = Math.atan2(targetY - bot.y, targetX - bot.x);
    const diff = Math.atan2(Math.sin(desired - baseAngle), Math.cos(desired - baseAngle));
    const frontBlocked =
      v !== undefined &&
      v !== null &&
      this.world.isPointBlocked(v.x + Math.cos(baseAngle) * 2.5, v.y + Math.sin(baseAngle) * 2.5, 0.85, v.z);
    const reverseState = this.updateVehicleReverseState(bot, v, diff, frontBlocked, exitCar, dt);
    const shouldReverse = reverseState !== null;
    const steerDiff = reverseState ? reverseState.steer : diff;
    const speed = v ? Math.hypot(v.vx ?? 0, v.vy ?? 0) : 0;
    const steerGain = speed <= 12 ? 2.0 : Math.max(0.9, 2.0 - (speed - 12) * 0.05);
    const moveX = Math.max(-1, Math.min(1, steerDiff * steerGain));
    let moveY = shouldReverse ? 1 : this.computeForwardThrottle(speed, steerDiff);
    if (exitCar) moveY = 0;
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
  private computeVehicleBotInput(
    bot: PlayerEntity,
    others: Array<{ player: PlayerEntity; dist: number }>,
    hasWeapon: boolean,
    dt: number,
  ): PlayerInputState {
    const currentVeh = bot.vehicleId ? this.world.vehicles.get(bot.vehicleId) : null;
    if (currentVeh && this.isVehicleDangerous(currentVeh)) {
      this.botVehicleExitCooldown.set(bot.id, VEHICLE_EXIT_COOLDOWN_SEC);
      return this.driveBotTowards(bot, bot.x, bot.y, true, dt);
    }

    const stuckOnRoad = this.updateVehicleStuckCheck(bot, dt);
    if (stuckOnRoad) {
      this.botVehicleExitCooldown.set(bot.id, VEHICLE_EXIT_COOLDOWN_SEC);
      return this.driveBotTowards(bot, bot.x, bot.y, true, dt);
    }

    if (others.length === 0) {
      return hasWeapon
        ? { seq: 0, moveX: 0, moveY: 0, aimAngle: bot.angle, actions: 0 }
        : this.driveBotTowards(bot, bot.x, bot.y, true, dt);
    }

    const target = this.selectBotTarget(bot, others, dt);
    const dist = Math.hypot(target.x - bot.x, target.y - bot.y);
    this.updateBotVehiclePhase(bot, target, dist, hasWeapon, dt);

    const moveTarget = this.resolveMoveTargetPoint(bot, target, dist, dt);
    const shouldExit = this.shouldExitVehicleForCombat(bot, target, dist, hasWeapon);
    if (shouldExit) {
      this.botVehicleExitCooldown.set(bot.id, VEHICLE_EXIT_COOLDOWN_SEC);
    }
    return this.driveBotTowards(bot, moveTarget.x, moveTarget.y, shouldExit, dt);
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
    if (hasWeapon && this.isCachedPathUnreachable(bot.id, target.x, target.y, dist <= 25.0)) {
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
  private botVehicleExitCooldown = new Map<string, number>();
  private botVehicleStuck = new Map<string, { x: number; y: number; timer: number }>();
  private botVehicleProgress = new Map<string, { x: number; y: number; timer: number }>();
  private botVehicleReverse = new Map<string, { timer: number; steer: number }>();
  private botStuckState = new Map<
    string,
    { x: number; y: number; timer: number; escapeTimer: number; escapeAngle: number }
  >();

  /**
   * 車両が狭い道で通れない場合（A* が空配列、または近中距離で目標手前で途切れている）か判定する。
   * @param botId BOTのプレイヤーID
   * @param goalX 目標X座標
   * @param goalY 目標Y座標
   * @param checkPartialEnd 途中打ち切りも到達不能とみなすか
   * @returns 到達不能な場合は true
   */
  private isCachedPathUnreachable(botId: string, goalX?: number, goalY?: number, checkPartialEnd = false): boolean {
    const cache = this.pathCache.get(botId);
    if (!cache) return false;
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
   * @returns スタック状態なら true
   */
  private updateVehicleStuckCheck(bot: PlayerEntity, dt: number): boolean {
    let progress = this.botVehicleProgress.get(bot.id);
    if (!progress) {
      progress = { x: bot.x, y: bot.y, timer: 0 };
      this.botVehicleProgress.set(bot.id, progress);
    } else if (Math.hypot(bot.x - progress.x, bot.y - progress.y) >= VEHICLE_PROGRESS_MIN_METERS) {
      progress.x = bot.x;
      progress.y = bot.y;
      progress.timer = 0;
    } else {
      progress.timer += dt;
      if (progress.timer >= VEHICLE_PROGRESS_WINDOW_SEC) {
        progress.timer = 0;
        this.botVehicleStuck.delete(bot.id);
        return true;
      }
    }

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
    if (st.timer < 1.2) return false;
    st.timer = 0;
    return true;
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
    if (!wantsMove) {
      st.x = bot.x;
      st.y = bot.y;
      st.timer = 0;
      return null;
    }
    if (Math.hypot(bot.x - st.x, bot.y - st.y) >= STUCK_RADIUS_METERS) {
      st.x = bot.x;
      st.y = bot.y;
      st.timer = 0;
      return null;
    }
    st.timer += dt;
    if (st.timer < 0.45) return null;

    st.timer = 0;
    st.escapeTimer = 0.7;
    this.pathCache.delete(bot.id);
    const side = this.botAvoidSide.get(bot.id) ?? 1;
    this.botAvoidSide.set(bot.id, side === 1 ? -1 : 1);
    const candidates = [
      desiredAngle + side * Math.PI * 0.5,
      desiredAngle - side * Math.PI * 0.5,
      desiredAngle + side * Math.PI * 0.8,
      desiredAngle + Math.PI,
    ];
    for (const cand of candidates) {
      if (!this.isFootPosBlocked(bot.x + Math.cos(cand) * 1.4, bot.y + Math.sin(cand) * 1.4, 0.5, bot.z)) {
        st.escapeAngle = cand;
        return cand;
      }
    }
    st.escapeAngle = desiredAngle + Math.PI;
    return st.escapeAngle;
  }

  /**
   * 徒歩進行方向前方の建物・壁を事前検知し、衝突前に左右の空き方向へ回避する
   * @param bot 対象BOT
   * @param rawAngle 目標進行角
   * @returns 回避後の進行角
   */
  private steerAroundBuilding(bot: PlayerEntity, rawAngle: number): number {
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
    if (!frontNear && !frontFar) return rawAngle;

    const pref = this.botAvoidSide.get(bot.id) ?? 1;
    const locked = (this.botAvoidSideLock.get(bot.id) ?? 0) > 0;
    const offsets = locked
      ? [
          pref * 0.42 * Math.PI,
          pref * 0.65 * Math.PI,
          pref * 0.85 * Math.PI,
          -pref * 0.42 * Math.PI,
          -pref * 0.65 * Math.PI,
          -pref * 0.85 * Math.PI,
        ]
      : [
          pref * 0.42 * Math.PI,
          -pref * 0.42 * Math.PI,
          pref * 0.65 * Math.PI,
          -pref * 0.65 * Math.PI,
          pref * 0.85 * Math.PI,
          -pref * 0.85 * Math.PI,
        ];
    for (const off of offsets) {
      const cand = rawAngle + off;
      const blocked = this.isFootPosBlocked(bot.x + Math.cos(cand) * 1.3, bot.y + Math.sin(cand) * 1.3, 0.45, bot.z);
      if (!blocked) {
        const chosenSide: 1 | -1 = off >= 0 ? 1 : -1;
        this.botAvoidSide.set(bot.id, chosenSide);
        this.botAvoidSideLock.set(bot.id, AVOID_SIDE_LOCK_SEC);
        return cand;
      }
    }
    return rawAngle;
  }

  /**
   * 操作モード (type1 旋回 / casual ダイレクト) に応じた徒歩移動入力を生成する
   * @param bot 対象BOT
   * @param rawMoveAngle 目標進行角
   * @param aimAngle 照準角
   * @param actions アクションビットマスク
   * @param canMove 移動するか
   * @param skipSteer 建物回避ステアリングをスキップするか（脱出行動時）
   * @returns 生成されたプレイヤー入力状態
   */
  private buildFootMoveInput(
    bot: PlayerEntity,
    rawMoveAngle: number,
    aimAngle: number,
    actions: number,
    canMove = true,
    skipSteer = false,
  ): PlayerInputState {
    const moveAngle = canMove && !skipSteer ? this.steerAroundBuilding(bot, rawMoveAngle) : rawMoveAngle;
    if ((this.world.controlPreset ?? 'type1') === 'type1') {
      const targetAngle = canMove ? moveAngle : aimAngle;
      const diff = Math.atan2(Math.sin(targetAngle - bot.angle), Math.cos(targetAngle - bot.angle));
      const moveX = Math.max(-1, Math.min(1, diff * 2.5));
      const moveY = canMove && Math.abs(diff) <= Math.PI * 0.42 ? -1 : 0;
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
    const nearestThreat = others[0];
    if (nearestThreat && nearestThreat.dist <= 12.0) {
      const escapeCar = this.findNearestAvailableVehicle(bot.x, bot.y, 8.0);
      if (escapeCar) {
        return this.buildEnterVehicleInput(bot, escapeCar, dt);
      }
      const fleeAngle = Math.atan2(bot.y - nearestThreat.player.y, bot.x - nearestThreat.player.x);
      return this.buildFootMoveInput(bot, fleeAngle, fleeAngle, InputAction.SPRINT);
    }

    const nearestWeapon = this.findNearestWeaponPickup(bot.x, bot.y);
    if (nearestWeapon) {
      const rawDist = Math.hypot(nearestWeapon.x - bot.x, nearestWeapon.y - bot.y);
      const wp = this.resolvePathWaypoint(bot, nearestWeapon.id, nearestWeapon.x, nearestWeapon.y, rawDist, dt);
      const moveAngle = Math.atan2(wp.y - bot.y, wp.x - bot.x);
      return this.buildFootMoveInput(bot, moveAngle, moveAngle, InputAction.SPRINT);
    }

    return { seq: 0, moveX: 0, moveY: 0, aimAngle: bot.angle, actions: 0 };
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
    const nearCar = this.findNearestAvailableVehicle(bot.x, bot.y, searchRadius);
    return nearCar ? this.buildEnterVehicleInput(bot, nearCar, dt) : null;
  }

  /**
   * 射線上に壁・建物等の遮蔽物がないか簡易ステップ判定で検査する。
   * @param x1 始点X座標
   * @param y1 始点Y座標
   * @param x2 終点X座標
   * @param y2 終点Y座標
   * @param z 判定高度
   * @returns 射線が通る場合は true
   */
  private hasClearShotLine(x1: number, y1: number, x2: number, y2: number, z?: number): boolean {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist <= 0.5) return true;
    const steps = Math.max(1, Math.floor(dist / SHOT_LOS_STEP_METERS));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this.world.isPointBlocked(x1 + dx * t, y1 + dy * t, SHOT_LOS_RADIUS, z)) {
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
   * @param others 生存中の他プレイヤー一覧
   * @param dt 経過時間（秒）
   * @returns 確定したターゲットと移動先座標
   */
  private resolveReachableFootTarget(
    bot: PlayerEntity,
    currentTarget: PlayerEntity,
    others: Array<{ player: PlayerEntity; dist: number }>,
    dt: number,
  ): { target: PlayerEntity; moveTarget: PathPoint } {
    const dist = Math.hypot(currentTarget.x - bot.x, currentTarget.y - bot.y);
    const moveTarget = this.resolveMoveTargetPoint(bot, currentTarget, dist, dt);
    if (!this.isCachedPathUnreachable(bot.id) || others.length <= 1) {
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
   * 武装BOTの追跡・攻撃入力生成。
   * 回復探索・武器アップグレード・車両乗車判断・射撃判断・移動入力組み立てを行う。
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
    if (others.length === 0) {
      return { seq: 0, moveX: 0, moveY: 0, aimAngle: bot.angle, actions: 0 };
    }

    const healInput = this.trySeekHealthPickupInput(bot, dt);
    if (healInput) return healInput;

    const activeSlot = bot.weapons[bot.activeWeaponIndex] ?? bot.weapons[0];
    const upgradeInput = this.trySeekUpgradeWeaponInput(bot, activeSlot, dt);
    if (upgradeInput) return upgradeInput;

    const initialTarget = this.selectBotTarget(bot, others, dt);
    const initialDist = Math.hypot(initialTarget.x - bot.x, initialTarget.y - bot.y);

    const chaseCarInput = this.tryEnterChaseVehicleInput(bot, initialTarget, initialDist, dt);
    if (chaseCarInput) return chaseCarInput;

    const resolved = this.resolveReachableFootTarget(bot, initialTarget, others, dt);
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
    const hasShotLine = this.hasClearShotLine(bot.x, bot.y, target.x, target.y, bot.z);

    const range = WEAPONS[activeSlot.id]?.rangeMeters ?? 18;
    const tooCloseForExplosive = EXPLOSIVE_WEAPON_IDS.has(activeSlot.id) && dist < EXPLOSIVE_SAFE_RANGE_METERS;
    const shouldFire =
      !tooCloseForExplosive && hasShotLine && (hasDirectLine || dist <= 6.0) && dist <= Math.min(22, range);
    return this.buildArmedMoveInput(bot, dist, moveDx, moveDy, moveDist, aimTargetAngle, shouldFire, dt);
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
    const isCloseCombat = dist <= 4 && shouldFire;
    const isMidStrafe = dist > 6 && dist <= 18 && shouldFire && moveDist > 0.1;
    const canMove = isCloseCombat || (dist > 4 && moveDist > 0.1);
    const strafeSide = this.botAvoidSide.get(bot.id) ?? 1;
    const strafeAngle = targetAngle + strafeSide * Math.PI * 0.5;
    let rawMoveAngle = targetAngle;
    if (isCloseCombat) {
      rawMoveAngle = strafeAngle;
    } else if (isMidStrafe) {
      rawMoveAngle = Math.atan2(moveDy, moveDx) + strafeSide * 0.45;
    } else if (moveDist > 0.1) {
      rawMoveAngle = Math.atan2(moveDy, moveDx);
    }
    const recoveryAngle = this.updateStuckRecovery(bot, dt, canMove, rawMoveAngle);
    const effectiveMoveAngle = recoveryAngle ?? rawMoveAngle;
    const aimAngle = shouldFire || moveDist <= 0.1 ? targetAngle : effectiveMoveAngle;
    let actions = shouldFire ? InputAction.FIRE : InputAction.SPRINT;
    if (canMove && !recoveryAngle && !isCloseCombat) {
      actions |= this.resolveBlockingVehicleAction(bot, dist, effectiveMoveAngle);
    }
    return this.buildFootMoveInput(bot, effectiveMoveAngle, aimAngle, actions, canMove, Boolean(recoveryAngle));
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

    const exitCd = this.botVehicleExitCooldown.get(bot.id) ?? 0;
    if (exitCd > 0) {
      this.botVehicleExitCooldown.set(bot.id, Math.max(0, exitCd - dt));
    }
    const avoidLock = this.botAvoidSideLock.get(bot.id) ?? 0;
    if (avoidLock > 0) {
      this.botAvoidSideLock.set(bot.id, Math.max(0, avoidLock - dt));
    }

    if (bot.vehicleId) {
      return this.computeVehicleBotInput(bot, others, hasWeapon, dt);
    }

    // 徒歩時は車両用フェーズをリセット
    bot.botVehiclePhase = undefined;
    bot.botVehicleDecisionTimer = 0;
    this.botVehicleStuck.delete(bot.id);
    this.botVehicleProgress.delete(bot.id);
    this.botVehicleReverse.delete(bot.id);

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
   * @returns 選択されたターゲットプレイヤー
   */
  private selectBotTarget(
    bot: PlayerEntity,
    others: Array<{ player: PlayerEntity; dist: number }>,
    dt: number,
  ): PlayerEntity {
    bot.botTargetTimer = Math.max(0, (bot.botTargetTimer ?? 0) - dt);
    const currentTarget = bot.botTargetId ? this.world.players.get(bot.botTargetId) : undefined;
    if (currentTarget?.alive && bot.botTargetTimer > 0) {
      return currentTarget;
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
    return this.buildFootMoveInput(bot, angleToWp, angleToWp, InputAction.SPRINT | enterAction);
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
    const preferRoad = inVehicle;
    const clearanceRadius = inVehicle ? VEHICLE_PATH_CLEARANCE : FOOT_PATH_CLEARANCE;
    const waypoints = this.pathfinder.findPath(bot.x, bot.y, goalX, goalY, {
      clearanceRadius,
      currentZ: bot.z,
      excludeVehicleId,
      preferRoad,
    });
    const repathDelay =
      waypoints.length === 0 ? 0.55 + this.world.random.next() * 0.25 : 0.35 + this.world.random.next() * 0.15;
    const cache: BotPathState = {
      targetId: goalId,
      goalX,
      goalY,
      waypoints,
      waypointIndex: 0,
      repathTimer: repathDelay,
      minCooldown: 0.15,
      inVehicle,
    };
    this.pathCache.set(bot.id, cache);
    return cache;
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
    let effGoalX = goalX;
    let effGoalY = goalY;
    if (dist > PATHFIND_MAX_TARGET_DIST) {
      const ratio = (PATHFIND_MAX_TARGET_DIST - 2.0) / dist;
      effGoalX = bot.x + (goalX - bot.x) * ratio;
      effGoalY = bot.y + (goalY - bot.y) * ratio;
    }

    const inVehicle = Boolean(bot.vehicleId);
    let cache = this.pathCache.get(bot.id);
    if (cache) {
      cache.repathTimer -= dt;
      cache.minCooldown = Math.max(0, cache.minCooldown - dt);
    }

    if (
      !this.isPathCacheValid(cache, goalId, effGoalX, effGoalY, Math.min(dist, PATHFIND_MAX_TARGET_DIST), inVehicle)
    ) {
      if (this.repathsThisTick < MAX_REPATHS_PER_TICK) {
        this.repathsThisTick++;
        cache = this.recomputeBotPath(bot, goalId, effGoalX, effGoalY, inVehicle, excludeVehicleId);
      } else if (!cache) {
        return { x: effGoalX, y: effGoalY };
      }
    }

    const reachThreshold = inVehicle ? 2.6 : 1.2;
    while (cache.waypointIndex < cache.waypoints.length) {
      const wp = cache.waypoints[cache.waypointIndex];
      if (Math.hypot(wp.x - bot.x, wp.y - bot.y) > reachThreshold) {
        return wp;
      }
      cache.waypointIndex++;
    }

    return { x: effGoalX, y: effGoalY };
  }
}
