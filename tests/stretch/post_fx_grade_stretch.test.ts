import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { buildColorGradeLut, COLOR_GRADE_LUT_SIZE } from '../../src/shared/PostFxGrade';

const BASELINE_LUTS = {
  noon: '9951f4964026d9b8665ad4884261cbcc8977041c3d7f3bceca0ac40c218949f1',
  dusk: 'e37b872d441f8f1cb3f5cf27156b540ceb17de26f9078b9136c507190fba8f02',
  night: '6f7d282c2bf4cb11edfe73a4dcecd53584c4cfedb0bec9db42f0f73b55052505',
} as const;
const phases = ['noon', 'dusk', 'night'] as const;
const BUILDS = 120;

describe('色調補正 LUT の連続生成', () => {
  it('同じバッファへ全時間帯の LUT を繰り返し生成しても全画素が一致する', () => {
    const out = new Uint8Array(COLOR_GRADE_LUT_SIZE ** 3 * 4);
    const times = [];
    for (let i = 0; i < BUILDS; i++) {
      const phase = phases[i % phases.length];
      const start = performance.now();
      buildColorGradeLut(phase, out);
      times.push(performance.now() - start);
      expect(createHash('sha256').update(out).digest('hex')).toBe(BASELINE_LUTS[phase]);
    }
    times.sort((a, b) => a - b);
    const average = times.reduce((sum, ms) => sum + ms, 0) / times.length;
    const p99 = times[Math.ceil(times.length * 0.99) - 1];
    console.log(
      `[COLOR_GRADE_LUT] avg=${average.toFixed(3)}ms p99=${p99.toFixed(3)}ms max=${times.at(-1)?.toFixed(3)}ms`,
    );
  });
});
