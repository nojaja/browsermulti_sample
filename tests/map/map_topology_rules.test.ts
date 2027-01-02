import { describe, expect, it } from 'vitest';
import type { MapId } from '../../src/map/MapSpecs';
import {
  assignRoadProfilesByPercentile,
  buildRawEdge,
  buildTopologyAnchors,
  buildTopologyRoad,
  collectRawTopologyEdges,
  determineBiome,
  generateDefaultTopology,
  pickSidewalks,
  type RawEdge,
  resolveGridParams,
  resolveMedianStyle,
} from '../../src/map/MapTopology';
import type { BiomeId, RoadProfile, TopologyAnchor } from '../../src/map/MapTypes';

/**
 * テスト用アンカーを作る。
 * @param biome バイオーム
 * @param id アンカー ID
 * @returns 標高 1・信号なしのアンカー
 */
function anchor(biome: BiomeId, id = 'a'): TopologyAnchor {
  return { id, name: id, gridPos: { x: 0, y: 0 }, elevation: 1, biome, hasTrafficLight: false };
}

/**
 * テスト用の生エッジを作る。
 * @param biome 始点バイオーム
 * @param isMidRing 環状線上か
 * @param score 重要度スコア
 * @param id エッジ ID
 * @returns 生エッジ
 */
function rawEdge(biome: BiomeId, isMidRing = false, score = 0, id = 'e'): RawEdge {
  return { id, from: anchor(biome, 'from'), to: anchor(biome, 'to'), score, isMidRing };
}

// 各行: マップ, nx, ny, 期待バイオーム, 期待標高（境界値は等号側と外側の両方を置く）
const biomeCases: Array<[MapId, number, number, BiomeId, number]> = [
  ['shibuya', 0.34, 0.56, 'bunkyo_hill', 2],
  ['shibuya', 0.35, 0.56, 'shibuya_neon', 1],
  ['shibuya', 0.34, 0.55, 'shibuya_neon', 1],
  ['shibuya', 0.5, 0.6, 'shibuya_neon', 1],
  ['shibuya', 0.2, 0.3, 'shibuya_neon', 1],
  ['shibuya', 0.71, 0.34, 'marunouchi_cbd', 1],
  ['shibuya', 0.7, 0.3, 'shibuya_neon', 1],
  ['shibuya', 0.8, 0.35, 'shibuya_neon', 1],
  ['shibuya', 0.5, 0.2, 'shibuya_neon', 1],
  ['shibuya', 0.8, 0.5, 'shibuya_neon', 1],
  ['shinjuku', 0.44, 0.9, 'shinjuku_west', 2],
  ['shinjuku', 0.45, 0.5, 'shibuya_neon', 1],
  ['shinjuku', 0.6, 0.39, 'bunkyo_hill', 2],
  ['shinjuku', 0.6, 0.4, 'shibuya_neon', 1],
  ['tokyo', 0.32, 0.5, 'imperial_moat', 0],
  ['tokyo', 0.62, 0.5, 'imperial_moat', 0],
  ['tokyo', 0.5, 0.32, 'imperial_moat', 0],
  ['tokyo', 0.5, 0.68, 'imperial_moat', 0],
  ['tokyo', 0.5, 0.2, 'marunouchi_cbd', 1],
  ['tokyo', 0.5, 0.8, 'marunouchi_cbd', 1],
  ['tokyo', 0.62, 0.2, 'marunouchi_cbd', 1],
  ['tokyo', 0.7, 0.49, 'akiba_rail', 1],
  ['tokyo', 0.7, 0.5, 'bay_warehouse', 0],
  ['tokyo', 0.31, 0.49, 'bunkyo_hill', 2],
  ['tokyo', 0.32, 0.2, 'marunouchi_cbd', 1],
  ['tokyo', 0.2, 0.5, 'marunouchi_cbd', 1],
  ['tokyo', 0.2, 0.8, 'marunouchi_cbd', 1],
  ['test_layers', 0.44, 0.44, 'bay_warehouse', 0],
  ['test_layers', 0.45, 0.2, 'marunouchi_cbd', 2],
  ['test_layers', 0.2, 0.45, 'akiba_rail', 1],
  ['test_layers', 0.5, 0.2, 'marunouchi_cbd', 2],
  ['test_layers', 0.6, 0.2, 'bunkyo_hill', 2],
  ['test_layers', 0.2, 0.6, 'akiba_rail', 1],
  ['test_layers', 0.55, 0.6, 'marunouchi_cbd', 2],
  ['test_layers', 0.55, 0.49, 'bunkyo_hill', 2],
  ['test_layers', 0.6, 0.5, 'marunouchi_cbd', 2],
  ['yamanote_full', 0.45, 0.5, 'bunkyo_hill', 2],
  ['yamanote_full', 0.44, 0.5, 'shinjuku_west', 2],
  ['yamanote_full', 0.1, 0.58, 'shibuya_neon', 2],
  ['yamanote_full', 0.1, 0.57, 'shinjuku_west', 2],
  ['yamanote_full', 0.16, 0.7, 'shibuya_neon', 1],
  ['yamanote_full', 0.34, 0.7, 'shibuya_neon', 1],
  ['yamanote_full', 0.2, 0.68, 'shibuya_neon', 1],
  ['yamanote_full', 0.2, 0.82, 'shibuya_neon', 1],
  ['yamanote_full', 0.1, 0.7, 'shibuya_neon', 2],
  ['yamanote_full', 0.4, 0.7, 'shibuya_neon', 2],
  ['yamanote_full', 0.2, 0.9, 'shibuya_neon', 2],
  ['yamanote_full', 0.1, 0.28, 'shinjuku_west', 2],
  ['yamanote_full', 0.1, 0.27, 'bunkyo_hill', 2],
  ['yamanote_full', 0.48, 0.5, 'imperial_moat', 0],
  ['yamanote_full', 0.68, 0.5, 'imperial_moat', 0],
  ['yamanote_full', 0.5, 0.44, 'imperial_moat', 0],
  ['yamanote_full', 0.5, 0.58, 'imperial_moat', 0],
  ['yamanote_full', 0.46, 0.5, 'bunkyo_hill', 2],
  ['yamanote_full', 0.68, 0.42, 'marunouchi_cbd', 1],
  ['yamanote_full', 0.7, 0.62, 'marunouchi_cbd', 1],
  ['yamanote_full', 0.7, 0.65, 'bunkyo_hill', 2],
  ['yamanote_full', 0.58, 0.7, 'bay_warehouse', 0],
  ['yamanote_full', 0.6, 0.68, 'bay_warehouse', 0],
  ['yamanote_full', 0.5, 0.7, 'bunkyo_hill', 2],
  ['yamanote_full', 0.65, 0.3, 'akiba_rail', 1],
  ['yamanote_full', 0.7, 0.24, 'akiba_rail', 1],
  ['yamanote_full', 0.6, 0.3, 'bunkyo_hill', 2],
  ['yamanote_full', 0.7, 0.2, 'ueno_shitamachi', 1],
  ['yamanote_full', 0.6, 0.1, 'ueno_shitamachi', 1],
  ['yamanote_full', 0.62, 0.24, 'bunkyo_hill', 2],
  ['yamanote_full', 0.5, 0.1, 'bunkyo_hill', 2],
];

