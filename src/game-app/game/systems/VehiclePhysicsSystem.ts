import { vectorLength } from '../../../domain/math/scalar';
import { VEHICLE_BURN_FUSE_SEC, VEHICLE_SMOKE_HP_RATIO, vehicleHpRatio } from '../../../domain/vfx/vehicleDamageVfx';
import { TileType } from '../../../map/MapData';
import type { PlayerInputState } from '../../input/InputManager';
import { ACTOR_COLLISION_RADIUS } from '../config/actorConfig';
import { computeVehicleInertia, resolveVehicleDriveType } from '../config/vehicleDrivetrainConfig';
import { type ExplosionClass, VEHICLES } from '../constants';
import type { VehicleSpec } from '../GameTypes';
import type { VehicleActor } from '../VehicleActor';
import type { IWorldState, PlayerEntity } from '../WorldTypes';
import { followHullWithTurret } from './vehicle/TankTurret';
import { detachTrailerPair, stepAttachedTrailer } from './vehicle/TrailerArticulation';
import { TrainRailController, type TrainRailControllerWorld } from './vehicle/TrainRailController';
import { VehicleBuildingCollider, type VehicleBuildingCollisionWorld } from './vehicle/VehicleBuildingCollision';
import { type VehicleDriveAndWeaponsWorld, VehicleDriveController } from './vehicle/VehicleDriveAndWeapons';
import { stepVehicleLeanAngle } from './vehicle/VehicleLean';
import {
  applyVehicleQuadrantDamage,
  computeVehicleObbContact,
  computeVehicleObbObbCollision,
  computeVehiclePedestrianImpactDamage,
  findVehicleTopInList,
  getVehicleDamageStage,
  isVehicleObbWithinDist,
  VEHICLE_WRECK_DURATION_SEC,
  type VehicleDamageStage,
  type VehicleObbContact,
  type VehicleObbObbCollision,
  vehicleTopAt,
} from './vehicle/VehicleObbGeometry';
import {
  VehicleCombatAndPairResolver,
  type VehiclePairCollisionAndExplosionWorld,
} from './vehicle/VehiclePairCollisionAndExplosion';

/** {@link VehiclePhysicsSystem} がワールドに求めるもの（直接使う項目と、渡し先の部品が使うもの） */
export type VehiclePhysicsSystemWorld = Pick<IWorldState, 'getGroundElevationAt' | 'getTileAtWorld' | 'vehicles'> &
  TrainRailControllerWorld &
  VehicleBuildingCollisionWorld &
  VehicleDriveAndWeaponsWorld &
  VehiclePairCollisionAndExplosionWorld;

export {
  computeVehicleObbContact,
  computeVehicleObbObbCollision,
  computeVehiclePedestrianImpactDamage,
  findVehicleTopInList,
  getVehicleDamageStage,
  isVehicleObbWithinDist,
  VEHICLE_WRECK_DURATION_SEC,
  type VehicleDamageStage,
  type VehicleObbContact,
  type VehicleObbObbCollision,
};

const VEHICLE_ANGULAR_DAMPING = 4.2;

/**
 * 車両の運転物理・OBB衝突（車両同士/建物/歩行者）・乗降・列車運行・車両爆発を統括するファサードシステム。
 */
export class VehiclePhysicsSystem {
  private readonly buildingCollider: VehicleBuildingCollider;
  private readonly driveController: VehicleDriveController;
  private readonly pairAndExplosionResolver: VehicleCombatAndPairResolver;
  private readonly trainController: TrainRailController;
  /** 上面を調べている位置と、見つかった最も高い上面（全車両をたどるたびに入れ物を作らないよう使い回す） */
  private readonly topProbe = { x: 0, y: 0, radius: 0, top: -Infinity };

  /**
   * 車両物理システムの初期化。
   * ワールド状態への参照を保持して車両の移動・衝突・爆発処理を統括する。
   * 車両関連の物理計算をワールド状態本体から分離するため。
   * @param world ワールド状態インターフェース
   */
  constructor(private readonly world: VehiclePhysicsSystemWorld) {
    this.buildingCollider = new VehicleBuildingCollider(world);
    this.driveController = new VehicleDriveController(world);
    this.pairAndExplosionResolver = new VehicleCombatAndPairResolver(world, this.buildingCollider);
    this.trainController = new TrainRailController(world);
  }

