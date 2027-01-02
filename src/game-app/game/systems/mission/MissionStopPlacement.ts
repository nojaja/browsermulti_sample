import type { VehicleActor } from '../../VehicleActor';
import { isInsidePlayableArea, resolvePlayableBounds, resolveSafeSidePosition } from './MissionDestinations';
import { type MissionMarkerFrame, missionVehicleLength, resolveMissionMarkerFrame } from './MissionMarkerFrame';
import type { MissionDestinationCandidate, MissionWorldPort } from './MissionTypes';
import { findOffRoadSpot, findSidewalkSpot, type WaitingSpotQuery } from './MissionWaitingSpot';
/** 車両ミッションの目的地枠と、その周辺で乗客が待つ位置を決める。 */
export class MissionStopPlacement {
  /** 地形照会と車両情報を設定する。
   * @param port ワールド状態への窓口
   */
  constructor(private readonly port: MissionWorldPort) {}
  /**
   * 目的地マーカーの枠を決める。
   * @param vehicle 対象車両
   * @param dest 目的地
   * @returns 枠
   */
  resolveMarkerFrame(vehicle: VehicleActor, dest: MissionDestinationCandidate): MissionMarkerFrame {
    return resolveMissionMarkerFrame(this.port, dest, missionVehicleLength(vehicle, this.port.vehicles));
  }

  /**
   * 待機NPCの立ち位置を決める。車道の目的地では近くの歩道、それ以外は枠のすぐ外にし、車道の上には立たせない。
   * @param vehicle 対象車両
   * @param dest 目的地
   * @returns 立ち位置
   */
  resolveWaitingPosition(vehicle: VehicleActor, dest: MissionDestinationCandidate): { x: number; y: number } {
    const frame = this.resolveMarkerFrame(vehicle, dest);
    const query = this.waitingSpotQuery();
    if (!query) return this.resolveBesideFrame(frame, dest);
    if (dest.kind !== 'road') {
      const beside = this.resolveBesideFrame(frame, dest);
      if (!query.surfaces.isRoad(beside.x, beside.y)) return beside;
    }
    return (
      findSidewalkSpot(query, frame, dest) ?? findOffRoadSpot(query, frame) ?? this.resolveBesideFrame(frame, dest)
    );
  }

  /**
   * NPC の立ち位置を探すための、路面と障害物の情報を返す。
   * @returns 路面と障害物（路面の情報が無いマップでは null）
   */
  waitingSpotQuery(): WaitingSpotQuery | null {
    const surfaces = this.port.roadSurfaces;
    if (!surfaces) return null;
    const bounds = resolvePlayableBounds(this.port);
    const margin = bounds?.hasBorder ? 1.5 : 0;
    return {
      surfaces,
      /**
       * プレイ範囲の中で、障害物に当たらない地点か
       * @param x X座標
       * @param y Y座標
       * @returns 立てるなら true
       */
      canStand: (x, y) => isInsidePlayableArea(x, y, bounds, margin) && !this.port.isPointBlocked(x, y, 0.5),
    };
  }

  /**
   * 目的地マーカーの枠のすぐ外（目的地に近い側）の地点を返す。
   * @param frame 枠
   * @param dest 目的地
   * @returns 地点
   */
  resolveBesideFrame(frame: MissionMarkerFrame, dest: MissionDestinationCandidate): { x: number; y: number } {
    const { x, y, yaw, size } = frame;
    // 車道いっぱいの枠では、目的地の車線がある側の歩道で待たせる（反対側だと車道を渡り切れない）
    const across = (dest.y - y) * Math.cos(yaw) - (dest.x - x) * Math.sin(yaw);
    return resolveSafeSidePosition(this.port, x, y, across < -0.01 ? yaw + Math.PI : yaw, size * 0.5 + 1.2);
  }
}
