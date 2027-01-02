import { describe, expect, it } from 'vitest';
import { buildSeedReproUrl, formatSeedNotice, resolveMatchSeed } from '../../../src/game-app/app/DebugSeed';

describe('デバッグ用シード (再現用)', () => {
  it.each([
    { label: 'URL に ?seed= がある', search: '?seed=12345', rng: 0.5, expected: 12345 },
    { label: '他パラメータと併用された ?seed= がある', search: '?preview=0&seed=7', rng: 0.5, expected: 7 },
    { label: '未指定なら乱数源から新しいシードを作る', search: '', rng: 0.5, expected: 2147483648 },
    { label: '不正値なら乱数源から新しいシードを作る', search: '?seed=abc', rng: 0, expected: 0 },
  ])('resolveMatchSeed: $label', ({ search, rng, expected }) => {
    expect(resolveMatchSeed(search, () => rng)).toBe(expected);
  });

  it('再現用 URL は既存のクエリとハッシュ (ルーム ID 等) を保ったまま seed だけ設定する', () => {
    expect(buildSeedReproUrl('http://localhost:5173/?foo=1#room=abc', 42)).toBe(
      'http://localhost:5173/?foo=1&seed=42#room=abc',
    );
    expect(buildSeedReproUrl('http://localhost:5173/?seed=1', 99)).toBe('http://localhost:5173/?seed=99');
  });

  it('通知文にシードと再現用パラメータを含める', () => {
    expect(formatSeedNotice(42)).toBe('SEED: 42 (?seed=42)');
  });
});