  /**
   * 車両 1 台の上面を、調べている位置の最も高い上面へ反映する。
   * @param v 車両
   */
  private readonly probeVehicleTop = (v: VehicleActor): void => {
    const probe = this.topProbe;
    probe.top = Math.max(probe.top, vehicleTopAt(probe.x, probe.y, probe.radius, v));
  };

  /**
   * 車両上面高度取得。
   * 指定座標・半径に重なる車両のうち、最も高い屋根のZ座標を返す。
   * プレイヤーやNPCの車両屋根上への跳躍・着地判定に利用するため。
   * @param x 判定X座標
   * @param y 判定Y座標
   * @param radius 判定半径
   * @returns 車両上面のZ高度（重なる車両がない場合は null）
   */
  getVehicleTopAtPoint(x: number, y: number, radius = ACTOR_COLLISION_RADIUS): number | null {
    const probe = this.topProbe;
    probe.x = x;
    probe.y = y;
    probe.radius = radius;
    probe.top = -Infinity;
    this.world.vehicles.forEach(this.probeVehicleTop);
    return probe.top === -Infinity ? null : probe.top;
  }

  /**
   * アクター車両衝突押し出し。
   * 徒歩プレイヤーやNPCが車両(停止中・黒焦げ残骸含む)をすり抜けないよう車体OBB外周へ押し出す。
   * 徒歩移動時やアクター押し出し後の車両めり込みを防止するため。
   * @param actor 対象アクター座標
   * @param actor.x アクターのX座標
   * @param actor.y アクターのY座標
   * @param radius アクターの衝突半径
   * @param actorZ アクターの現在Z高度
   */
  resolveActorVehicleBlocking(actor: { x: number; y: number }, radius: number, actorZ = 0): void {
    this.buildingCollider.resolveActorVehicleBlocking(actor, radius, actorZ);
  }

  /**
   * X座標ソート済みアクター配列に対する車両押し戻し一括処理。
   * 車両ごとのX範囲で二分探索し、近傍アクターのみ押し戻し判定を行うことで O(V log N) に抑える。
   * @param sortedActors X座標昇順のアクター配列
   */
  resolveSortedActorsVehicleBlocking(
    sortedActors: ReadonlyArray<{ ref: { x: number; y: number }; radius: number; z: number }>,
  ): void {
    this.buildingCollider.resolveSortedActorsVehicleBlocking(sortedActors);
  }

  /**
   * 乗車可能車両の接近判定。
   * 乗車操作と同じ範囲に乗車可能な車両があるかを返す（スマホ乗降ボタンの強調表示用）。
   * @param p 対象プレイヤー
   * @returns 乗車可能な車両が近くにあれば true
   */
  hasEnterableVehicleNear(p: PlayerEntity): boolean {
    return this.driveController.hasEnterableVehicleNear(p);
  }

  /**
   * 最寄り車両搭乗試行。
   * 搭乗可能な最寄り車両を検索し、既存運転者の引きずり降ろし・乗車状態設定・スコア/手配度更新を行う。
   * プレイヤーの乗車アクション入力を処理するため。
   * @param p 搭乗を試みるプレイヤーエンティティ
   */
  tryEnterNearestVehicle(p: PlayerEntity): void {
    this.driveController.tryEnterNearestVehicle(p);
  }

  /**
   * 乗降操作の開始（乗車中なら降りる動作、徒歩なら最寄り車両へ乗る動作）
   * @param p 操作したプレイヤー
   */
  beginEnterOrExit(p: PlayerEntity): void {
    this.driveController.beginEnterOrExit(p);
  }

  /**
   * プレイヤーの乗り降りの動作を 1 ステップ進める
   * @param p 動作中のプレイヤー
   * @param dt 経過時間（秒）
   * @returns 動作を取りやめた場合は false
   */
  stepPlayerBoarding(p: PlayerEntity, dt: number): boolean {
    return this.driveController.stepPlayerBoarding(p, dt);
  }

  /**
   * 車両外降車位置配置。
   * プレイヤーを車両の運転席側または反対側ドアの外側へ建物衝突を避けて配置する。
   * 降車時に車両や壁に埋まらない安全な位置へプレイヤーを移動させるため。
   * @param p 降車するプレイヤーエンティティ
   * @param v 降車元の車両エンティティ
   */
  placePlayerOutsideVehicle(p: PlayerEntity, v: VehicleActor): void {
    this.driveController.placePlayerOutsideVehicle(p, v);
  }

