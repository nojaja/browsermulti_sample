import { describe, expect, it, vi } from 'vitest';
import type { LaneNetwork, LanePath } from '../../../src/domain/road/laneNetwork';
import { VEHICLES } from '../../../src/game-app/game/constants';
import {
  expresswaySpeed,
  isOnExpressway,
  mergeYieldSpeed,
  nearestDrivingLane,
} from '../../../src/game-app/game/npc/traffic/lane/ExpresswayDriving';
import type { VehicleActor } from '../../../src/game-app/game/WorldTypes';
import { addNpcVehicle, TrafficStubWorld } from '../../helpers/world/trafficStubWorld';

/** 街の地面の高さ [m] */
const STREET = 4;

/**
 * 高さ 4m の街と、車線 'deck' だけの高速道路があるワールドを作る
 * @returns ワールド
 */
function createWorld() {
  const world = new TrafficStubWorld(100, 100);
  world.getGroundElevationAt.mockReturnValue(STREET);
  return Object.assign(world, {
    expresswayLanes: { deck: { paths: new Map([['deck', {}]]) } } as never,
  });
}

/**
 * 合流点へ向かう、X 軸に沿った長さ 100m の経路
 * @param id ID
 * @param y 経路の Y
 * @param mergeIds 同じ車線へ入る他の経路
 * @returns 経路
 */
function mergePath(id: string, y: number, mergeIds?: string[]): LanePath {
  const points = [
    [0, y],
    [100, y],
  ];
  return { id, points, cum: [0, 100], length: 100, mergeIds } as unknown as LanePath;
}

describe('高速道路にいるかの判定', () => {
  it.each([
    ['車線を走り、床版がまだ低い', 'deck', 1, true],
    ['車線から外れて、床版の上にいる', 'street', 10, true],
    ['街の車線を走っている', 'street', 0, false],
  ])('%s', (_name, laneId, lift, expected) => {
    const world = createWorld();
    const v = addNpcVehicle(world, 'v', 'compact', 10, 10, 0, { laneId });
    v.z = STREET + lift;
    expect(isOnExpressway(world.asWorld(), v)).toBe(expected);
  });
});

describe('高速道路の無いマップと、床版の上の車線', () => {
  it('高速道路の無いマップでは、高い所にいても高速道路の上とみなさない', () => {
    const world = new TrafficStubWorld(100, 100);
    const v = addNpcVehicle(world, 'v', 'compact', 10, 10);
    v.z = 10;
    expect(isOnExpressway(world.asWorld(), v)).toBe(false);
  });

  it('床版の上の車は、進む向きの合う高速道路の車線を探す', () => {
    const nearestLane = vi.fn(() => null);
    const world = Object.assign(createWorld(), { expresswayLanes: { deck: { nearestLane } } as never });
    const v = addNpcVehicle(world, 'v', 'compact', 10, 20, 0.5);
    v.z = STREET + 10;
    expect(nearestDrivingLane(world.asWorld(), {} as LaneNetwork, v)).toBeNull();
    expect(nearestLane.mock.calls).toEqual([[10, 20, 0.5, true]]);
  });
});

describe('高速道路での目標の速度', () => {
  it.each([
    ['取付道路の低い所では落とす', 4.9, false, 11],
    ['地面から 5m ちょうどからは巡航する', 5, false, 18],
    ['逃げる車は速い', 10, true, 22],
  ])('%s', (_name, lift, aggression, expected) => {
    const world = createWorld();
    const v = addNpcVehicle(world, 'v', 'sports', 10, 10, 0, { aggression });
    v.z = STREET + lift;
    expect(VEHICLES.sports.aiMaxSpeed ?? VEHICLES.sports.maxSpeed).toBeGreaterThan(22);
    expect(expresswaySpeed(world.asWorld(), v)).toBe(expected);
  });
});

describe('合流の順番', () => {
  /**
   * 合流点まで 40m の車から見た、速度の上限
   * @param others 相手の車（残り [m] と速さ [m/s]）
   * @returns 上限 [m/s]
   */
  function limitAgainst(others: Array<{ remaining: number; speed: number }>): number {
    const world = createWorld();
    const mine = mergePath('mine', 0, ['other']);
    const net = { paths: new Map([['other', mergePath('other', 8)]]) } as unknown as LaneNetwork;
    const me = addNpcVehicle(world, 'me', 'compact', 60, 0, 0, { laneId: 'mine' });
    const cars: VehicleActor[] = others.map(({ remaining, speed }, i) => {
      const car = addNpcVehicle(world, `o${i}`, 'truck', 100 - remaining, 8, 0, { laneId: 'other' });
      car.vx = speed;
      return car;
    });
    return mergeYieldSpeed(me, net, mine, 60, [me, ...cars]);
  }
  const halves = (VEHICLES.compact.lengthMeters + VEHICLES.truck.lengthMeters) / 2;

  it('先に入る車の速さに、車間 3m を除いた余りを足した速度まで', () => {
    expect(limitAgainst([{ remaining: 20, speed: 5 }])).toBeCloseTo(5 + 20 - halves - 3, 9);
  });

  it('先に入る車が複数なら、いちばん遅い上限に合わせ、近すぎれば止まる', () => {
    const far = { remaining: 10, speed: 5 };
    expect(limitAgainst([{ remaining: 20, speed: 5 }, far])).toBeCloseTo(5 + 20 - halves - 3, 9);
    expect(limitAgainst([{ remaining: 39, speed: 0 }])).toBe(0);
  });

  it('同時に着く車どうしは、ID の若い方が先に入る', () => {
    const world = createWorld();
    const net = { paths: new Map([['other', mergePath('other', 8)]]) } as unknown as LaneNetwork;
    const first = addNpcVehicle(world, 'a', 'compact', 60, 8, 0, { laneId: 'other' });
    const second = addNpcVehicle(world, 'b', 'compact', 60, 8, 0, { laneId: 'other' });
    const path = mergePath('mine', 0, ['other']);
    expect(mergeYieldSpeed(first, net, path, 60, [second])).toBe(Infinity);
    expect(mergeYieldSpeed(second, net, path, 60, [first])).toBe(0);
  });

  it('合流点まで 45m ちょうどから順番を決め、それより手前と自分自身には譲らない', () => {
    const world = createWorld();
    const paths = new Map(['mine', 'other'].map((id) => [id, mergePath(id, 0)]));
    const net = { paths } as unknown as LaneNetwork;
    const me = addNpcVehicle(world, 'me', 'compact', 80, 0, 0, { laneId: 'mine' });
    const other = addNpcVehicle(world, 'other', 'compact', 95, 0, 0, { laneId: 'other' });
    const path = mergePath('mine', 0, ['mine', 'other']);
    expect(mergeYieldSpeed(me, net, path, 55, [other])).toBeLessThan(45);
    expect(mergeYieldSpeed(me, net, path, 54.9, [other])).toBe(Infinity);
    expect(mergeYieldSpeed(me, net, path, 60, [me])).toBe(Infinity);
  });

  it('後から入る車には譲らない', () => {
    expect(limitAgainst([{ remaining: 41, speed: 5 }])).toBe(Infinity);
  });
});
