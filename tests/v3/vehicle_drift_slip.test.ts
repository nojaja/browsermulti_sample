import { expect, it } from 'vitest';
import { WorldState } from '../../src/game-app/game/WorldState';

describe('ドリフトの横滑り', () => {
  it('1. ドリフト時のスリップし過ぎを抑え、制御可能な横滑り範囲(2〜11m/s)に収まる', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const p1 = world.addPlayer('p1', 'Drifter', false);
    const car = world.spawnVehicle('sports', 300, 300, 0);
    car.z = world.getGroundElevationAt(car.x, car.y);
    car.driverId = p1.id;
    p1.vehicleId = car.id;
    car.vx = 28;
    car.vy = 0;

    let maxLat = 0;
    for (let i = 0; i < 25; i++) {
      world.applyInput('p1', { seq: i + 1, moveX: 1, moveY: 1, aimAngle: 0, actions: 0 });
      world.step(1 / 60);
      const lat = Math.abs(car.vx * -Math.sin(car.angle) + car.vy * Math.cos(car.angle));
      maxLat = Math.max(maxLat, lat);
    }
    expect(maxLat).toBeGreaterThanOrEqual(2.0);
    expect(maxLat).toBeLessThan(11.0);
  });
});
