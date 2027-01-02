import fs from 'node:fs';
import path from 'node:path';
import { expect, it } from 'vitest';

/**
 * 参照できる Markdown のファイル名を集める
 * @returns docs 配下（自動生成の API リファレンスを除く）とリポジトリ直下のファイル名
 */
function collectDocumentNames(): Set<string> {
  const docs = fs.readdirSync('docs', { recursive: true, encoding: 'utf8' }).filter((f) => !f.startsWith('tsdoc-md'));
  return new Set([...docs, ...fs.readdirSync('.')].filter((f) => f.endsWith('.md')).map((f) => path.basename(f)));
}

it('ソースのコメントが指す仕様書は docs に実在する', () => {
  const names = collectDocumentNames();
  const missing: string[] = [];
  const sources = fs.readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts'));
  for (const file of sources) {
    const text = fs.readFileSync(path.join('src', file), 'utf8');
    // 改名前の「〇〇_spec」は拡張子が無くても参照切れとして扱う
    for (const [ref] of text.matchAll(/[\w-]+\.md\b|\b[a-z][a-z0-9_]+_spec(?:_v\d+)?\b(?!\.md)/g)) {
      if (!names.has(ref)) missing.push(`${file}: ${ref}`);
    }
  }
  expect(sources.length).toBeGreaterThan(0);
  expect(missing).toEqual([]);
});
