import { describe, expect, it } from 'vitest';
import { getProjectLaneNetwork } from '../../../../../src/domain/road/laneNetwork';
import { getProjectRoadSurfaces, type RoadSurfaceQuery } from '../../../../../src/domain/road/walkSurface';
import { resolveMissionMarkerFrame } from '../../../../../src/game-app/game/systems/mission/MissionMarkerFrame';
import { findOffRoadSpot, findSidewalkSpot } from '../../../../../src/game-app/game/systems/mission/MissionWaitingSpot';
import { VehicleMissionSystem } from '../../../../../src/game-app/game/systems/mission/VehicleMissionSystem';
import { createVehicleActor } from '../../../../../src/game-app/game/VehicleActor';
import { makeMissionPort } from '../../../../helpers/game/missionPortFixture';
import { LANES_TEST_MAP, readTestMapProject } from '../../../../helpers/map/testMaps';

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
  return { isRoad, isSidewalk };
}

/** 車道 |y| < 6.5、北側だけに歩道（-9.5 < y < -6.5）がある東西の道 */
const oneSided = surfacesOf(
  (_x, y) => Math.abs(y) < 6.5,
  (_x, y) => y <= -6.5 && y > -9.5,
);
const frame = { x: 0, y: 0, yaw: 0, size: 13 };
/**
 * 障害物の無い地点を表す。
 * @returns 立てる
 */
const free = () => true;

/**
 * 障害物でふさがれた地点を表す。
 * @returns 立てない
 */
const blocked = () => false;

/** 枠の端から 8m 先が、横へ探す刻み（0.6m から 0.5m おき）にちょうど重なる枠の大きさ */
const SIZE_AT_STEP = 12.2;

/** 斜めの道の枠 */
const tilted = { x: 100, y: 250, yaw: 0.6, size: 13 };

/**
 * 枠の中心から見た位置へ直す
 * @param p ワールド座標
 * @returns [車道に沿った距離, 横への距離]（無ければ null）
 */
function toLocal(p: { x: number; y: number } | null): [number, number] | null {
  if (!p) return null;
  const [dx, dy] = [p.x - tilted.x, p.y - tilted.y];
  const [c, s] = [Math.cos(tilted.yaw), Math.sin(tilted.yaw)];
  /**
   * 計算の誤差を除く
   * @param v 値
   * @returns 100 万分の 1 で丸めた値
   */
  const round = (v: number) => Math.round(v * 1e6) / 1e6 + 0;
  return [round(dx * c + dy * s), round(dy * c - dx * s)];
}

/**
 * 枠の中心から見た位置で決まる条件
 * @param test 条件
 * @returns ワールド座標で調べる関数
 */
function localTest(test: (along: number, across: number) => boolean): (x: number, y: number) => boolean {
  return (x, y) => test(...toLocal({ x, y })!);
}

/**
 * 斜めの道の路面（車道は中心から 7m 以内）
 * @param isSidewalk 横への距離から歩道かを決める条件
 * @returns どこでも立てる路面
 */
function localQuery(isSidewalk: (across: number) => boolean) {
  const surfaces = surfacesOf(
    localTest((along, across) => Math.hypot(along, across) < 7),
    localTest((_along, across) => isSidewalk(across)),
  );
  return { surfaces, canStand: localTest(() => true) };
}

/**
 * 斜めの道で歩道を探す
 * @param query 路面
 * @param across 目的地の横へのずれ [m]
 * @returns 枠の中心から見た立ち位置
 */
function sidewalkFrom(query: ReturnType<typeof localQuery>, across: number): [number, number] | null {
  const dest = { x: tilted.x - Math.sin(tilted.yaw) * across, y: tilted.y + Math.cos(tilted.yaw) * across };
  return toLocal(findSidewalkSpot(query, tilted, dest));
}

