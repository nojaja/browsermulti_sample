import { describe, expect, it } from 'vitest';
import { signedArea } from '../../../src/domain/math/bounds';
import type { ProceduralBuildingDescriptor } from '../../../src/domain/placement/proceduralStructures';
import { clampToRoofClip, clipConvex, roofClipRect, type RoofClip } from '../../../src/domain/placement/roofClip';
import { roofTopZ } from '../../../src/domain/placement/roofRings';
import {
  AVIATION_LIGHT_MIN_HEIGHT,
  aviationLightPositions,
  buildRooftopTriangles,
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
  ROOFTOP_SHADOW_LIFT,
  ROOFTOP_SHADOW_OPACITY,
  ROOFTOP_TRIANGLE_BUDGET,
  type RoofTriangles,
  type RooftopShadow,
  rooftopItemTriangleCount,
  rooftopShadowVertex,
} from '../../../src/domain/placement/rooftopMesh';
import {
  insideDistance,
  pickRoofSurface,
  planRooftop,
  ROOF_SURFACE_COLORS,
  type RooftopItem,
  type RooftopPlan,
} from '../../../src/domain/placement/rooftopPlan';
import { srgbHexToLinear } from '../../../src/domain/road/roadMarkings';
import { FIXED_SUN, type SunState, sunStateAt } from '../../../src/domain/vfx/sunPath';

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

/** 朝・昼・夕方の太陽と固定の太陽 */
const SUNS: Array<[string, Readonly<SunState>]> = [
  ['固定', FIXED_SUN],
  ['朝 7 時', sunStateAt(7, { ...FIXED_SUN })],
  ['昼 12 時', sunStateAt(12, { ...FIXED_SUN })],
  ['夕方 17 時', sunStateAt(17, { ...FIXED_SUN })],
];

/**
 * 影の柱の全頂点（下端 0・上端 h）を今の太陽でずらし、屋上の矩形へ収めた位置
 * @param shadows 屋上の影
 * @param sun 太陽
 * @returns 位置の列
 */
function shadowPoints(shadows: ReadonlyArray<RooftopShadow>, sun: Readonly<SunState>): Vec2[] {
  const out: Vec2[] = [];
  for (const s of shadows) {
    for (const p of s.poly) for (const h of [0, s.h]) out.push(rooftopShadowVertex(p, h, s.clip, sun));
  }
  return out;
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

  it('パラペットの影は全辺の天端の帯を高さ 0.6m で掃引した柱（屋上面の 0.05m 上）。屋上の矩形はパラペットの厚さだけ内側', () => {
    const out: RooftopShadow[] = [];
    emitParapetShadows(PLAN, out);
    expect(out).toHaveLength(4);
    for (const sh of out) {
      expect(sh.h).toBe(PARAPET_HEIGHT);
      expect(sh.z).toBeCloseTo(10 + ROOFTOP_SHADOW_LIFT, 9);
      expect(sh.poly).toHaveLength(4);
      for (const p of sh.poly) {
        expect(insideDistance(PLAN.rings[0], p)).toBeGreaterThanOrEqual(-1e-9);
        expect(insideDistance(PLAN.rings[0], p)).toBeLessThanOrEqual(PARAPET_THICKNESS + 1e-9);
      }
      expect(sh.clip).toEqual(roofClipRect(PLAN.rings[0], PARAPET_THICKNESS));
    }
  });
});

