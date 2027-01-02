import { describe, expect, it, vi } from 'vitest';
import type { BusStopPlacement } from '../../../../../src/domain/road/busStops';
import type { PlayableWorldBounds } from '../../../../../src/domain/schema/mapSchema';
import type { MissionPassengers } from '../../../../../src/game-app/game/systems/mission/MissionPassengers';
import { MissionStopPlacement } from '../../../../../src/game-app/game/systems/mission/MissionStopPlacement';
import type { BusPickupStop, VehicleMissionState } from '../../../../../src/game-app/game/systems/mission/MissionTypes';
import { VehicleMissionSystem } from '../../../../../src/game-app/game/systems/mission/VehicleMissionSystem';
import { createVehicleActor, type VehicleActor } from '../../../../../src/game-app/game/VehicleActor';
import type { NpcPedestrian } from '../../../../../src/game-app/game/WorldTypes';
import { board, makeCivilian, makeMissionPort, makePlayer, type MissionContext } from '../../../../helpers/game/missionPortFixture';
import { createPartsView } from '../../../../helpers/app/partsView';

/** 座標 */
interface Point {
  x: number;
  y: number;
}

/** 目的地 */
interface Dest extends Point {
  yaw: number;
  kind: string;
}

/** テストから直接呼ぶ停留所の探索 */
interface BusStopInternals {
  getBusStops(): BusStopPlacement[];
  busStopKey(stop: BusStopPlacement): string;
  isBusStopAhead(stop: BusPickupStop, v: VehicleActor): boolean;
  findPickupBusStop(v: VehicleActor): BusStopPlacement | null;
  findNearestOtherBusStop(v: VehicleActor, exclude: string | undefined): BusStopPlacement | null;
  isSameDirectionBusStop(stop: BusStopPlacement, dirX: number, dirY: number): boolean;
  isSameLaneForwardBusStop(stop: BusStopPlacement, v: VehicleActor, dirX: number, dirY: number): boolean;
  pickNextBusStop(v: VehicleActor, exclude: string | undefined, recent: string[] | undefined): BusStopPlacement | null;
}

/** テストから直接呼ぶ非公開の処理 */
interface Internals {
  readonly busStops: BusStopInternals;
  readonly passengers: MissionPassengers;
  reconcileTaxiPassengers(m: VehicleMissionState, v: VehicleActor): boolean;
  stepBusCruise(m: VehicleMissionState, v: VehicleActor): void;
  stepBusWaitingPassenger(m: VehicleMissionState, v: VehicleActor, dt: number): void;
  beginBusAlighting(m: VehicleMissionState, v: VehicleActor): void;
  beginBusBoarding(m: VehicleMissionState, v: VehicleActor): void;
  stepBusAlighting(m: VehicleMissionState, v: VehicleActor, dt: number): void;
  refreshBusPickupStop(m: VehicleMissionState, v: VehicleActor, dt: number): void;
  pointBusToPickupStop(m: VehicleMissionState, v: VehicleActor): void;
  setMissionDestination(...args: unknown[]): void;
  ensureBusDropoff(m: VehicleMissionState, v: VehicleActor, dt: number): void;
  pickPassengerDestination(v: VehicleActor): Dest | null;
  resolveMissionEntry(id: string): [string, VehicleMissionState] | null;
}

/** 斜めの向き [rad]（cos と sin の符号・大きさがどちらも違う角度） */
const SLANT = 2;
/** バスの位置（原点以外） */
const BUS_X = 130;
const BUS_Y = 70;

/**
 * 停留所を作る。
 * @param id 停留所の道路 ID
 * @param x 停車位置 X
 * @param y 停車位置 Y
 * @param headingRad 進行方向
 * @returns 停留所
 */
function makeStop(id: string, x: number, y: number, headingRad = 0): BusStopPlacement {
  return { edgeId: id, dir: 1, zoneCenterS: 10, bayCenterX: x, bayCenterY: y, headingRad } as BusStopPlacement;
}

/**
 * 基準点から、向きに沿った距離と左方向の距離だけずらした点を返す。
 * @param base 基準点
 * @param angle 向き
 * @param along 前方への距離
 * @param across 横（+90 度の側）への距離
 * @returns ずらした点
 */
function offsetFrom(base: Point, angle: number, along: number, across: number): Point {
  return {
    x: base.x + Math.cos(angle) * along - Math.sin(angle) * across,
    y: base.y + Math.sin(angle) * along + Math.cos(angle) * across,
  };
}

