import { openDoorSide, resolveVehicleDoors } from '../../domain/vfx/vehicleDoors';
import type { NpcPedestrianActor } from './CharacterActor';
import type { EngineGear } from './config/vehicleDrivetrainConfig';
import { VEHICLES } from './constants';
import type { TireCoatCode, VehicleCategory, VehicleClassKey, VehicleSpec } from './GameTypes';
import type { NpcDriverAI } from './npc/NpcTypes';
import { WorldActor } from './WorldActor';

export type { VehicleClassKey };

/** 車両が搭載可能な車載武器種別 */
export type VehicleWeaponKind = 'machine_gun' | 'oil_slick' | 'mine' | 'car_bomb';

/** 扉が閉まった衝撃の横揺れ [m] */
const DOOR_SLAM_SWAY = 0.05;
/** 横揺れが 1/60 秒ごとに残る割合 */
const SWAY_KEEP_PER_TICK = 0.82;

/**
 * 車両カテゴリに対応するサブクラス種別キーを返す。
 * @param category 車両カテゴリ
 * @returns サブクラス種別キー
 */
export function getVehicleClassKey(category: VehicleCategory): VehicleClassKey {
  return VEHICLES[category].classKey ?? 'standard';
}

/**
 * 全車両の共通抽象基底クラス。
 * WorldActor を継承し、車両物理・損傷・爆発・武装・運転者・AI制御の共通状態と契約を提供する。
 */
export abstract class VehicleActor extends WorldActor {
  category: VehicleCategory;
  omega = 0;
  turretAngle: number;
  /** 砲塔が最後に追従した車体の向き [rad]（followHullWithTurret が使う） */
  turretHullAngle: number;
  gear: EngineGear = 1;
  /** AT 変速の残り時間 [s] */
  shiftTimer = 0;
  /** 直近の変速がシフトダウンか */
  shiftDown = false;
  /** タイヤのスリップ強度（0..1、drift-33.html 準拠） */
  skidIntensity = 0;
  driverId: string | null = null;
  /** 運転している NPC（同じ人のまま車外へ戻すために実体を持つ。プレイヤーの運転中・無人なら null） */
  npcDriver: NpcPedestrianActor | null = null;
  /** 乗っている乗客（運転者を除く。先に乗った順） */
  passengers: NpcPedestrianActor[] = [];
  sirenActive = false;
  braking = false;
  handbraking = false;
  drifting?: boolean;
  skidding = false;
  tireCoat: TireCoatCode = 0;
  throttleActive = false;
  isSmoking = false;
  isBurning = false;
  burnTimer = 0;
  burnGraceTimer = 0;
  bombTimer = 0;
  chainExplosionTimer = 0;
  doorTimer = 0;
  /** 開閉する扉（VehicleSpec.doors の番号のビット。0 = 指定なしで、運転席の扉とみなす） */
  openDoors = 0;
  /** 乗客が最後に乗り込んだ扉の番号（同じ扉から降ろすために使う。無ければ null） */
  passengerDoor: number | null = null;
  /** 乗り降りの体重移動・扉の開閉による車体の横揺れ [m]（車両の右が正。描画だけに使う） */
  bodySway = 0;
  /** 二輪車等の左右操作・旋回による車体バンク傾き [rad]（正で右傾き。描画だけに使う） */
  leanAngle = 0;
  /** 直近フレームのプレイヤー左右操舵入力（-1..1。二輪車の傾き算出用） */
  leanSteerInput = 0;
  /** 前フレームの車体向き [rad]（NPC 旋回時の角速度からバンク角を算出する用） */
  prevLeanAngleHeading?: number;
  damageMask = 0;
  hitFlashTimer = 0;
  exploded = false;
  wreckTimer = 0;
  isPoliceNpc = false;
  policeTargetId: string | null = null;
  isAnchorPinning?: boolean;
  /** 警察の幅寄せ（SIDE_SWIPE_RAM）中の衝突質量倍率（police_wanted_ai_spec §3.4。未設定は 1） */
  policeRamMassMult?: number;
  vehicleWeapon: VehicleWeaponKind | null = null;
  vehicleWeaponAmmo = 0;
  vehicleFireCooldown = 0;
  isNpc?: boolean;
  honking?: boolean;
  /** ゲストが受け取った乗車中のフラグ（ヘッドライトの点灯に使う。visual_update_daytime_tokyo_spec §10.4） */
  lightsOccupied?: boolean;
  antennaAngle?: number;
  jammedAccelerator?: boolean;
  hansyaId?: string;
  isRoadblock?: boolean;
  collisionRecoilTimer?: number;
  /** 牽引中のセミトレーラ車両ID（トラクタヘッド側のみ使用） */
  attachedTrailerId: string | null = null;
  /** 自身を牽引しているトラクタヘッド車両ID（セミトレーラ側のみ使用） */
  towingTractorId: string | null = null;
  /** 特殊キーによるセミトレーラ切り離し入力中フラグ */
  detachTrailerHeld = false;
  aiDriver?: NpcDriverAI;

