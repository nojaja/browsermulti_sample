import { TileType } from '../../../map/MapData';
import { InputAction, type PlayerInputState } from '../../input/InputManager';
import { PLAYER_CONFIG, WEAPONS } from '../constants';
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
const AVOID_SIDE_LOCK_SEC = 0.7;
const STUCK_RADIUS_METERS = 0.8;
const EXPLOSIVE_SAFE_RANGE_METERS = 7.5;
const LOW_HP_SEEK_RATIO = 0.4;
const EXPLOSIVE_WEAPON_IDS: ReadonlySet<string> = new Set(['rocket', 'grenade', 'molotov']);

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
   * BOT車両操舵入力生成。
   * 指定された目標座標へ向かって車両を運転する入力状態を生成し、必要に応じて降車アクションを付与する。
   * 乗車中の体当たり追跡や敵前での降車遷移を統一的に入力へ変換するため。
   * @param bot 対象BOTプレイヤー
   * @param targetX 目標X座標
   * @param targetY 目標Y座標
   * @param exitCar 降車入力を行う場合は true
   * @returns 生成されたプレイヤー入力状態
   */
  driveBotTowards(bot: PlayerEntity, targetX: number, targetY: number, exitCar = false): PlayerInputState {
    const v = bot.vehicleId ? this.world.vehicles.get(bot.vehicleId) : null;
    const baseAngle = v ? v.angle : bot.angle;
    const desired = Math.atan2(targetY - bot.y, targetX - bot.x);
    const diff = Math.atan2(Math.sin(desired - baseAngle), Math.cos(desired - baseAngle));
    const frontBlocked =
      v !== undefined &&
      v !== null &&
      this.world.isPointBlocked(v.x + Math.cos(baseAngle) * 2.5, v.y + Math.sin(baseAngle) * 2.5, 0.85);
    const shouldReverse = !exitCar && frontBlocked;
    const reverseSteer = Math.abs(diff) < 0.15 ? 0.8 : -diff;
    const steerDiff = shouldReverse ? reverseSteer : diff;
    const moveX = Math.max(-1, Math.min(1, steerDiff * 2.0));
    let moveY = shouldReverse ? 1 : -1;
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
   * @param dist ターゲットまでの距離
   * @param hasWeapon 有効武器を所持しているか
   * @param dt 経過時間（秒）
   */
  private updateBotVehiclePhase(bot: PlayerEntity, dist: number, hasWeapon: boolean, dt: number): void {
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
      this.botVehicleExitCooldown.set(bot.id, 4.0);
      return this.driveBotTowards(bot, bot.x, bot.y, true);
    }

    const stuckOnRoad = this.updateVehicleStuckCheck(bot, dt);
    if (stuckOnRoad) {
      this.botVehicleExitCooldown.set(bot.id, 4.0);
      return this.driveBotTowards(bot, bot.x, bot.y, true);
    }

    if (others.length === 0) {
      return hasWeapon
        ? { seq: 0, moveX: 0, moveY: 0, aimAngle: bot.angle, actions: 0 }
        : this.driveBotTowards(bot, bot.x, bot.y, true);
    }

    const target = this.selectBotTarget(bot, others, dt);
    const dist = Math.hypot(target.x - bot.x, target.y - bot.y);
    this.updateBotVehiclePhase(bot, dist, hasWeapon, dt);

    const moveTarget = this.resolveMoveTargetPoint(bot, target, dist, dt);
    const shouldExit = bot.botVehiclePhase === 'exit_attack' && dist <= 16.0;
    if (shouldExit) {
      this.botVehicleExitCooldown.set(bot.id, 4.0);
    }
    return this.driveBotTowards(bot, moveTarget.x, moveTarget.y, shouldExit);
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
  private botStuckState = new Map<
    string,
    { x: number; y: number; timer: number; escapeTimer: number; escapeAngle: number }
  >();

  /**
   * 車両乗車中のBOTが狭い道等で停滞しているかを検知する
   * @param bot 対象BOT
   * @param dt 経過時間（秒）
   * @returns スタック状態なら true
   */
  private updateVehicleStuckCheck(bot: PlayerEntity, dt: number): boolean {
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
      if (!this.world.isPointBlocked(bot.x + Math.cos(cand) * 1.4, bot.y + Math.sin(cand) * 1.4, 0.5, bot.z)) {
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
   * 武装BOTの追跡・攻撃入力生成。
   * 回復探索・車両乗車判断・射撃判断・移動入力組み立てを行う。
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

    const target = this.selectBotTarget(bot, others, dt);
    const dx = target.x - bot.x;
    const dy = target.y - bot.y;
    const dist = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);

    const chaseCarInput = this.tryEnterChaseVehicleInput(bot, target, dist, dt);
    if (chaseCarInput) return chaseCarInput;

    const moveTarget = this.resolveMoveTargetPoint(bot, target, dist, dt);
    const moveDx = moveTarget.x - bot.x;
    const moveDy = moveTarget.y - bot.y;
    const moveDist = Math.hypot(moveDx, moveDy);
    const hasDirectLine = Math.hypot(moveTarget.x - target.x, moveTarget.y - target.y) < 0.5;

    const activeSlot = bot.weapons[bot.activeWeaponIndex] ?? bot.weapons[0];
    const range = WEAPONS[activeSlot.id]?.rangeMeters ?? 18;
    const tooCloseForExplosive = EXPLOSIVE_WEAPON_IDS.has(activeSlot.id) && dist < EXPLOSIVE_SAFE_RANGE_METERS;
    const shouldFire = !tooCloseForExplosive && (hasDirectLine || dist <= 6.0) && dist <= Math.min(22, range);
    return this.buildArmedMoveInput(bot, dist, moveDx, moveDy, moveDist, angle, shouldFire, dt);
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
    const canMove = isCloseCombat || (dist > 4 && moveDist > 0.1);
    const strafeSide = this.botAvoidSide.get(bot.id) ?? 1;
    const strafeAngle = targetAngle + strafeSide * Math.PI * 0.5;
    let rawMoveAngle = targetAngle;
    if (isCloseCombat) {
      rawMoveAngle = strafeAngle;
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
    const clearanceRadius = inVehicle ? VEHICLE_PATH_CLEARANCE : FOOT_PATH_CLEARANCE;
    const waypoints = this.pathfinder.findPath(bot.x, bot.y, goalX, goalY, {
      clearanceRadius,
      currentZ: bot.z,
      excludeVehicleId,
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
