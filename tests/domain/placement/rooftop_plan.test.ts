import { describe, expect, it } from 'vitest';
import { signedArea } from '../../../src/domain/math/bounds';
import {
  buildProceduralEnvironment,
  type ProceduralBuildingDescriptor,
  type ProceduralBuildingLayer,
} from '../../../src/domain/placement/proceduralStructures';
import { buildingFloors, roofTopRings, roofTopZ } from '../../../src/domain/placement/roofRings';
import {
  acUnitCount,
  CUBICLE_D,
  CUBICLE_H,
  CUBICLE_W,
  cubicleCount,
  facingVector,
  HELIPAD_LANDING_SIDE,
  HELIPAD_RESCUE_SIDE,
  insideDistance,
  MECH_YARD_FENCE_HEIGHT,
  PENTHOUSE_HEIGHT,
  PENTHOUSE_LIGHT_HEX,
  pickRoofSurface,
  planRooftop,
  ROOF_EDGE_MARGIN,
  ROOF_SURFACE_COLORS,
  type RooftopItem,
  type RooftopPlan,
  roofFinishOf,
} from '../../../src/domain/placement/rooftopPlan';
import { readTestMapProject } from '../../helpers/map/testMaps';

type Vec2 = [number, number];

/**
 * sRGB の色の明るさ（成分の和）
 * @param hex 色
 * @returns 明るさ
 */
function luminance(hex: number): number {
  return ((hex >> 16) & 255) + ((hex >> 8) & 255) + (hex & 255);
}

/**
 * 階数 floors の層
 * @param floors 階数（1 階 + 中層）
 * @param crownInset 最上層のインセット
 * @returns 層の列
 */
function layers(floors: number, crownInset = 0.15): ProceduralBuildingLayer[] {
  const mid = floors - 1;
  return [
    { role: 'ground', moduleId: 'ground_shop', zBottom: 0, height: 4, repeatY: 1, insetMeters: 0 },
    { role: 'mid', moduleId: 'mid_office', zBottom: 4, height: mid * 3.2, repeatY: mid, insetMeters: 0.1 },
    {
      role: 'crown',
      moduleId: 'crown_parapet',
      zBottom: 4 + mid * 3.2,
      height: 1.2,
      repeatY: 1,
      insetMeters: crownInset,
    },
  ];
}

/**
 * 試験用の箱ビル
 * @param over 上書き
 * @returns 建物記述子
 */
function building(
  over: Partial<ProceduralBuildingDescriptor> & { floors?: number } = {},
): ProceduralBuildingDescriptor {
  const { floors = 8, ...rest } = over;
  const x = rest.x ?? 100;
  const y = rest.y ?? 100;
  const w = rest.w ?? 30;
  const d = rest.d ?? 20;
  return {
    kind: 'office_building',
    footprintShape: 'box',
    cx: 0,
    cy: 0,
    bx: 0,
    by: 0,
    x,
    y,
    w,
    d,
    baseZ: 0,
    facingRad: 0,
    colorHex: 0x94a3b8,
    roofShape: 'flat_parapet',
    roofHeight: 0.4,
    roofColorHex: 0x64748b,
    layers: layers(floors),
    collisionParts: [{ x, y, w, d }],
    ...rest,
  };
}

/**
 * 設備の平面の 4 隅
 * @param it 設備
 * @returns 4 隅
 */
function corners(it: RooftopItem): Vec2[] {
  return [
    [it.x - it.w / 2, it.y - it.d / 2],
    [it.x + it.w / 2, it.y - it.d / 2],
    [it.x + it.w / 2, it.y + it.d / 2],
    [it.x - it.w / 2, it.y + it.d / 2],
  ];
}

/**
 * 屋上に直接置いた設備が、屋上の外周から 0.6m 以上内側にあり、互いに 0.6m 以上離れていること
 * @param plan 配置
 */