/**
 * 乗車マーカーの停留所を作る。
 * @param at 位置
 * @param yaw 向き
 * @param key 停留所キー
 * @returns 乗車マーカーの停留所
 */
function makePickup(at: Point, yaw: number, key = 'k'): BusPickupStop {
  return { key, x: at.x, y: at.y, z: 0, yaw, marker: { x: at.x, y: at.y, yaw, size: 4 } };
}

/** テスト文脈と非公開の処理 */
interface Scene extends MissionContext {
  inner: Internals;
  mission: VehicleMissionState;
}

/**
 * 車両に乗った状態のミッションを用意し、停留所の一覧を差し替える。
 * @param category 車両カテゴリ
 * @param stops 停留所
 * @param angle 車両の向き
 * @param bounds プレイ範囲
 * @returns テスト文脈
 */
function setup(
  category: VehicleActor['category'],
  stops: BusStopPlacement[] = [],
  angle = 0,
  bounds: PlayableWorldBounds | null = null,
): Scene {
  const ctx = board(makeMissionPort({ bounds, randoms: [0.999] }), category, BUS_X, BUS_Y, angle);
  const inner = createPartsView<Internals>(ctx.sys, ['bus', 'taxi', 'progress']);
  vi.spyOn(inner.busStops, 'getBusStops').mockReturnValue(stops);
  const mission = ctx.sys.activeMissions.get(ctx.car.id);
  if (!mission) throw new Error('ミッションが始まっていない');
  return { ...ctx, inner, mission };
}

/**
 * 乗客を車内に置く。
 * @param car 車両
 * @param count 人数
 */
function seat(car: VehicleActor, count: number): void {
  for (let i = 0; i < count; i++) car.passengers.push(makeCivilian(`seat${i}`, car.x, car.y));
}

describe('停留所の向きと位置の判定', () => {
  it('乗車マーカーの停留所は、向きが 60 度以内で前方にある間だけ保つ', () => {
    const { inner, car } = setup('bus', [], SLANT);
    const ahead = offsetFrom(car, SLANT, 5, 12);
    const left = offsetFrom(car, SLANT, 5, -12);
    const behind = offsetFrom(car, SLANT, -5, 12);
    for (const diff of [-0.9, 0, 0.9]) {
      expect(inner.busStops.isBusStopAhead(makePickup(ahead, SLANT + diff), car)).toBe(true);
      expect(inner.busStops.isBusStopAhead(makePickup(left, SLANT + diff), car)).toBe(true);
      expect(inner.busStops.isBusStopAhead(makePickup(behind, SLANT + diff), car)).toBe(false);
    }
    for (const diff of [-1.2, 1.2, Math.PI]) {
      expect(inner.busStops.isBusStopAhead(makePickup(ahead, SLANT + diff), car)).toBe(false);
    }
  });

  it('真横の停留所はまだ前方とみなす', () => {
    const { inner, car } = setup('bus');
    expect(inner.busStops.isBusStopAhead(makePickup({ x: car.x, y: car.y + 9 }, 0), car)).toBe(true);
  });

  it('同じ進行方向の停留所だけを選び、同じ車線は横ずれ 6.5m までとする', () => {
    const { inner, car } = setup('bus', [], SLANT);
    const dirX = Math.cos(SLANT);
    const dirY = Math.sin(SLANT);
    for (const diff of [-0.9, 0.9]) {
      expect(inner.busStops.isSameDirectionBusStop(makeStop('s', 0, 0, SLANT + diff), dirX, dirY)).toBe(true);
    }
    for (const diff of [-1.2, 1.2]) {
      expect(inner.busStops.isSameDirectionBusStop(makeStop('s', 0, 0, SLANT + diff), dirX, dirY)).toBe(false);
    }
    const cases: Array<[number, number, boolean]> = [
      [50, 6, true],
      [50, -6, true],
      [50, 7, false],
      [50, -7, false],
      [-5, 6, false],
      [-5, -6, false],
      [2, 6, true],
      [2, -6, true],
    ];
    for (const [along, across, expected] of cases) {
      const p = offsetFrom(car, SLANT, along, across);
      expect(inner.busStops.isSameLaneForwardBusStop(makeStop('s', p.x, p.y), car, dirX, dirY)).toBe(expected);
    }
  });
});

