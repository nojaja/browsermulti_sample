import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BOARDING_PHASE_SEC,
  type BoardingPhase,
  boardingLocalToWorld,
  DOOR_CLOSE_SEC,
  PULL_DRAG_SEC,
  PULL_GRAB_SEC,
} from '../../../../../src/domain/vfx/vehicleBoardingMotion';
import type { BoardingState } from '../../../../../src/game-app/game/BoardingState';
import { PlayerActor } from '../../../../../src/game-app/game/CharacterActor';
import type { VehicleCategory } from '../../../../../src/game-app/game/constants';
import { planDoorRoute } from '../../../../../src/game-app/game/systems/vehicle/BoardingRoute';
import {
  beginEjected,
  beginEnter,
  beginExit,
  type BoardingEvent,
  type BoardingWorld,
  snapToBoardingPose,
  stepBoarding,
} from '../../../../../src/game-app/game/systems/vehicle/VehicleBoarding';
import { createVehicleActor, type VehicleActor } from '../../../../../src/game-app/game/VehicleActor';
import { repeatWhile } from '../../../../helpers/game/boarding';

const DT = 1 / 60;

let world: BoardingWorld;
let car: VehicleActor;
let actor: PlayerActor;
let blocked: (x: number, y: number) => boolean;

/**
 * 車両を置き直す
 * @param category 車種
 * @param angle 向き
 */
function parkCar(category: VehicleCategory, angle = 0): void {
  car = createVehicleActor(category, 'car', undefined, 50, 40, angle);
  world.vehicles.set(car.id, car);
}

beforeEach(() => {
  /** @returns 既定ではどこも塞がっていない */
  blocked = () => false;
  world = {
    vehicles: new Map(),
    isPointBlocked: vi.fn((x: number, y: number) => blocked(x, y)),
    getGroundElevationAt: vi.fn((x: number) => x * 0.01),
  } as unknown as BoardingWorld;
  parkCar('compact');
  actor = new PlayerActor({ id: 'p', name: 'P', isBot: false, colorIndex: 0, x: 50, y: 42.5 });
});

/** 1 ステップの記録 */
interface Frame {
  phase: BoardingPhase;
  /** 段階の経過時間 [s] */
  time: number;
  event: BoardingEvent;
  moved: [number, number];
  velocity: [number, number];
  sway: number;
  state: BoardingState;
}

/**
 * 動作を終わりまで進め、1 ステップずつ記録する
 * @param dt 1 ステップの秒数
 * @returns 記録
 */
function record(dt = DT): Frame[] {
  const frames: Frame[] = [];
  while (actor.boarding && frames.length < 2000) {
    const state = actor.boarding;
    const { phase } = state;
    const from = [actor.x, actor.y];
    const time = state.time + dt;
    car.bodySway = 0;
    const event = stepBoarding(world, actor, dt);
    frames.push({
      phase,
      time,
      event,
      moved: [(actor.x - from[0]) / dt, (actor.y - from[1]) / dt],
      velocity: [actor.vx, actor.vy],
      sway: car.bodySway,
      state,
    });
  }
  expect(actor.boarding).toBeNull();
  return frames;
}

/**
 * 指定した段階になるまで進める
 * @param phase 段階
 */
function stepToPhase(phase: BoardingPhase): void {
  repeatWhile(
    () => actor.boarding?.phase !== phase,
    () => stepBoarding(world, actor, DT),
  );
}

/** 体重の移動で車体が揺れる区間: 段階の中の範囲（割合）と最大の揺れ [m]（扉のある側が正） */
const SWAYS: Partial<Record<BoardingPhase, { from: number; to: number; peak: number }>> = {
  openDoor: { from: 0, to: 0.45, peak: 0.03 },
  exitCar: { from: 0, to: 0.35, peak: 0.04 },
  enterCar: { from: 0.78, to: 1, peak: -0.045 },
};

