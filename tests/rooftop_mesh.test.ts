import { describe, expect, it } from 'vitest';
import type { ProceduralBuildingDescriptor } from '../domain/placement/proceduralStructures';
import { roofTopZ } from '../domain/placement/roofRings';
import {
  AVIATION_LIGHT_MIN_HEIGHT,
  aviationLightPositions,
  buildRooftopTriangles,
  clipConvex,
  emitItemShadow,
  emitParapetShadows,
  emitParapets,
  emitRoofJoints,
  emitRooftopItem,
  HELIPAD_COLORS,
  newRoofTriangles,
  PARAPET_CAP_HEX,
  PARAPET_HEIGHT,
  PARAPET_THICKNESS,
  ROOFTOP_TRIANGLE_BUDGET,
  type RoofTriangles,
  rooftopItemTriangleCount,
} from '../domain/placement/rooftopMesh';
import {
  insideDistance,
  pickRoofSurface,
  planRooftop,
  ROOF_SURFACE_COLORS,
  type RooftopItem,
  type RooftopPlan,
  signedArea,
} from '../domain/placement/rooftopPlan';
import { srgbHexToLinear } from '../domain/road/roadMarkings';

type Vec2 = [number, number];

/**
 * 試験用の箱ビル
 * @param over 上書き
 * @returns 建物記述子
 */
function building(over: Partial<ProceduralBuildingDescriptor> = {}): ProceduralBuildingDescriptor {
  const x = over.x ?? 100;
  const y = over.y ?? 100;
  const w = over.w ?? 30;
  const d = over.d ?? 20;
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
    layers: [
      { role: 'ground', moduleId: 'ground_shop', zBottom: 0, height: 4, repeatY: 1, insetMeters: 0 },
      { role: 'mid', moduleId: 'mid_office', zBottom: 4, height: 32, repeatY: 10, insetMeters: 0.1 },
      { role: 'crown', moduleId: 'crown_parapet', zBottom: 36, height: 1.2, repeatY: 1, insetMeters: 0.15 },
    ],
    collisionParts: [{ x, y, w, d }],
    ...over,
  };
}

/** 屋上 1 面だけの配置（30×20m、標高 10m） */
const PLAN: RooftopPlan = {
  rings: [
    [
      [0, 0],
      [30, 0],
      [30, 20],
      [0, 20],
    ],
  ],
  z: 10,
  surface: 'concrete',
  surfaceColorHex: ROOF_SURFACE_COLORS.concrete,
  roofColorHex: 0x64748b,
  wallColorHex: 0x94a3b8,
  items: [],
};

/**
 * 三角形の頂点（[x, 高さ, y]）を平面の点と高さに分ける
 * @param t 三角形
 * @returns 頂点の列
 */
function vertices(t: RoofTriangles): Array<{ p: Vec2; h: number }> {
  const out: Array<{ p: Vec2; h: number }> = [];
  for (let i = 0; i < t.positions.length; i += 3)
    out.push({ p: [t.positions[i], t.positions[i + 2]], h: t.positions[i + 1] });
  return out;
}

/**
 * 三角形の平面の面積の合計
 * @param t 三角形
 * @returns 面積
 */
function planArea(t: RoofTriangles): number {
  let a = 0;
  const v = t.positions;
  for (let i = 0; i < v.length; i += 9) {
    a += Math.abs((v[i + 3] - v[i]) * (v[i + 8] - v[i + 2]) - (v[i + 6] - v[i]) * (v[i + 5] - v[i + 2])) / 2;
  }
  return a;
}

/**
 * 防水面の色に k を掛けた線形色
 * @param k 係数
 * @param surface 防水面
 * @returns 色
 */
function surfaceTimes(k: number, surface: RooftopPlan['surface'] = 'concrete'): number[] {
  return srgbHexToLinear(ROOF_SURFACE_COLORS[surface]).map((c) => Math.min(1, c * k));
}

/**
 * 設備
 * @param over 上書き
 * @returns 設備
 */
function item(over: Partial<RooftopItem>): RooftopItem {
  return { kind: 'penthouse', x: 10, y: 10, w: 4, d: 3, z: 10, h: 3.5, ring: 0, ...over };
}

// visual_update_daytime_tokyo_spec §5.1・§5.2・§5.3
describe('clipConvex（凸多角形の切り取り）', () => {
  it('重なる部分だけを残し、多角形の向きに依らない', () => {
    const a: Vec2[] = [
      [0, 0],
      [4, 0],
      [4, 4],
      [0, 4],
    ];
    const b: Vec2[] = [
      [2, 2],
      [6, 2],
      [6, 6],
      [2, 6],
    ];
    expect(Math.abs(signedArea(clipConvex(a, b)))).toBeCloseTo(4, 9);
    expect(Math.abs(signedArea(clipConvex(a, [...b].reverse())))).toBeCloseTo(4, 9);
    expect(
      clipConvex(
        a,
        b.map(([x, y]): Vec2 => [x + 10, y]),
      ),
    ).toHaveLength(0);
  });
});

