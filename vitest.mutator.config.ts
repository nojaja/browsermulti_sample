import { defineConfig, mergeConfig } from 'vitest/config';
import { listTestsNotReachingSrc } from './scripts/lib/mutator_test_scope.mjs';
import baseConfig from './vitest.config';

// @mizchi/mutator 専用の Vitest 設定。
// 通常のテスト設定（vitest.config.ts）を引き継ぎ、ミューテーション実行に不要な負荷だけを外す。
// `npm test` はこの設定を使わないため、通常テストの対象・アサーションは変わらない。
// なお pool / isolate は mutator が `forks` / `true` を強制する（ここで指定しても上書きされる）。
export default mergeConfig(
  baseConfig,
  defineConfig({
    test: {
      // ミューテーション計測と並列実行の負荷で長時間シミュレーション系テストが 30 秒を超えないよう延長する
      testTimeout: 120000,
      // import をたどっても src/ に到達しないテスト（domain/・scripts/・editor/ の検査、CSS/ソースの
      // テキスト検査）は src/ のミュータントを検出できないため、dry run とミュータント実行から外す
      // （mergeConfig は配列を連結するので、vitest.config.ts の exclude に追加される）
      exclude: listTestsNotReachingSrc(process.cwd()),
      // 子プロセス（ffmpeg）を起動するテストを mutator 実行時だけ skip するための目印
      // （mutator は子プロセス内の変異を観測できず、警告と起動コストだけが残る。tests/scripts/new_sfx.test.ts 参照）
      env: { MUTATOR_RUN: '1' },
    },
  }),
);