describe('屋上の矩形（§10.6）', () => {
  it('最も長い辺の向きの外接矩形を inset だけ内側へ縮める', () => {
    const c = roofClipRect(PLAN.rings[0], 0.3);
    expect(c.cx).toBeCloseTo(15, 9);
    expect(c.cy).toBeCloseTo(10, 9);
    expect(c.hx).toBeCloseTo(14.7, 9);
    expect(c.hy).toBeCloseTo(9.7, 9);
    expect(Math.abs(c.ux)).toBeCloseTo(1, 9);
    expect(c.uy).toBeCloseTo(0, 9);
    // 30° 回した 20×8m の矩形
    const r = Math.PI / 6;
    /**
     * 30° 回して (50, 60) へ動かす
     * @param p 点
     * @returns 動かした点
     */
    const rot = (p: Vec2): Vec2 => [
      50 + p[0] * Math.cos(r) - p[1] * Math.sin(r),
      60 + p[0] * Math.sin(r) + p[1] * Math.cos(r),
    ];
    const ring = (
      [
        [-10, -4],
        [10, -4],
        [10, 4],
        [-10, 4],
      ] as Vec2[]
    ).map(rot);
    const t = roofClipRect(ring, 0);
    expect(t.cx).toBeCloseTo(50, 9);
    expect(t.cy).toBeCloseTo(60, 9);
    expect(t.hx).toBeCloseTo(10, 9);
    expect(t.hy).toBeCloseTo(4, 9);
    expect(Math.abs(t.ux * Math.cos(r) + t.uy * Math.sin(r))).toBeCloseTo(1, 9);
  });

  it('clampToRoofClip は中の点をそのまま返し、外の点を矩形の縁へ寄せる', () => {
    const c: RoofClip = roofClipRect(PLAN.rings[0], 0.3);
    expect(clampToRoofClip(5, 6, c)).toEqual([5, 6]);
    const p = clampToRoofClip(-3, 25, c);
    expect(p[0]).toBeCloseTo(0.3, 9);
    expect(p[1]).toBeCloseTo(19.7, 9);
  });
});

describe('設備の影（§5.1・§10.6）', () => {
  it('影は設備の足元の矩形を高さ 0〜h で掃引した柱（屋上面の 0.05m 上）。不透明度は 0.5', () => {
    const out: RooftopShadow[] = [];
    emitItemShadow(item({ x: 10, y: 10, w: 4, d: 3, h: 3.5 }), PLAN, out);
    expect(out).toHaveLength(1);
    expect(out[0].h).toBe(3.5);
    expect(out[0].z).toBeCloseTo(10.05, 9);
    expect(out[0].poly.map((p) => p[0]).sort((a, b) => a - b)).toEqual([8, 8, 12, 12]);
    expect(out[0].poly.map((p) => p[1]).sort((a, b) => a - b)).toEqual([8.5, 8.5, 11.5, 11.5]);
    expect(ROOFTOP_SHADOW_OPACITY).toBe(0.58);
  });

  it.each(SUNS)('%s の太陽: 影の頂点は太陽の向きへずれ、屋上の矩形（パラペットの内側）からはみ出さない', (_, sun) => {
    const plan: RooftopPlan = {
      ...PLAN,
      items: [item({ x: 2, y: 2, w: 2, d: 2, h: 3.5 }), item({ x: 27, y: 17, w: 3, d: 3, h: 3.5 })],
    };
    const out: RooftopShadow[] = [];
    for (const it of plan.items) emitItemShadow(it, plan, out);
    emitParapetShadows(plan, out);
    for (const p of shadowPoints(out, sun)) {
      expect(insideDistance(PLAN.rings[0], p)).toBeGreaterThanOrEqual(PARAPET_THICKNESS - 1e-6);
    }
  });

  it('固定の太陽では北西へ、夕方の太陽では東へ伸びる', () => {
    const out: RooftopShadow[] = [];
    emitItemShadow(item({ x: 15, y: 10, w: 2, d: 2, h: 3.5 }), PLAN, out);
    const fixed = shadowPoints(out, FIXED_SUN);
    expect(Math.min(...fixed.map((p) => p[0]))).toBeLessThan(14 - 0.5);
    expect(Math.min(...fixed.map((p) => p[1]))).toBeLessThan(9 - 0.5);
    const evening = shadowPoints(out, sunStateAt(17, { ...FIXED_SUN }));
    expect(Math.max(...evening.map((p) => p[0]))).toBeGreaterThan(16 + 1);
  });

  it('塔屋の上の水槽など、屋上面より上に載る設備は影を描かない', () => {
    const out: RooftopShadow[] = [];
    emitItemShadow(item({ kind: 'water_tank', z: 13.5 }), PLAN, out);
    expect(out).toHaveLength(0);
  });

  it('平らな緊急救助用スペースは影を描かず、機械置場の囲いの影は囲いの 4 枚の壁からだけ落ちる', () => {
    const pad: RooftopShadow[] = [];
    emitItemShadow(item({ kind: 'helipad', w: 10, d: 10, x: 15, y: 10, h: 0.1, mark: 'R' }), PLAN, pad);
    expect(pad).toHaveLength(0);
    const yard: RooftopShadow[] = [];
    emitItemShadow(item({ kind: 'mech_yard', x: 15, y: 10, w: 12, d: 8, h: 2 }), PLAN, yard);
    expect(yard).toHaveLength(4);
    for (const s of yard) expect(Math.abs(signedArea(s.poly))).toBeLessThan(12 * 0.1 + 1e-6);
  });

  it('inset を 0 にすると（Low）屋上の矩形は屋上の外周', () => {
    const out: RooftopShadow[] = [];
    emitItemShadow(item({}), PLAN, out, 0);
    expect(out[0].clip.hx).toBeCloseTo(15, 9);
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
      emitRooftopItem(it, plan, t);
      return t.positions.length / 9;
    };
    const r = buildRooftopTriangles([plan], cost(yard) + cost(ac), { parapets: false });
    expect([...r.keptKinds].sort()).toEqual(['ac_row', 'mech_yard']);
    expect(r.droppedItems).toBe(1);
  });

  it('Low（parapets: false）はパラペット・目地を描かず、設備だけ（影は shadows に分ける）', () => {
    const plans = Array.from({ length: 6 }, (_, i) => planRooftop(building({ x: 100 + i * 41 }))).filter(
      (p): p is RooftopPlan => p !== null,
    );
    const low = buildRooftopTriangles(plans, Number.POSITIVE_INFINITY, { parapets: false });
    const want = newRoofTriangles();
    for (const p of plans) {
      for (const it of p.items) emitRooftopItem(it, p, want);
    }
    expect(low.positions).toHaveLength(want.positions.length);
    expect(low.shadows.length).toBeGreaterThan(0);
    for (const sh of low.shadows) expect(sh.h).not.toBe(PARAPET_HEIGHT);
    const full = buildRooftopTriangles(plans, Number.POSITIVE_INFINITY);
    expect(full.positions.length).toBeGreaterThan(low.positions.length);
  });
});