describe('屋上の防水面（§5.0）', () => {
  it('防水面は明るい灰色が主の 4 種（押さえコンクリート 40%・ウレタン グレー 30% / グリーン 8%・塩ビシート 22%）', () => {
    expect(pickRoofSurface(0)).toBe('concrete');
    expect(pickRoofSurface(0.39)).toBe('concrete');
    expect(pickRoofSurface(0.41)).toBe('urethane_gray');
    expect(pickRoofSurface(0.69)).toBe('urethane_gray');
    expect(pickRoofSurface(0.71)).toBe('urethane_green');
    expect(pickRoofSurface(0.77)).toBe('urethane_green');
    expect(pickRoofSurface(0.79)).toBe('sheet');
    expect(pickRoofSurface(0.9999)).toBe('sheet');
    expect(ROOF_SURFACE_COLORS).toEqual({
      concrete: 0xbdbbb4,
      urethane_gray: 0xa7adb2,
      urethane_green: 0x5f8d80,
      sheet: 0xc9cdcf,
    });
  });

  it('押さえコンクリートだけ 3m ごとの伸縮目地（幅 0.08m）を屋上の中に引く', () => {
    const out = newRoofTriangles();
    emitRoofJoints(PLAN, out);
    // 30×20m: X 方向に 9 本（3, 6, …, 27）、Y 方向に 6 本（3, …, 18）
    expect(planArea(out)).toBeCloseTo(9 * 20 * 0.08 + 6 * 30 * 0.08, 6);
    for (const v of vertices(out)) {
      expect(insideDistance(PLAN.rings[0], v.p)).toBeGreaterThanOrEqual(-1e-9);
      expect(v.h).toBeCloseTo(10.03, 9);
    }
    const none = newRoofTriangles();
    emitRoofJoints({ ...PLAN, surface: 'urethane_gray' }, none);
    expect(none.positions).toHaveLength(0);
  });
});

describe('パラペットの立ち上がり（§5.2）', () => {
  it('高さ 0.6m・厚さ 0.3m の天端を明るい笠木の色で描く（立ち上がりの面は描かない）。1 辺 2 三角形', () => {
    expect([PARAPET_HEIGHT, PARAPET_THICKNESS]).toEqual([0.6, 0.3]);
    const out = newRoofTriangles();
    emitParapets(PLAN, out);
    expect(out.positions.length / 9).toBe(8);
    const cap = srgbHexToLinear(PARAPET_CAP_HEX);
    const vs = vertices(out);
    let capArea = 0;
    for (let t = 0; t < out.colors.length / 3; t++) {
      const c = out.colors.slice(t * 3, t * 3 + 3);
      const tv = vs.slice(t * 3, t * 3 + 3);
      for (const v of tv) {
        expect(insideDistance(PLAN.rings[0], v.p)).toBeGreaterThanOrEqual(-1e-9);
        expect(insideDistance(PLAN.rings[0], v.p)).toBeLessThanOrEqual(0.3 + 1e-9);
        expect(v.h).toBeGreaterThanOrEqual(10 - 1e-9);
        expect(v.h).toBeLessThanOrEqual(10.6 + 1e-9);
      }
      expect(c.every((x, k) => Math.abs(x - cap[k]) < 1e-6)).toBe(true);
      for (const v of tv) expect(v.h).toBeCloseTo(10.6, 9);
      const [a, b, d] = tv.map((v) => v.p);
      capArea += Math.abs((b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1])) / 2;
    }
    expect(capArea).toBeCloseTo(2 * (30 + 20) * 0.3 - 4 * 0.3 * 0.3, 6);
  });

  it('パラペットの影は南・東の辺から北西へ落ち、屋上の中に切り取られ、北・西の辺には無い', () => {
    const out = newRoofTriangles();
    emitParapetShadows(PLAN, out);
    const vs = vertices(out);
    expect(vs.length).toBeGreaterThan(0);
    const reach = 0.6 * 0.55 * Math.SQRT1_2;
    for (const v of vs) {
      expect(insideDistance(PLAN.rings[0], v.p)).toBeGreaterThanOrEqual(-1e-9);
      expect(v.h).toBeCloseTo(10.05, 9);
      const nearSouth = v.p[1] >= 20 - 0.3 - reach - 1e-6;
      const nearEast = v.p[0] >= 30 - 0.3 - reach - 1e-6;
      expect(nearSouth || nearEast).toBe(true);
    }
    const want = surfaceTimes(0.5);
    for (let k = 0; k < 3; k++) expect(out.colors[k]).toBeCloseTo(want[k], 6);
  });
});

