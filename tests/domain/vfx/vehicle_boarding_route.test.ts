import { beforeEach, describe, expect, it, vi } from 'vitest';
import { JUMP_AIR_SEC, jumpDistance, jumpRise, planPathJump } from '../../../src/domain/vfx/boardingJump';
import { BOARD_TIME_LIMIT_SEC, boardingLocalToWorld, computeDoorLayout } from '../../../src/domain/vfx/vehicleBoardingMotion';
import { type DoorSide, resolveVehicleDoors } from '../../../src/domain/vfx/vehicleDoors';
import { isBoardingVehicle } from '../../../src/game-app/game/BoardingState';
import { PlayerActor } from '../../../src/game-app/game/CharacterActor';
import { VEHICLES, type VehicleCategory } from '../../../src/game-app/game/constants';
import { attachTrailerPair, stepAttachedTrailer } from '../../../src/game-app/game/systems/vehicle/TrailerArticulation';
import {
  beginEjected,
  beginEnter,
  beginExit,
  type BoardingOptions,
  type BoardingWorld,
  stepBoarding,
} from '../../../src/game-app/game/systems/vehicle/VehicleBoarding';
import { vehicleObbSurfaceDist } from '../../../src/game-app/game/systems/vehicle/VehicleObbGeometry';
import { createVehicleActor, type VehicleActor } from '../../../src/game-app/game/VehicleActor';
import { InputAction } from '../../../src/game-app/input/InputManager';
import { runBoarding, stepUntilSeated } from '../../helpers/game/boarding';
import { setupPlayerWorld, tickPlayer } from '../../helpers/world/worldStateTestKit';

/** 平らな地面の高さ */
const GROUND_Z = 1.5;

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
    getGroundElevationAt: vi.fn(() => GROUND_Z),
  } as unknown as BoardingWorld;
});

/**
 * 車両を置く
 * @param category 車種
 * @param x X
 * @param y Y
 * @param angle 向き
 * @returns 車両
 */
function park(category: VehicleCategory, x = 0, y = 0, angle = 0): VehicleActor {
  const v = createVehicleActor(category, `v${world.vehicles.size}`, undefined, x, y, angle);
  v.z = GROUND_Z;
  world.vehicles.set(v.id, v);
  return v;
}

/**
 * 荷台をつないだトラックを置く
 * @param bendDeg トラクタに対する荷台の折れ角 [度]
 * @returns トラクタと荷台
 */
function parkTruck(bendDeg = 0): { truck: VehicleActor; trailer: VehicleActor } {
  const truck = park('truck');
  const trailer = park('truck_trailer', -7, 0);
  attachTrailerPair(truck, trailer);
  trailer.angle = (bendDeg * Math.PI) / 180;
  // 折れ角を保ったままキングピンをカプラへ合わせる
  trailer.x = -1.45 - Math.cos(trailer.angle) * 5.5;
  trailer.y = -Math.sin(trailer.angle) * 5.5;
  stepAttachedTrailer(truck, trailer, 0, () => GROUND_Z);
  return { truck, trailer };
}

/**
 * 立ち位置を決めて乗る動作を終わりまで進め、車両に触れた様子を調べる
 * @param v 乗る車両
 * @param at 立ち位置（車両ローカル）
 * @param at.lx 前後位置
 * @param at.ly 左右位置
 * @param opts 始め方
 * @returns 使った扉・イベント・時間・最高の高さと、体が車両の屋根より低いまま重なった車両
 */
function board(
  v: VehicleActor,
  at: { lx: number; ly: number },
  opts: BoardingOptions = {},
): { side: DoorSide; events: string[]; sec: number; maxRise: number; touched: Set<string> } {
  Object.assign(actor, boardingLocalToWorld(v, 1, at));
  expect(beginEnter(world, actor, v, opts)).toBe(true);
  const side = actor.boarding?.side as DoorSide;
  const touched = new Set<string>();
  const events: string[] = [];
  let sec = 0;
  let maxRise = 0;
  while (actor.boarding && sec < 6) {
    const isMoving = actor.boarding.phase === 'moveToDoor';
    const event = stepBoarding(world, actor, 1 / 60);
    sec += 1 / 60;
    if (event !== 'active') events.push(event);
    maxRise = Math.max(maxRise, actor.z - GROUND_Z);
    for (const other of world.vehicles.values()) {
      const top = other.z + VEHICLES[other.category].heightMeters - 0.1;
      if ((isMoving || other !== v) && actor.z < top && vehicleObbSurfaceDist(actor.x, actor.y, other) < 0.1) {
        touched.add(other.id);
      }
    }
  }
  return { side, events, sec, maxRise, touched };
}