/**
 * 段階ごとの、体重の移動による車体の揺れ
 * @param kind 乗るか降りるか
 * @param phase 段階
 * @param time 段階の経過時間 [s]
 * @returns 揺れ [m]
 */
function wantSway(kind: 'enter' | 'exit', phase: BoardingPhase, time: number): number {
  if (phase === 'pullNpc') {
    const drag = (time - PULL_GRAB_SEC) / PULL_DRAG_SEC;
    return drag >= 0 && drag < 0.3 ? 0.055 * (1 - drag / 0.3) : 0;
  }
  const part = SWAYS[phase];
  if (!part || phase === 'moveToDoor' || (kind === 'enter' && phase === 'openDoor')) return 0;
  const progress = (time / BOARDING_PHASE_SEC[phase] - part.from) / (part.to - part.from);
  return progress > 0 && progress < 1 ? part.peak * Math.sin(progress * Math.PI) : 0;
}

describe('体重の移動による車体の揺れ', () => {
  it.each([1, -1] as const)('乗るとき・降りるとき、扉の側 (%i) へ決まった形で揺れる', (side) => {
    car.driverId = 'other';
    beginEnter(world, actor, car, { side });
    const entering = record(0.007);
    car.driverId = null;
    beginExit(world, actor, car, { side });
    const exiting = record(0.007);
    for (const [kind, frames] of [
      ['enter', entering],
      ['exit', exiting],
    ] as const) {
      for (const f of frames) expect(f.sway).toBeCloseTo(wantSway(kind, f.phase, f.time) * side, 9);
    }
    expect(entering.filter((f) => f.sway !== 0).length).toBeGreaterThan(10);
    expect(exiting.filter((f) => f.sway !== 0).length).toBeGreaterThan(10);
  });

  it('待っている間は揺らさず、始まった瞬間の揺れは 0', () => {
    beginExit(world, actor, car, { delaySec: 0.1 });
    car.bodySway = 7;
    stepBoarding(world, actor, 0.05);
    stepBoarding(world, actor, 0.05);
    expect(car.bodySway).toBe(7);
  });
});