function expectWellPlaced(plan: RooftopPlan): void {
  const onRoof = plan.items.filter((it) => Math.abs(it.z - plan.z) < 1e-9);
  for (const it of onRoof) {
    for (const c of corners(it))
      expect(insideDistance(plan.rings[it.ring], c)).toBeGreaterThanOrEqual(ROOF_EDGE_MARGIN - 1e-6);
  }
  for (let i = 0; i < onRoof.length; i++) {
    for (let j = i + 1; j < onRoof.length; j++) {
      const a = onRoof[i];
      const b = onRoof[j];
      if (a.ring !== b.ring || insideYard(a, b) || insideYard(b, a)) continue;
      const gapX = Math.abs(a.x - b.x) - (a.w + b.w) / 2;
      const gapY = Math.abs(a.y - b.y) - (a.d + b.d) / 2;
      expect(Math.max(gapX, gapY)).toBeGreaterThanOrEqual(0.6 - 1e-6);
    }
  }
}

/**
 * inner が機械置場 yard の囲いの中（囲いから 0.6m 以上内側）にあるか
 * @param yard 機械置場
 * @param inner 設備
 * @returns 囲いの中なら真
 */
function insideYard(yard: RooftopItem, inner: RooftopItem): boolean {
  if (yard.kind !== 'mech_yard') return false;
  return (
    Math.abs(inner.x - yard.x) + inner.w / 2 <= yard.w / 2 - 0.6 + 1e-6 &&
    Math.abs(inner.y - yard.y) + inner.d / 2 <= yard.d / 2 - 0.6 + 1e-6
  );
}

/**
 * 種類ごとの設備
 * @param plan 配置
 * @param kind 種類
 * @returns 設備の列
 */
function itemsOf(plan: RooftopPlan | null, kind: RooftopItem['kind']): RooftopItem[] {
  return plan?.items.filter((it) => it.kind === kind) ?? [];
}

/**
 * x をずらした建物の配置を n 棟分
 * @param n 棟数
 * @param over 上書き
 * @param biome バイオーム
 * @returns 配置の列
 */
function many(
  n: number,
  over: Partial<ProceduralBuildingDescriptor> & { floors?: number },
  biome?: string,
): RooftopPlan[] {
  return Array.from({ length: n }, (_, i) => planRooftop(building({ ...over, x: 100 + i * 37.3 }), { biome })).filter(
    (p): p is RooftopPlan => p !== null,
  );
}

// visual_update_daytime_tokyo_spec §5.0・§5.1
describe('屋上面（roofRings）', () => {
  it('屋上面は最上層の上端の高さで、最上層の平面（インセット後）と一致する', () => {
    const b = building();
    const top = b.layers[2];
    expect(roofTopZ(b)).toBeCloseTo(top.zBottom + top.height, 9);
    const [ring] = roofTopRings(b);
    expect(Math.abs(signedArea(ring))).toBeCloseTo((30 - 0.3) * (20 - 0.3), 6);
  });

  it('L/T/Z 形は構成矩形ごとに屋上の多角形を持ち、階数は ground・lower・mid の合計', () => {
    const b = building({
      footprintShape: 'tetromino_l',
      collisionParts: [
        { x: 90, y: 100, w: 10, d: 20 },
        { x: 105, y: 105, w: 20, d: 10 },
      ],
    });
    expect(roofTopRings(b)).toHaveLength(2);
    expect(buildingFloors(b)).toBe(8);
  });
});