describe('荷台をつないだトラックへ乗る (player_controls §5.5)', () => {
  it('助手席側の前寄りからは、荷台のある後ろではなく車の前を回って運転席側へ行く', () => {
    const { truck } = parkTruck();
    const r = board(truck, { lx: 0.5, ly: -2 });
    expect(r).toMatchObject({ side: 1, events: ['seated'], maxRise: 0 });
    expect(r.touched.size).toBe(0);
  });

  it.each([0, 35, -35, 70, -70])('荷台が %i 度折れていても、どこから乗っても荷台を通り抜けない', (bend) => {
    const { truck, trailer } = parkTruck(bend);
    const starts = [
      { lx: 3.4, ly: 0 },
      { lx: 0, ly: 2.2 },
      { lx: 0, ly: -2.2 },
      { lx: -3.6, ly: 2.4 },
      { lx: -3.6, ly: -2.4 },
    ];
    for (const at of starts) {
      if (vehicleObbSurfaceDist(at.lx, at.ly, trailer) < 0.4) continue;
      const r = board(truck, at);
      expect(r.events).toEqual(['seated']);
      expect([...r.touched]).toEqual([]);
    }
  });

  it('運転席側へ回ると制限時間に間に合わないときは、近い側の扉を使う', () => {
    const { truck } = parkTruck();
    truck.driverId = 'other';
    const r = board(truck, { lx: -2, ly: -2 });
    expect(r).toMatchObject({ side: -1, events: ['pull', 'seated'] });
    expect(r.sec).toBeLessThan(BOARD_TIME_LIMIT_SEC);
  });

  it.each([1, -1] as const)('荷台が反対側 (%i の逆) の扉の外を塞いでいるときは、必ず空いている側へ出る', (free) => {
    const { truck, trailer } = parkTruck();
    Object.assign(trailer, { x: 0, y: -free * 3 });
    for (const side of [1, -1] as const) {
      expect(beginExit(world, actor, truck, { side })).toBe(true);
      expect(actor.boarding?.side).toBe(free);
      truck.doorTimer = 1;
      truck.openDoors = side === 1 ? 0b01 : 0b10;
      expect(beginEjected(world, actor, truck)).toBe(true);
      expect(actor.boarding?.side).toBe(free);
    }
  });

  it('乗ろうとしているトラックの荷台には、はねられない', () => {
    const { truck, trailer } = parkTruck();
    const other = park('compact', 30, 30);
    Object.assign(actor, { x: 0, y: 2.2 });
    beginEnter(world, actor, truck);
    expect([truck, trailer, other].map((v) => isBoardingVehicle(actor.boarding, v))).toEqual([true, true, false]);
    expect(isBoardingVehicle(null, trailer)).toBe(false);
    expect(isBoardingVehicle(null, truck)).toBe(false);
  });
});

