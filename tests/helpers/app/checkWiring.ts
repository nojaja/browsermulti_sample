import { expect } from 'vitest';

/**
 * 配線の条件を検査し、失敗時は照合条件のみを表示する。
 * @param source 対象のソース
 * @param pattern 検査する文字列または正規表現
 * @param present 一致を期待するか
 * @param target 検査対象名
 */
export function checkWiring(
  source: string | readonly string[],
  pattern: string | RegExp,
  present = true,
  target = '配線',
): void {
  const sources = typeof source === 'string' ? [source] : source;
  const found = sources.some((text) => (typeof pattern === 'string' ? text.includes(pattern) : pattern.test(text)));
  expect(found, target + ' ' + String(pattern)).toBe(present);
}