describe('降車する停留所の選び方', () => {
  it('40m 未満と今の停留所を除いた、最も近い停留所を選ぶ', () => {
    const near = makeStop('near', BUS_X + 30, BUS_Y);
    const current = makeStop('current', BUS_X + 50, BUS_Y);
    const north = makeStop('north', BUS_X, BUS_Y + 60);
    const east = makeStop('east', BUS_X + 70, BUS_Y);
    const { inner, car } = setup('bus', [near, current, east, north]);
    expect(inner.busStops.findNearestOtherBusStop(car, inner.busStops.busStopKey(current))).toBe(north);
  });

  it('同じ距離の停留所は先にあるほうを選ぶ', () => {
    const first = makeStop('first', BUS_X + 60, BUS_Y);
    const second = makeStop('second', BUS_X - 60, BUS_Y);
    const { inner, car } = setup('bus', [first, second]);
    expect(inner.busStops.findNearestOtherBusStop(car, undefined)).toBe(first);
  });

  it('外周に壁がある範囲では、境界ぎわの停留所を選ばない', () => {
    const edge = makeStop('edge', BUS_X + 100, BUS_Y);
    const area = { minX: 0, maxX: BUS_X + 102, minY: 0, maxY: 500 };
    const walled = setup('bus', [edge], 0, { ...area, hasBorder: true });
    expect(walled.inner.busStops.findNearestOtherBusStop(walled.car, undefined)).toBeNull();
    const open = setup('bus', [edge], 0, { ...area, hasBorder: false });
    expect(open.inner.busStops.findNearestOtherBusStop(open.car, undefined)).toBe(edge);
  });

  it('次の停留所は、巡回済みかどうかに関わらず今の停留所を選ばない', () => {
    const current = makeStop('current', BUS_X + 60, BUS_Y);
    const next = makeStop('next', BUS_X + 100, BUS_Y);
    const { inner, car } = setup('bus', [current, next]);
    const currentKey = inner.busStops.busStopKey(current);
    expect(inner.busStops.pickNextBusStop(car, currentKey, [])).toBe(next);
    expect(inner.busStops.pickNextBusStop(car, currentKey, [currentKey, inner.busStops.busStopKey(next)])).toBe(next);
  });

  it('降車地点が決まっている間は変えず、見つからないときは 1 秒待って探し直す', () => {
    const { inner, car, mission } = setup('bus');
    const pick = vi.spyOn(inner, 'pickPassengerDestination').mockReturnValue(null);
    Object.assign(mission, { hasDropoff: true, hasDestination: true, dropoffRetrySec: 0 });
    inner.ensureBusDropoff(mission, car, 0.1);
    expect(mission.hasDestination).toBe(true);
    expect(pick).not.toHaveBeenCalled();

    mission.hasDropoff = false;
    inner.ensureBusDropoff(mission, car, 0.1);
    expect(pick).toHaveBeenCalledTimes(1);
    expect(mission).toMatchObject({ hasDestination: false, hasDropoff: false, dropoffRetrySec: 1 });

    inner.ensureBusDropoff(mission, car, 0.5);
    expect(mission.dropoffRetrySec).toBe(0.5);
    expect(pick).toHaveBeenCalledTimes(1);
    inner.ensureBusDropoff(mission, car, 0.5);
    expect(pick).toHaveBeenCalledTimes(2);
  });
});

describe('乗車マーカーの停留所の更新', () => {
  it('停留所に居る間は探し直さない', () => {
    const { inner, car, mission } = setup('bus');
    const find = vi.spyOn(inner.busStops, 'findPickupBusStop').mockReturnValue(null);
    const current = makePickup(car, 0);
    Object.assign(mission, { pickupStop: current, pickupSearchSec: 0 });
    inner.refreshBusPickupStop(mission, car, 0.1);
    expect(mission.pickupStop).toBe(current);
    expect(find).not.toHaveBeenCalled();
  });

  it('前方の停留所へ向かう間は 0.5 秒おきに探し直し、同じ停留所なら入れ替えない', () => {
    const stop = makeStop('ahead', BUS_X + 80, BUS_Y);
    const { inner, car, mission } = setup('bus', [stop]);
    const find = vi.spyOn(inner.busStops, 'findPickupBusStop');
    const current = makePickup({ x: BUS_X + 80, y: BUS_Y }, 0, inner.busStops.busStopKey(stop));
    Object.assign(mission, { pickupStop: current, pickupSearchSec: 0.5 });
    inner.refreshBusPickupStop(mission, car, 0.25);
    expect(mission.pickupSearchSec).toBe(0.25);
    expect(find).not.toHaveBeenCalled();
    inner.refreshBusPickupStop(mission, car, 0.25);
    expect(find).toHaveBeenCalledTimes(1);
    expect(mission.pickupSearchSec).toBe(0.5);
    expect(mission.pickupStop).toBe(current);
  });

  it('空のバスの目的地は、停留所の位置が変わったときだけ決め直す', () => {
    const { inner, car, mission } = setup('bus');
    const setDestination = vi.spyOn(inner, 'setMissionDestination');
    mission.pickupStop = makePickup({ x: 300, y: 40 }, 0);
    Object.assign(mission, { hasDestination: true, destX: 300, destY: 40 });
    inner.pointBusToPickupStop(mission, car);
    expect(setDestination).not.toHaveBeenCalled();
    mission.destY = 41;
    inner.pointBusToPickupStop(mission, car);
    expect(setDestination).toHaveBeenCalledTimes(1);
    expect(mission.destY).toBe(40);
  });
});

