import { BOARD_RANGE, DOOR_CLOSE_SEC } from '../../../../domain/vfx/vehicleBoardingMotion';
import { isVehicleBurningOut } from '../../../../domain/vfx/vehicleDamageVfx';
import { InputAction, type PlayerInputState } from '../../../input/InputManager';
import {
  computeVehicleInertia,
  resolveVehicleDriveType,
  stepAutoTransmission,
} from '../../config/vehicleDrivetrainConfig';
import { VEHICLES, WANTED_LEVELS, WEAPONS } from '../../constants';
import { POLICE_PED_ROLES } from '../../npc/NpcTypes';
import type { VehicleActor } from '../../VehicleActor';
import type { IWorldState, PlayerEntity } from '../../WorldTypes';
import { frontWheelAngle, pullVelocityByFrontWheel, turnAroundRearAxle, yawFromFrontWheel } from './FrontWheelSteering';
import { laneAssistSteer } from './LaneAssist';
import { updateTankTurretAngle } from './TankTurret';
import { attachTrailerPair, detachTrailerPair, findReattachableTrailer } from './TrailerArticulation';
import { beginEjected, beginEnter, beginExit, snapToBoardingPose, stepBoarding } from './VehicleBoarding';
import { footBrakePower } from './VehicleBraking';
import { deckLevelOf, isOtherLevel } from './VehicleLevels';
import { getVehicleDamageStage, VEHICLE_WRECK_DURATION_SEC, vehicleObbSurfaceDist } from './VehicleObbGeometry';

/** {@link VehicleDriveController} がワールドに求めるもの（直接使う項目） */
export type VehicleDriveAndWeaponsWorld = Pick<
  IWorldState,
  | 'addCrimeScore'
  | 'allocateEntityId'
  | 'combat'
  | 'expresswayLanes'
  | 'getGroundElevationAt'
  | 'hazards'
  | 'isPointBlocked'
  | 'laneNetwork'
  | 'map'
  | 'npcManager'
  | 'players'
  | 'projectiles'
  | 'recentHudNotices'
  | 'recentShots'
  | 'rules'
  | 'tutorial'
  | 'vehicleMissions'
  | 'vehicles'
>;

/** ハンドルを離したとき前輪が直進位置へ戻る速さ（操舵入力の単位で毎秒） */
const STEER_RETURN_PER_SEC = 9;
/** 旋回のあと路面へ合わせ直す高さの差の上限 [m]（これより大きければ段差とみなす） */
const TURN_GROUND_FOLLOW = 0.3;

/**
 * プレイヤーの車両乗降・カージャック・操舵入力・ドリフト状態・車載武装発射を制御するコントローラ。
 */
export class VehicleDriveController {
  private readonly playerSteerSmooth = new Map<string, number>();
  private readonly driftTimers = new Map<string, number>();

  /**
   * 車両運転コントローラの初期化。
   * @param world ワールド状態インターフェース
   */
  constructor(private readonly world: VehicleDriveAndWeaponsWorld) {}

  /**
   * 指定車両のドリフト残時間を1ティック分減算し、残時間を返す。
   * @param vehicleId 車両ID
   * @param dt 経過秒
   * @returns 減算後のドリフト残時間（秒）
   */
  stepDriftTimer(vehicleId: string, dt: number): number {
    const driftRemaining = Math.max(0, (this.driftTimers.get(vehicleId) ?? 0) - dt);
    if (driftRemaining > 0) this.driftTimers.set(vehicleId, driftRemaining);
    else this.driftTimers.delete(vehicleId);
    return driftRemaining;
  }

  /**
   * 近隣警察NPC目撃判定。
   * 指定座標から半径内に生存中の警官系NPCがいるか確認する。
   * hasNearbyPoliceWitness の認知的複雑度を10以下に抑えるため分離している。
   * @param x 判定X座標
   * @param y 判定Y座標
   * @param radius 探索半径
   * @returns 警官系NPCが近隣にいる場合は true
   */
  private hasNearbyPolicePedestrian(x: number, y: number, radius: number): boolean {
    for (const ped of this.world.npcManager.pedestrians) {
      if (ped.alive && POLICE_PED_ROLES.has(ped.role) && Math.hypot(ped.x - x, ped.y - y) <= radius) {
        return true;
      }
    }
    return false;
  }

  /**
   * 近隣警察目撃判定。
   * 警察車両強奪などの現場周囲に警察歩行者または警察車両の目撃者がいるかを判定する。
   * パトカー盗難時の手配度付与条件を判定するため。
   * @param x 現場X座標
   * @param y 現場Y座標
   * @param excludeVehicleId 強奪対象の車両ID（自身を除外）
   * @param radius 目撃判定半径
   * @returns 近隣に警察目撃者がいる場合は true
   */
  private hasNearbyPoliceWitness(x: number, y: number, excludeVehicleId: string, radius = 28): boolean {
    if (this.hasNearbyPolicePedestrian(x, y, radius)) {
      return true;
    }
    for (const v of this.world.vehicles.values()) {
      if (v.id === excludeVehicleId || v.exploded || v.category !== 'police') continue;
      const isNpcDriver = v.driverId !== null && !this.world.players.has(v.driverId);
      const isPoliceUnit = isNpcDriver && (v.isPoliceNpc || v.aiDriver?.role === 'police');
      if (isPoliceUnit && Math.hypot(v.x - x, v.y - y) <= radius) {
        return true;
      }
    }
    return false;
  }

