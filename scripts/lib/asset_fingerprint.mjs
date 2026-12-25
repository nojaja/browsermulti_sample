// 生成アセット (public/assets) が現在のソースから作られたものかの照合。
// public/assets は git 管理外で、ブランチを切り替えても前のブランチの生成物が残るため、
// assets:generate の完了時に入力ファイルのハッシュを記録し、npm run qa の最初に比べる。
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const STAMP_FILE = path.join('.cache', 'assets-fingerprint.json');
const ATLAS_META_FILE = path.join('public', 'assets', 'assets_atlas_meta.json');
const GENERATOR_ENTRY = 'scripts/generate_assets.mjs';
const LIBRARY_MANIFEST = 'assets/assets_manifest.csv';
const SOURCE_DIRS = ['vehicles', 'characters', 'props', 'items', 'buildings', 'audio'].map((dir) => `assets_src/${dir}`);
const IMPORT_PATTERN = /from\s+['"](\.[^'"]+)['"]/g;

/**
 * ディレクトリ内の全ファイルの列挙
 * @param {string} root プロジェクトルート
 * @param {string} relDir ルートからの相対ディレクトリ（/ 区切り）
 * @returns {string[]} ルートからの相対パス（/ 区切り）
 */
function listFiles(root, relDir) {
  const dir = path.join(root, relDir);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const rel = `${relDir}/${entry.name}`;
    return entry.isDirectory() ? listFiles(root, rel) : [rel];
  });
}

/**
 * 生成スクリプトと、そこから相対 import でたどれるスクリプトの列挙
 * @param {string} root プロジェクトルート
 * @returns {string[]} ルートからの相対パス（/ 区切り）
 */
function listGeneratorScripts(root) {
  const found = new Set([GENERATOR_ENTRY]);
  for (const rel of found) {
    const text = fs.readFileSync(path.join(root, rel), 'utf8');
    for (const [, target] of text.matchAll(IMPORT_PATTERN)) {
      found.add(path.posix.join(path.posix.dirname(rel), target));
    }
  }
  return [...found];
}

/**
 * ハッシュ対象の内容の読み込み
 * JSON は生成に使う欄だけ（車両の性能値などの変更で再生成を求めない）、テキストは改行コードをそろえる。
 * @param {string} file ファイルの絶対パス
 * @returns {string | Buffer} ハッシュ対象の内容
 */
function readHashedContent(file) {
  if (file.endsWith('.json')) {
    const { sprite, display, credit } = JSON.parse(fs.readFileSync(file, 'utf8'));
    return JSON.stringify({ sprite, display, credit });
  }
  if (/\.(mjs|csv)$/.test(file)) return fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
  return fs.readFileSync(file);
}

/**
 * アセット生成の入力ファイルごとのハッシュの計算
 * @param {string} root プロジェクトルート
 * @returns {Record<string, string>} 相対パス → ハッシュ
 */
function computeInputHashes(root) {
  const files = [...listGeneratorScripts(root), LIBRARY_MANIFEST, ...SOURCE_DIRS.flatMap((dir) => listFiles(root, dir))];
  return Object.fromEntries(
    files.map((rel) => [rel, createHash('sha256').update(readHashedContent(path.join(root, rel))).digest('hex')]),
  );
}

/**
 * 記録の削除（生成の開始時に呼び、途中で失敗した生成物を最新とみなさないようにする）
 * @param {string} root プロジェクトルート
 */
export function clearAssetFingerprint(root) {
  fs.rmSync(path.join(root, STAMP_FILE), { force: true });
}

/**
 * 現在の入力ファイルのハッシュの記録（生成の完了時に呼ぶ）
 * @param {string} root プロジェクトルート
 */
export function writeAssetFingerprint(root) {
  const file = path.join(root, STAMP_FILE);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(computeInputHashes(root), null, 2)}\n`);
}

/**
 * 前回の生成から変わった入力ファイルの検出
 * @param {string} root プロジェクトルート
 * @returns {string[] | null} 追加・変更・削除された入力の相対パス。記録か生成物が無ければ null
 */
export function findStaleAssetInputs(root) {
  const stampPath = path.join(root, STAMP_FILE);
  if (!fs.existsSync(stampPath) || !fs.existsSync(path.join(root, ATLAS_META_FILE))) return null;
  const recorded = JSON.parse(fs.readFileSync(stampPath, 'utf8'));
  const current = computeInputHashes(root);
  const keys = new Set([...Object.keys(recorded), ...Object.keys(current)]);
  return [...keys].filter((key) => recorded[key] !== current[key]).sort();
}
