import type { VehicleMissionState } from '../game/systems/mission/MissionTypes';
import type { WorldState } from '../game/WorldState';

/** 同期用の車両ミッション状態（目的地マーカー・矢印をゲスト・観戦者・リプレイで再現するため） */
export interface SyncedVehicleMission {
  id: string;
  vehicleId: string;
  vehicleCategory: VehicleMissionState['vehicleCategory'];
  mode: VehicleMissionState['mode'];
  ownerId: string;
  destX: number;
  destY: number;
  destZ: number;
  destYaw: number;
  destKind: VehicleMissionState['destKind'];
  /** 目的地マーカーの枠（古いリプレイには無い） */
  marker?: VehicleMissionState['marker'];
  phase: VehicleMissionState['phase'];
  /** バスに乗っている人数（目的地マーカーの色分けと表示に使う。バス以外は無い） */
  onboardPassengerCount?: number;
  /** バスの乗客の定員（バス以外は無い） */
  passengerCapacity?: number;
  /** バスの乗車マーカーを置く停留所 */
  pickupStop?: VehicleMissionState['pickupStop'];
  /** 目的地が無い（バスの乗車マーカーだけを出している）ときだけ false */
  hasDestination?: boolean;
}

/**
 * 目的地または乗車停留所があるアクティブな車両ミッションを同期用配列へ抽出する
 * @param world ホスト側のワールド状態
 * @returns 同期用ミッション一覧
 */
export function buildSyncedVehicleMissions(world: WorldState): SyncedVehicleMission[] {
  const out: SyncedVehicleMission[] = [];
  for (const m of world.vehicleMissions.activeMissions.values()) {
    if (!m.hasDestination && !m.pickupStop) continue;
    out.push({
      id: m.id,
      vehicleId: m.vehicleId,
      vehicleCategory: m.vehicleCategory,
      mode: m.mode,
      ownerId: m.ownerId,
      destX: m.destX,
      destY: m.destY,
      destZ: m.destZ,
      destYaw: m.destYaw,
      destKind: m.destKind,
      marker: m.marker,
      phase: m.phase,
      onboardPassengerCount: m.onboardPassengerCount,
      passengerCapacity: m.passengerCapacity,
      pickupStop: m.pickupStop,
      ...(m.hasDestination ? {} : { hasDestination: false }),
    });
  }
  return out;
}

/**
 * 同期ペイロードのアクティブな車両ミッションをゲスト側ワールドへ反映する
 * @param world ゲスト側のワールド状態
 * @param missions 同期された車両ミッション一覧（未定義なら全消去）
 */
export function syncVehicleMissions(world: WorldState, missions: SyncedVehicleMission[] | undefined): void {
  const target = world.vehicleMissions.activeMissions;
  target.clear();
  if (!Array.isArray(missions)) return;
  for (const m of missions) {
    target.set(m.vehicleId, {
      id: m.id,
      mode: m.mode,
      vehicleId: m.vehicleId,
      vehicleCategory: m.vehicleCategory,
      activePlayerId: m.ownerId,
      rewardPlayerId: m.ownerId,
      ownerId: m.ownerId,
      startX: m.destX,
      startY: m.destY,
      destX: m.destX,
      destY: m.destY,
      destZ: m.destZ,
      destYaw: m.destYaw,
      destKind: m.destKind,
      marker: m.marker,
      distanceMeters: 0,
      npcId: null,
      phase: m.phase,
      onboardPassengerCount: m.onboardPassengerCount,
      passengerCapacity: m.passengerCapacity,
      pickupStop: m.pickupStop,
      phaseElapsedSec: 0,
      lockedHpRatio: null,
      hasDestination: m.hasDestination ?? true,
      avoidPlayerX: null,
      avoidPlayerY: null,
      checkpointsCleared: 0,
    });
  }
}
