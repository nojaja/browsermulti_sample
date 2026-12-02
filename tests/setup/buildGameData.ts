import path from 'node:path';
import { aggregateGameData, writeGameData } from '../../scripts/lib/game_data.mjs';

/**
 * テスト開始前のゲームパラメータ集約
 * src/game/data/*.json は assets_src から生成する（git 管理外）ため、npm スクリプトを経由せず vitest を直接実行しても
 * 最新のパラメータでテストできるようにする。
 */
export default function setup(): void {
  const root = process.cwd();
  writeGameData(aggregateGameData(path.join(root, 'assets_src')), path.join(root, 'src', 'game', 'data'));
}