describe('planRooftop（屋上設備の配置）', () => {
  it('陸屋根でなければ配置しない', () => {
    expect(planRooftop(building({ roofShape: 'gable' }))).toBeNull();
    expect(planRooftop(building({ roofShape: 'hip' }))).toBeNull();
  });

  it('同じ建物なら毎回同じ配置（決定論）', () => {
    expect(planRooftop(building())).toEqual(planRooftop(building()));
  });

  it('設備は屋上の外周から 0.6m 以上内側に、互いに 0.6m 以上離して置く', () => {
    for (const plan of many(40, { floors: 12, w: 36, d: 28, kind: 'commercial_building' }, 'shibuya_neon')) {
      expectWellPlaced(plan);
    }
  });

  it('塔屋は 4 階以上の flat_parapet に 1 つ、高さ 3.5m・屋上面積の 8〜15%（短辺 3m 以上）', () => {
    const plans = many(20, { floors: 6 });
    for (const plan of plans) {
      const ph = itemsOf(plan, 'penthouse');
      expect(ph.length).toBeLessThanOrEqual(1);
      if (ph.length === 0) continue;
      expect(ph[0].h).toBe(PENTHOUSE_HEIGHT);
      expect(Math.min(ph[0].w, ph[0].d)).toBeGreaterThanOrEqual(3 - 1e-9);
      const ratio = (ph[0].w * ph[0].d) / Math.abs(signedArea(plan.rings[0]));
      expect(ratio).toBeGreaterThanOrEqual(0.08 - 1e-9);
      expect(ratio).toBeLessThanOrEqual(0.15 + 1e-9);
    }
    expect(plans.filter((p) => itemsOf(p, 'penthouse').length === 1).length).toBeGreaterThan(15);
    expect(many(10, { floors: 3 }).flatMap((p) => itemsOf(p, 'penthouse'))).toHaveLength(0);
    expect(many(10, { floors: 8, roofShape: 'stepped_crown' }).flatMap((p) => itemsOf(p, 'penthouse'))).toHaveLength(0);
  });

  it('高置水槽は 4〜9 階の建物だけ、FRP パネル 1m 角の 2×2 / 3×2、塔屋に載れば塔屋の上', () => {
    const tanks = many(40, { floors: 6 }).flatMap((p) => itemsOf(p, 'water_tank').map((t) => ({ t, p })));
    expect(tanks.length).toBeGreaterThan(5);
    for (const { t, p } of tanks) {
      expect([2, 3]).toContain(t.w);
      expect(t.d).toBe(2);
      const ph = itemsOf(p, 'penthouse')[0];
      if (ph && t.z > p.z) expect(t.z).toBeCloseTo(p.z + ph.h, 9);
    }
    expect(tanks.some(({ t, p }) => t.z > p.z)).toBe(true);
    expect(many(20, { floors: 12 }).flatMap((p) => itemsOf(p, 'water_tank'))).toHaveLength(0);
  });

  it('冷却塔は 10 階以上の事務所・商業だけ、2.4m 角、延床 5,000m² 超は 2 基', () => {
    const tall = many(10, { floors: 12, w: 36, d: 28 });
    expect(tall.every((p) => itemsOf(p, 'cooling_tower').length === 2)).toBe(true);
    for (const ct of tall.flatMap((p) => itemsOf(p, 'cooling_tower'))) {
      expect(ct.w).toBeCloseTo(2.4, 9);
      expect(ct.d).toBeCloseTo(2.4, 9);
    }
    expect(many(10, { floors: 9 }).flatMap((p) => itemsOf(p, 'cooling_tower'))).toHaveLength(0);
    expect(many(10, { floors: 12, kind: 'mansion_building' }).flatMap((p) => itemsOf(p, 'cooling_tower'))).toHaveLength(
      0,
    );
  });

  it('室外機は延床 200m² に 1 台（2〜48 台）、マンションは 1〜2 台。1 列 8 台まで、1 台 1.24×0.76m を 0.05m 間隔で並べる', () => {
    /**
     * 固定の乱数
     * @returns 0.4
     */
    function rand(): number {
      return 0.4;
    }
    const office = building({ floors: 5, w: 30, d: 20 });
    expect(acUnitCount({ b: office, floors: 5, roofArea: 600 }, rand)).toBe(15);
    expect(acUnitCount({ b: office, floors: 1, roofArea: 100 }, rand)).toBe(2);
    expect(acUnitCount({ b: office, floors: 30, roofArea: 2000 }, rand)).toBe(48);
    expect(acUnitCount({ b: building({ kind: 'mansion_building' }), floors: 10, roofArea: 600 }, rand)).toBe(1);
    for (const row of many(20, { floors: 8 }).flatMap((p) => itemsOf(p, 'ac_row'))) {
      const units = row.units ?? 0;
      expect(units).toBeGreaterThanOrEqual(1);
      expect(units).toBeLessThanOrEqual(8);
      const len = units * 1.24 + (units - 1) * 0.05;
      expect(row.axis === 'x' ? row.w : row.d).toBeCloseTo(len, 9);
      expect(row.axis === 'x' ? row.d : row.w).toBeCloseTo(0.76, 9);
    }
  });

  it('広告塔は渋谷・秋葉原・新宿の 4 階以上の商業ビルだけ、表通り側の縁から 1m 内側で表通りを向く', () => {
    const commercial = { floors: 6, kind: 'commercial_building' as const, facingRad: 0 };
    const boards = many(60, commercial, 'shibuya_neon').flatMap((p) => itemsOf(p, 'billboard').map((t) => ({ t, p })));
    expect(boards.length).toBeGreaterThan(8);
    expect(boards.length).toBeLessThan(40);
    for (const { t, p } of boards) {
      expect(t.facing).toEqual([1, 0]);
      // 板の表（+X 側）が屋上の +X 端から 1m 内側
      const maxX = Math.max(...p.rings[t.ring].map((q) => q[0]));
      expect(maxX - (t.x + t.w / 2)).toBeCloseTo(1, 6);
      expect(t.d).toBeLessThanOrEqual(12 + 1e-9);
    }
    expect(many(30, commercial, 'imperial_moat').flatMap((p) => itemsOf(p, 'billboard'))).toHaveLength(0);
    expect(
      many(30, { ...commercial, kind: 'office_building' }, 'shinjuku_west').flatMap((p) => itemsOf(p, 'billboard')),
    ).toHaveLength(0);
  });

  it('太陽光パネルは事務所・商業の一部に、1 枚 1.65×1.0m を 10° 傾けた列で置く', () => {
    const arrays = many(60, { floors: 6 }).flatMap((p) => itemsOf(p, 'solar_array'));
    expect(arrays.length).toBeGreaterThan(5);
    for (const a of arrays) {
      expect(a.w).toBeCloseTo((a.modules ?? 0) * 1.65, 9);
      const rows = a.rows ?? 0;
      expect(a.d).toBeCloseTo(rows * Math.cos((10 * Math.PI) / 180) + (rows - 1) * 0.8, 9);
    }
    expect(many(30, { floors: 6, kind: 'mansion_building' }).flatMap((p) => itemsOf(p, 'solar_array'))).toHaveLength(0);
  });

  it('屋上緑化は屋上面積 200m² 以上の商業の一部だけ', () => {
    expect(
      many(60, { floors: 6, kind: 'commercial_building' }).flatMap((p) => itemsOf(p, 'green_roof')).length,
    ).toBeGreaterThan(3);
    expect(
      many(30, { floors: 6, kind: 'commercial_building', w: 12, d: 12 }).flatMap((p) => itemsOf(p, 'green_roof')),
    ).toHaveLength(0);
    expect(many(30, { floors: 6 }).flatMap((p) => itemsOf(p, 'green_roof'))).toHaveLength(0);
  });

  it('stepped_crown は頂部の箱（屋上の 55% 角）の範囲に設備を置かない', () => {
    let placed = 0;
    for (let i = 0; i < 20; i++) {
      const b = building({ floors: 12, roofShape: 'stepped_crown', x: 100 + i * 37.3 });
      for (const it of planRooftop(b)?.items ?? []) {
        placed++;
        const sepX = Math.abs(it.x - b.x) - (it.w + b.w * 0.55) / 2;
        const sepY = Math.abs(it.y - b.y) - (it.d + b.d * 0.55) / 2;
        expect(Math.max(sepX, sepY)).toBeGreaterThan(0);
      }
    }
    expect(placed).toBeGreaterThan(0);
  });

  it('実マップ（渋谷）: 全陸屋根で設備が屋上に収まり、各種類の設備が現れる', () => {
    const project = readTestMapProject('shibuya');
    const env = buildProceduralEnvironment(project);
    const counts = new Map<string, number>();
    for (const b of env.buildings) {
      const plan = planRooftop(b, { biome: 'shibuya_neon' });
      if (!plan) continue;
      expectWellPlaced(plan);
      for (const it of plan.items) counts.set(it.kind, (counts.get(it.kind) ?? 0) + 1);
    }
    for (const kind of [
      'penthouse',
      'water_tank',
      'cooling_tower',
      'ac_row',
      'solar_array',
      'green_roof',
      'billboard',
      'helipad',
      'mech_yard',
      'cubicle',
    ]) {
      expect(counts.get(kind) ?? 0).toBeGreaterThan(0);
    }
  }, 120_000);
});

