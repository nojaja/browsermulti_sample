import { describe, expect, it } from 'vitest';
import { smoothstep } from '../../../src/domain/math/scalar';
import { tiledValueNoise } from '../../../src/domain/math/valueNoise';
import {
  CLOUD_NOISE_SIZE,
  CLOUD_SHADOW_DEPTH,
  CLOUD_TILE_METERS,
  CLOUD_WIND,
  cloudOffsetAt,
  cloudShadeFactor,
  cloudShadowAt,
  cloudStrengthForTimeOfDay,
  DAPPLE_MIN_OPACITY,
  dappledOpacityAt,
  dappleSwayAt,
  getCloudNoiseData,
  sampleCloudNoise,
} from '../../../src/domain/placement/cloudShadow';

/**
 * 直線上で雲の影の中（濃さ 0.5 超）が続く長さ [m] の一覧
 * @returns 連続区間の長さ
 */
function shadowRunLengths(): number[] {
  const runs: number[] = [];
  for (let y = 0; y < CLOUD_TILE_METERS; y += 20) {
    let run = 0;
    for (let x = 0; x < CLOUD_TILE_METERS * 2; x++) {
      if (cloudShadowAt(x, y, 0) > 0.5) {
        run++;
      } else if (run > 0) {
        runs.push(run);
        run = 0;
      }
    }
  }
  return runs.sort((a, b) => a - b);
}

describe('雲の影のノイズ（visual_update_daytime_tokyo_spec §7.1）', () => {
  it('256×256 の RGBA で決定論的、同じ配列を使い回す', () => {
    const a = getCloudNoiseData();
    expect(a).toHaveLength(CLOUD_NOISE_SIZE * CLOUD_NOISE_SIZE * 4);
    expect(getCloudNoiseData()).toBe(a);
    expect(a[3]).toBe(255);
  });

  it('上下左右がつながる（端をまたぐ差が内部の隣接差と同程度）', () => {
    const d = getCloudNoiseData();
    const n = CLOUD_NOISE_SIZE;
    let edge = 0;
    let inner = 0;
    for (let j = 0; j < n; j++) {
      edge += Math.abs(d[(j * n + n - 1) * 4] - d[j * n * 4]);
      inner += Math.abs(d[(j * n + 100) * 4] - d[(j * n + 101) * 4]);
    }
    expect(edge).toBeLessThan(inner * 2.5 + n);
  });

  it('WebGL の LINEAR・REPEAT と同じ標本化で、タイルの周期で繰り返す', () => {
    expect(sampleCloudNoise(0.3, 0.7)).toBeCloseTo(sampleCloudNoise(1.3, -0.3), 6);
    expect(cloudShadowAt(12, 34, 0)).toBeCloseTo(cloudShadowAt(12 + CLOUD_TILE_METERS, 34 - CLOUD_TILE_METERS, 0), 5);
  });

  it('雲の影は 0〜1 で、全体の 15〜45% を覆う', () => {
    let covered = 0;
    let total = 0;
    let outOfRange = 0;
    for (let y = 0; y < CLOUD_TILE_METERS; y += 7) {
      for (let x = 0; x < CLOUD_TILE_METERS; x += 7) {
        const s = cloudShadowAt(x, y, 0);
        if (!(s >= 0 && s <= 1)) outOfRange++;
        if (s > 0.5) covered++;
        total++;
      }
    }
    expect(outOfRange).toBe(0);
    expect(covered / total).toBeGreaterThan(0.15);
    expect(covered / total).toBeLessThan(0.45);
  });

  it('雲の大きさは 30〜80m 程度（影の連続区間の中央値が 25〜60m、上位 10% が 90m 以下）', () => {
    const runs = shadowRunLengths();
    const median = runs[Math.floor(runs.length / 2)];
    expect(median).toBeGreaterThanOrEqual(25);
    expect(median).toBeLessThanOrEqual(60);
    expect(runs[Math.floor(runs.length * 0.9)]).toBeLessThanOrEqual(90);
  });

  it('秒速 3m 程度で風下へ流れる', () => {
    expect(Math.hypot(CLOUD_WIND.x, CLOUD_WIND.y)).toBeCloseTo(3, 5);
    const t = 7.5;
    for (const [x, y] of [
      [10, 20],
      [333, 87],
      [-50, 400],
    ]) {
      expect(cloudShadowAt(x + CLOUD_WIND.x * t, y + CLOUD_WIND.y * t, t)).toBeCloseTo(cloudShadowAt(x, y, 0), 4);
    }
  });

  it('流れのずれはタイルの一辺で折り返す（長時間でも精度が落ちない）', () => {
    for (const t of [0, 1, 1000, 86400]) {
      for (const axis of ['x', 'y'] as const) {
        const v = cloudOffsetAt(t, axis);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThan(CLOUD_TILE_METERS);
      }
    }
  });

  it('明るさ係数は 1 − 0.25 × 強さ × 濃さ（最も暗くて 0.75）', () => {
    let min = 1;
    for (let x = 0; x < CLOUD_TILE_METERS; x += 5) {
      const f = cloudShadeFactor(x, 100, 0, 1);
      expect(f).toBeCloseTo(1 - CLOUD_SHADOW_DEPTH * cloudShadowAt(x, 100, 0), 6);
      min = Math.min(min, f);
    }
    expect(min).toBeCloseTo(1 - CLOUD_SHADOW_DEPTH, 2);
    expect(cloudShadeFactor(0, 100, 0, 0)).toBe(1);
  });

  it('負の強さでも雲がある地点を明るくしない', () => {
    const shadows = Array.from({ length: 64 }, (_, i) => i * 10);
    const x = shadows.find((value) => cloudShadowAt(value, 100, 0) > 0.5);
    expect(x).toBeDefined();
    expect(cloudShadeFactor(x ?? 0, 100, 0, -1)).toBe(1);
  });

  it.each([
    ['noon', 1],
    ['dusk', 0],
    ['night', 0],
  ])('雲の影は昼のみ（%s → %d）', (tod, strength) => {
    expect(cloudStrengthForTimeOfDay(tod)).toBe(strength);
  });
});

