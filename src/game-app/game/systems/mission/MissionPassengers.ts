import { boardingWorldToLocal } from '../../../../domain/vfx/vehicleBoardingMotion';
import { resolveVehicleDoors } from '../../../../domain/vfx/vehicleDoors';
import type { VehicleActor } from '../../VehicleActor';
import { placeOutside, removePedestrian, seatPassenger } from '../../VehicleOccupants';
import type { NpcPedestrian } from '../../WorldTypes';
import { beginEnter, beginExit, stepBoarding } from '../vehicle/VehicleBoarding';
import { vehicleObbSurfaceDist } from '../vehicle/VehicleObbGeometry';
import { resolveSafeSidePosition } from './MissionDestinations';
import type { MissionWorldPort, VehicleMissionState } from './MissionTypes';

/** NPCが車両へ乗り込む/降りる際の歩行速度（m/s） */
const MISSION_NPC_WALK_SPEED = 4.2;

/** NPCが車両へ到着したとみなす距離（m） */
const MISSION_NPC_BOARD_DISTANCE = 1.8;
/** 車体の表面からこの距離まで近づいたら乗り込む動作を始める（m） */
const MISSION_NPC_BOARD_SURFACE_DISTANCE = 0.9;
/** 複数の乗客が順に乗り込む・降りる間隔（秒） */
export const MISSION_NPC_BOARD_INTERVAL_SEC = 0.3;

/** NPC乗り込み/乗客迎車の安全タイムアウト（秒） */
const MISSION_NPC_BOARD_TIMEOUT_SEC = 4.5;

/** 配送の運転手とタクシー・バスの乗客を、歩行者と車内の間で移動させる。 */
export class MissionPassengers {
  /** 降車した乗客の再乗車を防ぐために記録する ID。 */
  readonly alightedIds = new Set<string>();

  /**
   * 乗降に必要な歩行者一覧と地形・車両の参照を受け取る。
   * @param port ミッション用ワールド操作
   */
  constructor(private readonly port: MissionWorldPort) {}

  /**
   * NPCを車両のそばまで歩かせ、扉を開けて乗り込ませる。先に乗り込み中のNPCがいれば少しずつ遅らせて順に乗せる。
   * @param npc 乗り込むNPC
   * @param vehicle 対象車両
   * @param mission ミッション状態
   * @param dt 経過時間（秒）
   * @param asPassenger 乗客として乗るか（false なら運転席）
   * @returns 乗り終えたら true（たどり着けないまま時間切れになった場合も乗ったものとして扱う）
   */
  boardNpc(
    npc: NpcPedestrian,
    vehicle: VehicleActor,
    mission: Pick<VehicleMissionState, 'phaseElapsedSec'>,
    dt: number,
    asPassenger: boolean,
  ): boolean {
    if (npc.boarding) return stepBoarding(this.port, npc, dt) === 'seated';
    if (mission.phaseElapsedSec >= MISSION_NPC_BOARD_TIMEOUT_SEC) return true;
    const near = vehicleObbSurfaceDist(npc.x, npc.y, vehicle) <= MISSION_NPC_BOARD_SURFACE_DISTANCE;
    if (!near && !this.walkNpcToward(npc, vehicle.x, vehicle.y, dt, MISSION_NPC_BOARD_DISTANCE)) return false;
    let ahead = 0;
    for (const ped of this.port.pedestrians) {
      if (ped.boarding?.vehicleId === vehicle.id) ahead++;
    }
    const delaySec = ahead * MISSION_NPC_BOARD_INTERVAL_SEC;
    return !beginEnter(this.port, npc, vehicle, { asPassenger, side: asPassenger ? -1 : 1, delaySec });
  }

  /**
   * NPCを目標座標へ向けて歩行させる共通ヘルパー。
   * @param npc 対象NPC
   * @param tx 目標X座標
   * @param ty 目標Y座標
   * @param dt 経過時間（秒）
   * @param arriveDist 到達判定距離（m）
   * @returns 到達したら true
   */
  private walkNpcToward(npc: NpcPedestrian, tx: number, ty: number, dt: number, arriveDist: number): boolean {
    const dx = tx - npc.x;
    const dy = ty - npc.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= arriveDist) return true;