describe('動作中のアクターの位置・向き・速度', () => {
  it('歩く段階だけ、進んだ距離に合う速度を持つ', () => {
    car.driverId = 'other';
    beginEnter(world, actor, car);
    const frames = record();
    car.driverId = null;
    beginExit(world, actor, car);
    frames.push(...record());
    const still = new Set<BoardingPhase>(['openDoor', 'pullNpc', 'closeDoor']);
    for (const f of frames.filter((x) => x.event !== 'seated' && x.event !== 'finished')) {
      const want = still.has(f.phase) ? [0, 0] : f.moved;
      expect(f.velocity[0]).toBeCloseTo(want[0], 6);
      expect(f.velocity[1]).toBeCloseTo(want[1], 6);
    }
    expect(new Set(frames.map((f) => f.phase)).size).toBe(7);
    expect(Math.max(...frames.map((f) => Math.hypot(...f.velocity)))).toBeGreaterThan(2);
    // 終わったら立ち止まる
    expect([actor.vx, actor.vy]).toEqual([0, 0]);
  });

  it('引きずり出されている間は、動いても歩行の速度を持たない', () => {
    beginEjected(world, actor, car);
    const frames = record();
    expect(frames.every((f) => f.velocity[0] === 0 && f.velocity[1] === 0)).toBe(true);
    expect(Math.max(...frames.map((f) => Math.hypot(...f.moved)))).toBeGreaterThan(1);
  });

  it.each([1, -1] as const)('斜めに止まった車でも、扉の側 (%i) に合わせて位置と向きが決まる', (side) => {
    parkCar('compact', 0.7);
    Object.assign(actor, boardingLocalToWorld(car, side, { lx: 0, ly: 1.6 }), { angle: 1.9 });
    beginEnter(world, actor, car, { side });
    expect(actor.boarding?.startAngle).toBeCloseTo(1.2 * side, 9);
    expect(actor.angle).toBeCloseTo(1.9, 9);
    for (let i = 0; i < 25; i++) {
      stepBoarding(world, actor, DT);
      const pose = actor.boarding?.pose;
      if (!pose) throw new Error('まだ終わらないはず');
      const at = boardingLocalToWorld(car, side, pose);
      expect([actor.x, actor.y]).toEqual([expect.closeTo(at.x, 9), expect.closeTo(at.y, 9)]);
      expect(actor.angle).toBeCloseTo(0.7 + pose.angle * side, 9);
      expect(actor.z).toBeCloseTo(actor.x * 0.01, 9);
      expect(actor.vz).toBe(0);
    }
  });

  it('運転者は扉が開くまで席の位置のまま動かさず、運転者でない人は始めた時点で車内へ置く', () => {
    actor.vehicleId = car.id;
    beginExit(world, actor, car);
    expect(actor.boarding).toMatchObject({ driving: true, autonomous: false, asPassenger: false, pullOnly: false });
    stepBoarding(world, actor, DT);
    expect([actor.x, actor.y]).toEqual([50, 42.5]);

    actor.vehicleId = null;
    beginExit(world, actor, car, { autonomous: true, asPassenger: true });
    expect(actor.boarding).toMatchObject({ driving: false, autonomous: true, asPassenger: true });
    expect(actor.y).toBeLessThan(41);
  });

  it('今の姿勢へ置き直すと、車内の位置へ速度なしで戻る。動作中でない・車が消えたときは何もしない', () => {
    snapToBoardingPose(world, actor);
    expect(actor.x).toBe(50);
    beginExit(world, actor, car);
    for (let i = 0; i < 20; i++) stepBoarding(world, actor, DT);
    const inside = [actor.x, actor.y, actor.angle];
    Object.assign(actor, { x: 0, y: 0, angle: 9, vx: 5, vy: 5 });
    snapToBoardingPose(world, actor);
    expect([actor.x, actor.y, actor.angle]).toEqual(inside);
    expect([actor.vx, actor.vy, actor.vz]).toEqual([0, 0, 0]);
    world.vehicles.clear();
    actor.x = 0;
    snapToBoardingPose(world, actor);
    expect(actor.x).toBe(0);
  });
});

describe('飛び越えている間と、引きずり出された後', () => {
  it('上下の速度は宙にいる間だけ持ち、置き直したときと着地したときは 0 になる', () => {
    /**
     * 車の前後の壁
     * @param x X
     * @returns 塞がっていれば true
     */
    blocked = (x) => Math.abs(x - 50) > 2;
    actor.y = 38.4;
    beginEnter(world, actor, car);
    expect(actor.boarding?.path?.jump).toBeDefined();
    const speeds: number[] = [];
    for (let n = 0; n < 1200 && actor.boarding?.phase === 'moveToDoor'; n++) {
      stepBoarding(world, actor, DT);
      const rise = actor.boarding.pose.rise;
      if (rise === 0) expect(actor.vz).toBe(0);
      else speeds.push(actor.vz);
      if (speeds.length === 10) {
        const at = [actor.x, actor.y, actor.z];
        Object.assign(actor, { x: 0, y: 0 });
        snapToBoardingPose(world, actor);
        expect([actor.x, actor.y, actor.z, actor.vz]).toEqual([...at, 0]);
      }
    }
    expect(speeds[0]).toBeGreaterThan(8);
    expect(speeds.at(-1)).toBeLessThan(-8);
  });

  it('放り出す先が空いていれば、そこまで飛ばす。閉じている扉の記録では側を決めない', () => {
    Object.assign(car, { openDoors: 0b10, doorTimer: 0 });
    beginEjected(world, actor, car);
    expect(actor.boarding?.side).toBe(1);
    const { layout } = actor.boarding as BoardingState;
    const end = boardingLocalToWorld(car, 1, layout.ejectEnd);
    expect(layout.ejectEnd.ly).toBeGreaterThan(layout.exitStand.ly + 0.5);
    record();
    expect([actor.x, actor.y]).toEqual([expect.closeTo(end.x, 6), expect.closeTo(end.y, 6)]);
  });
});

