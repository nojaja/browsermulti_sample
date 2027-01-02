import { describe, expect, it } from 'vitest';
import { roadHalfWidth } from '../../../src/domain/road/profiles';
import { laneBoundaries, laneCenters } from '../../../src/domain/road/roadLanes';
import {
  BUS_LANE_COLOR_HEX,
  type EdgeEndContext,
  type EdgeMarkingInput,
  emitEdgeMarkings,
  GRIME_LENGTH,
  MANHOLE_END_MARGIN,
  MANHOLE_OUTER_RADIUS,
  MANHOLE_SURFACE_OFFSET,
  planEdgeMarkings,
  ROAD_BASE_COLOR_HEX,
  srgbHexToLinear,
} from '../../../src/domain/road/roadMarkings';
import {
  arrowPolygons,
  stopTextPolygons,
  diamondPolygons,
  type ArrowKind,
  ARROW_LENGTH,
  STOP_TEXT_LENGTH,
} from '../../../src/domain/road/roadMarkingShapes';
import { buildRoadNetworkGeometry } from '../../../src/domain/road/roadNetwork';
import { readTestMapProject } from '../../helpers/map/testMaps';

type Vec2 = [number, number];

const STOP = 5.2;
const CROSSWALK = 2.0;

/**
 * 端の情報
 * @param over 上書き
 * @returns 端の情報
 */
function end(over: Partial<EdgeEndContext> = {}): EdgeEndContext {
  return {
    hasStopLine: true,
    stopLineFromMouth: STOP,
    crosswalkFromMouth: CROSSWALK,
    signalized: false,
    isJunction: true,
    ...over,
  };
}

/**
 * エッジの入力
 * @param over 上書き
 * @returns 入力
 */
function edge(over: Partial<EdgeMarkingInput> = {}): EdgeMarkingInput {
  return {
    edgeId: 'e1',
    profile: 'R1_2L',
    length: 200,
    onewayDirection: undefined,
    medianStyle: 'none',
    ground: true,
    sidewalkWidths: [2.5, 4.5],
    ends: [end(), end()],
    ...over,
  };
}

/**
 * 数値を小数 4 桁の文字列にそろえる（形の記録用。-0 は 0 とみなす）
 * @param values 数値
 * @returns 文字列
 */
const digits = (values: readonly number[]): string => values.map((v) => String(Number(v.toFixed(4)) + 0)).join(' ');

/**
 * 多角形列の外接矩形
 * @param polys 多角形列
 * @returns [minX, minY, maxX, maxY]
 */
function bounds(polys: Vec2[][]): [number, number, number, number] {
  const pts = polys.flat();
  return [
    Math.min(...pts.map((p) => p[0])),
    Math.min(...pts.map((p) => p[1])),
    Math.max(...pts.map((p) => p[0])),
    Math.max(...pts.map((p) => p[1])),
  ];
}

/**
 * 多角形がすべて凸で反時計回り（扇形分割で正しく塗れる）ことを確かめる
 * @param polys 多角形列
 */
function expectConvexCcw(polys: Vec2[][]): void {
  for (const poly of polys) {
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const c = poly[(i + 2) % poly.length];
      expect((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])).toBeGreaterThanOrEqual(-1e-9);
    }
  }
}

