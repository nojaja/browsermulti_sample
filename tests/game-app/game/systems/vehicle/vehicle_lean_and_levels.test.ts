import { describe, expect, it } from 'vitest';
import { VEHICLES, type VehicleCategory } from '../../../../../src/game-app/game/constants';
import { stepVehicleLeanAngle } from '../../../../../src/game-app/game/systems/vehicle/VehicleLean';
import {
  deckLevelOf,
  isAboveStreet,
  isOffFloor,
  isOtherLevel,
  reachesLevel,
} from '../../../../../src/game-app/game/systems/vehicle/VehicleLevels';
import type { VehicleActor } from '../../../../../src/game-app/game/WorldTypes';
import { makeDriveVehicle } from '../../../../helpers/game/vehicleDriveFixture';

/** 傾く車種 */
const BIKE = (Object.keys(VEHICLES) as VehicleCategory[]).find((id) => (VEHICLES[id].leanMaxRad ?? 0) > 0)!;
/** 傾きの上限 [rad] */
const MAX = VEHICLES[BIKE].leanMaxRad ?? 0;
/** 車の向き（cos と sin の符号・大きさがどちらも違う角度） */
const HEADING = 2;
/** 1 コマの時間 [s] */
const DT = 0.1;
/** 1 コマで目標へ近づく割合 */
const FOLLOW = 1 - Math.exp(-1);

/**
 * 前進の速さと条件から、1 コマ後の傾きを上限に対する比率で返す（直立から始める）。
 * @param speed 前進の速さ [m/s]（後退は負）
 * @param over 車両の条件
 * @param dt 経過時間 [s]
 * @returns 目標の傾きの、上限に対する比率
 */
function leanTarget(speed: number, over: Partial<VehicleActor>, dt = DT): number {
  const angle = over.angle ?? HEADING;
  const v = makeDriveVehicle({
    category: BIKE,
    driverId: 'p1',
    leanAngle: 0,
    leanSteerInput: 0,
    angle,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    ...over,
  });
  stepVehicleLeanAngle(v, dt);
  expect(v.leanSteerInput).toBe(0);
  expect(v.prevLeanAngleHeading).toBe(angle);
  return v.leanAngle / MAX / (1 - Math.exp(-10 * dt));
}

describe('運転者の舵による傾き', () => {
  it.each([
    { speed: 0, steer: 1, ratio: 0.35 },
    { speed: 6, steer: 1, ratio: 0.675 },
    { speed: 12, steer: 1, ratio: 1 },
    { speed: 30, steer: 1, ratio: 1 },
    { speed: 12, steer: -0.5, ratio: -0.5 },
    { speed: 12, steer: 3, ratio: 1 },
    { speed: 12, steer: -3, ratio: -1 },
    { speed: -0.4, steer: 1, ratio: 0.35 + (0.65 * 0.4) / 12 },
    { speed: -6, steer: 1, ratio: -0.675 },
  ])('$speed m/s で舵 $steer なら上限の $ratio 倍', ({ speed, steer, ratio }) => {
    expect(leanTarget(speed, { leanSteerInput: steer })).toBeCloseTo(ratio, 9);
  });

  it('横滑り中は、車体の向きに沿った速度だけで前進か後退かを決める', () => {
    // 前へ 1 m/s・横へ 5〜25 m/s（横の成分は前後の判定に使わない）
    for (const side of [5, -5, 25, -25]) {
      const vx = Math.cos(HEADING) - Math.sin(HEADING) * side;
      const vy = Math.sin(HEADING) + Math.cos(HEADING) * side;
      expect(leanTarget(0, { leanSteerInput: 1, vx, vy })).toBeGreaterThan(0);
    }
  });

  it('ごくわずかな舵は無視し、ごく遅い後退は前進と同じ向きに傾ける', () => {
    expect(leanTarget(12, { leanSteerInput: 0.01 })).toBe(0);
    expect(leanTarget(0, { leanSteerInput: 1, angle: 0, vx: -0.5 })).toBeGreaterThan(0);
  });

  it('無人の車と爆発した車は傾けない', () => {
    expect(leanTarget(12, { leanSteerInput: 1, driverId: null })).toBe(0);
    expect(leanTarget(12, { leanSteerInput: 1, exploded: true })).toBe(0);
  });
});

describe('旋回による傾き', () => {
  /** 上限まで傾く旋回の速さ [rad/s] */
  const fullYaw = Math.max(0.5, VEHICLES[BIKE].turnRate * 0.8);

  it.each([
    { speed: 6, yaw: 0.5, ratio: 0.5 },
    { speed: 3, yaw: 0.5, ratio: 0.25 },
    { speed: 20, yaw: -0.5, ratio: -0.5 },
    { speed: 6, yaw: 3, ratio: 1 },
    { speed: 6, yaw: -3, ratio: -1 },
  ])('$speed m/s で上限の $yaw 倍の速さで曲がると、$ratio 倍に傾く', ({ speed, yaw, ratio }) => {
    const prevLeanAngleHeading = HEADING - yaw * fullYaw * DT;
    expect(leanTarget(speed, { prevLeanAngleHeading })).toBeCloseTo(ratio, 9);
  });

  it('向きが ±180 度をまたいでも、曲がった向きへ傾く', () => {
    const turn = 0.5 * fullYaw * DT;
    const right = { angle: -Math.PI + turn / 2, prevLeanAngleHeading: Math.PI - turn / 2 };
    const left = { angle: Math.PI - turn / 2, prevLeanAngleHeading: -Math.PI + turn / 2 };
    expect(leanTarget(6, right)).toBeCloseTo(0.5, 6);
    expect(leanTarget(6, left)).toBeCloseTo(-0.5, 6);
  });

  it('前の向きが無い最初のコマと、時間が進まないコマでは傾けない', () => {
    expect(leanTarget(6, { prevLeanAngleHeading: undefined })).toBe(0);
    const v = makeDriveVehicle({ category: BIKE, driverId: 'p1', leanAngle: 0.1, leanSteerInput: 0, vx: 6 });
    expect(leanTarget(6, { prevLeanAngleHeading: HEADING - 0.1 }, 1e-4)).toBe(0);
    v.prevLeanAngleHeading = -1;
    stepVehicleLeanAngle(v, 0);
    expect(v.leanAngle).toBe(0.1);
  });
});

