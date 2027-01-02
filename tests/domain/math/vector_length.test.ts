import { describe, expect, it } from 'vitest';
import { vectorLength } from '../../../src/domain/math/scalar';

describe('平面ベクトルの長さ', () => {
  it('向きと符号によらず長さを返す', () => {
    expect(vectorLength(3, 4)).toBe(5);
    expect(vectorLength(-5, 12)).toBe(13);
    expect(vectorLength(0, -2)).toBe(2);
    expect(vectorLength(0, 0)).toBe(0);
  });
});
