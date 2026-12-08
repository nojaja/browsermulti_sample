import { describe, expect, it } from 'vitest';
import {
  billboardGlowQuad,
  HEAD_LIGHT_ORIGIN_INSET,
  HEADLIGHT_POOL_HALF_WIDTH,
  HEADLIGHT_POOL_LENGTH,
  headlightIntensity,
  headlightPoolFalloff,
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
  TAIL_POOL_HALF_WIDTH,
  TAIL_POOL_LENGTH,
  tailGlowIntensity,
  tailPoolFalloff,
  tailPoolPose,
  WINDOW_BAY_METERS,
  WINDOW_FLOOR_METERS,
  WINDOW_GLOW_RGB,
  WINDOW_LIT_GLSL,
  WINDOW_LIT_RATIO,
  WINDOW_SPILL_COMMERCIAL,
  WINDOW_SPILL_STRENGTH,
  WINDOW_SPILL_WIDTH,
  windowCellHash,
  windowSpillQuads,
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
  it('ヘッドライトは参考デモの式: 円錐（c 0.68〜0.94）・距離の 2 乗の減衰・車体の下（1.2〜2.2m）は 0', () => {
    expect(headlightIntensity(5, 1)).toBeCloseTo(1 / (1 + 0.035 * 25), 9);
    expect(headlightIntensity(5, 0.6)).toBe(0);
    expect(headlightIntensity(5, -1)).toBe(0);
    expect(headlightIntensity(1, 1)).toBe(0);
    expect(headlightIntensity(5, 0.81)).toBeGreaterThan(0);
    expect(headlightIntensity(5, 0.81)).toBeLessThan(headlightIntensity(5, 0.95));
    expect(headlightIntensity(12, 1)).toBeLessThan(headlightIntensity(4, 1));
  });

  it('テールランプは後ろだけ（-c 0.55〜0.90）・速く減衰する（1 + 0.25d²）', () => {
    expect(tailGlowIntensity(2, -1)).toBeCloseTo(1 / (1 + 0.25 * 4), 9);
    expect(tailGlowIntensity(2, 1)).toBe(0);
    expect(tailGlowIntensity(0.8, -1)).toBe(0);
    expect(tailGlowIntensity(4, -1)).toBeLessThan(tailGlowIntensity(2, -1) / 2);
  });

  it('板の減衰は光の原点から測った式で、縁では 0（板の縁が見えない）', () => {
    // 板の中心線上で原点から 5m 先（u = 5 / 長さ）は式どおり
    const u5 = 5 / HEADLIGHT_POOL_LENGTH;
    expect(headlightPoolFalloff(u5, 0.5)).toBeCloseTo(headlightIntensity(5, 1), 6);
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      expect(headlightPoolFalloff(1, t)).toBeCloseTo(0, 9);
      expect(headlightPoolFalloff(t, 0)).toBeCloseTo(0, 9);
      expect(headlightPoolFalloff(t, 1)).toBeCloseTo(0, 9);
      expect(tailPoolFalloff(1, t)).toBeCloseTo(0, 9);
    }
    expect(tailPoolFalloff(2 / TAIL_POOL_LENGTH, 0.5)).toBeCloseTo(tailGlowIntensity(2, -1), 6);
  });

  it('光の原点は前端から 1.4m 後ろ（後ろは後端から 1.4m 前）で、板は前へ 16m・±12m、後ろへ 5m・±3.5m（割り当てなし）', () => {
    const v = { x: 0, y: 0, angle: Math.PI / 2, length: 4.4 };
    const out = pose();
    expect(headlightPoolPose(v, out)).toBe(out);
    expect(out.x).toBeCloseTo(0, 9);
    expect(out.y).toBeCloseTo(2.2 - HEAD_LIGHT_ORIGIN_INSET + HEADLIGHT_POOL_LENGTH / 2, 9);
    expect(out.heading).toBeCloseTo(Math.PI / 2, 9);
    expect(out).toMatchObject({ length: 16, width: HEADLIGHT_POOL_HALF_WIDTH * 2 });
    expect(HEADLIGHT_POOL_HALF_WIDTH).toBe(12);
    tailPoolPose(v, out);
    expect(out.y).toBeCloseTo(-(2.2 - HEAD_LIGHT_ORIGIN_INSET + TAIL_POOL_LENGTH / 2), 9);
    // 後ろの板は +X（光の伸びる向き）を車両の後ろへ向ける
    expect(out.heading).toBeCloseTo(Math.PI * 1.5, 9);
    expect(out).toMatchObject({ length: 5, width: TAIL_POOL_HALF_WIDTH * 2 });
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

describe('窓明かりのこぼれ光（§10.10）', () => {
  const square: Array<[number, number]> = [
    [0, 0],
    [10, 0],
    [10, 10],
    [0, 10],
  ];

  it('足元の各辺から外へ 3m の帯（壁際の強さから外側の縁で 0）と、角を埋める三角形', () => {
    const quads = windowSpillQuads(square, false, () => 2);
    expect(quads).toHaveLength(8);
    for (const q of quads) {
      expect(q.pool).toBe(false);
      expect(q.cornerScale).toBeDefined();
      for (let k = 0; k < 4; k++) {
        const [x, y] = q.corners[k];
        const inside = x >= -1e-9 && x <= 10 + 1e-9 && y >= -1e-9 && y <= 10 + 1e-9;
        const dist = Math.max(-x, x - 10, -y, y - 10, 0);
        if (q.cornerScale?.[k] === 1) expect(inside).toBe(true);
        else expect(dist).toBeGreaterThan(WINDOW_SPILL_WIDTH * 0.7);
        expect(dist).toBeLessThanOrEqual(WINDOW_SPILL_WIDTH + 1e-9);
        expect(q.corners[k][2]).toBeGreaterThan(2);
      }
    }
    // 時計回りでも外へ出す
    const cw = windowSpillQuads([...square].reverse(), false, () => 2);
    expect(Math.min(...cw.flatMap((q) => q.corners.map((c) => c[0])))).toBeCloseTo(-WINDOW_SPILL_WIDTH, 6);
  });

  it('色は窓の灯りの色 × 0.18（商業ビルは 1 階の店舗の照明として 0.4）', () => {
    const office = windowSpillQuads(square, false, () => 0)[0];
    const shop = windowSpillQuads(square, true, () => 0)[0];
    expect(office.rgb[0]).toBeCloseTo(WINDOW_GLOW_RGB[0] * WINDOW_SPILL_STRENGTH, 9);
    expect(shop.rgb[1]).toBeCloseTo(WINDOW_GLOW_RGB[1] * WINDOW_SPILL_COMMERCIAL, 9);
    expect(WINDOW_SPILL_STRENGTH).toBeCloseTo(0.18, 12);
    expect(WINDOW_SPILL_COMMERCIAL).toBeCloseTo(0.4, 12);
  });
});
