import { describe, expect, it } from 'vitest';
import type { MapId } from '../../src/map/MapSpecs';
import { generateDefaultTopology } from '../../src/map/MapTopology';
import type { BiomeId, RoadProfile } from '../../src/map/MapTypes';

const testMaps: Array<{
  id: MapId;
  dims: [number, number];
  axes: [number[], number[]];
  districts: Array<[number, number, BiomeId, number]>;
}> = [
  {
    id: 'shibuya',
    dims: [96, 96],
    axes: [
      [8, 28, 48, 68],
      [8, 28, 48, 68],
    ],
    districts: [
      [28, 68, 'bunkyo_hill', 2],
      [68, 28, 'marunouchi_cbd', 1],
      [48, 48, 'shibuya_neon', 1],
    ],
  },
  {
    id: 'shinjuku',
    dims: [112, 112],
    axes: [
      [8, 28, 48, 68, 88],
      [8, 28, 48, 68, 88],
    ],
    districts: [
      [48, 88, 'shinjuku_west', 2],
      [68, 28, 'bunkyo_hill', 2],
      [68, 48, 'shibuya_neon', 1],
    ],
  },
  {
    id: 'tokyo',
    dims: [128, 96],
    axes: [
      [8, 28, 48, 68, 88, 108],
      [8, 28, 48, 68],
    ],
    districts: [
      [48, 48, 'imperial_moat', 0],
      [88, 48, 'bay_warehouse', 0],
      [88, 28, 'akiba_rail', 1],
      [28, 28, 'bunkyo_hill', 2],
      [48, 68, 'marunouchi_cbd', 1],
    ],
  },
  {
    id: 'test_layers',
    dims: [96, 96],
    axes: [
      [10, 28, 46, 64, 82],
      [10, 28, 46, 64, 82],
    ],
    districts: [
      [28, 28, 'bay_warehouse', 0],
      [46, 46, 'akiba_rail', 1],
      [64, 46, 'bunkyo_hill', 2],
      [64, 64, 'marunouchi_cbd', 2],
    ],
  },
];

