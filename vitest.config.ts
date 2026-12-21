import { defineConfig } from 'vitest/config';
import { relaunchVitestWithUpperDriveIfNeeded } from './scripts/lib/drive_letter.mjs';

// 小文字ドライブ（d:\...）から `npx vitest` 等で直接起動されると Vitest 本体が二重ロードされ、
// 全スイートが "reading 'config'" で失敗するため、大文字ドライブで起動し直す（npm スクリプトは run_bin.mjs で対処済み）。
relaunchVitestWithUpperDriveIfNeeded();

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    pool: 'threads',
    isolate: false,
    testTimeout: 30000,
    include: ['tests/**/*.test.ts'],
    exclude: ['tests/stretch/**', '**/node_modules/**', '**/dist/**'],
    // assets_src のパラメータ JSON を src/game/data へ集約してからテストする
    globalSetup: ['./tests/setup/buildGameData.ts'],
    // 本番マップの代わりにテスト専用マップ（assets/map/v3_test）を使う
    setupFiles: ['./tests/setup/registerTestMaps.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['src/**/*.ts'],
      thresholds: {
        lines: 50,
        functions: 50,
        branches: 50,
        statements: 50,
      },
    },
  },
});
