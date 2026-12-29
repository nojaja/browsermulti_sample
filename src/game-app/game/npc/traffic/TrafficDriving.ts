import { vectorLength } from '../../../../domain/math/scalar';
import { isVehicleBurningOut } from '../../../../domain/vfx/vehicleDamageVfx';
import type { NpcPedestrianActor as NpcPedestrian } from '../../CharacterActor';
import {
  AMBULANCE_APPROACH_SLOW_DISTANCE,
  AMBULANCE_STOP_DISTANCE,
  EMERGENCY_OFFSCREEN_DESPAWN_DIST,
  FIREFIGHTER_SCENE_STAY_SEC,
  PARAMEDIC_REVIVE_INTERVAL_SEC,
} from '../../config/npcConfig';
import { type WeaponId } from '../../constants';
import { nearestPopulationAnchor, type WorldObserver } from '../../PopulationAnchors';
import { steerNpcByFrontWheel } from '../../systems/vehicle/FrontWheelSteering';
import { beginEnter, beginExit } from '../../systems/vehicle/VehicleBoarding';
import { isOtherLevel } from '../../systems/vehicle/VehicleLevels';
import { TransitVehicle } from '../../VehicleActor';
import {
  createOccupant,
  passengerRoomOf,
  removePedestrian,
  seatPassenger,
  takePassengers,
} from '../../VehicleOccupants';
import type {
  INpcVehicleManager as NpcVehicleManager,
  VehicleActor,
  IWorldState as WorldState,
} from '../../WorldTypes';
import { expresswaySpeed, isOnExpressway } from '../ExpresswayDriving';
import type { LaneDriver } from '../LaneDriving';
import { deployCrewMember, letPassengerOut } from '../OccupantExit';
import {
  angleDiff,
  chooseNextDirectionAngle,
  findTrafficLightAt,
  getSameDirectionLaneInfo,
  isTunnelBlockedForVehicle,
  shouldAvoidSidewalk,
  shouldStopAtSignalOrStopLine,
} from '../RoadNavigation';
import type { TrafficAvoidance } from './TrafficAvoidance';
import { applyBrakingStop, getEffectiveMaxSpeed, steerTowards, type TrafficFrameCaches } from './TrafficSteering';

/** AI 運転者が乗っている車両（updateNpcVehicle の入口で aiDriver の存在を確認した後の型） */
type AiDrivenVehicle = VehicleActor & { aiDriver: NonNullable<VehicleActor['aiDriver']> };

/**
 * 車両に AI 運転者がいるか判定する型ガード
 * @param v - 対象車両
 * @returns aiDriver があれば true
 */
function hasAiDriver(v: VehicleActor): v is AiDrivenVehicle {
  return v.aiDriver !== undefined;
}

/**
 * 暴走中（panic_drive）の car_thief が辿る経路を返す
 * @param ai - AI 運転者
 * @returns 経由点が 1 つ以上ある経路。暴走中の car_thief でなければ null
 */
function getActiveThiefRoute(
  ai: NonNullable<VehicleActor['aiDriver']>,
): ReadonlyArray<{ x: number; y: number }> | null {
  if (ai.role !== 'car_thief' || ai.state !== 'panic_drive') return null;
  const route = ai.thiefRoutePoints;
  return route && route.length > 0 ? route : null;
}

/** 複数の乗客が順に乗り込む間隔（秒） */
const PASSENGER_BOARD_INTERVAL_SEC = 0.3;
/** 矢印タイルで始めた旋回を続ける最長時間（秒）。回避などで中断した旋回を後から再開しないための期限 */
const TILE_TURN_MAX_SEC = 2.0;
/** この向きの差 [rad] 以下なら曲がり終えた（曲がる必要がない）とみなす */
const TILE_TURN_DONE_ANGLE = 0.25;
/** NPCバス停停車後の再停車クールダウン（秒） */
const NPC_BUS_STOP_COOLDOWN_SEC = 14.0;
/** NPCバス停での乗降停車時間（秒） */
const NPC_BUS_STOP_DWELL_SEC = 3.0;
/** NPCタクシーの停車周期（秒） */
const NPC_TAXI_STOP_INTERVAL_SEC = 16.0;
/** NPCタクシーの乗降停車時間（秒） */
const NPC_TAXI_STOP_DWELL_SEC = 2.2;
/** NPCタクシーが一度に運ぶ乗客の人数 */
const NPC_TAXI_MAX_PASSENGERS = 1;
/** バス停で乗る市民がいないときに乗せる乗客の人数 */
const NPC_BUS_REFILL_COUNT = 2;
/** 救急車・消防車が現場へ到達できない場合に、その場での展開か撤収へ切り替えるタイムアウト（秒） */
const EMERGENCY_RESPONSE_TIMEOUT_SEC = 25.0;
/** 時間切れのとき、その場で隊員を展開してよい現場までの距離 [m]（救命士が負傷者を探す範囲） */
const EMERGENCY_TIMEOUT_DEPLOY_DIST = 24.0;
/** 緊急車両が撤収開始後に視界外でデスポーン可能になる経過時間（秒） */
const EMERGENCY_LEAVING_TIMEOUT_SEC = 15.0;

/**
 * 路線バス・タクシーの乗客になれる市民か（ミッションの待ち客と、降りたばかりの乗客は除く）
 * @param ped - 歩行NPC
 * @returns 乗客になれるなら true
 */
function isBoardableCivilian(ped: NpcPedestrian): boolean {
  if (!ped.alive || ped.downed || ped.role !== 'civilian') return false;
  return !ped.boarding && !ped.missionOwnerId && !ped.noTaxiBoarding;
}

/**
 * NPC車両のAI走行ステート・車線ナビゲーション・緊急車両展開・特殊車両ギミックを担当するクラス
 */
export class TrafficDriving {
  /** NPCバス・タクシーごとの乗降再停車クールダウン（秒） */
  private readonly npcTransitCooldowns = new Map<string, number>();
  /** 救急車ごとの現場出動経過タイマー（秒） */
  private readonly emergencyResponseTimers = new WeakMap<VehicleActor, number>();
  /** 緊急車両ごとの撤収経過タイマー（秒） */
  private readonly leavingSceneTimers = new WeakMap<VehicleActor, number>();
  /**
   * AI運転制御を初期化する
   * @param world - ワールド状態
   * @param manager - NPC車両マネージャー
   * @param laneDriver - 車線走行コントローラ
   * @param caches - フレーム共有アクターキャッシュ
   * @param avoidance - 障害物回避制御
   */
  constructor(
    private readonly world: WorldState,
    private readonly manager: NpcVehicleManager,
    private readonly laneDriver: LaneDriver,
    private readonly caches: TrafficFrameCaches,
    private readonly avoidance: TrafficAvoidance,
  ) {}

