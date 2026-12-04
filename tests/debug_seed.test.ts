import { describe, expect, it } from 'vitest';
import { buildSeedReproUrl, formatSeedNotice, resolveMatchSeed } from '../src/app/DebugSeed';

describe('デバッグ用シード (再現用)', () => {
  it('URL に ?seed= があればそのシードで試合を作る', () => {
    expect(resolveMatchSeed('?seed=12345', () => 0.5)).toBe(12345);
    expect(resolveMatchSeed('?preview=0&seed=7', () => 0.5)).toBe(7);
  });

  it('未指定・不正値なら乱数源から新しいシードを作る', () => {
    expect(resolveMatchSeed('', () => 0.5)).toBe(2147483648);
    expect(resolveMatchSeed('?seed=abc', () => 0)).toBe(0);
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