describe('飛び越えて乗る (player_controls §5.5)', () => {
  /**
   * 前後の間隔を詰めて車を並べる
   * @param category 真ん中の車種
   * @returns 真ん中の車
   */
  function parkBumperToBumper(category: VehicleCategory): VehicleActor {
    const v = park(category);
    const gap = VEHICLES[category].lengthMeters / 2 + VEHICLES.compact.lengthMeters / 2 + 0.3;
    park('compact', gap);
    park('compact', -gap);
    return v;
  }

  it.each([
    ['前寄り', 1],
    ['後ろ寄り', -1],
  ])('前後を車に塞がれていれば、助手席側の%sから車体を飛び越える', (_label, lx) => {
    const car = parkBumperToBumper('compact');
    const r = board(car, { lx, ly: -1.4 });
    expect(r).toMatchObject({ side: 1, events: ['seated'] });
    expect(r.maxRise).toBeGreaterThan(3);
    expect([...r.touched]).toEqual([]);
    expect(r.sec).toBeLessThan(BOARD_TIME_LIMIT_SEC);
    expect(actor.z).toBe(GROUND_Z);
  });

  it('前後が壁で塞がれていても飛び越える', () => {
    const car = park('compact');
    /**
     * 車の前後の壁
     * @param x X
     * @returns 塞がっていれば true
     */
    blocked = (x) => Math.abs(x) > 2;
    expect(board(car, { lx: 0, ly: -1.4 })).toMatchObject({ side: 1, events: ['seated'] });
  });

  it('歩いて回り込めるときは飛ばない', () => {
    expect(board(park('compact'), { lx: 0, ly: -1.4 })).toMatchObject({ side: 1, maxRise: 0 });
  });

  it.each(['truck', 'bus'] as const)('高すぎる・幅の広すぎる車 (%s) は飛び越えず、反対側の扉を使う', (category) => {
    const v = parkBumperToBumper(category);
    const r = board(v, { lx: 0, ly: -VEHICLES[category].widthMeters / 2 - 0.5 });
    expect(r).toMatchObject({ side: -1, events: ['seated'], maxRise: 0 });
  });

  it('壁・柵は飛び越えない', () => {
    const car = park('compact');
    /**
     * 車の前後と、車体の中心線上の柵
     * @param x X
     * @param y Y
     * @returns 塞がっていれば true
     */
    blocked = (x, y) => Math.abs(x) > 2 || Math.abs(y) < 0.1;
    expect(board(car, { lx: 0, ly: -1.4 })).toMatchObject({ side: -1, maxRise: 0 });
  });

  it('走っている車は飛び越えず、飛んでいる間に走り出したら取りやめて、そのまま落下を続ける', () => {
    const car = parkBumperToBumper('compact');
    car.driverId = 'other';
    car.vx = 1.5;
    Object.assign(actor, { x: 0, y: -1.4 });
    beginEnter(world, actor, car);
    expect(actor.boarding?.side).toBe(-1);
    car.vx = 0;
    beginEnter(world, actor, car);
    expect(actor.boarding?.side).toBe(1);
    for (let i = 0; i < 20; i++) stepBoarding(world, actor, 1 / 60);
    car.vx = 1.5;
    expect(stepBoarding(world, actor, 1 / 60)).toBe('cancelled');
    expect(actor.z).toBeGreaterThan(GROUND_Z + 1);
    // 1/3 秒後の上昇速度は 10.8 - 18/3 = 4.8 m/s
    expect(actor.vz).toBeGreaterThan(4);
    expect(actor.vz).toBeLessThan(5.5);
  });

  it('隣の車で扉の外に立てなければ反対側の扉を使い、両側とも立てなければ荷台と壁だけを避ける', () => {
    const car = park('compact');
    park('compact', 0, 2.4);
    expect(board(car, { lx: 0, ly: -1.4 }).side).toBe(-1);
    park('compact', 0, -2.4);
    expect(board(car, { lx: 2.4, ly: 0 })).toMatchObject({ side: 1, events: ['seated'] });
  });

  it('別の高さの道にいる車と、走っている車は障害物に数えない', () => {
    const car = park('compact');
    const above = park('compact', 0, 2.4);
    above.z += 5;
    const passing = park('compact', 0, 2.4);
    passing.vx = 10;
    expect(board(car, { lx: 0, ly: 1.4 }).side).toBe(1);
  });

  it('実際のワールドでも、前後を塞がれた車の上を飛び越えて運転席に着く', () => {
    const { world: real, p } = setupPlayerWorld();
    const gap = VEHICLES.compact.lengthMeters + 0.3;
    const cars = [0, gap, -gap].map((dx) => real.spawnVehicle('compact', p.x + dx, p.y + 1.4, 0, false));
    const groundZ = p.z;
    tickPlayer(real, { actions: InputAction.ENTER_EXIT });
    expect(p.boarding?.path?.jump).toBeDefined();
    tickPlayer(real, {});
    for (let i = 0; i < 35; i++) real.step(1 / 60);
    expect(p.z - groundZ).toBeGreaterThan(VEHICLES.compact.heightMeters);
    stepUntilSeated(real, p, cars[0]);
    expect(p.hp).toBe(100);
  });
});