// visual_update_daytime_tokyo_spec §4.2
describe('路面標示の形（局所座標: x = 運転者の右、y = 前方）', () => {
  it('「止まれ」は長さ 9.8m に収まり、運転者側から れ・ま・止 の順（停止線側が「止」）に並ぶ', () => {
    const glyphs = stopTextPolygons();
    expect(glyphs.map((g) => g.char)).toEqual(['れ', 'ま', '止']);
    const [, y0, , y1] = bounds(glyphs.flatMap((g) => g.polys));
    expect(y0).toBeCloseTo(0, 9);
    expect(y1).toBeCloseTo(STOP_TEXT_LENGTH, 9);
    expect(STOP_TEXT_LENGTH).toBeCloseTo(9.8, 9);
    // 文字ごとに前方へ並ぶ（手前の文字ほど y が小さい）
    const centers = glyphs.map((g) => {
      const [, a, , b] = bounds(g.polys);
      return (a + b) / 2;
    });
    expect(centers[0]).toBeLessThan(centers[1]);
    expect(centers[1]).toBeLessThan(centers[2]);
  });

  it('「止まれ」の各文字は規定図の比率（幅 80 : 長さ 240）で、車線の中央に置く', () => {
    for (const g of stopTextPolygons()) {
      const [x0, y0, x1, y1] = bounds(g.polys);
      expect(x1 - x0).toBeCloseTo(1.0, 9);
      expect(y1 - y0).toBeCloseTo(3.0, 9);
      expect(x0).toBeCloseTo(-0.5, 9);
      // 縦画（幅 15）は文字の中心線上
      const stem = g.polys.find((p) => bounds([p])[3] - bounds([p])[1] > 2.9);
      expect(stem).toBeDefined();
      const [sx0, , sx1] = bounds([stem as Vec2[]]);
      expect(sx0).toBeCloseTo(-0.5 + 32.5 / 80, 9);
      expect(sx1).toBeCloseTo(-0.5 + 47.5 / 80, 9);
    }
  });

  it('「止」は規定図どおり、停止線側の上から 60〜90 に右の横画、運転者側の下端 30 に横画を持つ', () => {
    const to = stopTextPolygons()[2];
    // 「止」は 3 文字目（手前端 = 2 × (3.0 + 0.4)）
    const base = 6.8;
    const u = 3.0 / 240;
    /**
     * 外接矩形が一致する多角形があるか
     * @param want [x0, y0, x1, y1]
     * @returns あれば真
     */
    function has(...want: number[]): boolean {
      return to.polys.some((p) => bounds([p]).every((v, i) => Math.abs(v - want[i]) < 1e-9));
    }
    // 文字の上 = 前方（y の大きい側）。上端は y = 6.8 + 3.0
    expect(has(-0.5 + 47.5 / 80, base + 3.0 - 90 * u, 0.5, base + 3.0 - 60 * u)).toBe(true);
    expect(has(-0.5, base, 0.5, base + 30 * u)).toBe(true);
  });

  it('「止まれ」の多角形はすべて凸で反時計回り（扇形分割で正しく塗れる）', () => {
    expectConvexCcw(stopTextPolygons().flatMap((g) => g.polys));
  });

  // 規定寸法（実物 m）: A 全長 5、B 曲がり矢じり長 2.2、C 矢じり先端〜軸の外縁 0.75、D 軸幅 0.15、
  // E 直進矢じり長 2.5、F 矢じり幅 0.45、G 横矢じり長 2.2、H 横矢じりの張り出し 0.35、I 直進+横の直進矢じり長 2.2
  it.each([
    ['straight', -0.225, 0.225],
    ['straight_left', -0.625, 0.225],
    ['straight_right', -0.225, 0.625],
    ['right', -0.075, 0.675],
  ] as const)('矢印 %s は全長 A = 5m で、規定寸法の幅に収まる', (kind, minX, maxX) => {
    const [x0, y0, x1, y1] = bounds(arrowPolygons(kind));
    expect(ARROW_LENGTH).toBe(5);
    expect(y0).toBeCloseTo(0, 9);
    expect(y1).toBeCloseTo(5, 9);
    expect(x0).toBeCloseTo(minX, 9);
    expect(x1).toBeCloseTo(maxX, 9);
  });

  it.each([
    ['straight', 2.5],
    ['straight_left', 2.2],
    ['straight_right', 2.2],
    ['right', 2.2],
  ] as const)('矢印 %s の前方の矢じりの長さは %d m（E / I / B）', (kind, headLength) => {
    // 先端 y = 5 を含む三角形
    const head = arrowPolygons(kind).find((p) => p.length === 3 && bounds([p])[3] > 5 - 1e-9) as Vec2[];
    const [, hy0, , hy1] = bounds([head]);
    expect(hy1 - hy0).toBeCloseTo(headLength, 9);
  });

  it('軸の幅は D = 0.15m、直進の矢じりの幅は F = 0.45m', () => {
    const polys = arrowPolygons('straight');
    const shaft = polys.find((p) => p.length === 4) as Vec2[];
    const [sx0, , sx1] = bounds([shaft]);
    expect(sx1 - sx0).toBeCloseTo(0.15, 9);
    const [hx0, , hx1] = bounds([polys.find((p) => p.length === 3) as Vec2[]]);
    expect(hx1 - hx0).toBeCloseTo(0.45, 9);
  });

  it.each([
    ['straight_left', -1],
    ['straight_right', 1],
  ] as const)('%s の横の矢じりは長さ G = 2.2m・張り出し H = 0.35m', (kind, side) => {
    const sideHead = arrowPolygons(kind).find((p) => p.length === 3 && bounds([p])[3] < 5 - 1e-9) as Vec2[];
    const [x0, y0, x1, y1] = bounds([sideHead]);
    expect(y1 - y0).toBeCloseTo(2.2, 9);
    expect(x1 - x0).toBeCloseTo(0.35, 9);
    expect(Math.sign(x0 + x1)).toBe(side);
  });

  it('右折の矢じりは先端から軸の外縁まで C = 0.75m', () => {
    const [x0] = bounds(arrowPolygons('right'));
    const [, , x1] = bounds(arrowPolygons('right').filter((p) => p.length === 3 && bounds([p])[3] > 5 - 1e-9));
    expect(x1 - x0).toBeCloseTo(0.75, 9);
  });

  it('矢印の多角形はすべて凸で反時計回り', () => {
    for (const kind of ['straight', 'straight_left', 'straight_right', 'right'] as const) {
      expectConvexCcw(arrowPolygons(kind));
    }
  });

  it('「止まれ」の画の形', () => {
    expect(
      stopTextPolygons().map((c) => c.polys.map((p) => p.map((v) => v.map((n) => n.toFixed(4)).join()).join(' '))),
    ).toMatchSnapshot();
  });

  it('色は、暗い成分（約 4% 以下）だけ直線、それより上は sRGB の曲線で線形へ直す', () => {
    expect(srgbHexToLinear(0x000000)).toEqual([0, 0, 0]);
    // 10/255 ÷ 12.92、((11/255 + 0.055) / 1.055)^2.4、1
    const want = [0.0030353, 0.0033465, 1].map((v) => expect.closeTo(v, 7));
    expect(srgbHexToLinear(0x0a0bff)).toEqual(want);
  });

  it('矢印は、軸・矢じり・その間をつなぐ曲がりや首でできている', () => {
    expect(['right', 'straight_left'].map((kind) => arrowPolygons(kind as ArrowKind))).toMatchSnapshot();
  });

  it('菱形は幅 1.5m・長さ 5m の輪郭（中心が原点）', () => {
    const [x0, y0, x1, y1] = bounds(diamondPolygons());
    expect(x0).toBeCloseTo(-0.75, 6);
    expect(x1).toBeCloseTo(0.75, 6);
    expect(y0).toBeCloseTo(-2.5, 6);
    expect(y1).toBeCloseTo(2.5, 6);
  });
});

