import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BOARD_RANGE,
  BOARD_TIME_LIMIT_SEC,
  boardingLocalToWorld,
  computeDoorLayout,
  doorPathSec,
} from '../../../src/domain/vfx/vehicleBoardingMotion';
import { type DoorSide, resolveVehicleDoors } from '../../../src/domain/vfx/vehicleDoors';
import { PlayerActor } from '../../../src/game-app/game/CharacterActor';
import { VEHICLES, type VehicleCategory } from '../../../src/game-app/game/constants';
import {
  type BoardingWorld,
  type DoorRoutePlan,
  isStandBlocked,
  pickExitDoor,
  planDoorRoute,
} from '../../../src/game-app/game/systems/vehicle/BoardingRoute';
import { createVehicleActor, type VehicleActor } from '../../../src/game-app/game/VehicleActor';

const COMPACT = VEHICLES.compact;
/** 車体の側面から体の中心までの、触れている距離 [m] */
const BESIDE = COMPACT.widthMeters / 2 + 0.5;

let world: BoardingWorld;
let actor: PlayerActor;
let blocked: (x: number, y: number) => boolean;

beforeEach(() => {
  actor = new PlayerActor({ id: 'p', name: 'P', isBot: false, colorIndex: 0, x: 0, y: 0 });
  /** @returns 既定ではどこも塞がっていない */
  blocked = () => false;
  world = {
    vehicles: new Map(),
    isPointBlocked: vi.fn((x: number, y: number) => blocked(x, y)),
    getGroundElevationAt: vi.fn(() => 0),
  } as unknown as BoardingWorld;
});

/**
 * 車両を置く
 * @param x X
 * @param y Y
 * @param category 車種
 * @returns 車両
 */
function park(x = 0, y = 0, category: VehicleCategory = 'compact'): VehicleActor {
  const v = createVehicleActor(category, `v${world.vehicles.size}`, undefined, x, y, 0);
  world.vehicles.set(v.id, v);
  return v;
}

/**
 * 運転席側（ドア 0）へ行く経路を探す
 * @param v 乗る車両
 * @param lx 立ち位置の前後
 * @param ly 立ち位置の左右（運転席側が正）
 * @param doors 使いたい順の扉
 * @returns 行き方
 */
function plan(v: VehicleActor, lx: number, ly: number, doors: readonly number[] = [0]): DoorRoutePlan | null {
  Object.assign(actor, boardingLocalToWorld(v, 1, { lx, ly }));
  return planDoorRoute(world, actor, v, doors, 0.5);
}

/**
 * 扉の外の立ち位置（ワールド座標）
 * @param v 車両
 * @param door 扉の番号
 * @returns 立ち位置
 */
function standOf(v: VehicleActor, door: number): { x: number; y: number } {
  const target = resolveVehicleDoors(v.spec)[door];
  return boardingLocalToWorld(v, target.side, computeDoorLayout(v.spec, target).stand);
}

describe('回り込みの邪魔になる車両', () => {
  /** 運転席の扉の外を塞ぐ車の位置（車体の横に並べる） */
  const SIDE_Y = 2.4;

  it.each([
    ['1 m/s で動く車は止まっているものとして避ける', { vx: 1 }, -1],
    ['1 m/s より速い車は避けない', { vx: 1.01 }, 1],
    ['高さの差が 2m 未満なら避ける', { z: 1.99 }, -1],
    ['高さの差が 2m なら別の道にいるとみなす', { z: 2 }, 1],
    ['低い側の道も同じ', { z: -2 }, 1],
  ] as const)('%s', (_label, state, side: DoorSide) => {
    const car = park(20, 30);
    Object.assign(park(20, 30 + SIDE_Y), state);
    expect(plan(car, 0, -BESIDE, [0, 1])?.side).toBe(side);
  });

  it('高架の上でも、同じ高さに止まっている車は避ける', () => {
    const car = Object.assign(park(20, 30), { z: 5 });
    park(20, 30 + SIDE_Y).z = 5;
    expect(plan(car, 0, -BESIDE, [0, 1])?.side).toBe(-1);
  });

  it('乗る車そのものは障害物に数えず、離れた所の車には影響されない', () => {
    const car = park(20, 30);
    park(20, 60);
    const path = plan(car, 0, BESIDE)?.path;
    expect(path?.jump).toBeUndefined();
    expect(path?.total).toBeLessThan(1);
  });

  it('始めから車に触れていても、離れる向きには歩ける', () => {
    const car = park();
    // 扉の後ろ寄りで、隣の車に体が触れた所から始める
    park(-1.2, BESIDE + 0.2 + COMPACT.widthMeters / 2 + 0.1);
    const route = plan(car, -1.2, BESIDE + 0.1);
    expect(route).not.toBeNull();
  });
});