  /**
   * 乗車可能な最寄り車両検索。
   * 車体OBB外周から2.2m以内で爆発していない非列車車両のうち最も近いものを返す。
   * 車体の正面・後面・側面いずれから接近しても乗車できるようにするためOBB表面距離で判定している。
   * Bot は自分が目的地へ届けた車両には乗らない（game_rules_and_master_data §5.2 5.）。
   * @param p 対象プレイヤー
   * @returns 乗車対象の車両（見つからない場合は null）
   */
  private findNearestEnterableVehicle(p: PlayerEntity): VehicleActor | null {
    let best: VehicleActor | null = null;
    let bestDist = BOARD_RANGE;
    const skipIds = p.isBot ? p.deliveredVehicleIds : undefined;
    for (const v of this.world.vehicles.values()) {
      if (v.exploded || v.category === 'train' || VEHICLES[v.category].seats < 1 || skipIds?.has(v.id)) continue;
      const surfaceDist = vehicleObbSurfaceDist(p.x, p.y, v);
      if (surfaceDist < bestDist && !isOtherLevel(p.z, v.z)) {
        bestDist = surfaceDist;
        best = v;
      }
    }
    return best;
  }

  /**
   * 乗車可能車両の接近判定。
   * 乗車操作と同じ範囲（車体OBB外周から2.2m以内・非爆発・非列車）に乗車可能な車両があるかを返す。
   * スマホ操作の乗降ボタン強調（contextMode）へ乗車判定と同じ基準を供給するため。
   * @param p 対象プレイヤー
   * @returns 乗車可能な車両が近くにあれば true
   */
  hasEnterableVehicleNear(p: PlayerEntity): boolean {
    return this.findNearestEnterableVehicle(p) !== null;
  }

  /**
   * 車両既存ドライバー排除処理。
   * 乗車対象車両にNPCまたは他プレイヤーが乗っている場合、カージャックまたは引きずり降ろしを実行する。
   * tryEnterNearestVehicle の分岐を分離して複雑度を10以下に抑えるため切り出している。
   * @param best 乗車対象車両
   * @param thief 乗車するプレイヤー
   */
  private displaceExistingDriver(best: VehicleActor, thief: PlayerEntity): void {
    const wasNpcDriver = best.driverId !== null && !this.world.players.has(best.driverId);
    if ((best.isNpc || wasNpcDriver) && best.driverId !== null) {
      this.world.npcManager.handleCarjack(best, thief.id);
      return;
    }
    if (best.driverId !== null && best.driverId !== thief.id) {
      this.forceExitVehicle(best.driverId, 2.0);
    }
  }

  /**
   * 最寄り車両への即時搭乗。
   * 搭乗可能な最寄り車両を検索し、動作を付けずにその場で乗車を確定する。
   * 両側の扉が塞がれて扉の前に立てない場合でも乗車できるようにするため。
   * @param p 搭乗を試みるプレイヤーエンティティ
   */
  tryEnterNearestVehicle(p: PlayerEntity): void {
    const best = this.findNearestEnterableVehicle(p);
    if (best) this.enterVehicle(p, best);
  }

  /**
   * 乗降操作の開始（player_controls.md §5.5）。
   * 乗車中なら降りる動作、徒歩なら最寄り車両へ乗る動作を始める。扉の前に立てないときは動作なしで即時に乗り降りする。
   * @param p 操作したプレイヤー
   */
  beginEnterOrExit(p: PlayerEntity): void {
    if (p.vehicleId) {
      const current = this.world.vehicles.get(p.vehicleId);
      if (!current || !beginExit(this.world, p, current)) this.exitVehicle(p);
      return;
    }
    const best = this.findNearestEnterableVehicle(p);
    if (best && !beginEnter(this.world, p, best)) this.tryEnterNearestVehicle(p);
  }

  /**
   * プレイヤーの乗り降りの動作を 1 ステップ進め、各時点で運転者の排除・乗車・降車を確定する。
   * @param p 動作中のプレイヤー
   * @param dt 経過時間（秒）
   * @returns 動作を取りやめた場合は false（通常の更新を続ける）
   */
  stepPlayerBoarding(p: PlayerEntity, dt: number): boolean {
    const v = p.boarding ? this.world.vehicles.get(p.boarding.vehicleId) : undefined;
    const event = stepBoarding(this.world, p, dt);
    if (!v || event === 'cancelled') return false;
    if (event === 'pull') {
      const copOccupied = this.isCopOccupied(v);
      this.displaceExistingDriver(v, p);
      // 引きずり出すと無人になるため、手配は引きずり出した時点の乗員で決める
      this.reportPoliceCarTheft(p, v, copOccupied);
    } else if (event === 'seated') {
      this.enterVehicle(p, v);
      v.doorTimer = DOOR_CLOSE_SEC;
    } else if (event === 'doorOpened') {
      this.exitVehicle(p);
      // カークラッシャーで解体された車両からは、降車位置に立って終わる
      if (v.exploded) p.boarding = null;
      else snapToBoardingPose(this.world, p);
    }
    return true;
  }

  /**
   * NPC の警官が運転している車両か。
   * @param v 対象車両
   * @returns 警官が運転していれば true
   */
  private isCopOccupied(v: VehicleActor): boolean {
    const isNpcDriver = v.driverId !== null && !this.world.players.has(v.driverId);
    return isNpcDriver && (v.isPoliceNpc || v.aiDriver?.role === 'police');
  }

