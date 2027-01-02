import { describe, expect, it, vi } from 'vitest';
import { tiledValueNoise } from '../../../src/domain/math/valueNoise';
import { computeSunLightPosition, SHADOW_DIR } from '../../../src/domain/placement/projectedShadow';
import {
  CRASH_DEBRIS_MAX_PIECES,
  CRASH_DEBRIS_MIN_SPEED,
  crashDebrisCount,
  debrisScatter,
  debrisSpeedFactor,
} from '../../../src/domain/vfx/collisionDebris';
import {
  getSmokeNoiseData,
  SMOKE_DARK_SIDE,
  SMOKE_NOISE_SIZE,
  SMOKE_SUN_DIR,
  smokeDissolveAlpha,
  smokeHalfLambert,
  smokeLightFactor,
  smokePseudoNormal,
} from '../../../src/domain/vfx/smokeShading';
import { computeVehicleSootAmount, SOOT_ON_FIRE_MIN, sootMaskAt } from '../../../src/domain/vfx/vehicleSoot';

/**
 * ノイズテクスチャの R チャンネルを 0〜1 で返す
 * @returns 全テクセルの値
 */
function smokeNoiseValues(): number[] {
  const d = getSmokeNoiseData();
  const out: number[] = [];
  for (let k = 0; k < d.length; k += 4) out.push(d[k] / 255);
  return out;
}

/**
 * 寿命 life でノイズ全体に溶解を掛けたときの平均の不透明度
 * @param life 寿命の進み（0〜1）
 * @returns 平均の不透明度
 */
function meanDissolve(life: number): number {
  const values = smokeNoiseValues();
  return values.reduce((s, n) => s + smokeDissolveAlpha(life, n), 0) / values.length;
}

describe('煙のノイズ溶解（visual_update_daytime_tokyo_spec §8.1）', () => {
  it('ノイズは 64×64 の RGBA で決定論的、同じ配列を使い回す', () => {
    const a = getSmokeNoiseData();
    expect(a).toHaveLength(SMOKE_NOISE_SIZE * SMOKE_NOISE_SIZE * 4);
    expect(getSmokeNoiseData()).toBe(a);
    expect(a[3]).toBe(255);
  });

  it('上下左右がつながり、値は中央付近に広く分布する', () => {
    const d = getSmokeNoiseData();
    const n = SMOKE_NOISE_SIZE;
    let edge = 0;
    let inner = 0;
    for (let j = 0; j < n; j++) {
      edge += Math.abs(d[(j * n + n - 1) * 4] - d[j * n * 4]);
      inner += Math.abs(d[(j * n + 30) * 4] - d[(j * n + 31) * 4]);
    }
    expect(edge).toBeLessThan(inner * 2.5 + n);
    const values = smokeNoiseValues();
    const mean = values.reduce((s, v) => s + v, 0) / values.length;
    expect(mean).toBeGreaterThan(0.4);
    expect(mean).toBeLessThan(0.6);
    expect(Math.min(...values)).toBeLessThan(0.3);
    expect(Math.max(...values)).toBeGreaterThan(0.7);
  });

  it.each([
    [0, 0.2, 0.8],
    [0.15, 0.4, 0.95],
  ])('溶解 smoothstep(life × 0.72, life × 0.72 + 0.38, noise): life=%s → %s と %s', (life, lo, hi) => {
    const e0 = life * 0.72;
    expect(smokeDissolveAlpha(life, e0)).toBe(0);
    expect(smokeDissolveAlpha(life, e0 + 0.38)).toBe(1);
    expect(smokeDissolveAlpha(life, e0 + 0.19)).toBeCloseTo(0.5, 6);
    expect(smokeDissolveAlpha(life, lo)).toBeLessThan(smokeDissolveAlpha(life, hi));
  });

  it('生まれた直後はほとんど残り、寿命が進むほど穴が広がって最後はほぼ消える', () => {
    const born = meanDissolve(0);
    const mid = meanDissolve(0.5);
    const end = meanDissolve(1);
    expect(born).toBeGreaterThan(0.7);
    expect(mid).toBeLessThan(born);
    expect(mid).toBeGreaterThan(0.15);
    expect(end).toBeLessThan(0.12);
    // 既存の直線的なフェード（1 − life）と掛け合わせると、終わり際はほぼ消える
    expect(0.15 * meanDissolve(0.85)).toBeLessThan(0.03);
  });
});

