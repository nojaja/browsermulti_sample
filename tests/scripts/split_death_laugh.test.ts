import { describe, expect, it } from 'vitest';
import { cutClip, DEATH_LAUGH_CLIPS } from '../../scripts/split_death_laugh.mjs';

const RATE = 22050;

describe('笑い声 SE の切り出し (asset_procurement_and_pipeline §7.1.1)', () => {
  it('2 番は元音源 4.50〜5.56 秒の叩く音を含まない', () => {
    const clip = DEATH_LAUGH_CLIPS.find((c) => c.index === 2);
    expect(clip?.startSec).toBeGreaterThanOrEqual(5.56);
    expect(clip?.startSec).toBeLessThan(5.6);
  });

  it('4 本の区間は順番に並び、重ならない', () => {
    expect(DEATH_LAUGH_CLIPS.map((c) => c.index)).toEqual([1, 2, 3, 4]);
    for (const [i, clip] of DEATH_LAUGH_CLIPS.entries()) {
      expect(clip.endSec).toBeGreaterThan(clip.startSec);
      if (i > 0) expect(clip.startSec).toBeGreaterThanOrEqual(DEATH_LAUGH_CLIPS[i - 1].endSec);
    }
  });

  it('指定区間だけを取り出し、両端を無音から滑らかにつなぐ', () => {
    const source = new Float32Array(RATE * 2).fill(0.5);
    const out = cutClip(source, { index: 1, startSec: 0.5, endSec: 1.5 }, RATE);
    expect(out).toHaveLength(RATE);
    expect(out[0]).toBe(0);
    expect(out[out.length - 1]).toBe(0);
    expect(out[RATE / 2]).toBe(0.5);
    expect(source[RATE / 2]).toBe(0.5);
  });
});
