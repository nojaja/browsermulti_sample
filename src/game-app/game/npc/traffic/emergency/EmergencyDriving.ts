import {
  AMBULANCE_APPROACH_SLOW_DISTANCE,
  AMBULANCE_STOP_DISTANCE,
  EMERGENCY_OFFSCREEN_DESPAWN_DIST,
  FIREFIGHTER_SCENE_STAY_SEC,
  PARAMEDIC_REVIVE_INTERVAL_SEC,
} from '../../../config/npcConfig';
import { nearestPopulationAnchor, type WorldObserver } from '../../../PopulationAnchors';
import { beginExit } from '../../../systems/vehicle/VehicleBoarding';
import type { VehicleActor } from '../../../VehicleActor';
import type { INpcVehicleManager, IWorldState } from '../../../WorldTypes';
import { deployCrewMember } from '../../OccupantExit';
import type { TrafficAvoidance } from '../driving/TrafficAvoidance';
import { applyBrakingStop, getEffectiveMaxSpeed, steerTowards } from '../driving/TrafficSteering';
import type { AiDrivenVehicle } from '../driving/TransitService';
import type { LaneDriver } from '../lane/LaneDriving';

/** {@link EmergencyDriving} がワールドに求めるもの（直接使う項目） */
export type EmergencyDrivingWorld = Pick<
  IWorldState,
  | 'getGroundElevationAt'
  | 'isOutsideAllPlayersVisibility'
  | 'isPointBlocked'
  | 'laneNetwork'
  | 'map'
  | 'observer'
  | 'players'
  | 'vehicles'
>;

/** 救急車・消防車が現場へ到達できない場合に、その場での展開か撤収へ切り替えるタイムアウト（秒） */
const EMERGENCY_RESPONSE_TIMEOUT_SEC = 25.0;

/** 時間切れのとき、その場で隊員を展開してよい現場までの距離 [m]（救命士が負傷者を探す範囲） */
const EMERGENCY_TIMEOUT_DEPLOY_DIST = 24.0;

/** 緊急車両が撤収開始後に視界外でデスポーン可能になる経過時間（秒） */
const EMERGENCY_LEAVING_TIMEOUT_SEC = 15.0;

/** 緊急車両の出動・乗員展開・撤収を管理する。 */
export class EmergencyDriving {
  /**
   * 出動に必要な走行機能を共有する。
   * @param world ワールド
   * @param manager 車両管理
   * @param laneDriver 車線走行
   * @param avoidance 障害物回避
   */
  constructor(
    private readonly world: EmergencyDrivingWorld,
    private readonly manager: INpcVehicleManager,
    private readonly laneDriver: Pick<LaneDriver, 'drive'>,
    private readonly avoidance: Pick<TrafficAvoidance, 'hasActorAhead' | 'tryObstacleAvoidance' | 'isPathBlocked'>,
  ) {}

  /** 救急車ごとの現場出動経過タイマー（秒） */
  private readonly emergencyResponseTimers = new WeakMap<VehicleActor, number>();
  /** 緊急車両ごとの撤収経過タイマー（秒） */
  private readonly leavingSceneTimers = new WeakMap<VehicleActor, number>();

  /**
   * 緊急車両の現場撤収・緊急出動状態を処理する
   * 概要: leaving_scene または responding_emergency 状態の場合に専用移動・展開を行う
   * 理由: 緊急車両の状態分岐を分離し updateNpcVehicle の複雑度を下げるため
   * @param v - NPC車両
   * @param dt - 経過時間（秒）
   * @returns 専用状態として処理完了した場合は true
   */
  handleSpecialAiStates(v: AiDrivenVehicle, dt: number): boolean {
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
}