describe('煙の片側からの光（visual_update_daytime_tokyo_spec §8.1）', () => {
  it('太陽の向きは投影影と逆向き（影は北西、光は南東の上から）で単位ベクトル', () => {
    const p = computeSunLightPosition(1);
    expect(Math.hypot(SMOKE_SUN_DIR.x, SMOKE_SUN_DIR.y, SMOKE_SUN_DIR.z)).toBeCloseTo(1, 6);
    expect(SMOKE_SUN_DIR.x).toBeCloseTo(p.x, 6);
    expect(SMOKE_SUN_DIR.y).toBeCloseTo(p.y, 6);
    expect(SMOKE_SUN_DIR.z).toBeCloseTo(p.z, 6);
    expect(SMOKE_SUN_DIR.x * SHADOW_DIR.x + SMOKE_SUN_DIR.z * SHADOW_DIR.y).toBeLessThan(0);
  });

  it('ノイズは、大きい塊 62% と小さい塊 38% を重ね、濃淡を 1.7 倍に広げた値にする', async () => {
    // 作った結果は使い回されるので、読み込み直して作らせる
    vi.resetModules();
    const fresh = await import('../../../src/domain/vfx/smokeShading');
    const data = fresh.getSmokeNoiseData();
    const expected = Array.from({ length: 64 * 64 }, (_, p) => {
      const [i, j] = [p % 64, Math.floor(p / 64)];
      const mixed = tiledValueNoise(i, j, 8, 64, 41) * 0.62 + tiledValueNoise(i, j, 4, 64, 53) * 0.38;
      const value = Math.round(Math.min(1, Math.max(0, 0.5 + (mixed - 0.5) * 1.7)) * 255);
      return [value, value, value, 255];
    });
    expect([...data]).toEqual(expected.flat());
  });

  it('板の上の擬似法線は中心で正面、縁で横向きの単位ベクトル', () => {
    expect(smokePseudoNormal(0, 0)).toEqual([0, 0, 1]);
    const edge = smokePseudoNormal(1, 0);
    expect(edge[0]).toBeCloseTo(1, 6);
    expect(edge[2]).toBeCloseTo(0, 6);
    const outside = smokePseudoNormal(3, -4);
    expect(outside).toEqual([expect.closeTo(0.6, 9), expect.closeTo(-0.8, 9), 0]);
    const mid = smokePseudoNormal(0.3, -0.4);
    expect(mid[2]).toBeCloseTo(Math.sqrt(0.75), 9);
    expect(Math.hypot(...mid)).toBeCloseTo(1, 6);
    expect(smokeHalfLambert(0.6, 0, 0.8, 0.6, 0, 0.8)).toBeCloseTo(1, 9);
    expect(smokeHalfLambert(0, 0.6, 0.5, 0, 0.5, 0.4)).toBeCloseTo(0.75, 9);
    // 板の外は縁と同じ（平方根の中を 0 で止める）
    expect(smokePseudoNormal(2, 0)[2]).toBe(0);
  });

  it.each([
    ['太陽に向く', [0, 0, 1], [0, 0, 1], 1],
    ['太陽と反対', [0, 0, 1], [0, 0, -1], 0],
    ['直交', [1, 0, 0], [0, 0, 1], 0.5],
  ] as const)('ハーフランバート（%s）', (_label, n, l, expected) => {
    expect(smokeHalfLambert(n[0], n[1], n[2], l[0], l[1], l[2])).toBeCloseTo(expected, 6);
  });

  it('日なた側は元の色、反対側は SMOKE_DARK_SIDE 倍まで暗い', () => {
    expect(smokeLightFactor(1)).toBe(1);
    expect(smokeLightFactor(0)).toBe(SMOKE_DARK_SIDE);
    expect(SMOKE_DARK_SIDE).toBeGreaterThan(0.4);
    expect(SMOKE_DARK_SIDE).toBeLessThan(0.75);
    expect(smokeLightFactor(0.5)).toBeGreaterThan(SMOKE_DARK_SIDE);
    expect(smokeLightFactor(0.5)).toBeLessThan(1);
  });
});