describe('設備の影（§5.1）', () => {
  it('影は北西へ高さ × 0.55 伸び、屋上の多角形の中に切り取られ、防水面の色 × 0.5', () => {
    const out = newRoofTriangles();
    const it0 = item({ x: 10, y: 10, w: 4, d: 3, h: 3.5 });
    emitItemShadow(it0, PLAN, out);
    const vs = vertices(out);
    expect(vs.length).toBeGreaterThan(0);
    for (const v of vs) {
      expect(insideDistance(PLAN.rings[0], v.p)).toBeGreaterThanOrEqual(-1e-9);
      expect(v.h).toBeCloseTo(10.05, 9);
    }
    const reach = 3.5 * 0.55 * Math.SQRT1_2;
    expect(Math.min(...vs.map((v) => v.p[0]))).toBeCloseTo(10 - 2 - reach, 6);
    expect(Math.min(...vs.map((v) => v.p[1]))).toBeCloseTo(10 - 1.5 - reach, 6);
    expect(Math.max(...vs.map((v) => v.p[0]))).toBeCloseTo(12, 6);
    expect(
      out.colors
        .slice(0, 3)
        .map((c, k) => c - surfaceTimes(0.5)[k])
        .every((d) => Math.abs(d) < 1e-6),
    ).toBe(true);
  });

  it('屋上の端の設備の影は屋上の外へはみ出さない', () => {
    const out = newRoofTriangles();
    emitItemShadow(item({ x: 2, y: 2, w: 2, d: 2, h: 3.5 }), PLAN, out);
    for (const v of vertices(out)) expect(insideDistance(PLAN.rings[0], v.p)).toBeGreaterThanOrEqual(-1e-9);
  });

  it('塔屋の上の水槽など、屋上面より上に載る設備は影を描かない', () => {
    const out = newRoofTriangles();
    emitItemShadow(item({ kind: 'water_tank', z: 13.5 }), PLAN, out);
    expect(out.positions).toHaveLength(0);
  });

  it('平らな緊急救助用スペースは影を描かず、機械置場の囲いの影は囲いの壁からだけ落ちる（中は影にならない）', () => {
    const pad = newRoofTriangles();
    emitItemShadow(item({ kind: 'helipad', w: 10, d: 10, x: 15, y: 10, h: 0.1, mark: 'R' }), PLAN, pad);
    expect(pad.positions).toHaveLength(0);
    const yard = newRoofTriangles();
    emitItemShadow(item({ kind: 'mech_yard', x: 15, y: 10, w: 12, d: 8, h: 2 }), PLAN, yard);
    expect(yard.positions.length).toBeGreaterThan(0);
    expect(planArea(yard)).toBeLessThan(12 * 8 * 0.5);
  });
});

