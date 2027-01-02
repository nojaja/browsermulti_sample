import { describe, expect, it } from 'vitest';
import { glslFloat } from '../../../src/domain/vfx/glsl';

describe('glslFloat: GLSL の float リテラル', () => {
  it.each([
    [2, '2.0'],
    [0, '0.0'],
    [-3, '-3.0'],
    [0.38, '0.38'],
    [-1.5, '-1.5'],
  ])('%s は %s になる', (value, literal) => {
    expect(glslFloat(value)).toBe(literal);
  });
});
