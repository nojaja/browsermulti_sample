// ビルド成果物（dist/）とソースを、ブラウザを起動せずに検査する（監査 A）。
import fs from 'node:fs';
import path from 'node:path';
import { BYTES_PER_MB, judgeLimit, judgeNone } from './audit_report.mjs';

/** 単一テクスチャの最大辺 [px]（WebGL2 の最小保証値） */
const MAX_TEXTURE_SIZE = 2048;
/** 配布物全体の大きさの上限 [MB] */
const TOTAL_SIZE_LIMIT = { pass: 60, warn: 80, unit: 'MB' };
/** 参照を探すファイルの拡張子 */
const CODE_PATTERN = /\.(?:js|html|css)$/;
const TEXT_PATTERN = /\.(?:js|html|css|json)$/;
const IMAGE_PATTERN = /\.(?:png|jpe?g|webp|avif|gif|ktx2)$/i;
/** 画面の入口。他のファイルから参照されなくてよい */
const ENTRY_PATTERN = /^[^/]+\.html$/;
/** WebGPU を直接使うコード */
const WEBGPU_PATTERN = /navigator\.gpu\b|\bWebGPURenderer\b|\brequestAdapter\(/;
/** PNG の署名と、幅・高さの位置 */
const PNG_SIGNATURE = '89504e470d0a1a0a';
const PNG_WIDTH_OFFSET = 16;
const PNG_HEIGHT_OFFSET = 20;
const PNG_HEADER_LENGTH = 24;

/**
 * フォルダ内の全ファイルを、内容付きで読む
 * @param {string} dir 対象のフォルダ
 * @returns {Array<{ name: string; data: Buffer }>} `/` 区切りの相対パスと内容（パス順）
 */
export function readFiles(dir) {
  return fs
    .readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name))
    .sort()
    .map((file) => ({ name: path.relative(dir, file).replaceAll('\\', '/'), data: fs.readFileSync(file) }));
}

/**
 * PNG の幅と高さを読む
 * @param {Buffer} data ファイルの内容
 * @returns {{ width: number; height: number } | null} 寸法（PNG でなければ null）
 */
export function readPngSize(data) {
  if (data.length < PNG_HEADER_LENGTH || data.toString('hex', 0, 8) !== PNG_SIGNATURE) return null;
  return { width: data.readUInt32BE(PNG_WIDTH_OFFSET), height: data.readUInt32BE(PNG_HEIGHT_OFFSET) };
}

/**
 * どこからも参照されていないファイルを探す
 * 参照は、ファイル名か引用符で囲んだ拡張子なしの名前（ID から URL を組み立てる素材）が、他のファイルに現れるかで見る。
 * 同じ ID の別の版が残った場合（maps/v3 と maps/v4 など）に備え、2 階層以上のフォルダは、フォルダのパスがその外のファイルに現れるかも確かめる。
 * @param {Array<{ name: string; data: Buffer }>} files 成果物
 * @returns {string[]} 未参照のファイル（フォルダごと未参照なら `フォルダ/`）
 */
export function findUnreferenced(files) {
  const texts = files.filter((f) => TEXT_PATTERN.test(f.name)).map((f) => ({ name: f.name, text: f.data.toString() }));
  const nestedDirs = new Set(files.map((f) => path.posix.dirname(f.name)).filter((dir) => dir.includes('/')));
  const unusedDirs = new Set(
    [...nestedDirs].filter((dir) => !texts.some((t) => !t.name.startsWith(`${dir}/`) && t.text.includes(dir))),
  );
  const unusedFiles = files.filter(({ name }) => {
    if (ENTRY_PATTERN.test(name) || unusedDirs.has(path.posix.dirname(name))) return false;
    const base = path.posix.basename(name);
    const stem = base.replace(/\..*$/, '');
    const needles = [base, `"${stem}"`, `'${stem}'`, `\`${stem}\``];
    return !texts.some((t) => t.name !== name && needles.some((needle) => t.text.includes(needle)));
  });
  return [...[...unusedDirs].map((dir) => `${dir}/`), ...unusedFiles.map((f) => f.name)];
}

/**
 * 上限なしで描画解像度を決めているソースを探す
 * @param {Array<{ name: string; data: Buffer }>} sources ソース
 * @returns {string[]} `ファイル:行` の一覧
 */
export function findUncappedPixelRatio(sources) {
  return sources.flatMap(({ name, data }) =>
    data
      .toString()
      .split('\n')
      .flatMap((line, i) => (/\.setPixelRatio\((?!Math\.min\()/.test(line) ? [`${name}:${i + 1}`] : [])),
  );
}

/**
 * 成果物とソースを基準と照らし合わせる
 * @param {Array<{ name: string; data: Buffer }>} files 成果物
 * @param {Array<{ name: string; data: Buffer }>} sources ソース
 * @returns {Array<{ level: string; name: string; detail: string }>} 判定の一覧
 */
export function auditDist(files, sources) {
  const images = files
    .filter((f) => IMAGE_PATTERN.test(f.name))
    .map((f) => ({ name: f.name, size: readPngSize(f.data) }));
  const totalBytes = files.reduce((sum, f) => sum + f.data.length, 0);
  const isTooLarge = ({ size }) => size !== null && Math.max(size.width, size.height) > MAX_TEXTURE_SIZE;
  return [
    judgeNone('不足している入口', files.some((f) => f.name === 'index.html') ? [] : ['index.html']),
    judgeLimit('配布物の総量', totalBytes / BYTES_PER_MB, TOTAL_SIZE_LIMIT),
    judgeNone(
      `${MAX_TEXTURE_SIZE}px を超える画像`,
      images.filter(isTooLarge).map((image) => `${image.name} ${image.size.width}×${image.size.height}`),
    ),
    judgeNone(
      '寸法を確かめられない画像（PNG 以外）',
      images.filter((image) => image.size === null).map((image) => image.name),
      'warn',
    ),
    judgeNone('未参照のファイル', findUnreferenced(files), 'warn'),
    judgeNone(
      'WebGPU の直接利用',
      files.filter((f) => CODE_PATTERN.test(f.name) && WEBGPU_PATTERN.test(f.data.toString())).map((f) => f.name),
    ),
    judgeNone('上限の無い描画解像度（setPixelRatio）', findUncappedPixelRatio(sources)),
  ];
}
