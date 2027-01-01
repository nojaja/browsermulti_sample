import { defineConfig } from 'vitest/config';
import baseConfig from './vitest.config';

// tests/stretch 配下の負荷・プロファイリングテスト専用 Vitest 設定。
// vitest.config.ts の exclude を静的配列リテラルに保ったまま、stretch テストを除外対象から外す。
export default defineConfig({
  ...baseConfig,
  test: {
    ...baseConfig.test,
    exclude: ['**/node_modules/**', '**/dist/**'],
    // 処理時間を測るテスト同士が CPU を奪い合うと、実装が速くても上限を超えるため、1 ファイルずつ実行する
    fileParallelism: false,
  },
});