/**
 * 高さ height [m] の建物（1 階 4m + 中層 3.2m ずつ + 最上層 1.2m に近い階数）
 * @param height 地面から屋上面までのおよその高さ
 * @param over 上書き
 * @returns 建物記述子の上書き
 */
function tallOver(
  height: number,
  over: Partial<ProceduralBuildingDescriptor> = {},
): Partial<ProceduralBuildingDescriptor> & { floors: number } {
  return { floors: 1 + Math.ceil((height - 5.2) / 3.2), ...over };
}

// visual_update_daytime_tokyo_spec §5.4（実写との比較で足した設備）
describe('planRooftop（実写との比較で足した設備）', () => {
  it('防水面の種類と明度は建物ごとに決まり（× 0.92〜1.06）、配置の結果に含まれる', () => {
    const plans = many(80, { floors: 6 });
    for (const p of plans) {
      const base = ROOF_SURFACE_COLORS[p.surface];
      const k = luminance(p.surfaceColorHex) / luminance(base);
      expect(k).toBeGreaterThanOrEqual(0.9);
      expect(k).toBeLessThanOrEqual(1.08);
    }
    const b = building({ x: 321 });
    const plan = planRooftop(b);
    expect(plan?.surface).toBe(roofFinishOf(b).surface);
    expect(plan?.surfaceColorHex).toBe(roofFinishOf(b).colorHex);
    expect(new Set(plans.map((p) => p.surfaceColorHex)).size).toBeGreaterThan(20);
  });

  it('塔屋の壁は 70% が明るいコンクリート、30% が建物の壁の色', () => {
    const ph = many(120, { floors: 6 }).flatMap((p) => itemsOf(p, 'penthouse'));
    const light = ph.filter((it) => it.colorHex === PENTHOUSE_LIGHT_HEX).length;
    const wall = ph.filter((it) => it.colorHex === 0x94a3b8).length;
    expect(light + wall).toBe(ph.length);
    expect(light / ph.length).toBeGreaterThan(0.55);
    expect(light / ph.length).toBeLessThan(0.85);
  });

  it('緊急救助用スペース（R・10m 角）は高さ 31m 以上の事務所・商業の約半数、31m 未満には無い', () => {
    const plans = many(60, tallOver(36, { w: 30, d: 24 }));
    const pads = plans.flatMap((p) => itemsOf(p, 'helipad'));
    expect(pads.length).toBeGreaterThan(18);
    expect(pads.length).toBeLessThan(42);
    for (const pad of pads) {
      expect(pad.mark).toBe('R');
      expect(pad.w).toBeCloseTo(HELIPAD_RESCUE_SIDE, 9);
      expect(pad.d).toBeCloseTo(HELIPAD_RESCUE_SIDE, 9);
    }
    expect(HELIPAD_RESCUE_SIDE).toBe(10);
    expect(many(30, tallOver(28, { w: 30, d: 24 })).flatMap((p) => itemsOf(p, 'helipad'))).toHaveLength(0);
    expect(
      many(30, tallOver(36, { w: 30, d: 24, kind: 'mansion_building' })).flatMap((p) => itemsOf(p, 'helipad')),
    ).toHaveLength(0);
  });

  it('緊急離着陸場（H・20m 角）は高さ 45m 以上で 20m 角が収まる屋上に、収まらなければ R', () => {
    const big = many(20, tallOver(50, { w: 40, d: 32 })).flatMap((p) => itemsOf(p, 'helipad'));
    expect(big.length).toBeGreaterThan(14);
    expect(big.filter((p) => p.mark === 'H').length).toBeGreaterThan(10);
    for (const pad of big.filter((p) => p.mark === 'H')) expect(pad.w).toBeCloseTo(HELIPAD_LANDING_SIDE, 9);
    expect(HELIPAD_LANDING_SIDE).toBe(20);
    const small = many(20, tallOver(50, { w: 18, d: 16 })).flatMap((p) => itemsOf(p, 'helipad'));
    expect(small.every((p) => p.mark === 'R')).toBe(true);
  });

  it('機械置場: 屋上 400m² 以上の事務所・商業に囲い（高さ 2.0m）、冷却塔とキュービクルは囲いの中', () => {
    const plans = many(20, { floors: 12, w: 36, d: 28 });
    let inside = 0;
    for (const p of plans) {
      const yards = itemsOf(p, 'mech_yard');
      expect(yards.length).toBeLessThanOrEqual(1);
      if (yards.length === 0) continue;
      const yard = yards[0];
      expect(yard.h).toBeCloseTo(MECH_YARD_FENCE_HEIGHT, 9);
      const ratio = (yard.w * yard.d) / Math.abs(signedArea(p.rings[yard.ring]));
      expect(ratio).toBeLessThanOrEqual(0.45 + 1e-9);
      for (const it of [...itemsOf(p, 'cooling_tower'), ...itemsOf(p, 'cubicle')]) if (insideYard(yard, it)) inside++;
      expect(itemsOf(p, 'ac_row').some((it) => insideYard(yard, it))).toBe(true);
    }
    expect(plans.filter((p) => itemsOf(p, 'mech_yard').length === 1).length).toBeGreaterThan(14);
    expect(inside).toBeGreaterThan(30);
    expect(many(20, { floors: 12, w: 18, d: 16 }).flatMap((p) => itemsOf(p, 'mech_yard'))).toHaveLength(0);
    expect(
      many(20, { floors: 12, w: 36, d: 28, kind: 'mansion_building' }).flatMap((p) => itemsOf(p, 'mech_yard')),
    ).toHaveLength(0);
  });

  it('キュービクル（3.0×1.2×2.2m）は 5 階以上の事務所・商業で延床 2,000m² 以上に 1 基、6,000m² 超は 2 基', () => {
    expect(cubicleCount({ b: building(), floors: 6, roofArea: 300 })).toBe(0);
    expect(cubicleCount({ b: building(), floors: 6, roofArea: 400 })).toBe(1);
    expect(cubicleCount({ b: building(), floors: 12, roofArea: 600 })).toBe(2);
    expect(cubicleCount({ b: building(), floors: 4, roofArea: 1000 })).toBe(0);
    expect(cubicleCount({ b: building({ kind: 'mansion_building' }), floors: 12, roofArea: 600 })).toBe(0);
    const cubs = many(20, { floors: 12, w: 36, d: 28 }).flatMap((p) => itemsOf(p, 'cubicle'));
    expect(cubs.length).toBeGreaterThan(20);
    for (const c of cubs) {
      expect([c.w, c.d].sort((a, b) => a - b)).toEqual([CUBICLE_D, CUBICLE_W]);
      expect(c.h).toBeCloseTo(CUBICLE_H, 9);
    }
    expect([CUBICLE_W, CUBICLE_D, CUBICLE_H]).toEqual([3, 1.2, 2.2]);
  });
});