describe('地図ごとの地区境界', () => {
  it.each(biomeCases)('%s の (%f, %f) は %s・標高 %i', (mapId, nx, ny, biome, elevation) => {
    expect(determineBiome(mapId, nx, ny)).toEqual({ biome, elevation });
  });
});

describe('歩道パターン', () => {
  it.each([
    {
      label: '皇居は水辺と並木道に固定する',
      biome: 'imperial_moat',
      profile: 'R1_2L',
      idx: 1,
      left: 'S5_WATERFRONT',
      right: 'S2_BOULEVARD',
    },
    {
      label: '丸の内は両側並木道に固定する',
      biome: 'marunouchi_cbd',
      profile: 'R2_4L',
      idx: 0,
      left: 'S2_BOULEVARD',
      right: 'S2_BOULEVARD',
    },
    {
      label: '湾岸倉庫は偶数番なら左側を水辺にする',
      biome: 'bay_warehouse',
      profile: 'R1_2L',
      idx: 2,
      left: 'S5_WATERFRONT',
      right: 'S1_STANDARD',
    },
    {
      label: '湾岸倉庫は奇数番なら左側も標準歩道',
      biome: 'bay_warehouse',
      profile: 'R1_2L',
      idx: 3,
      left: 'S1_STANDARD',
      right: 'S1_STANDARD',
    },
  ] as const)('$label', ({ biome, profile, idx, left, right }) => {
    expect(pickSidewalks(biome, profile, idx)).toEqual({ left, right });
  });

  it('繁華街は2車線とそれ以外で商店歩道の側を入れ替える', () => {
    expect(pickSidewalks('shibuya_neon', 'R1_2L', 0)).toEqual({ left: 'S1_STANDARD', right: 'S3_COMMERCIAL' });
    expect(pickSidewalks('shinjuku_west', 'R2_4L', 0)).toEqual({ left: 'S3_COMMERCIAL', right: 'S1_STANDARD' });
    expect(pickSidewalks('akiba_rail', 'R1_2L', 0)).toEqual({ left: 'S4_ARCADE', right: 'S1_STANDARD' });
    expect(pickSidewalks('ueno_shitamachi', 'R4_6L_MED', 0)).toEqual({ left: 'S3_COMMERCIAL', right: 'S4_ARCADE' });
  });

  it('その他の地区は分離帯付きの道路だけ左側を並木道にする', () => {
    const profiles: RoadProfile[] = ['R4_6L_MED', 'R3_4L_MED', 'R2_4L', 'R1_2L'];
    expect(profiles.map((p) => pickSidewalks('bunkyo_hill', p, 0).left)).toEqual([
      'S2_BOULEVARD',
      'S2_BOULEVARD',
      'S1_STANDARD',
      'S1_STANDARD',
    ]);
    expect(pickSidewalks('bunkyo_hill', 'R3_4L_MED', 0).right).toBe('S1_STANDARD');
  });
});

