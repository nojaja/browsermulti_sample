import { TileType } from '../../../../map/MapData';
import { KillCause } from '../../rules/GameRules';
import { steerNpcByFrontWheel } from '../../systems/vehicle/FrontWheelSteering';
import { beginExit } from '../../systems/vehicle/VehicleBoarding';
import type { VehicleActor } from '../../VehicleActor';
import type { INpcVehicleManager, IWorldState, PlayerEntity } from '../../WorldTypes';
import { deployCrewMember } from '../OccupantExit';
import { angleDiff } from '../RoadNavigation';
import { snapToLane } from '../traffic/lane/LaneDriving';
import { isRestrictedRoadArea } from './PoliceDispatchRules';
import {
  evaluatePoliceTacticalStep,
  type PoliceRelativeMetrics,
  type TacticalPursuitStep,
} from './PolicePursuitTactics';
import type { PoliceTacticalCoreWorld } from './PoliceTacticalCore';
import { getPoliceWantedProfile } from './PoliceWantedProfile';

/** {@link PolicePursuit} がワールドに求めるもの（直接使う項目と、渡し先の部品が使うもの） */
export type PolicePursuitWorld = Pick<
  IWorldState,
  'damagePlayer' | 'elapsedSec' | 'getGroundElevationAt' | 'isPointBlocked' | 'laneNetwork' | 'map' | 'vehicles'
> &
  PoliceTacticalCoreWorld;

/** 同じ扉から隊員が順に降りる間隔 [s] */
const CREW_EXIT_INTERVAL_SEC = 0.2;
/** 警察車両の追跡・現場捜索と乗員展開を扱う。 */
export class PolicePursuit {
  /**
   * PoliceDispatchSystem インスタンスの初期化
   * 概要: ワールド状態とNPC車両マネージャーへの参照を保持して初期化する
   * 理由: 警察・軍車両のスポーンや追跡AI、歩行者警官の視認判定を行うため
   * @param world - ワールド状態
   * @param manager - NPC車両マネージャー
   */
  constructor(
    private readonly world: PolicePursuitWorld,
    private readonly manager: INpcVehicleManager,
  ) {}

  /**
   * 警察車両を急制動させて搭乗部隊を降車展開する
   * 概要: 車両種別（パトカー/SWAT/エージェント車）に応じた人数と装備で追跡歩行NPCをスポーンする
   * 理由: 降車展開処理を分離し updatePoliceVehicles の複雑度を下げるため
   * @param v - 警察車両
   * @param target - 対象プレイヤー
   */
  private haltAndDeployPoliceCrew(v: VehicleActor, target: PlayerEntity): void {
    v.vx = 0;
    v.vy = 0;
    v.braking = true;
    v.skidding = false;
    v.isAnchorPinning = false;
    if (!v.aiDriver || v.aiDriver.crewDeployed) return;

    v.aiDriver.crewDeployed = true;
    v.aiDriver.state = 'braking_stop';
    v.aiDriver.policeTacticalState = 'DISMOUNT_SURROUND';
    v.doorTimer = Math.max(v.doorTimer, 0.6);

    if (v.category === 'police') {
      this.spawnPoliceCarCrew(v, target);
    } else if (v.category === 'swat') {
      this.spawnSwatVanCrew(v, target);
    } else if (v.category === 'agent_car') {
      this.spawnAgentCarCrew(v, target);
    }
  }

  /**
   * パトカーから警官を降車させる
   * 概要: 手配度に応じた人数（Lv.1は1名、それ以外は2名）の警官を左右ドア位置に配置する
   * 理由: 車両別降車処理を分離し複雑度を下げるため
   * @param v - パトカー車両
   * @param target - 対象プレイヤー
   */
  private spawnPoliceCarCrew(v: VehicleActor, target: PlayerEntity): void {
    const count = target.wantedLevel === 1 ? 1 : 2;
    const sides = [1, -1];
    for (let k = 0; k < count; k++) {
      const side = sides[k % 2];
      const sx = v.x + Math.cos(v.angle + side * (Math.PI / 2)) * 1.8;
      const sy = v.y + Math.sin(v.angle + side * (Math.PI / 2)) * 1.8;
      const ped = deployCrewMember(this.world, this.manager, v, 'cop', { x: sx, y: sy }, 'pistol');
      beginExit(this.world, ped, v, { side: k % 2 === 0 ? 1 : -1, hurried: true });
      ped.state = target.vehicleId ? 'arrest' : 'combat';
      ped.targetId = target.id;
    }
  }