describe('planEdgeMarkings（エッジごとの標示の配置）', () => {
  it('信号の無い交差点へ流入する 2 車線道路は、両端の流入車線に「止まれ」を置く', () => {
    const plan = planEdgeMarkings(edge());
    const texts = plan.shapes.filter((s) => s.kind === 'stop_text');
    expect(texts).toHaveLength(2);
    const c = laneCenters('R1_2L')[0];
    const atEnd = texts.find((t) => t.dir === 1);
    expect(atEnd?.offset).toBeCloseTo(-c, 9);
    // 局所原点は文字の手前端（停止線から 2m + 文字の長さ）
    expect(atEnd?.s).toBeCloseTo(200 - STOP - 2 - STOP_TEXT_LENGTH, 9);
    const atStart = texts.find((t) => t.dir === -1);
    expect(atStart?.offset).toBeCloseTo(c, 9);
    expect(atStart?.s).toBeCloseTo(STOP + 2 + STOP_TEXT_LENGTH, 9);
  });

  it('信号交差点・横断歩道だけの端・4 車線道路には「止まれ」を置かない', () => {
    expect(
      planEdgeMarkings(edge({ ends: [end({ signalized: true }), end({ isJunction: false })] })).shapes.filter(
        (s) => s.kind === 'stop_text',
      ),
    ).toHaveLength(0);
    expect(planEdgeMarkings(edge({ profile: 'R2_4L' })).shapes.filter((s) => s.kind === 'stop_text')).toHaveLength(0);
  });

  it('一方通行（R1_1L）は流入側の端にだけ、道路中央に「止まれ」を置く', () => {
    const fwd = planEdgeMarkings(edge({ profile: 'R1_1L', onewayDirection: 'forward' })).shapes.filter(
      (s) => s.kind === 'stop_text',
    );
    expect(fwd).toHaveLength(1);
    expect(fwd[0].dir).toBe(1);
    expect(fwd[0].offset).toBeCloseTo(0, 9);
    const back = planEdgeMarkings(edge({ profile: 'R1_1L', onewayDirection: 'backward' })).shapes.filter(
      (s) => s.kind === 'stop_text',
    );
    expect(back).toHaveLength(1);
    expect(back[0].dir).toBe(-1);
  });

  it.each([
    ['R3_4L_MED', ['arrow_straight_left', 'arrow_straight_right']],
    ['R4_6L_MED', ['arrow_straight_left', 'arrow_straight', 'arrow_right']],
  ] as const)('信号交差点へ流入する %s は、各車線の停止線手前 5m・17m に車線数に応じた矢印を置く', (profile, kinds) => {
    const plan = planEdgeMarkings(edge({ profile, ends: [end({ signalized: true }), end({ signalized: true })] }));
    const arrows = plan.shapes.filter((s) => s.kind.startsWith('arrow_') && s.dir === 1);
    expect(arrows).toHaveLength(kinds.length * 2);
    const centers = laneCenters(profile);
    kinds.forEach((kind, i) => {
      const lane = arrows.filter((a) => Math.abs(a.offset + centers[i]) < 1e-9);
      expect(lane.map((a) => a.kind)).toEqual([kind, kind]);
      // 局所原点は矢印の尾（先端が停止線から 5m・17m）
      expect(lane.map((a) => a.s).sort((p, q) => p - q)).toEqual([
        expect.closeTo(200 - STOP - 17 - ARROW_LENGTH, 9),
        expect.closeTo(200 - STOP - 5 - ARROW_LENGTH, 9),
      ]);
    });
  });

  it('信号の無い端・2 車線道路には矢印を置かない', () => {
    expect(planEdgeMarkings(edge({ profile: 'R2_4L' })).shapes.filter((s) => s.kind.startsWith('arrow_'))).toHaveLength(
      0,
    );
    expect(
      planEdgeMarkings(edge({ ends: [end({ signalized: true }), end({ signalized: true })] })).shapes.filter((s) =>
        s.kind.startsWith('arrow_'),
      ),
    ).toHaveLength(0);
  });

  it('菱形は横断歩道の中心から 30m・50m の各流入車線に置く', () => {
    const plan = planEdgeMarkings(edge({ profile: 'R2_4L' }));
    const ds = plan.shapes.filter((s) => s.kind === 'diamond' && s.dir === 1);
    expect(ds).toHaveLength(2 * 2);
    for (const d of ds) {
      const fromCrosswalk = 200 - CROSSWALK - d.s;
      expect([30, 50].some((v) => Math.abs(v - fromCrosswalk) < 1e-9)).toBe(true);
    }
  });

  it('エッジの半分を越える標示は置かない（短い道路では菱形を省く）', () => {
    const plan = planEdgeMarkings(
      edge({ profile: 'R2_4L', length: 60, ends: [end({ signalized: true }), end({ signalized: true })] }),
    );
    expect(plan.shapes.filter((s) => s.kind === 'diamond')).toHaveLength(0);
    expect(plan.shapes.filter((s) => s.kind.startsWith('arrow_')).length).toBeGreaterThan(0);
    for (const s of plan.shapes) expect(s.dir === 1 ? s.s >= 30 - 1e-9 : s.s <= 30 + 1e-9).toBe(true);
  });

  it('標示と黒ずみは、手前の端がエッジの半分ちょうどまでなら置く', () => {
    /**
     * 置かれた標示と黒ずみの数
     * @param length エッジの長さ
     * @returns [標示, 黒ずみ]
     */
    const kindsAt = (length: number) => {
      const { shapes, strips } = planEdgeMarkings(edge({ length }));
      return [shapes.length, strips.length];
    };
    // 「止まれ」は停止線の 2m 手前から 9.8m（口元から 17m まで）、黒ずみは停止線から 12m（17.2m まで）
    expect(STOP_TEXT_LENGTH).toBeCloseTo(9.8, 9);
    const text = STOP + (2 + STOP_TEXT_LENGTH);
    const grime = STOP + GRIME_LENGTH;
    expect([text * 2 - 0.01, text * 2, grime * 2 - 0.01, grime * 2].map(kindsAt)).toEqual([
      [0, 0],
      [2, 0],
      [2, 0],
      [2, 4],
    ]);
  });

  it('短い道路では、停止線から遠い方の矢印とゼブラの導流帯を省く', () => {
    const signals: EdgeMarkingInput['ends'] = [end({ signalized: true }), end({ signalized: true })];
    // 口元から矢印の手前端までは 15.2m と 27.2m、ゼブラの手前端までは 17.2m。エッジの半分は 16m
    const { shapes } = planEdgeMarkings(edge({ profile: 'R3_4L_MED', length: 32, ends: signals }));
    expect(shapes.filter((s) => s.kind.startsWith('arrow_')).map((s) => [s.dir, s.s])).toEqual(
      [
        [-1, 15.2],
        [-1, 15.2],
        [1, 16.8],
        [1, 16.8],
      ].map(([dir, s]) => [dir, expect.closeTo(s, 9)]),
    );
    expect(shapes.filter((s) => s.kind === 'median_zebra')).toHaveLength(0);
  });

  it.each([
    ['R1_1L', 'none', false],
    ['R1_2L', 'none', false],
    ['R3_4L_MED', 'planted_trees', true],
    ['R4_6L_MED', 'none', true],
  ] as const)(
    '%s（中央分離帯 %s、信号 %s）の、標示・色付き層・マンホール・植栽の配置',
    (profile, medianStyle, signalized) => {
      // 両端で停止線までの距離を変え、始点側と終点側を取り違えたら分かるようにする
      const ends: EdgeMarkingInput['ends'] = [
        end({ signalized, stopLineFromMouth: 6 }),
        end({ signalized, crosswalkFromMouth: 3 }),
      ];
      const plan = planEdgeMarkings(edge({ profile, medianStyle, ends }));
      expect({
        shapes: plan.shapes.map((p) => `${p.kind} ${digits([p.s, p.offset, p.dir])}`),
        strips: plan.strips.map((p) => `${p.kind} ${digits([p.s0, p.s1, p.o0, p.o1, ...p.color0, ...p.color1])}`),
        manholes: plan.manholes.map((p) => digits([p.s, p.offset])),
        planter: plan.planter,
        zebra: plan.shapes
          .filter((p) => p.kind === 'median_zebra' && p.dir === 1)
          .map((p) => p.polys.map((q) => digits(q.flat()))),
      }).toMatchSnapshot();
    },
  );

  it('地上以外（高架・取付道路・トンネル）には何も置かない', () => {
    const plan = planEdgeMarkings(edge({ ground: false, profile: 'R4_6L_MED', medianStyle: 'planted_trees' }));
    expect(plan.shapes).toHaveLength(0);
    expect(plan.strips).toHaveLength(0);
    expect(plan.manholes).toHaveLength(0);
    expect(plan.planter).toBeNull();
  });

  it('中央分離帯のある道路は、停止線から 12m の分離帯にゼブラの導流帯を置く', () => {
    const plan = planEdgeMarkings(edge({ profile: 'R3_4L_MED' }));
    expect(plan.shapes.filter((s) => s.kind === 'median_zebra')).toHaveLength(2);
    expect(planEdgeMarkings(edge({ profile: 'R2_4L' })).shapes.filter((s) => s.kind === 'median_zebra')).toHaveLength(
      0,
    );
  });
});

