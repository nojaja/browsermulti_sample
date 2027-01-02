import { describe, expect, it } from 'vitest';
import { buildSyncedVehicleWeapons, syncVehicleDamage } from '../../../src/game-app/net/VehicleStateSync';
import { createMinimalTestWorld } from '../../helpers/world/testMapProject';

describe('車両の詳細状態の同期', () => {
  it('損傷一覧を送らない旧ホストでは現状を維持し、空配列なら無傷に戻す', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const car = world.spawnVehicle('taxi', 40, 40, 0);
    car.hp = 5;
    car.damageMask = 7;
    car.onFire = true;
    syncVehicleDamage(world, undefined);
    expect(car).toMatchObject({ hp: 5, damageMask: 7, onFire: true });
    syncVehicleDamage(world, []);
    expect(car).toMatchObject({ hp: car.maxHp, damageMask: 0, onFire: false });
  });

  it('残弾ゼロの武装車両は非武装車両と区別して送る', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    world.vehicles.clear();
    const car = world.spawnVehicle('taxi', 40, 40, 0);
    world.spawnVehicle('taxi', 60, 40, 0);
    car.vehicleWeapon = 'mine';
    car.vehicleWeaponAmmo = 0;
    expect(buildSyncedVehicleWeapons(world)).toEqual([{ id: car.id, vehicleWeapon: 'mine', vehicleWeaponAmmo: 0 }]);
  });
});
