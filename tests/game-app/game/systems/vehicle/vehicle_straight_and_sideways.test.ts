import { beforeEach, describe, expect, it } from 'vitest';
import type { PlayerEntity, VehicleActor } from '../../../../../src/game-app/game/WorldTypes';
import { createMinimalTestWorld } from '../../../../helpers/world/testMapProject';
import { driveInput } from '../../../../helpers/game/vehicleDriveFixture';

describe('舵を切らない運転', () => {
  let world: ReturnType<typeof createMinimalTestWorld>;
  let car: VehicleActor;
  let driver: PlayerEntity;

  beforeEach(() => {
    world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    car = world.spawnVehicle('taxi', 50, 50, 0);
    driver = world.addPlayer('driver', 'Driver', false);
    driver.vehicleId = car.id;
    car.driverId = driver.id;
  });

  /**
   * 舵を指定して、アクセルを踏まずに 1 コマ運転する。
   * @param steer 舵
   */
  function drive(steer: number): void {
    world.vehiclePhysics.driveVehicle(driver, car, driveInput(steer, 0), 1 / 60);
  }

  it('直進中は路面からわずかに浮いていても高さを変えず、曲がったときだけ路面に合わせる', () => {
    const ground = world.getGroundElevationAt(50, 50, 0);
    Object.assign(car, { vx: 10, vy: 0, vz: 0, z: ground + 0.02 });
    drive(0);
    expect(car.angle).toBe(0);
    expect(car.z).toBe(ground + 0.02);
    drive(1);
    expect(car.angle).not.toBe(0);
    expect(car.z).toBe(ground);
  });

  it('真横に滑っているだけなら、速くても変速しない', () => {
    Object.assign(car, { vx: 0, vy: 25, gear: 1, shiftTimer: 0 });
    drive(0);
    expect(car).toMatchObject({ gear: 1, shiftTimer: 0 });
    Object.assign(car, { vx: 25, vy: 0, gear: 1, shiftTimer: 0 });
    drive(0);
    expect(car.gear).toBeGreaterThan(1);
  });
});
