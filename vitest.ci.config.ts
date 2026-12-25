import { defineConfig } from 'vitest/config';
import { CI_CORE_TESTS } from './tests/setup/ciCoreTests';
import baseConfig from './vitest.config';

// CI（npm run qa:ci）専用 Vitest 設定。重要テストの一覧だけを実行する。全テストは npm run qa で実行する。
export default defineConfig({
  ...baseConfig,
  test: {
    ...baseConfig.test,
    include: [...CI_CORE_TESTS],
  },
});