describe('既定地図の道路網と地区配置', () => {
  it.each(testMaps)('$id の道路格子・地区・標高と信号の交互配置を維持する', ({ id, dims, axes, districts }) => {
    const topology = generateDefaultTopology(id);
    const { width, height } = topology.gridSize;
    expect([width, height]).toEqual(dims);
    expect([topology.chunkSize, topology.tileMeters]).toEqual([16, 4]);
    const xAxis = [...new Set(topology.anchors.map((node) => node.gridPos.x))];
    const yAxis = [...new Set(topology.anchors.map((node) => node.gridPos.y))];
    expect([xAxis, yAxis]).toEqual(axes);
    expect(topology.anchors).toHaveLength(xAxis.length * yAxis.length);
    expect(topology.roads).toHaveLength((xAxis.length - 1) * yAxis.length + (yAxis.length - 1) * xAxis.length);
    expect(topology.anchors.slice(0, 2).map((node) => [node.id, node.hasTrafficLight])).toEqual([
      ['node_0_0', true],
      ['node_1_0', false],
    ]);
    expect(topology.anchors.slice(xAxis.length, xAxis.length + 2).map((node) => node.hasTrafficLight)).toEqual([
      false,
      true,
    ]);
    for (const [x, y, biome, elevation] of districts) {
      const match = topology.anchors.find((node) => node.gridPos.x === x && node.gridPos.y === y);
      expect(match).toMatchObject({ biome, elevation });
    }
  });

  it('広域地図では地形と地区を横断して幹線を配分し、短い生活道路と歩道を残す', () => {
    const topology = generateDefaultTopology('yamanote_full');
    const anchors = new Map(topology.anchors.map((node) => [node.id, node]));
    const profiles = new Map<RoadProfile, number>();
    const densities = new Map<RoadProfile, number>([
      ['R4_6L_MED', 0.9],
      ['R3_4L_MED', 0.75],
      ['R2_4L', 0.6],
      ['R1_2L', 0.35],
    ]);
    expect(topology.anchors).toHaveLength(299);
    expect(topology.anchors.at(-1)?.gridPos).toEqual({ x: 302, y: 542 });
    for (const road of topology.roads) {
      const a = anchors.get(road.from);
      const b = anchors.get(road.to);
      if (!a || !b) throw new Error(`Missing endpoint for ${road.id}`);
      profiles.set(road.roadProfile, (profiles.get(road.roadProfile) ?? 0) + 1);
      expect(road.elevation).toBe(a.elevation);
      expect(road.routingStyle).toBe('orthogonal_auto');
      expect(road.trafficDensity).toBe(densities.get(road.roadProfile));
      expect(Math.abs(a.gridPos.x - b.gridPos.x) + Math.abs(a.gridPos.y - b.gridPos.y)).toBe(24);
    }
    expect(profiles).toEqual(
      new Map([
        ['R1_2L', 258],
        ['R2_4L', 157],
        ['R3_4L_MED', 102],
        ['R4_6L_MED', 45],
      ]),
    );
    expect(topology.roads).toContainEqual(
      expect.objectContaining({
        roadProfile: 'R4_6L_MED',
        medianStyle: 'expressway_pillars',
        overheadStructure: 'shuto_expwy_z3',
      }),
    );
    expect(topology.roads[0]).toMatchObject({ id: 'road_h_0_0', from: 'node_0_0', to: 'node_1_0' });
    expect(topology.roads[1]).toMatchObject({ id: 'road_v_0_0', from: 'node_0_0', to: 'node_0_1' });
    const districtSamples: Array<[number, number, BiomeId, number]> = [
      [62, 134, 'bunkyo_hill', 2],
      [62, 158, 'shinjuku_west', 2],
      [62, 326, 'shibuya_neon', 2],
      [62, 398, 'shibuya_neon', 1],
      [134, 398, 'shibuya_neon', 2],
      [62, 470, 'shibuya_neon', 2],
      [158, 254, 'imperial_moat', 0],
      [206, 326, 'bunkyo_hill', 2],
      [230, 254, 'marunouchi_cbd', 1],
      [206, 398, 'bay_warehouse', 0],
      [230, 158, 'akiba_rail', 1],
      [206, 110, 'ueno_shitamachi', 1],
    ];
    for (const [x, y, biome, elevation] of districtSamples) {
      const match = topology.anchors.find((node) => node.gridPos.x === x && node.gridPos.y === y);
      expect(match).toMatchObject({ biome, elevation });
    }
  });

  it('外周の環状鉄道、東西の線路と高架道路を地図の寸法に合わせる', () => {
    const city = generateDefaultTopology('yamanote_full');
    expect(city.elevatedNetworks).toEqual([
      {
        id: 'jr_yamanote_loop',
        type: 'railway_loop',
        elevationOffset: 2,
        isOuterBoundary: true,
        waypoints: [
          [3, 3],
          [316, 3],
          [316, 556],
          [3, 556],
        ],
      },
      {
        id: 'jr_chuo_line',
        type: 'railway_line',
        elevationOffset: 2,
        waypoints: [
          [7, 246],
          [160, 246],
          [312, 246],
        ],
      },
      {
        id: 'shuto_c1_loop',
        type: 'expressway_2l',
        elevationOffset: 2,
        waypoints: [
          [80, 179],
          [249, 179],
          [249, 380],
          [80, 380],
          [80, 179],
        ],
        rampNodes: ['kasumigaseki_ramp', 'shibuya_ramp', 'ginza_ramp'],
      },
    ]);
    expect(city.zones[0]?.polygon).toEqual([
      [153, 246],
      [217, 246],
      [217, 324],
      [153, 324],
    ]);
    expect(generateDefaultTopology('tokyo').zones[0]?.polygon).toEqual([
      [44, 32],
      [79, 32],
      [79, 63],
      [44, 63],
    ]);
    expect(generateDefaultTopology('tokyo').elevatedNetworks).toEqual([]);
    expect(generateDefaultTopology('shinjuku').elevatedNetworks).toEqual([
      {
        id: 'shuto_local_line',
        type: 'expressway_2l',
        elevationOffset: 2,
        waypoints: [
          [4, 39],
          [107, 39],
        ],
      },
    ]);
  });
});