  /**
   * SWAT 車両から4名の SWAT 隊員を一列縦隊で降車させる
   * 概要: 車外側面から1名の逮捕担当と3名の射撃担当を配置する
   * 理由: 車両別降車処理を分離し複雑度を下げるため
   * @param v - SWAT車両
   * @param target - 対象プレイヤー
   */
  private spawnSwatVanCrew(v: VehicleActor, target: PlayerEntity): void {
    const sideAngle = v.angle + Math.PI / 2;
    const sideOffsetX = Math.cos(sideAngle) * 1.8;
    const sideOffsetY = Math.sin(sideAngle) * 1.8;
    for (let k = 0; k < 4; k++) {
      const sx = v.x + sideOffsetX - Math.cos(v.angle) * (k * 1.1);
      const sy = v.y + sideOffsetY - Math.sin(v.angle) * (k * 1.1);
      const ped = deployCrewMember(this.world, this.manager, v, 'swat_trooper', { x: sx, y: sy }, 'smg');
      beginExit(this.world, ped, v, {
        side: 1,
        asPassenger: true,
        hurried: true,
        delaySec: k * CREW_EXIT_INTERVAL_SEC,
      });
      ped.state = k === 0 ? 'arrest' : 'combat';
      ped.targetId = target.id;
    }
  }

  /**
   * エージェント車両からエージェント2名を降車させる
   * 概要: ショットガン装備1名と消音SMG装備1名を左右に配置する
   * 理由: 車両別降車処理を分離し複雑度を下げるため
   * @param v - エージェント車両
   * @param target - 対象プレイヤー
   */
  private spawnAgentCarCrew(v: VehicleActor, target: PlayerEntity): void {
    for (let k = 0; k < 2; k++) {
      const side = k === 0 ? 1 : -1;
      const sx = v.x + Math.cos(v.angle + side * (Math.PI / 2)) * 1.8;
      const sy = v.y + Math.sin(v.angle + side * (Math.PI / 2)) * 1.8;
      const weaponId = k === 0 ? 'shotgun' : 'silenced_smg';
      const ped = deployCrewMember(this.world, this.manager, v, 'agent', { x: sx, y: sy }, weaponId);
      beginExit(this.world, ped, v, { side: k === 0 ? 1 : -1, hurried: true });
      ped.state = 'combat';
      ped.targetId = target.id;
    }
  }

  /**
   * 警察車両の戦術追撃操舵・障害物回避・ボックスイン・体当たりを実行する
   * 概要: 前方迎撃役の判定と目標地点計算、回避判定、ドリフト・制動制御を行う
   * 理由: 追撃操舵ロジックを分離し updatePoliceVehicles の複雑度を下げるため
   * @param v - 警察車両
   * @param target - 対象プレイヤー
   * @param squad - 同一ターゲットを追跡中の車両群
   * @param metrics - プレイヤー基準の相対指標
   * @param dist - ターゲット距離
   * @param targetSpeed - ターゲット速度
   * @param dt - 経過時間（秒）
   */
  steerPoliceVehiclePursuit(
    v: VehicleActor,
    target: PlayerEntity,
    squad: VehicleActor[],
    metrics: PoliceRelativeMetrics | undefined,
    dist: number,
    targetSpeed: number,
    dt: number,
  ): void {
    if (v.aiDriver) v.aiDriver.state = 'pursuing';
    if (this.steerPoliceAlongRoadTowardPoint(v, target.x, target.y, dist, dt)) {
      return;
    }

    const baseSpeedMult = getPoliceWantedProfile(target.wantedLevel).pursuitSpeedMult;
    const baseMaxSpd = this.manager.getEffectiveMaxSpeed(v) * baseSpeedMult;
    const step = this.resolvePursuitStep(v, target, squad, metrics, dist, targetSpeed, baseSpeedMult, dt);
    if (step.deployCrew) {
      // 降車は FSM の DISMOUNT_SURROUND 遷移でのみ行う（police_wanted_ai.md §3.2 の 7）
      this.haltAndDeployPoliceCrew(v, target);
      return;
    }

    v.isAnchorPinning = step.anchorPinning;
    v.policeRamMassMult = step.ramMassMult;
    const desiredAngle = step.desiredAngle ?? Math.atan2(step.aimY - v.y, step.aimX - v.x);
    const diff = angleDiff(desiredAngle, v.angle);
    const policeMaxSpd = this.manager.getEffectiveMaxSpeed(v) * step.speedMult;

    if (
      !step.skipObstacleAvoidance &&
      this.tryPursuitObstacleAvoidance(v, target, step.braking, dist, diff, baseMaxSpd, dt)
    ) {
      return;
    }

    this.applyTacticalPursuitStep(v, target, step, diff, policeMaxSpd, dt);

    if (dist < 2.2) {
      this.world.damagePlayer(target.id, 25 * dt, null, KillCause.SUICIDE_OR_COP);
    }
  }

