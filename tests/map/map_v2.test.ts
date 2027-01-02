import { describe, expect, it } from 'vitest';
import {
  type BlockArchetype,
  type BlockOverrides,
  compileCityMap,
  generateCityMap,
  type ManualPatches,
  TileType,
  type TopologyData,
} from '../../src/map/MapData';
import { TERRAIN_TEST_MAP } from '../helpers/map/testMaps';

describe('MapData v2 (yamanote_map_generation_spec_v2.md 準拠)', () => {
  it('非破壊3層アーキテクチャ: Layer 1/2/3 を保持し、Layer 2 の街区上書きや Layer 3 の手動パッチで再コンパイルできる', () => {
    const baseMap = generateCityMap('shibuya');
    expect(baseMap.topology.version).toBe('2.0');
    expect(baseMap.topology.anchors.length).toBeGreaterThan(0);
    expect(baseMap.topology.roads.length).toBeGreaterThan(0);
    expect(baseMap.blocks.length).toBeGreaterThan(0);

    const targetBlock = baseMap.blocks[0];
    const newArchetype: BlockArchetype = targetBlock.archetype === 'parking_lot' ? 'courtyard' : 'parking_lot';

    const overrides: BlockOverrides = {
      blocks: {
        [targetBlock.id]: {
          archetype: newArchetype,
          seed: 9999,
          heightBias: -1,
        },
      },
    };

    const patches: ManualPatches = {
      patches: [
        {
          x: 10,
          y: 10,
          tile: TileType.PARK,
          height: 0,
        },
      ],
    };

    const recompiled = compileCityMap(baseMap.topology, overrides, patches, 'shibuya');
    const updatedBlock = recompiled.blocks.find((b) => b.id === targetBlock.id);
    expect(updatedBlock?.archetype).toBe(newArchetype);
    expect(recompiled.tiles[10 * recompiled.width + 10]).toBe(TileType.PARK);
  });

  it('断面プロファイル駆動: R1〜R4 の道路幅・中央分離帯セットバック・短区間フォールバック・左右歩道が正しく合成される', () => {
    const topology: TopologyData = {
      version: '2.0',
      gridSize: { width: 64, height: 64 },
      chunkSize: 16,
      tileMeters: 4,
      anchors: [
        {
          id: 'a1',
          name: 'A1',
          gridPos: { x: 16, y: 16 },
          elevation: 1,
          biome: 'marunouchi_cbd',
          hasTrafficLight: true,
        },
        {
          id: 'a2',
          name: 'A2',
          gridPos: { x: 48, y: 16 },
          elevation: 1,
          biome: 'marunouchi_cbd',
          hasTrafficLight: true,
        },
        { id: 'a3', name: 'A3', gridPos: { x: 16, y: 48 }, elevation: 2, biome: 'bunkyo_hill', hasTrafficLight: true },
        {
          id: 'a4',
          name: 'A4',
          gridPos: { x: 48, y: 48 },
          elevation: 1,
          biome: 'shibuya_neon',
          hasTrafficLight: false,
        },
        // 短区間テスト用 (距離 5 タイル < 6)
        {
          id: 's1',
          name: 'S1',
          gridPos: { x: 48, y: 53 },
          elevation: 1,
          biome: 'shibuya_neon',
          hasTrafficLight: false,
        },
      ],
      roads: [
        {
          id: 'r_wide',
          from: 'a1',
          to: 'a2',
          roadProfile: 'R4_6L_MED',
          medianStyle: 'planted_trees',
          sidewalkLeft: 'S5_WATERFRONT',
          sidewalkRight: 'S2_BOULEVARD',
          elevation: 1,
          trafficDensity: 0.9,
          routingStyle: 'orthogonal_auto',
        },
        {
          id: 'r_slope',
          from: 'a1',
          to: 'a3',
          roadProfile: 'R2_4L',
          medianStyle: 'none',
          sidewalkLeft: 'S4_ARCADE',
          sidewalkRight: 'S1_STANDARD',
          elevation: 1,
          trafficDensity: 0.6,
          routingStyle: 'orthogonal_auto',
        },
        {
          id: 'r_med',
          from: 'a3',
          to: 'a4',
          roadProfile: 'R3_4L_MED',
          medianStyle: 'guardrail_lights',
          sidewalkLeft: 'S3_COMMERCIAL',
          sidewalkRight: 'S3_COMMERCIAL',
          elevation: 1,
          trafficDensity: 0.7,
          routingStyle: 'orthogonal_auto',
        },
        {
          id: 'r_short_med',
          from: 'a4',
          to: 's1',
          roadProfile: 'R3_4L_MED',
          medianStyle: 'expressway_pillars',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
          elevation: 1,
          trafficDensity: 0.5,
          routingStyle: 'orthogonal_auto',
        },
      ],
      elevatedNetworks: [],
      zones: [],
    };

    const map = compileCityMap(topology, { blocks: {} }, { patches: [] }, 'shibuya');

    // r_wide (y=16, x=16..48) の中央付近 (x=32) には中央分離帯 (medianTiles > 0) がある
    expect(map.medianTiles[16 * map.width + 32]).toBeGreaterThan(0);
    // a1(x=16) コア境界付近では中央分離帯がセットバックされて 0 になっている
    expect(map.medianTiles[16 * map.width + 17]).toBe(0);

    // r_slope (x=16, y=16..48) は elevation 1 -> 2 の境界にスロープ (slopeTiles > 0) が生成される
    let slopeCount = 0;
    for (let y = 16; y <= 48; y++) {
      if (map.slopeTiles[y * map.width + 16] > 0) slopeCount++;
    }
    expect(slopeCount).toBeGreaterThan(0);

    // S4_ARCADE 歩道上空にはアーケード屋根 (elevatedTiles === 3) が生成される
    let arcadeRoofCount = 0;
    for (let i = 0; i < map.elevatedTiles.length; i++) {
      if (map.elevatedTiles[i] === 3) arcadeRoofCount++;
    }
    expect(arcadeRoofCount).toBeGreaterThan(0);

    // 短区間 r_short_med (y=48..53, x=48) は R2_4L にフォールバックするため中央分離帯が置かれない
    expect(map.medianTiles[50 * map.width + 48]).toBe(0);

    // 交差点外周に横断歩道 (crosswalks) が生成される
    let crosswalkCount = 0;
    for (let i = 0; i < map.crosswalks.length; i++) {
      if (map.crosswalks[i] > 0) crosswalkCount++;
    }
    expect(crosswalkCount).toBeGreaterThan(0);
  });

  it('段差(0/1/2)・立体インフラ・地上幹線/生活道路・ミクロ抜け道をそれぞれのレイヤーへ変換する', () => {
    const map = generateCityMap(TERRAIN_TEST_MAP);

    // 1. 段差 (baseElevations 0, 1, 2)。v3 は地形セル標高から段差を導出し、坂タイルは生成しない
    const elevs = new Set<number>();
    for (let i = 0; i < map.tiles.length; i++) {
      elevs.add(map.baseElevations[i]);
    }
    expect(elevs.has(0)).toBe(true);
    expect(elevs.has(1)).toBe(true);
    expect(elevs.has(2)).toBe(true);

    // 2. 立体インフラレイヤー (首都高=1, 高架鉄道=2, デッキ/アーケード=3)
    const elevTypes = new Set<number>();
    for (let i = 0; i < map.elevatedTiles.length; i++) {
      if (map.elevatedTiles[i] > 0) elevTypes.add(map.elevatedTiles[i]);
    }
    expect(elevTypes.has(1)).toBe(true);
    expect(elevTypes.has(2)).toBe(true);
    expect(elevTypes.has(3)).toBe(true);

    // 3. 地上幹線・生活道路レイヤー (R1〜R4 すべて含む)
    const profiles = new Set(map.topology.roads.map((r) => r.roadProfile));
    expect(profiles.has('R1_2L')).toBe(true);
    expect(profiles.has('R2_4L')).toBe(true);
    expect(profiles.has('R3_4L_MED')).toBe(true);
    expect(profiles.has('R4_6L_MED')).toBe(true);

    // 4. ミクロ抜け道レイヤー。テスト用マップは bay_warehouse バイオームのため courtyard で抜け道を持つ
    const archetypes = new Set(map.blocks.map((b) => b.archetype));
    expect(archetypes.has('courtyard')).toBe(true);
  });
});
