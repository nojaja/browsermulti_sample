import { isVehicleBurningOut } from '../../../../../domain/vfx/vehicleDamageVfx';
import type { WeaponId } from '../../../constants';
import { steerNpcByFrontWheel } from '../../../systems/vehicle/FrontWheelSteering';
import { isOtherLevel } from '../../../systems/vehicle/VehicleLevels';
import type { VehicleActor } from '../../../VehicleActor';
import type { INpcVehicleManager, IWorldState } from '../../../WorldTypes';
import {
  angleDiff,
  chooseNextDirectionAngle,
  findTrafficLightAt,
  getSameDirectionLaneInfo,
  isTunnelBlockedForVehicle,
  shouldAvoidSidewalk,
  shouldStopAtSignalOrStopLine,
} from '../../RoadNavigation';
import { EmergencyDriving, type EmergencyDrivingWorld } from '../emergency/EmergencyDriving';
import { expresswaySpeed, isOnExpressway } from '../lane/ExpresswayDriving';
import type { LaneDriver } from '../lane/LaneDriving';
import type { TrafficAvoidance } from './TrafficAvoidance';
import { applyBrakingStop, getEffectiveMaxSpeed, steerTowards, type TrafficFrameCaches } from './TrafficSteering';
import { type AiDrivenVehicle, TransitService, type TransitServiceWorld } from './TransitService';

/** {@link TrafficDriving} がワールドに求めるもの（直接使う項目と、渡し先の部品が使うもの） */
export type TrafficDrivingWorld = Pick<
  IWorldState,
  'elapsedSec' | 'expresswayLanes' | 'getGroundElevationAt' | 'laneNetwork' | 'map' | 'players' | 'vehicles'
> &
  EmergencyDrivingWorld &
  TransitServiceWorld;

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

/** 矢印タイルで始めた旋回を続ける最長時間（秒）。回避などで中断した旋回を後から再開しないための期限 */
const TILE_TURN_MAX_SEC = 2.0;
/** この向きの差 [rad] 以下なら曲がり終えた（曲がる必要がない）とみなす */
const TILE_TURN_DONE_ANGLE = 0.25;

/**
 * NPC車両のAI走行ステート・車線ナビゲーション・緊急車両展開・特殊車両ギミックを担当するクラス
 */
export class TrafficDriving {
  private readonly emergency: EmergencyDriving;
  private readonly transit: TransitService;
  /**
   * AI運転制御を初期化する
   * @param world - ワールド状態
   * @param manager - NPC車両マネージャー
   * @param laneDriver - 車線走行コントローラ
   * @param caches - フレーム共有アクターキャッシュ
   * @param avoidance - 障害物回避制御
   */
  constructor(
    private readonly world: TrafficDrivingWorld,
    private readonly manager: INpcVehicleManager,
    private readonly laneDriver: LaneDriver,
    private readonly caches: TrafficFrameCaches,
    private readonly avoidance: TrafficAvoidance,
  ) {
    this.emergency = new EmergencyDriving(world, manager, laneDriver, avoidance);
    this.transit = new TransitService(world, manager);
  }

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
    if (this.emergency.handleSpecialAiStates(v, dt)) {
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
      this.transit.updateNpcTransitServiceStop(v, dt)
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
      // 耐久度 0 で炎上した車両は操作できない。運転手は逃げ出す（visual_update_daytime_tokyo.md §8.4）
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
    // v3 マップの通常走行は車線に沿う（左側通行。npc_vehicle_ai.md §7）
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
    if (v.category === 'bus' && v.isNpc && Math.hypot(v.vx, v.vy) < 2.5) this.transit.tryBoardBusPassenger(v);
  }
}
