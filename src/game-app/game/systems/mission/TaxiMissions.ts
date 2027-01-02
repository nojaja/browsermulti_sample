import { NpcPedestrianActor } from '../../CharacterActor';
import type { VehicleActor } from '../../VehicleActor';
import { takePassengers } from '../../VehicleOccupants';
import type { NpcPedestrian } from '../../WorldTypes';
import { pickTaxiPickupPoint } from './MissionDestinations';
import { isAtMissionDestination } from './MissionMarkerFrame';
import { DROPOFF_RETRY_SEC, TAXI_ALIGHT_DURATION_SEC, TAXI_STOP_SPEED_MPS } from './MissionProgress';
import type { MissionProgress } from './MissionProgress';
import type { VehicleMissionState } from './MissionTypes';
/** タクシーの目的地停車判定半径（m） */
export const TAXI_ARRIVAL_RADIUS_METERS = 6.5;
/** タクシーの乗車地点が見つからなかったときに選び直すまでの秒数 */
const TAXI_PICKUP_RETRY_SEC = 1.0;

/** 乗車地点で待つ乗客が居なくなってから、次の乗車地点を選ぶまでの待機時間（秒） */
const TAXI_PASSENGER_LOST_COOLDOWN_SEC = 2.0;

/** タクシー降車完了後、次の乗車地点を選ぶまでの待機時間（秒） */
const TAXI_NEXT_PASSENGER_COOLDOWN_SEC = 3.0;

/** タクシーの迎車・乗降・待機を管理する。 */
export class TaxiMissions {
  /** @param progress 車両ミッション共通の進行処理 */
  constructor(private readonly progress: MissionProgress) {}
  /**
   * タクシーの次の地点を選ぶまでのクールダウンを進め、明けたら乗車地点（乗客がいれば降車地点）を選ぶ（運転中のプレイヤーがいるときだけ）。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   * @param dt 経過時間（秒）
   */
  private stepTaxiIdle(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    if ((mission.passengerCooldownSec ?? 0) > 0) {
      mission.passengerCooldownSec = Math.max(0, (mission.passengerCooldownSec ?? 0) - dt);
      return;
    }
    if (mission.activePlayerId) this.assignNextTaxiStop(mission, vehicle);
  }

  /**
   * タクシーの次の地点を決める。乗客が乗っていれば降車地点、空車なら乗車地点を選ぶ。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   */
  assignNextTaxiStop(mission: VehicleMissionState, vehicle: VehicleActor): void {
    if (vehicle.passengers.length > 0) this.assignTaxiDropoff(mission, vehicle);
    else this.assignTaxiPickup(mission, vehicle);
  }

  /**
   * タクシーを目的地なしの状態に戻し、待ってから次の地点を選ばせる。
   * @param mission ミッション状態
   * @param cooldownSec 次の地点を選ぶまでの秒数
   */
  private resetTaxiToIdle(mission: VehicleMissionState, cooldownSec: number): void {
    mission.npcId = null;
    mission.hasDestination = false;
    mission.phase = 'idle_taxi';
    mission.phaseElapsedSec = 0;
    mission.passengerCooldownSec = cooldownSec;
  }

  /**
   * タクシーの段階が実際の乗客と食い違っていれば、選び直しへ戻す。
   * 迎えに行く途中で別の乗客が乗っていた場合と、運んでいるはずの乗客が居ない場合（NPC が運転して降ろした等）がある。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   * @returns 選び直しへ戻したら true
   */
  private reconcileTaxiPassengers(mission: VehicleMissionState, vehicle: VehicleActor): boolean {
    const hasPassenger = vehicle.passengers.length > 0;
    const isPickingUp = mission.phase === 'pickup' || mission.phase === 'waiting_passenger';
    const isMismatched = hasPassenger ? isPickingUp : mission.phase === 'driving';
    if (!isMismatched) return false;
    if (mission.npcId) this.progress.passengers.releaseWaitingNpc(mission.npcId);
    this.resetTaxiToIdle(mission, 0);
    return true;
  }

