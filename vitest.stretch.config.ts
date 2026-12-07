import { defineConfig } from 'vitest/config';
import baseConfig from './vitest.config';

// tests/stretch 配下の負荷・プロファイリングテスト専用 Vitest 設定。
// vitest.config.ts の exclude を静的配列リテラルに保ったまま、stretch テストを除外対象から外す。
export default defineConfig({
  ...baseConfig,
  test: {
    ...baseConfig.test,
    exclude: ['**/node_modules/**', '**/dist/**'],
  },
});