describe('飛び越える経路', () => {
  /**
   * 車の前後だけを塞ぎ、回り込めなくする
   */
  function wallOffEnds(): void {
    /**
     * 車の前後の壁
     * @param x X
     * @returns 塞がっていれば true
     */
    blocked = (x) => Math.abs(x) > 2;
  }

  it('車体の上に入る所から出る所までを横切り、その前後で踏み切り・着地する', () => {
    const car = park();
    wallOffEnds();
    const path = plan(car, 0, -1.6)?.path;
    const jump = path?.jump;
    if (!path || !jump) throw new Error('飛び越えるはず');
    // 体の半径の分だけ車体より広く横切る
    const width = COMPACT.widthMeters + 2 * (actor.radius - 0.05);
    const slope = path.total / Math.abs(standOf(car, 0).y + 1.6);
    expect(jump.crossTo - jump.crossFrom).toBeGreaterThan(width * slope - 0.01);
    expect(jump.crossTo - jump.crossFrom).toBeLessThan(width * slope + 0.25);
    expect(jump.crossFrom).toBeGreaterThan(0);
    expect(jump.from).toBeLessThanOrEqual(jump.crossFrom);
    expect(jump.to).toBeLessThanOrEqual(path.total);
    expect(jump.to).toBeGreaterThan(jump.crossTo - 1e-9);
  });

  it('車体に触れた所から始めるときは、始めから車体の上にいるものとして踏み切る', () => {
    const car = park();
    wallOffEnds();
    const jump = plan(car, 0, -COMPACT.widthMeters / 2 - 0.02)?.path.jump;
    expect(jump?.crossFrom).toBe(0);
    expect(jump?.from).toBe(0);
  });

  it('越える高さは足元の地面から測るので、高架の上でも同じように飛び越える', () => {
    const car = park();
    wallOffEnds();
    const onGround = plan(car, 0, -1.6)?.path;
    car.z = 5;
    vi.mocked(world.getGroundElevationAt).mockReturnValue(5);
    expect(onGround?.jump).toBeDefined();
    expect(plan(car, 0, -1.6)?.path).toEqual(onGround);
  });

  it('1 m/s までの車は飛び越え、それより速ければ飛び越えない', () => {
    const car = park();
    wallOffEnds();
    car.vx = 1;
    expect(plan(car, 0, -1.6)?.path.jump).toBeDefined();
    car.vx = 1.01;
    expect(plan(car, 0, -1.6)).toBeNull();
  });

  it('着地する場所にも壁の中にも降りない', () => {
    const car = park();
    wallOffEnds();
    const { x, y } = standOf(car, 0);
    const ends = blocked;
    /**
     * 前後の壁と、扉のすぐ手前の柵
     * @param px X
     * @param py Y
     * @returns 塞がっていれば true
     */
    blocked = (px, py) => ends(px, py) || (Math.abs(px - x) < 2 && py < y - 0.05 && py > y - 0.2);
    expect(plan(car, 0, -1.6)).toBeNull();
  });

  it('着地する直前の細い柵も見落とさない', () => {
    const car = park();
    wallOffEnds();
    const { x, y } = standOf(car, 0);
    const ends = blocked;
    /**
     * 前後の壁と、立ち位置の 5〜13cm 手前の細い柵
     * @param px X
     * @param py Y
     * @returns 塞がっていれば true
     */
    blocked = (px, py) => ends(px, py) || (Math.abs(px - x) < 2 && py < y - 0.05 && py > y - 0.13);
    expect(plan(car, 0, -1.6)).toBeNull();
  });

  it('角を塞がれて歩けなくても、何も横切らない直線では跳ばず、車体を横切る所でだけ跳ぶ', () => {
    const car = park();
    const [halfL, halfW] = [COMPACT.lengthMeters / 2, COMPACT.widthMeters / 2];
    /**
     * 扉側の前の角の柱と、車の後ろの壁
     * @param x X
     * @param y Y
     * @returns 塞がっていれば true
     */
    blocked = (x, y) => Math.hypot(x - halfL - 0.4, y - halfW - 0.62) < 0.6 || x < -halfL - 0.2;
    const jump = plan(car, halfL, 4)?.path.jump;
    if (!jump) throw new Error('飛び越えるはず');
    expect(jump.crossTo - jump.crossFrom).toBeGreaterThan(COMPACT.widthMeters);
    /** @returns 何も塞がっていない */
    blocked = () => false;
    expect(plan(car, halfL, 4)?.path.jump).toBeUndefined();
  });
});