  /**
   * 車両降車処理。
   * プレイヤーの乗車状態を解除して車外へ配置し、カークラッシャー範囲内であれば車両を解体して報酬を付与する。
   * 通常降車および車両解体ギミックの処理を統一するため。
   * @param p 降車するプレイヤーエンティティ
   */
  exitVehicle(p: PlayerEntity): void {
    this.driveController.exitVehicle(p);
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
    return this.driveController.forceExitVehicle(playerId, stunSec);
  }

  /**
   * 車両搭載マシンガン発射処理。
   * 車両前方から高速弾丸を生成してワールドへ追加する。
   * @param p 運転中のプレイヤー
   * @param v 運転中の車両
   */
  fireVehicleMachineGun(p: PlayerEntity, v: VehicleActor): void {
    this.driveController.fireVehicleMachineGun(p, v);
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
    this.driveController.driveVehicle(p, v, input, dt);
  }

  /**
   * 車両状態・重力更新処理。
   * 爆発済み車両の状態リセット、タイマー減算、およびZ軸重力落下の更新を行う。
   * @param v 対象車両
   * @param dt 経過時間（秒）
   * @returns 車両位置の地面高さ
   */
  private updateVehicleStateAndGravity(v: VehicleActor, dt: number): number {
    if (v.exploded) {
      v.resetExplodedState(dt);
    } else if (!v.driverId && !v.isNpc) {
      v.honking = false;
    }

    v.tickTimers(dt);

    const vehGroundZ = this.world.getGroundElevationAt(v.x, v.y, v.z);
    return v.stepZGravity(dt, vehGroundZ);
  }

  /**
   * 車両タイマー・起爆更新処理。
   * 状態・重力更新後、誘爆タイマーやカーボムタイマーを進行させ期限到達時に車両を爆発させる。
   * updateVehicle 内の爆発チェックを分離して早期リターンを明確にするため。
   * @param v 対象車両
   * @param dt 経過時間（秒）
   * @returns 爆発しなかった場合は地面高さ、爆発した場合は null
   */
  private updateVehicleTimersAndExplosion(v: VehicleActor, dt: number): number | null {
    const vehGroundZ = this.updateVehicleStateAndGravity(v, dt);
    if (v.exploded) return vehGroundZ;

    if (v.chainExplosionTimer > 0) {
      v.chainExplosionTimer -= dt;
      if (v.chainExplosionTimer <= 0) {
        v.chainExplosionTimer = 0;
        this.explodeVehicle(v);
        return null;
      }
    }
    if (v.bombTimer > 0) {
      v.bombTimer -= dt;
      if (v.bombTimer <= 0) {
        this.explodeVehicle(v, 'EXPLODE_LARGE');
        return null;
      }
    }
    return vehGroundZ;
  }

  /**
   * 車両のサブステップ移動および建物衝突解決。
   * 高速走行時のすり抜けを防ぐため移動距離に応じた分割ステップで座標更新と建物衝突解決を行う。
   * updateVehicleMotionAndTireCoat の認知的複雑度を10以下に抑えるため分離している。
   * @param v 対象車両
   * @param dt 経過時間（秒）
   */
  private stepVehicleSubMovement(v: VehicleActor, dt: number): void {
    const moveDist = vectorLength(v.vx * dt, v.vy * dt);
    const subSteps = Math.min(8, Math.max(1, Math.ceil(moveDist / 0.5)));
    const subDt = dt / subSteps;
    const stepDist = moveDist / subSteps;
    for (let s = 0; s < subSteps; s++) {
      const prevX = v.x;
      const prevY = v.y;
      const prevZ = v.z;
      v.x += v.vx * subDt;
      v.y += v.vy * subDt;
      if (v.vz === 0) {
        this.applyVehicleSlopeOrJump(v, prevX, prevY, prevZ, stepDist, subDt);
      }
      this.buildingCollider.clampPlayerVehicleToBounds(v);
      this.resolveVehicleBuildingCollisions(v);
    }
  }

