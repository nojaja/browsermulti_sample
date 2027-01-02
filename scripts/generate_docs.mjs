import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { generateDocumentation } from 'tsdoc-markdown';
import {
  inspectSnapshots,
  helperReport,
  inspectTests,
  suiteFile,
  inspectSource,
  findUnlistedSources,
  renderIndex,
  searchIndex,
} from './lib/implementation_index.mjs';

const SRC_DIR = path.resolve('src');
const OUT_DIR = path.resolve('docs', 'tsdoc-md');
const OUT_FILE = path.join(OUT_DIR, 'README.md');

/**
 * 指定ディレクトリ配下の対象 TypeScript ファイル一覧を POSIX 相対パスで再帰収集する
 * @param {string} dir 走査対象ディレクトリ
 * @returns {string[]} ソート済みの相対ファイルパス配列
 */
function collectSourceFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(fullPath));
    } else if (
      entry.isFile() &&
      entry.name.endsWith('.ts') &&
      !entry.name.endsWith('.test.ts') &&
      !entry.name.endsWith('.d.ts')
    ) {
      results.push(path.relative(process.cwd(), fullPath).replaceAll('\\', '/'));
    }
  }
  return results.sort();
}

const INDEX_DIR = path.resolve('docs', 'implementation');

/** 索引への登録を促すソースの文字数。これより小さいファイルは --find の宣言検索で補う */
const UNLISTED_MIN_LENGTH = 9000;

/** ソース・テストの現在の内容をリポジトリ相対パスに対応づける。 */
function readFiles(files) {
  return Object.fromEntries(files.map((file) => [file, fs.readFileSync(file, 'utf8')]));
}

