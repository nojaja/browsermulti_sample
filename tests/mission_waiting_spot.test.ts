import { describe, expect, it, vi } from 'vitest';
import { getProjectLaneNetwork } from '../src/domain/road/laneNetwork';
import { getProjectRoadSurfaces, type RoadSurfaceQuery } from '../src/domain/road/walkSurface';
import { resolveMissionMarkerFrame } from '../src/game-app/game/systems/MissionMarkerFrame';
import { findOffRoadSpot, findSidewalkSpot } from '../src/game-app/game/systems/MissionWaitingSpot';
import { VehicleMissionSystem } from '../src/game-app/game/systems/VehicleMissionSystem';
import { createVehicleActor } from '../src/game-app/game/VehicleActor';
import { makeMissionPort } from './helpers/missionPortFixture';
import { LANES_TEST_MAP, readTestMapProject } from './helpers/testMaps';

/**
 * 座標から決まる路面を作る
 * @param isRoad 車道か
 * @param isSidewalk 歩道か
 * @returns 路面
 */
function surfacesOf(
  isRoad: (x: number, y: number) => boolean,
  isSidewalk: (x: number, y: number) => boolean,
): RoadSurfaceQuery {
  return { isRoad: vi.fn(isRoad), isSidewalk: vi.fn(isSidewalk) };
}

/** 車道 |y| < 6.5、北側だけに歩道（-9.5 < y < -6.5）がある東西の道 */
const oneSided = surfacesOf(
  (_x, y) => Math.abs(y) < 6.5,
  (_x, y) => y <= -6.5 && y > -9.5,
);
const frame = { x: 0, y: 0, yaw: 0, size: 13 };
const free = vi.fn(() => true);

describe('目的地で待つ NPC の立ち位置', () => {
  it('目的地の車線がある側の歩道の、縁石から離れた所に立たせる', () => {
    const spot = findSidewalkSpot({ surfaces: oneSided, canStand: free }, frame, { x: 0, y: -4 });
    expect(spot?.x).toBeCloseTo(0, 9);
    expect(spot?.y).toBeLessThanOrEqual(-7.1);
    expect(spot?.y).toBeGreaterThan(-9.5);
  });

  it('障害物があれば歩道に沿ってずらし、目的地の側に歩道が無ければ反対側を使う', () => {
    const blockedNear = vi.fn((x: number) => Math.abs(x) > 3);
    const query = { surfaces: oneSided, canStand: blockedNear };
    const shifted = findSidewalkSpot(query, frame, { x: 0, y: -4 });
    expect(shifted?.x).toBeCloseTo(4, 9);
    expect(findSidewalkSpot(query, frame, { x: 0, y: 4 })?.y).toBeLessThan(-6.5);
  });

  it('歩道が無い道では車道の外を選び、立てる所が無ければ null を返す', () => {
    const surfaces = surfacesOf(oneSided.isRoad, () => false);
    expect(findSidewalkSpot({ surfaces, canStand: free }, frame, { x: 0, y: 4 })).toBeNull();
    expect(Math.abs(findOffRoadSpot({ surfaces, canStand: free }, frame)?.y ?? 0)).toBeGreaterThanOrEqual(6.5);
    expect(findOffRoadSpot({ surfaces, canStand: vi.fn(() => false) }, frame)).toBeNull();
  });

  it('実際の道路では、交差点を含むどの車線の目的地でも、大型車でも、歩道の上になる', () => {
    const project = readTestMapProject(LANES_TEST_MAP);
    const laneNetwork = getProjectLaneNetwork(project);
    const surfaces = getProjectRoadSurfaces(project);
    const onRoad: string[] = [];
    let count = 0;
    for (const lane of laneNetwork.paths.values()) {
      if (lane.kind !== 'lane') continue;
      const [a, b] = [lane.points[0], lane.points[lane.points.length - 1]];
      const yaw = Math.atan2(b[1] - a[1], b[0] - a[0]);
      for (const [x, y] of [a, lane.points[lane.points.length >> 1], b]) {
        const dest = { x, y, yaw, kind: 'road' };
        const spot = findSidewalkSpot(
          { surfaces, canStand: free },
          resolveMissionMarkerFrame({ project, laneNetwork }, dest, 18),
          dest,
        );
        count++;
        if (!spot || !surfaces.isSidewalk(spot.x, spot.y) || surfaces.isRoad(spot.x, spot.y))
          onRoad.push(`${lane.id} ${x},${y}`);
      }
    }
    expect(count).toBeGreaterThan(20);
    expect(onRoad).toEqual([]);
  });

  it('ミッション開始時に、目的地の NPC を車道の外へ配置する', () => {
    const fx = makeMissionPort({ rows: [`R${'x'.repeat(24)}R`] });
    const surfaces = surfacesOf(
      (x) => x < 262,
      (x) => x >= 262 && x < 265,
    );
    const port = { ...fx.port, roadSurfaces: surfaces };
    const sys = new VehicleMissionSystem(port);
    const car = createVehicleActor('compact', 'car', 1, 5, 5, 0);
    port.vehicles.set(car.id, car);
    sys.onPlayerEnterVehicle({ id: 'p1' } as never, car);
    expect(port.pedestrians).toHaveLength(1);
    expect(surfaces.isRoad(port.pedestrians[0].x, port.pedestrians[0].y)).toBe(false);
  });
});
