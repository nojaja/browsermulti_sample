import { describe, expect, it, vi } from 'vitest';
import { VEHICLES } from '../../../../../src/game-app/game/constants';
import { wheelbaseOf } from '../../../../../src/game-app/game/systems/vehicle/FrontWheelSteering';
import { laneAssistSteer } from '../../../../../src/game-app/game/systems/vehicle/LaneAssist';
import type { IWorldState } from '../../../../../src/game-app/game/WorldTypes';
import { makeDriveVehicle } from '../../../../helpers/game/vehicleDriveFixture';

/** 車線の向き（cos と sin の大きさがはっきり違う角度） */
const HEADING = 1.2;
/** 車の位置（原点以外） */
const X = 70;
const Y = 40;

/** 車線と車の条件 */
interface Setup {
  /** 車の先に見える、車線の中央までの横のずれ [m]（正なら右） */
  error: number;
  /** 前進の速さ [m/s] */
  speed: number;
  /** 運転者の舵 */
  steer?: number;
  /** 車線の向き − 車の向き [rad] */
  turned?: number;
  /** 車線までの距離として返す値 [m] */
  dist?: number;
}

/**
 * 車の先の横に車線の中央点がある状態で、補正の舵を求める。
 * @param s 条件
 * @returns 補正の舵と、車線を探した位置
 */
function assist(s: Setup): { steer: number; probe: number[] } {
  const angle = HEADING - (s.turned ?? 0);
  const v = makeDriveVehicle({ x: X, y: Y, angle });
  const nearestLane = vi.fn((x: number, y: number) => {
    // 前後にもずれた点を返しても、横のずれだけを使う
    const along = 3;
    const cx = x - Math.sin(HEADING) * s.error + Math.cos(HEADING) * along;
    const cy = y + Math.cos(HEADING) * s.error + Math.sin(HEADING) * along;
    const end = [cx + Math.cos(HEADING) * 10, cy + Math.sin(HEADING) * 10];
    return { path: { points: [[cx, cy], end], cum: [0, 10], length: 10 }, s: 0, dist: s.dist ?? 0 };
  });
  const world = {
    laneNetwork: { nearestLane },
    expresswayLanes: null,
    /** @returns 地面の高さ */
    getGroundElevationAt: () => 0,
  } as unknown as IWorldState;
  const steer = laneAssistSteer(world, v, s.steer ?? 0, s.speed);
  return { steer, probe: nearestLane.mock.calls[0] ?? [] };
}

/**
 * 車体が向きを変える速さを、その速さでの舵の大きさへ直す。
 * @param yawRate 向きを変える速さ [rad/s]
 * @param speed 前進の速さ [m/s]
 * @returns 舵
 */
function steerFor(yawRate: number, speed: number): number {
  const { lengthMeters, turnRate } = VEHICLES[makeDriveVehicle({}).category];
  return yawRate / Math.min(turnRate, speed / wheelbaseOf(lengthMeters));
}

describe('車線維持の補正の大きさ', () => {
  it.each([
    { error: 0.2, speed: 5, yawRate: 0.08 },
    { error: -0.2, speed: 5, yawRate: -0.08 },
    { error: 0.3, speed: 20, yawRate: 12 / 144 },
    { error: 2, speed: 5, yawRate: 0.45 },
    { error: -2, speed: 5, yawRate: -0.45 },
  ])('ずれ $error m・$speed m/s では毎秒 $yawRate rad で寄せる', ({ error, speed, yawRate }) => {
    expect(assist({ error, speed }).steer).toBeCloseTo(steerFor(yawRate, speed), 9);
  });

  it('0.6 秒先（最短 5m）の位置で車線を探す', () => {
    for (const [speed, ahead] of [
      [5, 5],
      [20, 12],
    ]) {
      const { probe } = assist({ error: 0, speed });
      expect(probe[0]).toBeCloseTo(X + Math.cos(HEADING) * ahead, 9);
      expect(probe[1]).toBeCloseTo(Y + Math.sin(HEADING) * ahead, 9);
      expect(probe[2]).toBe(HEADING);
    }
  });

  it('運転者の舵に比例して弱め、半分まで切るとやめる', () => {
    const full = assist({ error: 0.2, speed: 5 }).steer;
    expect(assist({ error: 0.2, speed: 5, steer: 0.25 }).steer).toBeCloseTo(full / 2, 9);
    expect(assist({ error: 0.2, speed: 5, steer: -0.4 }).steer).toBeCloseTo(full * 0.2, 9);
    for (const steer of [0.5, 0.8, -1]) {
      const result = assist({ error: 0.2, speed: 5, steer });
      expect(result).toEqual({ steer: 0, probe: [] });
    }
  });

  it('車線から 2.2m まで・向きの差が 30 度までのときだけ補正する', () => {
    const base = { error: 0.2, speed: 5 };
    expect(assist({ ...base, dist: 2.2 }).steer).toBeGreaterThan(0);
    expect(assist({ ...base, dist: 2.3 }).steer).toBe(0);
    for (const turned of [0.5, -0.5]) expect(assist({ ...base, turned }).steer).toBeGreaterThan(0);
    for (const turned of [0.55, -0.55]) expect(assist({ ...base, turned }).steer).toBe(0);
  });

  it('4 m/s から補正を始める', () => {
    expect(assist({ error: 0.2, speed: 4 }).steer).toBeGreaterThan(0);
    expect(assist({ error: 0.2, speed: 3.9 }).steer).toBe(0);
  });
});