  /**
   * タクシーの乗車マーカーへの到着を待つ。乗車マーカー内で停車したら乗客の乗り込みへ進む。
   * 待つ乗客が死亡するなどして居なくなったらマーカーを消し、2 秒後に新しい乗車地点を選ぶ。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   * @param isStopped 停車中かどうか
   */
  private stepTaxiPickup(mission: VehicleMissionState, vehicle: VehicleActor, isStopped: boolean): void {
    if (!this.findWaitingTaxiPassenger(mission)) return;
    if (!mission.activePlayerId || !isStopped) return;
    if (!isAtMissionDestination(mission, vehicle.x, vehicle.y, TAXI_ARRIVAL_RADIUS_METERS)) return;
    mission.phase = 'waiting_passenger';
    mission.phaseElapsedSec = 0;
  }

  /**
   * タクシーを待っている乗客を返す。居なくなっていれば（死亡・消滅）マーカーを消し、2 秒後に選び直させる。
   * @param mission ミッション状態
   * @returns 待っている乗客（居なくなっていれば null）
   */
  private findWaitingTaxiPassenger(mission: VehicleMissionState): NpcPedestrian | null {
    const npc = mission.npcId ? this.progress.passengers.findNpcById(mission.npcId) : null;
    if (npc?.alive && npc.state !== 'dead') return npc;
    if (npc) npc.missionOwnerId = null;
    this.resetTaxiToIdle(mission, TAXI_PASSENGER_LOST_COOLDOWN_SEC);
    return null;
  }

  /**
   * タクシーミッションの1ティック更新。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   * @param dt 経過時間（秒）
   */
  stepTaxiMission(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    if (this.reconcileTaxiPassengers(mission, vehicle)) return;
    const isStopped = Math.hypot(vehicle.vx, vehicle.vy) <= TAXI_STOP_SPEED_MPS;
    switch (mission.phase) {
      case 'idle_taxi':
        this.stepTaxiIdle(mission, vehicle, dt);
        return;
      case 'pickup':
        this.stepTaxiPickup(mission, vehicle, isStopped);
        return;
      case 'waiting_passenger':
        this.stepTaxiWaitingPassenger(mission, vehicle, dt);
        return;
      case 'driving': {
        const arrived = isAtMissionDestination(mission, vehicle.x, vehicle.y, TAXI_ARRIVAL_RADIUS_METERS);
        if (mission.activePlayerId && isStopped && arrived) {
          this.beginTaxiAlighting(mission, vehicle);
        }
        return;
      }
      case 'alighting':
        this.stepTaxiAlighting(mission, vehicle, dt);
        return;
      default:
        return;
    }
  }

  /**
   * タクシーの次の乗車地点を選び、そこで乗客 NPC を待たせて乗車マーカーを置く（game_rules_and_master_data §4.5）。
   * 乗車地点が見つからなければ、目的地なしで少し待って選び直す。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   */
  private assignTaxiPickup(mission: VehicleMissionState, vehicle: VehicleActor): void {
    const pick = pickTaxiPickupPoint(this.progress.port, vehicle.x, vehicle.y);
    if (!pick) {
      this.resetTaxiToIdle(mission, TAXI_PICKUP_RETRY_SEC);
      return;
    }
    const destZ = this.progress.port.getGroundElevationAt(pick.x, pick.y);
    const standPos = this.progress.placement.resolveWaitingPosition(vehicle, pick);
    const npcId = this.progress.port.nextEntityId('taxi_passenger');
    this.progress.port.pedestrians.push(
      new NpcPedestrianActor({
        id: npcId,
        numericId: this.progress.port.nextPedestrianNumericId(),
        role: 'civilian',
        state: 'walk',
        x: standPos.x,
        y: standPos.y,
        z: this.progress.port.getGroundElevationAt(standPos.x, standPos.y, destZ),
        angle: Math.atan2(pick.y - standPos.y, pick.x - standPos.x),
        hp: 50,
        maxHp: 50,
        missionOwnerId: vehicle.id,
      }),
    );
    this.progress.setMissionDestination(mission, vehicle, pick, destZ);
    mission.npcId = npcId;
    mission.phase = 'pickup';
    this.progress.pushEvent('started', mission);
    if (mission.activePlayerId) this.progress.pushNotice(mission.activePlayerId, 'pickup', '乗客を迎えに行け！');
  }