  /**
   * 戦術FSMから操舵ステップを解決し、未初期化時は基本追尾ステップを返す
   * @param v - 警察車両
   * @param target - 対象プレイヤー
   * @param squad - 追跡隊列
   * @param metrics - 相対指標
   * @param dist - 距離
   * @param targetSpeed - プレイヤー速度
   * @param baseSpeedMult - 基本速度倍率
   * @param dt - 経過時間（秒）
   * @returns 戦術操舵ステップ
   */
  private resolvePursuitStep(
    v: VehicleActor,
    target: PlayerEntity,
    squad: VehicleActor[],
    metrics: PoliceRelativeMetrics | undefined,
    dist: number,
    targetSpeed: number,
    baseSpeedMult: number,
    dt: number,
  ): TacticalPursuitStep {
    if (v.aiDriver && metrics) {
      return evaluatePoliceTacticalStep(this.world, v, v.aiDriver, target, squad, metrics, dist, targetSpeed, dt);
    }
    return {
      aimX: target.x,
      aimY: target.y,
      desiredAngle: null,
      speedMult: baseSpeedMult,
      braking: false,
      handbraking: false,
      skidding: false,
      anchorPinning: false,
      reverseTurn: false,
      skipObstacleAvoidance: false,
    };
  }

  /**
   * 統合FSMの操舵ステップを警察車両の角度・速度・ブレーキ・スキッドへ適用する
   * @param v - 警察車両
   * @param target - 対象プレイヤー
   * @param step - 戦術ステップ情報
   * @param diff - 現在角度との差分
   * @param policeMaxSpd - 目標最大速度
   * @param dt - 経過時間（秒）
   */
  private applyTacticalPursuitStep(
    v: VehicleActor,
    target: PlayerEntity,
    step: TacticalPursuitStep,
    diff: number,
    policeMaxSpd: number,
    dt: number,
  ): void {
    if (step.reverseTurn) {
      const steerSign = diff >= 0 ? -1 : 1;
      const reverseSpeed = Math.min(policeMaxSpd, 10);
      steerNpcByFrontWheel(v, steerSign * 3.5 * dt, reverseSpeed, dt);
      v.braking = false;
      v.handbraking = false;
      v.skidding = false;
      v.throttleActive = false;
      v.vx = -Math.cos(v.angle) * reverseSpeed;
      v.vy = -Math.sin(v.angle) * reverseSpeed;
      return;
    }

    let turnLimit = target.wantedLevel >= 3 ? 4.2 : 3.4;
    let steerGain = 3.5;
    if (step.desiredAngle !== null) {
      turnLimit = 6.5;
      steerGain = 5.0;
    }
    const steerBoost = step.steerBoost ?? 1;
    turnLimit *= steerBoost;
    steerGain *= steerBoost;
    const currentSpeed = Math.hypot(v.vx, v.vy);
    const yaw = Math.max(-turnLimit * dt, Math.min(turnLimit * dt, diff * steerGain));
    steerNpcByFrontWheel(v, yaw, step.braking ? currentSpeed : policeMaxSpd, dt);

    const sharpTurnSkid = Math.abs(diff) > 0.45 && (currentSpeed > 8.0 || (policeMaxSpd > 10.0 && currentSpeed > 3.0));
    v.skidding = step.skidding || sharpTurnSkid;
    v.braking = step.braking;
    v.handbraking = step.handbraking;
    v.throttleActive = !step.braking;

    if (step.braking) {
      v.vx *= Math.max(0, 1 - 6 * dt);
      v.vy *= Math.max(0, 1 - 6 * dt);
      return;
    }

    if (v.skidding) {
      const targetVx = Math.cos(v.angle) * policeMaxSpd;
      const targetVy = Math.sin(v.angle) * policeMaxSpd;
      const blend = Math.min(1, 5.5 * dt);
      v.vx = v.vx * (1 - blend) + targetVx * blend;
      v.vy = v.vy * (1 - blend) + targetVy * blend;
      return;
    }

    v.vx = Math.cos(v.angle) * policeMaxSpd;
    v.vy = Math.sin(v.angle) * policeMaxSpd;
  }

