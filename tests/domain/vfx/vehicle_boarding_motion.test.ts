import { describe, expect, it } from 'vitest';
import {
  BOARDING_PHASE_SEC,
  boardingLocalToWorld,
  boardingWorldToLocal,
  buildDoorPath,
  computeDoorLayout,
  DOOR_CLOSE_SEC,
  DOOR_MAX_RAD,
  DOOR_OPEN_SEC,
  doorPathSec,
  doorSwingAngle,
  lerpAngle,
  type LocalPoint,
  sampleBoardingPose,
  sampleMoveToDoorPose,
  stepDoorSwing,
} from '../../../src/domain/vfx/vehicleBoardingMotion';
import { resolveVehicleDoors } from '../../../src/domain/vfx/vehicleDoors';
import { VEHICLES } from '../../../src/game-app/game/constants';

/** コンパクトカー相当の寸法 */
const CAR = { lengthMeters: 3.6, widthMeters: 1.7 };
const LAYOUT = computeDoorLayout(CAR, resolveVehicleDoors(CAR)[0]);

describe('乗り降りの動き: 基準点', () => {
  /** 全車種の全部の扉 */
  const allDoors = Object.entries(VEHICLES).flatMap(([id, spec]) =>
    resolveVehicleDoors(spec).map((door, i) => [id, i, spec, door] as const),
  );

  it.each(allDoors)('%s の扉 %i は車体の側面に収まり、立ち位置は車外にある', (_id, _index, spec, door) => {
    const l = computeDoorLayout(spec, door);
    const halfW = spec.widthMeters / 2;
    expect(l.hinge.ly).toBeCloseTo(halfW, 9);
    expect(l.hinge.lx).toBeLessThan(spec.lengthMeters / 2);
    expect(l.hinge.lx - l.doorLen).toBeGreaterThan(-spec.lengthMeters / 2);
    expect(l.doorLen).toBeLessThanOrEqual(1.5);
    for (const p of [l.stand, l.stepBack, l.exitStand, l.ejectEnd]) expect(p.ly).toBeGreaterThan(halfW + 0.5);
    expect(l.seat.ly).toBeLessThan(halfW);
  });

  it('左の扉は右の扉を左右反転した位置になり、ローカル座標へ戻せる', () => {
    const pose = { x: 5, y: -3, angle: 0 };
    expect(boardingLocalToWorld(pose, 1, { lx: 1, ly: 2 })).toEqual({ x: 6, y: -1 });
    expect(boardingLocalToWorld(pose, -1, { lx: 1, ly: 2 })).toEqual({ x: 6, y: -5 });
    const turned = { x: 5, y: -3, angle: 0.7 };
    const w = boardingLocalToWorld(turned, -1, { lx: 1, ly: 2 });
    const back = boardingWorldToLocal(turned, -1, w.x, w.y);
    expect(back.lx).toBeCloseTo(1, 9);
    expect(back.ly).toBeCloseTo(2, 9);
  });

  it('角度は短い向きに補間する', () => {
    expect(lerpAngle(3, -3, 0.5)).toBeCloseTo(Math.PI, 9);
    expect(lerpAngle(0, 1, 2)).toBeCloseTo(1, 9);
  });
});

describe('乗り降りの動き: 扉の前への回り込み', () => {
  it.each([
    ['扉側', 0, 2.5],
    ['後ろ', -3, 0],
    ['前', 3, 0],
    ['反対側の後ろ寄り', -0.5, -1.6],
    ['反対側の前寄り', 1.5, -1.6],
  ])('%sからは車体を通り抜けずに扉の前へ着く', (_label, lx, ly) => {
    const path = buildDoorPath({ lx, ly }, CAR, LAYOUT);
    expect(path.points[0]).toEqual({ lx, ly });
    expect(path.points.at(-1)).toEqual(LAYOUT.stand);
    for (let i = 0; i <= 100; i++) {
      const p = sampleMoveToDoorPose(path, i / 100, 0);
      const inside = Math.abs(p.lx) < CAR.lengthMeters / 2 && Math.abs(p.ly) < CAR.widthMeters / 2;
      expect(inside).toBe(false);
    }
    // 扉（車体側）を向いて止まる
    expect(Math.sin(sampleMoveToDoorPose(path, 1, 0).angle)).toBeCloseTo(-1, 9);
  });

  it('回り込みは毎秒 5m で、近くても最短 0.14 秒かける', () => {
    const far = buildDoorPath({ lx: LAYOUT.stand.lx, ly: LAYOUT.stand.ly + 5 }, CAR, LAYOUT);
    expect(doorPathSec(far)).toBeCloseTo(1, 9);
    expect(doorPathSec(buildDoorPath(LAYOUT.stand, CAR, LAYOUT))).toBe(0.14);
  });
});

