import { describe, expect, it, vi } from 'vitest';
import { crashDebrisCount, debrisScatter } from '../../../src/domain/vfx/collisionDebris';
import {
  advanceDayClock,
  dayBlendAt,
  dayBlendDominant,
  dayBlendWeight,
  formatDayClock,
} from '../../../src/domain/vfx/dayCycle';
import { smokeDissolveAlpha, smokePseudoNormal } from '../../../src/domain/vfx/smokeShading';
import {
  crashSparkCount,
  crashSparkSpeed,
  tireSparkRate,
  vehicleDamageEffects,
  CRASH_SPARK_SPREAD,
  vehicleHpRatio,
} from '../../../src/domain/vfx/vehicleDamageVfx';
import { sootMaskAt } from '../../../src/domain/vfx/vehicleSoot';

const DEG = Math.PI / 180;

describe('時計と時間帯', () => {
  it('時刻は分を四捨五入し、2 桁の分で表す', () => {
    expect([7.5, 9.05, 0, 13.99, 23.999].map(formatDayClock)).toEqual(['7:30', '9:03', '0:00', '13:59', '0:00']);
  });

  it('時計は前後どちらへ進めても 0〜24 時に収まる', () => {
    expect(advanceDayClock(1, -50)).toBeCloseTo(23, 9);
    expect(advanceDayClock(0, 0)).toBe(0);
  });

  it('時間帯の境目の間を、時刻に比例して混ぜる', () => {
    const at = vi.fn((hours: number) => {
      const { a, b, t } = dayBlendAt(hours, { a: 'noon', b: 'noon', t: 9 });
      return [a, b, Math.round(t * 1000) / 1000];
    });
    expect(at(3)).toEqual(['night', 'night', 0]);
    expect(at(4.5)).toEqual(['night', 'night', 0]);
    expect(at(4.75)).toEqual(['night', 'dusk', 0.25]);
    expect(at(6.25)).toEqual(['dusk', 'noon', 0.5]);
    expect(at(12)).toEqual(['noon', 'noon', 0]);
    expect(at(16.875)).toEqual(['noon', 'dusk', 0.25]);
    expect(at(18.75)).toEqual(['dusk', 'night', 0.5]);
    expect(at(-1)).toEqual(['night', 'night', 0]);
    expect(at(30)).toEqual(['night', 'night', 0]);
    expect(at(Number.NaN)).toEqual(['night', 'night', 0]);
  });

  it('半分を過ぎたら次の時間帯とみなし、重みは比例して混ぜる', () => {
    expect(dayBlendDominant({ a: 'noon', b: 'dusk', t: 0.49 })).toBe('noon');
    expect(dayBlendDominant({ a: 'noon', b: 'dusk', t: 0.5 })).toBe('dusk');
    expect(dayBlendWeight({ a: 'dusk', b: 'night', t: 0.25 }, { noon: 0, dusk: 2, night: 10 })).toBe(4);
  });
});