describe('目的地で待つ NPC の立ち位置', () => {
  it('目的地の車線がある側の歩道の、縁石から離れた所に立たせる', () => {
    const spot = findSidewalkSpot({ surfaces: oneSided, canStand: free }, frame, { x: 0, y: -4 });
    expect(spot?.x).toBeCloseTo(0, 9);
    expect(spot?.y).toBeLessThanOrEqual(-7.1);
    expect(spot?.y).toBeGreaterThan(-9.5);
  });

  it('障害物があれば歩道に沿ってずらし、目的地の側に歩道が無ければ反対側を使う', () => {
    /**
     * 枠の中心に近い歩道を障害物でふさぐ。
     * @param x ワールド X
     * @returns 立てるか
     */
    const blockedNear = (x: number) => Math.abs(x) > 3;
    const query = { surfaces: oneSided, canStand: blockedNear };
    const shifted = findSidewalkSpot(query, frame, { x: 0, y: -4 });
    expect(shifted?.x).toBeCloseTo(4, 9);
    expect(findSidewalkSpot(query, frame, { x: 0, y: 4 })?.y).toBeLessThan(-6.5);
  });

  it('歩道が無い道では車道の外を選び、立てる所が無ければ null を返す', () => {
    const surfaces = surfacesOf(oneSided.isRoad, () => false);
    expect(findSidewalkSpot({ surfaces, canStand: free }, frame, { x: 0, y: 4 })).toBeNull();
    expect(Math.abs(findOffRoadSpot({ surfaces, canStand: free }, frame)?.y ?? 0)).toBeGreaterThanOrEqual(6.5);
    expect(findOffRoadSpot({ surfaces, canStand: blocked }, frame)).toBeNull();
  });

  it('斜めの道でも、目的地の車線の側から、近い順に前後へ探す', () => {
    const query = localQuery((across) => Math.abs(across) >= 6.3 && Math.abs(across) < 9.5);
    expect(sidewalkFrom(query, 4)).toEqual([0, 7.1]);
    expect(sidewalkFrom(query, -4)).toEqual([0, -7.1]);
    // 中心線の上は、ごくわずかな誤差なら同じ側にそろえる
    expect(sidewalkFrom(query, -0.005)).toEqual([0, 7.1]);
    expect(sidewalkFrom(query, -0.02)).toEqual([0, -7.1]);
    expect(sidewalkFrom({ ...query, canStand: localTest((along) => Math.abs(along) > 3) }, 4)).toEqual([4, 7.1]);
    expect(sidewalkFrom({ ...query, canStand: localTest((along) => along < -3) }, 4)).toEqual([-4, 7.1]);
  });

  it('車道に沿って 24m、枠の外 8m までの歩道を探す', () => {
    const near = localQuery((across) => Math.abs(across) >= 6.3);
    expect(sidewalkFrom({ ...near, canStand: localTest((along) => along > 23) }, 4)).toEqual([24, 7.1]);
    expect(sidewalkFrom({ ...near, canStand: localTest((along) => along > 25) }, 4)).toBeNull();
    // 枠の端は 6.5m なので 14.5m まで
    expect(
      sidewalkFrom(
        localQuery((across) => across >= 13.4),
        4,
      ),
    ).toEqual([0, 14.1]);
    expect(
      sidewalkFrom(
        localQuery((across) => across >= 13.6),
        4,
      ),
    ).toBeNull();
  });

  it('車道の外は、車道の真横から一周 16 方向を、近い順に 30m まで探す', () => {
    const query = localQuery(() => false);
    const all = Array.from({ length: 16 }, (_, i) => Math.PI / 2 + (i * Math.PI) / 8);
    const wrong = all.filter((angle, i) => {
      const [along, across] = [Math.cos(angle) * 8, Math.sin(angle) * 8];
      // 手前の方向から順に、立てない場所にしていく
      const blocked = all.slice(0, i).map((a) => [Math.cos(a) * 8, Math.sin(a) * 8]);
      const canStand = localTest((x, y) => blocked.every(([bx, by]) => Math.hypot(x - bx, y - by) > 0.1));
      const spot = toLocal(findOffRoadSpot({ ...query, canStand }, tilted));
      return !spot || Math.hypot(spot[0] - along, spot[1] - across) > 1e-6;
    });
    expect(wrong).toEqual([]);
    /**
     * 決めた距離より遠くだけに立てるときの立ち位置
     * @param min 距離 [m]
     * @returns 立ち位置
     */
    const far = (min: number) =>
      toLocal(findOffRoadSpot({ ...query, canStand: localTest((x, y) => Math.hypot(x, y) > min) }, tilted));
    expect(far(29)).toEqual([0, 30]);
    expect(far(31)).toBeNull();
  });

  it.each([
    ['右', 1, 7.1],
    ['左', 1.6, -7.1],
  ])('目的地がどちら側かは、東西と南北のずれを道の向きで合わせて決める（%s側）', (_label, dx, across) => {
    // 南へ 1m ずれたまま東へ動くと、斜めの道の中心線を横切って反対側になる
    const query = localQuery((a) => Math.abs(a) >= 6.3 && Math.abs(a) < 9.5);
    const spot = findSidewalkSpot(query, tilted, { x: tilted.x + dx, y: tilted.y + 1 });
    expect(toLocal(spot)).toEqual([0, across]);
  });

  it('探す範囲は、ちょうど枠の端から 8m・24m の地点を含む', () => {
    const beyond = localQuery((a) => a >= 13.4);
    expect(toLocal(findSidewalkSpot(beyond, { ...tilted, size: SIZE_AT_STEP }, tilted))).toEqual([0, 14.1]);
    const canStand = localTest((x, y) => Math.hypot(x, y) > 29);
    // 枠の端 6m + 24m = 30m
    const spot = findOffRoadSpot({ ...localQuery(() => false), canStand }, { ...tilted, size: 12 });
    expect(toLocal(spot)).toEqual([0, 30]);
  });

  it('立てる場所が無くても、各半径の16方向を一度ずつ調べて終わる', () => {
    let samples = 0;
    const query = { ...localQuery(() => false), canStand: blocked };
    const surfaces = surfacesOf(() => {
      samples++;
      return false;
    }, query.surfaces.isSidewalk);
    expect(findOffRoadSpot({ ...query, surfaces }, frame)).toBeNull();
    expect(samples).toBe(15 * 16);
  });

  it('縁石から0.6m離れると歩道を出る地点には立たせない', () => {
    const narrow = localQuery((across) => across >= 6.4 && across <= 6.6);
    expect(sidewalkFrom(narrow, 4)).toBeNull();
  });

  it('中心線から反対側へちょうど1cmのずれは中心線上と同じ側として扱う', () => {
    const surfaces = surfacesOf(oneSided.isRoad, (_x, y) => Math.abs(y) >= 6.5 && Math.abs(y) <= 9.5);
    const spot = findSidewalkSpot({ surfaces, canStand: free }, frame, { x: 0, y: -0.01 });
    expect(spot?.y).toBeCloseTo(7.1, 9);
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
