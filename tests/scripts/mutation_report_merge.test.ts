import { describe, expect, it } from 'vitest';
import {
  formatUndetected,
  mergeMutationReports,
  summarizeMutationReport,
} from '../../scripts/lib/mutation_report_merge.mjs';

/**
 * mutation-testing-elements 形式のミュータント1件を作る
 * @param id ミュータント ID
 * @param status 判定
 * @param line 開始行
 * @returns ミュータント
 */
function mutant(id: string, status: string, line: number) {
  return {
    id,
    status,
    mutatorName: 'X',
    replacement: 'y',
    location: { start: { line, column: 1 }, end: { line, column: 2 } },
  };
}

/**
 * mutation-testing-elements 形式の位置（行・列とも 1 始まり、終端の列は排他）を作る
 * @param line 開始行
 * @param column 開始列
 * @param endLine 終了行
 * @param endColumn 終了列
 * @returns 位置
 */
function at(line: number, column: number, endLine: number, endColumn: number) {
  return { start: { line, column }, end: { line: endLine, column: endColumn } };
}

/**
 * シャード1つ分のレポートを作る
 * @param files ソースファイル → ミュータント
 * @param tests テストファイル → テスト ID
 * @returns シャードの mutation.json 相当
 */
function shard(files: Record<string, ReturnType<typeof mutant>[]>, tests: Record<string, string[]>) {
  return {
    schemaVersion: '2',
    thresholds: { high: 80, low: 60 },
    files: Object.fromEntries(
      Object.entries(files).map(([f, mutants]) => [f, { language: 'typescript', source: `src of ${f}`, mutants }]),
    ),
    testFiles: Object.fromEntries(
      Object.entries(tests).map(([f, ids]) => [f, { tests: ids.map((id) => ({ id, name: id })) }]),
    ),
    findings: [{ key: Object.keys(files)[0] }],
  };
}

describe('mutator シャードレポートの結合 (mergeMutationReports / summarizeMutationReport)', () => {
  it('ソースファイルごとにミュータントを行順で連結し、テストは ID で重複を除く', () => {
    const merged = mergeMutationReports([
      shard(
        { 'src/b.ts': [mutant('b2', 'Killed', 5)], 'src/a.ts': [mutant('a1', 'Survived', 9)] },
        { 't/x.test.ts': ['x1', 'x2'] },
      ),
      shard({ 'src/b.ts': [mutant('b1', 'NoCoverage', 2)] }, { 't/x.test.ts': ['x2', 'x3'], 't/y.test.ts': ['y1'] }),
    ]);

    expect(Object.keys(merged.files)).toEqual(['src/a.ts', 'src/b.ts']);
    expect(merged.files['src/b.ts'].mutants.map((m: { id: string }) => m.id)).toEqual(['b1', 'b2']);
    expect(merged.files['src/b.ts'].source).toBe('src of src/b.ts');
    expect(merged.testFiles['t/x.test.ts'].tests.map((t: { id: string }) => t.id)).toEqual(['x1', 'x2', 'x3']);
    expect(Object.keys(merged.testFiles)).toEqual(['t/x.test.ts', 't/y.test.ts']);
    expect(merged.findings).toHaveLength(2);
    expect(merged.thresholds).toEqual({ high: 80, low: 60 });
  });

  it('スコアは検出（Killed/Timeout/RuntimeError）÷（検出 + Survived + NoCoverage）で、CompileError と Ignored は数えない', () => {
    const summary = summarizeMutationReport(
      mergeMutationReports([
        shard(
          {
            'src/a.ts': [
              mutant('1', 'Killed', 1),
              mutant('2', 'Timeout', 2),
              mutant('3', 'CompileError', 3),
              mutant('4', 'Ignored', 4),
            ],
            'src/b.ts': [mutant('5', 'Survived', 1), mutant('6', 'NoCoverage', 2), mutant('7', 'RuntimeError', 3)],
          },
          {},
        ),
        shard({ 'src/c.ts': [mutant('8', 'CompileError', 1)] }, {}),
      ]),
    );

    expect(summary.total).toBe(8);
    expect(summary.counts).toEqual({
      Killed: 1,
      Timeout: 1,
      CompileError: 2,
      Ignored: 1,
      Survived: 1,
      NoCoverage: 1,
      RuntimeError: 1,
    });
    expect(summary.score).toBeCloseTo(3 / 5);
    expect(summary.files.map((f) => [f.file, f.total, f.score])).toEqual([
      ['src/a.ts', 4, 1],
      ['src/b.ts', 3, 1 / 3],
      ['src/c.ts', 1, undefined],
    ]);
  });

  it('結合するレポートが無いときはエラーにする', () => {
    expect(() => mergeMutationReports([])).toThrow();
  });

  it('未検出一覧は mutator と同じ3分類・書式で、元のコードを source から切り出し、上限を超えた分は件数だけ示す', () => {
    const source = ['const a = x > 0;', 'if (ok) {', '  run();', '}'].join('\r\n');
    const report = {
      files: {
        'src/a.ts': {
          source,
          mutants: [
            { id: '1', status: 'Survived', replacement: 'x >= 0', location: at(1, 11, 1, 16) },
            { id: '2', status: 'Survived', replacement: 'x < 0', location: at(1, 11, 1, 16) },
            {
              id: '3',
              status: 'Survived',
              statusReason: 'not infected: no covering test reaches it with a value it changes',
              replacement: 'true',
              location: at(2, 5, 2, 7),
            },
            { id: '4', status: 'NoCoverage', replacement: '{}', location: at(2, 9, 4, 2) },
            { id: '5', status: 'Killed', replacement: 'false', location: at(2, 5, 2, 7) },
          ],
        },
      },
    };

    expect(formatUndetected(report, { max: 1 })).toEqual([
      '',
      'not detected - tests run it, but none fails:',
      '  src/a.ts:1:11  Survived   x > 0 -> x >= 0',
      '  … 1 more (see --reporter json or html)',
      '',
      'not infected - tests run it, but never with a value it changes:',
      '  src/a.ts:2:5  Survived   ok -> true',
      '',
      'not reached - no test runs it:',
      '  src/a.ts:2:9  NoCoverage { run(); } -> {}',
    ]);
  });
});