describe('乗り降りの動き: 段階のつながり', () => {
  /**
   * 段階の終わりと次の段階の始めの位置のずれ
   * @param a 前の段階の終わりの位置
   * @param b 次の段階の始めの位置
   * @returns 距離 [m]
   */
  const gap = (a: LocalPoint, b: LocalPoint) => Math.hypot(a.lx - b.lx, a.ly - b.ly);

  it('乗るとき（無人・運転者あり）は位置が飛ばず、車内で見えなくなる', () => {
    const open = sampleBoardingPose('enter', 'openDoor', 1, LAYOUT);
    expect(gap(open, sampleBoardingPose('enter', 'enterCar', 0, LAYOUT))).toBeLessThan(1e-9);
    expect(gap(open, sampleBoardingPose('enter', 'pullNpc', 0, LAYOUT))).toBeLessThan(1e-9);
    const pulled = sampleBoardingPose('enter', 'pullNpc', 1, LAYOUT);
    expect(gap(pulled, sampleBoardingPose('enter', 'enterCar', 0, LAYOUT, { pulled: true }))).toBeLessThan(1e-9);
    expect(sampleBoardingPose('enter', 'enterCar', 0, LAYOUT).hidden).toBe(false);
    const seated = sampleBoardingPose('enter', 'enterCar', 1, LAYOUT);
    expect(seated.hidden).toBe(true);
    expect(gap(seated, LAYOUT.seat)).toBeLessThan(1e-9);
  });

  it('降りるときは車内から現れ、扉を閉めて一歩離れるまで位置が飛ばない', () => {
    expect(sampleBoardingPose('exit', 'openDoor', 1, LAYOUT).hidden).toBe(true);
    const out = sampleBoardingPose('exit', 'exitCar', 1, LAYOUT);
    expect(out.hidden).toBe(false);
    expect(gap(out, LAYOUT.exitStand)).toBeLessThan(1e-9);
    expect(gap(out, sampleBoardingPose('exit', 'closeDoor', 0, LAYOUT))).toBeLessThan(1e-9);
    const closed = sampleBoardingPose('exit', 'closeDoor', 1, LAYOUT);
    expect(gap(closed, sampleBoardingPose('exit', 'settle', 0, LAYOUT))).toBeLessThan(1e-9);
    expect(sampleBoardingPose('exit', 'settle', 1, LAYOUT).ly).toBeGreaterThan(LAYOUT.exitStand.ly);
  });

  it('扉を閉めるときは車体側へ振り返り、急ぐときは外を向いたまま離れる', () => {
    expect(Math.sin(sampleBoardingPose('exit', 'exitCar', 1, LAYOUT).angle)).toBeCloseTo(-1, 9);
    expect(Math.sin(sampleBoardingPose('exit', 'exitCar', 1, LAYOUT, { hurried: true }).angle)).toBeCloseTo(1, 9);
  });

  it('引きずり出された人は座席から車外の離れた位置へ倒れる', () => {
    expect(gap(sampleBoardingPose('ejected', 'dragged', 0, LAYOUT), LAYOUT.seat)).toBeLessThan(1e-9);
    expect(gap(sampleBoardingPose('ejected', 'dragged', 1, LAYOUT), LAYOUT.ejectEnd)).toBeLessThan(1e-9);
  });
});

describe('扉の開閉', () => {
  it('残り時間がある間は開いて保ち、閉まる時間を切ると閉まる', () => {
    let ratio = 0;
    for (let t = 0; t < DOOR_OPEN_SEC - 1e-9; t += 0.05) ratio = stepDoorSwing(ratio, 1, 0.05).ratio;
    expect(ratio).toBeCloseTo(1, 9);
    expect(stepDoorSwing(1, DOOR_CLOSE_SEC + 0.01, 1)).toEqual({ ratio: 1, closing: false });
    expect(stepDoorSwing(1, DOOR_CLOSE_SEC, DOOR_CLOSE_SEC / 2)).toEqual({
      ratio: expect.closeTo(0.5, 9),
      closing: true,
    });
    expect(stepDoorSwing(0.1, 0, 1)).toEqual({ ratio: 0, closing: true });
  });

  it('開くときは少し行き過ぎてから最大の角度で止まり、閉じると 0 になる', () => {
    const opening = [0, 0.25, 0.5, 0.75, 1].map((ratio) => doorSwingAngle({ ratio, closing: false }));
    expect(opening[0]).toBeCloseTo(0, 9);
    expect(Math.max(...opening)).toBeGreaterThan(DOOR_MAX_RAD);
    expect(opening[4]).toBeCloseTo(DOOR_MAX_RAD, 9);
    expect(doorSwingAngle({ ratio: 1, closing: true })).toBeCloseTo(DOOR_MAX_RAD, 9);
    expect(doorSwingAngle({ ratio: 0, closing: true })).toBeCloseTo(0, 9);
  });

  it('扉が開ききる時間は、扉を開ける段階の長さと一致する', () => {
    expect(BOARDING_PHASE_SEC.openDoor).toBe(DOOR_OPEN_SEC);
    expect(BOARDING_PHASE_SEC.closeDoor).toBe(DOOR_CLOSE_SEC);
  });
});
