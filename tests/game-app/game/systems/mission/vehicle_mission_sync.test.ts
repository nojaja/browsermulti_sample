import { describe, expect, it } from 'vitest';
import type { VehicleMissionState } from '../../../../../src/game-app/game/systems/mission/MissionTypes';
import { applyWorldSyncPayload, buildWorldSyncPayload } from '../../../../../src/game-app/net/PeerSync';
import { buildSyncedVehicleMissions, syncVehicleMissions } from '../../../../../src/game-app/net/VehicleMissionSync';
import { createMinimalTestWorld } from '../../../../helpers/world/testMapProject';

/**
 * 同期対象になる進行中のミッションを作る。
 * @param overrides シナリオ別の変更項目
 * @returns ホスト側のミッション状態
 */
function mission(overrides: Partial<VehicleMissionState> = {}): VehicleMissionState {
  return {
    id: 'm_1',
    mode: 'delivery',
    vehicleId: 'veh_1',
    vehicleCategory: 'taxi',
    activePlayerId: 'p1',
    rewardPlayerId: 'p1',
    ownerId: 'p1',
    startX: 0,
    startY: 0,
    destX: 120,
    destY: 85,
    destZ: 1.5,
    destYaw: 0.75,
    destKind: 'parking',
    marker: { x: 121, y: 86, yaw: 0.75, size: 14 },
    distanceMeters: 100,
    npcId: null,
    phase: 'driving',
    onboardPassengerCount: 3,
    phaseElapsedSec: 0,
    lockedHpRatio: null,
    hasDestination: true,
    avoidPlayerX: null,
    avoidPlayerY: null,
    checkpointsCleared: 0,
    ...overrides,
  };
}

describe('車両ミッションの同期', () => {
  it('降車地点がないバスでも乗車マーカーと定員を送信し、目的地なしを明示する', () => {
    const host = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const guest = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const pickupStop = { key: 's', x: 5, y: 6, z: 0, yaw: 0, marker: { x: 5, y: 7, yaw: 0, size: 13 } };
    host.vehicleMissions.activeMissions.set(
      'veh_1',
      mission({
        mode: 'bus',
        vehicleCategory: 'bus',
        hasDestination: false,
        passengerCapacity: 12,
        pickupStop,
      }),
    );
    const payload = buildSyncedVehicleMissions(host);
    expect(payload[0]).toMatchObject({ hasDestination: false, passengerCapacity: 12, pickupStop });
    syncVehicleMissions(guest, JSON.parse(JSON.stringify(payload)));
    expect(guest.vehicleMissions.activeMissions.get('veh_1')).toMatchObject({
      hasDestination: false,
      passengerCapacity: 12,
      pickupStop,
    });
  });

  it('旧形式でマーカーと目的地フラグがない場合は目的地ありとして復元する', () => {
    const guest = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    syncVehicleMissions(guest, [
      {
        id: 'm',
        vehicleId: 'v',
        vehicleCategory: 'taxi',
        mode: 'taxi',
        ownerId: 'p',
        destX: 10,
        destY: 20,
        destZ: 0,
        destYaw: 0,
        destKind: 'sidewalk',
        phase: 'driving',
      },
    ]);
    expect(guest.vehicleMissions.activeMissions.get('v')).toMatchObject({
      hasDestination: true,
      marker: undefined,
      activePlayerId: 'p',
      rewardPlayerId: 'p',
    });
  });

  it('目的地が確定した車両ミッションが world_sync でゲストへ同期され、終了時は消去される', () => {
    const hostWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const guestWorld = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const hostP = hostWorld.addPlayer('p1', 'Host', false, 0);
    const guestP = guestWorld.addPlayer('p1', 'Host', false, 0);
    hostP.vehicleId = 'veh_1';
    guestP.vehicleId = 'veh_1';

    const missions = hostWorld.vehicleMissions.activeMissions;
    missions.set(
      'veh_wait',
      mission({
        id: 'm_wait',
        mode: 'taxi',
        vehicleId: 'veh_wait',
        phase: 'waiting_passenger',
        hasDestination: false,
      }),
    );
    missions.set('veh_1', mission());

    const payload = buildWorldSyncPayload(hostWorld);
    expect(payload.activeMissions).toHaveLength(1);
    expect(payload.activeMissions?.[0]).not.toHaveProperty('hasDestination');
    expect(payload.activeMissions?.[0]).toMatchObject({ id: 'm_1', vehicleId: 'veh_1', destX: 120, destY: 85 });

    applyWorldSyncPayload(guestWorld, JSON.parse(JSON.stringify(payload)));
    const synced = guestWorld.vehicleMissions.getMission('p1');
    expect(synced).toMatchObject({
      id: 'm_1',
      mode: 'delivery',
      vehicleId: 'veh_1',
      destX: 120,
      destY: 85,
      destZ: 1.5,
      destYaw: 0.75,
      marker: { x: 121, y: 86, yaw: 0.75, size: 14 },
      onboardPassengerCount: 3,
      hasDestination: true,
    });

    // ホストでミッションが終了したらゲスト側からも消える
    hostWorld.vehicleMissions.activeMissions.clear();
    applyWorldSyncPayload(guestWorld, buildWorldSyncPayload(hostWorld));
    expect(guestWorld.vehicleMissions.getMission('p1')).toBeNull();
  });
});
