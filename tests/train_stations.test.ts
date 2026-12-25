import { describe, expect, it } from 'vitest';
import {
  collectStationSites,
  placeTrainStations,
  type RailPath,
  STATION_MAX_RAIL_DISTANCE,
  type StationZones,
} from '../src/domain/rail/trainStations';
import { PLACEMENT_BLOCK_METERS } from '../src/domain/schema/mapSchema';
import { WorldState } from '../src/game-app/game/WorldState';
import { compileV3ProjectToCityMap } from '../src/map/V3RuntimeBridge';
import { RAIL_TEST_MAP, readTestMapProject } from './helpers/testMaps';

/**
 * 矩形の中心
 * @param r 矩形
 * @param r.x 左上 X
 * @param r.y 左上 Y
 * @param r.w 幅
 * @param r.h 高さ
 * @returns 中心
 */
function center(r: { x: number; y: number; w: number; h: number }): { x: number; y: number } {
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

/**
 * 点が矩形の中にあるか
 * @param r 矩形
 * @param r.x 左上 X
 * @param r.y 左上 Y
 * @param r.w 幅
 * @param r.h 高さ
 * @param x X
 * @param y Y
 * @returns 中にあれば true
 */
function inRect(r: { x: number; y: number; w: number; h: number }, x: number, y: number): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/**
 * 進行方向への射影（入口 → 停車 → 出口の順を調べる）
 * @param st 駅
 * @param dx 進行方向 X
 * @param dy 進行方向 Y
 * @returns 入口・停車・出口の射影
 */
function alongOrder(st: StationZones, dx: number, dy: number): number[] {
  return [st.entry, st.stop, st.exit].map((r) => {
    const c = center(r);
    return c.x * dx + c.y * dy;
  });
}

/** 東西に走る直線の線路（西 → 東） */
const EAST_LINE: RailPath = {
  points: [
    { x: 0, y: 100 },
    { x: 400, y: 100 },
  ],
  closed: false,
};

/** 時計回りの四角い環状線 */
const LOOP: RailPath = {
  points: [
    { x: 50, y: 50 },
    { x: 350, y: 50 },
    { x: 350, y: 350 },
    { x: 50, y: 350 },
  ],
  closed: true,
};

/**
 * 駅と巡回列車のある実マップを読み込む。
 * @returns 列車と駅ゾーンを検証するためのワールド
 */
function makeRailWorld() {
  return new WorldState({
    mode: 'points',
    mapId: RAIL_TEST_MAP,
    targetValue: 50000,
    timeLimitSec: 300,
    copsEnabled: false,
    maxWantedLevel: 4,
  });
}

describe('駅を置く場所（station の区画）', () => {
  it('隣り合う station の区画を 1 つの駅の場所にまとめ、中心をワールド座標で返す', () => {
    const sites = collectStationSites({
      '10,5': 'station',
      '11,5': 'station',
      '11,6': 'station',
      '30,30': 'station',
      '12,5': 'office',
    });
    expect(sites).toHaveLength(2);
    const big = sites.find((s) => s.x < 200);
    expect(big?.x).toBeCloseTo(((10.5 + 11.5 + 11.5) / 3) * PLACEMENT_BLOCK_METERS, 6);
    expect(big?.y).toBeCloseTo(((5.5 + 5.5 + 6.5) / 3) * PLACEMENT_BLOCK_METERS, 6);
    expect(collectStationSites(undefined)).toEqual([]);
  });
});

describe('駅の配置', () => {
  it('駅の場所に最も近い線路上に、進行方向へ入口 → 停車 → 出口の順で並べる', () => {
    const [st] = placeTrainStations([EAST_LINE], [{ x: 200, y: 130 }]);
    expect(st).toBeDefined();
    const [entry, stop, exit] = alongOrder(st, 1, 0);
    expect(entry).toBeLessThan(stop);
    expect(stop).toBeLessThan(exit);
    // 線路上を走る列車が各区画を通る
    for (const r of [st.entry, st.stop, st.platform, st.exit]) {
      expect(inRect(r, center(r).x, 100)).toBe(true);
    }
    expect(center(st.stop).x).toBeCloseTo(200, 6);
  });

  it('区画の横幅は、12m を下限に、いちばん外側の線路まで届く広さにする', () => {
    /**
     * 線路の本数ごとの、区画の横幅（東西の線路なので南北の長さ）
     * @param trackCount 線路の本数
     * @returns 入口・停車・ホーム・出口の横幅
     */
    const widths = (trackCount?: number): number[] => {
      const [st] = placeTrainStations([{ ...EAST_LINE, trackCount }], [{ x: 200, y: 130 }]);
      return [st.entry.h, st.stop.h, st.platform.h, st.exit.h];
    };
    expect(widths()).toEqual([12, 12, 16, 12]);
    // 4 本（12.8m）は下限より広い
    for (const w of [widths(4)[0], widths(4)[1]]) expect(w).toBeCloseTo(12.8, 9);
    expect(widths(6)[1]).toBeCloseTo(19.2, 9);
    expect(widths(6)[2]).toBeCloseTo(23.2, 9);
  });

  it('環状線の進行方向（経由点の順）に合わせて向きを変える', () => {
    // 東の辺（北 → 南へ進む）に駅
    const [st] = placeTrainStations([LOOP], [{ x: 380, y: 200 }]);
    const [entry, stop, exit] = alongOrder(st, 0, 1);
    expect(entry).toBeLessThan(stop);
    expect(stop).toBeLessThan(exit);
    expect(center(st.stop).x).toBeCloseTo(350, 6);
  });

  it('線路から遠い場所には駅を作らず、近すぎる駅は 1 つにまとめる', () => {
    expect(placeTrainStations([EAST_LINE], [{ x: 200, y: 100 + STATION_MAX_RAIL_DISTANCE + 5 }])).toHaveLength(0);
    expect(
      placeTrainStations(
        [EAST_LINE],
        [
          { x: 200, y: 110 },
          { x: 210, y: 90 },
        ],
      ),
    ).toHaveLength(1);
    expect(placeTrainStations([], [{ x: 0, y: 0 }])).toHaveLength(0);
  });

  it('駅の場所が無い環状線には、北端と南端に 1 つずつ駅を置く', () => {
    const stations = placeTrainStations([LOOP], []);
    expect(stations).toHaveLength(2);
    const ys = stations.map((s) => center(s.stop).y).sort((a, b) => a - b);
    expect(ys[0]).toBeCloseTo(50, 6);
    expect(ys[1]).toBeCloseTo(350, 6);
    expect(new Set(stations.map((s) => s.id)).size).toBe(2);
  });

  it('駅の場所が無い直線の線路には駅を作らない', () => {
    expect(placeTrainStations([EAST_LINE], [])).toHaveLength(0);
  });
});

describe('マップのコンパイルで駅を作る（どのマップでも）', () => {
  it('環状線フラグの無いマップでも、station の区画の近くの線路に駅ができる（渋谷）', () => {
    const project = readTestMapProject('shibuya');
    expect(project.spec.hasCircularTrain).toBe(false);
    const map = compileV3ProjectToCityMap(project, 'shibuya');
    expect(map.trainStations.length).toBeGreaterThanOrEqual(1);
    const sites = collectStationSites(project.tileRoles);
    for (const st of map.trainStations) {
      const c = center(st.stop);
      const near = Math.min(...sites.map((s) => Math.hypot(s.x - c.x, s.y - c.y)));
      expect(near).toBeLessThanOrEqual(STATION_MAX_RAIL_DISTANCE);
    }
  });

  it('環状線は spec の環状線フラグに関係なく駅とトンネル遮断ができ、停車区画は列車の経路上にある', () => {
    const project = readTestMapProject(RAIL_TEST_MAP);
    const noFlag = { ...project, spec: { ...project.spec, hasCircularTrain: false } };
    const map = compileV3ProjectToCityMap(noFlag, RAIL_TEST_MAP);
    expect(map.trainStations.length).toBeGreaterThanOrEqual(2);
    expect(Array.from(map.tunnelBlockers).some((t) => t > 0)).toBe(true);
    const wps = map.trainLoopWaypoints;
    for (const st of map.trainStations) {
      const c = center(st.stop);
      let best = Infinity;
      for (let i = 0; i < wps.length; i++) {
        const a = wps[i];
        const b = wps[(i + 1) % wps.length];
        const vx = b.x - a.x;
        const vy = b.y - a.y;
        const t = Math.max(0, Math.min(1, ((c.x - a.x) * vx + (c.y - a.y) * vy) / (vx * vx + vy * vy || 1)));
        best = Math.min(best, Math.hypot(a.x + vx * t - c.x, a.y + vy * t - c.y));
      }
      expect(best).toBeLessThan(1);
    }
  });
});

describe('列車が駅に停まる', () => {
  it('環状線を走る列車は駅の停車区画で停まり、発車して走り続ける', () => {
    const world = makeRailWorld();
    const rail = world.getRailVehicle();
    if (!rail) throw new Error('テストマップに列車がありません');
    let departed = false;
    const stopped = new Set<string>();
    for (let i = 0; i < 30 * 180 && stopped.size < 2; i++) {
      world.vehiclePhysics.updateTrain(1 / 30);
      if (rail.stationPhase === 'platform' && rail.currentStationId) stopped.add(rail.currentStationId);
      if (stopped.size > 0 && rail.stationPhase === 'exit' && rail.speed > 0) departed = true;
    }
    expect(stopped.size).toBeGreaterThanOrEqual(2);
    expect(departed).toBe(true);
  }, 60000);

  it('駅の進入区画は4辺の境界を含み、そのすぐ外では進入しない', () => {
    const world = makeRailWorld();
    const rail = world.getRailVehicle();
    const station = world.map.trainStations[0];
    if (!rail || !station) throw new Error('テストマップに列車または駅がありません');
    const { x, y, w, h } = station.entry;
    const mid = center(station.entry);
    const offset = 0.01;
    const cases = [
      { side: '左辺', x, y: mid.y, expected: 'entry' },
      { side: '右辺', x: x + w, y: mid.y, expected: 'entry' },
      { side: '上辺', x: mid.x, y, expected: 'entry' },
      { side: '下辺', x: mid.x, y: y + h, expected: 'entry' },
      { side: '左外', x: x - offset, y: mid.y, expected: 'cruise' },
      { side: '右外', x: x + w + offset, y: mid.y, expected: 'cruise' },
      { side: '上外', x: mid.x, y: y - offset, expected: 'cruise' },
      { side: '下外', x: mid.x, y: y + h + offset, expected: 'cruise' },
    ];
    for (const point of cases) {
      Object.assign(rail, { x: point.x, y: point.y, speed: 0, stationPhase: 'cruise', currentStationId: null });
      world.vehiclePhysics.updateTrain(1 / 30);
      expect(rail.stationPhase, point.side).toBe(point.expected);
      expect(rail.currentStationId, point.side).toBe(point.expected === 'entry' ? station.id : null);
    }
  });
});
