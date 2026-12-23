// ミューテーションテスト（@mizchi/mutator）で実行するテストファイルの絞り込み
//   mutator が変異させるのは src/ 配下だけで、変異はメモリ上の変換結果にだけ入る。
//   import を推移的にたどっても src/ に到達しないテスト（domain/・scripts/・editor/ の検査や、
//   ソースやCSSをテキストとして読む検査）はミュータントを検出できないため、mutator の dry run と
//   ミュータント実行の対象から外して所要時間を減らす。通常の `npm test` には影響しない。
//   調査用の一時テスト（zz_*.test.ts）も外す。mutator は開始時に列挙したテストを dry run の後で読み直すため、
//   実行中に一時テストが削除されると ENOENT で全シャードが異常終了する。
//   除外を vitest.mutator.config.ts ではなくここに置くのは、同ファイルの内容が mutator のキャッシュキーに
//   含まれ、書き換えると .mutator/scopes/ の全キャッシュが無効になるため。
import fs from 'node:fs';
import path from 'node:path';

const IMPORT_PATTERN =
  /(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|import\s*['"]([^'"]+)['"]|vi\.mock\(\s*['"]([^'"]+)['"]/g;
const RESOLVE_SUFFIXES = ['', '.ts', '.tsx', '.mts', '.js', '.mjs', '/index.ts', '/index.js'];
const CODE_FILE = /\.(ts|tsx|mts|js|mjs)$/;
const TEMPORARY_TEST_FILE = /^zz_.*\.test\.ts$/;

/** 調査用の一時テストに一致するグロブ（設定の読み込み後に作られたファイルも除外できるようグロブで渡す） */
export const TEMPORARY_TEST_GLOB = 'tests/**/zz_*.test.ts';

/**
 * 相対 import 指定子をファイルパスへ解決する（パッケージ import は対象外）
 * @param {string} from import 元ファイル
 * @param {string} specifier import 指定子
 * @returns {string | null} 解決したファイルパス
 */
function resolveRelative(from, specifier) {
  if (!specifier.startsWith('.')) return null;
  const base = path.resolve(path.dirname(from), specifier.replace(/\?.*$/, ''));
  for (const suffix of RESOLVE_SUFFIXES) {
    const candidate = base + suffix;
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  if (base.endsWith('.js')) {
    const ts = `${base.slice(0, -3)}.ts`;
    if (fs.existsSync(ts)) return ts;
  }
  return null;
}

/**
 * ディレクトリ配下のファイルを再帰的に列挙する
 * @param {string} dir ディレクトリ
 * @returns {string[]} ファイルパス
 */
function walkFiles(dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) =>
      entry.isDirectory() ? walkFiles(path.join(dir, entry.name)) : [path.join(dir, entry.name)],
    );
}

/**
 * mutator の実行対象から外すテストの一覧（src/ に推移的に到達しないテストと、一時テストのグロブ）
 * @param {string} root プロジェクトルート
 * @param {{ testsDir?: string, srcDir?: string, testPattern?: RegExp }} [options] 走査対象
 * @returns {string[]} ルートからの相対パス（/ 区切り、昇順）と、末尾に一時テストのグロブ
 */
export function listTestsNotReachingSrc(root, options = {}) {
  const testsDir = path.join(root, options.testsDir ?? 'tests');
  const srcPrefix = path.join(root, options.srcDir ?? 'src') + path.sep;
  const testPattern = options.testPattern ?? /\.test\.ts$/;
  // 到達する（true）結果だけを共有する。循環 import の途中で打ち切った「到達しない」は
  // 経路次第で誤りになり得るため、テストファイルごとに訪問済み集合を作り直して判定する。
  /** @type {Set<string>} */
  const reaching = new Set();
  /** @type {Map<string, string[]>} */
  const importsOf = new Map();

  /**
   * ファイルの相対 import 先（解決済み）
   * @param {string} file 調べるファイル
   * @returns {string[]} import 先ファイル
   */
  const importTargets = (file) => {
    let targets = importsOf.get(file);
    if (!targets) {
      const text = fs.readFileSync(file, 'utf8');
      targets = [...text.matchAll(IMPORT_PATTERN)]
        .map((match) => resolveRelative(file, match[1] ?? match[2] ?? match[3] ?? match[4]))
        .filter((target) => target !== null);
      importsOf.set(file, targets);
    }
    return targets;
  };

  /**
   * ファイルから src/ に到達するか
   * @param {string} file 調べるファイル
   * @param {Set<string>} visited このテストの判定で訪問済みのファイル
   * @returns {boolean} 到達するなら true
   */
  const reachesSrc = (file, visited) => {
    if (file.startsWith(srcPrefix) || reaching.has(file)) return true;
    if (visited.has(file) || !CODE_FILE.test(file)) return false;
    visited.add(file);
    const hit = importTargets(file).some((target) => reachesSrc(target, visited));
    if (hit) reaching.add(file);
    return hit;
  };

  const notReaching = walkFiles(testsDir)
    .filter((file) => testPattern.test(file) && !TEMPORARY_TEST_FILE.test(path.basename(file)))
    .filter((file) => !reachesSrc(file, new Set()))
    .map((file) => path.relative(root, file).split(path.sep).join('/'))
    .sort();
  return [...notReaching, TEMPORARY_TEST_GLOB];
}