  /**
   * 手配度 Lv.1 で未視認の警察車両を最後の犯行地点へ急行させ、到達後は周辺を減速捜索させる
   * @param v - 警察車両
   * @param target - 対象プレイヤー
   * @param dt - 経過時間（秒）
   */
  steerPoliceInvestigateCrimeScene(v: VehicleActor, target: PlayerEntity, dt: number): void {
    const crimeX = target.lastCrimeX ?? target.x;
    const crimeY = target.lastCrimeY ?? target.y;
    const crimeDist = Math.hypot(crimeX - v.x, crimeY - v.y);
    if (v.aiDriver) v.aiDriver.state = 'pursuing';

    if (crimeDist > 12) {
      this.steerPoliceRushToCrimeScene(v, target.vehicleId, crimeX, crimeY, crimeDist, dt);
      return;
    }
    this.steerPoliceSearchAroundCrimeScene(v, target.vehicleId, crimeX, crimeY, dt);
  }

  /**
   * 最後の犯行地点へ急行する操舵を適用する
   * @param v - 警察車両
   * @param targetVehicleId - プレイヤー乗車車両ID（回避除外用）
   * @param crimeX - 犯行地点X座標
   * @param crimeY - 犯行地点Y座標
   * @param crimeDist - 犯行地点までの距離
   * @param dt - 経過時間（秒）
   */
  private steerPoliceRushToCrimeScene(
    v: VehicleActor,
    targetVehicleId: string | null,
    crimeX: number,
    crimeY: number,
    crimeDist: number,
    dt: number,
  ): void {
    if (this.steerPoliceAlongRoadTowardPoint(v, crimeX, crimeY, crimeDist, dt)) {
      return;
    }
    const rushSpeed = this.manager.getEffectiveMaxSpeed(v) * 0.85;
    const desired = Math.atan2(crimeY - v.y, crimeX - v.x);
    const diff = angleDiff(desired, v.angle);
    const hasAvoidMode = (v.aiDriver?.avoidanceMode ?? 'none') !== 'none';
    if (
      (hasAvoidMode || Math.abs(diff) <= 0.45) &&
      this.manager.trafficManager.tryObstacleAvoidance(v, dt, rushSpeed, targetVehicleId, false)
    ) {
      return;
    }
    steerNpcByFrontWheel(v, Math.max(-3.4 * dt, Math.min(3.4 * dt, diff * 3.5)), rushSpeed, dt);
    v.vx = Math.cos(v.angle) * rushSpeed;
    v.vy = Math.sin(v.angle) * rushSpeed;
    v.skidding = Math.abs(diff) > 0.45 && rushSpeed > 8.0;
    v.braking = false;
    v.handbraking = false;
    v.throttleActive = true;
  }

  /**
   * 犯行地点周辺を減速して旋回捜索する操舵を適用する
   * @param v - 警察車両
   * @param targetVehicleId - プレイヤー乗車車両ID（回避除外用）
   * @param crimeX - 犯行地点X座標
   * @param crimeY - 犯行地点Y座標
   * @param dt - 経過時間（秒）
   */
  private steerPoliceSearchAroundCrimeScene(
    v: VehicleActor,
    targetVehicleId: string | null,
    crimeX: number,
    crimeY: number,
    dt: number,
  ): void {
    const searchSeed = v.id.charCodeAt(v.id.length - 1) || 0;
    const searchAngle = this.world.elapsedSec * 0.45 + searchSeed;
    let aimX = crimeX + Math.cos(searchAngle) * 8.0;
    let aimY = crimeY + Math.sin(searchAngle) * 8.0;
    const aheadX = v.x + Math.cos(v.angle) * this.world.map.tileSize * 0.8;
    const aheadY = v.y + Math.sin(v.angle) * this.world.map.tileSize * 0.8;
    if (isRestrictedRoadArea(this.world.map, aheadX, aheadY)) {
      aimX = crimeX;
      aimY = crimeY;
    }

    const patrolSpeed = this.manager.getEffectiveMaxSpeed(v) * 0.35;
    const desired = Math.atan2(aimY - v.y, aimX - v.x);
    const diff = angleDiff(desired, v.angle);
    if (this.manager.trafficManager.tryObstacleAvoidance(v, dt, patrolSpeed, targetVehicleId, false)) {
      return;
    }
    steerNpcByFrontWheel(v, Math.max(-2.6 * dt, Math.min(2.6 * dt, diff * 3.0)), patrolSpeed, dt);
    v.vx = Math.cos(v.angle) * patrolSpeed;
    v.vy = Math.sin(v.angle) * patrolSpeed;
    v.skidding = false;
    v.braking = false;
    v.handbraking = false;
    v.throttleActive = true;
  }

