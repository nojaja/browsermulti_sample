import fs from 'node:fs';
import path from 'node:path';
import { generateDocumentation } from 'tsdoc-markdown';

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

/**
 * tsdoc-markdown による API ドキュメント生成を実行する
 * @returns {void}
 */
function main() {
  const inputFiles = collectSourceFiles(SRC_DIR);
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
  console.log(`Generated ${path.relative(process.cwd(), OUT_FILE)} (${stat.size} bytes) from ${inputFiles.length} files.`);
}

main();
