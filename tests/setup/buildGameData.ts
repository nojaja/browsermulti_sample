import path from 'node:path';
import { buildV3MapCatalog } from '../../scripts/build_v3_maps.mjs';
import { aggregateGameData, writeGameData } from '../../scripts/lib/game_data.mjs';

/**
 * テスト開始前のゲームパラメータ集約と v3 マップ配置
 * src/game/data/*.json および public/maps/v3/*.json は git 管理外のため、
 * npm run build 前や vitest 直接実行時でも最新状態でテストできるようにする。
 */
export default function setup(): void {
  const root = process.cwd();
  writeGameData(aggregateGameData(path.join(root, 'assets_src')), path.join(root, 'src', 'game', 'data'));
  buildV3MapCatalog();
}