  /**
   * 1台のNPC車両のAI操縦・状態更新を行う
   * @param v - 対象車両エンティティ
   * @param dt - 経過時間（秒）
   */
  updateNpcVehicle(v: VehicleActor, dt: number): void {
    if (!hasAiDriver(v)) return;
    const ai = v.aiDriver;
    ai.stateTimer = Math.max(0, ai.stateTimer - dt);
    ai.stopLineCooldown = Math.max(0, ai.stopLineCooldown - dt);

    if (this.shouldSkipNormalAiDrive(v, dt)) {
      return;
    }
    if (this.handleSpecialAiStates(v, dt)) {
      return;
    }
    if (ai.role === 'hansya' && ai.hansyaId && this.tryHansyaVehicleEngagement(v, ai.hansyaId)) {
      return;
    }
    if (v.jammedAccelerator) {
      this.applyJammedAccelerator(v);
      return;
    }
    if (ai.state === 'braking_stop' && this.updateBrakingStopVehicle(v, dt)) {
      return;
    }
    if (
      this.shouldYieldToNearbySiren(v, dt) ||
      this.driveOnExpressway(v, dt) ||
      this.updateNpcTransitServiceStop(v, dt)
    ) {
      return;
    }

    this.driveNpcVehicleForward(v, dt);
  }

  /**
   * 高速道路の上の車を車線に沿って走らせる（npc_vehicle_ai.md §7.7）
   * 高架の上は地上のタイルを見る従来の操舵・回避・客扱いができないため、止まるか車線に沿うかだけにする。
   * @param v - NPC車両
   * @param dt - 経過時間（秒）
   * @returns 高速道路の上の車として処理したなら true
   */
  private driveOnExpressway(v: AiDrivenVehicle, dt: number): boolean {
    if (!isOnExpressway(this.world, v)) return false;
    const ai = v.aiDriver;
    v.honking = false;
    ai.avoidanceMode = 'none';
    ai.laneFallbackTimer = 0;
    const stops = !ai.aggression && this.avoidance.hasActorAhead(v);
    if (stops || !this.laneDriver.drive(v, expresswaySpeed(this.world, v), dt)) applyBrakingStop(v, dt);
    return true;
  }

  /**
   * NPCのバス・タクシーがミッションと同様の乗降停車動作を行う。
   * バスはバス停付近で停車して複数人の乗降を行い、タクシーは一定間隔で停車して1人の乗降を行う。
   * @param v - NPC車両
   * @param dt - 経過時間（秒）
   * @returns 停車処理を開始したフレームなら true
   */
  private updateNpcTransitServiceStop(v: AiDrivenVehicle, dt: number): boolean {
    // 旅客運送車両クラス（TransitVehicle）はバスとタクシーだけ（vehicles.json の classKey: transit）
    if (!(v instanceof TransitVehicle)) {
      return false;
    }
    const prev = this.npcTransitCooldowns.get(v.id);
    if (prev === undefined) {
      this.npcTransitCooldowns.set(v.id, v.category === 'bus' ? 2.0 : NPC_TAXI_STOP_INTERVAL_SEC);
      return false;
    }
    const next = Math.max(0, prev - dt);
    this.npcTransitCooldowns.set(v.id, next);
    if (next > 0) return false;

    if (v.category === 'bus') {
      return this.tryTriggerNpcBusStop(v, dt);
    }
    return this.tryTriggerNpcTaxiStop(v, dt);
  }

  /**
   * NPCバスがバス停ゾーン付近に到達した際に停車・乗降処理を開始する。
   * @param v - NPCバス車両
   * @param dt - 経過時間（秒）
   * @returns 停車開始したなら true
   */
  private tryTriggerNpcBusStop(v: TransitVehicle & AiDrivenVehicle, dt: number): boolean {
    const atBusStop = this.world.map.facilityZones.some(
      (f) => f.kind === 'bus_stop' && vectorLength(f.x - v.x, f.y - v.y) <= f.radius + 4.0,
    );
    if (!atBusStop) return false;

    this.dropPassengers(v, Math.ceil(v.passengers.length * 0.5));
    if (this.boardNearbyCivilians(v, 3) === 0) this.refillPassengers(v, NPC_BUS_REFILL_COUNT);
    v.aiDriver.boardingDoorTimer = NPC_BUS_STOP_DWELL_SEC;
    this.npcTransitCooldowns.set(v.id, NPC_BUS_STOP_COOLDOWN_SEC);
    applyBrakingStop(v, dt);
    return true;
  }

  /**
   * NPCタクシーが一定間隔で停車し、空車なら乗車・乗車中なら降車を行う。
   * @param v - NPCタクシー車両
   * @param dt - 経過時間（秒）
   * @returns 停車開始したなら true
   */
  private tryTriggerNpcTaxiStop(v: TransitVehicle & AiDrivenVehicle, dt: number): boolean {
    if (v.passengers.length > 0) {
      this.dropPassengers(v, v.passengers.length);
    } else if (this.boardNearbyCivilians(v, NPC_TAXI_MAX_PASSENGERS, NPC_TAXI_MAX_PASSENGERS) === 0) {
      this.refillPassengers(v, NPC_TAXI_MAX_PASSENGERS, NPC_TAXI_MAX_PASSENGERS);
    }
    v.aiDriver.boardingDoorTimer = NPC_TAXI_STOP_DWELL_SEC;
    this.npcTransitCooldowns.set(v.id, NPC_TAXI_STOP_INTERVAL_SEC);
    applyBrakingStop(v, dt);
    return true;
  }

  /**
   * 乗客本人を、先に乗った人から順に歩道側（左）の扉から降ろす（降りた人は続けて乗らない）。
   * @param v - 対象車両
   * @param count - 降ろす人数
   */
  private dropPassengers(v: TransitVehicle, count: number): void {
    takePassengers(v, count).forEach((ped, i) => {
      ped.noTaxiBoarding = true;
      letPassengerOut(this.world, this.manager.pedestrians, v, ped, {
        side: -1,
        delaySec: i * PASSENGER_BOARD_INTERVAL_SEC,
      });
    });
  }

  /**
   * 乗る市民が近くにいないとき、乗客が乗っている状態を定員の範囲で作る。
   * @param v - 対象車両
   * @param count - 増やす人数
   * @param limit - 乗客の人数の上限（省略時は車両の定員）
   */
  private refillPassengers(v: TransitVehicle, count: number, limit?: number): void {
    const room = passengerRoomOf(v, this.manager.pedestrians, limit);
    for (let i = 0; i < Math.min(count, room); i++) {
      seatPassenger(v, createOccupant(v, this.manager.allocateSeq(), 'passenger'));
    }
  }

  /**
   * 付近の乗車可能な市民NPCを、定員を超えない範囲で車両へ乗せる。
   * @param v - 対象車両
   * @param maxBoard - 今回乗車させる最大人数
   * @param limit - 乗客の人数の上限（省略時は車両の定員）
   * @returns 実際に応答した市民NPC人数
   */
  private boardNearbyCivilians(v: TransitVehicle, maxBoard: number, limit?: number): number {
    const count = Math.min(maxBoard, passengerRoomOf(v, this.manager.pedestrians, limit));
    let boarded = 0;
    while (boarded < count) {
      const ped = this.findNearbyBoardableCivilian(v.x, v.y, 6.5);
      if (!ped) break;
      this.boardPassenger(ped, v, boarded * PASSENGER_BOARD_INTERVAL_SEC);
      boarded += 1;
    }
    return boarded;
  }

