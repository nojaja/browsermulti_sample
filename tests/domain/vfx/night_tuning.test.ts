import { describe, expect, it } from 'vitest';
import type { DayBlend } from '../../../src/domain/vfx/dayCycle';
import {
  DEFAULT_NIGHT_TUNING,
  NIGHT_FOG_GLOW_HEX,
  NIGHT_SKY_AMBIENT_HEX,
  NIGHT_TUNING_KEYS,
  NIGHT_TUNING_MAX,
  nightAmbient,
  nightFogHex,
  nightTone,
  nightTuneWeight,
  normalizeNightTuning,
} from '../../../src/domain/vfx/nightTuning';

/**
 * 時間帯の補間
 * @param a 始まり
 * @param b 終わり
 * @param t 割合
 * @returns 補間
 */
function blend(a: DayBlend['a'], b: DayBlend['b'], t: number): DayBlend {
  return { a, b, t };
}

describe('夜の見え方の調整（visual_update_daytime_tokyo_spec §10.11）', () => {
  it('5 項目の倍率は既定 1。範囲外は 0〜2 へ切り詰め、欠け・数でない値は既定へ戻す', () => {
    expect(NIGHT_TUNING_KEYS).toEqual(['windowSpill', 'shopFront', 'ambient', 'exposure', 'fog']);
    for (const k of NIGHT_TUNING_KEYS) expect(DEFAULT_NIGHT_TUNING[k]).toBe(1);
    expect(NIGHT_TUNING_MAX).toBe(2);
    expect(normalizeNightTuning(undefined)).toEqual(DEFAULT_NIGHT_TUNING);
    expect(normalizeNightTuning({ windowSpill: 5, shopFront: -1, ambient: 'x', exposure: 0.4 })).toEqual({
      windowSpill: 2,
      shopFront: 0,
      ambient: 1,
      exposure: 0.4,
      fog: 1,
    });
  });

  it('効きの重みは昼 0・夕方 0.4・夜 1 を時間帯の補間で混ぜる', () => {
    expect(nightTuneWeight(blend('noon', 'noon', 0))).toBe(0);
    expect(nightTuneWeight(blend('dusk', 'dusk', 0))).toBeCloseTo(0.4, 12);
    expect(nightTuneWeight(blend('night', 'night', 0))).toBe(1);
    expect(nightTuneWeight(blend('dusk', 'night', 0.5))).toBeCloseTo(0.7, 12);
  });

  it('環境光: 強さに 0.35kw を足し、色を淡い青へ min(1, 0.5kw) 寄せる（昼・k=0 は元のまま）', () => {
    const out = { hex: 0, intensity: 0 };
    expect(nightAmbient(0x64748b, 0.25, 1, 0, out)).toBe(out);
    expect(out).toEqual({ hex: 0x64748b, intensity: 0.25 });
    nightAmbient(0x64748b, 0.25, 0, 1, out);
    expect(out).toEqual({ hex: 0x64748b, intensity: 0.25 });
    nightAmbient(0x64748b, 0.25, 1, 1, out);
    expect(out.intensity).toBeCloseTo(0.6, 12);
    expect(out.hex).not.toBe(0x64748b);
    // 半分寄せる: 赤 0x64 と 0x9f の中間
    expect((out.hex >> 16) & 0xff).toBeCloseTo((0x64 + ((NIGHT_SKY_AMBIENT_HEX >> 16) & 0xff)) / 2, -0.5);
    nightAmbient(0x000000, 0, 2, 1, out);
    expect(out.hex).toBe(NIGHT_SKY_AMBIENT_HEX);
  });

  it('色調と露出: 露出 1 + 0.35kw、ガンマ 1 / (1 + 0.25kw)（昼は 1, 1）', () => {
    const out = { exposure: 0, gamma: 0 };
    expect(nightTone(1, 0, out)).toBe(out);
    expect(out).toEqual({ exposure: 1, gamma: 1 });
    nightTone(1, 1, out);
    expect(out.exposure).toBeCloseTo(1.35, 12);
    expect(out.gamma).toBeCloseTo(1 / 1.25, 12);
    // ガンマ < 1 は暗部を持ち上げ、黒と白は動かさない
    expect(0.1 ** out.gamma).toBeGreaterThan(0.1);
    expect(0 ** out.gamma).toBe(0);
    expect(1 ** out.gamma).toBe(1);
  });

  it('霧: 明るい紺へ min(1, 0.6kw) 寄せる（昼・k=0 は元のまま）', () => {
    expect(nightFogHex(0x090e1c, 1, 0)).toBe(0x090e1c);
    expect(nightFogHex(0x090e1c, 0, 1)).toBe(0x090e1c);
    const mid = nightFogHex(0x090e1c, 1, 1);
    expect(mid & 0xff).toBeGreaterThan(0x1c);
    expect(mid & 0xff).toBeLessThan(NIGHT_FOG_GLOW_HEX & 0xff);
    expect(nightFogHex(0x090e1c, 2, 1)).toBe(NIGHT_FOG_GLOW_HEX);
  });
});
