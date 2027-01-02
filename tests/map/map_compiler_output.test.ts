import { describe, expect, it } from 'vitest';
import { compileCityMap } from '../../src/map/MapCompiler';
import type { MapId } from '../../src/map/MapSpecs';
import { DEFAULT_BIOME_SPAWNS } from '../../src/map/MapTopology';
import { BIOME_LIST, type TopologyAnchor, type TopologyData, type TopologyRoad } from '../../src/map/MapTypes';

const TILE = 4;
const W = 60;
const H = 40;

/**
 * 信号付きの交差点を作る
 * @param id 交差点 ID
 * @param x タイル X
 * @param y タイル Y
 * @returns 交差点
 */
function anchor(id: string, x: number, y: number): TopologyAnchor {
  return { id, name: id, gridPos: { x, y }, elevation: 0, biome: 'shibuya_neon', hasTrafficLight: true };
}

/**
 * 交差点どうしを結ぶ道路を作る
 * @param from 始点の交差点 ID
 * @param to 終点の交差点 ID
 * @returns 道路
 */
function road(from: string, to: string): TopologyRoad {
  return {
    id: `${from}_${to}`,
    from,
    to,
    roadProfile: 'R1_2L',
    medianStyle: 'none',
    sidewalkLeft: 'S1_STANDARD',
    sidewalkRight: 'S1_STANDARD',
    elevation: 0,
    trafficDensity: 0.5,
    routingStyle: 'orthogonal_auto',
  };
}

/**
 * 横 3 × 縦 2 の格子状の道路を持つトポロジー
 * @param extra 上書きする項目
 * @returns トポロジー
 */
function gridTopology(extra: Partial<TopologyData> = {}): TopologyData {
  const xs = [10, 30, 50];
  const ys = [10, 30];
  const anchors = ys.flatMap((y, r) => xs.map((x, c) => anchor(`a${r}${c}`, x, y)));
  const roads = [
    ...ys.flatMap((_, r) => [road(`a${r}0`, `a${r}1`), road(`a${r}1`, `a${r}2`)]),
    ...xs.map((_, c) => road(`a0${c}`, `a1${c}`)),
  ];
  return {
    version: '2.0',
    gridSize: { width: W, height: H },
    chunkSize: 8,
    tileMeters: TILE,
    anchors,
    roads,
    elevatedNetworks: [],
    zones: [],
    ...extra,
  };
}

/**
 * 高架鉄道を 1 本持つトポロジー
 * @param waypoints 高架の通過点（タイル座標）
 * @returns トポロジー
 */
function railTopology(waypoints: Array<[number, number]>): TopologyData {
  return gridTopology({
    elevatedNetworks: [{ id: 'loop', type: 'railway_loop', isOuterBoundary: true, elevationOffset: 2, waypoints }],
  });
}

describe('compileCityMap の寸法と乱数の種', () => {
  it('トポロジーの寸法・チャンク・タイルの大きさを引き継ぎ、0 なら既定値にする', () => {
    const map = compileCityMap(gridTopology());
    expect([map.id, map.width, map.height, map.chunkSize, map.tileSize]).toEqual(['shibuya', W, H, 8, TILE]);
    expect(map.tiles).toHaveLength(W * H);
    const fallback = compileCityMap(gridTopology({ chunkSize: 0, tileMeters: 0 }));
    expect([fallback.chunkSize, fallback.tileSize]).toEqual([16, 4]);
    expect(compileCityMap(gridTopology({ tileMeters: 5 })).tileSize).toBe(5);
  });

  it('乱数の種はマップファイルの指定、マップ ID の組み込み値、先頭のマップの順に決まる', () => {
    /**
     * 街区の乱数の種を並べる
     * @param id マップ ID
     * @param spec マップファイル側の指定
     * @param spec.seed 乱数の種
     * @returns 街区ごとの種
     */
    const seeds = (id?: MapId, spec?: { seed: number }) =>
      compileCityMap(gridTopology(), undefined, undefined, id, spec).blocks.map((b) => b.seed);
    expect(seeds().length).toBeGreaterThan(0);
    expect(seeds('tokyo')).toEqual(seeds('shibuya', { seed: 303 }));
    expect(seeds('tokyo')).not.toEqual(seeds('shibuya'));
    expect(seeds('unknown' as MapId)).toEqual(seeds('shibuya'));
    expect(seeds()).toEqual(seeds('shibuya', { seed: 101 }));
    expect(compileCityMap(gridTopology(), undefined, undefined, 'tokyo').id).toBe('tokyo');
  });

  it('街区の上書きと手動パッチを省略すると空として扱う', () => {
    const map = compileCityMap(gridTopology());
    expect(map.blockOverrides).toEqual({ blocks: {} });
    expect(map.manualPatches).toEqual({ patches: [] });
  });
});

