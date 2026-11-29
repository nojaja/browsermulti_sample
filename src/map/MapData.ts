import { MapId } from './MapSpecs';
import { compileCityMap } from './MapCompiler';
import {
  BiomeSpawnTable,
  BlockOverrides,
  CityMapData,
  ManualPatches,
  TopologyData,
} from './MapTypes';
import shibuyaMapJson from '../../assets/map/shibuya.json';
import shinjukuMapJson from '../../assets/map/shinjuku.json';
import tokyoMapJson from '../../assets/map/tokyo.json';
import yamanoteFullMapJson from '../../assets/map/yamanote_full.json';
import testLayersMapJson from '../../assets/map/test_layers.json';

export * from './MapTypes';
export * from './MapSpecs';
export { generateDefaultTopology } from './MapTopology';
export { compileCityMap } from './MapCompiler';

interface BuiltMapAsset {
  id: string;
  version: string;
  topology: TopologyData;
  biomeSpawns?: BiomeSpawnTable;
  blockOverrides: BlockOverrides;
  manualPatches: ManualPatches;
}

const BUILT_MAP_ASSETS: Record<MapId, BuiltMapAsset> = {
  shibuya: shibuyaMapJson as unknown as BuiltMapAsset,
  shinjuku: shinjukuMapJson as unknown as BuiltMapAsset,
  tokyo: tokyoMapJson as unknown as BuiltMapAsset,
  yamanote_full: yamanoteFullMapJson as unknown as BuiltMapAsset,
  test_layers: testLayersMapJson as unknown as BuiltMapAsset,
};

/**
 * 都市マップ生成
 *
 * 仕様 (yamanote_map_generation_spec_v2.md & master_game_spec.md) に基づき、
 * npm run map:build で生成された assets/map/<mapId>.json を読み込んで 2.5D 都市マップを構築する。
 * ビルド済みアセットに動的なブロック上書き・手動パッチを合成して一貫したマップデータを得るために実装。
 * @param mapId 読み込むマップの識別子
 * @param blockOverrides 街区属性の動的オーバーライド設定
 * @param manualPatches 手動修正パッチ配列
 * @returns コンパイル済みの都市マップデータ
 */
export function generateCityMap(
  mapId: MapId,
  blockOverrides?: BlockOverrides,
  manualPatches?: ManualPatches
): CityMapData {
  const asset = BUILT_MAP_ASSETS[mapId] ?? BUILT_MAP_ASSETS.shibuya;
  const mergedOverrides: BlockOverrides = {
    blocks: {
      ...(asset.blockOverrides?.blocks ?? {}),
      ...(blockOverrides?.blocks ?? {}),
    },
  };
  const mergedPatches: ManualPatches = {
    patches: [
      ...(asset.manualPatches?.patches ?? []),
      ...(manualPatches?.patches ?? []),
    ],
  };
  const mergedTopology: TopologyData = asset.biomeSpawns
    ? {
        ...asset.topology,
        biomeSpawns: {
          ...(asset.topology.biomeSpawns ?? {}),
          ...asset.biomeSpawns,
        },
      }
    : asset.topology;
  return compileCityMap(mergedTopology, mergedOverrides, mergedPatches, mapId);
}
