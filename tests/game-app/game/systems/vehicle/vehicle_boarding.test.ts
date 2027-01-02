import { beforeEach, describe, expect, it, vi } from 'vitest';
import { boardingWorldToLocal, DOOR_CLOSE_SEC, DOOR_OPEN_SEC } from '../../../../../src/domain/vfx/vehicleBoardingMotion';
import { isBeingDraggedOut } from '../../../../../src/game-app/game/BoardingState';
import { PlayerActor } from '../../../../../src/game-app/game/CharacterActor';
import {
  beginEjected,
  beginEnter,
  beginExit,
  type BoardingWorld,
  stepBoarding,
} from '../../../../../src/game-app/game/systems/vehicle/VehicleBoarding';
import { vehicleObbSurfaceDist } from '../../../../../src/game-app/game/systems/vehicle/VehicleObbGeometry';
import { createVehicleActor, type VehicleActor } from '../../../../../src/game-app/game/VehicleActor';
import { doorExitPoint, repeatWhile, runBoarding } from '../../../../helpers/game/boarding';

describe('乗り降りの状態機械 (player_controls §5.5)', () => {
  let car: VehicleActor;
  let actor: PlayerActor;
  let blocked: (x: number, y: number) => boolean;
  let world: BoardingWorld;

  beforeEach(() => {
    car = createVehicleActor('compact', 'car', undefined, 50, 50, 0);
    actor = new PlayerActor({ id: 'p', name: 'P', isBot: false, colorIndex: 0, x: 50, y: 53 });
    /** @returns 既定ではどこも塞がっていない */
    blocked = () => false;
    world = {
      vehicles: new Map([[car.id, car]]),
      isPointBlocked: vi.fn((x: number, y: number) => blocked(x, y)),
      getGroundElevationAt: vi.fn(() => 1.5),
    } as unknown as BoardingWorld;
  });

  it('無人の車には、扉を開けてから乗り込む', () => {
    expect(beginEnter(world, actor, car)).toBe(true);
    expect(actor.boarding).toMatchObject({ kind: 'enter', phase: 'moveToDoor', side: 1 });
    const phases = new Set<string>();
    repeatWhile(
      () => actor.boarding !== null,
      () => {
        phases.add(actor.boarding!.phase);
        stepBoarding(world, actor, 1 / 60);
      },
    );
    expect([...phases]).toEqual(['moveToDoor', 'openDoor', 'enterCar']);
    expect(actor.z).toBe(1.5);
  });

  it('運転者がいれば、掴んだ時点で 1 度だけ引きずり出しを知らせてから乗る', () => {
    car.driverId = 'other';
    beginEnter(world, actor, car);
    expect(runBoarding(world, actor).events).toEqual(['pull', 'seated']);
  });

  it('乗客として乗るときは、運転者を引きずり出さない', () => {
    car.driverId = 'other';
    beginEnter(world, actor, car, { asPassenger: true, side: -1 });
    expect(actor.boarding?.side).toBe(-1);
    expect(runBoarding(world, actor).events).toEqual(['seated']);
  });

  it('動作中は扉を開けたままにし、乗り込むまで車を止めておく', () => {
    car.isNpc = true;
    car.driverId = 'npc';
    car.aiDriver = { boardingDoorTimer: 0 } as VehicleActor['aiDriver'];
    car.vx = 4;
    beginEnter(world, actor, car);
    repeatWhile(
      () => actor.boarding?.phase === 'moveToDoor',
      () => stepBoarding(world, actor, 1 / 60),
    );
    stepBoarding(world, actor, 1 / 60);
    expect(car.doorTimer).toBeGreaterThan(DOOR_CLOSE_SEC);
    expect(car.openDoors).toBe(0b01);
    expect(car.aiDriver?.boardingDoorTimer).toBeGreaterThan(0);
    for (let i = 0; i < 20; i++) stepBoarding(world, actor, 1 / 60);
    expect(car.vx).toBeLessThan(0.1);
  });

  it('運転席側が塞がれていれば反対側の扉を使い、両側とも塞がれていれば始めない', () => {
    actor.y = 47;
    /**
     * 運転席側だけを塞ぐ
     * @param _x X
     * @param y Y
     * @returns 塞がっていれば true
     */
    blocked = (_x, y) => y > 50;
    expect(beginEnter(world, actor, car)).toBe(true);
    expect(actor.boarding?.side).toBe(-1);
    expect(beginExit(world, actor, car)).toBe(true);
    expect(actor.boarding?.side).toBe(-1);
    actor.boarding = null;
    /** @returns どこも塞がっている */
    blocked = () => true;
    expect([beginEnter(world, actor, car), beginExit(world, actor, car), beginEjected(world, actor, car)]).toEqual([
      false,
      false,
      false,
    ]);
    expect(actor.boarding).toBeNull();
  });

  it('降りるときは、扉が開ききってから車外へ出て、扉を閉めて離れる', () => {
    actor.vehicleId = car.id;
    car.driverId = actor.id;
    beginExit(world, actor, car);
    let sec = 0;
    repeatWhile(
      () => stepBoarding(world, actor, 0.01) !== 'doorOpened',
      () => {
        sec += 0.01;
      },
    );
    expect(sec).toBeCloseTo(DOOR_OPEN_SEC, 1);
    expect(actor.boarding).toMatchObject({ phase: 'exitCar', driving: false });
    const phases = new Set<string>();
    repeatWhile(
      () => actor.boarding !== null,
      () => {
        phases.add(actor.boarding!.phase);
        stepBoarding(world, actor, 0.01);
      },
    );
    expect([...phases]).toEqual(['exitCar', 'closeDoor', 'settle']);
    expect(actor.y).toBeGreaterThan(doorExitPoint(car, 1).y);
  });

  it.each([
    ['急ぐ', 0, true],
    ['走行中の車から降りる', 5, false],
  ])('%sときは扉を閉めずに離れる', (_label, vx, hurried) => {
    car.vx = vx;
    beginExit(world, actor, car, { hurried });
    const { events, sec } = runBoarding(world, actor);
    expect(events).toEqual(['doorOpened', 'finished']);
    expect(sec).toBeLessThan(0.7);
  });

  it('待ち時間の間は扉に触れず、動き始めない', () => {
    beginExit(world, actor, car, { delaySec: 0.5 });
    for (let i = 0; i < 4; i++) expect(stepBoarding(world, actor, 0.1)).toBe('active');
    expect(car.doorTimer).toBe(0);
    expect(actor.boarding?.pose.hidden).toBe(true);
  });

  it('引きずり出された人は、開いている扉の側へ放り出され、地面に着くまで倒れない', () => {
    car.doorTimer = 1;
    car.openDoors = 0b10;
    beginEjected(world, actor, car);
    expect(isBeingDraggedOut(actor.boarding)).toBe(true);
    for (let i = 0; i < 14; i++) stepBoarding(world, actor, 1 / 60);
    expect(isBeingDraggedOut(actor.boarding)).toBe(false);
    expect(actor.boarding).not.toBeNull();
    actor.stunTimer = 2;
    expect(runBoarding(world, actor).events).toEqual(['finished']);
    expect(boardingWorldToLocal(car, -1, actor.x, actor.y).ly).toBeGreaterThan(1.5);
  });

  it('放り出す先が壁の中なら、扉のすぐ外に倒す', () => {
    /**
     * 車から離れた所だけを塞ぐ
     * @param _x X
     * @param y Y
     * @returns 塞がっていれば true
     */
    blocked = (_x, y) => y > 52;
    beginEjected(world, actor, car);
    runBoarding(world, actor);
    expect(actor.y).toBeCloseTo(doorExitPoint(car, 1).y, 9);
  });

  it('両側の扉から同時に乗り降りすると、両方の扉を開ける', () => {
    const other = new PlayerActor({ id: 'q', name: 'Q', isBot: false, colorIndex: 1, x: 50, y: 47 });
    beginExit(world, actor, car);
    beginExit(world, other, car, { side: -1 });
    stepBoarding(world, actor, 0.05);
    stepBoarding(world, other, 0.05);
    expect(car.openDoors).toBe(0b11);
  });

  it.each([
    ['車が爆発した', () => (car.exploded = true)],
    ['車が消えた', () => world.vehicles.delete(car.id)],
    ['気絶した', () => (actor.stunTimer = 1)],
    ['死亡した', () => (actor.alive = false)],
  ])('%sら取りやめる', (_label, happen) => {
    beginEnter(world, actor, car);
    stepBoarding(world, actor, 1 / 60);
    happen();
    expect(stepBoarding(world, actor, 1 / 60)).toBe('cancelled');
    expect(actor.boarding).toBeNull();
  });

  it.each([
    { label: '乗客が乗る車が 3m/s を超えて走り出した', vx: 3.1, event: 'cancelled' },
    { label: '乗客が乗る車がゆっくり動いている', vx: 2.9, event: 'active' },
  ])('$label ときは $event', ({ vx, event }) => {
    car.driverId = 'other';
    beginEnter(world, actor, car, { asPassenger: true });
    car.vx = vx;
    expect(stepBoarding(world, actor, 1 / 60)).toBe(event);
    // プレイヤーが運転する車の速度には手を出さない
    expect(car.vx).toBe(vx);
  });

  /**
   * プレイヤーの運転する車を一定の速さで走らせながら、乗る動作を進める
   * @param vx 車の速さ
   * @returns 起きたイベントと、直前までの車体からの最大の距離
   */
  function boardMovingCar(vx: number): { event: string; maxDist: number } {
    car.driverId = 'other';
    car.vx = vx;
    beginEnter(world, actor, car);
    let maxDist = 0;
    for (let i = 0; i < 600; i++) {
      car.x += vx / 60;
      const before = { x: actor.x, y: actor.y };
      const event = stepBoarding(world, actor, 1 / 60);
      // 車に運ばれず、自分の足で追える分しか進まない
      expect(Math.hypot(actor.x - before.x, actor.y - before.y)).toBeLessThan(0.3);
      if (event !== 'active') return { event, maxDist };
      maxDist = Math.max(maxDist, vehicleObbSurfaceDist(actor.x, actor.y, car));
    }
    return { event: 'none', maxDist };
  }

  it('走って逃げる車に置いていかれ、乗車できる範囲 (2.2m) から外れたら取りやめる', () => {
    const { event, maxDist } = boardMovingCar(14);
    expect(event).toBe('cancelled');
    expect(maxDist).toBeGreaterThan(2);
    expect(car.driverId).toBe('other');
    expect(actor.boarding).toBeNull();
  });

  it('ゆっくり動く車には追いついて、範囲を外れずに運転者を引きずり出す', () => {
    expect(boardMovingCar(3).event).toBe('pull');
  });

  it('範囲の外から歩いてくる乗客は、範囲に入るまで取りやめない', () => {
    actor.y = 56;
    beginEnter(world, actor, car, { asPassenger: true });
    expect(runBoarding(world, actor).events).toEqual(['seated']);
  });

  it('範囲の中で始めた後に外へ飛ばされたら取りやめる', () => {
    beginEnter(world, actor, car);
    stepBoarding(world, actor, 1 / 60);
    actor.y = 60;
    expect(stepBoarding(world, actor, 1 / 60)).toBe('cancelled');
  });

  it('引きずり下ろすだけのときは、運転者を出したら乗り込まずに終わる', () => {
    car.driverId = 'other';
    beginEnter(world, actor, car, { pullOnly: true });
    expect(runBoarding(world, actor).events).toEqual(['pull', 'finished']);
    expect(actor.vehicleId).toBeNull();
    // 扉を開けたときに運転者がいなければ、何もせずに終わる
    car.driverId = null;
    beginEnter(world, actor, car, { pullOnly: true });
    expect(runBoarding(world, actor).events).toEqual(['finished']);
  });
});