describe('設備の形（§5.1）', () => {
  it.each([
    ['penthouse', {}],
    ['water_tank', { w: 3, d: 2, h: 2.6 }],
    ['cooling_tower', { w: 2.4, d: 2.4, h: 2.8 }],
    ['ac_row', { w: 6.4, d: 0.76, h: 1.7, units: 5, axis: 'x' as const }],
    ['ac_row', { w: 0.76, d: 3.77, h: 1.7, units: 3, axis: 'y' as const }],
    ['solar_array', { w: 6.6, d: 2.77, h: 0.47, rows: 2, modules: 4 }],
    ['green_roof', { w: 8, d: 6, h: 0.15 }],
    ['billboard', { w: 10, d: 1.8, h: 6, facing: [0, 1] as Vec2, colorHex: 0xef4444 }],
    ['billboard', { w: 1.8, d: 10, h: 6, facing: [-1, 0] as Vec2, colorHex: 0x3b82f6 }],
    ['helipad', { w: 10, d: 10, h: 0.1, mark: 'R' as const }],
    ['helipad', { w: 20, d: 20, h: 0.1, x: 15, mark: 'H' as const }],
    ['mech_yard', { w: 12, d: 8, h: 2 }],
    ['cubicle', { w: 3, d: 1.2, h: 2.2 }],
    ['cubicle', { w: 1.2, d: 3, h: 2.2 }],
  ] as const)('%s は平面の矩形の中・底面から高さ h の間に収まり、三角形数は見積もりどおり', (kind, over) => {
    const it0 = item({ kind, ...over });
    const out = newRoofTriangles();
    emitRooftopItem(it0, PLAN, out);
    expect(out.positions.length / 9).toBe(rooftopItemTriangleCount(it0));
    expect(out.colors).toHaveLength(out.positions.length / 3);
    for (const v of vertices(out)) {
      expect(Math.abs(v.p[0] - it0.x)).toBeLessThanOrEqual(it0.w / 2 + 1e-6);
      expect(Math.abs(v.p[1] - it0.y)).toBeLessThanOrEqual(it0.d / 2 + 1e-6);
      expect(v.h).toBeGreaterThanOrEqual(it0.z - 1e-9);
      expect(v.h).toBeLessThanOrEqual(it0.z + it0.h + 0.05);
    }
  });

  it('塔屋の壁は設備の色（colorHex）、上面は防水面の色', () => {
    const out = newRoofTriangles();
    emitRooftopItem(item({ kind: 'penthouse', colorHex: 0xd2d0c9 }), PLAN, out);
    expect(out.colors.slice(0, 3).map((c, k) => Math.abs(c - srgbHexToLinear(0xd2d0c9)[k]) < 1e-6)).toEqual([
      true,
      true,
      true,
    ]);
    const top = out.colors.slice(out.colors.length - 3);
    expect(top.map((c, k) => Math.abs(c - surfaceTimes(1)[k]) < 1e-6)).toEqual([true, true, true]);
  });

  it('緊急救助用スペースは青緑の面に、オレンジの円と文字（R / H）を描く', () => {
    for (const mark of ['R', 'H'] as const) {
      const out = newRoofTriangles();
      emitRooftopItem(item({ kind: 'helipad', w: 10, d: 10, x: 15, h: 0.1, mark }), PLAN, out);
      const deck = srgbHexToLinear(HELIPAD_COLORS.deck);
      const mk = srgbHexToLinear(HELIPAD_COLORS.mark);
      let deckN = 0;
      let markN = 0;
      for (let t = 0; t < out.colors.length / 3; t++) {
        const c = out.colors.slice(t * 3, t * 3 + 3);
        if (c.every((x, k) => Math.abs(x - deck[k]) < 1e-6)) deckN++;
        if (c.every((x, k) => Math.abs(x - mk[k]) < 1e-6)) markN++;
      }
      expect(deckN).toBe(2);
      expect(markN).toBe(out.colors.length / 3 - 2);
    }
    expect(HELIPAD_COLORS).toEqual({ deck: 0x3fae9b, mark: 0xe06a3c });
  });

  it('太陽光パネルは南（+Y）側が低く北側が高い（南向き）', () => {
    const out = newRoofTriangles();
    emitRooftopItem(item({ kind: 'solar_array', w: 6.6, d: 0.985, h: 0.47, rows: 1, modules: 4 }), PLAN, out);
    const vs = vertices(out);
    const south = vs.filter((v) => v.p[1] > 10.4).map((v) => v.h);
    const north = vs.filter((v) => v.p[1] < 9.6).map((v) => v.h);
    expect(Math.max(...south)).toBeLessThan(Math.min(...north));
  });

  it('広告塔の板は表通り側（facing 側）の端に立ち、鉄骨の控えはその裏', () => {
    const out = newRoofTriangles();
    const it0 = item({ kind: 'billboard', w: 10, d: 1.8, h: 6, facing: [0, 1], colorHex: 0xef4444 });
    emitRooftopItem(it0, PLAN, out);
    const red = srgbHexToLinear(0xef4444);
    const boardYs: number[] = [];
    const vs = vertices(out);
    for (let t = 0; t < out.colors.length / 3; t++) {
      const c = out.colors.slice(t * 3, t * 3 + 3);
      if (c.every((v, k) => Math.abs(v - red[k]) < 1e-6))
        boardYs.push(vs[t * 3].p[1], vs[t * 3 + 1].p[1], vs[t * 3 + 2].p[1]);
    }
    expect(boardYs.length).toBeGreaterThan(0);
    expect(Math.min(...boardYs)).toBeGreaterThanOrEqual(10 + 0.9 - 0.3 - 1e-6);
  });
});

