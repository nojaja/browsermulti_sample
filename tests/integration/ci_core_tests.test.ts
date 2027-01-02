import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CI_CORE_TESTS } from '../setup/ciCoreTests';

describe('CI で実行する重要テストの一覧', () => {
  it('実在するファイルだけを重複なく並べる（改名・削除で CI から黙って抜けないようにする）', () => {
    expect(CI_CORE_TESTS.filter((file) => !fs.existsSync(file))).toEqual([]);
    expect(new Set(CI_CORE_TESTS).size).toBe(CI_CORE_TESTS.length);
  });
});