  /**
   * 車両炎上・衝突反作用・警察追跡中のため通常AI運転をスキップすべきか処理する
   * 概要: 炎上時の降車、衝突反作用中の慣性維持、警察追跡の委譲を判定する
   * 理由: 事前ガードをまとめて updateNpcVehicle の複雑度を下げるため
   * @param v - NPC車両
   * @param dt - 経過時間（秒）
   * @returns このフレームの更新を終了すべきなら true
   */
  private shouldSkipNormalAiDrive(v: AiDrivenVehicle, dt: number): boolean {
    const ai = v.aiDriver;
    if ((ai.boardingDoorTimer ?? 0) > 0) {
      ai.boardingDoorTimer = Math.max(0, (ai.boardingDoorTimer ?? 0) - dt);
      v.throttleActive = false;
      v.braking = true;
      v.vx *= 0.7;
      v.vy *= 0.7;
      return true;
    }
    if (isVehicleBurningOut(v)) {
      // 耐久度 0 で炎上した車両は操作できない。運転手は逃げ出す（visual_update_daytime_tokyo_spec §8.4）
      if (!ai.stayInCar) this.manager.pedManager.ejectDriverAsPedestrian(v, 'flee', null);
      v.throttleActive = false;
      v.braking = false;
      return true;
    }
    if (v.isBurning && !ai.stayInCar) {
      this.manager.pedManager.ejectDriverAsPedestrian(v, 'flee', null);
      return true;
    }
    if ((v.collisionRecoilTimer ?? 0) > 0 && ai.avoidanceMode !== 'reverse') {
      v.throttleActive = false;
      v.braking = false;
      return true;
    }
    return Boolean(v.isPoliceNpc && v.policeTargetId);
  }

  /**
   * 緊急車両の現場撤収・緊急出動状態を処理する
   * 概要: leaving_scene または responding_emergency 状態の場合に専用移動・展開を行う
   * 理由: 緊急車両の状態分岐を分離し updateNpcVehicle の複雑度を下げるため
   * @param v - NPC車両
   * @param dt - 経過時間（秒）
   * @returns 専用状態として処理完了した場合は true
   */
  private handleSpecialAiStates(v: AiDrivenVehicle, dt: number): boolean {
    const ai = v.aiDriver;
    if (ai.state === 'leaving_scene') {
      this.updateLeavingSceneVehicle(v, dt);
      return true;
    }
    if (ai.state === 'responding_emergency' && ai.targetX !== undefined && ai.targetY !== undefined) {
      return this.updateRespondingEmergencyVehicle(v, dt);
    }
    return false;
  }

  /**
   * 撤収中の緊急車両がマップ端・離脱距離・視界外タイムアウトによりデスポーンすべきか判定する
   * @param v - 緊急車両
   * @param minDist - 最寄り生存プレイヤーまでの距離
   * @param dt - 経過時間（秒）
   * @returns デスポーンすべきなら true
   */
  private shouldDespawnLeavingVehicle(v: VehicleActor, minDist: number, dt: number): boolean {
    const mapMaxX = this.world.map.width * this.world.map.tileSize;
    const mapMaxY = this.world.map.height * this.world.map.tileSize;
    const nearMapEdge = v.x < 4 || v.y < 4 || v.x > mapMaxX - 4 || v.y > mapMaxY - 4;
    const leaveElapsed = (this.leavingSceneTimers.get(v) ?? 0) + dt;
    this.leavingSceneTimers.set(v, leaveElapsed);
    const timedOutOffscreen =
      leaveElapsed >= EMERGENCY_LEAVING_TIMEOUT_SEC && this.world.isOutsideAllPlayersVisibility(v.x, v.y);
    return minDist > EMERGENCY_OFFSCREEN_DESPAWN_DIST || nearMapEdge || timedOutOffscreen;
  }

  /**
   * 現場対応を完了して撤収中の緊急車両を更新する
   * 概要: 生存プレイヤーから離れる方向へ走行し、十分遠ざかるかマップ端でデスポーンする
   * 理由: 撤収ループと移動処理を分離し複雑度を下げるため
   * @param v - 緊急車両
   * @param dt - 経過時間（秒）
   */
  private updateLeavingSceneVehicle(v: VehicleActor, dt: number): void {
    v.sirenActive = false;
    v.braking = false;
    const nearestPlayer = nearestPopulationAnchor(this.world, v.x, v.y);
    if (!nearestPlayer) {
      this.world.vehicles.delete(v.id);
      return;
    }
    if (this.shouldDespawnLeavingVehicle(v, Math.hypot(nearestPlayer.x - v.x, nearestPlayer.y - v.y), dt)) {
      this.leavingSceneTimers.delete(v);
      this.world.vehicles.delete(v.id);
      return;
    }
    this.steerLeavingSceneVehicle(v, nearestPlayer, dt);
  }

  /**
   * 撤収中の緊急車両を前方回避・車線優先で離脱走行させる
   * @param v - 緊急車両
   * @param nearestPlayer - 最寄りの生存プレイヤー（または観測点）
   * @param dt - 経過時間（秒）
   */
  private steerLeavingSceneVehicle(v: VehicleActor, nearestPlayer: WorldObserver, dt: number): void {
    if (v.category === 'ambulance' && this.avoidance.hasActorAhead(v)) {
      applyBrakingStop(v, dt);
      return;
    }
    const leaveSpeed = getEffectiveMaxSpeed(v) * 0.85;
    if (this.world.laneNetwork && v.aiDriver && !v.aiDriver.aggression && this.laneDriver.drive(v, leaveSpeed, dt)) {
      return;
    }
    const awayAngle = Math.atan2(v.y - nearestPlayer.y, v.x - nearestPlayer.x);
    if (!this.avoidance.tryObstacleAvoidance(v, dt, leaveSpeed, null, false)) {
      steerTowards(v, awayAngle, leaveSpeed, dt);
    }
  }

  /**
   * 救急車・消防車の現場出動経過時間を進め、タイムアウト超過か判定する
   * @param v - 緊急車両
   * @param dt - 経過時間（秒）
   * @returns タイムアウト超過なら true
   */
  private tickEmergencyResponseTimeout(v: VehicleActor, dt: number): boolean {
    const elapsed = (this.emergencyResponseTimers.get(v) ?? 0) + dt;
    this.emergencyResponseTimers.set(v, elapsed);
    return elapsed >= EMERGENCY_RESPONSE_TIMEOUT_SEC;
  }

  /**
   * 緊急現場へ急行中の救急車・消防車を更新する
   * 概要: 現場付近への減速接近・隊員展開・全員帰還後の撤収遷移を処理する
   * 理由: 緊急出動の接近・展開処理を分離し複雑度を下げるため
   * @param v - 緊急車両
   * @param dt - 経過時間（秒）
   * @returns 車両を停止または徐行制御した場合は true
   */
  private updateRespondingEmergencyVehicle(v: AiDrivenVehicle, dt: number): boolean {
    const ai = v.aiDriver;
    const distToTarget = Math.hypot((ai.targetX ?? v.x) - v.x, (ai.targetY ?? v.y) - v.y);
    const stopDist = v.category === 'ambulance' ? AMBULANCE_STOP_DISTANCE : 5.5;
    let shouldDeployHere = distToTarget < stopDist || ai.crewDeployed;

    if (!shouldDeployHere && this.tickEmergencyResponseTimeout(v, dt)) {
      if (distToTarget > EMERGENCY_TIMEOUT_DEPLOY_DIST) {
        this.beginLeavingScene(v, ai);
        return true;
      }
      shouldDeployHere = true;
    }

    if (!shouldDeployHere && v.category === 'ambulance') {
      const approachResult = this.handleAmbulanceSlowApproach(v, distToTarget, stopDist, dt);
      if (approachResult === 'slowing') return true;
      shouldDeployHere = approachResult === 'deploy';
    }

    if (!shouldDeployHere) return false;

    this.deployOrLeaveEmergencyScene(v, ai, dt);
    return true;
  }