describe('色付き層（黒ずみ・バス専用レーン・マンホール）', () => {
  const base = srgbHexToLinear(ROAD_BASE_COLOR_HEX);

  it('停止線前の黒ずみは各流入車線に 2 本、停止線側で暗く 12m で路面色になる', () => {
    const plan = planEdgeMarkings(edge({ profile: 'R2_4L' }));
    const grime = plan.strips.filter((s) => s.kind === 'grime');
    expect(grime).toHaveLength(2 * 2 * 2);
    const g = grime.find((s) => s.s1 > 100);
    expect(g).toBeDefined();
    if (!g) return;
    expect(g.s1 - g.s0).toBeCloseTo(GRIME_LENGTH, 9);
    expect(g.s1).toBeCloseTo(200 - STOP, 9);
    // s1（停止線側）が暗く、s0（12m 手前）は路面色
    for (let k = 0; k < 3; k++) {
      expect(g.color1[k]).toBeCloseTo(base[k] * 0.82, 6);
      expect(g.color0[k]).toBeCloseTo(base[k], 6);
    }
    expect(Math.abs(g.o1 - g.o0)).toBeCloseTo(0.5, 9);
  });

  it('バス専用レーンは R4_6L_MED の路肩側車線だけを赤茶に塗り、黒ずみの区間と重ならない', () => {
    expect(planEdgeMarkings(edge({ profile: 'R3_4L_MED' })).strips.filter((s) => s.kind === 'bus_lane')).toHaveLength(
      0,
    );
    const plan = planEdgeMarkings(edge({ profile: 'R4_6L_MED' }));
    const bus = plan.strips.filter((s) => s.kind === 'bus_lane');
    expect(bus).toHaveLength(2);
    const [outer, inner] = laneBoundaries('R4_6L_MED');
    const fwd = bus.find((s) => s.o0 < 0);
    expect(fwd).toBeDefined();
    if (!fwd) return;
    expect([fwd.o0, fwd.o1].sort((p, q) => p - q)).toEqual([expect.closeTo(-outer, 9), expect.closeTo(-inner, 9)]);
    expect(fwd.s1).toBeCloseTo(200 - STOP - GRIME_LENGTH, 9);
    expect(fwd.s0).toBeCloseTo(STOP, 9);
    expect(fwd.color0).toEqual(srgbHexToLinear(BUS_LANE_COLOR_HEX));
    const grime = plan.strips.filter((s) => s.kind === 'grime' && s.o0 < 0 && s.s1 > 100);
    for (const g of grime) expect(g.s0).toBeGreaterThanOrEqual(fwd.s1 - 1e-9);
  });

  it.each([
    [
      '両端に停止線がある',
      200,
      true,
      [
        [STOP, 200 - STOP - GRIME_LENGTH],
        [STOP + GRIME_LENGTH, 200 - STOP],
      ],
    ],
    [
      '停止線が無い',
      200,
      false,
      [
        [0, 200],
        [0, 200],
      ],
    ],
    [
      'ちょうど 1m 残る',
      1,
      false,
      [
        [0, 1],
        [0, 1],
      ],
    ],
    ['残りが 1m に満たない', 2 * STOP + GRIME_LENGTH + 0.9, true, []],
  ] as Array<[string, number, boolean, Array<[number, number]>]>)(
    'バス専用レーンは %s 道路で、流入側だけ黒ずみの分も空け、1m 以上残る区間に塗る',
    (_name, length, hasStopLine, expected) => {
      const ends: EdgeMarkingInput['ends'] = [end({ hasStopLine }), end({ hasStopLine })];
      const bus = planEdgeMarkings(edge({ profile: 'R4_6L_MED', length, ends })).strips.filter(
        (s) => s.kind === 'bus_lane',
      );
      expect(bus.map((s) => [s.s0, s.s1])).toEqual(expected.map((r) => r.map((v) => expect.closeTo(v, 9))));
    },
  );

  it('マンホールは両端の口元（横断歩道・隅切り）を除いて 30〜60m 間隔に置き、決定論的', () => {
    const plan = planEdgeMarkings(edge({ length: 400, profile: 'R2_4L' }));
    expect(plan.manholes.length).toBeGreaterThanOrEqual(6);
    const ss = plan.manholes.map((m) => m.s).sort((p, q) => p - q);
    expect(ss[0]).toBeGreaterThanOrEqual(MANHOLE_END_MARGIN);
    expect(ss[ss.length - 1]).toBeLessThanOrEqual(400 - MANHOLE_END_MARGIN);
    for (let i = 1; i < ss.length; i++) {
      expect(ss[i] - ss[i - 1]).toBeGreaterThanOrEqual(30 - 1e-9);
      expect(ss[i] - ss[i - 1]).toBeLessThanOrEqual(60 + 1e-9);
    }
    expect(planEdgeMarkings(edge({ length: 400, profile: 'R2_4L' })).manholes).toEqual(plan.manholes);
    expect(planEdgeMarkings(edge({ length: 400, profile: 'R2_4L', edgeId: 'other' })).manholes).not.toEqual(
      plan.manholes,
    );
    expect(planEdgeMarkings(edge({ length: MANHOLE_END_MARGIN * 2 })).manholes).toHaveLength(0);
  });

  it('マンホールは車道ではなく歩道に置く（車道の外側、歩道の縁から 0.2m 以上内側。左右の歩道幅に従う）', () => {
    const half = roadHalfWidth('R2_4L');
    const [left, right] = [2.5, 4.5];
    const plan = planEdgeMarkings(edge({ length: 1200, profile: 'R2_4L', sidewalkWidths: [left, right] }));
    const r = MANHOLE_OUTER_RADIUS;
    for (const m of plan.manholes) {
      const width = m.offset > 0 ? left : right;
      const fromCurb = Math.abs(m.offset) - half;
      expect(fromCurb - r).toBeGreaterThanOrEqual(0.2 - 1e-9);
      expect(fromCurb + r).toBeLessThanOrEqual(width - 0.2 + 1e-9);
    }
    // 両側の歩道に現れる
    expect(plan.manholes.some((m) => m.offset > 0)).toBe(true);
    expect(plan.manholes.some((m) => m.offset < 0)).toBe(true);
  });

  it('マンホールは、縁から 0.2m 離して円が収まる幅（1.3m）のある歩道にだけ置く', () => {
    /**
     * マンホールの横の位置
     * @param sidewalkWidths 左右の歩道の幅
     * @returns 中心線からのずれ
     */
    const at = (...sidewalkWidths: [number, number]) =>
      planEdgeMarkings(edge({ length: 1200, sidewalkWidths })).manholes.map((m) => m.offset);
    const half = roadHalfWidth('R1_2L');
    expect(new Set(at(1.3, 1.3))).toEqual(new Set([half + 0.65, -half - 0.65]));
    expect(new Set(at(1.3, 1.2))).toEqual(new Set([half + 0.65]));
    expect(at(1.2, 1.2)).toEqual([]);
  });

  it('マンホールは歩道の面（車道の色付き層より高い）に出す', () => {
    const plan = planEdgeMarkings(edge({ length: 200, profile: 'R1_2L' }));
    const manholesOnly = { ...plan, shapes: [], strips: [], planter: null };
    const pts: Vec2[] = [
      [0, 0],
      [200, 0],
    ];
    const out = emitEdgeMarkings(manholesOnly, pts, () => 0);
    expect(out.tintVertices.length).toBeGreaterThan(0);
    for (let i = 1; i < out.tintVertices.length; i += 3) {
      expect(out.tintVertices[i]).toBeCloseTo(MANHOLE_SURFACE_OFFSET, 9);
    }
    expect(MANHOLE_SURFACE_OFFSET).toBeGreaterThan(0.12);
  });
});

