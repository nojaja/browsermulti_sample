import { describe, expect, it } from 'vitest';
import { computeShockStrength } from '../src/game-app/engine/camera/CameraController';
import type { TimeOfDay } from '../src/shared/LightingShadowSystem';
import {
  buildColorGradeLut,
  COLOR_GRADE_LUT_SIZE,
  gradeColor,
  SHOCK_DURATION_SEC,
  shockImpulseAt,
} from '../src/shared/PostFxGrade';

const TODS: TimeOfDay[] = ['noon', 'dusk', 'night'];

/**
 * 彩度（最大と最小の差）
 * @param c 色
 * @returns 彩度
 */
function chroma(c: readonly number[]): number {
  return Math.max(...c) - Math.min(...c);
}

// visual_update_daytime_tokyo_spec §6.2（C5 3D LUT）
describe('gradeColor（時間帯ごとの色調補正）', () => {
  it.each(TODS)('%s: 出力は 0〜1 に収まり、黒は黒のまま', (tod) => {
    for (const v of [0, 0.1, 0.3, 0.5, 0.7, 1]) {
      for (const c of gradeColor(tod, v, v * 0.8, 1 - v)) {
        expect(c).toBeGreaterThanOrEqual(0);
        expect(c).toBeLessThanOrEqual(1);
      }
    }
    for (const c of gradeColor(tod, 0, 0, 0)) expect(c).toBeLessThan(0.02);
  });

  it('昼: 中間の灰色・白はほぼ変えない（全体の色かぶりを作らない）', () => {
    const mid = gradeColor('noon', 0.5, 0.5, 0.5);
    for (const c of mid) expect(c).toBeCloseTo(0.5, 1);
    expect(chroma(mid)).toBeLessThan(0.03);
    for (const c of gradeColor('noon', 1, 1, 1)) expect(c).toBeGreaterThan(0.96);
  });

  it('昼: 新緑（緑）を少し鮮やかにし、緑以外より強めに効かせる', () => {
    const green = [0.35, 0.55, 0.3] as const;
    const red = [0.55, 0.35, 0.3] as const;
    const g = gradeColor('noon', ...green);
    const r = gradeColor('noon', ...red);
    const gainGreen = chroma(g) / chroma(green);
    const gainRed = chroma(r) / chroma(red);
    expect(gainGreen).toBeGreaterThan(1.08);
    expect(gainGreen).toBeGreaterThan(gainRed);
    expect(gainGreen).toBeLessThan(1.4);
  });

  it('昼: 影（暗い灰色）をわずかに青寄りにする（街全体が青暗く見えないよう控えめ。§3.5）', () => {
    const [r, , b] = gradeColor('noon', 0.15, 0.15, 0.15);
    expect(b).toBeGreaterThan(r);
    expect(b).toBeLessThan(r + 0.03);
  });

  it.each(TODS)('%s: 灰色の明るさの順序を保つ', (tod) => {
    let prev = -1;
    for (let i = 0; i <= 20; i++) {
      const v = i / 20;
      const [r, g, b] = gradeColor(tod, v, v, v);
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      expect(lum).toBeGreaterThan(prev);
      prev = lum;
    }
  });

  it('夕方は暖色、夜は寒色に寄せる（昼と異なる）', () => {
    const [dr, , db] = gradeColor('dusk', 0.7, 0.7, 0.7);
    expect(dr).toBeGreaterThan(db);
    const [nr, , nb] = gradeColor('night', 0.3, 0.3, 0.3);
    expect(nb).toBeGreaterThan(nr);
  });
});

describe('buildColorGradeLut（32³ の LUT を 1024×32 の帯へ並べる）', () => {
  it('大きさは 32×32 × 32 × RGBA', () => {
    expect(COLOR_GRADE_LUT_SIZE).toBe(32);
    expect(buildColorGradeLut('noon')).toHaveLength(32 * 32 * 32 * 4);
  });

  it('画素 (x = b × 32 + r, y = g) に gradeColor の結果を 0〜255 で入れる', () => {
    const n = COLOR_GRADE_LUT_SIZE;
    const lut = buildColorGradeLut('noon');
    for (const [ri, gi, bi] of [
      [0, 0, 0],
      [31, 31, 31],
      [5, 20, 9],
      [30, 2, 17],
    ]) {
      const i = (gi * n * n + bi * n + ri) * 4;
      const expected = gradeColor('noon', ri / (n - 1), gi / (n - 1), bi / (n - 1));
      expect(lut[i]).toBe(Math.round(expected[0] * 255));
      expect(lut[i + 1]).toBe(Math.round(expected[1] * 255));
      expect(lut[i + 2]).toBe(Math.round(expected[2] * 255));
      expect(lut[i + 3]).toBe(255);
    }
  });

  it('渡した配列へ書き込む（時間帯の切り替えで新しく確保しない）', () => {
    const out = new Uint8Array(32 * 32 * 32 * 4);
    expect(buildColorGradeLut('dusk', out)).toBe(out);
  });
});

// §6.2 陽炎・色収差（爆発直後のみ）
describe('爆発の衝撃（陽炎・色収差）の強さ', () => {
  it('computeShockStrength: 大爆発の中心で 1、遠いほど弱く、72m 以遠は 0', () => {
    expect(computeShockStrength('EXPLODE_LARGE', 0)).toBeCloseTo(1, 6);
    expect(computeShockStrength('EXPLODE_LARGE', 30)).toBeLessThan(computeShockStrength('EXPLODE_LARGE', 10));
    expect(computeShockStrength('EXPLODE_LARGE', 72)).toBe(0);
    expect(computeShockStrength('EXPLODE_LARGE', 200)).toBe(0);
  });

  it('computeShockStrength: 小さい爆発ほど弱い（0〜1 に収まる）', () => {
    const small = computeShockStrength('EXPLODE_SMALL', 0);
    const normal = computeShockStrength('EXPLODE_NORMAL', 0);
    expect(small).toBeGreaterThan(0);
    expect(small).toBeLessThanOrEqual(normal);
    expect(normal).toBeLessThanOrEqual(1);
  });

  it('shockImpulseAt: 発生直後 1、時間とともに減り、持続時間で 0', () => {
    expect(SHOCK_DURATION_SEC).toBeGreaterThan(0.2);
    expect(SHOCK_DURATION_SEC).toBeLessThan(1);
    expect(shockImpulseAt(0)).toBe(1);
    expect(shockImpulseAt(SHOCK_DURATION_SEC * 0.5)).toBeLessThan(0.5);
    expect(shockImpulseAt(SHOCK_DURATION_SEC * 0.5)).toBeGreaterThan(0);
    expect(shockImpulseAt(SHOCK_DURATION_SEC)).toBe(0);
    expect(shockImpulseAt(5)).toBe(0);
  });
});