  /**
   * 現場へ到着した緊急車両の隊員展開および任務完了後の撤収遷移を行う
   * @param v - 緊急車両
   * @param ai - AIドライバー状態
   * @param dt - 経過時間（秒）
   */
  private deployOrLeaveEmergencyScene(v: VehicleActor, ai: NonNullable<VehicleActor['aiDriver']>, dt: number): void {
    v.braking = true;
    v.vx *= Math.max(0, 1 - 12 * dt);
    v.vy *= Math.max(0, 1 - 12 * dt);
    if (!ai.crewDeployed) {
      this.emergencyResponseTimers.delete(v);
      ai.crewDeployed = true;
      this.deployEmergencyVehicleCrew(v);
      return;
    }

    const hasDeployedCrew = this.manager.pedestrians.some(
      (ped) => ped.alive && ped.sourceVehicleId === v.id && (ped.role === 'paramedic' || ped.role === 'firefighter'),
    );
    if (!hasDeployedCrew) this.beginLeavingScene(v, ai);
  }

  /**
   * 緊急車両を現場からの撤収へ移す
   * @param v - 緊急車両
   * @param ai - AIドライバー状態
   */
  private beginLeavingScene(v: VehicleActor, ai: NonNullable<VehicleActor['aiDriver']>): void {
    this.emergencyResponseTimers.delete(v);
    this.leavingSceneTimers.set(v, 0);
    ai.state = 'leaving_scene';
    ai.aggression = false;
    ai.missionOrder = null;
    v.sirenActive = false;
    v.braking = false;
  }

  /**
   * 救急車が現場へ近接した際の減速接近および停止不能時の展開判定を行う
   * 概要: 減速接近範囲内で経路遮蔽またはタイムアウト時は即展開、そうでなければ徐行する
   * 理由: 救急車固有の接近ロジックを分離し updateRespondingEmergencyVehicle の複雑度を下げるため
   * @param v - 救急車車両
   * @param distToTarget - 現場までの距離
   * @param stopDist - 停止距離
   * @param dt - 経過時間（秒）
   * @returns 判定結果 ('none' | 'slowing' | 'deploy')
   */
  private handleAmbulanceSlowApproach(
    v: VehicleActor,
    distToTarget: number,
    stopDist: number,
    dt: number,
  ): 'none' | 'slowing' | 'deploy' {
    const ai = v.aiDriver;
    if (!ai || ai.targetX === undefined || ai.targetY === undefined) return 'none';
    if (distToTarget >= AMBULANCE_APPROACH_SLOW_DISTANCE + 3.5 && (ai.emergencyApproachTimer ?? 0) <= 0) {
      return 'none';
    }
    ai.emergencyApproachTimer = (ai.emergencyApproachTimer ?? 0) + dt;
    const targetAngle = Math.atan2(ai.targetY - v.y, ai.targetX - v.x);
    const blockedToTarget = this.avoidance.isPathBlocked(v, targetAngle, 3.6, null).blocked;
    if ((distToTarget < AMBULANCE_APPROACH_SLOW_DISTANCE && blockedToTarget) || ai.emergencyApproachTimer >= 1.8) {
      return 'deploy';
    }
    if (distToTarget < AMBULANCE_APPROACH_SLOW_DISTANCE) {
      const slowSpeed = Math.max(2.0, Math.min(8.0, (distToTarget - stopDist) * 1.5 + 2.0));
      steerTowards(v, targetAngle, slowSpeed, dt);
      v.braking = true;
      return 'slowing';
    }
    return 'none';
  }

  /**
   * 到着した救急車・消防車から救命士または消防士を2名展開する
   * 概要: 車両左右側面に2名の緊急隊員歩行NPCをスポーンする
   * 理由: 隊員スポーンループを分離し複雑度を下げるため
   * @param v - 緊急車両
   */
  private deployEmergencyVehicleCrew(v: VehicleActor): void {
    const ai = v.aiDriver;
    if (!ai) return;
    if (v.category === 'ambulance') {
      this.spawnEmergencyCrewPair(v, 'paramedic', 'reviving', PARAMEDIC_REVIVE_INTERVAL_SEC, ai.targetX, ai.targetY);
      return;
    }
    if (v.category === 'firetruck') {
      this.spawnEmergencyCrewPair(v, 'firefighter', 'firefighting', FIREFIGHTER_SCENE_STAY_SEC);
    }
  }

  /**
   * 緊急車両の左右側面から2名の緊急隊員歩行NPCをスポーンする
   * 概要: 救急隊員または消防士を車両両側2.0m地点に配置し初期状態とタイマーを設定する
   * 理由: 救急・消防の重複スポーンループを共通化し deployEmergencyVehicleCrew の複雑度を下げるため
   * @param v - 緊急車両
   * @param role - 隊員ロール
   * @param state - 初期AI状態
   * @param timer - 初期タイマー値
   * @param targetX - 現場目標X座標（任意）
   * @param targetY - 現場目標Y座標（任意）
   */
  /**
   * 緊急隊員を車両周囲の壁・建物と重ならない安全座標へ展開する位置を解決する
   * @param v - 緊急車両
   * @param preferredOffset - 優先する車両相対角度（ラジアン）
   * @returns 安全な展開座標
   */
  private resolveSafeCrewSpawnPoint(v: VehicleActor, preferredOffset: number): { x: number; y: number } {
    const offsets = [
      preferredOffset,
      -preferredOffset,
      Math.PI,
      0,
      preferredOffset * 0.5,
      -preferredOffset * 0.5,
      Math.PI - preferredOffset * 0.5,
      Math.PI + preferredOffset * 0.5,
    ];
    for (const radius of [2.0, 3.0]) {
      for (const off of offsets) {
        const x = v.x + Math.cos(v.angle + off) * radius;
        const y = v.y + Math.sin(v.angle + off) * radius;
        if (!this.world.isPointBlocked(x, y, 0.45, v.z)) {
          return { x, y };
        }
      }
    }
    return { x: v.x + Math.cos(v.angle + preferredOffset) * 2.0, y: v.y + Math.sin(v.angle + preferredOffset) * 2.0 };
  }

  /**
   * 緊急車両の左右側面から2名の緊急隊員歩行NPCをスポーンする
   * @param v - 緊急車両
   * @param role - 隊員ロール
   * @param state - 初期AI状態
   * @param timer - 初期タイマー値
   * @param targetX - 現場目標X座標（任意）
   * @param targetY - 現場目標Y座標（任意）
   */
  private spawnEmergencyCrewPair(
    v: VehicleActor,
    role: 'paramedic' | 'firefighter',
    state: 'reviving' | 'firefighting',
    timer: number,
    targetX?: number,
    targetY?: number,
  ): void {
    v.doorTimer = Math.max(v.doorTimer, 0.4);
    for (const sideOffset of [Math.PI / 2, -Math.PI / 2]) {
      const pos = this.resolveSafeCrewSpawnPoint(v, sideOffset);
      const ped = deployCrewMember(this.world, this.manager, v, role, pos);
      ped.state = state;
      ped.timer = timer;
      beginExit(this.world, ped, v, { side: sideOffset > 0 ? 1 : -1, hurried: true });
      // 生成直後の歩行者は目標を持たないため、現場の指定が無ければ未設定のままになる
      ped.targetX = targetX;
      ped.targetY = targetY;
    }
  }