describe('planRooftop の配置の値', () => {
  /**
   * 配置を 1 設備 1 行の文字列にする（中心・寸法・高さは mm まで）
   * @param plan 配置
   * @returns 行の列
   */
  function rowsOf(plan: RooftopPlan): string[] {
    return plan.items.map(({ kind, x, y, w, d, z, h, ring, ...rest }) =>
      [kind, ...[x, y, w, d, z, h].map((v) => Math.round(v * 1000) / 1000), ring, JSON.stringify(rest)].join(' '),
    );
  }

  it.each([
    ['商業の中層', { kind: 'commercial_building', floors: 6, w: 24, d: 18 }],
    ['商業の低層', { kind: 'commercial_building', floors: 3, w: 20, d: 14, facingRad: Math.PI / 2 }],
    ['大きな商業', { kind: 'commercial_building', floors: 9, w: 42, d: 34, facingRad: Math.PI }],
    ['事務所の中層', { kind: 'office_building', floors: 10, w: 26, d: 22 }],
    ['事務所の高層', { kind: 'office_building', floors: 15, w: 48, d: 40 }],
    ['頂部に箱のある事務所', { kind: 'office_building', floors: 12, w: 36, d: 36, roofShape: 'stepped_crown' }],
    ['マンション', { kind: 'mansion_building', floors: 7, w: 28, d: 12 }],
    ['駅', { kind: 'station_complex', floors: 5, w: 70, d: 44 }],
    ['細長い事務所', { kind: 'office_building', floors: 5, w: 6, d: 30 }],
  ] as const)('%s', (_, over) => {
    expect(many(8, over, 'shibuya').map(rowsOf)).toMatchSnapshot();
  });

  it('L 字の棟は、いちばん広い矩形に主な設備を、室外機は矩形ごとに順に置く', () => {
    const collisionParts = [
      { x: 90, y: 100, w: 12, d: 14 },
      { x: 110, y: 100, w: 28, d: 24 },
    ];
    const plan = planRooftop(building({ footprintShape: 'tetromino_l', collisionParts, floors: 9 }));
    expect(plan && rowsOf(plan)).toMatchSnapshot();
  });

  it('室外機の台数は 200m² ごとに 1 台を四捨五入し、2〜48 台に収める', () => {
    /**
     * 事務所の室外機の台数
     * @param roofArea 屋上面積
     * @param floors 階数
     * @returns 台数
     */
    const count = (roofArea: number, floors: number) => acUnitCount({ b: building(), roofArea, floors }, () => 0);
    expect([count(100, 1), count(499, 1), count(500, 1), count(950, 10), count(2000, 10)]).toEqual([2, 2, 3, 48, 48]);
    const b = building({ kind: 'mansion_building' });
    expect([0, 0.49, 0.5, 0.99].map((r) => acUnitCount({ b, roofArea: 9000, floors: 9 }, () => r))).toEqual([
      1, 1, 2, 2,
    ]);
  });

  it('キュービクルの基数は、2,000m² ちょうどから 1 基、6,000m² を超えると 2 基', () => {
    /**
     * 事務所のキュービクルの基数
     * @param roofArea 屋上面積
     * @param floors 階数
     * @returns 基数
     */
    const count = (roofArea: number, floors: number) => cubicleCount({ b: building(), roofArea, floors });
    expect([count(399.9, 5), count(400, 5), count(1200, 5), count(1200.1, 5), count(900, 4)]).toEqual([0, 1, 1, 2, 0]);
  });

  it('正面の向きは近い方の軸に丸め、ちょうど斜めなら X 軸にする', () => {
    const facing = [0.7, 0.9, -0.7, -0.9, Math.PI - 0.7].map((rad) => facingVector(rad).map((v) => v + 0));
    expect(facing).toEqual([
      [1, 0],
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ]);
  });
});

