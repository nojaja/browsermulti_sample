import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { listTestsNotReachingSrc } from '../scripts/lib/mutator_test_scope.mjs';

const roots: string[] = [];

/**
 * 一時プロジェクトにファイル群を作る
 * @param files ルートからの相対パス → 内容
 * @returns プロジェクトルート
 */
function makeProject(files: Record<string, string>): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mutator-scope-'));
  roots.push(root);
  for (const [rel, text] of Object.entries(files)) {
    const file = path.join(root, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  }
  return root;
}

afterEach(() => {
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

describe('mutator 実行対象テストの絞り込み (listTestsNotReachingSrc)', () => {
  it('import を推移的にたどって src/ に到達しないテストだけを返す', () => {
    const root = makeProject({
      'src/a.ts': 'export const a = 1;',
      'domain/d.ts': 'export const d = 1;',
      'tests/helpers/h.ts': "export { a } from '../../src/a';",
      'tests/direct.test.ts': "import { a } from '../src/a';",
      'tests/via_helper.test.ts': "import { a } from './helpers/h';",
      'tests/dynamic.test.ts': "const m = await import('../src/a');",
      'tests/mocked.test.ts': "vi.mock('../src/a');",
      'tests/domain_only.test.ts': "import { d } from '../src/domain/d';",
      'tests/text_only.test.ts': "import fs from 'node:fs'; fs.readFileSync('src/a.ts', 'utf8');",
      'tests/nested/deep.test.ts': "import { d } from '../../domain/d';",
    });

    expect(listTestsNotReachingSrc(root)).toEqual([
      'tests/domain_only.test.ts',
      'tests/nested/deep.test.ts',
      'tests/text_only.test.ts',
    ]);
  });

  it('循環 import があっても、別経路で src/ に到達するテストは除外しない', () => {
    const root = makeProject({
      'src/a.ts': 'export const a = 1;',
      'tests/helpers/x.ts': "import './y'; export const x = 1;",
      'tests/helpers/y.ts': "import './x'; import '../../src/a';",
      'tests/first.test.ts': "import './helpers/x';",
      'tests/second.test.ts': "import './helpers/y';",
      'tests/cycle_only.test.ts': "import './helpers/z';",
      'tests/helpers/z.ts': "import './w';",
      'tests/helpers/w.ts': "import './z';",
    });

    expect(listTestsNotReachingSrc(root)).toEqual(['tests/cycle_only.test.ts']);
  });
});