  /**
   * 車両1サブステップ移動時のスロープ追従および頂上・段差からのジャンプ発進を判定する
   * @param v 対象車両
   * @param prevX 移動前 X
   * @param prevY 移動前 Y
   * @param prevZ 移動前 Z
   * @param stepDist サブステップ移動距離 [m]
   * @param subDt サブステップ時間 [s]
   */
  private applyVehicleSlopeOrJump(
    v: VehicleActor,
    prevX: number,
    prevY: number,
    prevZ: number,
    stepDist: number,
    subDt: number,
  ): void {
    const subGroundZ = this.world.getGroundElevationAt(v.x, v.y, v.z);
    if (subGroundZ >= prevZ) {
      v.z = subGroundZ;
      return;
    }
    const drop = prevZ - subGroundZ;
    const maxContinuousDrop = stepDist * 1.6 + 0.08;
    if (drop > maxContinuousDrop || stepDist <= 1e-4) {
      return;
    }
    const dirX = (v.vx * subDt) / stepDist;
    const dirY = (v.vy * subDt) / stepDist;
    const probeDist = 0.6;
    const backZ = this.world.getGroundElevationAt(prevX - dirX * probeDist, prevY - dirY * probeDist, prevZ);
    const climbSlope = (prevZ - backZ) / probeDist;
    const speed = vectorLength(v.vx, v.vy);
    // 上り坂を高速で登り切って頂上を越えた場合は上向き慣性でジャンプ発進する
    if (speed >= 6.0 && climbSlope > 0.12) {
      v.vz = Math.min(18, speed * climbSlope * 0.85);
      return;
    }
    // 高速走行中に平地・緩斜面から急な下り勾配へ飛び出した場合は空中に放り出す
    if (speed >= 18.0 && climbSlope >= -0.05 && drop / stepDist > 0.45) {
      return;
    }
    v.z = subGroundZ;
  }

  /**
   * 車両角速度の積分および減衰処理。
   * 衝突等で生じた角速度を車体角度へ積分し、指数減衰で収束させる。
   * updateVehicleMotionAndTireCoat の認知的複雑度を10以下に抑えるため切り出している。
   * @param v 対象車両
   * @param dt 経過時間（秒）
   */
  private integrateVehicleAngularMotion(v: VehicleActor, dt: number): void {
    if (v.omega === 0) return;
    v.angle += v.omega * dt;
    v.omega *= Math.exp(-VEHICLE_ANGULAR_DAMPING * dt);
    if (Math.abs(v.omega) < 1e-4) v.omega = 0;
  }

  /**
   * 路面タイルに応じたタイヤ汚れ更新。
   * 公園・水面タイル通過時にタイヤ汚れコードを付与し、通常路面では血痕以外の汚れをリセットする。
   * updateVehicleMotionAndTireCoat の認知的複雑度を10以下に抑えるため切り出している。
   * @param v 対象車両
   */
  private updateVehicleTireCoat(v: VehicleActor): void {
    const tile = this.world.getTileAtWorld(v.x, v.y);
    if (tile === TileType.PARK) v.tireCoat = 1;
    else if (tile === TileType.WATER) v.tireCoat = 3;
    else if (v.tireCoat !== 2) v.tireCoat = 0;
  }

  /**
   * 車両状態・駆動方式・重量慣性から横方向減衰係数を算出する。
   * resolveMotionDamping の認知的複雑度を 10 以下に抑えるため切り出している。
   * @param v 対象車両
   * @param spec 車両スペック
   * @param isDrifting ドリフト状態か
   * @returns 横方向減衰係数
   */
  private computeLateralDamping(v: VehicleActor, spec: VehicleSpec, isDrifting: boolean): number {
    const inertiaScale = Math.pow(computeVehicleInertia(spec), 0.35);
    const ffThrottle = resolveVehicleDriveType(spec) === 'FF' && v.throttleActive;
    if (v.handbraking) {
      return Math.max(0.45, ((1.0 - spec.handbrakeSlide) * 2.2) / inertiaScale);
    }
    if (isDrifting) {
      const ffRecover = ffThrottle ? 0.45 : 0;
      return Math.max(2.0, ((1.0 - spec.handbrakeSlide * 0.5) * 4.5 + ffRecover) / inertiaScale);
    }
    const base = Math.max(4.5, spec.rearEndStability * 2.2);
    // 中高速フットブレーキ＋操舵時の前方荷重移動によりリア横グリップが軽く抜けてタックインしやすくなる
    const brakingTransfer = v.braking && Math.abs(v.leanSteerInput) > 0.15 && vectorLength(v.vx, v.vy) > 5.0;
    return brakingTransfer ? Math.max(2.8, (base * 0.78) / inertiaScale) : base;
  }