  /**
   * 反社勢車両が敵対プレイヤーを検知した際の停車・降車交戦を処理する
   * 概要: 18m以内の敵対プレイヤーを発見すると停車して友好度に応じた武器で降車交戦する
   * 理由: 反社勢交戦判定を分離しネスト三項演算子を排除するため
   * @param v - 反社勢車両
   * @param hansyaId - 勢力ID
   * @returns 降車交戦を開始した場合は true
   */
  private tryHansyaVehicleEngagement(v: VehicleActor, hansyaId: string): boolean {
    const gz = this.world.map.hansyaZones.find((g) => g.id === hansyaId);
    if (!gz) return false;
    for (const p of this.world.players.values()) {
      if (!p.alive) continue;
      const respect = this.manager.getRespect(p.id, gz.id);
      if (respect < -20 && Math.hypot(p.x - v.x, p.y - v.y) < 18) {
        const weaponId = this.resolveHansyaWeaponByRespect(respect, gz.weapons);
        v.braking = true;
        v.vx = 0;
        v.vy = 0;
        const gm = this.manager.pedManager.ejectDriverAsPedestrian(v, 'combat', p.id);
        if (gm) {
          gm.weaponId = weaponId;
          gm.hansyaId = gz.id;
        }
        return true;
      }
    }
    return false;
  }

  /**
   * プレイヤーへの友好度に応じた反社勢使用武器を決定する
   * 概要: 友好度 -75以下で hate、-45以下で angry、それ以外で basic 武器を返す
   * 理由: ネスト三項演算子を排除し武器選択基準を明確にするため
   * @param respect - 友好度
   * @param weapons - ゾーン武器設定
   * @param weapons.basic - 通常時の武器ID
   * @param weapons.angry - 敵対時の武器ID
   * @param weapons.hate - 憎悪時の武器ID
   * @returns 武器ID
   */
  private resolveHansyaWeaponByRespect(
    respect: number,
    weapons: { basic: WeaponId; angry: WeaponId; hate: WeaponId },
  ): WeaponId {
    if (respect <= -75) return weapons.hate;
    if (respect <= -45) return weapons.angry;
    return weapons.basic;
  }

  /**
   * アクセル全開固定状態の車両を最高速度で直進させる
   * 概要: jammedAccelerator フラグ有効時の速度・スロットル設定を行う
   * 理由: 固定加速処理を分離し updateNpcVehicle を簡潔にするため
   * @param v - NPC車両
   */
  private applyJammedAccelerator(v: VehicleActor): void {
    const spd = getEffectiveMaxSpeed(v);
    v.vx = Math.cos(v.angle) * spd;
    v.vy = Math.sin(v.angle) * spd;
    v.braking = false;
    v.throttleActive = true;
  }

  /**
   * 緊急停止状態 (braking_stop) 車両の停止減速および警察車両の巡回復帰を更新する
   * 概要: 降車隊員が全滅した警察車は巡回へ戻り、それ以外は急制動で停止する
   * 理由: 停止状態処理を分離し updateNpcVehicle の複雑度を下げるため
   * @param v - NPC車両
   * @param dt - 経過時間（秒）
   * @returns 停止状態を維持した場合は true
   */
  private updateBrakingStopVehicle(v: AiDrivenVehicle, dt: number): boolean {
    const ai = v.aiDriver;
    if (v.isPoliceNpc && !v.isRoadblock && ai.crewDeployed && !v.policeTargetId) {
      const remainingDeployed = this.manager.pedestrians.some(
        (ped) =>
          ped.alive &&
          ped.sourceVehicleId === v.id &&
          (ped.role === 'cop' || ped.role === 'swat_trooper' || ped.role === 'agent'),
      );
      if (!remainingDeployed) {
        ai.crewDeployed = false;
        ai.state = 'patrol';
        ai.targetEntityId = null;
        v.sirenActive = false;
        v.braking = false;
        return false;
      }
    }
    v.braking = true;
    v.vx *= Math.max(0, 1 - 12 * dt);
    v.vy *= Math.max(0, 1 - 12 * dt);
    if (Math.hypot(v.vx, v.vy) < 0.3) {
      v.vx = 0;
      v.vy = 0;
    }
    return true;
  }

  /**
   * 通常NPC車両が近隣のサイレン車両に道を譲るべきか判定・減速する
   * 概要: 18m以内にサイレン鳴動中の車両がいれば yielding_to_siren へ遷移して減速停止する
   * 理由: サイレン譲り処理を分離し updateNpcVehicle の複雑度を下げるため
   * @param v - NPC車両
   * @param dt - 経過時間（秒）
   * @returns 減速待機した場合は true
   */
  private shouldYieldToNearbySiren(v: VehicleActor, dt: number): boolean {
    const ai = v.aiDriver;
    if (!ai || ai.aggression || v.category === 'ambulance' || v.category === 'firetruck' || v.isPoliceNpc) {
      return false;
    }
    let sirenNear = false;
    const sirens = this.caches.frameCachesReady ? this.caches.sirenVehiclesBuf : this.world.vehicles.values();
    for (const other of sirens) {
      if (other.id === v.id || other.exploded || !other.sirenActive) continue;
      const dx = other.x - v.x;
      const dy = other.y - v.y;
      if (dx * dx + dy * dy < 324 && !isOtherLevel(v.z, other.z)) {
        sirenNear = true;
        break;
      }
    }
    if (sirenNear) {
      ai.state = 'yielding_to_siren';
      v.braking = true;
      v.vx *= Math.max(0, 1 - 5 * dt);
      v.vy *= Math.max(0, 1 - 5 * dt);
      return true;
    }
    if (ai.state === 'yielding_to_siren') {
      ai.state = 'patrol';
    }
    return false;
  }

  /**
   * 障害物回避・道路復帰・ミッション目標追従・通常道路走行を実行する
   * 概要: 前方アクター停止、障害物回避、道路復帰、ミッション追従、道路矢印巡回の順に制御する
   * 理由: 通常走行パイプラインを分離し updateNpcVehicle の複雑度を下げるため
   * @param v - NPC車両
   * @param dt - 経過時間（秒）
   */
  /**
   * 障害物回避および道路アライメント・矢印巡回操舵を実行する
   * @param v - NPC車両
   * @param maxSpd - 実効最大速度
   * @param dt - 経過時間（秒）
   * @returns いずれかの操舵制御で処理完了した場合は true
   */
  private driveFallbackSteer(v: AiDrivenVehicle, maxSpd: number, dt: number): boolean {
    const ai = v.aiDriver;
    if (this.checkCarThiefGoalReached(v)) {
      return false;
    }
    const excludeVehicleId = this.resolveExcludeVehicleId(ai.targetEntityId);
    if (this.avoidance.tryObstacleAvoidance(v, dt, maxSpd, excludeVehicleId, !ai.aggression)) {
      return true;
    }
    if (ai.state === 'blocked_honking') {
      ai.state = 'patrol';
    }
    if (this.tryDriveCarThiefRoute(v, maxSpd, dt)) {
      return true;
    }
    return this.tryRoadAlignmentOrMissionSteer(v, maxSpd, dt) || this.followRoadTrafficNavigation(v, maxSpd, dt);
  }

