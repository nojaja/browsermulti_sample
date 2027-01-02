import type { VehicleActor } from '../../VehicleActor';
import { removePedestrian, seatNpcDriver } from '../../VehicleOccupants';
import type { MissionProgress } from './MissionProgress';
import type { VehicleMissionState } from './MissionTypes';
/**
 * NPCが発進する際、降車したプレイヤーが車両正面にいる場合に踏まない向きへ角度を補正する。
 * @param vehicle 対象車両
 * @param avoidX 避ける対象プレイヤーX座標
 * @param avoidY 避ける対象プレイヤーY座標
 */
function orientAwayFromPlayer(vehicle: VehicleActor, avoidX: number | null, avoidY: number | null): void {
  if (avoidX === null || avoidY === null) return;
  const dx = avoidX - vehicle.x;
  const dy = avoidY - vehicle.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.01 || dist > 8.0) return;
  const toPlayerAngle = Math.atan2(dy, dx);
  const diff = Math.atan2(Math.sin(toPlayerAngle - vehicle.angle), Math.cos(toPlayerAngle - vehicle.angle));
  // プレイヤーが前方±65度以内にいるなら横〜反対方向へ逃がす
  if (Math.abs(diff) < (65 * Math.PI) / 180) {
    const turnSign = diff >= 0 ? -1 : 1;
    vehicle.angle = toPlayerAngle + turnSign * (Math.PI * 0.65);
  }
}
/**
 * 通常車両ミッションの1ティック更新。
 * @param progress 報酬・目的地・乗客の共通処理
 * @param activeMissions 車両別の進行中ミッション
 * @param mission ミッション状態
 * @param vehicle 対象車両
 * @param cancelMission 運転手が倒れた時の中断処理
 * @param dt 経過時間（秒）
 */
export function stepDeliveryMission(
  progress: MissionProgress,
  activeMissions: Map<string, VehicleMissionState>,
  mission: VehicleMissionState,
  vehicle: VehicleActor,
  cancelMission: (id: string, reason: 'npc_dead') => void,
  dt: number,
): void {
  if (!mission.npcId) return;
  const npc = progress.passengers.findNpcById(mission.npcId);
  if (!npc?.alive || npc.state === 'dead') {
    cancelMission(mission.vehicleId, 'npc_dead');
    return;
  }

  if (mission.phase !== 'boarding') return;

  mission.phaseElapsedSec += dt;
  if (!progress.passengers.boardNpc(npc, vehicle, mission, dt, false)) return;

  // NPC乗り込み完了：車両をNPC運転車両へ切り替えて発進させる
  const npcId = mission.npcId;
  activeMissions.delete(mission.vehicleId);
  removePedestrian(progress.port.pedestrians, npc);
  seatNpcDriver(vehicle, npc);

  const rewardPlayerId = mission.rewardPlayerId ?? mission.activePlayerId ?? mission.ownerId;
  progress.grantReward(rewardPlayerId, mission, vehicle, 'ミッションクリア！');
  orientAwayFromPlayer(vehicle, mission.avoidPlayerX, mission.avoidPlayerY);
  progress.port.assignNpcDriver(vehicle, npcId);
}