describe('飛び越える動き', () => {
  it('越える高さにいる間だけ、障害物の上を横切る', () => {
    const jump = planPathJump(5, 1, 3.5, 1.5);
    if (!jump) throw new Error('飛び越えられるはず');
    let prev = 0;
    for (let i = 0; i <= 120; i++) {
      const sec = (JUMP_AIR_SEC * i) / 120;
      const dist = jumpDistance(jump, sec);
      if (dist > 1.001 && dist < 3.499) expect(jumpRise(sec)).toBeGreaterThanOrEqual(1.5);
      expect(dist).toBeGreaterThanOrEqual(prev);
      prev = dist;
    }
    expect(jumpDistance(jump, 0)).toBeCloseTo(0.6, 9);
    expect(prev).toBeCloseTo(3.9, 9);
    expect([jumpRise(-1), jumpRise(JUMP_AIR_SEC + 1)]).toEqual([0, 0]);
    expect(jumpRise(JUMP_AIR_SEC / 2)).toBeCloseTo(3.24, 9);
  });

  it.each([
    ['跳躍の頂点より高い', 1, 2, 3.3],
    ['越えている間に渡りきれない幅', 1, 9, 1.5],
  ])('%s障害物は越えられない', (_label, from, to, height) => {
    expect(planPathJump(10, from, to, height)).toBeNull();
  });
});

describe('乗車の制限時間 (player_controls §5.5)', () => {
  it('範囲の中にいても、3 秒以内に乗れなければ取りやめる', () => {
    const car = park('compact');
    car.driverId = 'other';
    Object.assign(actor, { x: 0, y: 1.6 });
    beginEnter(world, actor, car);
    // 壁に阻まれて、ゆっくり動く車の扉へ近づけない
    car.vx = 0.6;
    /** @returns どこも塞がっている */
    blocked = () => true;
    let sec = 0;
    let event = 'active';
    while (event === 'active' && sec < 5) {
      car.x += car.vx / 60;
      event = stepBoarding(world, actor, 1 / 60);
      sec += 1 / 60;
    }
    expect(event).toBe('cancelled');
    expect(sec).toBeCloseTo(BOARD_TIME_LIMIT_SEC, 1);
    expect(car.driverId).toBe('other');
  });

  it('間に合わない経路しかなければ、即座に乗らずに時間切れになる', () => {
    const { truck } = parkTruck();
    truck.driverId = 'other';
    const doors = resolveVehicleDoors(VEHICLES.truck);
    const stand = boardingLocalToWorld(truck, -1, computeDoorLayout(VEHICLES.truck, doors[1]).stand);
    /**
     * 助手席の扉の立ち位置だけを塞ぐ
     * @param x X
     * @param y Y
     * @returns 塞がっていれば true
     */
    blocked = (x, y) => Math.hypot(x - stand.x, y - stand.y) < 0.05;
    // 荷台の横から車の前を回るしかない
    const r = board(truck, { lx: -4.6, ly: -2.5 });
    expect(r.side).toBe(1);
    expect(r.events.at(-1)).toBe('cancelled');
    expect(r.sec).toBeCloseTo(BOARD_TIME_LIMIT_SEC, 1);
  });

  it('範囲の外から歩いてくる間と、順番を待つ間は時間に数えない', () => {
    const car = park('compact');
    Object.assign(actor, { x: 0, y: 25 });
    beginEnter(world, actor, car, { asPassenger: true, delaySec: 3 });
    const { events, sec } = runBoarding(world, actor);
    expect(events).toEqual(['seated']);
    expect(sec).toBeGreaterThan(6);
  });
});