describe('車両の煤・焦げ（visual_update_daytime_tokyo_spec §8.2）', () => {
  it('無傷・炎上なしは 0、損傷段階が進むほど増え、爆発済み（段階 5）は 1', () => {
    expect(computeVehicleSootAmount(0, false)).toBe(0);
    let prev = 0;
    for (let stage = 1; stage <= 5; stage++) {
      const s = computeVehicleSootAmount(stage, false);
      expect(s).toBeGreaterThan(prev);
      prev = s;
    }
    expect(computeVehicleSootAmount(5, false)).toBe(1);
  });

  it('炎上中は損傷段階が低くても SOOT_ON_FIRE_MIN 以上', () => {
    expect(computeVehicleSootAmount(0, true)).toBe(SOOT_ON_FIRE_MIN);
    expect(computeVehicleSootAmount(5, true)).toBe(1);
    expect(computeVehicleSootAmount(4, true)).toBeGreaterThanOrEqual(SOOT_ON_FIRE_MIN);
  });

  it('範囲外の段階は端へ丸める', () => {
    expect(computeVehicleSootAmount(-1, false)).toBe(0);
    expect(computeVehicleSootAmount(9, false)).toBe(1);
    expect(computeVehicleSootAmount(Number.NaN, false)).toBe(0);
  });

  it('煤のマスクは量 0 で無く、量が増えるほど広がり、量 1 でほぼ全体を覆う', () => {
    const values = smokeNoiseValues();
    /**
     * 煤の量ごとのマスクの平均（覆う割合）
     * @param soot 煤の量
     * @returns 覆う割合
     */
    const coverage = (soot: number): number => values.reduce((s, n) => s + sootMaskAt(n, soot), 0) / values.length;
    expect(coverage(0)).toBe(0);
    expect(coverage(0.3)).toBeGreaterThan(0.02);
    expect(coverage(0.3)).toBeLessThan(coverage(0.6));
    expect(coverage(0.6)).toBeLessThan(coverage(1));
    expect(coverage(1)).toBeGreaterThan(0.9);
  });
});

describe('衝突時の破片（visual_update_daytime_tokyo_spec §8.3）', () => {
  it('弱い衝突では破片を出さず、強いほど増えて上限で止まる', () => {
    expect(crashDebrisCount(CRASH_DEBRIS_MIN_SPEED - 0.1)).toBe(0);
    expect(crashDebrisCount(CRASH_DEBRIS_MIN_SPEED)).toBe(2);
    expect(crashDebrisCount(CRASH_DEBRIS_MIN_SPEED + 8)).toBeGreaterThan(2);
    expect(crashDebrisCount(200)).toBe(CRASH_DEBRIS_MAX_PIECES);
    expect(crashDebrisCount(Number.NaN)).toBe(0);
  });

  it('破片は衝突の向きを中心に扇形に散り、決定論的', () => {
    const out = { x: 0, y: 0 };
    const angles: number[] = [];
    for (let i = 0; i < 4; i++) {
      debrisScatter(i, 4, 1, 0, 7, out);
      expect(Math.hypot(out.x, out.y)).toBeCloseTo(1, 6);
      // 進行方向（+X）から ±80° 以内
      expect(out.x).toBeGreaterThan(Math.cos((80 * Math.PI) / 180) - 1e-9);
      angles.push(Math.atan2(out.y, out.x));
    }
    expect(new Set(angles.map((a) => a.toFixed(3))).size).toBe(4);
    const again = { x: 0, y: 0 };
    debrisScatter(2, 4, 1, 0, 7, again);
    debrisScatter(2, 4, 1, 0, 7, out);
    expect(again).toEqual(out);
  });

  it('破片ごとの速さは 0.45〜1 倍でばらつき、決定論的', () => {
    const k = [0, 1, 2, 3, 4, 5].map((i) => debrisSpeedFactor(i, 11));
    for (const v of k) {
      expect(v).toBeGreaterThanOrEqual(0.45);
      expect(v).toBeLessThanOrEqual(1);
    }
    expect(Math.max(...k) - Math.min(...k)).toBeGreaterThan(0.2);
    expect(debrisSpeedFactor(3, 11)).toBe(k[3]);
  });

  it('向きが無い（速度 0）ときは全方向へ散る', () => {
    const out = { x: 0, y: 0 };
    debrisScatter(0, 4, 0, 0, 3, out);
    expect(Math.hypot(out.x, out.y)).toBeCloseTo(1, 6);
  });
});