  /**
   * ドリフト残時間・駆動方式・重量慣性に基づく横方向・前後方向の減衰係数を算出する
   * @param v 対象車両
   * @param spec 車両スペック
   * @param dt 経過秒
   * @returns ドリフト状態・横減衰係数・前後減衰係数
   */
  private resolveMotionDamping(
    v: VehicleActor,
    spec: VehicleSpec,
    dt: number,
  ): { isDrifting: boolean; kLat: number; kFwd: number } {
    const driftRemaining = this.driveController.stepDriftTimer(v.id, dt);
    const isDrifting = driftRemaining > 0;
    const kLat = this.computeLateralDamping(v, spec, isDrifting);

    let kFwd = 2.5;
    if (isDrifting && !v.handbraking && v.driverId && !v.exploded) kFwd = 0.45;
    else if (v.driverId || v.exploded) kFwd = 0.55;

    return { isDrifting, kLat, kFwd };
  }

  /**
   * 現在のスリップ状態から目標スリップ強度（0..1）を算出する（drift-33.html 準拠）
   * @param v 対象車両
   * @param spec 車両スペック
   * @param curSpeed 現在車速 [m/s]
   * @param latVel 横方向速度 [m/s]
   * @param isDrifting ドリフト状態か
   * @param grounded 接地中か
   * @returns 目標スリップ強度（0..1）
   */
  private computeTargetSkidIntensity(
    v: VehicleActor,
    spec: VehicleSpec,
    curSpeed: number,
    latVel: number,
    isDrifting: boolean,
    grounded: boolean,
  ): number {
    if (!grounded || curSpeed <= 0.5) return 0;
    const absLat = Math.abs(latVel);
    const isActive = isDrifting || v.handbraking || (v.braking && curSpeed > 4.0) || (absLat >= 5.5 && curSpeed > 6.0);
    if (!isActive) return 0;

    const slipAngleApprox = Math.min(1.5, absLat / Math.max(4, curSpeed));
    const stress =
      slipAngleApprox * curSpeed * 0.105 +
      (v.handbraking ? 1.1 : 0) +
      (isDrifting && !v.handbraking ? 0.65 : 0) +
      (v.braking && !v.handbraking ? 0.42 : 0);
    const raw = Math.max(0, Math.min(1, (stress - spec.skidThreshold * 0.42) * 0.92));
    return raw * Math.min(1, curSpeed / 5);
  }

  /**
   * ドリフト・スキッド・スリップ強度フラグを更新する。
   * updateVehicleMotionAndTireCoat の認知的複雑度を 10 以下に抑えるため切り出している。
   * @param v 対象車両
   * @param spec 車両スペック
   * @param vehGroundZ 路面高さ
   * @param curSpeed 現在車速 [m/s]
   * @param latVel 横方向速度 [m/s]
   * @param isDrifting ドリフト中か
   * @param dt 経過秒
   */
  private updateVehicleSkidState(
    v: VehicleActor,
    spec: VehicleSpec,
    vehGroundZ: number,
    curSpeed: number,
    latVel: number,
    isDrifting: boolean,
    dt: number,
  ): void {
    const grounded = !v.exploded && v.z <= vehGroundZ + 0.1;
    const wheelSpin = !v.exploded && v.throttleActive && curSpeed < 6.0 && spec.skidThreshold < 0.7;
    const isSkidCondition =
      Math.abs(latVel) > spec.skidThreshold * 2.2 ||
      (isDrifting && curSpeed > 4.0) ||
      (v.handbraking && curSpeed > 4.0) ||
      (v.braking && curSpeed > 6.0) ||
      wheelSpin;
    v.drifting = grounded && (isDrifting || v.handbraking);
    v.skidding = grounded && isSkidCondition;

    const targetSkid = this.computeTargetSkidIntensity(v, spec, curSpeed, latVel, isDrifting, grounded);
    const skidRate = targetSkid > v.skidIntensity ? 14 : 6;
    v.skidIntensity += (targetSkid - v.skidIntensity) * (1 - Math.exp(-dt * skidRate));
    if (v.skidIntensity < 1e-3 && targetSkid === 0) v.skidIntensity = 0;
  }