    const stepDist = Math.min(dist, MISSION_NPC_WALK_SPEED * dt);
    const nx = dx / Math.max(1e-6, dist);
    const ny = dy / Math.max(1e-6, dist);
    npc.x += nx * stepDist;
    npc.y += ny * stepDist;
    npc.z = this.port.getGroundElevationAt(npc.x, npc.y, npc.z);
    npc.angle = Math.atan2(dy, dx);
    npc.vx = nx * MISSION_NPC_WALK_SPEED;
    npc.vy = ny * MISSION_NPC_WALK_SPEED;
    return dist - stepDist <= arriveDist;
  }

  /**
   * 乗り込み終えた乗客本人を席に着かせる。定員に達していれば乗せずに通常の市民へ戻す。
   * @param vehicle 対象車両
   * @param npc 乗り込み終えた乗客
   */
  seatMissionPassenger(vehicle: VehicleActor, npc: NpcPedestrian): void {
    if (seatPassenger(vehicle, npc)) removePedestrian(this.port.pedestrians, npc);
    else this.releaseWaitingNpc(npc.id);
  }

  /**
   * 乗せないことになった待ち客を、通常の市民へ戻す。
   * @param npcId 待ち客の NPC ID
   */
  releaseWaitingNpc(npcId: string): void {
    const npc = this.findNpcById(npcId);
    if (!npc) return;
    npc.missionOwnerId = null;
    npc.boarding = null;
  }

  /**
   * 席から外した乗客本人を、車両側方へ降ろしてワールドへ戻す。
   * @param vehicle 対象車両
   * @param npc 降りる乗客
   * @param sideOffset 車両側方オフセット距離（m）
   * @param delaySec 降り始めるまでの待ち時間（秒）
   */
  letPassengerAlight(vehicle: VehicleActor, npc: NpcPedestrian, sideOffset: number, delaySec = 0): void {
    // 乗り込んだ扉の側（無ければ左側通行の歩道側の左）を優先し、境界の外や障害物に当たるなら反対側へ降ろす
    const door = resolveVehicleDoors(vehicle.spec)[vehicle.passengerDoor ?? -1];
    const yaw = vehicle.angle + (door?.side === 1 ? 0 : Math.PI);
    const exitPos = resolveSafeSidePosition(this.port, vehicle.x, vehicle.y, yaw, sideOffset);
    const exitZ = this.port.getGroundElevationAt(exitPos.x, exitPos.y, vehicle.z);
    placeOutside(npc, {
      x: exitPos.x,
      y: exitPos.y,
      z: exitZ,
      angle: Math.atan2(exitPos.y - vehicle.y, exitPos.x - vehicle.x),
    });
    npc.missionOwnerId = vehicle.id;
    npc.noTaxiBoarding = true;
    this.alightedIds.add(npc.id);
    this.port.pedestrians.push(npc);
    const lateral = boardingWorldToLocal(vehicle, 1, exitPos.x, exitPos.y).ly;
    // 左右とも降りられず前後へ逃がしたときは、扉からの動作を付けない
    if (Math.abs(lateral) > 0.5) {
      beginExit(this.port, npc, vehicle, { side: lateral < 0 ? -1 : 1, asPassenger: true, hurried: true, delaySec });
    }
  }

  /**
   * 降車中の NPC を進行方向へ歩かせる。
   * @param npc 対象 NPC
   * @param dt 経過時間（秒）
   */
  walkAlightingNpcAway(npc: NpcPedestrian, dt: number): void {
    if (npc.boarding) return;
    const awayX = npc.x + Math.cos(npc.angle) * 4.0;
    const awayY = npc.y + Math.sin(npc.angle) * 4.0;
    this.walkNpcToward(npc, awayX, awayY, dt, 0.2);
  }

  /**
   * 降車完了した NPC を通常市民として解放し再乗車を禁止する（降車済みIDは降ろすときに記録済み）。
   * @param npc 対象 NPC
   */
  releaseAlightedNpc(npc: NpcPedestrian): void {
    npc.missionOwnerId = null;
    npc.noTaxiBoarding = true;
  }

  /**
   * 歩行NPCがバスへ乗車可能かどうかを判定する。
   * @param ped 対象歩行NPC
   * @param vehicle バス車両
   * @param maxSq 探索半径の2乗
   * @returns 乗車可能なら true
   */
  isEligibleBusPassenger(ped: NpcPedestrian, vehicle: VehicleActor, maxSq: number): boolean {
    if (!ped.alive || ped.state === 'dead' || ped.role !== 'civilian') return false;
    if (ped.missionOwnerId || ped.noTaxiBoarding || this.alightedIds.has(ped.id)) return false;
    const dx = ped.x - vehicle.x;
    const dy = ped.y - vehicle.y;
    return dx * dx + dy * dy <= maxSq;
  }

  /**
   * 終了・キャンセルされたミッションに紐づく単一／複数NPCを後始末する。
   * @param mission 対象ミッション
   * @param reason 終了理由
   */
  cleanupMissionNpcs(
    mission: Pick<VehicleMissionState, 'npcId' | 'passengerNpcIds'>,
    reason: 'npc_dead' | 'cancelled',
  ): void {
    const ids = new Set<string>(mission.passengerNpcIds ?? []);
    if (mission.npcId) ids.add(mission.npcId);
    for (const id of ids) {
      if (reason === 'cancelled') this.removeNpcById(id);
      else this.releaseNpcMissionOwner(id);
    }
  }

  /**
   * 指定IDの歩行NPCを検索する。
   * @param npcId 検索対象NPC ID
   * @returns 該当NPC（無ければ null）
   */
  findNpcById(npcId: string): NpcPedestrian | null {
    for (const ped of this.port.pedestrians) {
      if (ped.id === npcId) return ped;
    }
    return null;
  }

  /**
   * 指定IDの歩行NPCを配列から削除する。
   * @param npcId 削除対象NPC ID
   */
  private removeNpcById(npcId: string): void {
    const idx = this.port.pedestrians.findIndex((p) => p.id === npcId);
    if (idx >= 0) {
      this.port.pedestrians.splice(idx, 1);
    }
  }

  /**
   * 死亡したミッションNPCの専用フラグを解除する（死体は通常どおり一定時間で消滅させる）。
   * @param npcId 対象NPC ID
   */
  private releaseNpcMissionOwner(npcId: string): void {
    const npc = this.findNpcById(npcId);
    if (npc) {
      npc.missionOwnerId = null;
    }
  }
}