describe('buildRooftopTriangles の屋上の影（§10.6）', () => {
  it('影は三角形に入らず shadows に分け、上限で間引いた設備の影は出さない', () => {
    const yard = item({ kind: 'mech_yard', x: 8, y: 8, w: 12, d: 8, h: 2 });
    const ph = item({ kind: 'penthouse', x: 24, y: 12, w: 2, d: 2 });
    const plan: RooftopPlan = { ...PLAN, items: [ph, yard] };
    const items = newRoofTriangles();
    emitRooftopItem(yard, plan, items);
    const all = buildRooftopTriangles([plan], Number.POSITIVE_INFINITY, { parapets: false });
    expect(all.shadows).toHaveLength(5);
    const cut = buildRooftopTriangles([plan], items.positions.length / 9, { parapets: false });
    expect(cut.positions).toHaveLength(items.positions.length);
    expect(cut.shadows).toHaveLength(4);
    const full = buildRooftopTriangles([plan], Number.POSITIVE_INFINITY);
    expect(full.shadows).toHaveLength(4 + 5);
    expect(full.shadows[0].clip.hx).toBeCloseTo(15 - PARAPET_THICKNESS, 9);
  });
});

describe('航空障害灯の位置（§5.3）', () => {
  /** 高さ 30.8m の建物（35m 未満） */
  const short = building({
    layers: [
      { role: 'ground', moduleId: 'ground_shop', zBottom: 0, height: 4, repeatY: 1, insetMeters: 0 },
      { role: 'mid', moduleId: 'mid_office', zBottom: 4, height: 25.6, repeatY: 8, insetMeters: 0.1 },
      { role: 'crown', moduleId: 'crown_parapet', zBottom: 29.6, height: 1.2, repeatY: 1, insetMeters: 0.15 },
    ],
  });

  it('対象は 35m 以上（初版の 45m から下げた）', () => {
    expect(AVIATION_LIGHT_MIN_HEIGHT).toBe(35);
    expect(aviationLightPositions(building())).toHaveLength(4);
  });

  it('35m 未満でもヘリポートがあれば屋上の 4 隅とヘリポートの 4 隅に置く', () => {
    const top = roofTopZ(short);
    expect(aviationLightPositions(short, { ...PLAN, items: [] })).toHaveLength(0);
    const heli: RooftopItem = { kind: 'helipad', x: 95, y: 98, w: 10, d: 10, z: top, h: 0.1, ring: 0, mark: 'R' };
    const lights = aviationLightPositions(short, { ...PLAN, z: top, items: [heli] });
    expect(lights).toHaveLength(8);
    const pad = lights.slice(4).map(([x, h, y]) => [x, y, h]);
    expect(pad).toEqual(
      expect.arrayContaining([
        [90, 93, top + 0.3],
        [100, 93, top + 0.3],
        [90, 103, top + 0.3],
        [100, 103, top + 0.3],
      ]),
    );
  });

  it('高さ 35m 以上の建物の屋上の 4 隅（屋上面の 0.3m 上）', () => {
    const b = short;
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

describe('屋上の三角形の値', () => {
  /**
   * 三角形を 1 枚 1 行の文字列にする（位置は mm、色は 0〜255）
   * @param t 三角形
   * @param first 最初の三角形
   * @param count 枚数
   * @returns 行の列
   */
  function trianglesText(t: RoofTriangles, first = 0, count = t.positions.length / 9): string[] {
    return Array.from({ length: count }, (_, i) => {
      const at = first + i;
      const p = t.positions.slice(at * 9, at * 9 + 9).map((v) => Math.round(v * 1000) / 1000 + 0);
      const rgb = t.colors.slice(at * 3, at * 3 + 3).map((v) => Math.round(v * 255));
      return `${p.join(' ')} | ${rgb.join(' ')}`;
    });
  }

  it.each([
    ['塔屋', { colorHex: 0xd2d0c9, h: 3 }],
    ['大きな塔屋の換気扇', { w: 9, d: 5, ventBank: true }],
    ['高置水槽', { kind: 'water_tank', w: 3, d: 2, h: 2.6 }],
    ['冷却塔', { kind: 'cooling_tower', w: 2.4, d: 2.4, h: 2.8 }],
    ['X 方向の室外機', { kind: 'ac_row', w: 2.53, d: 0.76, h: 1.7, units: 2, axis: 'x' }],
    ['Y 方向の室外機', { kind: 'ac_row', w: 0.76, d: 2.53, h: 1.7, units: 2, axis: 'y' }],
    ['太陽光パネル', { kind: 'solar_array', w: 3.3, d: 2.77, h: 0.47, rows: 2, modules: 2 }],
    ['屋上緑化', { kind: 'green_roof', w: 8, d: 6, h: 0.15 }],
    ['北向きの広告塔', { kind: 'billboard', w: 10, d: 1.8, h: 6, facing: [0, -1], colorHex: 0xef4444 }],
    ['東向きの広告塔', { kind: 'billboard', w: 1.8, d: 8, h: 6, facing: [1, 0], colorHex: 0x3b82f6 }],
    ['緊急救助用スペース', { kind: 'helipad', w: 10, d: 10, h: 0.1, mark: 'R' }],
    ['緊急離着陸場', { kind: 'helipad', w: 20, d: 20, h: 0.1, mark: 'H' }],
    ['機械置場', { kind: 'mech_yard', w: 12, d: 8, h: 2 }],
    ['キュービクル', { kind: 'cubicle', w: 1.2, d: 3, h: 2.2 }],
  ] as Array<[string, Partial<RooftopItem>]>)('%s', (_, over) => {
    const out = newRoofTriangles();
    emitRooftopItem(item(over), PLAN, out);
    expect({ details: out.details?.map((d) => JSON.stringify(d)), triangles: trianglesText(out) }).toMatchSnapshot();
  });

  /** 塔屋から室外機・冷却塔・キュービクルへ配管し、塔屋の脇に点検マットを敷く屋上 */
  const PIPED: RooftopPlan = {
    ...PLAN,
    items: [
      item({ x: 8, y: 8, w: 5, d: 4 }),
      item({ kind: 'ac_row', x: 22, y: 6, w: 3.77, d: 0.76, h: 1.7, units: 3, axis: 'x' }),
      item({ kind: 'cooling_tower', x: 20, y: 15, w: 2.4, d: 2.4, h: 2.8 }),
      item({ kind: 'cubicle', x: 6, y: 16, w: 3, d: 1.2, h: 2.2 }),
    ],
  };

  it.each([500, 330, 300, 260, 200, 30])('配管・点検マット・排水口は、上限 %i の残りに収まる分だけ描く', (budget) => {
    const built = buildRooftopTriangles([PIPED, { ...PIPED, z: 20 }], budget, { renderDetails: true });
    const added = (built.details ?? []).filter((d) => [3, 13, 14].includes(d.kind));
    expect({
      total: built.positions.length / 9,
      dropped: built.droppedItems,
      kinds: [...built.keptKinds],
      shadows: built.shadows.map((s) => s.h),
      added: added.map((d) => `${d.kind}: ${trianglesText(built, d.first, 1)[0]}`),
    }).toMatchSnapshot();
  });

  it('点検マットは、塔屋の南・北・東・西の順に、ほかの設備と屋上の縁に当たらない所へ敷く', () => {
    const [house] = PIPED.items;
    /**
     * 塔屋の周りの設備を決めて、点検マットの最初の三角形を調べる
     * @param blocks 塔屋のほかの設備
     * @returns 三角形（敷かなければ空）
     */
    const matBeside = (...blocks: Array<Partial<RooftopItem>>): string[] => {
      const items = [house, ...blocks.map((b) => item({ kind: 'green_roof', h: 0.15, ...b }))];
      const built = buildRooftopTriangles([{ ...PLAN, items }], 9999, { renderDetails: true });
      return (built.details ?? []).filter((d) => d.kind === 13).flatMap((d) => trianglesText(built, d.first, 1));
    };
    const south = { x: 8, y: 11, w: 2, d: 1 };
    const north = { x: 8, y: 5, w: 2, d: 1 };
    const east = { x: 11.5, y: 8, w: 1, d: 2 };
    const west = { x: 4.5, y: 8, w: 1, d: 2 };
    expect([
      matBeside(),
      matBeside(south),
      matBeside(south, north),
      matBeside(south, north, east),
      matBeside(south, north, east, west),
      matBeside({ ...south, z: 13.5 }),
    ]).toMatchSnapshot();
  });

  it('目地は屋上ごとに、残りの三角形に収まる所まで引く', () => {
    const joints = newRoofTriangles();
    emitRoofJoints(PLAN, joints);
    const parapets = newRoofTriangles();
    emitParapets(PLAN, parapets);
    const [one, edge] = [joints, parapets].map((t) => t.positions.length / 9);
    /**
     * 上限を決めて、屋上 2 面の三角形を数える
     * @param budget 上限
     * @returns 三角形数
     */
    const total = (budget: number): number => buildRooftopTriangles([PLAN, PLAN], budget).positions.length / 9;
    expect([2 * edge + one - 1, 2 * edge + one, 2 * edge + 2 * one].map(total)).toEqual([
      2 * edge,
      2 * edge + one,
      2 * edge + 2 * one,
    ]);
    expect(trianglesText(joints)).toMatchSnapshot();
  });
});