/** 参照先の実在を確認し、索引内のリンクは今回生成するページだけを対象とする。 */
function validateLinks(pages) {
  for (const [name, text] of Object.entries(pages)) {
    for (const [, link] of text.matchAll(/\]\(([^)#]+)/g)) {
      const target = path.resolve(INDEX_DIR, link);
      const exists =
        path.dirname(target) === INDEX_DIR ? Object.hasOwn(pages, path.basename(target)) : fs.existsSync(target);
      if (!exists) throw new Error(name + ' の参照先がありません ' + link);
    }
  }
}

/** 改行コードの違いを除いて、手元の索引と生成予定の内容を照合する。 */
function changedPages(pages) {
  return Object.keys(pages).filter((name) => {
    const file = path.join(INDEX_DIR, name);
    return !fs.existsSync(file) || fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n') !== pages[name];
  });
}

/** 通常の単体テストと同じ範囲で検索する。 */
function testFiles() {
  return fs
    .readdirSync('tests', { recursive: true })
    .filter((file) => file.endsWith('.test.ts'))
    .map((file) => 'tests/' + file.replaceAll('\\', '/'))
    .filter((file) => !file.startsWith('tests/stretch/'));
}

/** 全ページを検証し、照合のみの場合を除いて変更されたページを書き込む。 */
function generateIndex(inputFiles, checkOnly, terms) {
  const features = JSON.parse(fs.readFileSync('scripts/implementation_index.json', 'utf8'));
  const tests = testFiles();
  const sources = readFiles(inputFiles);
  const suites = readFiles(tests);
  if (terms) {
    console.log(searchIndex(features, sources, suites, terms));
    return;
  }
  const pages = renderIndex(features, sources, suites);
  pages['test-helpers.md'] = helperReport({ ...suites, ...readFiles(collectSourceFiles('tests/helpers')) });
  pages['INDEX.md'] += '\n[テスト用部品の利用元](test-helpers.md)\n';
  validateLinks(pages);
  const unlisted = findUnlistedSources(pages, sources, UNLISTED_MIN_LENGTH);
  if (unlisted.length) console.warn('索引に未掲載の大きなソースがあります。対象 ' + unlisted.join(', '));
  if (fs.existsSync(INDEX_DIR)) {
    const stale = fs.readdirSync(INDEX_DIR).filter((name) => name.endsWith('.md') && !Object.hasOwn(pages, name));
    if (stale.length) throw new Error('分類にない旧ページを確認してください。対象 ' + stale.join(', '));
  }
  const changed = changedPages(pages);
  if (checkOnly) {
    if (changed.length) throw new Error('npm run docs で索引を更新してください。対象 ' + changed.join(', '));
    console.log('機能別索引は最新です。');
    return;
  }
  fs.mkdirSync(INDEX_DIR, { recursive: true });
  for (const name of changed) fs.writeFileSync(path.join(INDEX_DIR, name), pages[name]);
  console.log('Generated docs/implementation/INDEX.md and ' + features.length + ' feature pages.');
}

/**
 * 指定したスイートに対応する外部スナップショットの一部を読む。
 * @param {string[]} args コマンドと引数
 */
function showSnapshot([mode, suite, query, start, count, ...rest]) {
  if (rest.length || (mode === '--snapshot-case' ? !query : query !== undefined))
    throw new Error('スイート名と、ケース表示時は項目名・任意の開始行と行数を指定してください');
  const file = suiteFile(testFiles(), suite);
  const target = path.posix.join(path.posix.dirname(file), '__snapshots__', path.posix.basename(file) + '.snap');
  let previous;
  if (mode === '--snapshot-changes') {
    const result = spawnSync('git', ['show', 'HEAD:' + target], {
      encoding: 'utf8',
      env: { ...process.env, LC_ALL: 'C' },
    });
    if (result.error) throw result.error;
    if (result.status && (!fs.existsSync(target) || !result.stderr.includes('exists on disk, but not in')))
      throw new Error(result.stderr);
    previous = result.stdout;
  }
  const text = previous !== undefined && !fs.existsSync(target) ? '' : fs.readFileSync(target, 'utf8');
  console.log(target + '\n' + inspectSnapshots(text, query, start && Number(start), count && Number(count), previous));
}

/**
 * tsdoc-markdown による API ドキュメント生成を実行する
 * @returns {void}
 */
function main() {
  const inputFiles = collectSourceFiles(SRC_DIR);
  const args = process.argv.slice(2);
  if (['--snapshot-outline', '--snapshot-case', '--snapshot-changes'].includes(args[0])) return showSnapshot(args);
  if (args[0] === '--test-callers') {
    if (args.length !== 2) throw new Error('テスト用部品名を指定してください');
    console.log(helperReport(readFiles([...testFiles(), ...collectSourceFiles('tests/helpers')]), args[1]));
    return;
  }
  if (['--test-case', '--test-outline'].includes(args[0])) {
    const file = suiteFile(testFiles(), args[1]);
    const terms = args.slice(2);
    if ((args[0] === '--test-case') !== Boolean(terms.length))
      throw new Error('ケース検索時のみ検索語を指定してください');
    console.log(inspectTests(readFiles([file]), file, terms));
    return;
  }
  if (['--outline', '--symbol', '--callers'].includes(args[0])) {
    if (args.length !== 2) throw new Error('検索対象を1つ指定してください');
    console.log(
      inspectSource(
        readFiles(inputFiles),
        args[0],
        args[1],
        args[0] === '--callers' ? readFiles(testFiles()) : undefined,
      ),
    );
    return;
  }
  const checkOnly = process.argv.includes('--check-index');
  const find = process.argv.indexOf('--find');
  const terms = find === -1 ? undefined : process.argv.slice(find + 1);
  if (checkOnly && terms) throw new Error('--check-index と --find は個別に指定してください');
  generateIndex(inputFiles, checkOnly, terms);
  if (checkOnly || terms) return;
  fs.mkdirSync(OUT_DIR, { recursive: true });
  generateDocumentation({
    inputFiles,
    outputFile: OUT_FILE,
    markdownOptions: {
      emoji: null,
    },
    buildOptions: {
      types: true,
      skipInternal: true,
    },
  });
  const stat = fs.statSync(OUT_FILE);
  if (stat.size === 0) {
    throw new Error(`Generated documentation is empty: ${OUT_FILE}`);
  }
  console.log(
    `Generated ${path.relative(process.cwd(), OUT_FILE)} (${stat.size} bytes) from ${inputFiles.length} files.`,
  );
}

main();