describe('動く車を追う', () => {
  /**
   * 扉を開け始めるまで進めてから、車を動かす
   * @param shift 動かす距離 [m]
   * @param vx 車の速さ [m/s]
   */
  function slipAway(shift: number, vx: number): void {
    beginEnter(world, actor, car);
    stepToPhase('openDoor');
    car.x += shift;
    car.vx = vx;
    vi.mocked(world.isPointBlocked).mockClear();
  }

  it('1 ステップに走れる分だけ近づき、残りを遅れとして数え、手が届くまで動作を進めない', () => {
    slipAway(1, 0);
    const time = actor.boarding?.time;
    const x = actor.x;
    stepBoarding(world, actor, 0.05);
    // 6 m/s × 0.05 s に、姿勢そのものの動きが加わる
    expect(actor.x - x).toBeGreaterThan(0.29);
    expect(actor.x - x).toBeLessThan(0.33);
    expect((actor.boarding?.lag ?? 0) + actor.x - x).toBeGreaterThan(0.97);
    expect((actor.boarding?.lag ?? 0) + actor.x - x).toBeLessThan(1.03);
    const later = actor.boarding?.time;
    expect(later).toBeGreaterThan(time ?? 0);
    stepBoarding(world, actor, 0.05);
    expect(actor.boarding?.time).toBe(later);
  });

  it.each([
    [0.5, false],
    [0.51, true],
  ])('車の速さが %f m/s なら、行き先の壁を調べるのは %s', (vx, checks) => {
    slipAway(1, vx);
    /** @returns どこも塞がっている */
    blocked = () => true;
    const x = actor.x;
    stepBoarding(world, actor, 0.05);
    expect(vi.mocked(world.isPointBlocked).mock.calls.length > 0).toBe(checks);
    expect(actor.x > x).toBe(!checks);
    if (checks) expect(actor.boarding?.lag).toBeGreaterThan(0.9);
  });

  it('壁は、実際に進む先の点で調べる', () => {
    slipAway(1, 0.6);
    car.y += 0.5;
    stepBoarding(world, actor, 0.05);
    const [x, y, radius] = vi.mocked(world.isPointBlocked).mock.calls[0];
    expect([x, y]).toEqual([expect.closeTo(actor.x, 9), expect.closeTo(actor.y, 9)]);
    expect(radius).toBe(actor.radius);
  });

  it('座席へ滑り込む間は、動く車でも壁を調べない', () => {
    beginEnter(world, actor, car);
    stepToPhase('enterCar');
    car.vx = 1;
    vi.mocked(world.isPointBlocked).mockClear();
    stepBoarding(world, actor, DT);
    expect(world.isPointBlocked).not.toHaveBeenCalled();
  });

  it('降りるときは追いかけず、壁も調べない', () => {
    beginExit(world, actor, car);
    stepToPhase('exitCar');
    car.vx = 1;
    car.x += 3;
    vi.mocked(world.isPointBlocked).mockClear();
    stepBoarding(world, actor, DT);
    expect(world.isPointBlocked).not.toHaveBeenCalled();
    expect(actor.x).toBeGreaterThan(52);
    expect(actor.boarding?.lag).toBe(0);
  });
});

