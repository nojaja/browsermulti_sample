import { describe, expect, it } from 'vitest';
import {
  billboardGlowQuad,
  HEADLIGHT_POOL_LENGTH,
  headlightPoolPose,
  isSearchlightActive,
  isWindowLit,
  isWindowPixel,
  LAMP_POOL_RADIUS,
  LAMP_POOL_REACH,
  type LightPoolPose,
  lampPool,
  nightLightStrength,
  SEARCHLIGHT_WANDER,
  searchlightOffset,
  signGlowQuads,
  tailPoolPose,
  WINDOW_BAY_METERS,
  WINDOW_FLOOR_METERS,
  WINDOW_LIT_GLSL,
  WINDOW_LIT_RATIO,
  windowCellHash,
} from '../domain/vfx/nightLights';

/**
 * 空の置き方
 * @returns 置き方
 */
function pose(): LightPoolPose {
  return { x: 0, y: 0, heading: 0, length: 0, width: 0 };
}

describe('灯りの強さ（§10.2〜§10.5 共通）', () => {
  it('昼は 0、夕方 0.8、夜 1 で、補間の途中は混ぜる', () => {
    expect(nightLightStrength({ a: 'noon', b: 'noon', t: 0 })).toBe(0);
    expect(nightLightStrength({ a: 'dusk', b: 'dusk', t: 0 })).toBeCloseTo(0.8, 9);
    expect(nightLightStrength({ a: 'night', b: 'night', t: 0 })).toBe(1);
    expect(nightLightStrength({ a: 'noon', b: 'dusk', t: 0.5 })).toBeCloseTo(0.4, 9);
  });
});

describe('ビル窓の発光（§10.2）', () => {
  it('3.4m の階・2.5m の柱間ごとに点灯・消灯が決まり（区画の中は同じ）、おおよそ決めた割合が点く', () => {
    expect(isWindowLit(1, 1, 1)).toBe(isWindowLit(2.4, 0.2, 3.3));
    let lit = 0;
    const n = 4000;
    for (let i = 0; i < n; i++) {
      const x = (i % 40) * WINDOW_BAY_METERS + 0.5;
      const z = Math.floor(i / 40) * WINDOW_FLOOR_METERS + 0.5;
      if (isWindowLit(x, 7.3, z)) lit++;
    }
    expect(lit / n).toBeGreaterThan(WINDOW_LIT_RATIO - 0.08);
    expect(lit / n).toBeLessThan(WINDOW_LIT_RATIO + 0.08);
  });

  it('シェーダの式はドメインと同じ定数とハッシュを使う', () => {
    expect(WINDOW_LIT_GLSL).toContain('12.9898');
    expect(WINDOW_LIT_GLSL).toContain('78.233');
    expect(WINDOW_LIT_GLSL).toContain('37.719');
    expect(WINDOW_LIT_GLSL).toContain('43758.5453');
    expect(WINDOW_LIT_GLSL).toContain(`${WINDOW_LIT_RATIO}`);
    expect(WINDOW_LIT_GLSL).toContain(`${WINDOW_FLOOR_METERS}`);
    expect(windowCellHash(3, 4, 5)).toBeGreaterThanOrEqual(0);
    expect(windowCellHash(3, 4, 5)).toBeLessThan(1);
  });

  it('窓マスク: 青みの強いガラスの画素だけを窓とみなす（壁・屋根・透明は窓ではない）', () => {
    expect(isWindowPixel(110, 155, 195)).toBe(true);
    expect(isWindowPixel(115, 150, 175)).toBe(true);
    expect(isWindowPixel(220, 225, 232)).toBe(false);
    expect(isWindowPixel(130, 136, 144)).toBe(false);
    expect(isWindowPixel(195, 70, 70)).toBe(false);
    expect(isWindowPixel(110, 155, 195, 0)).toBe(false);
  });
});