  /**
   * 車両運動・タイヤ痕更新処理。
   * 横滑り・前進抵抗・スキッド判定を適用してサブステップ移動を行い、路面に応じたタイヤ汚れを更新する。
   * ドリフト感や路面エフェクトを車両物理ステップ内で一貫して処理するため。
   * @param v 対象車両
   * @param vehGroundZ 車両位置の地面高さ
   * @param dt 経過時間（秒）
   */
  private updateVehicleMotionAndTireCoat(v: VehicleActor, vehGroundZ: number, dt: number): void {
    const spec = VEHICLES[v.category];
    const fwdX = Math.cos(v.angle);
    const fwdY = Math.sin(v.angle);
    const rightX = -fwdY;
    const rightY = fwdX;
    const fwdVel = v.vx * fwdX + v.vy * fwdY;
    const latVel = v.vx * rightX + v.vy * rightY;

    const { isDrifting, kLat, kFwd } = this.resolveMotionDamping(v, spec, dt);
    const rawDampedLat = latVel * Math.exp(-kLat * dt);
    const dampedLat =
      isDrifting && !v.handbraking ? Math.sign(rawDampedLat) * Math.min(Math.abs(rawDampedLat), 9.5) : rawDampedLat;
    const dampedFwd = fwdVel * Math.exp(-kFwd * dt);

    v.vx = fwdX * dampedFwd + rightX * dampedLat;
    v.vy = fwdY * dampedFwd + rightY * dampedLat;

    this.integrateVehicleAngularMotion(v, dt);
    this.updateVehicleSkidState(v, spec, vehGroundZ, vectorLength(v.vx, v.vy), latVel, isDrifting, dt);

    if (!v.driverId || v.exploded) {
      v.handbraking = false;
      v.braking = false;
    }

    this.stepVehicleSubMovement(v, dt);
    this.updateVehicleTireCoat(v);
  }

  /**
   * 車両炎上ライフサイクル更新。
   * HP割合に応じた発煙・炎上状態の更新、炎上スリップダメージ、およびHP0到達後の猶予爆発を処理する。
   * 車両破壊までの段階的な視覚変化と爆発猶予を実現するため。
   * @param v 対象車両
   * @param dt 経過時間（秒）
   */
  private updateVehicleBurnLifecycle(v: VehicleActor, dt: number): void {
    if (v.exploded) return;
    v.isSmoking = vehicleHpRatio(v.hp, v.maxHp) < VEHICLE_SMOKE_HP_RATIO;
    v.isBurning = v.onFire || v.hp <= 0;
    // 武器で火が付いた車両は以前どおり操作でき、耐久度が毎秒 5 減る
    if (v.hp > 0) {
      if (v.onFire) v.hp -= 5 * dt;
      v.burnGraceTimer = 0;
      return;
    }
    // 耐久度 0 で炎上する。炎上中は操作できず、導火線の秒数で大爆発する（§8.4）
    v.onFire = true;
    if (v.chainExplosionTimer > 0 || v.bombTimer > 0) return;

    if (v.burnGraceTimer <= 0) {
      v.burnGraceTimer = VEHICLE_BURN_FUSE_SEC;
      return;
    }
    v.burnGraceTimer -= dt;
    if (v.burnGraceTimer <= 0) {
      this.explodeVehicle(v, 'EXPLODE_LARGE', null, false);
    }
  }

  /**
   * 車両1ティック物理更新。
   * タイマー・重力・移動・対人轢殺・炎上ライフサイクルを順次更新する。
   * ワールド内の全車両に共通の物理ステップを適用するため。
   * @param v 対象車両
   * @param dt 経過時間（秒）
   */
  updateVehicle(v: VehicleActor, dt: number): void {
    if (v.isRailVehicle()) return;
    const vehGroundZ = this.updateVehicleTimersAndExplosion(v, dt);
    if (vehGroundZ === null) return;

    // 牽引中のセミトレーラは自力移動させず、トラクタヘッドの追従処理に委ねる
    if (v.towingTractorId) {
      this.pairAndExplosionResolver.resolveVehiclePlayerRamming(v);
      this.updateVehicleBurnLifecycle(v, dt);
      return;
    }

    this.updateVehicleMotionAndTireCoat(v, vehGroundZ, dt);
    stepVehicleLeanAngle(v, dt);
    followHullWithTurret(v);
    this.updateAttachedTrailer(v, dt);
    this.pairAndExplosionResolver.resolveVehiclePlayerRamming(v);
    this.updateVehicleBurnLifecycle(v, dt);
  }

