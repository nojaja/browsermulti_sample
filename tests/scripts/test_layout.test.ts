import { readdirSync } from 'node:fs';
import { expect, it } from 'vitest';

it('常設のテストは責務別のフォルダに置く', () => {
  const suites = readdirSync('tests').filter((name) => name.endsWith('.test.ts') && !name.startsWith('zz_'));
  expect(suites).toEqual([]);
});
