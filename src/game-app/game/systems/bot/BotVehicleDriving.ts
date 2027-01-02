import { InputAction, type PlayerInputState } from '../../../input/InputManager';
import type { VehicleActor } from '../../VehicleActor';
import type { IWorldState, PlayerEntity } from '../../WorldTypes';
import { missionArrivalRadius } from './BotMissionApproach';
import type { BotPathFollowing } from './BotPathFollowing';
import { isInsideTurningCircle } from './BotPursuit';
import type { BotWorldSense } from './BotWorldSense';

/** {@link BotVehicleDriving} がワールドに求めるもの（直接使う項目） */
export type BotVehicleDrivingWorld = Pick<IWorldState, 'isPointBlocked' | 'vehicleMissions' | 'vehicles'>;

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

/** 目標が後方とみなす角度差（§14-4） */
const VEHICLE_TURNAROUND_ANGLE_RAD = Math.PI * 0.6;

/** 切り返しを行う最大車速（m/s。§14-4） */
const VEHICLE_TURNAROUND_MAX_SPEED = 6.0;

/** 切り返しの後退保持時間（秒。§14-4） */
const VEHICLE_TURNAROUND_REVERSE_SEC = 0.8;

/** 切り返し開始から次の切り返しを許可するまでの時間（秒。後退できない場所での後退連発防止。§14-4） */
const VEHICLE_TURNAROUND_COOLDOWN_SEC = 2.3;

/** 最終目標が旋回円の内側にあるときブレーキで減速する車速の範囲（m/s。§16-2） */
const TURN_CIRCLE_COAST_MIN_SPEED = 5.0;

const TURN_CIRCLE_COAST_MAX_SPEED = 14.0;

/** 車速の上限をこれだけ超えたらブレーキを踏む（m/s。§18-1） */
const ROUTE_SPEED_BRAKE_MARGIN = 1.5;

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

/** 到着半径に対する停滞判定免除範囲の比率（停車保持中の誤降車防止。§14-1） */
const MISSION_HOLD_STUCK_EXEMPT_RATIO = 1.2;

export const MISSION_WAIT_PHASES: ReadonlySet<string> = new Set(['boarding', 'waiting_passenger', 'alighting']);

/**
 * 車の運転（ハンドル・加減速・切り返し）と、乗車中の停滞の検出。
 */
export class BotVehicleDriving {
  /**
   * @param world ワールド状態インターフェース
   * @param sense 周囲の把握
   * @param path 経路の追従
   */
  constructor(
    private readonly world: BotVehicleDrivingWorld,
    private readonly sense: BotWorldSense,
    private readonly path: BotPathFollowing,
  ) {}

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
   * 前進中のスロットル入力を、経路の先のカーブに合わせて決める（§18-1）。
   * @param speed 車速（m/s）
   * @param speedLimit 車速の上限（m/s。減速が要らなければ Infinity）
   * @returns スロットル入力（-1 = 加速、0 = アクセルを離す、+1 = ブレーキ）
   */
  private computeForwardThrottle(speed: number, speedLimit: number): number {
    if (speed > speedLimit + ROUTE_SPEED_BRAKE_MARGIN) return 1;
    return speed > speedLimit ? 0 : -1;
  }

  /**
   * 経路選択で求めた車速の上限を取り出す（1 回限り。未設定時は上限なし）。
   * @param botId BOTのプレイヤーID
   * @returns 車速の上限（m/s）
   */
  private takeRouteSpeedLimit(botId: string): number {
    const limit = this.path.botRouteSpeedLimit.get(botId) ?? Infinity;
    this.path.botRouteSpeedLimit.delete(botId);
    return limit;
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
    const forward = this.computeForwardThrottle(speed, this.takeRouteSpeedLimit(bot.id));
    const moveY = exitCar
      ? 0
      : this.resolveVehicleThrottle(v, speed, shouldReverse, targetX, targetY, forward, isFinalTarget);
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
   * @param forward 前進中のスロットル入力
   * @param isFinalTarget 目標点が最終目標か（中間ウェイポイント時は旋回円ブレーキを抑止）
   * @returns moveY（後退・ブレーキは +1、前進は負）
   */
  private resolveVehicleThrottle(
    v: VehicleActor | null | undefined,
    speed: number,
    shouldReverse: boolean,
    targetX: number,
    targetY: number,
    forward: number,
    isFinalTarget: boolean,
  ): number {
    if (shouldReverse) return 1;
    return v && isFinalTarget ? this.capThrottleForPath(v, speed, targetX, targetY, forward) : forward;
  }

  /**
   * 経路選択で設定した「現在の目標点が最終目標か」を取り出す（1 回限り。未設定時は true）。
   * 中間ウェイポイントへの進入時に旋回円ブレーキで失速しないようにするため（§16-1・§16-2）。
   * @param botId BOTのプレイヤーID
   * @returns 最終目標なら true
   */
  private takeIsFinalWaypoint(botId: string): boolean {
    const val = this.path.botFinalTargetFlag.get(botId);
    this.path.botFinalTargetFlag.delete(botId);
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
   * 体当たり追跡中にターゲットが至近距離にいる場合、奥の壁による過剰な後退を抑止すべきか判定する。
   * @param bot 対象BOTプレイヤー
   * @param dist ターゲットまでの距離（m）
   * @returns 後退を抑止すべき場合は true
   */
  shouldSuppressRamReverse(bot: PlayerEntity, dist: number): boolean {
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
  shouldForceExitCurrentVehicle(bot: PlayerEntity, hasWeapon: boolean, dt: number): boolean {
    const currentVeh = bot.vehicleId ? this.world.vehicles.get(bot.vehicleId) : null;
    if (currentVeh && this.sense.isVehicleDangerous(currentVeh)) return true;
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

  botVehicleStuck = new Map<string, { x: number; y: number; timer: number }>();

  botVehicleProgress = new Map<string, { x: number; y: number; timer: number }>();

  botVehicleReverse = new Map<string, { timer: number; steer: number }>();

  botVehicleReverseEscalation = new Map<string, { streak: number; clearTimer: number }>();

  botLastSteerError = new Map<string, number>();

  botTurnaroundCooldown = new Map<string, number>();

  botVehicleLoop = new Map<string, OscillationWindow>();

  /** スタック・ループで強制降車した車両の再搭乗ブラックリスト（vehicleId -> 残り秒数。§16-2） */
  botStuckVehicleBlacklist = new Map<string, number>();

  /** 車両ミッション目的地への最短到達距離追跡（§16-2） */
  botMissionProgress = new Map<string, { destX: number; destY: number; minDist: number; timer: number }>();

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
   * 累積移動距離と正味変位を比較し、同じ壁面沿いを往復する袋小路ループを検知する。
   * @param bot 対象BOTプレイヤー
   * @param st 往復判定ウィンドウ（徒歩の長期滞留ステート／車両の往復ステート）
   * @param dt 経過時間（秒）
   * @param netDispMax 正味変位の上限（m）
   * @param travelMin 累積移動距離の下限（m）
   * @returns 往復ループ検知時は true
   */
  updateOscillationCheck(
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
}