describe('乗車の制限時間に間に合う経路', () => {
  it('範囲 (2.2m) の中から始めるときだけ、3 秒に間に合う経路を先に選ぶ', () => {
    const bus = park(0, 0, 'bus');
    const { lengthMeters, widthMeters } = VEHICLES.bus;
    const near = plan(bus, -lengthMeters / 2, -widthMeters / 2 - BOARD_RANGE + 0.1, [0, 1]);
    const outside = plan(bus, -lengthMeters / 2, -widthMeters / 2 - BOARD_RANGE - 0.1, [0, 1]);
    // 中からは近い側の扉へ、外からは（時間を数えないので）使いたい順の扉へ行く
    expect(near?.door).toBe(1);
    expect(outside?.door).toBe(0);
    expect((near?.path.total ?? 0) / 5).toBeLessThan(BOARD_TIME_LIMIT_SEC);
  });

  it('ちょうど 2.2m の所からも時間を数え、ちょうど間に合う経路は選ぶ', () => {
    const bus = park(0, 0, 'bus');
    const { lengthMeters, widthMeters } = VEHICLES.bus;
    Object.assign(actor, { x: -lengthMeters / 2, y: -(widthMeters / 2 + BOARD_RANGE) });
    expect(planDoorRoute(world, actor, bus, [0, 1], 0.5)?.door).toBe(1);

    const truck = park(100, 0, 'truck');
    Object.assign(actor, { x: 100 - VEHICLES.truck.lengthMeters / 2, y: -VEHICLES.truck.widthMeters / 2 - 1 });
    const path = planDoorRoute(world, actor, truck, [0], 0)?.path;
    if (!path) throw new Error('回り込めるはず');
    // 残り時間が、経路に掛かる時間と 1 ビットの違いも無く等しくなる「扉に着いてからの時間」
    const budget = BOARD_TIME_LIMIT_SEC - 0.1;
    const after = budget - doorPathSec(path);
    expect(budget - after).toBe(doorPathSec(path));
    expect(planDoorRoute(world, actor, truck, [0, 1], after)?.door).toBe(0);
  });

  it('扉に着いてからの時間と 0.1 秒の余裕を引いた残りに間に合う経路だけを、先に選ぶ', () => {
    const truck = park(0, 0, 'truck');
    const { lengthMeters, widthMeters } = VEHICLES.truck;
    Object.assign(actor, { x: -lengthMeters / 2, y: -widthMeters / 2 - 1 });
    const path = planDoorRoute(world, actor, truck, [0], 0)?.path;
    if (!path) throw new Error('回り込めるはず');
    const spare = BOARD_TIME_LIMIT_SEC - 0.1 - doorPathSec(path);
    expect(spare).toBeGreaterThan(0.05);
    expect(planDoorRoute(world, actor, truck, [0, 1], spare - 0.02)).toMatchObject({ door: 0, path });
    expect(planDoorRoute(world, actor, truck, [0, 1], spare + 0.02)?.door).toBe(1);
  });

  it('どの車でも、飛び越えるのは車体を横切るときだけで、車体の外に着地する', () => {
    const jumped = new Set<number>();
    for (const category of ['compact', 'kickboard', 'truck'] as const) {
      const car = park(0, 0, category);
      for (let i = 0; i < 25 * 9; i++) {
        const [x, y] = [((i % 25) - 12) * 0.4, (Math.floor(i / 25) - 4) * 0.6];
        for (const sec of [0, 1.5, 2.2, 2.6]) {
          Object.assign(actor, { x, y });
          const route = planDoorRoute(world, actor, car, [0], sec);
          const jump = route?.path.jump;
          if (!route || !jump) continue;
          expect(jump.crossTo).toBeLessThanOrEqual(route.path.total);
          expect(jump.crossTo - jump.crossFrom).toBeGreaterThan(0.1);
          jumped.add(Math.sign(y));
        }
      }
      world.vehicles.clear();
    }
    expect(jumped.has(-1)).toBe(true);
  });

  it('間に合う扉が無ければ、間に合わなくても行ける扉を選ぶ', () => {
    const bus = park(0, 0, 'bus');
    const { lengthMeters, widthMeters } = VEHICLES.bus;
    expect(plan(bus, -lengthMeters / 2, -widthMeters / 2 - 1)?.door).toBe(0);
  });
});

