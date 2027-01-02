import { describe, expect, it } from 'vitest';
import type { VehicleCategory } from '../../../src/game-app/game/constants';
import { createVehicleActor, type VehicleActor } from '../../../src/game-app/game/VehicleActor';
import { createOccupant } from '../../../src/game-app/game/VehicleOccupants';
import { VehiclePool } from '../../../src/game-app/game/VehiclePool';

/** 扉が閉まりきったときの横揺れ [m] */
const SLAM = 0.05;
/** 1 フレームで横揺れが残る割合 */
const KEEP = 0.82;
const FRAME = 1 / 60;

/**
 * 原点に置いた車両を作る
 * @param category 車種
 * @param patch 状態の上書き
 * @returns 車両
 */
function vehicle(category: VehicleCategory, patch: Partial<VehicleActor> = {}): VehicleActor {
  return Object.assign(createVehicleActor(category, 'v', 1, 0, 0, 0), patch);
}

describe('扉のタイマーと車体の横揺れ', () => {
  it.each([
    ['右', 0b01, -SLAM],
    ['左', 0b10, SLAM],
  ])('%s の扉が閉まりきると、扉の反対側へ車体が揺れ、扉の指定を戻す', (_side, openDoors, sway) => {
    const v = vehicle('taxi', { doorTimer: 0.1, openDoors });
    v.tickTimers(0.1);
    expect(v.doorTimer).toBe(0);
    expect(v.bodySway).toBeCloseTo(sway, 12);
    expect(v.openDoors).toBe(0);
  });

  it('扉が開いている間は、扉の指定を残し、揺れだけを弱める', () => {
    const v = vehicle('taxi', { doorTimer: 1, openDoors: 1, bodySway: 0.04 });
    v.tickTimers(FRAME);
    expect(v.doorTimer).toBeCloseTo(1 - FRAME, 12);
    expect(v.openDoors).toBe(1);
    expect(v.bodySway).toBeCloseTo(0.04 * KEEP, 12);
  });

  it('扉が閉まったままなら、新しく揺らさず、経過時間に応じて弱める', () => {
    const v = vehicle('taxi', { openDoors: 1, bodySway: -0.04 });
    v.tickTimers(FRAME * 2);
    expect(v.openDoors).toBe(1);
    expect(v.bodySway).toBeCloseTo(-0.04 * KEEP * KEEP, 12);
  });

  it('揺れが 1mm を下回ったら止め、1mm ちょうどではまだ続ける', () => {
    const v = vehicle('taxi', { bodySway: 0.001 });
    v.tickTimers(0);
    expect(v.bodySway).toBe(0.001);
    v.tickTimers(FRAME);
    expect(v.bodySway).toBe(0);
  });

  it('扉の無い乗り物は、タイマーが切れても揺れない', () => {
    const v = vehicle('kickboard', { doorTimer: 0.1, openDoors: 1 });
    v.tickTimers(0.2);
    expect([v.bodySway, v.openDoors, v.doorTimer]).toEqual([0, 0, 0]);
  });
});

describe('車種の変更と返却', () => {
  it('爆発した残骸は、変速・灯火・操作の状態をすべて止める', () => {
    const flags = {
      honking: true,
      sirenActive: true,
      throttleActive: true,
      braking: true,
      handbraking: true,
      skidding: true,
      shiftDown: true,
      isSmoking: true,
      isBurning: true,
      onFire: true,
    };
    const v = vehicle('police', { ...flags, wreckTimer: 5, shiftTimer: 0.2, skidIntensity: 1 });
    v.resetExplodedState(0.5);
    expect(v).toMatchObject(Object.fromEntries(Object.keys(flags).map((key) => [key, false])));
    expect([v.wreckTimer, v.shiftTimer, v.skidIntensity]).toEqual([4.5, 0, 0]);
  });

  it('二輪車から四輪車へ変えると傾きを戻し、二輪車のままなら傾きを保つ', () => {
    const v = vehicle('proto_bike', { leanAngle: 0.3, leanSteerInput: 0.5 });
    v.resetCategory('proto_bike');
    expect([v.leanAngle, v.leanSteerInput]).toEqual([0.3, 0.5]);
    v.resetCategory('taxi');
    expect([v.leanAngle, v.leanSteerInput]).toEqual([0, 0]);
  });

  it('プールへ返した車両は、乗っていた人を手放す', () => {
    const pool = new VehiclePool({ maxTotalVehicles: 4 });
    const v = pool.acquire('taxi', 'v', 1, 0, 0, 0);
    v.driverId = 'p1';
    v.npcDriver = createOccupant(v, 1, 'driver');
    pool.release(v);
    expect([v.driverId, v.npcDriver]).toEqual([null, null]);
  });
});
