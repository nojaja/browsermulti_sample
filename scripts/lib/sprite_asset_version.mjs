// 生成済みスプライト画像の版。画像 URL のクエリに使い、内容が同じ間はブラウザのキャッシュを使い回す。
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/** 版として使うハッシュの文字数 */
const VERSION_LENGTH = 12;

/**
 * 生成アセットの PNG 全体の内容から版を求める
 * @param {string} assetsDir 生成アセットのディレクトリ（public/assets）
 * @returns {string} 版（画像が 1 枚も無ければ空文字）
 */
export function computeSpriteAssetVersion(assetsDir) {
  if (!fs.existsSync(assetsDir)) return '';
  const files = fs
    .readdirSync(assetsDir, { recursive: true, encoding: 'utf8' })
    .filter((name) => name.endsWith('.png'))
    .map((name) => name.replaceAll('\\', '/'))
    .sort();
  if (files.length === 0) return '';
  const hash = createHash('sha256');
  for (const name of files) hash.update(`${name}\0`).update(fs.readFileSync(path.join(assetsDir, name)));
  return hash.digest('hex').slice(0, VERSION_LENGTH);
}