describe('バスの乗り降り', () => {
  it('乗客がいなければ、降車地点に居ても乗車の処理へ進む', () => {
    const { inner, car, mission } = setup('bus');
    const alight = vi.spyOn(inner, 'beginBusAlighting');
    const boarding = vi.spyOn(inner, 'beginBusBoarding');
    Object.assign(mission, { hasDropoff: true, destX: car.x, destY: car.y });
    inner.stepBusCruise(mission, car);
    expect(alight).not.toHaveBeenCalled();
    expect(boarding).toHaveBeenCalledTimes(1);
  });

  it('大勢が降りるときは間隔を詰め、後の人ほど車から離れて降りる', () => {
    const { inner, car, mission } = setup('bus');
    seat(car, 6);
    const alight = vi.spyOn(inner.passengers, 'letPassengerAlight').mockReturnValue(undefined);
    inner.beginBusAlighting(mission, car);
    expect(mission.alightCount).toBe(6);
    expect(alight).toHaveBeenCalledTimes(6);
    alight.mock.calls.forEach(([, , sideOffset, delaySec], i) => {
      expect(sideOffset).toBeCloseTo(2.8 + i * 0.55, 9);
      expect(delaySec).toBeCloseTo(i * 0.2, 9);
    });
  });

  it('降りる動作の途中の人が居る間は降車を終えず、運転者が居なければ次の乗車を始めない', () => {
    const { inner, car, mission, port } = setup('bus');
    const npc = makeCivilian('out', car.x + 3, car.y);
    npc.boarding = { kind: 'exit', vehicleId: car.id } as NpcPedestrian['boarding'];
    port.pedestrians.push(npc);
    const boarding = vi.spyOn(inner, 'beginBusBoarding');
    Object.assign(mission, {
      phase: 'alighting',
      phaseElapsedSec: 5,
      passengerNpcIds: ['out'],
      alightCount: 1,
      hasDropoff: true,
      hasDestination: true,
      activePlayerId: null,
    });
    inner.stepBusAlighting(mission, car, 0.1);
    expect(mission.phase).toBe('alighting');
    npc.boarding = null;
    inner.stepBusAlighting(mission, car, 0.1);
    expect(mission).toMatchObject({ phase: 'driving', hasDropoff: false, hasDestination: false, alightCount: 0 });
    expect(boarding).not.toHaveBeenCalled();
  });

  it('誰も乗らなかったときは乗車の知らせを出さない', () => {
    const { inner, car, mission, port } = setup('bus');
    port.recentHudNotices.length = 0;
    Object.assign(mission, { phase: 'waiting_passenger', passengerNpcIds: [] });
    inner.stepBusWaitingPassenger(mission, car, 0.1);
    expect(mission.phase).toBe('driving');
    expect(port.recentHudNotices).toHaveLength(0);
  });

  it('乗り込む間隔は、同じ車に乗り込み中の人数だけで決まる', () => {
    /**
     * 他の歩行者が居る状態で乗り込みを始め、その動作を返す。
     * @param others 他の歩行者
     * @returns 乗り込みの動作
     */
    const start = (others: NpcPedestrian[]): NpcPedestrian['boarding'] => {
      const { inner, car, mission, port } = setup('bus');
      const npc = makeCivilian('npc', car.x, car.y - 1.8);
      port.pedestrians.push(npc, ...others);
      mission.phaseElapsedSec = 0;
      expect(inner.passengers.boardNpc(npc, car, mission, 0.01, true)).toBe(false);
      const begun = structuredClone(npc.boarding);
      expect(begun).not.toBeNull();
      expect(inner.passengers.boardNpc(npc, car, mission, 0.001, true)).toBe(false);
      return begun;
    };
    const alone = start([]);
    expect(start([makeCivilian('idle', 900, 900)])).toEqual(alone);
    const entering = makeCivilian('entering', 900, 900);
    entering.boarding = { kind: 'enter', vehicleId: 'car1' } as NpcPedestrian['boarding'];
    expect(start([entering])).not.toEqual(alone);
  });

  it('乗客を乗せたバスに乗ると、次の停留所へ運ぶよう知らせる', () => {
    const fx = makeMissionPort();
    const sys = new VehicleMissionSystem(fx.port);
    vi.spyOn(createPartsView<Internals>(sys, ['bus']).busStops, 'getBusStops').mockReturnValue([
      makeStop('next', BUS_X + 100, BUS_Y),
    ]);
    const bus = createVehicleActor('bus', 'car1', undefined, BUS_X, BUS_Y, 0);
    seat(bus, 1);
    const player = makePlayer('p1', BUS_X, BUS_Y);
    player.vehicleId = bus.id;
    fx.port.players.set(player.id, player);
    fx.port.vehicles.set(bus.id, bus);
    sys.onPlayerEnterVehicle(player, bus);
    expect(fx.port.recentHudNotices.map((n) => n.text)).toEqual(['乗客を次の停留所まで運べ！']);
  });
});