  /**
   * 目標地点から一定距離以上離れている緊急走行中の警察車両を車道内に保ちつつ接近させる
   * @param v 警察車両
   * @param aimX 目標X座標
   * @param aimY 目標Y座標
   * @param dist 目標との距離
   * @param dt 経過時間（秒）
   * @returns 車道維持走行を適用した場合 true
   */
  private steerPoliceAlongRoadTowardPoint(
    v: VehicleActor,
    aimX: number,
    aimY: number,
    dist: number,
    dt: number,
  ): boolean {
    if (dist <= 28) return false;
    const net = this.world.laneNetwork;
    if (!net) return false;
    const aheadX = v.x + Math.cos(v.angle) * 10.0;
    const aheadY = v.y + Math.sin(v.angle) * 10.0;
    const tx = Math.floor(aheadX / this.world.map.tileSize);
    const ty = Math.floor(aheadY / this.world.map.tileSize);
    const idx = ty * this.world.map.width + tx;
    const isAheadRoad =
      tx >= 0 &&
      ty >= 0 &&
      tx < this.world.map.width &&
      ty < this.world.map.height &&
      this.world.map.tiles[idx] === TileType.ROAD;
    if (isAheadRoad) return false;

    const aimHeading = Math.atan2(aimY - v.y, aimX - v.x);
    const lane = snapToLane(net, v.x, v.y, aimHeading) ?? snapToLane(net, v.x, v.y);
    if (!lane) return false;
    const toLaneAngle = Math.atan2(lane.y - v.y, lane.x - v.x);
    const targetHeading = Math.hypot(lane.x - v.x, lane.y - v.y) > 2.5 ? toLaneAngle : lane.angle;
    const diff = angleDiff(targetHeading, v.angle);
    const spd = this.manager.getEffectiveMaxSpeed(v) * 0.8;
    steerNpcByFrontWheel(v, Math.max(-3.6 * dt, Math.min(3.6 * dt, diff * 3.5)), spd, dt);
    v.vx = Math.cos(v.angle) * spd;
    v.vy = Math.sin(v.angle) * spd;
    v.skidding = Math.abs(diff) > 0.45 && spd > 8.0;
    v.braking = false;
    v.throttleActive = true;
    return true;
  }

  /**
   * 追撃中の障害物回避が必要なら実行する
   * 概要: ボックスイン中や至近距離を除き、回避モードまたは正面障害物時に障害物回避を試行する
   * 理由: 回避判定の複合条件を分離し複雑度を下げるため
   * @param v - 警察車両
   * @param target - 対象プレイヤー
   * @param shouldBoxInFront - ボックスイン状態か
   * @param dist - ターゲット距離
   * @param diff - 目標角度差
   * @param policeMaxSpd - 最大追跡速度
   * @param dt - 経過時間（秒）
   * @returns 回避行動を実行した場合は true
   */
  private tryPursuitObstacleAvoidance(
    v: VehicleActor,
    target: PlayerEntity,
    shouldBoxInFront: boolean,
    dist: number,
    diff: number,
    policeMaxSpd: number,
    dt: number,
  ): boolean {
    if (shouldBoxInFront || dist <= 10) return false;
    const hasAvoidMode = (v.aiDriver?.avoidanceMode ?? 'none') !== 'none';
    if (!hasAvoidMode && Math.abs(diff) > 0.45) return false;
    const avoided = this.manager.trafficManager.tryObstacleAvoidance(v, dt, policeMaxSpd, target.vehicleId, false);
    if (v.aiDriver?.state === 'braking_stop') {
      v.aiDriver.state = 'pursuing';
    }
    return avoided;
  }
}