describe('屋上の配置の境目', () => {
  it('防水面は 40%・30%・8%・22% の重みで選ぶ', () => {
    expect([0, 0.39, 0.41, 0.69, 0.71, 0.77, 0.79, 0.99, 1].map(pickRoofSurface)).toEqual([
      'concrete',
      'concrete',
      'urethane_gray',
      'urethane_gray',
      'urethane_green',
      'urethane_green',
      'sheet',
      'sheet',
      'sheet',
    ]);
  });

  it('広告塔の幅は、表通りに沿った屋上の長さから決まる（両側に 1.6m ずつ残し、12m まで）', () => {
    for (const [facingRad, w, d] of [
      [Math.PI / 2, 14, 9],
      [0, 14, 11],
      [Math.PI / 2, 40, 12],
    ]) {
      const over = { kind: 'commercial_building' as const, floors: 4, facingRad, w, d };
      const boards = many(40, over, 'shibuya').flatMap((p) => itemsOf(p, 'billboard').map((t) => ({ t, p })));
      expect(boards.length).toBeGreaterThan(5);
      for (const { t, p } of boards) {
        const axis = facingRad === 0 ? 1 : 0;
        const along = p.rings[t.ring].map((q) => q[axis]);
        const length = Math.max(...along) - Math.min(...along);
        expect(axis === 0 ? t.w : t.d).toBeCloseTo(Math.min(12, length - 3.2), 6);
      }
    }
  });

  it('4 階ちょうどの建物にも塔屋と高置水槽を置く', () => {
    const plans = many(30, { floors: 4 });
    expect(plans.every((p) => itemsOf(p, 'penthouse').length === 1)).toBe(true);
    expect(plans.some((p) => itemsOf(p, 'water_tank').length === 1)).toBe(true);
  });

  it('延床 5,000m² までの冷却塔は 1 基', () => {
    const plans = many(10, { floors: 10, w: 20, d: 20 });
    expect(plans.map((p) => itemsOf(p, 'cooling_tower').length)).toEqual(plans.map(() => 1));
  });

  it('緊急救助用スペースの高さは、建物の足元の地面から測る', () => {
    const over = { floors: 10, w: 36, d: 30 };
    expect(many(20, over).flatMap((p) => itemsOf(p, 'helipad')).length).toBeGreaterThan(0);
    expect(many(20, { ...over, baseZ: 5 }).flatMap((p) => itemsOf(p, 'helipad'))).toHaveLength(0);
  });

  it('駅の塔屋に換気口を並べるのは、幅 9m・奥行き 5m 以上で、上に何も載っていないときだけ', () => {
    const plans = many(80, { kind: 'station_complex', floors: 5, w: 42, d: 28 });
    const seen = new Set<boolean>();
    for (const plan of plans) {
      const [penthouse] = itemsOf(plan, 'penthouse');
      const free = !plan.items.some((i) => i.z > plan.z);
      const large = penthouse.w >= 9 && penthouse.d >= 5;
      expect(penthouse.ventBank ?? false).toBe(large && free);
      if (free) seen.add(large);
    }
    expect(seen).toEqual(new Set([true, false]));
  });

  it('屋上の縁の情報は、建物にあるときだけ渡す', () => {
    const roofEdges = [] as unknown as NonNullable<ProceduralBuildingDescriptor['roofEdges']>;
    expect(planRooftop(building({ roofEdges }))?.edges).toBe(roofEdges);
    expect(planRooftop(building())).not.toHaveProperty('edges');
  });
});
