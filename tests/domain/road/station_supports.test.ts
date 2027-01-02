import { describe, expect, it } from 'vitest';
import type { Vec2 } from '../../../src/domain/road/centerline';
import type { Sinks, TerrainRef } from '../../../src/domain/road/network/NetworkTypes';
import { emitStationSupports } from '../../../src/domain/road/network/StationSupports';
import type { RoadLayout } from '../../../src/domain/road/roadLayout';
import type { GroundRoadRef, ViaductPillarBox } from '../../../src/domain/road/viaductStructure';
import type { MapEdge } from '../../../src/domain/schema/mapSchema';
import type { TerrainSurface } from '../../../src/domain/terrain/terrainSurface';
import { gedge } from '../../helpers/world/roadGraphWorld';

/** 駅の周りの条件 */
interface Surroundings {
  /** 駅の線の終点の Y 座標 [m]（始点は 0） */
  end?: number;
  terrain?: TerrainRef;
  roads?: GroundRoadRef[];
  /** ほかの線と、その中心線 */
  others?: Array<{ edge: MapEdge; line: Vec2[] }>;
}

/** 駅の線（x = 100 を南へ通る、高さ 10m の高架。道床の半幅は 3.6m） */
const STATION = gedge('s', 'a', 'b', {
  kind: 'station',
  elevationMode: 'viaduct',
  viaductHeightMeters: 10,
  roadProfile: 'R1_2L',
});

/**
 * ホームを支える柱を立てる
 * @param around 駅の周りの条件
 * @returns 柱と、描画する頂点の数
 */
function supports(around: Surroundings = {}): { pillars: ViaductPillarBox[]; vertexCount: number } {
  const { end = 40, terrain = {}, roads = [], others = [] } = around;
  const line: Vec2[] = [
    [100, 0],
    [100, end],
  ];
  const lines = [{ edge: STATION, line }, ...others];
  const layout = {
    edges: new Map(lines.map(({ edge, line: centerline }) => [edge.id, { edgeId: edge.id, centerline }])),
  } as unknown as RoadLayout;
  const edgeMap = new Map(lines.map(({ edge }) => [edge.id, edge]));
  const sinks = { viaductVerts: [] as number[], viaductPillars: [] as ViaductPillarBox[] };
  const span = { name: '試験', form: 'elevated' as const, edge: STATION, pts: line, halfWidth: 3.6 };
  emitStationSupports([span], 0, terrain, roads, { layout, edgeMap }, sinks as unknown as Sinks);
  return { pillars: sinks.viaductPillars, vertexCount: sinks.viaductVerts.length / 3 };
}

/**
 * 柱の位置（小数の誤差を丸める）
 * @param around 駅の周りの条件
 * @returns 柱ごとの [X, Y]
 */
function positions(around: Surroundings = {}): number[][] {
  return supports(around).pillars.map((p) => [p.x, p.y].map((v) => Math.round(v * 1000) / 1000));
}

/**
 * 標高の式で決まる地形
 * @param heightAt 標高の式
 * @returns 地形参照
 */
function terrainOf(heightAt: (x: number, y: number) => number): TerrainRef {
  return { surface: { heightAt } as unknown as TerrainSurface };
}

/**
 * どこでも同じ標高の地形
 * @param z 標高
 * @returns 地形参照
 */
function flat(z: number): TerrainRef {
  return terrainOf(() => z);
}

/** 両側の柱（道床 3.6m + ホーム 4.5m の縁から 0.9m 内側） */
const [WEST, EAST] = [92.8, 107.2];

describe('ホームを支える柱', () => {
  it('16m ごとに、ホームの両側へ、地面から床版の下面まで立てる', () => {
    const { pillars, vertexCount } = supports();
    expect(positions()).toEqual([
      [WEST, 8],
      [EAST, 8],
      [WEST, 24],
      [EAST, 24],
    ]);
    expect(pillars[0]).toMatchObject({ w: 0.8, d: 0.8, zBottom: 0, zTop: 9.2, kind: 'column' });
    // 直方体の底を除く 5 面 × 三角形 2 枚
    expect(vertexCount).toBe(4 * 5 * 6);
    expect(positions({ end: 15 })).toEqual([]);
  });

  it('床版の下が 4m に満たない所には立てない', () => {
    /**
     * 東側だけ高い地面
     * @param z 東側の標高
     * @returns 地形参照
     */
    const bank = (z: number): TerrainRef => {
      return terrainOf((x) => (x > 105 ? z : 0));
    };
    expect(positions({ terrain: bank(5), end: 16 })).toHaveLength(2);
    expect(positions({ terrain: bank(5.5), end: 16 })).toEqual([[WEST, 8]]);
    expect(supports({ terrain: flat(30) }).pillars[0]).toMatchObject({ zBottom: 30, zTop: 39.2 });
  });

  it('川の中には立てず、川の外には立てる', () => {
    /**
     * y が 16m より北だけが川の川底の標高
     * @param _x X 座標
     * @param y Y 座標
     * @returns 川底の標高（川の外なら null）
     */
    const riverBedAt = (_x: number, y: number) => (y < 16 ? -3 : null);
    expect(positions({ terrain: { riverBedAt } })).toEqual([
      [WEST, 24],
      [EAST, 24],
    ]);
  });

  it('どれか 1 本の道路の、歩道の外 1m までには立てない', () => {
    /**
     * 東西の道路（車道の半幅 3m・歩道 2m）
     * @param y Y 座標
     * @returns 道路
     */
    const road = (y: number): GroundRoadRef => {
      return {
        pts: [
          [0, y],
          [200, y],
        ],
        halfWidth: 3,
        hasMedian: false,
        sidewalkWidth: 2,
      };
    };
    const south = [
      [WEST, 24],
      [EAST, 24],
    ];
    expect(positions({ roads: [road(2.5), road(200)] })).toEqual(south);
    // 縁からちょうど 1m なら立てる
    expect(positions({ roads: [road(2)] })).toHaveLength(4);
  });

  it('ほかの線路のホームの外 1m までには立てず、道路の線は数えない', () => {
    /**
     * 南北のほかの線
     * @param x X 座標
     * @param kind 種別
     * @returns 線
     */
    const other = (x: number, kind: MapEdge['kind']) => {
      const line: Vec2[] = [
        [x, 0],
        [x, 40],
      ];
      return { edge: gedge('t', 'c', 'd', { kind, roadProfile: 'R1_2L' }), line };
    };
    const west = [
      [WEST, 8],
      [WEST, 24],
    ];
    // 道床 3.6m + ホーム 4.5m + 1m = 9.1m
    expect(positions({ others: [other(116, 'rail')] })).toEqual(west);
    expect(positions({ others: [other(116.5, 'rail')] })).toHaveLength(4);
    expect(positions({ others: [other(116, 'road')] })).toHaveLength(4);
  });
});
