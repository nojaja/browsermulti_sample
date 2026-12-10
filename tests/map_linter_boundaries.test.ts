import { describe, expect, it } from 'vitest';
import { compileCityMap } from '../src/map/MapCompiler';
import { lintCityMap } from '../src/map/MapLinter';
import {
  type BlockArchetype,
  type CityMapData,
  TileType,
  type TopologyAnchor,
  type TopologyRoad,
} from '../src/map/MapTypes';

/**
 * @param width 検査用地図の横タイル数
 * @param height 検査用地図の縦タイル数
 * @returns 道路とスポーンを個別に配置できる地図
 */
function makeLintMap(width: number, height: number): CityMapData {
  const map = compileCityMap({
    version: '2.0',
    gridSize: { width, height },
    chunkSize: 4,
    tileMeters: 3,
    anchors: [],
    roads: [],
    elevatedNetworks: [],
    zones: [],
  });
  map.tiles.fill(TileType.PARK);
  map.spawnPoints = [];
  return map;
}

/**
 * @param id 路線端点の ID
 * @param x タイル X
 * @param y タイル Y
 * @returns 中央分離帯を検証する端点
 */
function topologyAnchor(id: string, x: number, y: number): TopologyAnchor {
  return { id, name: id, gridPos: { x, y }, elevation: 0, biome: 'shibuya_neon', hasTrafficLight: false };
}

/**
 * @param from 路線の始点
 * @param to 路線の終点
 * @param roadProfile 中央分離帯の扱いを決める道路種別
 * @returns 検査用の道路エッジ
 */
function route(from: string, to: string, roadProfile: TopologyRoad['roadProfile']): TopologyRoad {
  return {
    id: `${from}_${to}`,
    from,
    to,
    roadProfile,
    medianStyle: 'none',
    sidewalkLeft: 'S1_STANDARD',
    sidewalkRight: 'S1_STANDARD',
    elevation: 0,
    trafficDensity: 1,
    routingStyle: 'orthogonal_auto',
  };
}

describe('地図リンターの境界と品質指標', () => {
  it('行末と次行の先頭を隣接扱いせず、道路と走行可能な歩道を集計する', () => {
    const map = makeLintMap(8, 5);
    for (const i of [5, 6, 7, 8, 13, 21]) map.tiles[i] = TileType.ROAD;
    map.tiles.set([TileType.SIDEWALK, TileType.SIDEWALK, TileType.WATER, TileType.BUILDING], 1);
    map.sidewalkStyles[2] = 1;
    map.medianTiles[6] = 1;
    map.slopeTiles[2] = 1;
    map.elevatedTiles[2] = 3;
    map.elevatedTiles[3] = 3;
    map.spawnPoints = [
      { x: -0.1, y: 0 },
      { x: 0, y: -0.1 },
      { x: 24, y: 0 },
      { x: 0, y: 15 },
      { x: 10.5, y: 1 },
      { x: 13.5, y: 1 },
      { x: 4, y: 1 },
      { x: 23.99, y: 14.99 },
    ];
    expect(lintCityMap(map)).toEqual({
      ok: false,
      totalRoadTiles: 6,
      reachableRoadTiles: 5,
      isolatedRoadTiles: 1,
      invalidSpawns: 6,
      shortMedianSegments: 0,
      drivableRatio: 0.15,
      elevationTransitionDensity: 200,
      maxConsecutiveArchetype: 0,
    });
  });

  it('道路上の短いR3/R4分離帯だけを数え、街区の並びから最長の連続数を求める', () => {
    const map = makeLintMap(12, 12);
    map.tiles[1] = TileType.ROAD;
    map.medianTiles[1 * map.width + 2] = 1;
    map.medianTiles[5 * map.width + 2] = 2;
    map.medianTiles[5 * map.width + 5] = 1;
    map.medianTiles[2 * map.width + 4] = 1;
    map.slopeTiles[8] = 1;
    const archetypes: BlockArchetype[] = [
      'courtyard',
      'parking_lot',
      'parking_lot',
      'parking_lot',
      'courtyard',
      'courtyard',
    ];
    map.blocks = archetypes.map((archetype, i) => ({
      id: `${i}`,
      tileRect: { x: i, y: 0, w: 1, h: 1 },
      archetype,
      biome: 'shibuya_neon',
      seed: 99,
      heightBias: 0,
    }));
    const topology = map.topology;
    if (!topology) throw new Error('Missing fixture topology');
    topology.anchors = [
      topologyAnchor('a', 4, 2),
      topologyAnchor('b', 1, 1),
      topologyAnchor('c', 2, 8),
      topologyAnchor('d', 2, 3),
      topologyAnchor('e', 7, 7),
      topologyAnchor('f', 4, 4),
      topologyAnchor('g', 8, 8),
      topologyAnchor('h', 11, 10),
    ];
    topology.roads = [
      route('missing', 'b', 'R3_4L_MED'),
      route('a', 'missing', 'R4_6L_MED'),
      route('a', 'b', 'R3_4L_MED'),
      route('c', 'd', 'R4_6L_MED'),
      route('e', 'f', 'R3_4L_MED'),
      route('g', 'h', 'R4_6L_MED'),
      route('a', 'f', 'R1_2L'),
    ];
    const result = lintCityMap(map);
    expect(result).toMatchObject({
      ok: false,
      shortMedianSegments: 2,
      isolatedRoadTiles: 0,
      invalidSpawns: 0,
      maxConsecutiveArchetype: 3,
    });
    expect(result.elevationTransitionDensity).toBeCloseTo(69.444444);
    map.medianTiles[1 * map.width + 2] = 0;
    map.medianTiles[5 * map.width + 2] = 0;
    expect(lintCityMap(map)).toMatchObject({ ok: true, shortMedianSegments: 0 });
  });

  it('道路のない地図に到達可能タイルがないことを示す', () => {
    const map = makeLintMap(4, 4);
    expect(lintCityMap(map)).toMatchObject({
      ok: false,
      totalRoadTiles: 0,
      reachableRoadTiles: 0,
      isolatedRoadTiles: 0,
    });
  });
});
