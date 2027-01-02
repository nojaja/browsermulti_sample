import { describe, expect, it } from 'vitest';
import { GameRandom } from '../../src/game-app/game/GameRandom';
import { compileCityMap } from '../../src/map/MapCompiler';
import { lintCityMap, type MapLintReport } from '../../src/map/MapLinter';
import {
  type BlockArchetype,
  type CityMapData,
  TileType,
  type TopologyAnchor,
  type TopologyRoad,
} from '../../src/map/MapTypes';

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

/**
 * 印が広がらなくなるまで隣へ写す方法で、最初の道路とつながるタイルを数える
 * @param map 検査用地図
 * @returns つながっている道路タイル数
 */
function floodFromFirstRoad(map: CityMapData): number {
  const roads = Array.from(map.tiles.keys()).filter((i) => map.tiles[i] === TileType.ROAD);
  const cells = roads.map((i) => ({ x: i % map.width, y: Math.floor(i / map.width) }));
  const reached = new Set(cells.slice(0, 1));
  for (let size = -1; size !== reached.size;) {
    size = reached.size;
    for (const c of cells) {
      if ([...reached].some((r) => Math.abs(r.x - c.x) + Math.abs(r.y - c.y) === 1)) reached.add(c);
    }
  }
  return reached.size;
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

  it.each<[string, (map: CityMapData) => void, Partial<MapLintReport>]>([
    ['孤立した道路', (map) => map.tiles.set([TileType.ROAD], 15), { isolatedRoadTiles: 1 }],
    ['建物の上のスポーン', (map) => map.spawnPoints.push({ x: 4, y: 7 }), { invalidSpawns: 1 }],
  ])('%sが 1 つあるだけで不合格になる', (_, spoil, expected) => {
    const map = makeLintMap(4, 4);
    map.tiles[0] = TileType.ROAD;
    map.tiles[4] = TileType.ROAD;
    map.tiles[2 * 4 + 1] = TileType.BUILDING;
    map.spawnPoints = [{ x: 0, y: 0 }];
    expect(lintCityMap(map)).toMatchObject({ ok: true, invalidSpawns: 0, isolatedRoadTiles: 0 });
    spoil(map);
    expect(lintCityMap(map)).toMatchObject({ ok: false, reachableRoadTiles: 2, ...expected });
  });

  it('分離帯の無い種別の道路は、短区間でも数えない', () => {
    const map = makeLintMap(12, 12);
    map.medianTiles.fill(1);
    const topology = map.topology;
    if (!topology) throw new Error('Missing fixture topology');
    topology.anchors = [topologyAnchor('a', 1, 1), topologyAnchor('b', 3, 1)];
    topology.roads = [route('a', 'b', 'R1_2L')];
    expect(lintCityMap(map).shortMedianSegments).toBe(0);
    topology.roads = [route('a', 'b', 'R3_4L_MED')];
    expect(lintCityMap(map).shortMedianSegments).toBe(1);
  });

  it('散らばった道路でも、最初の道路と上下左右でつながるタイルだけを到達可能とする', () => {
    const random = new GameRandom(20_261_223);
    for (let trial = 0; trial < 60; trial++) {
      const map = makeLintMap(2 + (trial % 5), 7);
      for (let i = 0; i < map.tiles.length; i++) if (random.next() < 0.6) map.tiles[i] = TileType.ROAD;
      expect(lintCityMap(map).reachableRoadTiles).toBe(floodFromFirstRoad(map));
    }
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
