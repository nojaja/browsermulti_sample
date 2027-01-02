// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { DEFAULT_NIGHT_TUNING, NIGHT_TUNING_KEYS } from '../../../src/domain/vfx/nightTuning';
import {
  bindNightTuningSliders,
  buildNightTuningFieldsHtml,
  readNightTuning,
} from '../../../src/game-app/app/NightTuningSettings';

describe('設定画面の夜の見え方のスライダー（visual_update_daytime_tokyo_spec §10.11）', () => {
  it('5 項目を 0〜200%（5% 刻み）のスライダーで出し、今の値を割合で見出しに出す', () => {
    const root = document.createElement('div');
    root.innerHTML = buildNightTuningFieldsHtml({ ...DEFAULT_NIGHT_TUNING, fog: 0.5 });
    for (const key of NIGHT_TUNING_KEYS) {
      const inp = root.querySelector<HTMLInputElement>(`#inp-night-${key}`);
      expect(inp?.type).toBe('range');
      expect(inp?.min).toBe('0');
      expect(inp?.max).toBe('2');
      expect(inp?.step).toBe('0.05');
    }
    expect(root.querySelector('#lbl-night-fog')?.textContent).toContain('(50%)');
    expect(readNightTuning(root, DEFAULT_NIGHT_TUNING)).toEqual({ ...DEFAULT_NIGHT_TUNING, fog: 0.5 });
  });

  it('動かした瞬間に見出しを書き換え、新しい値を知らせる', () => {
    const root = document.createElement('div');
    root.innerHTML = buildNightTuningFieldsHtml(DEFAULT_NIGHT_TUNING);
    const got: number[] = [];
    bindNightTuningSliders(root, DEFAULT_NIGHT_TUNING, (t) => got.push(t.ambient));
    const inp = root.querySelector<HTMLInputElement>('#inp-night-ambient');
    if (!inp) throw new Error('スライダーが無い');
    inp.value = '1.5';
    inp.dispatchEvent(new Event('input'));
    expect(got).toEqual([1.5]);
    expect(root.querySelector('#lbl-night-ambient')?.textContent).toContain('(150%)');
  });
});