describe('タクシーの乗客と段階の食い違い', () => {
  it('乗客が居るのに迎えの段階、または居ないのに送迎中なら空車へ戻す', () => {
    const { inner, car, mission } = setup('taxi');
    /**
     * 段階を設定して食い違いを直す。
     * @param phase 段階
     * @returns 直したか
     */
    const reconcile = (phase: VehicleMissionState['phase']): boolean => {
      mission.phase = phase;
      mission.npcId = null;
      return inner.reconcileTaxiPassengers(mission, car);
    };
    expect(reconcile('pickup')).toBe(false);
    expect(reconcile('waiting_passenger')).toBe(false);
    expect(reconcile('driving')).toBe(true);
    expect(mission.phase).toBe('idle_taxi');
    seat(car, 1);
    expect(reconcile('driving')).toBe(false);
    expect(reconcile('pickup')).toBe(true);
    expect(mission.phase).toBe('idle_taxi');
    expect(reconcile('waiting_passenger')).toBe(true);
    expect(mission.phase).toBe('idle_taxi');
  });
});

describe('乗客の降りる位置', () => {
  it('乗った扉が分からなければ左側から試す', () => {
    const { inner, car, blockedCalls } = setup('taxi', [], SLANT);
    car.passengerDoor = null;
    blockedCalls.length = 0;
    inner.passengers.letPassengerAlight(car, makeCivilian('n', 0, 0), 3);
    const expected = offsetFrom(car, SLANT, 0, -3);
    expect(blockedCalls[0].x).toBeCloseTo(expected.x, 6);
    expect(blockedCalls[0].y).toBeCloseTo(expected.y, 6);
  });

  it('左右が塞がれて後ろへ逃がしたときは、扉の動作を付けず外向きに立たせる', () => {
    const { inner, car, blocked } = setup('taxi', [], 0.4);
    const back = offsetFrom(car, 0.4, -3, 0);
    /**
     * 真後ろ以外は塞がっている
     * @param x X座標
     * @param y Y座標
     * @returns 塞がっていれば true
     */
    blocked.fn = (x, y) => Math.hypot(x - back.x, y - back.y) > 0.1;
    const npc = makeCivilian('n', 0, 0);
    const lateralFree = vi.fn(blocked.fn);
    blocked.fn = lateralFree;
    inner.passengers.letPassengerAlight(car, npc, 3);
    expect(npc.x).toBeCloseTo(back.x, 6);
    expect(npc.y).toBeCloseTo(back.y, 6);
    expect(npc.angle).toBeCloseTo(0.4 - Math.PI, 6);
    expect(npc.boarding).toBeNull();
    // 降りる位置を探した 3 か所のほかに、扉の周りは調べない
    expect(lateralFree).toHaveBeenCalledTimes(3);
  });
});