describe('車両の損傷と衝突の演出', () => {
  it('耐久度の割合は 0〜1 に収め、最大値が正しくなければ無傷とする', () => {
    expect([vehicleHpRatio(50, 200), vehicleHpRatio(-5, 100), vehicleHpRatio(300, 100)]).toEqual([0.25, 0, 1]);
    expect([vehicleHpRatio(5, 0), vehicleHpRatio(5, -1), vehicleHpRatio(5, Infinity)]).toEqual([1, 1, 1]);
    expect([vehicleHpRatio(0, 0), vehicleHpRatio(-5, 0)]).toEqual([1, 1]);
  });

  it('衝突の火花は、正面から左右 75 度ずつに散る', () => {
    expect(CRASH_SPARK_SPREAD).toBeCloseTo(1.309, 3);
  });

  it('爆発した車両では、前の演出をすべて消す', () => {
    const on = { tireSparks: true, smoke: true, darkSmoke: true, fire: true };
    const off = { tireSparks: false, smoke: false, darkSmoke: false, fire: false };
    expect(vehicleDamageEffects({ hp: 0, maxHp: 100, onFire: true, exploded: true }, on)).toEqual(off);
  });

  it('耐久度がちょうど 1/3・1/4 では始まらず、1/8 で煙が黒くなる', () => {
    const at = vi.fn((hp: number) => ({
      ...vehicleDamageEffects(
        { hp, maxHp: 24, onFire: false, exploded: false },
        { tireSparks: false, smoke: false, darkSmoke: false, fire: false },
      ),
    }));
    expect(at(8).tireSparks).toBe(false);
    expect(at(6)).toMatchObject({ tireSparks: true, smoke: false });
    expect(at(4)).toMatchObject({ smoke: true, darkSmoke: false });
    expect(at(3)).toMatchObject({ smoke: true, darkSmoke: true });
  });

  it('火花の数と速さは、速さ・衝撃に比例して増え、上限で止まる', () => {
    expect([tireSparkRate(0), tireSparkRate(10), tireSparkRate(99)]).toEqual([5, 11, 22]);
    expect([tireSparkRate(-4), tireSparkRate(Number.NaN)]).toEqual([5, 5]);
    expect([2.9, 3, 13, 99, Number.NaN].map(crashSparkCount)).toEqual([0, 3, 10, 24, 0]);
    expect(crashSparkSpeed(10, 0)).toBeCloseTo(3.25, 9);
    expect(crashSparkSpeed(10, 1)).toBeCloseTo(6.5, 9);
    expect(crashSparkSpeed(-9, 1)).toBe(3);
    expect(crashSparkSpeed(100, 1)).toBe(14);
  });

  it('破片は、衝撃が 4 増えるごとに 1 つ増える', () => {
    expect([5, 8.9, 9, 13, 21, 50].map(crashDebrisCount)).toEqual([2, 2, 3, 4, 6, 6]);
  });

  it('破片は衝突の向きの左右 70 度（向きが無ければ全周）を等分し、7 度までばらつかせる', () => {
    const angleOf = vi.fn((i: number, dirX: number, dirY: number, seed: number) => {
      const out = { x: 0, y: 0 };
      debrisScatter(i, 4, dirX, dirY, seed, out);
      return Math.atan2(out.y, out.x) / DEG;
    });
    const seeds = Array.from({ length: 200 }, (_, s) => s);
    for (const [i, center] of [-52.5, -17.5, 17.5, 52.5].entries()) {
      const jitter = seeds.map((s) => angleOf(i, 0, 3, s) - 90 - center);
      expect(Math.min(...jitter)).toBeGreaterThanOrEqual(-7 - 1e-9);
      expect(Math.min(...jitter)).toBeLessThan(-6);
      expect(Math.max(...jitter)).toBeLessThanOrEqual(7 + 1e-9);
      expect(Math.max(...jitter)).toBeGreaterThan(6);
      expect(Math.abs(angleOf(i, 0, 0, 1) - (i * 90 - 135))).toBeLessThanOrEqual(7 + 1e-9);
    }
  });
});

describe('煙と煤の濃さ', () => {
  it('煤は、量に応じた境目から 0.25 の幅で滑らかに濃くなる', () => {
    // 量 0.5 の境目は 1 - 0.5×1.15 = 0.425
    expect(sootMaskAt(0.425, 0.5)).toBe(0);
    expect(sootMaskAt(0.55, 0.5)).toBeCloseTo(0.5, 9);
    expect(sootMaskAt(0.4875, 0.5)).toBeCloseTo(0.15625, 9);
    expect(sootMaskAt(0.7, 0.5)).toBe(1);
    expect(sootMaskAt(1, 0)).toBe(0);
  });

  it('煙は、寿命に応じた境目から 0.38 の幅で滑らかに残る', () => {
    expect(smokeDissolveAlpha(0.5, 0.36)).toBe(0);
    expect(smokeDissolveAlpha(0.5, 0.55)).toBeCloseTo(0.5, 9);
    expect(smokeDissolveAlpha(0, 0.19)).toBeCloseTo(0.5, 9);
  });

  it('煙の板の上の向きは、球の表面と同じになる', () => {
    const normal = smokePseudoNormal(0.6, 0);
    [0.6, 0, 0.8].forEach((v, i) => expect(normal[i]).toBeCloseTo(v, 9));
    const outside = smokePseudoNormal(3, 4);
    [0.6, 0.8, 0].forEach((v, i) => expect(outside[i]).toBeCloseTo(v, 9));
  });
});