  /**
   * パトカーの強奪が見られていれば犯罪スコアを加算する。
   * @param p 強奪したプレイヤー
   * @param v 対象車両
   * @param copOccupied 警官が乗っていたか
   */
  private reportPoliceCarTheft(p: PlayerEntity, v: VehicleActor, copOccupied: boolean): void {
    if (v.category !== 'police' || p.wantedLevel >= 1) return;
    if (copOccupied || this.hasNearbyPoliceWitness(p.x, p.y, v.id)) {
      this.world.addCrimeScore(p.id, WANTED_LEVELS[0].crimeScoreThreshold);
    }
  }

  /**
   * 車両への乗車を確定する。
   * 残っている運転者の引きずり降ろし・乗車状態設定・手配・通知・ミッション開始を行う。
   * @param p 乗るプレイヤー
   * @param best 対象車両
   */
  private enterVehicle(p: PlayerEntity, best: VehicleActor): void {
    const wasCopOccupied = this.isCopOccupied(best);

    this.displaceExistingDriver(best, p);

    best.isPoliceNpc = false;
    best.policeTargetId = null;
    best.driverId = p.id;
    best.npcDriver = null;
    best.doorTimer = 0.4;
    p.vehicleId = best.id;
    p.pendingExit = false;
    p.x = best.x;
    p.y = best.y;

    this.reportPoliceCarTheft(p, best, wasCopOccupied);

    this.world.recentHudNotices.push({
      playerId: p.id,
      kind: 'vehicle',
      text: VEHICLES[best.category].name.toUpperCase(),
    });
    if (!this.world.tutorial?.isEnabled()) {
      this.world.vehicleMissions?.onPlayerEnterVehicle(p, best);
    }
  }

  /**
   * 車両外降車位置配置。
   * プレイヤーを車両の運転席側または反対側ドアの外側へ建物衝突を避けて配置する。
   * 降車時に車両や壁に埋まらない安全な位置へプレイヤーを移動させるため。
   * @param p 降車するプレイヤーエンティティ
   * @param v 降車元の車両エンティティ
   */
  placePlayerOutsideVehicle(p: PlayerEntity, v: VehicleActor): void {
    const sideX = v.x + Math.cos(v.angle + Math.PI / 2) * 2.0;
    const sideY = v.y + Math.sin(v.angle + Math.PI / 2) * 2.0;
    // 運転席側が塞がれていれば反対側ドアへ回り込む（両側とも塞がれていれば車両の位置のまま）
    const altX = v.x + Math.cos(v.angle - Math.PI / 2) * 2.0;
    const altY = v.y + Math.sin(v.angle - Math.PI / 2) * 2.0;
    if (!this.world.isPointBlocked(sideX, sideY, p.radius)) {
      p.x = sideX;
      p.y = sideY;
    } else if (!this.world.isPointBlocked(altX, altY, p.radius)) {
      p.x = altX;
      p.y = altY;
    }
    // 降りた地点の接地面に立たせる（坂道では車両の高さのままだと地面に埋まる・浮く）
    p.z = this.world.getGroundElevationAt(p.x, p.y, v.z);
    p.vz = 0;
  }

  /**
   * 車両降車処理。
   * プレイヤーの乗車状態を解除して車外へ配置し、カークラッシャー範囲内であれば車両を解体して報酬を付与する。
   * 通常降車および車両解体ギミックの処理を統一するため。
   * @param p 降車するプレイヤーエンティティ
   */
  exitVehicle(p: PlayerEntity): void {
    const v = p.vehicleId ? this.world.vehicles.get(p.vehicleId) : null;
    if (v) {
      this.playerSteerSmooth.delete(v.id);
      v.driverId = null;
      v.honking = false;
      v.doorTimer = Math.max(v.doorTimer, 0.6);
      this.placePlayerOutsideVehicle(p, v);
      // カークラッシャー判定
      for (const cr of this.world.map.crushers) {
        if (Math.hypot(v.x - cr.x, v.y - cr.y) < 4.5 && !v.exploded) {
          v.exploded = true;
          v.wreckTimer = VEHICLE_WRECK_DURATION_SEC;
          v.hp = 0;
          const reward = Math.round(v.maxHp * 10);
          this.world.rules.addActionPoints(p.id, reward);
          break;
        }
      }
    }
    p.vehicleId = null;
    p.pendingExit = false;
    if (v) {
      this.notifyMissionExitIfEnabled(p, v);
    }
  }

  /**
   * 通常試合中のみ車両ミッションシステムへ降車を通知する（チュートリアル中は抑止）
   * @param p 降車したプレイヤー
   * @param v 降車元車両
   */
  private notifyMissionExitIfEnabled(p: PlayerEntity, v: VehicleActor): void {
    if (!this.world.tutorial?.isEnabled()) {
      this.world.vehicleMissions?.onPlayerExitVehicle(p, v);
    }
  }

  /**
   * 車両強制降車処理。
   * 指定IDの生存乗車プレイヤーを強制降車させ、必要に応じてスタン秒数を付与する。
   * 爆発や逮捕・他者からの強奪時に乗車状態を安全に解除するため。
   * @param playerId 対象プレイヤーID
   * @param stunSec 付与するスタン秒数
   * @returns 強制降車を実行した場合は true
   */
  forceExitVehicle(playerId: string, stunSec = 0): boolean {
    const p = this.world.players.get(playerId);
    if (!p?.alive || !p.vehicleId) return false;
    const v = this.world.vehicles.get(p.vehicleId);
    p.boarding = null;
    this.exitVehicle(p);
    p.stunTimer = Math.max(p.stunTimer, stunSec);
    if (v && !v.exploded) beginEjected(this.world, p, v);
    return true;
  }