describe('続けられなくなる条件', () => {
  it.each([
    ['車が爆発した', () => (car.exploded = true)],
    ['死んだ', () => (actor.alive = false)],
    ['気絶した', () => (actor.stunTimer = 0.1)],
    ['倒れた', () => (actor.downed = true)],
    ['別の車へ移された', () => (actor.vehicleId = 'other')],
  ])('運転席から降りる途中で%sら取りやめる', (_label, happen) => {
    actor.vehicleId = car.id;
    beginExit(world, actor, car);
    expect(stepBoarding(world, actor, DT)).toBe('active');
    happen();
    expect(stepBoarding(world, actor, DT)).toBe('cancelled');
    expect(actor.boarding).toBeNull();
  });

  it('扉が開いて席を離れた後と、運転者でない人は、乗っている車の ID によらず続ける', () => {
    actor.vehicleId = 'other';
    beginExit(world, actor, car);
    expect(record().at(-1)?.event).toBe('finished');
  });

  it('引きずり出しは気絶しても続けるが、車が爆発したら取りやめる', () => {
    beginEjected(world, actor, car);
    actor.stunTimer = 1;
    expect(stepBoarding(world, actor, DT)).toBe('active');
    car.exploded = true;
    expect(stepBoarding(world, actor, DT)).toBe('cancelled');
  });

  it.each([
    [true, 3, 'active'],
    [true, 3.1, 'cancelled'],
    [false, 3.1, 'active'],
  ])('乗客か = %s が %f m/s で走る車へ乗ろうとすると %s', (asPassenger, vx, want) => {
    beginEnter(world, actor, car, { asPassenger, side: 1 });
    car.vx = vx;
    expect(stepBoarding(world, actor, DT)).toBe(want);
  });
});

describe('車両を止めておく', () => {
  it('AI の車は縦横とも 1/60 秒ごとに 2 割ずつ減速し、発車待ちの時間を延ばす（長い方を残す）', () => {
    Object.assign(car, { isNpc: true, driverId: 'npc', vx: 1, vy: -2 });
    car.aiDriver = { boardingDoorTimer: 0.02 } as VehicleActor['aiDriver'];
    beginEnter(world, actor, car);
    stepBoarding(world, actor, 2 / 60);
    expect([car.vx, car.vy]).toEqual([expect.closeTo(0.64, 9), expect.closeTo(-1.28, 9)]);
    expect(car.aiDriver?.boardingDoorTimer).toBe(0.1);
    Object.assign(car.aiDriver ?? {}, { boardingDoorTimer: 5 });
    stepBoarding(world, actor, DT);
    expect(car.aiDriver?.boardingDoorTimer).toBe(5);
  });

  it.each([
    ['無人の車', null, 0.8],
    ['プレイヤーの車', 'p2', 1],
  ])('%sは 1/60 秒後に %f の速さになる', (_label, driverId, vx) => {
    Object.assign(car, { driverId, vx: 1 });
    beginEnter(world, actor, car);
    stepBoarding(world, actor, DT);
    expect(car.vx).toBeCloseTo(vx, 9);
  });

  it('降りるときは車を減速させない', () => {
    car.vx = 1;
    beginExit(world, actor, car);
    stepBoarding(world, actor, DT);
    expect(car.vx).toBe(1);
  });
});

describe('使った扉の記録と経過時間', () => {
  it('運転席に着いた時点で使った扉を覚え、乗客用の扉としては記録しない', () => {
    beginEnter(world, actor, car);
    const { door } = actor.boarding as BoardingState;
    const before = actor.usedDoor;
    const passengerDoor = car.passengerDoor;
    stepToPhase('enterCar');
    expect(actor.usedDoor).toEqual(before);
    expect(record().at(-1)?.event).toBe('seated');
    expect(actor.usedDoor).toEqual({ vehicleId: car.id, door });
    expect(car.passengerDoor).toBe(passengerDoor);
  });

  it('乗客は座った時点で乗客用の扉を記録し、降りるときには記録しない', () => {
    beginEnter(world, actor, car, { asPassenger: true, side: -1 });
    const { door } = actor.boarding as BoardingState;
    car.passengerDoor = null;
    stepToPhase('enterCar');
    expect(car.passengerDoor).toBeNull();
    record();
    expect(car.passengerDoor).toBe(door);
    car.passengerDoor = null;
    beginExit(world, actor, car, { asPassenger: true });
    record();
    expect(car.passengerDoor).toBeNull();
  });

  it('降りるときは、扉を開けた時点で使った扉を覚える', () => {
    beginExit(world, actor, car);
    const { door } = actor.boarding as BoardingState;
    const before = actor.usedDoor;
    stepBoarding(world, actor, DT);
    expect(actor.usedDoor).toEqual(before);
    stepToPhase('exitCar');
    expect(actor.usedDoor).toEqual({ vehicleId: car.id, door });
  });

  it('経過時間は、車に離されて動作が止まっている間も進む', () => {
    beginEnter(world, actor, car);
    stepToPhase('openDoor');
    car.x += 1;
    stepBoarding(world, actor, DT);
    const state = actor.boarding as BoardingState;
    const { time, clock } = state;
    stepBoarding(world, actor, DT);
    expect(state.time).toBe(time);
    expect(state.clock).toBeCloseTo(clock + DT, 9);
  });
});

