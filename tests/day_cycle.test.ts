import { describe, expect, it } from 'vitest';
import {
  advanceDayClock,
  DAY_CYCLE_HALF_DAY_SEC,
  type DayBlend,
  DEFAULT_START_TIME,
  dayBlendAt,
  dayBlendDominant,
  dayBlendWeight,
  normalizeStartTime,
  START_TIME_HOURS,
  startClockHours,
} from '../src/domain/vfx/dayCycle';

/**
 * 空の補間
 * @returns 補間
 */
function blend(): DayBlend {
  return { a: 'noon', b: 'noon', t: 0 };
}

describe('時間帯のリアルタイム変化（visual_update_daytime_tokyo_spec §10.1）', () => {
  it('5 分（300 秒）で半日（12 時間）進み、24 時で 0 時へ戻る', () => {
    expect(DAY_CYCLE_HALF_DAY_SEC).toBe(300);
    expect(advanceDayClock(12, 300)).toBeCloseTo(0, 9);
    expect(advanceDayClock(6, 150)).toBeCloseTo(12, 9);
    expect(advanceDayClock(23, 50)).toBeCloseTo(1, 9);
    expect(advanceDayClock(12, 0)).toBeCloseTo(12, 9);
  });

  it('開始時間は 朝・昼・夜・なし。なしは昼固定（時計を進めない）で、既定はなし', () => {
    expect(DEFAULT_START_TIME).toBe('none');
    expect(startClockHours('none')).toBeNull();
    const morning = startClockHours('morning');
    const noon = startClockHours('noon');
    const night = startClockHours('night');
    expect(morning).toBe(START_TIME_HOURS.morning);
    expect(noon).toBe(START_TIME_HOURS.noon);
    expect(night).toBe(START_TIME_HOURS.night);
    // 朝は明け方（夕方の色から昼へ向かう途中）、昼は昼、夜は夜
    const m = dayBlendAt(morning ?? 0, blend());
    expect(m.a).toBe('dusk');
    expect(m.b).toBe('noon');
    expect(m.t).toBeGreaterThan(0);
    expect(m.t).toBeLessThan(1);
    expect(dayBlendDominant(dayBlendAt(noon ?? 0, blend()))).toBe('noon');
    expect(dayBlendDominant(dayBlendAt(night ?? 0, blend()))).toBe('night');
    // 保存値が不正・未設定なら既定（なし）
    expect(normalizeStartTime(undefined)).toBe('none');
    expect(normalizeStartTime('dusk')).toBe('none');
    expect(normalizeStartTime('night')).toBe('night');
  });

  it('一日の中で 昼 → 夕方 → 夜 → 明け方 → 昼 と途切れずにつながる', () => {
    const order: string[] = [];
    let prev = '';
    for (let h = 8; h < 32; h += 0.05) {
      const d = dayBlendDominant(dayBlendAt(h % 24, blend()));
      if (d !== prev) order.push(d);
      prev = d;
    }
    expect(order).toEqual(['noon', 'dusk', 'night', 'dusk', 'noon']);
    // 補間の割合は連続（0.05 時間ごとの変化が小さい）
    let last = dayBlendWeight(dayBlendAt(0, blend()), { noon: 0, dusk: 0.5, night: 1 });
    for (let h = 0.05; h < 24; h += 0.05) {
      const w = dayBlendWeight(dayBlendAt(h, blend()), { noon: 0, dusk: 0.5, night: 1 });
      expect(Math.abs(w - last)).toBeLessThan(0.05);
      last = w;
    }
  });

  it('時間帯ごとの重みを補間する（昼 1・夕方 0・夜 0 なら昼だけ 1）', () => {
    const w = { noon: 1, dusk: 0, night: 0 };
    expect(dayBlendWeight(dayBlendAt(12, blend()), w)).toBeCloseTo(1, 9);
    expect(dayBlendWeight(dayBlendAt(23, blend()), w)).toBeCloseTo(0, 9);
    const mid = dayBlendWeight({ a: 'noon', b: 'dusk', t: 0.25 }, w);
    expect(mid).toBeCloseTo(0.75, 9);
  });
});