  /**
   * 車両ギア・速度倍率解決。
   * 損傷ステージに応じた最大速度倍率と drift-33.html 準拠の AT 多段変速（シフト時間・トルク抜け）を算出する。
   * 後退中は後退段（1 速固定）としてシフトアップしないように前進速度を基準に判定する。
   * @param v 対象車両
   * @param maxSpeedBase 車両定義の基本最高速度
   * @param forwardSpeed 現在の前進速度成分 [m/s]
   * @param dt 経過時間（秒）
   * @returns 最大速度上限とギア加速倍率
   */
  private resolveVehicleGearAndMaxSpeed(
    v: VehicleActor,
    maxSpeedBase: number,
    forwardSpeed: number,
    dt: number,
  ): { maxSpd: number; gearMult: number } {
    const stage = getVehicleDamageStage(v);
    let speedMult = 1.0;
    if (stage >= 3) speedMult = 0.78;
    else if (stage === 2) speedMult = 0.9;

    const maxSpd = maxSpeedBase * speedMult;
    const spec = VEHICLES[v.category];
    // 後退時は 1 速（R ギア）固定として前進多段 AT シフトを行わない
    const gearSpeed = forwardSpeed > 0 ? Math.hypot(v.vx, v.vy) : 0;
    const tx = stepAutoTransmission(
      { gear: v.gear, shiftTimer: v.shiftTimer, shiftDown: v.shiftDown },
      gearSpeed,
      maxSpd,
      spec.engineSound,
      dt,
      spec.mission,
    );
    v.gear = tx.gear;
    v.shiftTimer = tx.shiftTimer;
    v.shiftDown = tx.shiftDown;
    return { maxSpd, gearMult: tx.gearMult };
  }

  /**
   * 車両スロットル・ハンドブレーキ速度加減算。
   * アクセル入力・逆噴射ブレーキ・ハンドブレーキ滑走に応じて車両速度ベクトルを更新する。
   * applyVehicleDriveSteering の認知的複雑度を10以下に抑えるため分離している。
   * @param v 対象車両
   * @param throttle スロットル入力 (-1〜1)
   * @param forwardSpeed 現在の前進速度
   * @param gearMult ギア加速倍率
   * @param handbrake ハンドブレーキ入力有無
   * @param isDrifting ドリフト状態か否か
   * @param fwdX 車両前方向X
   * @param fwdY 車両前方向Y
   * @param dt 経過時間（秒）
   */
  private applyVehicleThrottleAndHandbrake(
    v: VehicleActor,
    throttle: number,
    forwardSpeed: number,
    gearMult: number,
    handbrake: boolean,
    isDrifting: boolean,
    fwdX: number,
    fwdY: number,
    dt: number,
  ): void {
    const spec = VEHICLES[v.category];
    if (handbrake) {
      const inertia = computeVehicleInertia(spec);
      const hbDecay = (isDrifting ? 0.48 : 1.1) / Math.pow(inertia, 0.45);
      v.vx *= Math.max(0, 1 - hbDecay * dt);
      v.vy *= Math.max(0, 1 - hbDecay * dt);
      return;
    }
    if (Math.abs(throttle) <= 0.05) return;

    const isFootBrake = throttle < 0 && forwardSpeed > 0.5;
    const brakeScale = isFootBrake && isDrifting ? 0.45 : 1.0;
    const accelPower = isFootBrake ? footBrakePower(spec) * brakeScale : spec.accel * gearMult;
    v.vx += fwdX * throttle * accelPower * dt;
    v.vy += fwdY * throttle * accelPower * dt;
  }

  /**
   * 車両スロットル・ステアリング入力解決。
   * モバイル左スティックの直接進行方向指定(TOUCH_DIRECT_STEER)と通常の前後/左右操舵を統一的に変換する。
   * applyVehicleDriveSteering の認知的複雑度を抑え、モバイル操舵ロジックを分離するため切り出している。
   * @param v 運転中の車両
   * @param input プレイヤー入力状態
   * @param forwardSpeed 車両の前進方向速度成分
   * @param specialHeld 特殊アクションボタン押下中か否か
   * @param isWaterCannon 放水砲塔装備車両か否か
   * @returns スロットル(-1..1)と生ステアリング(-1..1)
   */
  private resolveVehicleThrottleAndSteer(
    v: VehicleActor,
    input: PlayerInputState,
    forwardSpeed: number,
    specialHeld: boolean,
    isWaterCannon: boolean,
  ): { throttle: number; rawSteer: number } {
    const isDirectSteer = (input.actions & InputAction.TOUCH_DIRECT_STEER) !== 0;
    if (!isDirectSteer) {
      return {
        throttle: -input.moveY,
        rawSteer: specialHeld && isWaterCannon ? 0 : input.moveX,
      };
    }

    return this.resolveDirectSteer(v, input, forwardSpeed, specialHeld && isWaterCannon);
  }