describe('ネオン看板・街灯（§10.3）', () => {
  /**
   * 平らな地面
   * @returns 高さ
   */
  const flat = (): number => 2;

  it('街灯の光だまりは道路側（向き）へずらした路面の上の板', () => {
    const q = lampPool({ x: 10, y: 20, z: 2, rotationRad: Math.PI / 2 }, flat);
    expect(q.pool).toBe(true);
    const cx = (q.corners[0][0] + q.corners[2][0]) / 2;
    const cy = (q.corners[0][1] + q.corners[2][1]) / 2;
    expect(cx).toBeCloseTo(10, 9);
    expect(cy).toBeCloseTo(20 + LAMP_POOL_REACH, 9);
    expect(q.corners[2][0] - q.corners[0][0]).toBeCloseTo(LAMP_POOL_RADIUS * 2, 9);
    for (const c of q.corners) expect(c[2]).toBeGreaterThan(2);
  });

  it('袖看板は幅方向の両面が光り、真下の路面に看板の色の光だまりを落とす', () => {
    const quads = signGlowQuads(
      { x: 0, y: 0, zBottom: 4, height: 3, width: 1.5, depth: 0.3, colorHex: 0xff2050 },
      flat,
    );
    expect(quads).toHaveLength(3);
    const faces = quads.filter((q) => !q.pool);
    expect(faces).toHaveLength(2);
    for (const f of faces) {
      // 角度 0: 幅は X 方向、面は ±Y へ厚みの半分より外
      expect(Math.abs(f.corners[0][1])).toBeGreaterThan(0.15);
      expect(f.corners[0][2]).toBe(4);
      expect(f.corners[2][2]).toBe(7);
      expect(Math.abs(f.corners[1][0] - f.corners[0][0])).toBeCloseTo(1.5, 9);
    }
    const pool = quads.find((q) => q.pool);
    expect(pool?.rgb[0]).toBeGreaterThan(pool?.rgb[2] ?? 1);
  });

  it('屋上広告塔は表通り側の面（脚の上から上端まで）が光る', () => {
    const q = billboardGlowQuad({ x: 0, y: 0, w: 8, d: 1, z: 30, h: 6, facing: [0, 1], colorHex: 0x22d3ee });
    expect(q.corners[0][1]).toBeGreaterThan(0.5);
    expect(q.corners[0][2]).toBe(31);
    expect(q.corners[2][2]).toBe(36);
    expect(Math.abs(q.corners[1][0] - q.corners[0][0])).toBeCloseTo(8, 9);
  });
});

describe('ヘッドライト・テールランプの路面照射（§10.4）', () => {
  it('前方 12m の扇形は車体の前端から、赤い楕円は後端のすぐ後ろに置く（割り当てなし）', () => {
    const v = { x: 0, y: 0, angle: Math.PI / 2, length: 4.4 };
    const out = pose();
    expect(headlightPoolPose(v, out)).toBe(out);
    expect(out.x).toBeCloseTo(0, 9);
    expect(out.y).toBeCloseTo(2.2 + HEADLIGHT_POOL_LENGTH / 2, 9);
    expect(out.heading).toBeCloseTo(Math.PI / 2, 9);
    expect(out).toMatchObject({ length: HEADLIGHT_POOL_LENGTH });
    tailPoolPose(v, out);
    expect(out.y).toBeLessThan(-2);
    expect(out.y).toBeGreaterThan(-4);
  });
});

describe('警察ヘリのサーチライト（§10.5）', () => {
  it('手配度 4 以上で、夕方・夜だけ出す', () => {
    expect(isSearchlightActive(4, 1)).toBe(true);
    expect(isSearchlightActive(3, 1)).toBe(false);
    expect(isSearchlightActive(5, 0)).toBe(false);
  });

  it('自機の周りを決めた半径の中でゆっくりさまよう', () => {
    const o = { x: 0, y: 0 };
    let moved = 0;
    let prevX = searchlightOffset(0, o).x;
    for (let t = 0.1; t < 60; t += 0.1) {
      searchlightOffset(t, o);
      expect(Math.hypot(o.x, o.y)).toBeLessThanOrEqual(SEARCHLIGHT_WANDER * Math.SQRT2 + 1e-9);
      moved += Math.abs(o.x - prevX);
      expect(Math.abs(o.x - prevX)).toBeLessThan(0.5);
      prevX = o.x;
    }
    expect(moved).toBeGreaterThan(5);
  });
});