describe('中央分離帯と道路定義', () => {
  it.each([
    { label: '分離帯のない道路は皇居でも none にする', biome: 'imperial_moat', profile: 'R2_4L', style: 'none' },
    { label: '分離帯のない 2 車線は none にする', biome: 'bunkyo_hill', profile: 'R1_2L', style: 'none' },
    {
      label: '皇居の分離帯は環状線でも植樹帯にする',
      biome: 'imperial_moat',
      profile: 'R4_6L_MED',
      style: 'planted_trees',
    },
    {
      label: '丸の内の分離帯は環状線でも植樹帯にする',
      biome: 'marunouchi_cbd',
      profile: 'R4_6L_MED',
      style: 'planted_trees',
    },
  ] as const)('$label', ({ biome, profile, style }) => {
    expect(resolveMedianStyle(rawEdge(biome, true), profile, 0)).toBe(style);
  });

  it('環状線の6車線だけ高架橋脚にし、他は番号の偶奇で交互にする', () => {
    expect(resolveMedianStyle(rawEdge('bunkyo_hill', true), 'R4_6L_MED', 1)).toBe('expressway_pillars');
    expect(resolveMedianStyle(rawEdge('bunkyo_hill', true), 'R3_4L_MED', 1)).toBe('planted_trees');
    expect(resolveMedianStyle(rawEdge('bunkyo_hill', false), 'R4_6L_MED', 0)).toBe('guardrail_lights');
    expect(resolveMedianStyle(rawEdge('bunkyo_hill', false), 'R3_4L_MED', 2)).toBe('guardrail_lights');
    expect(resolveMedianStyle(rawEdge('bunkyo_hill', false), 'R4_6L_MED', 1)).toBe('planted_trees');
  });

  it('高架橋脚の道路にだけ首都高の上部構造を載せる', () => {
    const elevated = buildTopologyRoad(rawEdge('bunkyo_hill', true, 0, 'r1'), 'R4_6L_MED', 1);
    expect(elevated).toEqual({
      id: 'r1',
      from: 'from',
      to: 'to',
      roadProfile: 'R4_6L_MED',
      medianStyle: 'expressway_pillars',
      sidewalkLeft: 'S2_BOULEVARD',
      sidewalkRight: 'S1_STANDARD',
      elevation: 1,
      overheadStructure: 'shuto_expwy_z3',
      trafficDensity: 0.9,
      routingStyle: 'orthogonal_auto',
    });
    expect(buildTopologyRoad(rawEdge('bunkyo_hill', true), 'R3_4L_MED', 0).overheadStructure).toBeUndefined();
  });
});