describe('中央分離帯の植栽（§4.3）', () => {
  it('planted_trees の _MED だけに、停止線から 12m を除いて生成する', () => {
    expect(planEdgeMarkings(edge({ profile: 'R3_4L_MED', medianStyle: 'guardrail_lights' })).planter).toBeNull();
    expect(planEdgeMarkings(edge({ profile: 'R2_4L', medianStyle: 'planted_trees' })).planter).toBeNull();
    const p = planEdgeMarkings(edge({ profile: 'R3_4L_MED', medianStyle: 'planted_trees' })).planter;
    expect(p).not.toBeNull();
    expect(p?.s0).toBeCloseTo(STOP + 12, 9);
    expect(p?.s1).toBeCloseTo(200 - STOP - 12, 9);
    const q = planEdgeMarkings(
      edge({ profile: 'R3_4L_MED', medianStyle: 'planted_trees', ends: [end({ hasStopLine: false }), end()] }),
    ).planter;
    expect(q?.s0).toBeCloseTo(2, 9);
  });
});

describe('短い道路の植栽', () => {
  it.each([
    [6, false, [2, 4]],
    [5.9, false, null],
    [2 * (STOP + GRIME_LENGTH) + 2.1, true, [17.2, 19.3]],
    [2 * (STOP + GRIME_LENGTH) + 1, true, null],
  ] as Array<[number, boolean, [number, number] | null]>)(
    '長さ %f m（停止線 %s）の植栽帯は、2m 以上残るときだけ %j に作る',
    (length, hasStopLine, span) => {
      const ends: EdgeMarkingInput['ends'] = [end({ hasStopLine }), end({ hasStopLine })];
      const { planter } = planEdgeMarkings(edge({ profile: 'R3_4L_MED', medianStyle: 'planted_trees', length, ends }));
      expect(planter && [planter.s0, planter.s1]).toEqual(span && span.map((s) => expect.closeTo(s, 9)));
    },
  );
});

