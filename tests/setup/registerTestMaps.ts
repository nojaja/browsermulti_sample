import { registerV3MapProject } from '../../src/map/V3RuntimeBridge';
import { readTestMapProject, TEST_MAP_FILES } from '../helpers/testMaps';

// テスト専用マップ（assets/map/v3_test）を本番と同じマップ ID で登録する。
// WorldState や generateCityMap は登録済みのマップを先に使うため、本番マップの編集でテストが揺れない
for (const mapId of Object.keys(TEST_MAP_FILES)) {
  registerV3MapProject(mapId, readTestMapProject(mapId));
}
