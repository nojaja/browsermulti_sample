import { describe, expect, it } from 'vitest';
import { buildLaneNetwork } from '../src/domain/road/laneNetwork';
import type { RoadProfileId } from '../src/domain/schema/mapSchema';
import {
  missionMarkerKindOf,
  isAtMissionDestination,
  missionMarkerFrameOf,
  missionVehicleLength,
  resolveMissionMarkerFrame,
} from '../src/game-app/game/systems/MissionMarkerFrame';
import { createVehicleActor, type VehicleActor } from '../src/game-app/game/VehicleActor';
import { gedge, gnode } from './helpers/roadGraphWorld';
import { createTestMapProject } from './helpers/testMapProject';

/**
 * 東西に伸びる 1 本道（中心線 y=100）のマップ
 * @param roadProfile 道路断面
 * @returns マップの情報
 */
function eastWestRoad(roadProfile: RoadProfileId) {
  const nodes = [gnode('a', 0, 100), gnode('b', 300, 100)];
  const edges = [gedge('e', 'a', 'b', { roadProfile })];
  return { project: createTestMapProject({ nodes, edges }), laneNetwork: buildLaneNetwork(nodes, edges) };
}

describe('目的地マーカーの枠', () => {
  it.each<[RoadProfileId, number, number]>([
    ['R1_2L', 98.4, 7],
    ['R2_4L', 98.4, 13],
    ['R4_6L_MED', 96, 22.5],
  ])('%s の車道の上では、中心線を中心に車道の幅（最小 7m）になる', (profile, laneY, size) => {
    const frame = resolveMissionMarkerFrame(eastWestRoad(profile), { x: 150, y: laneY, yaw: 0, kind: 'road' }, 4.7);
    expect(frame.x).toBeCloseTo(150, 6);
    expect(frame.y).toBeCloseTo(100, 6);
    expect(frame.yaw).toBeCloseTo(0, 6);
    expect(frame.size).toBe(size);
  });

  it('対向車線の目的地でも同じ中心線に揃い、向きは車線に合わせる', () => {
    const frame = resolveMissionMarkerFrame(eastWestRoad('R2_4L'), { x: 150, y: 102, yaw: Math.PI, kind: 'road' }, 4.7);
    expect(frame.y).toBeCloseTo(100, 6);
    expect(Math.abs(frame.yaw)).toBeCloseTo(Math.PI, 6);
  });

  it('車体が長い車両では全長の大きさになり、車道の幅の方が広ければ車道の幅のまま', () => {
    const parking = { x: 10, y: 20, yaw: 0.3, kind: 'parking' };
    const source = eastWestRoad('R2_4L');
    expect(resolveMissionMarkerFrame(source, parking, 10.6)).toEqual({ x: 10, y: 20, yaw: 0.3, size: 10.6 });
    expect(resolveMissionMarkerFrame(source, parking, 4.7).size).toBe(7);
    const onRoad = { x: 150, y: 98, yaw: 0, kind: 'road' };
    expect(resolveMissionMarkerFrame(source, onRoad, 10.6).size).toBe(13);
    expect(resolveMissionMarkerFrame(source, onRoad, 18.1).size).toBe(18.1);
  });

  it('車道から外れた地点や道路の情報が無いマップでは、目的地を中心にした最小の枠になる', () => {
    const far = { x: 150, y: 130, yaw: 0, kind: 'road' };
    expect(resolveMissionMarkerFrame(eastWestRoad('R2_4L'), far, 4)).toEqual({ x: 150, y: 130, yaw: 0, size: 7 });
    expect(resolveMissionMarkerFrame({ project: null, laneNetwork: null }, far, 4).size).toBe(7);
    expect(missionMarkerFrameOf({ destX: 1, destY: 2, destYaw: 3 })).toEqual({ x: 1, y: 2, yaw: 3, size: 7 });
  });

  it('牽引中のトレーラーの長さも車長に含める', () => {
    const tractor = createVehicleActor('truck', 'tractor', 1, 0, 0, 0);
    const trailer = createVehicleActor('truck', 'trailer', 2, 0, 0, 0);
    const vehicles = new Map<string, VehicleActor>([[trailer.id, trailer]]);
    expect(missionVehicleLength(tractor, vehicles)).toBe(tractor.spec.lengthMeters);
    tractor.attachedTrailerId = trailer.id;
    expect(missionVehicleLength(tractor, vehicles)).toBe(tractor.spec.lengthMeters * 2);
  });
});

describe('目的地への到着判定', () => {
  const mission = { destX: 0, destY: -5, destYaw: 0, marker: { x: 0, y: 0, yaw: Math.PI / 2, size: 13 } };

  it.each([
    [0, 6.4, true],
    [6.4, 6.4, true],
    [0, 6.6, false],
    [6.6, 6.4, false],
    [0, -10.4, true],
    [0, -10.6, false],
  ])('(%s, %s) は枠の中か目的地の半径内なら着いたとみなす', (x, y, expected) => {
    expect(isAtMissionDestination(mission, x, y, 5.5)).toBe(expected);
  });

  it('枠が無ければ半径だけで判定する', () => {
    const { marker: _marker, ...old } = mission;
    expect(isAtMissionDestination(old, 0, 6.4, 5.5)).toBe(false);
  });
});

describe('目的地の種類', () => {
  it.each([
    ['一般車両は車を売る', { mode: 'delivery', phase: 'driving' }, 'sell'],
    ['ADトラックは車を売ると同じ', { mode: 'adtruck', phase: 'driving' }, 'sell'],
    ['タクシーの乗車地点', { mode: 'taxi', phase: 'pickup' }, 'pickup'],
    ['タクシーの乗り込み中', { mode: 'taxi', phase: 'waiting_passenger' }, 'pickup'],
    ['タクシーの降車地点', { mode: 'taxi', phase: 'driving' }, 'dropoff'],
    ['タクシーの降車中', { mode: 'taxi', phase: 'alighting' }, 'dropoff'],
    ['乗客のいないバス', { mode: 'bus', phase: 'driving' }, 'pickup'],
    ['乗客のいるバス', { mode: 'bus', phase: 'driving', onboardPassengerCount: 2 }, 'dropoff'],
  ])('%s', (_label, mission, expected) => {
    expect(missionMarkerKindOf(mission)).toBe(expected);
  });
});