describe('扉の開け閉め', () => {
  it('回り込む間は開けず、開けてから座るまで開けたままにする', () => {
    car.driverId = 'other';
    beginEnter(world, actor, car);
    const held: Partial<Record<BoardingPhase, boolean>> = {};
    repeatWhile(
      () => actor.boarding !== null,
      () => {
        const { phase } = actor.boarding!;
        car.doorTimer = 0;
        stepBoarding(world, actor, DT);
        held[phase] = car.doorTimer > DOOR_CLOSE_SEC;
      },
    );
    expect(held).toEqual({ moveToDoor: false, openDoor: true, pullNpc: true, enterCar: true });
  });

  it('降りるときと引きずり出されるときも開けたままにし、閉め始めたら延ばさない', () => {
    beginExit(world, actor, car);
    stepToPhase('exitCar');
    car.doorTimer = 0;
    stepBoarding(world, actor, DT);
    expect(car.doorTimer).toBeGreaterThan(DOOR_CLOSE_SEC);
    repeatWhile(
      () => car.doorTimer > DOOR_CLOSE_SEC,
      () => stepBoarding(world, actor, DT),
    );
    expect(car.doorTimer).toBe(DOOR_CLOSE_SEC);
    car.doorTimer = 0;
    beginEjected(world, actor, car);
    stepBoarding(world, actor, DT);
    expect(car.doorTimer).toBeGreaterThan(DOOR_CLOSE_SEC);
  });

  it('閉まっている扉の古い記録は引き継がず、長く開けておく予定は縮めない', () => {
    beginExit(world, actor, car);
    Object.assign(car, { openDoors: 0b10, doorTimer: 0 });
    stepBoarding(world, actor, DT);
    expect(car.openDoors).toBe(0b01);
    car.doorTimer = 9;
    stepBoarding(world, actor, DT);
    expect(car.doorTimer).toBe(9);
  });

  it('扉の無い車両は、扉を開けず揺らしもせずに乗り降りする', () => {
    parkCar('kickboard');
    const phases = { enter: ['moveToDoor', 'enterCar'], exit: ['openDoor', 'exitCar'] };
    beginEnter(world, actor, car);
    expect([...new Set(record().map((f) => f.phase))]).toEqual(phases.enter);
    beginExit(world, actor, car);
    const frames = record();
    expect([...new Set(frames.map((f) => f.phase))]).toEqual(phases.exit);
    expect(frames.every((f) => f.sway === 0)).toBe(true);
    expect([car.doorTimer, car.openDoors]).toEqual([0, 0]);
  });

  it.each([
    [2, true],
    [2.1, false],
  ])('%f m/s で走る車から降りるとき、扉を閉めるのは %s', (vx, closes) => {
    car.vx = vx;
    beginExit(world, actor, car);
    expect(record().some((f) => f.phase === 'closeDoor')).toBe(closes);
  });
});