  /**
   * car_thief 暴走車両が経路のゴールへ到達したか判定し、到達時は通常走行へ戻す
   * @param v NPC 車両
   * @returns ゴールに到達して暴走を解除した場合は true
   */
  private checkCarThiefGoalReached(v: AiDrivenVehicle): boolean {
    const ai = v.aiDriver;
    const route = getActiveThiefRoute(ai);
    if (!route) return false;
    let idx = ai.thiefRouteIndex ?? 0;
    while (idx < route.length && Math.hypot(route[idx].x - v.x, route[idx].y - v.y) < 6.0) {
      idx++;
    }
    ai.thiefRouteIndex = idx;
    if (idx >= route.length) {
      ai.state = 'patrol';
      ai.role = 'civilian';
      ai.aggression = false;
      ai.isAggressivePersonality = false;
      ai.thiefRoutePoints = undefined;
      ai.thiefRouteIndex = undefined;
      ai.roadAlignTimer = 1.5;
      return true;
    }
    return false;
  }

  /**
   * car_thief 暴走車両をグラフ経路の次ウェイポイントへ操舵する
   * @param v NPC 車両
   * @param maxSpd 最大速度
   * @param dt 経過時間（秒）
   * @returns 経路操舵を行った場合は true
   */
  private tryDriveCarThiefRoute(v: AiDrivenVehicle, maxSpd: number, dt: number): boolean {
    const ai = v.aiDriver;
    const route = getActiveThiefRoute(ai);
    if (!route) return false;
    const idx = ai.thiefRouteIndex ?? 0;
    if (idx >= route.length) return false;
    const wp = route[idx];
    steerTowards(v, Math.atan2(wp.y - v.y, wp.x - v.x), maxSpd, dt);
    return true;
  }

  /**
   * NPC車両の通常前進走行を制御する
   * 追跡中のパトカーは shouldSkipNormalAiDrive で警察 AI に任せて除外済みのため、ここには来ない
   * @param v - NPC車両
   * @param dt - 経過時間（秒）
   */
  private driveNpcVehicleForward(v: AiDrivenVehicle, dt: number): void {
    const ai = v.aiDriver;
    v.honking = false;
    const maxSpd = getEffectiveMaxSpeed(v);

    if ((!ai.aggression || v.category === 'ambulance') && this.avoidance.hasActorAhead(v)) {
      applyBrakingStop(v, dt);
      return;
    }
    ai.laneFallbackTimer = Math.max(0, (ai.laneFallbackTimer ?? 0) - dt);
    // v3 マップの通常走行は車線に沿う（左側通行。npc_vehicle_ai_spec.md §7）
    if (this.canDriveOnLane(v) && this.laneDriver.drive(v, maxSpd, dt)) {
      if (ai.state === 'blocked_honking') ai.state = 'patrol';
      return;
    }
    if (this.driveFallbackSteer(v, maxSpd, dt)) {
      return;
    }

    v.braking = false;
    v.throttleActive = true;
    v.vx = Math.cos(v.angle) * maxSpd;
    v.vy = Math.sin(v.angle) * maxSpd;
  }

  /**
   * 車線走行の対象か（v3 マップの通常巡回のみ。攻撃的運転・追跡・命令・回避・道路復帰中は従来の操舵）
   * @param v - NPC車両
   * @returns 車線に沿って走らせるなら true
   */
  private canDriveOnLane(v: VehicleActor): boolean {
    const ai = v.aiDriver;
    if (!this.world.laneNetwork || !ai || v.jammedAccelerator) return false;
    if (v.isPoliceNpc && v.policeTargetId) return false;
    if ((ai.roadAlignTimer ?? 0) > 0 || (ai.avoidanceMode ?? 'none') !== 'none') return false;
    if ((ai.laneFallbackTimer ?? 0) > 0) return false;
    if ((v.category === 'ambulance' || v.category === 'firetruck') && ai.state === 'responding_emergency') {
      const dist = Math.hypot((ai.targetX ?? v.x) - v.x, (ai.targetY ?? v.y) - v.y);
      return dist > 18.0;
    }
    if (ai.aggression) return false;
    return !ai.missionOrder && (ai.state === 'patrol' || ai.state === 'blocked_honking');
  }

  /**
   * 道路復帰タイマー消化またはミッション命令に基づく操舵を試行する
   * 概要: 道路復帰中なら最寄り道路へ向け、そうでなければミッション命令操舵を実行する
   * 理由: 後半分岐をまとめて driveNpcVehicleForward の複雑度を下げるため
   * @param v - NPC車両
   * @param maxSpd - 最大速度
   * @param dt - 経過時間（秒）
   * @returns 操舵を完了した場合は true
   */
  private tryRoadAlignmentOrMissionSteer(v: AiDrivenVehicle, maxSpd: number, dt: number): boolean {
    const ai = v.aiDriver;
    if ((ai.roadAlignTimer ?? 0) > 0) {
      ai.roadAlignTimer = Math.max(0, (ai.roadAlignTimer ?? 0) - dt);
      if (this.avoidance.alignVehicleToNearestRoad(v, dt, maxSpd)) {
        return true;
      }
    }
    return this.trySteerByMissionOrder(v, maxSpd, dt);
  }

  /**
   * 追跡ターゲットIDから障害物回避で除外すべき車両IDを解決する
   * 概要: ターゲットが車両IDならそのまま、プレイヤーIDなら搭乗車両IDを返す
   * 理由: ネスト三項演算子を排除し対象解決を明確にするため
   * @param targetEntityId - ターゲットエンティティID
   * @returns 除外する車両ID（なければ null）
   */
  private resolveExcludeVehicleId(targetEntityId: string | null | undefined): string | null {
    if (!targetEntityId) return null;
    if (this.world.vehicles.has(targetEntityId)) return targetEntityId;
    return this.world.players.get(targetEntityId)?.vehicleId ?? null;
  }

  /**
   * ミッション命令 (goto_area / follow_car / pursuing) に基づく操舵を試行する
   * 概要: 目標座標や追跡エンティティが指定されている場合に該当方向へ操舵する
   * 理由: ミッション移動分岐を分離し複雑度を下げるため
   * @param v - NPC車両
   * @param maxSpd - 最大速度
   * @param dt - 経過時間（秒）
   * @returns ミッション操舵を実行した場合は true
   */
  private trySteerByMissionOrder(v: AiDrivenVehicle, maxSpd: number, dt: number): boolean {
    const ai = v.aiDriver;
    if (ai.missionOrder === 'goto_area' && ai.targetX !== undefined && ai.targetY !== undefined) {
      const dx = ai.targetX - v.x;
      const dy = ai.targetY - v.y;
      if (Math.hypot(dx, dy) < 4.0) {
        v.braking = true;
        v.vx *= 0.5;
        v.vy *= 0.5;
        return true;
      }
      steerTowards(v, Math.atan2(dy, dx), maxSpd, dt);
      return true;
    }

    if ((ai.missionOrder === 'follow_car' || ai.state === 'pursuing') && ai.targetEntityId) {
      const targetCar = this.world.vehicles.get(ai.targetEntityId);
      const targetPlayer = this.world.players.get(ai.targetEntityId);
      const tx = targetCar?.x ?? targetPlayer?.x;
      const ty = targetCar?.y ?? targetPlayer?.y;
      if (tx !== undefined && ty !== undefined) {
        steerTowards(v, Math.atan2(ty - v.y, tx - v.x), maxSpd, dt);
        return true;
      }
    }
    return false;
  }

