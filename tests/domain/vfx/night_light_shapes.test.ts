import { describe, expect, it } from 'vitest';
import {
  billboardGlowQuad,
  type GlowQuad,
  headlightIntensity,
  headlightPoolFalloff,
  headlightPoolPose,
  lampPool,
  markingBrightness,
  neonRgb,
  signGlowQuads,
  sirenSweepFalloff,
  tailGlowIntensity,
  tailPoolFalloff,
  tailPoolPose,
} from '../../../src/domain/vfx/nightLights';

/** 向き (0.8, 0.6) の角度 */
const TILT = Math.atan2(0.6, 0.8);

/**
 * 斜めの地面
 * @param x X
 * @param y Y
 * @returns 高さ
 */
function slope(x: number, y: number): number {
  return x + y / 10;
}

/**
 * 板の 4 隅を期待値と比べる
 * @param quad 板
 * @param expected 4 隅
 */
function expectCorners(quad: GlowQuad, expected: number[][]): void {
  expect(quad.corners).toHaveLength(expected.length);
  expected.forEach((corner, i) => {
    expect(quad.corners[i]).toHaveLength(3);
    corner.forEach((v, axis) => expect(quad.corners[i][axis]).toBeCloseTo(v, 9));
  });
}

/**
 * 正方形の光だまりの 4 隅
 * @param x 中心 X
 * @param y 中心 Y
 * @param z 高さ
 * @param r 半径
 * @returns 4 隅
 */
function square(x: number, y: number, z: number, r: number): number[][] {
  return [
    [x - r, y - r, z],
    [x + r, y - r, z],
    [x + r, y + r, z],
    [x - r, y + r, z],
  ];
}

describe('夜の灯りの板の形', () => {
  it('路面標示は昼 1・夕方 0.55・夜 0.22 の明るさ', () => {
    expect(markingBrightness({ a: 'noon', b: 'noon', t: 0 })).toBe(1);
    expect(markingBrightness({ a: 'dusk', b: 'dusk', t: 0 })).toBe(0.55);
    expect(markingBrightness({ a: 'noon', b: 'night', t: 1 })).toBeCloseTo(0.22, 9);
  });

  it('街灯の光だまりは、向きへ 1.5m ずらした路面の 6cm 上に半径 5m で置く', () => {
    const quad = lampPool({ x: 10, y: 20, z: 0, rotationRad: TILT }, slope);
    expectCorners(quad, square(11.2, 20.9, 11.2 + 2.09 + 0.06, 5));
    expect(quad).toMatchObject({ rgb: [1, 0.78, 0.45], pool: true });
  });

  it('斜めの袖看板は、厚みの両側 4cm 外の面と、真下の大小の光だまりが光る', () => {
    const sign = { x: 10, y: 20, zBottom: 4, height: 3, width: 5, depth: 3.92, colorHex: 0xff8000, angleRad: TILT };
    const quads = signGlowQuads(sign, slope);
    // 面の中心は看板の左右 2m（法線 (-0.6, 0.8)）、幅の半分は (2, 1.5)
    expectCorners(quads[0], [
      [6.8, 20.1, 4],
      [10.8, 23.1, 4],
      [10.8, 23.1, 7],
      [6.8, 20.1, 7],
    ]);
    expectCorners(quads[1], [
      [13.2, 19.9, 4],
      [9.2, 16.9, 4],
      [9.2, 16.9, 7],
      [13.2, 19.9, 7],
    ]);
    expectCorners(quads[2], square(10, 20, 12.06, 5.5));
    expectCorners(quads[3], square(10, 20, 12.06, 2.6));
    expect(quads.map((q) => q.pool)).toEqual([false, false, true, true]);
  });

  it('繁華街の袖看板は、面も光だまりもネオンの色で光る', () => {
    const sign = { x: 0, y: 0, zBottom: 4, height: 3, width: 2, depth: 1.92, colorHex: 0x800000 };
    const [plain, neon] = [signGlowQuads(sign, slope), signGlowQuads(sign, slope, true)];
    expect(neon.map((q) => q.corners)).toEqual(plain.map((q) => q.corners));
    expect(plain[0].rgb[0]).toBeCloseTo(0.502, 3);
    for (const quad of neon) expect(quad.rgb).toEqual([1, 0.25, 0.25]);
  });

  it('角度の無い袖看板は X 方向の幅とみなす', () => {
    const sign = { x: 0, y: 0, zBottom: 4, height: 3, width: 2, depth: 1.92, colorHex: 0 };
    expect(signGlowQuads(sign, slope)).toEqual(signGlowQuads({ ...sign, angleRad: 0 }, slope));
  });

  it('屋上広告塔は、表の面の 4cm 外で脚の上から上端までが光る', () => {
    const item = { x: 10, y: 20, w: 8, d: 3.92, z: 30, h: 6 };
    const quad = billboardGlowQuad({ ...item, facing: [0, 1] });
    expectCorners(quad, [
      [14, 22, 31],
      [6, 22, 31],
      [6, 22, 36],
      [14, 22, 36],
    ]);
    expect(quad.pool).toBe(false);
    expect(quad.rgb).toEqual(neonRgb(0xe2e8f0));
    const side = billboardGlowQuad({ ...item, w: 3.92, d: 8, facing: [-1, 0], colorHex: 0x22d3ee });
    expectCorners(side, [
      [8, 24, 31],
      [8, 16, 31],
      [8, 16, 36],
      [8, 24, 36],
    ]);
    expect(side.rgb).toEqual(neonRgb(0x22d3ee));
  });

  it('ネオンの色は、最も強い成分を 1 にして残りを 0.25〜1 に持ち上げる', () => {
    const [r, g, b] = neonRgb(0x804020);
    expect(r).toBeCloseTo(1, 9);
    expect(g).toBeCloseTo(0.625, 9);
    expect(b).toBeCloseTo(0.4375, 9);
    expect(neonRgb(0)).toEqual([0.25, 0.25, 0.25]);
  });
});

