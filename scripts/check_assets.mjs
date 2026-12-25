// 生成アセット (public/assets) が現在のソースから作られたものかの確認
// 使い方: node scripts/check_assets.mjs   (npm run assets:check。npm run qa の最初に実行)
import { findStaleAssetInputs } from './lib/asset_fingerprint.mjs';

const MAX_LISTED = 10;
const stale = findStaleAssetInputs(process.cwd());

if (stale === null || stale.length > 0) {
  console.error('[assets:check] public/assets が現在のソースから生成されたものではありません（ブランチ切り替え後など）。');
  console.error('  npm run assets:generate を実行してから、やり直してください。');
  if (stale === null) console.error('  理由: 生成物または生成の記録 (.cache/assets-fingerprint.json) がありません');
  for (const file of stale?.slice(0, MAX_LISTED) ?? []) console.error(`  変更: ${file}`);
  if (stale && stale.length > MAX_LISTED) console.error(`  ほか ${stale.length - MAX_LISTED} 件`);
  process.exit(1);
}
console.log('[assets:check] public/assets は現在のソースと一致しています');