  /**
   * 道路矢印・信号・停止線・車線維持に基づく通常巡回ナビゲーションを実行する
   * 概要: 信号停止、左車線合流、交差点分岐、歩道・トンネル回避、車線中心補正を行う
   * 理由: 道路追従ロジックを分離し複雑度を下げるため
   * @param v - NPC車両
   * @param maxSpd - 最大速度
   * @param dt - 経過時間（秒）
   * @returns 停止または操舵を完了した場合は true
   */
  private followRoadTrafficNavigation(v: AiDrivenVehicle, maxSpd: number, dt: number): boolean {
    const map = this.world.map;
    const ai = v.aiDriver;
    const tx = Math.floor(v.x / map.tileSize);
    const ty = Math.floor(v.y / map.tileSize);
    if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return false;

    if (this.continueTileTurn(v, maxSpd, dt)) return true;

    const idx = ty * map.width + tx;
    const tileKey = `${tx},${ty}`;
    const stopHandled = ai.stopLineCooldown > 0 || ai.lastTileKey === tileKey;

    if (shouldStopAtSignalOrStopLine(map, v.x, v.y, v.angle, this.world.elapsedSec, ai.aggression, stopHandled)) {
      if (map.stopLines[idx] > 0 && ai.stopLineCooldown <= 0 && ai.lastTileKey !== tileKey) {
        ai.stopLineCooldown = 0.8;
        ai.lastTileKey = tileKey;
      }
      v.braking = true;
      v.vx *= Math.max(0, 1 - 6 * dt);
      v.vy *= Math.max(0, 1 - 6 * dt);
      return true;
    }

    const arrow = map.roadArrows[idx];
    const tileCenterX = (tx + 0.5) * map.tileSize;
    const tileCenterY = (ty + 0.5) * map.tileSize;
    const laneInfo = getSameDirectionLaneInfo(map, v.x, v.y, v.angle);

    if (this.tryMergeToLeftLane(v, laneInfo, arrow, idx, maxSpd, dt)) {
      return true;
    }
    if (this.tryTurnAtRoadArrowTile(v, arrow, tx, ty, tileKey, tileCenterX, tileCenterY, maxSpd, dt)) {
      return true;
    }
    return this.avoidRoadsideOrAlignLane(v, laneInfo, tileCenterX, tileCenterY, maxSpd, dt);
  }

  /**
   * 矢印タイルで始めた旋回を、曲がり切るまで前輪の操舵で続ける
   * @param v - NPC車両
   * @param maxSpd - 最大速度
   * @param dt - 経過時間（秒）
   * @returns 旋回を続けた場合は true（曲がり終えた・期限切れ・旋回中でなければ false）
   */
  private continueTileTurn(v: AiDrivenVehicle, maxSpd: number, dt: number): boolean {
    const turn = v.aiDriver.tileTurn;
    if (!turn) return false;
    const done = Math.abs(angleDiff(turn.angle, v.angle)) <= TILE_TURN_DONE_ANGLE;
    if (done || this.world.elapsedSec > turn.until) {
      v.aiDriver.tileTurn = undefined;
      return false;
    }
    steerTowards(v, turn.angle, maxSpd, dt);
    return true;
  }

  /**
   * 左側通行維持・最左車線への合流操舵を試行する
   * 概要: 同方向車線から外れている場合、または通常運転でより左側の空き車線がある場合に車線変更する
   * 理由: 車線合流判定を分離し複雑度を下げるため
   * @param v - NPC車両
   * @param laneInfo - 同方向車線情報
   * @param arrow - 道路矢印ビットマスク
   * @param idx - タイル配列インデックス
   * @param maxSpd - 最大速度
   * @param dt - 経過時間（秒）
   * @returns 合流操舵を行った場合は true
   */
  private tryMergeToLeftLane(
    v: AiDrivenVehicle,
    laneInfo: ReturnType<typeof getSameDirectionLaneInfo>,
    arrow: number,
    idx: number,
    maxSpd: number,
    dt: number,
  ): boolean {
    if (!laneInfo.hasLeftLane || !laneInfo.leftLaneCenter) return false;
    const ai = v.aiDriver;
    const isSingleArrowTile = arrow > 0 && (arrow & (arrow - 1)) === 0;
    const shouldPreferLeftmost =
      !ai.aggression &&
      isSingleArrowTile &&
      this.world.map.crosswalks[idx] === 0 &&
      (ai.avoidanceMode ?? 'none') === 'none' &&
      laneInfo.laneIndexFromLeft > 0 &&
      this.avoidance.isLaneClearForMerge(v, laneInfo.leftLaneCenter, v.angle);

    if (!laneInfo.onSameDirectionLane || shouldPreferLeftmost) {
      const fwdX = -laneInfo.leftDy;
      const fwdY = laneInfo.leftDx;
      const targetX = laneInfo.leftLaneCenter.x + fwdX * this.world.map.tileSize * 1.2;
      const targetY = laneInfo.leftLaneCenter.y + fwdY * this.world.map.tileSize * 1.2;
      steerTowards(v, Math.atan2(targetY - v.y, targetX - v.x), maxSpd, dt, 1.5, false);
      return true;
    }
    return false;
  }

  /**
   * 道路矢印タイル進入時の進行方向選択・旋回を実行する
   * 概要: タイル進入時に矢印マスクから次の方向角を決定し、必要なら旋回を始める（続きは continueTileTurn）
   * 理由: 交差点分岐処理を分離し複雑度を下げるため
   * @param v - NPC車両
   * @param arrow - 道路矢印ビットマスク
   * @param tx - タイルX
   * @param ty - タイルY
   * @param tileKey - タイルキー文字列
   * @param tileCenterX - タイル中心X
   * @param tileCenterY - タイル中心Y
   * @param maxSpd - 最大速度
   * @param dt - 経過時間（秒）
   * @returns 旋回を実行してフレーム終了する場合は true
   */
  private tryTurnAtRoadArrowTile(
    v: VehicleActor,
    arrow: number,
    tx: number,
    ty: number,
    tileKey: string,
    tileCenterX: number,
    tileCenterY: number,
    maxSpd: number,
    dt: number,
  ): boolean {
    const ai = v.aiDriver;
    if (!ai || ai.lastTileKey === tileKey) return false;

    // 矢印の無いタイル（0）は現在角が返るため曲がらず、処理済みにするだけになる
    const tl = findTrafficLightAt(this.world.map, v.x, v.y);
    const rand = ((this.manager.peekSeq() * 37 + tx * 13 + ty * 7) % 100) / 100;
    const nextAngle = chooseNextDirectionAngle(arrow, v.angle, tl !== null, rand);
    const isTurn = Math.abs(angleDiff(nextAngle, v.angle)) > TILE_TURN_DONE_ANGLE;
    const fwdDotCenter = (v.x - tileCenterX) * Math.cos(v.angle) + (v.y - tileCenterY) * Math.sin(v.angle);
    if (isTurn && fwdDotCenter < -0.15) return false;

    ai.lastTileKey = tileKey;
    if (!isTurn) return false;
    ai.tileTurn = { angle: nextAngle, until: this.world.elapsedSec + TILE_TURN_MAX_SEC };
    steerTowards(v, nextAngle, maxSpd, dt);
    return true;
  }