describe('路面の光の減衰と置き方の値', () => {
  it('ヘッドライトの板は、原点からの距離と向きで明るさを決める', () => {
    // 前へ 8m・横へ 2.4m
    const d = Math.hypot(8, 2.4);
    expect(headlightPoolFalloff(0.5, 0.6)).toBeCloseTo(headlightIntensity(d, 8 / d), 9);
    expect(headlightPoolFalloff(0.5, 0.4)).toBeCloseTo(headlightPoolFalloff(0.5, 0.6), 9);
    expect(headlightPoolFalloff(0.5, 0.6)).toBeGreaterThan(0.1);
    expect(headlightPoolFalloff(0, 0.5)).toBe(0);
  });

  it('テールランプの板は、原点からの距離と向きで明るさを決める', () => {
    // 後ろへ 2.5m・横へ 1.05m
    const d = Math.hypot(2.5, 1.05);
    expect(tailPoolFalloff(0.5, 0.65)).toBeCloseTo(tailGlowIntensity(d, -2.5 / d), 9);
    expect(tailPoolFalloff(0.5, 0.65)).toBeGreaterThan(0.1);
    expect(tailPoolFalloff(0, 0.5)).toBe(0);
  });

  it('回転灯の光束は、中心からの距離と向きで明るさを決める', () => {
    // 前へ 6m・横へ 2m（余弦 0.9487）
    const d2 = 40;
    const t = (6 / Math.sqrt(d2) - 0.8) / 0.17;
    expect(sirenSweepFalloff(0.8, 0.6)).toBeCloseTo((t * t * (3 - 2 * t)) / (1 + 0.03 * d2), 9);
    expect(sirenSweepFalloff(0.5, 0.5)).toBe(0);
  });

  it('斜めを向いた車両の前後の板を、車体の端から決めた距離に置く', () => {
    const car = { x: 10, y: 20, angle: TILT, length: 4.8 };
    const out = { x: 0, y: 0, heading: 0, length: 0, width: 0 };
    // 前へ 2.4 - 1.4 + 16 × 1.5 / 2 = 13m、右へ 0.5m
    headlightPoolPose(car, out, 1.5, 0.5, 0.5);
    expect(out.x).toBeCloseTo(10 + 13 * 0.8 - 0.3, 9);
    expect(out.y).toBeCloseTo(20 + 13 * 0.6 + 0.4, 9);
    expect([out.heading, out.length, out.width]).toEqual([TILT, 24, 12]);
    // 後ろへ 2.4 - 1.4 + 2.5 = 3.5m
    tailPoolPose(car, out);
    expect(out.x).toBeCloseTo(10 - 3.5 * 0.8, 9);
    expect(out.y).toBeCloseTo(20 - 3.5 * 0.6, 9);
    expect([out.heading, out.length, out.width]).toEqual([TILT + Math.PI, 5, 7]);
  });
});