  /**
   * タクシー乗客NPCが後部座席に乗り込むまでの更新。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   * @param dt 経過時間（秒）
   */
  private stepTaxiWaitingPassenger(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    const npc = this.findWaitingTaxiPassenger(mission);
    if (!npc) return;

    mission.phaseElapsedSec += dt;
    if (!this.progress.passengers.boardNpc(npc, vehicle, mission, dt, true)) return;

    // 乗客乗車完了：目的地を設定・表示する（マーカー脇にNPCは置かない）
    this.progress.passengers.seatMissionPassenger(vehicle, npc);
    mission.npcId = null;
    this.assignNextTaxiStop(mission, vehicle);
  }

  /**
   * タクシーの乗客を降ろす地点を選び、降車マーカーを置く。見つからなければ少し待って選び直す。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   */
  private assignTaxiDropoff(mission: VehicleMissionState, vehicle: VehicleActor): void {
    const dest = this.progress.pickPassengerDestination(vehicle);
    if (!dest) {
      this.resetTaxiToIdle(mission, DROPOFF_RETRY_SEC);
      return;
    }

    this.progress.setMissionDestination(
      mission,
      vehicle,
      dest,
      this.progress.port.getGroundElevationAt(dest.x, dest.y),
    );
    mission.phase = 'driving';
    mission.rewardPlayerId = mission.activePlayerId;
    this.progress.pushEvent('started', mission);
    if (mission.activePlayerId) {
      this.progress.pushNotice(mission.activePlayerId, 'pickup', '乗客を目的地まで運べ！');
    }
  }

  /**
   * タクシー乗客の降車処理を開始する。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   */
  private beginTaxiAlighting(mission: VehicleMissionState, vehicle: VehicleActor): void {
    const [npc] = takePassengers(vehicle, 1);
    this.progress.passengers.letPassengerAlight(vehicle, npc, 2.6);
    mission.npcId = npc.id;
    this.progress.enterAlightingPhase(mission, vehicle);
  }

  /**
   * タクシー乗客の降車完了判定と報酬付与。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   * @param dt 経過時間（秒）
   */
  private stepTaxiAlighting(mission: VehicleMissionState, vehicle: VehicleActor, dt: number): void {
    const npc = mission.npcId ? this.progress.passengers.findNpcById(mission.npcId) : null;
    if (!npc?.alive || npc.state === 'dead') {
      mission.npcId = null;
      mission.hasDestination = false;
      mission.phase = 'idle_taxi';
      if (mission.rewardPlayerId) this.progress.pushNotice(mission.rewardPlayerId, 'busted', 'ミッション失敗！');
      return;
    }

    mission.phaseElapsedSec += dt;
    this.progress.passengers.walkAlightingNpcAway(npc, dt);

    if (mission.phaseElapsedSec < TAXI_ALIGHT_DURATION_SEC || npc.boarding) return;

    // 降車完了：報酬を付与し、NPCを通常市民へ解放（再乗車不可）、次の乗客待ちへ戻る
    this.progress.passengers.releaseAlightedNpc(npc);
    mission.npcId = null;
    const rewardPlayerId = mission.rewardPlayerId ?? mission.activePlayerId ?? mission.ownerId;
    this.progress.grantReward(rewardPlayerId, mission, vehicle, '降車完了！');

    mission.hasDestination = false;
    mission.phase = 'idle_taxi';
    mission.phaseElapsedSec = 0;
    mission.lockedHpRatio = null;
    mission.passengerCooldownSec = TAXI_NEXT_PASSENGER_COOLDOWN_SEC;
  }
}
