// @mizchi/mutator の `--shard i/N` で分割実行した各シャードの mutation.json（mutation-testing-elements 形式）を
// 1つのレポートに結合し、集計（状態別件数・スコア・ファイル別内訳）を作る。
// スコアの定義は mutator の status.js と同じ: 検出（Killed / Timeout / RuntimeError）÷（検出 + 未検出（Survived / NoCoverage））。

const DETECTED = new Set(['Killed', 'Timeout', 'RuntimeError']);
const UNDETECTED = new Set(['Survived', 'NoCoverage']);

/** 表示順（mutator のテキストレポートと同じ並び） */
export const STATUS_ORDER = ['Killed', 'Timeout', 'RuntimeError', 'Survived', 'NoCoverage', 'CompileError', 'Ignored', 'Pending'];

/**
 * シャードごとのレポートを結合する。ソースファイルごとにミュータントを連結し、テストファイルはテスト ID で重複を除く。
 * @param {readonly object[]} reports シャードの mutation.json（パース済み）
 */
export function mergeMutationReports(reports) {
  if (reports.length === 0) throw new Error('結合するレポートがありません');
  const [first] = reports;
  const files = {};
  const testFiles = {};
  const findings = [];
  for (const report of reports) {
    for (const [file, entry] of Object.entries(report.files ?? {})) {
      const merged = files[file] ?? { ...entry, mutants: [] };
      merged.mutants.push(...entry.mutants);
      files[file] = merged;
    }
    for (const [file, entry] of Object.entries(report.testFiles ?? {})) {
      const merged = testFiles[file] ?? { ...entry, tests: [] };
      const known = new Set(merged.tests.map((t) => t.id));
      for (const test of entry.tests ?? []) {
        if (!known.has(test.id)) {
          merged.tests.push(test);
          known.add(test.id);
        }
      }
      testFiles[file] = merged;
    }
    findings.push(...(report.findings ?? []));
  }
  for (const entry of Object.values(files)) {
    entry.mutants.sort((a, b) => a.location.start.line - b.location.start.line || a.location.start.column - b.location.start.column);
  }
  return { ...first, files: sortKeys(files), testFiles: sortKeys(testFiles), findings };
}

/**
 * 結合済みレポートの集計。
 * @returns {{ counts: Record<string, number>, total: number, score: number | undefined, files: { file: string, total: number, counts: Record<string, number>, score: number | undefined }[] }}
 */
export function summarizeMutationReport(report) {
  const counts = {};
  const files = [];
  for (const [file, entry] of Object.entries(report.files ?? {})) {
    const fileCounts = {};
    for (const mutant of entry.mutants) {
      fileCounts[mutant.status] = (fileCounts[mutant.status] ?? 0) + 1;
      counts[mutant.status] = (counts[mutant.status] ?? 0) + 1;
    }
    files.push({ file, total: entry.mutants.length, counts: fileCounts, score: scoreOf(fileCounts) });
  }
  files.sort((a, b) => b.total - a.total || a.file.localeCompare(b.file));
  const total = files.reduce((sum, f) => sum + f.total, 0);
  return { counts, total, score: scoreOf(counts), files };
}

/** mutator のテキストレポートと同じ3分類の見出し（gap は status と statusReason から判定する） */
const GAPS = [
  { gap: 'notDetected', heading: 'not detected - tests run it, but none fails:' },
  { gap: 'notInfected', heading: 'not infected - tests run it, but never with a value it changes:' },
  { gap: 'notReached', heading: 'not reached - no test runs it:' },
];

function gapOf(mutant) {
  if (mutant.status === 'NoCoverage') return 'notReached';
  if (mutant.status === 'Survived') return mutant.statusReason?.startsWith('not infected') ? 'notInfected' : 'notDetected';
  return undefined;
}

/**
 * 未検出ミュータントの一覧を mutator のテキストレポートと同じ形式（`file:line:col  Status  元のコード -> 置換後`）で作る。
 * 元のコードは各ファイルの source と location から切り出す。
 * @param {object} report 結合済みレポート
 * @param {{ max?: number }} [options] 分類ごとの表示上限（既定 20、超えた分は件数だけ示す）
 * @returns {string[]} 出力行
 */
export function formatUndetected(report, { max = 20 } = {}) {
  const entries = [];
  for (const [file, entry] of Object.entries(report.files ?? {})) {
    const lines = entry.source.split(/\r?\n/);
    for (const mutant of entry.mutants) {
      const gap = gapOf(mutant);
      if (gap) entries.push({ file, mutant, gap, original: sliceSource(lines, mutant.location) });
    }
  }
  const out = [];
  for (const { gap, heading } of GAPS) {
    const listed = entries.filter((e) => e.gap === gap);
    if (listed.length === 0) continue;
    out.push('', heading);
    for (const { file, mutant, original } of listed.slice(0, max)) {
      const { line, column } = mutant.location.start;
      out.push(`  ${file}:${line}:${column}  ${mutant.status.padEnd(10)} ${oneLine(original)} -> ${oneLine(mutant.replacement)}`);
    }
    if (listed.length > max) out.push(`  … ${listed.length - max} more (see --reporter json or html)`);
  }
  return out;
}

/** location（行・列とも 1 始まり、終端の列は排他）の範囲のソースを切り出す */
function sliceSource(lines, { start, end }) {
  if (start.line === end.line) return (lines[start.line - 1] ?? '').slice(start.column - 1, end.column - 1);
  return [
    (lines[start.line - 1] ?? '').slice(start.column - 1),
    ...lines.slice(start.line, end.line - 1),
    (lines[end.line - 1] ?? '').slice(0, end.column - 1),
  ].join('\n');
}

/** 空白を詰めて1行にし、長ければ末尾を … で切る（mutator の oneLine と同じ 60 文字） */
function oneLine(text, limit = 60) {
  const flat = text.replace(/\s+/g, ' ');
  return flat.length > limit ? `${flat.slice(0, limit - 1)}…` : flat;
}

/** 検出 ÷（検出 + 未検出）。対象が 0 件なら undefined（mutator の "n/a" に相当）。 */
function scoreOf(counts) {
  let detected = 0;
  let undetected = 0;
  for (const [status, n] of Object.entries(counts)) {
    if (DETECTED.has(status)) detected += n;
    else if (UNDETECTED.has(status)) undetected += n;
  }
  return detected + undetected === 0 ? undefined : detected / (detected + undetected);
}

function sortKeys(object) {
  return Object.fromEntries(Object.entries(object).sort(([a], [b]) => a.localeCompare(b)));
}
