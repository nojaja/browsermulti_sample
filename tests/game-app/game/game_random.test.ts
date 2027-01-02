import { describe, expect, it } from 'vitest';
import { createSessionSeed, DEFAULT_WORLD_SEED, GameRandom, parseSeed } from '../../../src/game-app/game/GameRandom';

describe('GameRandom (ワールド単位のシード付き乱数)', () => {
  it('同じシードからは常に同じ乱数列を返す', () => {
    const a = new GameRandom(42);
    const b = new GameRandom(42);
    const seqA = Array.from({ length: 50 }, () => a.next());
    const seqB = Array.from({ length: 50 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it('異なるシードでは乱数列が異なる', () => {
    const a = new GameRandom(1);
    const b = new GameRandom(2);
    expect(Array.from({ length: 5 }, () => a.next())).not.toEqual(Array.from({ length: 5 }, () => b.next()));
  });

  it('値は [0, 1) に収まる', () => {
    const r = new GameRandom(7);
    for (let i = 0; i < 1000; i++) {
      const v = r.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('インスタンス間で状態を共有しない (一方を進めても他方の乱数列は変わらない)', () => {
    const a = new GameRandom(9);
    const b = new GameRandom(9);
    for (let i = 0; i < 10; i++) a.next();
    expect(b.next()).toBe(new GameRandom(9).next());
  });

  it('seed は 32bit 符号なし整数として保持する', () => {
    expect(new GameRandom(-1).seed).toBe(0xffffffff);
    expect(new GameRandom(DEFAULT_WORLD_SEED).seed).toBe(DEFAULT_WORLD_SEED);
  });
});

describe('parseSeed (URL パラメータ ?seed= の解析)', () => {
  it.each([
    ['123', 123],
    ['0', 0],
    ['4294967295', 4294967295],
  ])('%s → %s', (input, expected) => {
    expect(parseSeed(input)).toBe(expected);
  });

  it.each([null, undefined, '', 'abc', '1.5', '-3', '4294967296'])('%s は無効 (null)', (input) => {
    expect(parseSeed(input)).toBeNull();
  });
});

describe('createSessionSeed', () => {
  it('乱数源の値を 32bit 符号なし整数のシードへ変換する', () => {
    expect(createSessionSeed(() => 0)).toBe(0);
    expect(createSessionSeed(() => 0.5)).toBe(2147483648);
    expect(createSessionSeed(() => 0.9999999999)).toBeLessThanOrEqual(4294967295);
  });
});
