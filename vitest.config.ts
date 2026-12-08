import { defineConfig } from 'vitest/config';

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