  /**
   * 車両アクターの初期化。
   * @param category 車両カテゴリ
   * @param id エンティティID
   * @param numericId ネットワーク同期用数値ID
   * @param x 初期X座標
   * @param y 初期Y座標
   * @param angle 初期向き（ラジアン）
   */
  constructor(
    category: VehicleCategory,
    id: string,
    numericId: number | undefined,
    x: number,
    y: number,
    angle: number,
  ) {
    const spec = VEHICLES[category];
    const maxHp = spec.maxHp ?? 0;
    super({
      id,
      numericId,
      x,
      y,
      z: 0,
      angle,
      hp: maxHp,
      maxHp,
    });
    this.category = category;
    this.turretAngle = angle;
    this.turretHullAngle = angle;
  }

  /**
   * 車両スペック定義取得。
   * @returns 現在の車両カテゴリに対応するスペック
   */
  get spec(): VehicleSpec {
    return VEHICLES[this.category];
  }

  /**
   * 乗っている乗客の人数（運転者を除く）。
   * @returns 乗客の人数
   */
  get passengersCount(): number {
    return this.passengers.length;
  }

  /**
   * 乗っている NPC（運転者・乗客）を車両から外す（消える車両の後片付けに使う）。
   */
  clearOccupants(): void {
    this.npcDriver = null;
    this.passengers = [];
  }

  /**
   * 車両が未爆発で稼働可能かどうかを返す。
   * @returns 未爆発の場合は true
   */
  override get isAlive(): boolean {
    return !this.exploded;
  }

  /**
   * リソースプール再利用時の完全リセット処理。
   * 座標・速度・体力・タイマー・AI・オプション状態を初期値へ戻す。
   * @param category 割り当てる車両カテゴリ
   * @param id 新しいエンティティID
   * @param numericId 新しい数値ID
   * @param x スポーンX座標
   * @param y スポーンY座標
   * @param angle 初期向き（ラジアン）
   * @param z 初期Z座標
   */
  reset(
    category: VehicleCategory,
    id: string,
    numericId: number | undefined,
    x: number,
    y: number,
    angle: number,
    z = 0,
  ): void {
    const spec = VEHICLES[category];
    const maxHp = spec.maxHp ?? 0;
    this.id = id;
    this.numericId = numericId;
    this.category = category;
    this.x = x;
    this.y = y;
    this.z = z;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.angle = angle;
    this.omega = 0;
    this.turretAngle = angle;
    this.turretHullAngle = angle;
    this.gear = 1;
    this.shiftTimer = 0;
    this.shiftDown = false;
    this.skidIntensity = 0;
    this.hp = maxHp;
    this.maxHp = maxHp;
    this.lastDamageBy = null;
    this.onFire = false;
    this.fireTimer = 0;
    this.driverId = null;
    this.clearOccupants();
    this.sirenActive = false;
    this.braking = false;
    this.handbraking = false;
    this.drifting = undefined;
    this.skidding = false;
    this.tireCoat = 0;
    this.throttleActive = false;
    this.isSmoking = false;
    this.isBurning = false;
    this.burnTimer = 0;
    this.burnGraceTimer = 0;
    this.bombTimer = 0;
    this.chainExplosionTimer = 0;
    this.doorTimer = 0;
    this.openDoors = 0;
    this.passengerDoor = null;
    this.bodySway = 0;
    this.leanAngle = 0;
    this.leanSteerInput = 0;
    this.prevLeanAngleHeading = undefined;
    this.damageMask = 0;
    this.hitFlashTimer = 0;
    this.exploded = false;
    this.wreckTimer = 0;
    this.isPoliceNpc = false;
    this.policeTargetId = null;
    this.isAnchorPinning = undefined;
    this.policeRamMassMult = undefined;
    this.vehicleWeapon = null;
    this.vehicleWeaponAmmo = 0;
    this.vehicleFireCooldown = 0;
    this.isNpc = undefined;
    this.honking = false;
    this.lightsOccupied = undefined;
    this.antennaAngle = undefined;
    this.jammedAccelerator = undefined;
    this.hansyaId = undefined;
    this.isRoadblock = undefined;
    this.collisionRecoilTimer = undefined;
    this.attachedTrailerId = null;
    this.towingTractorId = null;
    this.detachTrailerHeld = false;
    this.aiDriver = undefined;
    this.onReset();
  }