describe('木漏れ日（visual_update_daytime_tokyo_spec §7.2）', () => {
  it('植物の影の不透明度を 50〜100% に変調し、明暗の両方が現れる', () => {
    let min = 1;
    let max = 0;
    for (let y = 0; y < 48; y += 0.37) {
      for (let x = 0; x < 48; x += 0.41) {
        const v = dappledOpacityAt(x, y, 0);
        min = Math.min(min, v);
        max = Math.max(max, v);
      }
    }
    expect(min).toBeGreaterThanOrEqual(DAPPLE_MIN_OPACITY);
    expect(min).toBeLessThan(0.6);
    expect(max).toBeLessThanOrEqual(1);
    expect(max).toBeGreaterThan(0.95);
  });

  it('ゆっくり揺れる（0.05 秒の変化は小さく、数秒で模様が動く）', () => {
    let small = 0;
    let moved = 0;
    for (let i = 0; i < 200; i++) {
      const x = i * 0.53;
      const y = i * 0.29;
      small = Math.max(small, Math.abs(dappledOpacityAt(x, y, 1) - dappledOpacityAt(x, y, 1.05)));
      moved += Math.abs(dappledOpacityAt(x, y, 0) - dappledOpacityAt(x, y, 2));
    }
    expect(small).toBeLessThan(0.15);
    expect(moved / 200).toBeGreaterThan(0.02);
  });
});

