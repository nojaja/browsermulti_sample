import { describe, expect, it } from 'vitest';
import { STREET_LIGHT_POOL_RGB } from '../domain/placement/streetLights';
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
  SHOP_FRONT_FACING_DOT,
  SHOP_FRONT_OFFSET,
  SHOP_FRONT_RADIUS,
  SHOP_FRONT_RGB,
  SHOP_FRONT_SPACING,
  SIREN_FLASH_RADIUS,
  SIREN_SWEEP_RADIUS,
  SIREN_WASH_RADIUS,
  searchlightOffset,
  shopFrontPools,
  signGlowQuads,
  sirenFlashFalloff,
  sirenSweepFalloff,
  sirenWashFalloff,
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
  WINDOW_SPILL_GAIN,
  WINDOW_SPILL_OFFSET,
  WINDOW_SPILL_RADIUS,
  WINDOW_SPILL_SPACING,
  windowCellHash,
  windowSpillPools,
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

describe('窓明かりのこぼれ光（§10.10。街灯と同じ光だまり）', () => {
  const square: Array<[number, number]> = [
    [0, 0],
    [10, 0],
    [10, 10],
    [0, 10],
  ];

  /**
   * 光だまりの中心
   * @param q 板
   * @param q.corners 4 隅
   * @returns 中心
   */
  const center = (q: { corners: ReadonlyArray<readonly [number, number, number]> }) => [
    (q.corners[0][0] + q.corners[2][0]) / 2,
    (q.corners[0][1] + q.corners[2][1]) / 2,
  ];

  it('各辺に沿って 4m ごとに、壁から外へ 1m の所へ半径 3m の光だまり（向きを問わない）', () => {
    expect(WINDOW_SPILL_RADIUS).toBe(3);
    expect(WINDOW_SPILL_OFFSET).toBe(1);
    expect(WINDOW_SPILL_SPACING).toBe(4);
    for (const ring of [square, [...square].reverse()]) {
      const quads = windowSpillPools(ring, () => 2);
      // 10m の辺は Math.round(10 / 4) = 3 個
      expect(quads).toHaveLength(4 * Math.max(1, Math.round(10 / WINDOW_SPILL_SPACING)));
      for (const q of quads) {
        expect(q.pool).toBe(true);
        expect(q.group).toBe('spill');
        const [cx, cy] = center(q);
        const dist = Math.max(-cx, cx - 10, -cy, cy - 10);
        expect(dist).toBeCloseTo(WINDOW_SPILL_OFFSET, 9);
        expect(q.corners[1][0] - q.corners[0][0]).toBeCloseTo(WINDOW_SPILL_RADIUS * 2, 9);
        expect(q.corners[0][2]).toBeGreaterThan(2);
      }
    }
    // 短い辺にも 1 個
    const tiny = windowSpillPools(
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
      () => 0,
    );
    expect(tiny).toHaveLength(4);
  });

  it('色は窓の灯りの色 × 0.2 で、街灯より暗い', () => {
    const q = windowSpillPools(square, () => 0)[0];
    expect(WINDOW_SPILL_GAIN).toBeCloseTo(0.2, 12);
    for (let i = 0; i < 3; i++) {
      expect(q.rgb[i]).toBeCloseTo(WINDOW_GLOW_RGB[i] * WINDOW_SPILL_GAIN, 9);
      expect(q.rgb[i]).toBeLessThan(STREET_LIGHT_POOL_RGB[i]);
    }
  });
});

describe('店舗の 1 階の明かり（§10.11）', () => {
  const square: Array<[number, number]> = [
    [0, 0],
    [20, 0],
    [20, 10],
    [0, 10],
  ];

  it('表通り側（外向きの法線と正面の向きの内積 0.7 以上）の辺だけに、5m ごと・壁から 1.5m・半径 3.5m の光だまり', () => {
    expect(SHOP_FRONT_FACING_DOT).toBeCloseTo(0.7, 12);
    expect(SHOP_FRONT_RADIUS).toBeCloseTo(3.5, 12);
    expect(SHOP_FRONT_OFFSET).toBeCloseTo(1.5, 12);
    expect(SHOP_FRONT_SPACING).toBe(5);
    // 正面は -Y（下の辺 y = 0 の外側）
    const quads = shopFrontPools(square, -Math.PI / 2, () => 1);
    expect(quads).toHaveLength(Math.round(20 / SHOP_FRONT_SPACING));
    for (const q of quads) {
      expect(q.pool).toBe(true);
      expect(q.group).toBe('shop');
      const cy = (q.corners[0][1] + q.corners[2][1]) / 2;
      expect(cy).toBeCloseTo(-SHOP_FRONT_OFFSET, 9);
    }
    // 正面が +X なら右の辺
    const right = shopFrontPools([...square].reverse(), 0, () => 1);
    expect(right).toHaveLength(Math.round(10 / SHOP_FRONT_SPACING));
    for (const q of right) expect((q.corners[0][0] + q.corners[2][0]) / 2).toBeCloseTo(20 + SHOP_FRONT_OFFSET, 9);
  });

  it('こぼれ光より強い暖色', () => {
    const shop = shopFrontPools(square, -Math.PI / 2, () => 1)[0];
    const spill = windowSpillPools(square, () => 1)[0];
    expect(shop.rgb).toEqual(SHOP_FRONT_RGB);
    for (let i = 0; i < 3; i++) expect(shop.rgb[i]).toBeGreaterThan(spill.rgb[i]);
    expect(shop.rgb[0]).toBeGreaterThan(shop.rgb[2]);
  });
});

describe('回転灯の路面の光（env_water_grass_and_emergency_vfx_spec §5.3。ヘッドライトと同じ作り方）', () => {
  it('回転式: 光束の向き（u 方向）の前後 2 本が明るく、横・中心・縁は 0', () => {
    expect(SIREN_SWEEP_RADIUS).toBe(10);
    /**
     * 灯からのずれの位置の明るさ
     * @param dx 光束の向きのずれ [m]
     * @param dy 横のずれ [m]
     * @returns 明るさ
     */
    const at = (dx: number, dy: number) =>
      sirenSweepFalloff(0.5 + dx / (2 * SIREN_SWEEP_RADIUS), 0.5 + dy / (2 * SIREN_SWEEP_RADIUS));
    expect(at(3, 0)).toBeGreaterThan(0.5);
    expect(at(-3, 0)).toBeCloseTo(at(3, 0), 9);
    expect(at(0, 3)).toBe(0);
    expect(at(0, 0)).toBe(0);
    expect(at(3, 0)).toBeGreaterThan(at(7, 0));
    expect(sirenSweepFalloff(1, 0.5)).toBe(0);
  });

  it('点滅式・路面照射: 中心からの距離の 2 乗で減る円（縁で 0）', () => {
    expect(SIREN_FLASH_RADIUS).toBe(6);
    expect(SIREN_WASH_RADIUS).toBe(8);
    for (const f of [sirenFlashFalloff, sirenWashFalloff]) {
      expect(f(0.6, 0.5)).toBeGreaterThan(f(0.8, 0.5));
      expect(f(0.6, 0.5)).toBeCloseTo(f(0.5, 0.6), 9);
      expect(f(1, 0.5)).toBe(0);
      expect(f(0.5, 0)).toBe(0);
    }
    expect(sirenFlashFalloff(0.5, 0.5)).toBe(0);
    expect(sirenWashFalloff(0.5, 0.5)).toBeCloseTo(1, 9);
  });
});