describe('compileCityMap の区域・施設', () => {
  const map = compileCityMap(gridTopology());
  const halfW = (W * TILE) / 2;
  const halfH = (H * TILE) / 2;
  const NW = { x: 0, y: 0, w: halfW, h: halfH };
  const NE = { x: halfW, y: 0, w: halfW, h: halfH };
  const SW = { x: 0, y: halfH, w: halfW, h: halfH };
  const SE = { x: halfW, y: halfH, w: halfW, h: halfH };

  it('マップを 4 分割した区域に、出現量と縄張りの反社を割り当てる', () => {
    expect(map.mapZones.map((z) => [z.id, z.name, z.rect, z.hansyaId])).toEqual([
      ['zone_nw', '商業・繁華街北西', NW, 'hansya_alpha'],
      ['zone_ne', 'オフィス・高級街北東', NE, undefined],
      ['zone_sw', '下町・工業南西', SW, 'hansya_beta'],
      ['zone_se', '歓楽・湾岸南東', SE, 'hansya_gamma'],
    ]);
    expect(map.mapZones.map((z) => [z.car_density, z.ped_density])).toEqual([
      [650, 600],
      [700, 500],
      [550, 550],
      [600, 650],
    ]);
  });

  it('反社の縄張りは区域と一致し、敵対先と怒りの段階ごとの武器を持つ', () => {
    expect(map.hansyaZones).toEqual([
      {
        id: 'hansya_alpha',
        name: 'ザイバツ・コーポレーション',
        rect: NW,
        colorHex: 0x9333ea,
        hostileHansyaIds: ['hansya_beta'],
        weapons: { basic: 'pistol', angry: 'smg', hate: 'rocket' },
      },
      {
        id: 'hansya_beta',
        name: 'ヤクザ・シンジケート',
        rect: SW,
        colorHex: 0x2563eb,
        hostileHansyaIds: ['hansya_alpha', 'hansya_gamma'],
        weapons: { basic: 'pistol', angry: 'shotgun', hate: 'flamethrower' },
      },
      {
        id: 'hansya_gamma',
        name: 'ルーニー・反社勢',
        rect: SE,
        colorHex: 0x16a34a,
        hostileHansyaIds: ['hansya_beta'],
        weapons: { basic: 'pistol', angry: 'dual_pistol', hate: 'molotov' },
      },
    ]);
  });

  it('固定施設は区域の中心と中央に置き、バス停は先頭 4 つの信号の 2 タイル右に置く', () => {
    expect(map.trafficLightZones).toHaveLength(6);
    const w = W * TILE;
    const h = H * TILE;
    expect(map.facilityZones).toEqual([
      { id: 'fac_police_1', kind: 'police_station', x: w / 4, y: h / 4, radius: 40 },
      { id: 'fac_fire_1', kind: 'fire_station', x: (w * 3) / 4, y: h / 4, radius: 40 },
      { id: 'fac_hospital_1', kind: 'hospital', x: w / 4, y: (h * 3) / 4, radius: 40 },
      { id: 'fac_church_1', kind: 'church', x: w / 2, y: h / 2, radius: 24 },
      ...map.trafficLightZones.slice(0, 4).map((tl, i) => ({
        id: `fac_bus_${i}`,
        kind: 'bus_stop',
        x: tl.x + 2 * TILE,
        y: tl.y,
        radius: 24,
      })),
    ]);
  });

  it('信号が 4 つ未満なら、信号の数だけバス停を置く', () => {
    const topology = gridTopology();
    for (const a of topology.anchors.slice(1)) a.hasTrafficLight = false;
    const stops = compileCityMap(topology).facilityZones.filter((f) => f.kind === 'bus_stop');
    expect(stops.map((f) => f.id)).toEqual(['fac_bus_0']);
  });

  it('バイオームの出現量は既定値に、指定された項目だけを上書きする', () => {
    expect(map.biomeSpawns).toEqual(DEFAULT_BIOME_SPAWNS);
    const custom = compileCityMap(
      gridTopology({ biomeSpawns: { akiba_rail: { car_density: 7, ped_density: 9 } } }),
    ).biomeSpawns;
    expect(Object.keys(custom)).toEqual(BIOME_LIST);
    expect(custom.akiba_rail).toEqual({ ...DEFAULT_BIOME_SPAWNS.akiba_rail, car_density: 7, ped_density: 9 });
    expect(custom.bunkyo_hill).toEqual(DEFAULT_BIOME_SPAWNS.bunkyo_hill);
  });
});

describe('compileCityMap の鉄道路線', () => {
  it('路線の指定が無ければ高架の通過点から作り、4 点以上なら環状にする', () => {
    const square = compileCityMap(
      railTopology([
        [5, 5],
        [55, 5],
        [55, 35],
        [5, 35],
      ]),
    );
    expect(square.trainLoopWaypoints.length).toBeGreaterThanOrEqual(4);
    expect(square.railTracks).toEqual([
      { id: 'loop_main', points: square.trainLoopWaypoints.map(({ x, y }) => ({ x, y })), closed: true },
    ]);
  });

  it.each([2, 3])('通過点が %i 点なら開いた路線にする', (count) => {
    const points: Array<[number, number]> = [
      [5, 5],
      [55, 5],
      [55, 35],
    ];
    const map = compileCityMap(railTopology(points.slice(0, count)));
    expect(map.trainLoopWaypoints).toHaveLength(count);
    expect(map.railTracks).toEqual([{ id: 'loop_main', points: map.trainLoopWaypoints, closed: false }]);
  });

  it('通過点が無い・1 点だけなら路線を作らない', () => {
    expect(compileCityMap(gridTopology()).railTracks).toEqual([]);
    expect(compileCityMap(railTopology([[5, 5]])).railTracks).toEqual([]);
  });

  it('指定された路線を優先し、点が足りない路線は除く', () => {
    const line = {
      id: 'line',
      closed: false,
      points: [
        { x: 0, y: 0 },
        { x: 80, y: 0 },
      ],
    };
    const dot = { id: 'dot', closed: false, points: [{ x: 0, y: 0 }] };
    const base = railTopology([
      [5, 5],
      [55, 5],
      [55, 35],
      [5, 35],
    ]);
    expect(compileCityMap({ ...base, railTracks: [dot, line] }).railTracks).toEqual([line]);
    expect(compileCityMap({ ...base, railTracks: [dot] }).railTracks?.map((t) => t.id)).toEqual(['loop_main']);
  });
});
