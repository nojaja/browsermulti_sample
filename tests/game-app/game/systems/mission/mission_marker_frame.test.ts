import { describe, expect, it } from 'vitest';
import { buildLaneNetwork } from '../../../../../src/domain/road/laneNetwork';
import type { RoadProfileId } from '../../../../../src/domain/schema/mapSchema';
import {
  type MissionMarkerSource,
  missionArrowTargetOf,
  missionMarkerKindOf,
  missionMarkersOf,
  isAtMissionDestination,
  missionMarkerFrameOf,
  missionVehicleLength,
  resolveMissionMarkerFrame,
} from '../../../../../src/game-app/game/systems/mission/MissionMarkerFrame';
import { createVehicleActor, type VehicleActor } from '../../../../../src/game-app/game/VehicleActor';
import { gedge, gnode } from '../../../../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../../../../helpers/world/testMapProject';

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
    const parking = { x: 10, y: 98, yaw: 0.3, kind: 'parking' };
    const source = eastWestRoad('R2_4L');
    expect(resolveMissionMarkerFrame(source, parking, 10.6)).toEqual({ x: 10, y: 98, yaw: 0.3, size: 10.6 });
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

  it('道路が複数あるときは、目的地に最も近い道路の幅と中心線を使う', () => {
    const nodes = [gnode('a', 0, 100), gnode('b', 300, 100), gnode('c', 0, 200), gnode('d', 300, 200)];
    const edges = [
      gedge('wide', 'a', 'b', { roadProfile: 'R4_6L_MED' }),
      gedge('narrow', 'c', 'd', { roadProfile: 'R2_4L' }),
    ];
    const source = { project: createTestMapProject({ nodes, edges }), laneNetwork: buildLaneNetwork(nodes, edges) };
    const frame = resolveMissionMarkerFrame(source, { x: 150, y: 198.4, yaw: 0, kind: 'road' }, 4.7);
    expect(frame.y).toBeCloseTo(200, 6);
    expect(frame.size).toBe(13);
  });

  it('車線の網だけがあって道路の一覧が無いマップでも、最小の枠になる', () => {
    const { laneNetwork } = eastWestRoad('R2_4L');
    const dest = { x: 150, y: 98.4, yaw: 0, kind: 'road' };
    expect(resolveMissionMarkerFrame({ project: null, laneNetwork }, dest, 4)).toEqual({
      x: 150,
      y: 98.4,
      yaw: 0,
      size: 7,
    });
  });

  it('目的地の向きに合う車線が無ければ、向きを問わず最も近い車線の道路を使う', () => {
    const across = { x: 150, y: 98.4, yaw: Math.PI / 2, kind: 'road' };
    const frame = resolveMissionMarkerFrame(eastWestRoad('R2_4L'), across, 4.7);
    expect(frame.y).toBeCloseTo(100, 6);
    expect(frame.yaw).toBeCloseTo(0, 6);
    expect(frame.size).toBe(13);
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

  it.each([
    [4.9, 4.9, true],
    [-4.9, 4.9, true],
    [4.9, -4.9, true],
    [5.1, 0, false],
    [-5.1, 0, false],
    [0, 5.1, false],
    [0, -5.1, false],
  ])('斜めの枠でも、向きに沿って %s m・横へ %s m の点が枠の中か → %s', (along, across, expected) => {
    // 枠の中心 (100, 50)・向き (0.8, 0.6)・一辺 10m。目的地は遠くに置く
    const tilted = {
      destX: 300,
      destY: 400,
      destYaw: 0,
      marker: { x: 100, y: 50, yaw: Math.atan2(0.6, 0.8), size: 10 },
    };
    const x = 100 + along * 0.8 - across * 0.6;
    const y = 50 + along * 0.6 + across * 0.8;
    expect(isAtMissionDestination(tilted, x, y, 1)).toBe(expected);
    expect(isAtMissionDestination(tilted, 300.5, 400.5, 1)).toBe(true);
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

describe('表示する目的地マーカー（§4.7）', () => {
  const frame = { x: 10, y: 22, yaw: 0.5, size: 13 };
  const pickupStop = { x: 10, y: 20, z: 1, marker: frame };
  const bus: MissionMarkerSource = {
    id: 'm1',
    mode: 'bus',
    phase: 'driving',
    destX: 10,
    destY: 20,
    destZ: 1,
    destYaw: 0.5,
    marker: frame,
    hasDestination: true,
    onboardPassengerCount: 0,
    passengerCapacity: 12,
    pickupStop,
  };

  it('空のバスは乗車マーカー 1 つに、乗車数と上限を添える', () => {
    expect(missionMarkersOf(bus)).toEqual([{ key: 'm1:10:20', kind: 'pickup', frame, z: 1, label: '0/12' }]);
  });

  it('乗客のいるバスは、降車マーカーと乗車マーカーを同時に出す（乗車マーカーのキーは変わらない）', () => {
    const views = missionMarkersOf({ ...bus, onboardPassengerCount: 3, destX: 90, marker: undefined });
    expect(views).toEqual([
      { key: 'm1:90:20', kind: 'dropoff', frame: { x: 90, y: 20, yaw: 0.5, size: 7 }, z: 1, label: null },
      { key: 'm1:10:20', kind: 'pickup', frame, z: 1, label: '3/12' },
    ]);
  });

  it('降車と乗車が同じ停留所なら、降車マーカー 1 つにまとめて人数を添える', () => {
    const views = missionMarkersOf({ ...bus, onboardPassengerCount: 3 });
    expect(views.map((v) => [v.kind, v.label])).toEqual([['dropoff', '3/12']]);
  });

  it('X だけが同じ別の停留所は、降車と乗車を別のマーカーにする', () => {
    const views = missionMarkersOf({ ...bus, onboardPassengerCount: 3, destY: 90 });
    expect(views.map((v) => v.key)).toEqual(['m1:10:90', 'm1:10:20']);
  });

  it('満員なら降車マーカーだけに人数を添える', () => {
    const views = missionMarkersOf({ ...bus, onboardPassengerCount: 12, pickupStop: undefined });
    expect(views.map((v) => [v.kind, v.label])).toEqual([['dropoff', '12/12']]);
  });

  it('バス以外は目的地だけを出し、文字を添えない', () => {
    const taxi = { ...bus, mode: 'taxi', phase: 'pickup', passengerCapacity: undefined, pickupStop: undefined };
    expect(missionMarkersOf(taxi).map((v) => [v.kind, v.label])).toEqual([['pickup', null]]);
    expect(missionMarkersOf({ ...taxi, hasDestination: false })).toEqual([]);
  });

  it('矢印は目的地を指し、無ければ乗車マーカーの停留所を指す', () => {
    expect(missionArrowTargetOf({ ...bus, onboardPassengerCount: 3, destX: 90 })).toEqual({
      x: 90,
      y: 20,
      z: 1,
      kind: 'dropoff',
    });
    const waiting = { ...bus, hasDestination: false, onboardPassengerCount: 3 };
    expect(missionArrowTargetOf(waiting)).toEqual({ x: 10, y: 20, z: 1, kind: 'pickup' });
    expect(missionMarkersOf(waiting).map((v) => v.kind)).toEqual(['pickup']);
    expect(missionArrowTargetOf({ ...waiting, pickupStop: undefined })).toBeNull();
  });
});
