import { CHUNK_METERS } from '../../../../domain/schema/mapSchema';
import type { VehicleActor } from '../../VehicleActor';
import type { HudNoticeEvent } from '../../WorldTypes';
import { pickMissionDestination } from './MissionDestinations';
import { MissionPassengers } from './MissionPassengers';
import { computeVehicleMissionReward } from './MissionRules';
import { MissionStopPlacement } from './MissionStopPlacement';
import type {
  MissionDestinationCandidate,
  MissionWorldPort,
  VehicleMissionEvent,
  VehicleMissionState,
} from './MissionTypes';
/** タクシー・停車とみなす速度上限（m/s） */
export const TAXI_STOP_SPEED_MPS = 1.2;
/** 乗客を降ろす地点が見つからなかったときに選び直すまでの秒数 */
export const DROPOFF_RETRY_SEC = 1.0;

/** 乗客を降ろす地点までの最小距離の候補（m）。狭いマップで見つからなければ順に縮める */
const PASSENGER_DESTINATION_MIN_DISTANCES_METERS = [CHUNK_METERS, CHUNK_METERS / 2, CHUNK_METERS / 4, 20] as const;
/** タクシー乗客の降車完了所要時間（秒） */
export const TAXI_ALIGHT_DURATION_SEC = 1.2;

/** 目的地と乗客の状態を共有し、報酬と通知を発行する。 */
export class MissionProgress {
  readonly recentEvents: VehicleMissionEvent[] = [];
  readonly passengers: MissionPassengers;
  readonly placement: MissionStopPlacement;

  /**
   * @param port ワールド状態アクセスポート
   */
  constructor(readonly port: MissionWorldPort) {
    this.placement = new MissionStopPlacement(port);
    this.passengers = new MissionPassengers(port);
  }

  /**
   * ミッションの目的地（マーカー）を設定する。
   * @param mission ミッション状態
   * @param vehicle 対象車両
   * @param dest 目的地
   * @param destZ 目的地の高さ
   */
  setMissionDestination(
    mission: VehicleMissionState,
    vehicle: VehicleActor,
    dest: MissionDestinationCandidate,
    destZ: number,
  ): void {
    mission.startX = vehicle.x;
    mission.startY = vehicle.y;
    mission.destX = dest.x;
    mission.destY = dest.y;
    mission.destZ = destZ;
    mission.destYaw = dest.yaw;
    mission.destKind = dest.kind;
    mission.marker = this.placement.resolveMarkerFrame(vehicle, dest);
    mission.distanceMeters = Math.hypot(dest.x - vehicle.x, dest.y - vehicle.y);
    mission.phaseElapsedSec = 0;
    mission.hasDestination = true;
  }

  /**
   * 乗客を降ろす地点を選ぶ。1 チャンク以上離れた地点が無いマップでは、近い地点からも選ぶ。
   * @param vehicle 対象車両
   * @returns 降車地点（候補が無ければ null）
   */
  pickPassengerDestination(vehicle: VehicleActor): MissionDestinationCandidate | null {
    for (const minDistance of PASSENGER_DESTINATION_MIN_DISTANCES_METERS) {
      const dest = pickMissionDestination(this.port, vehicle.x, vehicle.y, minDistance);
      if (dest) return dest;
    }
    return null;
  }

  /**
   * タクシー目的地停車時の乗客降車フェーズ開始。
   * @param mission ミッション状態
   * @param vehicle タクシー車両
   */
  /**
   * 降車フェーズへ遷移し、報酬対象と車両 HP 比率を記録する。
   * @param mission ミッション状態
   * @param vehicle 対象車両
   */
  enterAlightingPhase(mission: VehicleMissionState, vehicle: VehicleActor): void {
    mission.phase = 'alighting';
    mission.phaseElapsedSec = 0;
    mission.rewardPlayerId = mission.activePlayerId;
    mission.lockedHpRatio = vehicle.maxHp > 0 ? Math.max(0, Math.min(1, vehicle.hp / vehicle.maxHp)) : 0;
  }
  /**
   * 報酬計算・加算・ポップアップ・通知・完了イベントを発行する。
   * @param playerId 受取プレイヤーID
   * @param mission 対象ミッション
   * @param vehicle 対象車両
   * @param label 通知見出し
   * @param passengerCountMultiplier 降車人数に応じた報酬倍率（バス以外は 1）
   */
  grantReward(
    playerId: string,
    mission: VehicleMissionState,
    vehicle: VehicleActor,
    label: string,
    passengerCountMultiplier = 1,
  ): void {
    const hpRatio =
      mission.lockedHpRatio ?? (vehicle.maxHp > 0 ? Math.max(0, Math.min(1, vehicle.hp / vehicle.maxHp)) : 0);
    const baseReward = computeVehicleMissionReward({
      category: mission.vehicleCategory,
      vehicleHpRatio: hpRatio,
      distanceMeters: mission.distanceMeters,
    });
    const mul = Math.max(1, Math.floor(passengerCountMultiplier));
    const reward = Math.max(100, Math.round((baseReward * mul) / 10) * 10);
    this.port.addActionPoints(playerId, reward);
    this.port.recentScorePopups.push({
      x: mission.destX,
      y: mission.destY,
      z: mission.destZ + 1.2,
      amount: reward,
      category: 'mission_complete',
    });
    this.pushNotice(playerId, 'pickup', `${label} +$${reward.toLocaleString()}`);
    this.recentEvents.push({
      ownerId: playerId,
      vehicleId: mission.vehicleId,
      missionId: mission.id,
      type: 'completed',
      x: mission.destX,
      y: mission.destY,
      z: mission.destZ,
      yaw: mission.destYaw,
      reward,
    });
  }

  /**
   * HUD通知を積むヘルパー。
   * @param playerId 対象プレイヤーID
   * @param kind 通知種別
   * @param text 表示テキスト
   */
  pushNotice(playerId: string, kind: HudNoticeEvent['kind'], text: string): void {
    this.port.recentHudNotices.push({ playerId, kind, text });
  }

  /**
   * ミッションイベントを積むヘルパー。
   * @param type イベント種別
   * @param mission ミッション状態
   */
  pushEvent(type: VehicleMissionEvent['type'], mission: VehicleMissionState): void {
    this.recentEvents.push({
      ownerId: mission.activePlayerId ?? mission.ownerId,
      vehicleId: mission.vehicleId,
      missionId: mission.id,
      type,
      x: mission.destX,
      y: mission.destY,
      z: mission.destZ,
      yaw: mission.destYaw,
    });
  }
}