  /**
   * 進みたい向きを直接指定する操作（スティック・カジュアル）のスロットルとステアリングを求める。
   * 後進のボタンを押している間は、スティックの倒し具合によらず全開で下がる。
   * @param v 運転中の車両
   * @param input プレイヤー入力状態
   * @param forwardSpeed 車両の前進方向速度成分
   * @param lockSteer 舵を切らないか（放水砲塔を回している間）
   * @returns スロットル(-1..1)と生ステアリング(-1..1)
   */
  private resolveDirectSteer(
    v: VehicleActor,
    input: PlayerInputState,
    forwardSpeed: number,
    lockSteer: boolean,
  ): { throttle: number; rawSteer: number } {
    const tilt = Math.min(1, Math.hypot(input.moveX, input.moveY));
    const steering = tilt >= 0.05;
    const isPedal = (input.actions & InputAction.BACK_PEDAL) !== 0;
    if (!steering && !isPedal) return { throttle: 0, rawSteer: 0 };

    const mag = isPedal ? 1 : tilt;
    const isReverse = (input.actions & InputAction.TOUCH_REVERSE) !== 0;
    const travelSign = isReverse ? -1 : 1;
    if (!steering || lockSteer) return { throttle: travelSign * mag, rawSteer: 0 };

    const targetAngle = Math.atan2(input.moveY, input.moveX);
    const refAngle = isReverse ? v.angle + Math.PI : v.angle;
    const diff = Math.atan2(Math.sin(targetAngle - refAngle), Math.cos(targetAngle - refAngle));
    // 停車付近では、これから進む向き（後退指定なら後ろ）に合わせて舵を切る
    const dirSign = forwardSpeed * travelSign >= -0.5 ? travelSign : -travelSign;
    const rawSteer = Math.max(-1, Math.min(1, diff / (Math.PI * 0.25))) * dirSign;
    const turnThrottleScale = Math.max(0.55, Math.cos(diff * 0.5));
    return {
      throttle: travelSign * mag * turnThrottleScale,
      rawSteer,
    };
  }

  /**
   * ドリフト状態の判定とタイマー更新、および旋回倍率の算出を行う
   * @param v 運転中の車両
   * @param steer 平滑化後ステア入力
   * @param forwardSpeed 前進速度
   * @param fwdX 前方向X
   * @param fwdY 前方向Y
   * @param handbrake ハンドブレーキ有無
   * @param handbrakeSlide 車両のハンドブレーキ滑り係数
   * @returns ドリフト中フラグと旋回倍率
   */
  private updateDriftStateAndTurnMult(
    v: VehicleActor,
    steer: number,
    forwardSpeed: number,
    fwdX: number,
    fwdY: number,
    handbrake: boolean,
    handbrakeSlide: number,
  ): { isDrifting: boolean; turnMult: number } {
    const curSpeed = Math.hypot(v.vx, v.vy);
    const latSpeed = Math.abs(v.vx * -fwdY + v.vy * fwdX);
    const isRearDrive = resolveVehicleDriveType(VEHICLES[v.category]) === 'FR';
    if (v.braking && Math.abs(steer) > 0.15 && forwardSpeed > 5.0) {
      this.driftTimers.set(v.id, 0.4);
    } else if (isRearDrive && v.throttleActive && latSpeed > 2.2 && curSpeed > 6.0) {
      const prev = this.driftTimers.get(v.id) ?? 0;
      if (prev > 0) this.driftTimers.set(v.id, Math.max(prev, 0.25));
    }
    const isDrifting = (this.driftTimers.get(v.id) ?? 0) > 0;
    let turnMult = 1.0;
    if (isDrifting) {
      turnMult = 1.0 + Math.max(0.25, handbrakeSlide * 0.45);
    } else if (handbrake) {
      turnMult = 1.0 + handbrakeSlide * 0.55;
    } else if (!isRearDrive && v.throttleActive && curSpeed > 12.0) {
      // FF は中高速域のアクセル＋急操舵でわずかにフロントプッシュ（アンダーステア）が生じる
      const push = 0.14 * Math.abs(steer) * Math.min(1, (curSpeed - 12.0) / 14);
      turnMult = 1.0 - push;
    }
    return { isDrifting, turnMult };
  }

  /**
   * 車両操舵・加減速適用。
   * 入力からアクセル・ブレーキ・ハンドブレーキ・ステアリング・放水砲塔旋回を算出し速度と角度を更新する。
   * driveVehicle の運転物理ロジックを分離して複雑度を抑えるため切り出している。
   * @param v 運転中の車両
   * @param input プレイヤー入力状態
   * @param dt 経過時間（秒）
   * @param laneAssist 車線維持の補正を掛けるか（人が運転するとき）
   */
  private applyVehicleDriveSteering(v: VehicleActor, input: PlayerInputState, dt: number, laneAssist: boolean): void {
    const spec = VEHICLES[v.category];
    const specialHeld = (input.actions & InputAction.SPECIAL) !== 0;
    const isWaterCannon = spec.specialAction === 'water_cannon';
    const isTankCannon = spec.specialAction === 'cannon';
    if (specialHeld && isWaterCannon) {
      v.turretAngle += input.moveX * 2.5 * dt;
    }

    const fwdX = Math.cos(v.angle);
    const fwdY = Math.sin(v.angle);
    const forwardSpeed = v.vx * fwdX + v.vy * fwdY;
    const { throttle, rawSteer } = this.resolveVehicleThrottleAndSteer(
      v,
      input,
      forwardSpeed,
      specialHeld,
      isWaterCannon,
    );
    const steer = this.smoothPlayerSteer(v.id, rawSteer, dt);
    v.leanSteerInput = steer;
    const handbrake = (input.actions & InputAction.JUMP_HANDBRAKE) !== 0;

    const { maxSpd, gearMult } = this.resolveVehicleGearAndMaxSpeed(v, spec.maxSpeed, forwardSpeed, dt);

    v.throttleActive = throttle > 0.05;
    v.handbraking = handbrake;
    v.braking = (forwardSpeed > 0.5 && throttle < -0.05) || handbrake;

    const { isDrifting, turnMult } = this.updateDriftStateAndTurnMult(
      v,
      steer,
      forwardSpeed,
      fwdX,
      fwdY,
      handbrake,
      spec.handbrakeSlide,
    );

    this.applyVehicleThrottleAndHandbrake(v, throttle, forwardSpeed, gearMult, handbrake, isDrifting, fwdX, fwdY, dt);

    if (isTankCannon) {
      this.turnTrackedVehicle(v, steer * turnMult, forwardSpeed, dt);
      updateTankTurretAngle(v, input, dt);
    } else {
      const rearSliding = isDrifting || handbrake;
      const assist = laneAssist && !rearSliding ? laneAssistSteer(this.world, v, steer, forwardSpeed) : 0;
      this.turnByFrontWheel(v, steer + assist, turnMult, rearSliding, dt);
    }

    const clampedSpd = Math.hypot(v.vx, v.vy);
    if (clampedSpd > maxSpd) {
      v.vx = (v.vx / clampedSpd) * maxSpd;
      v.vy = (v.vy / clampedSpd) * maxSpd;
    }
  }