describe('傾きの戻り', () => {
  /**
   * 舵を離した車の傾きを 1 コマ進める。
   * @param leanAngle 今の傾き
   * @param over 車両の条件
   * @returns 1 コマ後の傾き
   */
  function settle(leanAngle: number, over: Partial<VehicleActor> = {}): number {
    const v = makeDriveVehicle({ category: BIKE, driverId: null, leanSteerInput: 0, leanAngle, ...over });
    stepVehicleLeanAngle(v, DT);
    return v.leanAngle;
  }

  it('直立へ滑らかに戻り、ごくわずかになったら 0 にする', () => {
    expect(settle(0.2)).toBeCloseTo(0.2 * (1 - FOLLOW), 12);
    expect(settle(-0.2)).toBeCloseTo(-0.2 * (1 - FOLLOW), 12);
    expect(settle(2e-4)).toBe(0);
    expect(settle(-2e-4)).toBe(0);
  });

  it('傾いている途中のわずかな角度は 0 にしない', () => {
    const v = makeDriveVehicle({ category: BIKE, driverId: 'p1', leanAngle: 0, leanSteerInput: 0.02 });
    stepVehicleLeanAngle(v, 0.001);
    expect(v.leanAngle).toBeGreaterThan(0);
    expect(v.leanAngle).toBeLessThan(1e-4);
  });

  it('傾かない車種は、すぐに直立させる', () => {
    const v = makeDriveVehicle({ category: 'taxi', driverId: 'p1', leanAngle: 0.3, leanSteerInput: 1, angle: 1 });
    stepVehicleLeanAngle(v, DT);
    expect(v).toMatchObject({ leanAngle: 0, leanSteerInput: 0, prevLeanAngleHeading: 1 });
  });
});

describe('立体交差の段の判定', () => {
  /** 高さ 2m の街と、その 8m 上の床版があるワールド */
  const world = {
    /**
     * 足元の高さを返す（高さを渡さなければ街の地面）
     * @param _x X 座標
     * @param _y Y 座標
     * @param z 高さ
     * @returns 床の高さ
     */
    getGroundElevationAt: (_x: number, _y: number, z?: number) => (z !== undefined && z >= 9 ? 10 : 2),
  };

  it('高さの差が 4.5m 以上なら別の段', () => {
    expect([isOtherLevel(1, 5.5), isOtherLevel(5.5, 1), isOtherLevel(1, 5.4)]).toEqual([true, true, false]);
  });

  it('街の地面から 3.5m 以上高ければ高架の上', () => {
    expect(isAboveStreet(world, { x: 0, y: 0, z: 5.5 })).toBe(true);
    expect(isAboveStreet(world, { x: 0, y: 0, z: 5.4 })).toBe(false);
  });

  it('床の高さは、街の地面より高い床に居るときだけ返す', () => {
    expect(deckLevelOf(world, { x: 0, y: 0, z: 10 })).toBe(10);
    expect(deckLevelOf(world, { x: 0, y: 0, z: 2 })).toBeUndefined();
  });

  it('攻撃は同じ段の相手にだけ届く', () => {
    const at = { x: 0, y: 0 };
    const upper = { x: 0, y: 0, z: 10 };
    const street = { x: 0, y: 0, z: 2 };
    expect([reachesLevel(world, at, 10, upper), reachesLevel(world, at, 10, street)]).toEqual([true, false]);
    expect([reachesLevel(world, at, undefined, upper), reachesLevel(world, at, undefined, street)]).toEqual([
      false,
      true,
    ]);
    // 街とほぼ同じ高さの床は、街の段として扱う
    expect(reachesLevel(world, at, 3, street)).toBe(true);
  });

  it('いる段の床から 1m 以上離れていれば、床から離れているとみなす', () => {
    const lifts = [2.9, 3, 10.9, 11].map((z) => isOffFloor(world, { x: 0, y: 0, z }));
    expect(lifts).toEqual([false, true, false, true]);
  });

  it('床が街の地面より低い所では、街の地面から 1m 未満なら離れたとみなさない', () => {
    /** 街の地面が 2m、足元の床が 0m のワールド */
    const sunken = {
      /**
       * 足元の高さを返す
       * @param _x X 座標
       * @param _y Y 座標
       * @param z 高さ
       * @returns 床の高さ
       */
      getGroundElevationAt: (_x: number, _y: number, z?: number) => (z === undefined ? 2 : 0),
    };
    expect(isOffFloor(sunken, { x: 0, y: 0, z: 2.5 })).toBe(false);
    expect(isOffFloor(sunken, { x: 0, y: 0, z: 3 })).toBe(true);
  });
});