describe('buildRooftopTriangles（チャンクの三角形の上限）', () => {
  it('上限はチャンクあたり Low 2,000 / Medium 6,000 / High 12,000', () => {
    expect(ROOFTOP_TRIANGLE_BUDGET).toEqual({ low: 2000, medium: 6000, high: 12000 });
  });

  it('上限内なら全設備を出し、超えたら平面の小さい設備から間引く（パラペットと大きい設備は残す）', () => {
    const plans = Array.from({ length: 12 }, (_, i) => planRooftop(building({ x: 100 + i * 41 }))).filter(
      (p): p is RooftopPlan => p !== null,
    );
    const all = buildRooftopTriangles(plans, Number.POSITIVE_INFINITY);
    expect(all.droppedItems).toBe(0);
    const total = all.positions.length / 9;
    const budget = Math.floor(total * 0.5);
    const cut = buildRooftopTriangles(plans, budget);
    expect(cut.positions.length / 9).toBeLessThanOrEqual(budget);
    expect(cut.droppedItems).toBeGreaterThan(0);
    // パラペットは必ず残し、機械置場（大きい）は残り、小さい設備が先に消える
    const base = newRoofTriangles();
    for (const p of plans) emitParapets(p, base);
    expect(cut.positions.length).toBeGreaterThan(base.positions.length);
    expect(cut.keptKinds.has('mech_yard')).toBe(true);
  });

  it('機械置場の囲いの中の設備は囲いのすぐ後に残す（囲いより小さく外の設備より小さくても先）', () => {
    const yard = item({ kind: 'mech_yard', x: 8, y: 8, w: 12, d: 8, h: 2 });
    const ac = item({ kind: 'ac_row', x: 8, y: 8, w: 3.77, d: 0.76, h: 1.7, units: 3, axis: 'x', inYard: true });
    const ph = item({ kind: 'penthouse', x: 24, y: 12, w: 6, d: 5 });
    const plan: RooftopPlan = { ...PLAN, items: [ph, yard, ac] };
    /**
     * 設備と影の三角形数
     * @param it 設備
     * @returns 三角形数
     */
    const cost = (it: RooftopItem): number => {
      const t = newRoofTriangles();
      emitItemShadow(it, plan, t);
      emitRooftopItem(it, plan, t);
      return t.positions.length / 9;
    };
    const r = buildRooftopTriangles([plan], cost(yard) + cost(ac), { parapets: false });
    expect([...r.keptKinds].sort()).toEqual(['ac_row', 'mech_yard']);
    expect(r.droppedItems).toBe(1);
  });

  it('Low（parapets: false）はパラペット・目地を描かず、設備とその影だけ', () => {
    const plans = Array.from({ length: 6 }, (_, i) => planRooftop(building({ x: 100 + i * 41 }))).filter(
      (p): p is RooftopPlan => p !== null,
    );
    const low = buildRooftopTriangles(plans, Number.POSITIVE_INFINITY, { parapets: false });
    const want = newRoofTriangles();
    for (const p of plans) {
      for (const it of p.items) {
        emitItemShadow(it, p, want);
        emitRooftopItem(it, p, want);
      }
    }
    expect(low.positions).toHaveLength(want.positions.length);
    const full = buildRooftopTriangles(plans, Number.POSITIVE_INFINITY);
    expect(full.positions.length).toBeGreaterThan(low.positions.length);
  });
});

describe('航空障害灯の位置（§5.3）', () => {
  it('高さ 45m 以上の建物の屋上の 4 隅（屋上面の 0.3m 上）', () => {
    const b = building({ w: 30, d: 20 });
    const top = roofTopZ(b);
    expect(top - b.baseZ).toBeLessThan(AVIATION_LIGHT_MIN_HEIGHT);
    expect(aviationLightPositions(b)).toHaveLength(0);
    const tall = building({
      layers: [
        { role: 'ground', moduleId: 'ground_shop', zBottom: 0, height: 4, repeatY: 1, insetMeters: 0 },
        { role: 'mid', moduleId: 'mid_office', zBottom: 4, height: 41.6, repeatY: 13, insetMeters: 0.1 },
        { role: 'crown', moduleId: 'crown_parapet', zBottom: 45.6, height: 1.2, repeatY: 1, insetMeters: 0.15 },
      ],
    });
    const lights = aviationLightPositions(tall);
    expect(lights).toHaveLength(4);
    const z = roofTopZ(tall) + 0.3;
    for (const [x, h, y] of lights) {
      expect(h).toBeCloseTo(z, 9);
      expect(Math.abs(Math.abs(x - 100) - (30 - 0.3) / 2)).toBeLessThan(1e-6);
      expect(Math.abs(Math.abs(y - 100) - (20 - 0.3) / 2)).toBeLessThan(1e-6);
    }
    const crown = aviationLightPositions({ ...tall, roofShape: 'stepped_crown', roofHeight: 2.2 });
    expect(crown).toHaveLength(5);
    expect(crown[4]).toEqual([100, roofTopZ(tall) + 2.2 + 2.5, 100]);
  });
});
