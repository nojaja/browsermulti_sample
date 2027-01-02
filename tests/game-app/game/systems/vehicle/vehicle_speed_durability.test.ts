import { describe, expect, it } from 'vitest';
import { VEHICLES, type VehicleCategory } from '../../../../../src/game-app/game/constants';
import { WorldState } from '../../../../../src/game-app/game/WorldState';
import { buildParkTileRoles, createMinimalTestWorld, createTestMapProject } from '../../../../helpers/world/testMapProject';
import { testMatchConfig } from '../../../../helpers/world/testMatchConfig';

/**
 * 指定車種をアクセル全開で走らせた到達速度
 * @param w ワールド（使い回す）
 * @param category 車種
 * @param seconds 走行秒数
 * @returns 最大到達速度 [m/s]
 */
function measureTopSpeed(w: WorldState, category: VehicleCategory, seconds: number): number {
  w.vehicles.clear();
  const p = w.players.get('p1') ?? w.addPlayer('p1', 'A', false);
  const v = w.spawnVehicle(category, 300, 300, 0);
  v.isNpc = false;
  v.npcDriver = null;
  v.driverId = p.id;
  p.vehicleId = v.id;
  let top = 0;
  for (let i = 0; i < seconds * 60; i++) {
    // 建物との衝突を避けるため位置と向きは固定し、速度の伸びだけを測る
    v.x = 300;
    v.y = 300;
    v.angle = 0;
    v.z = w.getGroundElevationAt(300, 300);
    w.applyInput('p1', { seq: i, moveX: 0, moveY: -1, aimAngle: 0, actions: 0 });
    w.step(1 / 60);
    top = Math.max(top, Math.hypot(v.vx, v.vy));
  }
  return top;
}

const ROAD_VEHICLES = (Object.keys(VEHICLES) as VehicleCategory[]).filter(
  (c) => c !== 'train' && c !== 'train_middle' && !VEHICLES[c].isTrailer,
);

describe('車両の最高速・耐久度 (collision_dent_shadow_and_vehicle_tuning_spec §5)', () => {
  it('全車種がアクセル全開で maxSpeed の 95% 以上に届く（前進抵抗で頭打ちにならない）', () => {
    const project = createTestMapProject({ chunksX: 2, chunksY: 2, tileRoles: buildParkTileRoles(2, 2) });
    const w = new WorldState(
      testMatchConfig({ targetValue: 0, timeLimitSec: 0 }),
      { project },
    );
    for (const c of ROAD_VEHICLES) {
      expect(measureTopSpeed(w, c, 12), c).toBeGreaterThanOrEqual(VEHICLES[c].maxSpeed * 0.95);
    }
  });

  it('加速度は前進抵抗で頭打ちにならない下限 0.75 × maxSpeed 以上', () => {
    for (const c of ROAD_VEHICLES) expect(VEHICLES[c].accel, c).toBeGreaterThanOrEqual(VEHICLES[c].maxSpeed * 0.75);
  });

  it('主要車種の最高速と耐久値を見直した値にする', () => {
    expect(VEHICLES.sports.maxSpeed).toBe(50);
    expect(VEHICLES.police.maxSpeed).toBe(42);
    expect(VEHICLES.taxi.maxSpeed).toBe(34);
    expect(VEHICLES.bus.maxSpeed).toBe(27);
    expect(VEHICLES.tank.maxSpeed).toBe(24);
    expect(VEHICLES.taxi.maxHp).toBe(260);
    expect(VEHICLES.sports.maxHp).toBe(230);
    expect(VEHICLES.tank.maxHp).toBe(1500);
    expect(VEHICLES.train.maxHp).toBe(Infinity);
  });

  it('車載機関銃の弾は車両の速度を加えて撃ち出す', () => {
    const w = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    w.vehicles.clear();
    const p = w.addPlayer('p1', 'A', false);
    const v = w.spawnVehicle('sports', 300, 300, 0);
    v.driverId = p.id;
    p.vehicleId = v.id;
    v.vx = 40;
    v.vy = 0;
    (w.vehiclePhysics as unknown as { fireVehicleMachineGun: (p: unknown, v: unknown) => void }).fireVehicleMachineGun(
      p,
      v,
    );
    const prj = w.projectiles[w.projectiles.length - 1];
    expect(prj.vx).toBeCloseTo(48 + 40, 6);
  });
});