describe('扉の前に立てるか', () => {
  it.each(['stand', 'stepBack'] as const)(
    '扉を開ける前の位置と引く位置のどちらか (%s) が塞がれていれば、反対側の扉を使う',
    (key) => {
      const car = park(20, 30);
      const layout = computeDoorLayout(car.spec, resolveVehicleDoors(car.spec)[0]);
      const at = boardingLocalToWorld(car, 1, layout[key]);
      /**
       * 調べる位置だけを塞ぐ
       * @param x X
       * @param y Y
       * @returns 塞がっていれば true
       */
      blocked = (x, y) => Math.hypot(x - at.x, y - at.y) < 0.02;
      expect(plan(car, 1, BESIDE, [0, 1])?.door).toBe(1);
    },
  );
});

describe('降りる扉', () => {
  it('外に立てる扉を使いたい順に選び、どこにも立てなければ使わない', () => {
    const car = park(20, 30);
    expect(pickExitDoor(world, actor, car, [0, 1])?.door).toBe(0);
    expect(pickExitDoor(world, actor, car, [1, 0])).toMatchObject({ door: 1, side: -1 });
    /**
     * 運転席側だけを塞ぐ
     * @param _x X
     * @param y Y
     * @returns 塞がっていれば true
     */
    blocked = (_x, y) => y > 30;
    expect(pickExitDoor(world, actor, car, [0, 1])?.door).toBe(1);
    expect(pickExitDoor(world, actor, car, [0])).toBeNull();
  });

  it('隣に止まった車では塞がれたとみなさず、連結中の荷台だけを避ける', () => {
    const car = park(20, 30);
    const beside = park(20, 32.4);
    const at = { lx: 0, ly: 2.4 };
    expect(isStandBlocked(world, actor, car, 1, at)).toBe(false);
    car.attachedTrailerId = beside.id;
    expect(isStandBlocked(world, actor, car, 1, at)).toBe(true);
    expect(isStandBlocked(world, actor, car, -1, at)).toBe(false);
    car.attachedTrailerId = 'missing';
    expect(isStandBlocked(world, actor, car, 1, at)).toBe(false);
  });
});
