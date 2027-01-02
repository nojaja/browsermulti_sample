import { expect, it } from 'vitest';
import { summarizeTestFailure } from '../../scripts/lib/qa_failure_summary.mjs';

it('テスト失敗時に名前・原因・位置を残し、成功一覧と巨大な受信値を省く', () => {
  const output = [
    ' ✓ success',
    ' FAIL  tests/demo.test.ts > demo',
    'AssertionError: mismatch',
    'Received: ' + 'x'.repeat(50000),
    ' ❯ tests/demo.test.ts:12:4',
    ' Tests  1 failed',
  ].join('\n');
  const summary = summarizeTestFailure(output);
  expect(summary).toContain('demo.test.ts > demo');
  expect(summary).toContain('AssertionError: mismatch');
  expect(summary).toContain('demo.test.ts:12:4');
  expect(summary).not.toMatch(/success|xxx/);
});