describe('待ち合わせの立ち位置', () => {
  /**
   * 車道・歩道の範囲を差し替えて立ち位置を求める。
   * @param kind 目的地の種類
   * @param isRoad 車道か
   * @param isSidewalk 歩道か
   * @returns 立ち位置と枠の脇の位置
   */
  function waitAt(
    kind: 'parking' | 'road',
    isRoad: boolean,
    isSidewalk: boolean,
  ): { spot: Point; beside: Point; dest: Dest } {
    const { car, port } = setup('taxi');
    const placement = new MissionStopPlacement(port);
    const surfaces = {
      /** @returns 車道か */
      isRoad: () => isRoad,
      /** @returns 歩道か */
      isSidewalk: () => isSidewalk,
    };
    Object.assign(port, { roadSurfaces: surfaces });
    const dest = { x: 200, y: 90, yaw: 0, kind };
    const frame = placement.resolveMarkerFrame(car, dest);
    return {
      spot: placement.resolveWaitingPosition(car, dest),
      beside: placement.resolveBesideFrame(frame, dest),
      dest,
    };
  }

  it('道路以外の目的地は、枠の脇が車道でなければそこで待つ', () => {
    const { spot, beside, dest } = waitAt('parking', false, true);
    expect(spot).toEqual(beside);
    expect(beside.y).toBeGreaterThan(dest.y + 2);
  });

  it('枠の脇が車道の目的地と道路の目的地は、近い歩道で待つ', () => {
    for (const { spot, dest } of [waitAt('parking', true, true), waitAt('road', false, true)]) {
      expect(spot.x).toBeCloseTo(dest.x, 6);
      expect(spot.y).toBeCloseTo(dest.y + 0.6, 6);
    }
  });

  it('立てるのはプレイ範囲の内側で、壁があれば 1.5m 離れた塞がれていない場所', () => {
    const area = { minX: 0, maxX: 400, minY: 0, maxY: 400 };
    for (const hasBorder of [true, false]) {
      const { port, blocked } = setup('taxi', [], 0, { ...area, hasBorder });
      const placement = new MissionStopPlacement(port);
      Object.assign(port, { roadSurfaces: {} });
      const query = placement.waitingSpotQuery();
      expect(query?.canStand(1, 200)).toBe(!hasBorder);
      expect(query?.canStand(2, 200)).toBe(true);
      expect(query?.canStand(-1, 200)).toBe(false);
      /** @returns 常に塞がっている */
      blocked.fn = () => true;
      expect(query?.canStand(2, 200)).toBe(false);
    }
  });

  it('枠の脇は、目的地の車線がある側を選ぶ', () => {
    const { port } = setup('taxi');
    const placement = new MissionStopPlacement(port);
    const frame = { x: 30, y: 20, yaw: 1.2, size: 6 };
    for (const along of [-3, 0, 3]) {
      for (const across of [-1, 1]) {
        const dest = { ...offsetFrom(frame, frame.yaw, along, across), yaw: frame.yaw, kind: 'road' as const };
        const spot = placement.resolveBesideFrame(frame, dest);
        const expected = offsetFrom(frame, frame.yaw, 0, across * 4.2);
        expect(spot.x).toBeCloseTo(expected.x, 6);
        expect(spot.y).toBeCloseTo(expected.y, 6);
      }
    }
  });
});

describe('ミッションの参照', () => {
  it('停留所で待つ間の要約は目的地なしとし、走行中だけ目的地ありとする', () => {
    const { sys, car, mission } = setup('bus');
    /**
     * 段階と目的地の有無を設定して、要約の目的地の有無を返す。
     * @param phase 段階
     * @param hasDestination 目的地が決まっているか
     * @returns 要約の目的地の有無
     */
    const summarize = (phase: VehicleMissionState['phase'], hasDestination: boolean): boolean | undefined => {
      Object.assign(mission, { phase, hasDestination });
      return sys.getMissionSummaryForVehicle(car.id)?.hasDestination;
    };
    expect(summarize('idle_taxi', true)).toBe(false);
    expect(summarize('driving', false)).toBe(false);
    expect(summarize('driving', true)).toBe(true);
  });

  it('持ち主と違う運転者の ID からもミッションを引ける', () => {
    const { inner, car, mission } = setup('bus');
    Object.assign(mission, { activePlayerId: 'driver', ownerId: 'owner' });
    expect(inner.resolveMissionEntry('driver')).toEqual([car.id, mission]);
    expect(inner.resolveMissionEntry('owner')).toEqual([car.id, mission]);
    expect(inner.resolveMissionEntry('other')).toBeNull();
  });
});
