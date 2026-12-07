import type { MapProject } from '../../domain/schema/mapSchema';
import { readTestMapProject, TEST_MAP_FILES } from '../helpers/testMaps';

/**
 * テスト専用マップ（assets/map/v3_test）のオンデマンド読込ローダー。
 * 全テストファイル起動時に全マップ JSON（約 1.27MB）や V3RuntimeBridge を一括ロードしないことで起動を高速化する。
 * @param mapId マップ ID
 * @returns テスト用マッププロジェクト（対象外なら undefined）
 */
function loadTestMapOnDemand(mapId: string): MapProject | undefined {
  if (!Object.hasOwn(TEST_MAP_FILES, mapId)) return undefined;
  return readTestMapProject(mapId);
}

(globalThis as { __v3TestMapLoader?: (mapId: string) => MapProject | undefined }).__v3TestMapLoader =
  loadTestMapOnDemand;
