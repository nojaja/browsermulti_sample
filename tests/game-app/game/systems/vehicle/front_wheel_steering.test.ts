import { describe, expect, it } from 'vitest';
import { VEHICLES } from '../../../../../src/game-app/game/constants';
import {
  frontWheelAngle,
  pullVelocityByFrontWheel,
  REAR_AXLE_RATIO,
  steerNpcByFrontWheel,
  turnAroundRearAxle,
  wheelbaseOf,
  yawFromFrontWheel,
} from '../../../../../src/game-app/game/systems/vehicle/FrontWheelSteering';
import type { VehicleActor } from '../../../../../src/game-app/game/WorldTypes';
import { InputAction } from '../../../../../src/game-app/input/InputManager';
import { createDriveFixture, driveInput, makeDrivePlayer, makeDriveVehicle } from '../../../../helpers/game/vehicleDriveFixture';

const DT = 1 / 30;
const TAXI = VEHICLES.taxi;

/**
 * 後輪軸の位置を求める
 * @param v 車両
 * @returns 後輪軸のワールド座標
 */
function rearAxle(v: VehicleActor): { x: number; y: number } {
  const d = VEHICLES[v.category].lengthMeters * REAR_AXLE_RATIO;
  return { x: v.x - Math.cos(v.angle) * d, y: v.y - Math.sin(v.angle) * d };
}

/**
 * 前輪操舵だけで全舵 1 秒走らせたときの旋回角を求める
 * @param category 車種
 * @param speed 車速 [m/s]
 * @returns 旋回角 [rad]
 */
function yawPerSec(category: 'compact' | 'taxi' | 'bus', speed: number): number {
  const spec = VEHICLES[category];
  return yawFromFrontWheel(frontWheelAngle(1, speed, spec), speed, spec.lengthMeters, 1);
}

describe('前輪操舵の計算', () => {
  it('低速の旋回半径は速度によらずホイールベースで決まり、長い車ほど大回りになる', () => {
    for (const speed of [1, 3, 5]) {
      expect(speed / yawPerSec('taxi', speed)).toBeCloseTo(wheelbaseOf(TAXI.lengthMeters), 9);
    }
    expect(3 / yawPerSec('bus', 3)).toBeGreaterThan(3 / yawPerSec('compact', 3));
  });

  it('高速では舵角が浅くなり、旋回の速さは turnRate で頭打ちになる', () => {
    expect(frontWheelAngle(1, 30, TAXI)).toBeLessThan(frontWheelAngle(1, 15, TAXI));
    expect(yawPerSec('taxi', 15)).toBeCloseTo(TAXI.turnRate, 9);
    expect(yawPerSec('taxi', 30)).toBeCloseTo(TAXI.turnRate, 9);
  });

  it('前輪が転がらなければ曲がらず、後退では逆に曲がる', () => {
    expect(yawPerSec('taxi', 0)).toBe(0);
    expect(yawPerSec('taxi', -3)).toBeCloseTo(-yawPerSec('taxi', 3), 9);
    expect(frontWheelAngle(-1, 3, TAXI)).toBeCloseTo(-Math.PI / 4, 9);
  });

  it('向きを変えても後輪軸は動かず、車体中心が曲がる側へ引かれる', () => {
    const v = makeDriveVehicle({ x: 5, y: 7, angle: 0 });
    const before = rearAxle(v);
    turnAroundRearAxle(v, 0.3, TAXI.lengthMeters);
    expect(rearAxle(v).x).toBeCloseTo(before.x, 9);
    expect(rearAxle(v).y).toBeCloseTo(before.y, 9);
    expect(v.angle).toBeCloseTo(0.3, 9);
    expect(v.y).toBeGreaterThan(7);
  });

  it('前輪の横力は速さを変えずに進行方向だけを旋回側へ曲げる', () => {
    const v = makeDriveVehicle({ vx: 6, vy: 8 });
    pullVelocityByFrontWheel(v, 0.2);
    expect(Math.hypot(v.vx, v.vy)).toBeCloseTo(10, 9);
    expect(Math.atan2(v.vy, v.vx) - Math.atan2(8, 6)).toBeCloseTo((0.2 * 0.34) / 0.66, 9);
  });

  it('NPC も止まったままは回らず、走る速さに応じた角度までしか曲がらない', () => {
    const v = makeDriveVehicle();
    steerNpcByFrontWheel(v, 1, 0, DT);
    expect(v.angle).toBe(0);
    steerNpcByFrontWheel(v, -1, 3, DT);
    expect(v.angle).toBeCloseTo((-3 * Math.sqrt(3) * DT) / wheelbaseOf(TAXI.lengthMeters), 9);
    const slight = makeDriveVehicle();
    steerNpcByFrontWheel(slight, 0.01, 10, DT);
    expect(slight.angle).toBeCloseTo(0.01, 9);
  });
});

describe('プレイヤー車両の前輪操舵', () => {
  it('停車中にハンドルを切っても車体は回らない', () => {
    const f = createDriveFixture();
    const v = makeDriveVehicle();
    for (let i = 0; i < 30; i++) f.ctrl.driveVehicle(makeDrivePlayer(), v, driveInput(1), DT);
    expect(v).toMatchObject({ x: 0, y: 0, angle: 0 });
  });

  it('通常旋回では進行方向も曲がり、ハンドブレーキ中は進行方向を保って車体を振り出す', () => {
    const grip = makeDriveVehicle({ vx: 12 });
    const slide = makeDriveVehicle({ vx: 12 });
    createDriveFixture().ctrl.driveVehicle(makeDrivePlayer(), grip, driveInput(1), DT);
    createDriveFixture().ctrl.driveVehicle(makeDrivePlayer(), slide, driveInput(1, 0, InputAction.JUMP_HANDBRAKE), DT);
    expect(grip.vy).toBeGreaterThan(0);
    expect(slide.vy).toBe(0);
    expect(slide.angle).toBeGreaterThan(grip.angle);
  });

  it('履帯の戦車は車体中心まわりに回り、砲塔も同じだけ回る', () => {
    const v = makeDriveVehicle({ category: 'tank', vx: 6 });
    createDriveFixture().ctrl.driveVehicle(makeDrivePlayer(), v, driveInput(1), DT);
    expect(v.angle).toBeCloseTo(0.45 * VEHICLES.tank.turnRate * DT, 9);
    expect(v.turretAngle).toBeCloseTo(v.angle, 9);
    expect([v.x, v.y]).toEqual([0, 0]);
  });
});
