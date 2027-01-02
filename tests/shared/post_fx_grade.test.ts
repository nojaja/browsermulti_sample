import { describe, expect, it } from 'vitest';
import { computeShockStrength } from '../../src/game-app/engine/camera/CameraController';
import type { TimeOfDay } from '../../src/shared/LightingShadowSystem';
import {
  blendColorGradeLuts,
  buildColorGradeLut,
  COLOR_GRADE_LUT_SIZE,
  getColorGradeLut,
  gradeColor,
  SHOCK_DURATION_SEC,
  shockImpulseAt,
} from '../../src/shared/PostFxGrade';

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

  it('渡した配列の LUT 領域だけへ書き込む', () => {
    const size = COLOR_GRADE_LUT_SIZE ** 3 * 4;
    const out = new Uint8Array(size + 4);
    const sentinel = [37, 61, 89, 17];
    out.set(sentinel, size);
    expect(buildColorGradeLut('dusk', out)).toBe(out);
    expect([...out.subarray(size)]).toEqual(sentinel);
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

describe('時間帯の LUT の作り置きと補間', () => {
  const size = COLOR_GRADE_LUT_SIZE ** 3 * 4;

  it('一度作った LUT を使い回す', () => {
    const lut = getColorGradeLut('dusk');
    expect(getColorGradeLut('dusk')).toBe(lut);
    expect(Buffer.compare(lut, buildColorGradeLut('dusk'))).toBe(0);
    expect(lut).toHaveLength(size);
  });

  it('割合に応じて画素の値を四捨五入で混ぜ、範囲の外の割合では端の LUT になる', () => {
    const [a, b] = [getColorGradeLut('noon'), getColorGradeLut('night')];
    for (const t of [-0.5, 0, 1 / 64, 0.25, 0.5, 63 / 64, 1, 1.5]) {
      const out = new Uint8Array(size);
      expect(blendColorGradeLuts('noon', 'night', t, out)).toBe(out);
      const k = Math.min(1, Math.max(0, t));
      const wrong = out.findIndex((v, i) => v !== Math.round(a[i] * (1 - k) + b[i] * k));
      // 選んだ割合は有限の二進小数なので、丸め方は全画素で完全に一致する。
      expect(wrong).toBe(-1);
    }
    expect(Buffer.compare(blendColorGradeLuts('noon', 'noon', 0.5, new Uint8Array(size)), a)).toBe(0);
  });

  it('緑の強さは、赤・青の大きい方との差が 0.25 になるまで比例して彩度を足す', () => {
    /**
     * 昼の彩度の倍率（色味・コントラストの影響を消すため、赤と青を同じにして増え方だけを比べる）
     * @param excess 赤・青より緑が強い分
     * @returns 緑の補正を除いた色との差
     */
    const gain = (excess: number): number => {
      const [r, g] = gradeColor('noon', 0.4, 0.4 + excess, 0.4);
      return (g - r) / excess;
    };
    expect(gain(0.2)).toBeGreaterThan(gain(0.05) + 0.03);
    // 青と同じ強さなら、赤より強くても足さない（足すと緑が 0.51 を超える）
    const [, g, b] = gradeColor('noon', 0.2, 0.5, 0.5);
    expect([g, b]).toEqual([expect.closeTo(0.5025, 3), expect.closeTo(0.505, 3)]);
  });
});