describe('格子と幹線スコア', () => {
  it('格子間隔は試験地図で固定し、幅 256 以上で広げる', () => {
    expect(resolveGridParams('test_layers', 320, true)).toEqual({ margin: 10, pitch: 18 });
    expect(resolveGridParams('tokyo', 256, false)).toEqual({ margin: 8, pitch: 24 });
    expect(resolveGridParams('tokyo', 255, false)).toEqual({ margin: 8, pitch: 20 });
    expect(resolveGridParams('yamanote_full', 320, true)).toEqual({ margin: 14, pitch: 24 });
  });

  it('幹線・中心距離・3 の倍数の線を加点し、遠方の距離点は 0 で止める', () => {
    const a = anchor('bunkyo_hill');
    expect(buildRawEdge('x', a, a, true, 3, 3, true)).toEqual({ id: 'x', from: a, to: a, score: 20, isMidRing: true });
    expect(buildRawEdge('x', a, a, false, 12, 4, false).score).toBe(0);
    expect(buildRawEdge('x', a, a, false, 2, 0, false).score).toBe(11);
  });

  it('アンカー名はバイオームと格子番号から付ける', () => {
    const { anchors, anchorGrid } = buildTopologyAnchors('tokyo', 100, 100, [10, 50], [10, 50]);
    expect(anchors.map((n) => [n.id, n.name])).toEqual([
      ['node_0_0', 'bunkyo_hill_0_0'],
      ['node_1_0', 'marunouchi_cbd_1_0'],
      ['node_0_1', 'marunouchi_cbd_0_1'],
      ['node_1_1', 'imperial_moat_1_1'],
    ]);
    expect(anchorGrid[1][0]).toBe(anchors[2]);
  });

  it('外周から 1 本内側を環状、環状と中央線を幹線として隣接エッジを集める', () => {
    const xs = [0, 10, 20, 30, 40, 50, 60];
    const ys = [0, 10, 20, 30, 40, 50];
    const { anchorGrid } = buildTopologyAnchors('tokyo', 100, 100, xs, ys);
    const edges = collectRawTopologyEdges(anchorGrid);
    expect(edges).toHaveLength(6 * 6 + 7 * 5);
    expect(edges.slice(0, 3).map((e) => e.id)).toEqual(['road_h_0_0', 'road_v_0_0', 'road_h_1_0']);
    const byId = new Map(edges.map((e) => [e.id, e]));
    expect(byId.has('road_h_6_0')).toBe(false);
    expect(byId.has('road_v_0_5')).toBe(false);
    expect(byId.get('road_h_2_3')).toMatchObject({ from: anchorGrid[3][2], to: anchorGrid[3][3] });
    expect(byId.get('road_v_2_3')).toMatchObject({ from: anchorGrid[3][2], to: anchorGrid[4][2] });
    const horizontal = ['road_h_0_0', 'road_h_2_3', 'road_h_0_1', 'road_h_5_4', 'road_h_1_2', 'road_h_0_5'];
    expect(horizontal.map((id) => [byId.get(id)?.score, byId.get(id)?.isMidRing])).toEqual([
      [7, false],
      [22, false],
      [15, true],
      [17, true],
      [7, false],
      [5, false],
    ]);
    const vertical = ['road_v_3_0', 'road_v_1_2', 'road_v_5_3', 'road_v_6_1', 'road_v_4_0', 'road_v_0_4'];
    expect(vertical.map((id) => [byId.get(id)?.score, byId.get(id)?.isMidRing])).toEqual([
      [20, false],
      [17, true],
      [18, true],
      [8, false],
      [6, false],
      [9, false],
    ]);
  });

  it('空の格子からはエッジを作らない', () => {
    expect(collectRawTopologyEdges([])).toEqual([]);
  });
});

describe('スコア順位による道路幅員', () => {
  it('上位 8% を6車線、26% までを4車線分離帯、54% までを4車線にする', () => {
    const edges = Array.from({ length: 50 }, (_, i) => rawEdge('bunkyo_hill', false, i, `e${i}`));
    const profiles = assignRoadProfilesByPercentile(edges);
    const values = [...profiles.values()];
    expect(['R4_6L_MED', 'R3_4L_MED', 'R2_4L', 'R1_2L'].map((p) => values.filter((v) => v === p).length)).toEqual([
      4, 9, 14, 23,
    ]);
    expect(['e49', 'e46', 'e45', 'e37', 'e36', 'e23', 'e22', 'e0'].map((id) => profiles.get(id))).toEqual([
      'R4_6L_MED',
      'R4_6L_MED',
      'R3_4L_MED',
      'R3_4L_MED',
      'R2_4L',
      'R2_4L',
      'R1_2L',
      'R1_2L',
    ]);
    expect(edges.map((e) => e.id).slice(0, 2)).toEqual(['e0', 'e1']);
  });
});

describe('地図ごとの高架とゾーン', () => {
  it('渋谷にも東西の首都高を通し、ゾーンは置かない', () => {
    const topology = generateDefaultTopology('shibuya');
    expect(topology.elevatedNetworks.map((n) => [n.id, n.waypoints])).toEqual([
      [
        'shuto_local_line',
        [
          [4, 33],
          [91, 33],
        ],
      ],
    ]);
    expect(topology.zones).toEqual([]);
  });

  it('東京の皇居ゾーンは標高 0 のお堀として定義する', () => {
    expect(generateDefaultTopology('tokyo').zones[0]).toMatchObject({
      id: 'imperial_palace',
      biome: 'imperial_moat',
      baseElevation: 0,
    });
    expect(generateDefaultTopology('test_layers').zones).toEqual([]);
  });
});