  /**
   * 前輪操舵による旋回（vehicle_physics §3.3.1）。
   * 前輪を舵角の向きへ転がし、後輪軸を支点に車体の向きを変える。
   * 後輪が滑っている間は、進行方向を曲げずに車体だけを振り出してドリフトさせる。
   * @param v 運転中の車両
   * @param steer 平滑化後ステア入力
   * @param turnMult ハンドブレーキ・ドリフト時の旋回倍率
   * @param rearSliding 後輪が滑っているか（ドリフト・ハンドブレーキ中）
   * @param dt 経過時間（秒）
   */
  private turnByFrontWheel(v: VehicleActor, steer: number, turnMult: number, rearSliding: boolean, dt: number): void {
    const spec = VEHICLES[v.category];
    const forwardSpeed = v.vx * Math.cos(v.angle) + v.vy * Math.sin(v.angle);
    const slideSign = forwardSpeed >= -0.5 ? 1 : -1;
    const rollSpeed = rearSliding ? slideSign * Math.hypot(v.vx, v.vy) : forwardSpeed;
    const wheelAngle = frontWheelAngle(steer, rollSpeed, spec, turnMult);
    const yaw = yawFromFrontWheel(wheelAngle, rollSpeed, spec.lengthMeters, dt);
    turnAroundRearAxle(v, yaw, spec.lengthMeters);
    if (yaw !== 0) this.keepOnGroundAfterTurn(v);
    if (!rearSliding) pullVelocityByFrontWheel(v, yaw);
  }

  /**
   * 旋回で車体の中心が動いた分だけ、坂の路面へ高さを合わせ直す（vehicle_physics §3.3.1）。
   * 合わせないと路面からわずかに浮き、落下が始まって坂で跳ねる。段差の外へ出たときは合わせない。
   * @param v 運転中の車両
   */
  private keepOnGroundAfterTurn(v: VehicleActor): void {
    if (v.vz !== 0) return;
    const groundZ = this.world.getGroundElevationAt(v.x, v.y, v.z);
    if (Math.abs(v.z - groundZ) <= TURN_GROUND_FOLLOW) v.z = groundZ;
  }

  /**
   * 履帯車両（戦車）の旋回。操舵輪が無いため、左右の履帯の速度差で車体中心まわりに回る。
   * 砲塔は updateTankTurretAngle が車体の実際の向きに合わせて回す。
   * @param v 運転中の車両
   * @param steer 旋回倍率を掛けたステア入力
   * @param forwardSpeed 加減速前の前進速度
   * @param dt 経過時間（秒）
   */
  private turnTrackedVehicle(v: VehicleActor, steer: number, forwardSpeed: number, dt: number): void {
    const speedFactor = Math.min(1, Math.hypot(v.vx, v.vy) / 6);
    const dirSign = forwardSpeed >= -0.5 ? 1 : -1;
    v.angle += steer * VEHICLES[v.category].turnRate * speedFactor * dirSign * dt;
  }

  /**
   * プレイヤー車両ステアリング立ち上がり平滑化。
   * 押し始めのステア量を 0.45 倍から滑らかに立ち上げることで、チョン押し時の最小ステア角を倍精度化する。
   * 入力を離すと前輪は短時間で直進位置へ戻り、その間も旋回が続く。
   * @param vehicleId 車両ID
   * @param rawSteer 目標ステアリング入力（-1..1）
   * @param dt 経過時間（秒）
   * @returns 平滑化後の実効ステアリング値
   */
  private smoothPlayerSteer(vehicleId: string, rawSteer: number, dt: number): number {
    const prev = this.playerSteerSmooth.get(vehicleId) ?? 0;
    if (Math.abs(rawSteer) < 0.05) {
      const rest = Math.max(0, Math.abs(prev) - STEER_RETURN_PER_SEC * dt);
      if (rest === 0) {
        this.playerSteerSmooth.delete(vehicleId);
        return 0;
      }
      this.playerSteerSmooth.set(vehicleId, Math.sign(prev) * rest);
      return Math.sign(prev) * rest;
    }
    let next: number;
    if (prev * rawSteer <= 0) {
      next = rawSteer * 0.45;
    } else {
      const diff = rawSteer - prev;
      next = prev + Math.sign(diff) * Math.min(Math.abs(diff), 4.5 * dt);
    }
    this.playerSteerSmooth.set(vehicleId, next);
    return next;
  }