describe('emitEdgeMarkings（ワールドの三角形へ展開）', () => {
  const straight: Vec2[] = [
    [0, 0],
    [100, 0],
    [200, 0],
  ];
  /**
   * 平らな地面（高さ 1m）
   * @returns 高さ
   */
  const flat = (): number => 1;

  it('東向きの直線道路: 終点側へ流入する「止まれ」は北側（左側通行）の車線に、前方 = 東向きに置かれる', () => {
    const plan = planEdgeMarkings(edge());
    const out = emitEdgeMarkings(plan, straight, flat);
    expect(out.white.length % 9).toBe(0);
    const c = laneCenters('R1_2L')[0];
    // 終点側の文字（x > 100）の頂点は北側（y < 0）の車線内に収まる
    const ys: number[] = [];
    const xs: number[] = [];
    for (let i = 0; i < out.white.length; i += 3) {
      if (out.white[i] > 150) {
        xs.push(out.white[i]);
        ys.push(out.white[i + 2]);
      }
    }
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(-c - 0.8 - 1e-6);
    expect(Math.max(...ys)).toBeLessThanOrEqual(-c + 0.8 + 1e-6);
    expect(Math.max(...xs)).toBeCloseTo(200 - STOP - 2, 6);
  });

  it('曲がった坂道での、白い標示・黒ずみ・マンホール・植栽の頂点と色', () => {
    const bend: Vec2[] = [
      [0, 0],
      [6, 8],
      [18, 13],
    ];
    const diamond = { kind: 'diamond' as const, s: 9, offset: -2, polys: diamondPolygons() };
    const out = emitEdgeMarkings(
      {
        shapes: [
          { ...diamond, dir: 1 },
          { ...diamond, dir: -1 },
        ],
        strips: [{ kind: 'grime', s0: 8, s1: 13, o0: 1, o1: 1.5, color0: [0, 0.5, 1], color1: [1, 0.5, 0] }],
        manholes: [{ s: 4, offset: 6 }],
        planter: { s0: 5, s1: 14, seed: 7 },
      },
      bend,
      ([x, y]) => x / 10 + y / 20,
    );
    const rows = Object.entries(out).map(([name, values]: [string, number[]]) => [
      name,
      Array.from({ length: values.length / 9 }, (_, i) => digits(values.slice(i * 9, i * 9 + 9))),
    ]);
    expect(Object.fromEntries(rows)).toMatchSnapshot();
  });

  it('色付き層は頂点数と色数が一致し、車道の色付き層（黒ずみ・バス専用レーン）は路面 +0.10m に密着する', () => {
    const plan = planEdgeMarkings(edge({ profile: 'R4_6L_MED', length: 400 }));
    // マンホールは歩道の面、黄色線は区画線の上に出す（それぞれ別の項目で確認）
    const out = emitEdgeMarkings(
      { ...plan, strips: plan.strips.filter((s) => s.kind !== 'yellow_lane_line'), manholes: [] },
      straight.map(([x, y]): Vec2 => [x * 2, y]),
      flat,
    );
    expect(out.tintVertices.length).toBeGreaterThan(0);
    expect(out.tintColors).toHaveLength(out.tintVertices.length);
    for (let i = 1; i < out.tintVertices.length; i += 3) expect(out.tintVertices[i]).toBeCloseTo(1.1, 6);
  });

  it('植栽帯は分離帯の幅（±0.45m）に収まり、高さは路面から 0.5m 以下', () => {
    const plan = planEdgeMarkings(edge({ profile: 'R3_4L_MED', medianStyle: 'planted_trees' }));
    const out = emitEdgeMarkings(plan, straight, flat);
    expect(out.planterVertices.length).toBeGreaterThan(0);
    expect(out.planterColors).toHaveLength(out.planterVertices.length);
    for (let i = 0; i < out.planterVertices.length; i += 3) {
      expect(Math.abs(out.planterVertices[i + 2])).toBeLessThanOrEqual(0.45 + 1e-6);
      expect(out.planterVertices[i + 1]).toBeLessThanOrEqual(1 + 0.05 + 0.5 + 1e-6);
      expect(out.planterVertices[i]).toBeGreaterThanOrEqual(STOP + 12 - 1e-6);
    }
  });
});

describe('buildRoadNetworkGeometry への組み込み（shibuya）', () => {
  it('白い標示・色付き層・植栽帯を出力する', () => {
    const project = readTestMapProject('shibuya');
    const road = buildRoadNetworkGeometry(project.nodes, project.edges, project.terrainCells, project.spec.chunksX);
    expect(road.layer3MarkingVertices.length).toBeGreaterThan(0);
    expect(road.layer3MarkingVertices.length % 9).toBe(0);
    expect(road.layer3TintVertices.length).toBeGreaterThan(0);
    expect(road.layer3TintColors).toHaveLength(road.layer3TintVertices.length);
    expect(road.medianPlanterVertices.length).toBeGreaterThan(0);
    expect(road.medianPlanterColors).toHaveLength(road.medianPlanterVertices.length);
  });
});
