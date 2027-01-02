import type { VehicleActor } from '../../VehicleActor';
import { pickForwardRoadDestination } from './MissionDestinations';
import { isAtMissionDestination } from './MissionMarkerFrame';
import type { MissionProgress } from './MissionProgress';
import type { VehicleMissionState } from './MissionTypes';
/** ADトラックの通過判定半径（m） */
export const ADTRUCK_PASS_RADIUS_METERS = 7.5;
/**
 * ADトラックの通過判定と次チェックポイント生成。
 * @param progress 報酬・目的地・乗客の共通処理
 * @param activeMissions 車両別の進行中ミッション
 * @param mission ミッション状態
 * @param vehicle ADトラック車両
 */
export function stepAdTruckMission(
  progress: MissionProgress,
  activeMissions: Map<string, VehicleMissionState>,
  mission: VehicleMissionState,
  vehicle: VehicleActor,
): void {
  if (!mission.activePlayerId) return;
  if (!isAtMissionDestination(mission, vehicle.x, vehicle.y, ADTRUCK_PASS_RADIUS_METERS)) return;

  progress.grantReward(mission.activePlayerId, mission, vehicle, '宣伝通過！');
  mission.checkpointsCleared += 1;

  const next = pickForwardRoadDestination(progress.port, vehicle.x, vehicle.y, vehicle.angle);
  if (!next) {
    activeMissions.delete(mission.vehicleId);
    return;
  }
  mission.id = progress.port.nextEntityId('mission');
  progress.setMissionDestination(mission, vehicle, next, progress.port.getGroundElevationAt(next.x, next.y));
  progress.pushEvent('started', mission);
}