describe('雲の影の値', () => {
  const N = CLOUD_NOISE_SIZE;

  /**
   * テクセルの混合値を、値ノイズから直接求める
   * @param i テクセル X
   * @param j テクセル Y
   * @returns 混合値
   */
  function texel(i: number, j: number): number {
    const [x, y] = [i, j].map((v) => ((v % N) + N) % N);
    const [r, g] = [
      [16, 11],
      [8, 29],
    ].map(([cell, seed]) => Math.round(tiledValueNoise(x, y, cell, N, seed) * 255));
    return (0.65 * r + 0.35 * g) / 255;
  }

  it('画素は R に 16 テクセル、G に 8 テクセルの値ノイズを持つ', () => {
    const data = getCloudNoiseData();
    for (const [i, j] of [
      [0, 0],
      [3, 200],
      [255, 1],
      [77, 255],
    ]) {
      const k = (j * N + i) * 4;
      expect(Array.from(data.subarray(k, k + 4))).toEqual([
        Math.round(tiledValueNoise(i, j, 16, N, 11) * 255),
        Math.round(tiledValueNoise(i, j, 8, N, 29) * 255),
        0,
        255,
      ]);
    }
  });

  it.each([
    [10, 20],
    [255, 255],
    [-1, -300],
    [600, 130],
  ])('テクセル (%s, %s) の中心ではその値、隣との間では双線形に混ぜる', (i, j) => {
    const [a, b, c, d] = [texel(i, j), texel(i + 1, j), texel(i, j + 1), texel(i + 1, j + 1)];
    expect(sampleCloudNoise((i + 0.5) / N, (j + 0.5) / N)).toBeCloseTo(a, 9);
    const mixed = 0.7 * 0.6 * a + 0.3 * 0.6 * b + 0.7 * 0.4 * c + 0.3 * 0.4 * d;
    expect(sampleCloudNoise((i + 0.8) / N, (j + 0.9) / N)).toBeCloseTo(mixed, 9);
  });

  it('雲は東へ秒速 2.4m・北へ秒速 1.8m で流れる', () => {
    expect(cloudOffsetAt(10, 'x')).toBeCloseTo(24, 9);
    expect(cloudOffsetAt(10, 'y')).toBeCloseTo(CLOUD_TILE_METERS - 18, 9);
    expect(cloudOffsetAt(300, 'x')).toBeCloseTo(720 - CLOUD_TILE_METERS, 9);
  });

  it('影の濃さは、風で流した位置の 640m 周期のノイズから決め、強さを掛けて暗くする', () => {
    let partial = 0;
    for (let i = 0; i < 80; i++) {
      const [x, y] = [i * 37, i * 91];
      const n = sampleCloudNoise((x - 24) / 640, (y + 18) / 640);
      const shadow = smoothstep(0.52, 0.62, n);
      expect(cloudShadowAt(x, y, 10)).toBeCloseTo(shadow, 6);
      expect(cloudShadeFactor(x, y, 10, 0.5)).toBeCloseTo(1 - 0.125 * shadow, 6);
      if (shadow > 0.1 && shadow < 0.9) partial++;
    }
    expect(partial).toBeGreaterThan(5);
  });

  it('葉の揺れは 35cm の幅で、X と Y の周期をずらす', () => {
    expect(dappleSwayAt(2, 'x')).toBeCloseTo(0.35 * Math.sin(1.8), 9);
    expect(dappleSwayAt(2, 'y')).toBeCloseTo(0.35 * Math.cos(1.26), 9);
  });

  it('木漏れ日の濃さは、揺れを足した位置の 48m 周期のノイズで 50〜100% に変える', () => {
    for (const [x, y] of [
      [1, 2],
      [7, 31],
      [40, 11],
    ]) {
      const n = sampleCloudNoise((x + 0.35 * Math.sin(1.8)) / 48, (y + 0.35 * Math.cos(1.26)) / 48);
      expect(dappledOpacityAt(x, y, 2)).toBeCloseTo(0.5 + 0.5 * smoothstep(0.38, 0.62, n), 9);
    }
  });
});