  /**
   * 車両搭載マシンガン発射処理。
   * 車両前方から高速弾丸を生成してワールドへ追加する。
   * fireEquippedVehicleWeapon の認知的複雑度を10以下に抑えるため分離している。
   * @param p 運転中のプレイヤー
   * @param v 運転中の車両
   */
  fireVehicleMachineGun(p: PlayerEntity, v: VehicleActor): void {
    v.vehicleFireCooldown = 0.1;
    this.world.projectiles.push({
      id: this.world.allocateEntityId('prj'),
      ownerId: p.id,
      weaponId: 'smg',
      x: v.x + Math.cos(v.angle) * 2.4,
      y: v.y + Math.sin(v.angle) * 2.4,
      // 車両の速度を加えて撃ち出す（最高速が弾速に近く、自分の弾を追い越さないように。collision_dent_shadow_and_vehicle_tuning.md §5）
      vx: Math.cos(v.angle) * 48 + v.vx,
      vy: Math.sin(v.angle) * 48 + v.vy,
      ttl: 0.6,
      damage: 18,
      explosionRadius: 0,
      deckZ: deckLevelOf(this.world, v),
    });
  }

  /**
   * 車両からのハザード投下処理。
   * 車両後方へオイルスリックまたは地雷を設置し、武装クールダウンを設定する。
   * fireEquippedVehicleWeapon の認知的複雑度を10以下に抑えるため分離している。
   * @param p 運転中のプレイヤー
   * @param v 運転中の車両
   * @param isMine 地雷であれば true、オイルスリックなら false
   */
  private deployVehicleHazard(p: PlayerEntity, v: VehicleActor, isMine: boolean): void {
    v.vehicleFireCooldown = isMine ? 0.6 : 0.5;
    this.world.hazards.push({
      id: this.world.allocateEntityId('haz'),
      kind: isMine ? 'mine' : 'oil',
      ownerId: p.id,
      x: v.x - Math.cos(v.angle) * 2.6,
      y: v.y - Math.sin(v.angle) * 2.6,
      z: v.z,
      armTimer: isMine ? 1.0 : 0.3,
      ttl: isMine ? 40 : 20,
    });
  }

  /**
   * 車両特殊武装発射処理。
   * 搭載中の車両武装（爆弾・マシンガン・オイル・地雷）を消費してワールドへ生成する。
   * driveVehicle の武装分岐を分離して認知的複雑度を10以下に抑えるため切り出している。
   * @param p 運転中のプレイヤー
   * @param v 運転中の車両
   */
  private fireEquippedVehicleWeapon(p: PlayerEntity, v: VehicleActor): void {
    v.vehicleWeaponAmmo -= 1;
    if (v.vehicleWeapon === 'car_bomb') {
      v.bombTimer = 5.0;
      v.vehicleFireCooldown = 1.0;
    } else if (v.vehicleWeapon === 'machine_gun') {
      this.fireVehicleMachineGun(p, v);
    } else if (v.vehicleWeapon === 'oil_slick' || v.vehicleWeapon === 'mine') {
      this.deployVehicleHazard(p, v, v.vehicleWeapon === 'mine');
    }
    if (v.vehicleWeaponAmmo <= 0) {
      v.vehicleWeapon = null;
    }
  }

