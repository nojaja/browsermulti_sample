import fs from 'node:fs';
import path from 'node:path';
import { buildV3MapCatalog } from '../../scripts/build_v3_maps.mjs';
import { buildV4MapCatalog } from '../../scripts/build_v4_maps.mjs';
import { aggregateGameData, writeGameData } from '../../scripts/lib/game_data.mjs';

/**
 * 指定ディレクトリ内の最新 mtimeMs を再帰的に取得する
 * @param dir 対象ディレクトリ
 * @returns 最大 mtimeMs（存在しない場合は 0）
 */
function getLatestMtimeMs(dir: string): number {
  if (!fs.existsSync(dir)) return 0;
  let max = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const mtime = entry.isDirectory() ? getLatestMtimeMs(full) : fs.statSync(full).mtimeMs;
    if (mtime > max) max = mtime;
  }
  return max;
}

/**
 * テスト開始前のゲームパラメータ集約と v3・v4 マップ配置
 * src/game/data/*.json および public/maps/v3/・public/maps/v4/ は git 管理外のため、
 * npm run build 前や vitest 直接実行時でも最新状態でテストできるようにする。
 */
export default function setup(): void {
  const root = process.cwd();
  const dataOutDir = path.join(root, 'src', 'game', 'data');
  const assetsSrcDir = path.join(root, 'assets_src');
  const mapsSrcDir = path.join(root, 'assets', 'map', 'v3');

  const dataIndexPath = path.join(dataOutDir, 'vehicles.json');
  const dataUpToDate =
    fs.existsSync(dataIndexPath) && fs.statSync(dataIndexPath).mtimeMs >= getLatestMtimeMs(assetsSrcDir);
  if (!dataUpToDate) {
    writeGameData(aggregateGameData(assetsSrcDir), dataOutDir);
  }

  const mapsSrcMtimeMs = getLatestMtimeMs(mapsSrcDir);
  const mapBuilds = [
    ['v3', buildV3MapCatalog],
    ['v4', buildV4MapCatalog],
  ] as const;
  for (const [version, build] of mapBuilds) {
    const outIndex = path.join(root, 'public', 'maps', version, 'index.json');
    const upToDate = fs.existsSync(outIndex) && fs.statSync(outIndex).mtimeMs >= mapsSrcMtimeMs;
    if (!upToDate) build();
  }
}
