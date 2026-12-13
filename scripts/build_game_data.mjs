// ゲームパラメータの集約 (assets_src → src/game/data/*.json)
// 使い方: node scripts/build_game_data.mjs   (npm run assets:data。dev / build / type-check / test の前に自動実行)
import path from 'node:path';
import { aggregateGameData, writeGameData } from './lib/game_data.mjs';

const ROOT = process.cwd();
const data = aggregateGameData(path.join(ROOT, 'assets_src'));
writeGameData(data, path.join(ROOT, 'src', 'game-app', 'game', 'data'));
console.log(`[assets:data] vehicles=${Object.keys(data.vehicles).length} weapons=${Object.keys(data.weapons).length} -> src/game/data/`);