  /**
   * 前方の歩道・トンネル回避または現在車線中心への横ズレ補正を行う
   * 概要: 歩道やトンネルブロッカーが前方にあれば旋回し、そうでなければ車線中心へ補正する
   * 理由: 路肩回避と車線維持を分離し複雑度を下げるため
   * @param v - NPC車両
   * @param laneInfo - 同方向車線情報
   * @param tileCenterX - タイル中心X
   * @param tileCenterY - タイル中心Y
   * @param maxSpd - 最大速度
   * @param dt - 経過時間（秒）
   * @returns 車線中心補正の操舵を行った場合は true
   */
  private avoidRoadsideOrAlignLane(
    v: AiDrivenVehicle,
    laneInfo: ReturnType<typeof getSameDirectionLaneInfo>,
    tileCenterX: number,
    tileCenterY: number,
    maxSpd: number,
    dt: number,
  ): boolean {
    const map = this.world.map;
    const ai = v.aiDriver;
    const lookX = v.x + Math.cos(v.angle) * map.tileSize * 0.8;
    const lookY = v.y + Math.sin(v.angle) * map.tileSize * 0.8;
    if (
      shouldAvoidSidewalk(map, lookX, lookY, ai.aggression) ||
      isTunnelBlockedForVehicle(map, lookX, lookY, v.category)
    ) {
      steerNpcByFrontWheel(v, Math.PI * dt, maxSpd, dt);
      return false;
    }

    if (!laneInfo.onSameDirectionLane || (ai.avoidanceMode ?? 'none') !== 'none') {
      return false;
    }

    const fwdX = -laneInfo.leftDy;
    const fwdY = laneInfo.leftDx;
    const latOffset = (v.x - tileCenterX) * laneInfo.leftDx + (v.y - tileCenterY) * laneInfo.leftDy;
    const cardinalAngle = Math.atan2(fwdY, fwdX);
    if (Math.abs(angleDiff(cardinalAngle, v.angle)) >= 0.35) return false;

    if (Math.abs(latOffset) > 0.03) {
      const aimX = tileCenterX + fwdX * map.tileSize * 1.6;
      const aimY = tileCenterY + fwdY * map.tileSize * 1.6;
      steerTowards(v, Math.atan2(aimY - v.y, aimX - v.x), maxSpd, dt, 1.5, false);
      return true;
    }
    if (Math.abs(angleDiff(cardinalAngle, v.angle)) > 0.005) {
      steerTowards(v, cardinalAngle, maxSpd, dt, 1.5, false);
      return true;
    }
    return false;
  }

  /**
   * 目標方向角への操舵および速度設定
   * 概要: 車両の旋回速度制限内で目標角度へ向きを合わせ、指定速度の前進ベクトルを設定する
   * 理由: 追跡・回避・車線復帰など全てのAI操舵挙動を共通化するため
   * @param v - 対象車両エンティティ
   * @param desiredAngle - 目標進行方向角（ラジアン）
   * @param speed - 目標走行速度
   * @param dt - 経過時間（秒）
   * @param turnBoost - 旋回速度倍率
   * @param fastGain - 追跡・緊急操舵用の高ゲイン追従を有効にするか（false時はオーバーシュート防止）
   */

  /**
   * 特殊車両ギミックの更新
   * 概要: 爆発していない全車両について、TVバン・バス固有の挙動を更新する
   * 理由: 毎フレーム特殊車両の付帯機能（アンテナ追従・乗客の乗車）を同期させるため
   */
  updateSpecialVehicleFeatures(): void {
    const church = this.world.map.facilityZones.find((f) => f.kind === 'church');
    for (const v of this.world.vehicles.values()) {
      if (!v.exploded) {
        this.updateSingleSpecialVehicle(v, church);
      }
    }
  }

  /**
   * 特殊車両1台（TVバン・バス）の固有ギミックを更新する
   * 概要: TVバンの教会追従アンテナと、NPC が運転するバスの停留所での乗車を処理する（プレイヤーのバス・タクシーは VehicleMissionSystem が扱う）
   * 理由: ループ本体を分離し updateSpecialVehicleFeatures の複雑度を下げるため
   * @param v - 車両エンティティ
   * @param church - 教会施設ゾーン
   */
  private updateSingleSpecialVehicle(v: VehicleActor, church: { x: number; y: number } | undefined): void {
    if (v.category === 'tv_van' && church) {
      v.antennaAngle = Math.atan2(church.y - v.y, church.x - v.x);
    }
    if (v.category === 'bus' && v.isNpc && Math.hypot(v.vx, v.vy) < 2.5) this.tryBoardBusPassenger(v);
  }

  /**
   * バス停付近で停車・徐行中のバスに待機市民を乗車させる
   * 概要: バス停ゾーン内で定員に空きがあり、6m以内に生存一般NPCがいれば乗り込ませる
   * 理由: バス乗車処理を分離し updateSpecialVehicleFeatures の複雑度を下げるため
   * @param v - バス車両
   */
  private tryBoardBusPassenger(v: VehicleActor): void {
    if (passengerRoomOf(v, this.manager.pedestrians) <= 0) return;
    const atBusStop = this.world.map.facilityZones.some(
      (f) => f.kind === 'bus_stop' && Math.hypot(f.x - v.x, f.y - v.y) <= f.radius,
    );
    if (!atBusStop) return;
    const ped = this.findNearbyBoardableCivilian(v.x, v.y, 6.0);
    if (ped) this.boardPassenger(ped, v);
  }

  /**
   * 市民を乗客として乗り込ませる（扉の前に立てなければその場で乗ったことにする）
   * @param ped - 乗る市民
   * @param v - 対象車両
   * @param delaySec - 乗り込み始めるまでの待ち時間（秒）
   */
  private boardPassenger(ped: NpcPedestrian, v: VehicleActor, delaySec = 0): void {
    const opts = { asPassenger: true, autonomous: true, side: -1, delaySec } as const;
    if (beginEnter(this.world, ped, v, opts)) return;
    if (seatPassenger(v, ped)) removePedestrian(this.manager.pedestrians, ped);
  }

  /**
   * 指定座標の近くにいる乗車可能な一般市民NPCを検索する
   * 概要: 乗客になれる一般市民のうち、距離以内の最初の歩行NPCを返す
   * 理由: バスとタクシーの市民探索ループを共通化し重複と複雑度を排除するため
   * @param x - 基準X座標
   * @param y - 基準Y座標
   * @param maxDist - 最大距離
   * @returns 見つかった一般市民NPC（なければ null）
   */
  private findNearbyBoardableCivilian(x: number, y: number, maxDist: number) {
    for (const ped of this.manager.pedestrians) {
      if (!isBoardableCivilian(ped)) continue;
      if (vectorLength(ped.x - x, ped.y - y) < maxDist) {
        return ped;
      }
    }
    return null;
  }

  // --- エンジン側のNPC運転・行動AI制御コマンド群 ---

  /**
   * 車両へのAIドライバー存在保証
   * 概要: 指定車両に aiDriver が未設定であればデフォルトの民間ドライバーを付与して返す
   * 理由: エンジン制御コマンドがダミー車両や無登録車両に対しても安全に動作するようにするため
   * @param vehicleId - 対象車両ID
   * @returns 車両エンティティ（車両不在または爆発済みなら null）
   */
}