  /**
   * 放水車による他プレイヤー押し戻し処理。
   * 放水射撃中に近接する徒歩プレイヤーを放射方向へ押し出す。
   * driveVehicle のループネストを分離するため切り出している。
   * @param p 運転中のプレイヤー
   * @param v 運転中の放水車
   * @param dt 経過時間（秒）
   */
  private pushPlayersByWaterCannon(p: PlayerEntity, v: VehicleActor, dt: number): void {
    for (const other of this.world.players.values()) {
      if (other.id === p.id || !other.alive || other.vehicleId) continue;
      const dx = other.x - v.x;
      const dy = other.y - v.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 10 && dist > 0.1) {
        other.x += (dx / dist) * 12 * dt;
        other.y += (dy / dist) * 12 * dt;
      }
    }
  }

  /**
   * プレイヤー車両運転処理。
   * カメラパンや滞空状態の判定後、車両の操舵・サイレン/クラクション・武装発射および放水銃を実行する。
   * 毎フレームのプレイヤー車両操作入力を車両物理へ反映するため。
   * @param p 運転中のプレイヤー
   * @param v 運転中の車両
   * @param input プレイヤー入力状態
   * @param dt 経過時間（秒）
   */
  driveVehicle(p: PlayerEntity, v: VehicleActor, input: PlayerInputState, dt: number): void {
    if ((input.actions & InputAction.CAMERA_PAN) !== 0) {
      v.honking = false;
      return;
    }
    // 耐久度 0 の炎上中と滞空時はアクセル・ブレーキ・ステアリング操作無効
    // (visual_update_daytime_tokyo.md §8.4 / vehicle_physics.md 3.4節)
    if (isVehicleBurningOut(v) || v.z > this.world.getGroundElevationAt(v.x, v.y, v.z) + 0.1) {
      v.throttleActive = false;
      v.braking = false;
      v.honking = false;
      return;
    }

    this.applyVehicleDriveSteering(v, input, dt, !p.isBot);

    const spec = VEHICLES[v.category];
    const specialHeld = (input.actions & InputAction.SPECIAL) !== 0;
    const isSpecialEmergency =
      spec.specialAction === 'siren' ||
      spec.specialAction === 'siren_heal' ||
      spec.specialAction === 'water_cannon' ||
      spec.specialAction === 'cannon' ||
      spec.specialAction === 'detach_trailer';

    if (spec.specialAction === 'detach_trailer') {
      this.handleTrailerCouplingInput(v, specialHeld);
    }

    if (
      specialHeld &&
      !p.lastSpecialPressed &&
      (spec.specialAction === 'siren' || spec.specialAction === 'siren_heal')
    ) {
      v.sirenActive = !v.sirenActive;
    }
    v.honking = isSpecialEmergency ? false : specialHeld;
    p.lastSpecialPressed = specialHeld;

    this.stepVehicleWeapons(p, v, spec.specialAction, input, specialHeld, dt);
  }

  /**
   * 車載武装・放水銃・戦車主砲のクールダウン更新と発射処理。
   * @param p 運転中のプレイヤー
   * @param v 運転中の車両
   * @param specialAction 車両の特殊アクション種別
   * @param input プレイヤー入力状態
   * @param specialHeld 特殊アクションボタン押下中か否か
   * @param dt 経過時間（秒）
   */
  private stepVehicleWeapons(
    p: PlayerEntity,
    v: VehicleActor,
    specialAction: (typeof VEHICLES)[keyof typeof VEHICLES]['specialAction'],
    input: PlayerInputState,
    specialHeld: boolean,
    dt: number,
  ): void {
    v.vehicleFireCooldown = Math.max(0, v.vehicleFireCooldown - dt);

    const fireHeld = (input.actions & InputAction.FIRE) !== 0;
    if (fireHeld && v.vehicleWeapon && v.vehicleWeaponAmmo > 0 && v.vehicleFireCooldown <= 0) {
      this.fireEquippedVehicleWeapon(p, v);
    }

    if (fireHeld && specialAction === 'water_cannon') {
      this.world.combat.fireWaterCannon(v, dt);
      this.pushPlayersByWaterCannon(p, v, dt);
    }

    if ((specialHeld || fireHeld) && specialAction === 'cannon' && v.vehicleFireCooldown <= 0) {
      this.fireTankCannonRocket(p, v);
    }
  }

  /**
   * トラクタヘッドのトレーラ切り離し・再接続入力を処理する。
   * 特殊キー押下中は連結中のトレーラを切り離し、非押下中は接続部の接触で自動再接続する。
   * @param v 運転中のトラクタヘッド車両
   * @param specialHeld 特殊キー押下中か否か
   */
  private handleTrailerCouplingInput(v: VehicleActor, specialHeld: boolean): void {
    v.detachTrailerHeld = specialHeld;
    if (specialHeld) {
      if (v.attachedTrailerId) {
        detachTrailerPair(v, this.world.vehicles.get(v.attachedTrailerId));
      }
      return;
    }
    const cand = findReattachableTrailer(v, this.world.vehicles.values());
    if (cand) {
      attachTrailerPair(v, cand);
    }
  }

  /**
   * 戦車の砲口からロケットランチャー弾を発射する。
   * @param p 運転中のプレイヤー
   * @param v 運転中の戦車
   */
  private fireTankCannonRocket(p: PlayerEntity, v: VehicleActor): void {
    const spec = VEHICLES[v.category];
    const turret = spec.turret;
    const cosH = Math.cos(v.angle);
    const sinH = Math.sin(v.angle);
    const pivotFwd = turret?.pivotFromHullCenter.forward ?? 0;
    const pivotRight = turret?.pivotFromHullCenter.right ?? 0;
    const pivotX = v.x + cosH * pivotFwd - sinH * pivotRight;
    const pivotY = v.y + sinH * pivotFwd + cosH * pivotRight;

    const a = v.turretAngle;
    const cosT = Math.cos(a);
    const sinT = Math.sin(a);
    const muzzleFwd = turret?.muzzleFromPivot.forward ?? spec.lengthMeters * 0.55;
    const muzzleRight = turret?.muzzleFromPivot.right ?? 0;
    const muzzleUp = turret?.muzzleFromPivot.up ?? 1.5;

    const startX = pivotX + cosT * muzzleFwd - sinT * muzzleRight;
    const startY = pivotY + sinT * muzzleFwd + cosT * muzzleRight;
    // 弾の高さは足元の床から測るため、車体の標高から床の標高を引く（街の坂では砲口の真下で測る）
    const deckZ = deckLevelOf(this.world, v);
    const floorZ = deckZ ?? this.world.getGroundElevationAt(startX, startY);
    const muzzleHeight = Math.max(0.3, v.z + muzzleUp - floorZ);
    const speed = 38;
    const weaponSpec = WEAPONS.rocket;

    v.vehicleFireCooldown = 1.0;
    this.world.projectiles.push({
      id: this.world.allocateEntityId('prj'),
      ownerId: p.id,
      weaponId: 'rocket',
      x: startX,
      y: startY,
      z: muzzleHeight,
      vx: cosT * speed,
      vy: sinT * speed,
      vz: 0,
      ttl: weaponSpec.rangeMeters / speed,
      damage: weaponSpec.damage,
      explosionRadius: weaponSpec.explosionRadius,
      deckZ,
      isThrowable: undefined,
      fuseTimer: undefined,
      killCause: undefined,
    });
    this.world.recentShots.push({
      playerId: p.id,
      weaponId: 'rocket',
      x: startX,
      y: startY,
      angle: a,
      isSilenced: false,
      muzzleHeight,
      deckZ,
    });
  }
}