  /**
   * 同一サブクラス内でのカテゴリ変更時リセット処理。
   * 座標や運転者を維持したままカテゴリ・最大HPを同期する。
   * @param category 新しい車両カテゴリ
   */
  resetCategory(category: VehicleCategory): void {
    this.category = category;
    this.maxHp = VEHICLES[category].maxHp ?? 0;
    this.hp = Math.min(this.hp, this.maxHp);
    if (!VEHICLES[category].leanMaxRad) {
      this.leanAngle = 0;
      this.leanSteerInput = 0;
    }
  }

  /**
   * サブクラス固有フィールドのリセットフック。
   */
  protected onReset(): void {}

  /**
   * 車両固有タイマーの減算処理。
   * @param dt 経過時間（秒）
   */
  tickTimers(dt: number): void {
    this.tickDoor(dt);
    this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    if (this.collisionRecoilTimer) {
      this.collisionRecoilTimer = Math.max(0, this.collisionRecoilTimer - dt);
    }
  }

  /**
   * 扉の残り時間と車体の横揺れを進める。扉が閉まりきった瞬間に車体を小さく揺らす。
   * @param dt 経過時間（秒）
   */
  private tickDoor(dt: number): void {
    const wasOpen = this.doorTimer > 0;
    this.doorTimer = Math.max(0, this.doorTimer - dt);
    if (wasOpen && this.doorTimer === 0) {
      if (this.spec.hasDoors !== false) {
        this.bodySway = -DOOR_SLAM_SWAY * openDoorSide(resolveVehicleDoors(this.spec), this.openDoors);
      }
      this.openDoors = 0;
      return;
    }
    const sway = this.bodySway * SWAY_KEEP_PER_TICK ** (dt * 60);
    this.bodySway = Math.abs(sway) < 1e-3 ? 0 : sway;
  }

  /**
   * 爆発済み残骸状態のリセットおよび残骸タイマー更新。
   * @param dt 経過時間（秒）
   */
  resetExplodedState(dt: number): void {
    this.wreckTimer -= dt;
    this.honking = false;
    this.sirenActive = false;
    this.throttleActive = false;
    this.braking = false;
    this.handbraking = false;
    this.skidding = false;
    this.shiftTimer = 0;
    this.shiftDown = false;
    this.skidIntensity = 0;
    this.isSmoking = false;
    this.isBurning = false;
    this.onFire = false;
  }

  /**
   * 実効質量比を取得する（警察のピン留め・幅寄せ時は質量比を増幅）。
   * @returns 実効質量比
   */
  getEffectiveMassRatio(): number {
    return (this.spec.massRatio ?? 1) * (this.isAnchorPinning ? 2.85 : 1) * (this.policeRamMassMult ?? 1);
  }

  /**
   * 他車両との衝突によるダメージ受容可否を返す。
   * @param _other 衝突相手車両
   * @returns ダメージを受ける場合は true
   */
  canBeDamagedByCollision(_other: VehicleActor): boolean {
    return true;
  }

  /**
   * 衝突ダメージ倍率を返す。
   * @returns ダメージ倍率
   */
  getCollisionDamageMultiplier(): number {
    return this.spec.antiStrength;
  }

  /**
   * 軌道車両（列車）かどうかを返す。
   * @returns 軌道車両の場合は true
   */
  isRailVehicle(): boolean {
    return false;
  }

  /**
   * サイレン機能を持つかどうかを返す。
   * @returns サイレン機能を持つ場合は true
   */
  hasSiren(): boolean {
    const action = this.spec.specialAction;
    return action === 'siren' || action === 'siren_heal' || action === 'water_cannon';
  }

  /**
   * 旋回砲塔（戦車砲・銃座）を持つかどうかを返す。
   * @returns 砲塔を持つ場合は true
   */
  hasTurret(): boolean {
    const action = this.spec.specialAction;
    return action === 'cannon' || action === 'turret';
  }

  /**
   * 放水銃機能を持つかどうかを返す。
   * @returns 放水銃を持つ場合は true
   */
  hasWaterCannon(): boolean {
    return this.spec.specialAction === 'water_cannon';
  }

  /**
   * セミトレーラ（被牽引車両）かどうかを返す。
   * @returns セミトレーラの場合は true
   */
  isTrailer(): boolean {
    return Boolean(this.spec.isTrailer);
  }