  /**
   * 牽引中のセミトレーラをトラクタのカプラ位置へ追従させる。
   * 連結相手が消失・爆発済みの場合は安全に連結を解除する。
   * @param tractor トラクタヘッド車両
   * @param dt 経過時間（秒）
   */
  private updateAttachedTrailer(tractor: VehicleActor, dt: number): void {
    const trailerId = tractor.attachedTrailerId;
    if (!trailerId) return;
    const trailer = this.world.vehicles.get(trailerId);
    if (!trailer || trailer.exploded || tractor.exploded) {
      detachTrailerPair(tractor, trailer);
      return;
    }
    stepAttachedTrailer(tractor, trailer, dt, (x, y, z) => this.world.getGroundElevationAt(x, y, z));
    this.resolveVehicleBuildingCollisions(trailer);
  }

  /**
   * 車両部位別損傷マスク更新。
   * 衝突座標を車両ローカル座標へ変換し、前後左右の該当部位ビットを損傷マスクに記録してヒットフラッシュを発火する。
   * 車体の衝突箇所に応じた見た目上の凹み・損傷表現を反映するため。
   * @param v 対象車両
   * @param hitX 衝突ワールドX座標
   * @param hitY 衝突ワールドY座標
   */
  applyVehicleQuadrantDamage(v: VehicleActor, hitX: number, hitY: number): void {
    applyVehicleQuadrantDamage(v, hitX, hitY);
  }

  /**
   * 車両対建物衝突解決。
   * 車両OBBと建物タイルの重なりを反復SATで解消し、衝突反発と擦過火花・損傷エフェクトを発生させる。
   * 高速走行時や斜め衝突時でも車両が建物に埋まらず壁沿いに滑るようにするため。
   * @param v 対象車両
   * @param emitEffects 火花・損傷エフェクトを発生させる場合は true
   */
  resolveVehicleBuildingCollisions(v: VehicleActor, emitEffects = true): void {
    this.buildingCollider.resolveVehicleBuildingCollisions(v, emitEffects);
  }

  /**
   * 全車両間衝突一括解決。
   * 列車を除く全車両を X 軸ソート＋スイープ法で絞り込み、近傍ペアに対してOBB衝突判定・押し出し・反発・ダメージ解決を実行する。
   * 1ティック内の車両同士の重なりと衝突応答を O(N^2) を避けつつ解決するため。
   */
  resolveVehicleCollisions(): void {
    this.pairAndExplosionResolver.resolveVehicleCollisions();
    // 押し出しの後の壁の補正でも車体の向きが変わるため、砲塔を合わせ直す
    for (const v of this.world.vehicles.values()) followHullWithTurret(v);
  }

  /**
   * 車両爆発処理。
   * 指定車両を爆発済み状態へ遷移させ、運転手の即死処理・NPC通知・犯罪スコア加算・爆発イベント発生を行う。
   * 車両HP0やカーボム起爆などあらゆる車両爆発の最終処理を統一するため。
   * @param v 爆発させる車両エンティティ
   * @param explosionClass 爆発規模クラス
   * @param attackerId 爆発を引き起こした攻撃者ID
   * @param carBomb 車爆弾として扱うか（省略時は EXPLODE_LARGE なら車爆弾）
   */
  explodeVehicle(
    v: VehicleActor,
    explosionClass: ExplosionClass = 'EXPLODE_NORMAL',
    attackerId: string | null = null,
    carBomb: boolean = explosionClass === 'EXPLODE_LARGE',
  ): void {
    this.pairAndExplosionResolver.explodeVehicle(v, explosionClass, attackerId, carBomb);
  }

  /**
   * 巡回列車運行更新。
   * 駅での進入減速・プラットフォーム停車・発車加速とウェイポイントに沿った周回移動を更新する。
   * マップ上の巡回列車ギミックを毎フレーム進行させるため。
   * @param dt 経過時間（秒）
   */
  updateTrain(dt: number): void {
    this.trainController.updateTrain(dt);
  }
}
