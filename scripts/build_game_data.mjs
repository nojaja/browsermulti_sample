// ゲームパラメータの集約 (assets_src → src/game-app/game/data/*.json)
// 使い方: node scripts/build_game_data.mjs   (npm run assets:data。dev / build / type-check / test の前に自動実行)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { aggregateGameData, writeGameData } from './lib/game_data.mjs';

const ROOT = process.cwd();
const outDir = path.join(ROOT, 'src', 'game-app', 'game', 'data');
const data = aggregateGameData(path.join(ROOT, 'assets_src'));
const writtenFiles = writeGameData(data, outDir);

// biome check src の対象に含まれるため、生成物も biome.json の設定に合わせて整形する
const biomeBin = path.join(ROOT, 'node_modules', '@biomejs', 'biome', 'bin', 'biome');
if (fs.existsSync(biomeBin) && writtenFiles.length > 0) {
  const result = spawnSync(process.execPath, [biomeBin, 'format', '--write', ...writtenFiles], {
    cwd: ROOT,
    stdio: 'inherit',
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

console.log(`[assets:data] vehicles=${Object.keys(data.vehicles).length} weapons=${Object.keys(data.weapons).length} -> src/game-app/game/data/`);
