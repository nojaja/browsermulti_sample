import { describe, expect, it } from 'vitest';
import { VEHICLES } from '../../../../../src/game-app/game/constants';
import {
  attachTrailerPair,
  computeInitialTrailerPose,
  detachTrailerPair,
  findReattachableTrailer,
  getTractorCouplerWorldPos,
  getTrailerKingpinWorldPos,
  stepAttachedTrailer,
  TRAILER_MAX_ARTICULATION_RAD,
  tryAttachTrailerOnContact,
} from '../../../../../src/game-app/game/systems/vehicle/TrailerArticulation';
import { createVehicleActor } from '../../../../../src/game-app/game/VehicleActor';
import { InputAction } from '../../../../../src/game-app/input/InputManager';
import { createDriveFixture, driveInput, makeDrivePlayer } from '../../../../helpers/game/vehicleDriveFixture';

describe('セミトレーラ連結・牽引・切り離し', () => {
  it('truck はトラクタヘッド、truck_trailer はセミトレーラとして定義されている', () => {
    expect(VEHICLES.truck.specialAction).toBe('detach_trailer');
    expect(VEHICLES.truck.trailer?.category).toBe('truck_trailer');
    expect(VEHICLES.truck.trailer?.couplerOffsetMeters).toBeCloseTo(-1.45, 5);
    expect(VEHICLES.truck_trailer.isTrailer).toBe(true);
    expect(VEHICLES.truck_trailer.trafficBucket).toBe('none');
    expect(VEHICLES.truck_trailer.kingpinOffsetMeters).toBeCloseTo(5.5, 5);
  });

  it('初期連結ポーズでカプラとキングピンが一致する', () => {
    const tractor = createVehicleActor('truck', 'tr_1', 1, 10, 20, Math.PI / 4);
    const pose = computeInitialTrailerPose(tractor, 'truck_trailer');
    expect(pose).not.toBeNull();
    const trailer = createVehicleActor('truck_trailer', 'tl_1', 2, pose!.x, pose!.y, pose!.angle);
    const coupler = getTractorCouplerWorldPos(tractor)!;
    const kingpin = getTrailerKingpinWorldPos(trailer)!;
    expect(kingpin.x).toBeCloseTo(coupler.x, 5);
    expect(kingpin.y).toBeCloseTo(coupler.y, 5);
  });

  it('トラクタが前進・旋回するとトレーラがカプラに追従し、関節角が制限内に収まる', () => {
    const tractor = createVehicleActor('truck', 'tr_1', 1, 0, 0, 0);
    const pose = computeInitialTrailerPose(tractor, 'truck_trailer')!;
    const trailer = createVehicleActor('truck_trailer', 'tl_1', 2, pose.x, pose.y, pose.angle);
    attachTrailerPair(tractor, trailer);

    // トラクタを大きく左へ旋回させながら前進
    for (let i = 0; i < 40; i++) {
      tractor.x += Math.cos(tractor.angle) * 0.4;
      tractor.y += Math.sin(tractor.angle) * 0.4;
      tractor.angle += 0.06;
      stepAttachedTrailer(tractor, trailer, 0.05, () => 0);
    }

    const coupler = getTractorCouplerWorldPos(tractor)!;
    const kingpin = getTrailerKingpinWorldPos(trailer)!;
    expect(kingpin.x).toBeCloseTo(coupler.x, 4);
    expect(kingpin.y).toBeCloseTo(coupler.y, 4);

    let diff = trailer.angle - tractor.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    expect(Math.abs(diff)).toBeLessThanOrEqual(TRAILER_MAX_ARTICULATION_RAD + 1e-6);
  });

  it('特殊キー押下で切り離し、非押下で接続部が接触すると再接続する', () => {
    const f = createDriveFixture();
    const tractor = createVehicleActor('truck', 'tr_1', 1, 0, 0, 0);
    const pose = computeInitialTrailerPose(tractor, 'truck_trailer')!;
    const trailer = createVehicleActor('truck_trailer', 'tl_1', 2, pose.x, pose.y, pose.angle);
    attachTrailerPair(tractor, trailer);
    f.world.vehicles.set(tractor.id, tractor);
    f.world.vehicles.set(trailer.id, trailer);
    const p = makeDrivePlayer({ vehicleId: tractor.id });

    // SPECIAL 押下で切り離し
    f.ctrl.driveVehicle(p, tractor, driveInput(0, 0, InputAction.SPECIAL), 0.05);
    expect(tractor.attachedTrailerId).toBeNull();
    expect(trailer.towingTractorId).toBeNull();

    // SPECIAL 非押下かつ接触距離内で再接続
    f.ctrl.driveVehicle(p, tractor, driveInput(0, 0, 0), 0.05);
    expect(tractor.attachedTrailerId).toBe(trailer.id);
    expect(trailer.towingTractorId).toBe(tractor.id);

    // 離れている場合は再接続しない
    detachTrailerPair(tractor, trailer);
    tractor.x += 5.0;
    expect(findReattachableTrailer(tractor, f.world.vehicles.values())).toBeNull();
  });

  it('トラクタ後端とトレーラ前端がOBB接触する位置（距離2.10m）で特殊キー非押下なら押し戻されず連結する', () => {
    const tractor = createVehicleActor('truck', 'tr_1', 1, 0, 0, 0);
    // トラクタ後端 (-2.80) とトレーラ前端 (+6.25) がちょうど接する中心間距離 = 9.05m
    const trailer = createVehicleActor('truck_trailer', 'tl_1', 2, -9.05, 0, 0);

    // 特殊キー押下中は再接続しない
    tractor.detachTrailerHeld = true;
    expect(tryAttachTrailerOnContact(tractor, trailer)).toBe(false);
    expect(tractor.attachedTrailerId).toBeNull();

    // 特殊キー非押下ならカプラ〜キングピン距離 2.10m で連結する
    tractor.detachTrailerHeld = false;
    expect(tryAttachTrailerOnContact(tractor, trailer)).toBe(true);
    expect(tractor.attachedTrailerId).toBe(trailer.id);
    expect(trailer.towingTractorId).toBe(tractor.id);
  });

  it('セミトレーラ単体には乗車できない', () => {
    const f = createDriveFixture();
    const trailer = createVehicleActor('truck_trailer', 'tl_1', 2, 0, 0, 0);
    f.world.vehicles.set(trailer.id, trailer);
    const p = makeDrivePlayer({ x: 0, y: 0, vehicleId: null });
    expect(f.ctrl.hasEnterableVehicleNear(p)).toBe(false);
  });

  it('戦車乗車時は InputAction.FIRE（スマホのスワイプ射撃）で主砲を発射できる', () => {
    const f = createDriveFixture();
    Object.assign(f.world, { recentShots: [] });
    const tank = createVehicleActor('tank', 'tk_1', 10, 0, 0, 0);
    f.world.vehicles.set(tank.id, tank);
    const p = makeDrivePlayer({ vehicleId: tank.id });

    f.ctrl.driveVehicle(p, tank, driveInput(0, 0, InputAction.FIRE), 0.05);
    expect(f.world.projectiles.length).toBeGreaterThan(0);
    expect(tank.vehicleFireCooldown).toBeGreaterThan(0);
  });
});