describe('扉までの経路の探し方', () => {
  /** 車の周りで、乗り始める位置を格子状にずらした一覧 */
  const STARTS = Array.from({ length: 36 * 15 }, (_, i) => [43 + Math.floor(i / 15) * 0.4, 36.5 + (i % 15) * 0.5]);

  /**
   * 位置をずらしながら乗り始め、選ばれた扉と経路を並べる
   * @param opts 始め方
   * @returns 位置ごとの扉と経路
   */
  function chosen(opts: Parameters<typeof beginEnter>[3]): unknown[] {
    return STARTS.map(([x, y]) => {
      Object.assign(actor, { x, y, boarding: null });
      beginEnter(world, actor, car, opts);
      return [actor.boarding?.door, actor.boarding?.path];
    });
  }

  /**
   * 扉に着いてからの時間を直接指定したときの、位置ごとの扉と経路
   * @param sec 扉に着いてから終わるまでの時間 [s]
   * @param doors 扉の順番
   * @returns 位置ごとの扉と経路
   */
  function planned(sec: number, doors: readonly number[]): unknown[] {
    return STARTS.map(([x, y]) => {
      Object.assign(actor, { x, y, boarding: null });
      const plan = planDoorRoute(world, actor, car, doors, sec);
      return [plan?.door, plan?.path];
    });
  }
  const { openDoor, pullNpc, enterCar } = BOARDING_PHASE_SEC;

  it('乗り終えるまでの時間に、引きずり出す時間を含めるのは、他人が運転しているときだけ', () => {
    // 小さい車ではどの位置からでも間に合うので、回り込みに時間のかかるトラックで比べる
    parkCar('truck');
    const alone = planned(openDoor + enterCar, [0, 1]);
    const pulling = planned(openDoor + pullNpc + enterCar, [0, 1]);
    const pullOnly = planned(openDoor + pullNpc, [0, 1]);
    // 時間が違えば、間に合う扉や経路が変わる位置がある
    expect(pulling).not.toEqual(alone);
    expect(pullOnly).not.toEqual(alone);
    expect(pullOnly).not.toEqual(pulling);

    expect(chosen(undefined)).toEqual(alone);
    car.driverId = actor.id;
    expect(chosen({})).toEqual(alone);
    car.driverId = 'other';
    expect(chosen({})).toEqual(pulling);
    expect(chosen({ asPassenger: true })).toEqual(planned(openDoor + enterCar, [1, 0]));
    expect(chosen({ pullOnly: true })).toEqual(pullOnly);
  });

  it('運転者は前に使った扉によらず運転席から、乗客は自分か直前の乗客が使った扉から乗る', () => {
    parkCar('taxi');
    /**
     * どこも塞がっていないときに使う扉
     * @param opts 始め方
     * @returns 扉の番号
     */
    const first = (opts: Parameters<typeof beginEnter>[3]): number | undefined => {
      expect(beginEnter(world, actor, car, opts)).toBe(true);
      return actor.boarding?.door;
    };
    const usual = first({ asPassenger: true });
    const others = [0, 1, 2, 3].filter((d) => d !== usual);
    for (const door of others) {
      car.passengerDoor = door;
      expect(first({ asPassenger: true })).toBe(door);
    }
    car.passengerDoor = null;
    actor.usedDoor = { vehicleId: car.id, door: others[1] };
    expect(first({ asPassenger: true })).toBe(others[1]);
    actor.usedDoor = { vehicleId: 'another', door: others[1] };
    expect(first({ asPassenger: true })).toBe(usual);
    actor.usedDoor = { vehicleId: car.id, door: 1 };
    car.passengerDoor = 1;
    expect(first({})).toBe(0);
  });

  it('運転席から降りるときは、乗客が最後に使った扉を参照しない', () => {
    parkCar('taxi');
    car.passengerDoor = 1;
    beginExit(world, actor, car);
    expect(actor.boarding?.door).toBe(0);
  });
});
