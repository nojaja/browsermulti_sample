import { describe, expect, it } from 'vitest';
import { STREET_LIGHT_POOL_RGB } from '../../../src/domain/placement/streetLights';
import {
  awningShopLight,
  billboardGlowQuad,
  entranceShopLight,
  type GlowQuad,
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
  SHOP_ENTRANCE_DEPTH,
  SHOP_FRONT_END_FADE,
  SHOP_FRONT_RGB,
  SHOP_FRONT_SPILL,
  SHOP_FRONT_WALL_GAP,
  SIGNAL_GLOW_GAIN,
  SIGNAL_PED_GLOW_RADIUS,
  SIGNAL_PED_GLOW_REACH,
  SIGNAL_VEHICLE_GLOW_RADIUS,
  SIGNAL_VEHICLE_GLOW_REACH,
  SIREN_FLASH_RADIUS,
  SIREN_SWEEP_RADIUS,
  SIREN_WASH_RADIUS,
  searchlightOffset,
  shopFrontQuads,
  signalGlowFalloff,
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
} from '../../../src/domain/vfx/nightLights';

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

describe('窓の区画のハッシュの値（§10.2）', () => {
  /**
   * シェーダの式と同じ計算
   * @param bx 柱間の番号（X）
   * @param by 柱間の番号（Y）
   * @param floor 階の番号
   * @returns 0〜1
   */
  function expectedHash(bx: number, by: number, floor: number): number {
    const v = Math.sin(12.9898 * bx + 78.233 * by + 37.719 * floor) * 43758.5453;
    return v - Math.floor(v);
  }

  it.each([
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [3, 5, 7],
    [-2, 4, 1],
  ])('区画 (%s, %s) の %s 階', (bx, by, floor) => {
    expect(windowCellHash(bx, by, floor)).toBeCloseTo(expectedHash(bx, by, floor), 6);
  });

  it('柱間は X・Y とも 2.5m、階は 3.4m で区切る', () => {
    for (let i = 0; i < 40; i++) {
      const [bx, by, floor] = [i, (i * 7) % 11, i % 5];
      const expected = windowCellHash(bx, by, floor) < WINDOW_LIT_RATIO;
      expect(isWindowLit((bx + 0.01) * 2.5, (by + 0.99) * 2.5, (floor + 0.5) * 3.4)).toBe(expected);
    }
  });

  it('青と赤の差がちょうど 35 の画素も窓とみなす', () => {
    expect(isWindowPixel(100, 100, 135)).toBe(true);
    expect(isWindowPixel(101, 100, 135)).toBe(false);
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

  it('袖看板は幅方向の両面が看板と同じ色の光で光り、真下の路面に周囲を照らす光だまりを落とす', () => {
    const quads = signGlowQuads(
      { x: 0, y: 0, zBottom: 4, height: 3, width: 1.5, depth: 0.3, colorHex: 0xff2050 },
      flat,
    );
    const faces = quads.filter((q) => !q.pool);
    expect(faces).toHaveLength(2);
    for (const f of faces) {
      // 角度 0: 幅は X 方向、面は ±Y へ厚みの半分より外
      expect(Math.abs(f.corners[0][1])).toBeGreaterThan(0.15);
      expect(f.corners[0][2]).toBe(4);
      expect(f.corners[2][2]).toBe(7);
      expect(Math.abs(f.corners[1][0] - f.corners[0][0])).toBeCloseTo(1.5, 9);
      // 看板色 0xff2050 と同じ比率（純色、白オフセットなし）
      expect(f.rgb[0]).toBeCloseTo(1, 5);
      expect(f.rgb[1]).toBeCloseTo(0x20 / 255, 5);
      expect(f.rgb[2]).toBeCloseTo(0x50 / 255, 5);
    }
    const pools = quads.filter((q) => q.pool);
    expect(pools.length).toBeGreaterThanOrEqual(2);
    expect(pools[0].rgb).toEqual(faces[0].rgb);
    expect(pools[0].corners[2][0] - pools[0].corners[0][0]).toBeGreaterThanOrEqual(10);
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
    headlightPoolPose(v, out, 0.5, 0.25, 0.6);
    expect(out.x).toBeCloseTo(-0.6, 9);
    expect(out.width).toBeCloseTo(HEADLIGHT_POOL_HALF_WIDTH * 2 * 0.25, 9);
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

  it('斜めの壁でも、壁に沿った間隔と外向きのずれを保つ', () => {
    // 向き (0.6, 0.8) の長さ 5m の壁から始まる長方形（反時計回り）
    const ring: Array<[number, number]> = [
      [20, 30],
      [23, 34],
      [15, 40],
      [12, 36],
    ];
    const quads = windowSpillPools(ring, (x, y) => x + y);
    const [x, y] = center(quads[0]);
    expect(x).toBeCloseTo(20 + 0.6 * 2.5 + 0.8, 9);
    expect(y).toBeCloseTo(30 + 0.8 * 2.5 - 0.6, 9);
    expect(quads[0].corners[0][2]).toBeCloseTo(x + y + 0.05, 9);
    // 長さ 10m の壁は 3 個で、1/3 区間の中央
    const [x2, y2] = center(quads[1]);
    expect(x2).toBeCloseTo(23 - 0.8 * (10 / 6) + 0.6, 9);
    expect(y2).toBeCloseTo(34 + 0.6 * (10 / 6) + 0.8, 9);
  });

  it('頂点が 2 つ以下の足元には光だまりを置かず、重なった頂点の辺は飛ばす', () => {
    expect(windowSpillPools(square.slice(0, 2), () => 0)).toEqual([]);
    const doubled = [square[0], square[0], ...square.slice(1)];
    expect(windowSpillPools(doubled, () => 0)).toEqual(windowSpillPools(square, () => 0));
  });

  it('色は窓の灯りの色 × 0.26 で、街灯より暗い', () => {
    const q = windowSpillPools(square, () => 0)[0];
    expect(WINDOW_SPILL_GAIN).toBeCloseTo(0.26, 12);
    for (let i = 0; i < 3; i++) {
      expect(q.rgb[i]).toBeCloseTo(WINDOW_GLOW_RGB[i] * WINDOW_SPILL_GAIN, 9);
      expect(q.rgb[i]).toBeLessThan(STREET_LIGHT_POOL_RGB[i]);
    }
  });
});

describe('店舗の 1 階の明かり（§10.11。壁に沿った四角形）', () => {
  /**
   * 四角形の点を壁の座標（沿う向き・外向き）にする
   * @param q 板
   * @param x 壁の線上の中心 X
   * @param y 壁の線上の中心 Y
   * @param angle 壁の外向きの向き
   * @returns 各隅の [沿う向き, 外向き, 強さ]
   */
  function local(q: GlowQuad, x: number, y: number, angle: number): Array<[number, number, number]> {
    const ox = Math.cos(angle);
    const oy = Math.sin(angle);
    return q.corners.map((c, k) => [
      (c[0] - x) * -oy + (c[1] - y) * ox,
      (c[0] - x) * ox + (c[1] - y) * oy,
      q.cornerScale?.[k] ?? 1,
    ]);
  }

  /**
   * 隅の期待する強さ（外側の縁と両端は 0、壁際の内側は 1）
   * @param a 壁に沿った位置
   * @param o 壁からの距離
   * @param half 幅の半分
   * @returns 強さ
   */
  function expectedScale(a: number, o: number, half: number): number {
    return o > 1 || Math.abs(Math.abs(a) - half) < 1e-9 ? 0 : 1;
  }

  it('壁に沿った幅 × 外への奥行きの四角形を 3 枚（両端は 0.8m で 0）。壁際 1・外側の縁 0', () => {
    expect(SHOP_FRONT_END_FADE).toBeCloseTo(0.8, 12);
    expect(SHOP_FRONT_WALL_GAP).toBeCloseTo(0.05, 12);
    const angle = 0.6;
    const quads = shopFrontQuads(3, 4, angle, 6, 2.5, 1);
    expect(quads).toHaveLength(3);
    const all = quads.flatMap((q) => local(q, 3, 4, angle));
    const along = all.map((p) => p[0]);
    const out = all.map((p) => p[1]);
    expect(Math.min(...along)).toBeCloseTo(-3, 9);
    expect(Math.max(...along)).toBeCloseTo(3, 9);
    expect(Math.min(...out)).toBeCloseTo(SHOP_FRONT_WALL_GAP, 9);
    expect(Math.max(...out)).toBeCloseTo(SHOP_FRONT_WALL_GAP + 2.5, 9);
    // 外側の縁と両端は 0、壁際の内側は 1
    for (const [a, o, k] of all) expect(k).toBe(expectedScale(a, o, 3));
    for (const q of quads) {
      expect(q.pool).toBe(false);
      expect(q.group).toBe('shop');
      expect(q.rgb).toEqual(SHOP_FRONT_RGB);
      for (const c of q.corners) expect(c[2]).toBeCloseTo(1.05, 9);
    }
    // 幅が狭いと両端の幅は幅の 1/4
    const narrow = shopFrontQuads(0, 0, 0, 2, 2, 0).flatMap((q) => local(q, 0, 0, 0).map((p) => p[0]));
    expect(narrow.some((a) => Math.abs(a - 0.5) < 1e-9)).toBe(true);
  });

  it('日除けの下（幅 = 日除け、奥行き = 張り出し + 1.2m）と、入口の前（幅 = 扉 + 1.2m、奥行き 2.2m）', () => {
    expect(SHOP_FRONT_SPILL).toBeCloseTo(1.2, 12);
    expect(SHOP_ENTRANCE_DEPTH).toBeCloseTo(2.2, 12);
    const aw = awningShopLight({ x: 0, y: 0, angle: 0, width: 5, depth: 1.3, groundZ: 2 });
    const awPts = aw.flatMap((q) => local(q, 0, 0, 0));
    expect(Math.max(...awPts.map((p) => p[0]))).toBeCloseTo(2.5, 9);
    expect(Math.max(...awPts.map((p) => p[1]))).toBeCloseTo(SHOP_FRONT_WALL_GAP + 1.3 + SHOP_FRONT_SPILL, 9);
    const en = entranceShopLight({ x: 0, y: 0, angle: 0, width: 1.8 }, 0);
    const enPts = en.flatMap((q) => local(q, 0, 0, 0));
    expect(Math.max(...enPts.map((p) => p[0]))).toBeCloseTo((1.8 + SHOP_FRONT_SPILL) / 2, 9);
    expect(Math.max(...enPts.map((p) => p[1]))).toBeCloseTo(SHOP_FRONT_WALL_GAP + SHOP_ENTRANCE_DEPTH, 9);
  });

  it('こぼれ光より強い暖色', () => {
    const spill = windowSpillPools(
      [
        [0, 0],
        [4, 0],
        [4, 4],
        [0, 4],
      ],
      () => 1,
    )[0];
    for (let i = 0; i < 3; i++) expect(SHOP_FRONT_RGB[i]).toBeGreaterThan(spill.rgb[i]);
    expect(SHOP_FRONT_RGB[0]).toBeGreaterThan(SHOP_FRONT_RGB[2]);
  });
});

describe('信号機の灯りの光（§10.12）', () => {
  it('距離の 2 乗で減る円（中心 1・縁 0）', () => {
    expect(SIGNAL_VEHICLE_GLOW_RADIUS).toBe(5);
    expect(SIGNAL_VEHICLE_GLOW_REACH).toBe(1);
    expect(SIGNAL_PED_GLOW_RADIUS).toBeCloseTo(2.5, 12);
    expect(SIGNAL_PED_GLOW_REACH).toBeCloseTo(0.5, 12);
    expect(SIGNAL_GLOW_GAIN).toBeCloseTo(0.55, 12);
    expect(signalGlowFalloff(0.5, 0.5)).toBeCloseTo(1, 9);
    expect(signalGlowFalloff(0.6, 0.5)).toBeGreaterThan(signalGlowFalloff(0.7, 0.5));
    expect(signalGlowFalloff(0.6, 0.5)).toBeCloseTo(signalGlowFalloff(0.5, 0.4), 9);
    expect(signalGlowFalloff(1, 0.5)).toBe(0);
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