  /**
   * トレーラ連結用カプラを持つ牽引車かどうかを返す。
   * @returns 牽引車の場合は true
   */
  hasTrailerCoupler(): boolean {
    return Boolean(this.spec.trailer);
  }
}

/**
 * 一般走行車両クラス（セダン・スポーツ・コンパクト・トラック・バン等）。
 */
export class StandardVehicle extends VehicleActor {}

/**
 * 旅客・道路運送車両クラス（バス・タクシー）。
 * 停留所や街なかで乗客を乗り降りさせる。
 */
export class TransitVehicle extends VehicleActor {}

/**
 * 緊急・サイレン車両クラス（パトカー・エージェント車・救急車・消防車）。
 */
export class EmergencyVehicle extends VehicleActor {}

/**
 * 重装甲・砲塔車両クラス（戦車・装甲輸送車・SWAT・ランドローマー）。
 */
export class ArmoredCombatVehicle extends VehicleActor {
  /**
   * 戦車は他通常車両との衝突ダメージを無効化する。
   * @param other 衝突相手車両
   * @returns ダメージを受ける場合は true
   */
  override canBeDamagedByCollision(other: VehicleActor): boolean {
    return !(this.category === 'tank' && other.category !== 'tank');
  }
}

/**
 * 軌道車両クラス（山手線等の巡回列車）。
 * ダメージを受けず、通常の道路物理演算をスキップして軌道ウェイポイントを走行する。
 */
export class RailVehicle extends VehicleActor {
  active = false;
  trackId: string | null = null;
  waypointIndex = 0;
  direction: 1 | -1 = 1;
  speed = 0;
  elevationZ: number | undefined = undefined;
  stationPhase: 'cruise' | 'entry' | 'stop' | 'platform' | 'exit' = 'cruise';
  stationTimer = 0;
  currentStationId: string | null = null;
  /** ATOS 接近チャイム発火カウンタ（増加したら再生） */
  approachChimeSeq = 0;
  /** JRE-IKST-010-01 発車メロディ発火カウンタ（増加したら再生） */
  departureMelodySeq = 0;
  /** 開放線のセーフエリア内終点へ接近済みか（同一進入中のチャイム重複防止） */
  terminalApproachNotified = false;

  /**
   * 軌道車両は無敵のためダメージを適用しない。
   * @param _amount 適用するダメージ量
   * @param _attackerId 攻撃者ID
   * @returns 常に 0
   */
  override applyDamage(_amount: number, _attackerId: string | null): number {
    return 0;
  }

  /**
   * 軌道車両は衝突ダメージを受けない。
   * @param _other 衝突相手車両
   * @returns 常に false
   */
  override canBeDamagedByCollision(_other: VehicleActor): boolean {
    return false;
  }

  /**
   * 軌道車両判定。
   * @returns 常に true
   */
  override isRailVehicle(): boolean {
    return true;
  }

  /**
   * 軌道車両固有状態のリセット。
   */
  protected override onReset(): void {
    this.active = false;
    this.trackId = null;
    this.waypointIndex = 0;
    this.direction = 1;
    this.speed = 0;
    this.elevationZ = undefined;
    this.stationPhase = 'cruise';
    this.stationTimer = 0;
    this.currentStationId = null;
    this.approachChimeSeq = 0;
    this.departureMelodySeq = 0;
    this.terminalApproachNotified = false;
  }
}

/**
 * 車両カテゴリに応じた適切な VehicleActor サブクラスを生成するファクトリ関数。
 * @param category 車両カテゴリ
 * @param id エンティティID
 * @param numericId ネットワーク同期用数値ID
 * @param x スポーンX座標
 * @param y スポーンY座標
 * @param angle 初期向き（ラジアン）
 * @returns 生成された車両インスタンス
 */
export function createVehicleActor(
  category: VehicleCategory,
  id: string,
  numericId: number | undefined,
  x: number,
  y: number,
  angle: number,
): VehicleActor {
  const key = getVehicleClassKey(category);
  switch (key) {
    case 'transit':
      return new TransitVehicle(category, id, numericId, x, y, angle);
    case 'emergency':
      return new EmergencyVehicle(category, id, numericId, x, y, angle);
    case 'armored':
      return new ArmoredCombatVehicle(category, id, numericId, x, y, angle);
    case 'rail':
      return new RailVehicle(category, id, numericId, x, y, angle);
    default:
      return new StandardVehicle(category, id, numericId, x, y, angle);
  }
}
