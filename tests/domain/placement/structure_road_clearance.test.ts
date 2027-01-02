import { describe, expect, it } from 'vitest';
import {
  clipPolygonByRoadClearances,
  collectRoadSegments,
  computeRoadAlignedPolygon,
  minDistToRoadSegments,
  setbackBuildingFromSidewalk,
} from '../../../src/domain/placement/structures/RoadClearance';
import type { RoadSegmentRef } from '../../../src/domain/placement/structures/StructureTypes';
import type { MapEdge } from '../../../src/domain/schema/mapSchema';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../../helpers/world/testMapProject';

type Point = [number, number];

/**
 * 道路の線分
 * @param from 始点
 * @param to 終点
 * @param clearanceHalf 中心線から建物まで空ける距離
 * @returns 線分
 */
function road(from: Point, to: Point, clearanceHalf?: number): RoadSegmentRef {
  return { x0: from[0], y0: from[1], x1: to[0], y1: to[1], clearanceHalf };
}

/** 原点を中心とする 20m 四方の敷地 */
const SQUARE: Point[] = [
  [-10, -10],
  [10, -10],
  [10, 10],
  [-10, 10],
];

/**
 * 頂点を小数 3 桁にそろえる
 * @param poly 多角形
 * @returns 丸めた頂点
 */
function rounded(poly: ReadonlyArray<readonly number[]> | undefined): number[][] | undefined {
  return poly?.map((p) => p.map((v) => Math.round(v * 1000) / 1000 + 0));
}

describe('道路に近い敷地の切り取り', () => {
  it('道路の中心線から決まった距離までを切り、離れている道路では何もしない', () => {
    const near = road([14, -50], [14, 50], 6);
    const result = clipPolygonByRoadClearances(SQUARE, 0, 0, [near, road([0, 30], [50, 30], 6)]);
    expect(result).toEqual({
      poly: [
        [-10, -10],
        [8, -10],
        [8, 10],
        [-10, 10],
      ],
      clipped: true,
    });
  });

  it('入り込みが 5cm までなら切らず、元の頂点の写しを返す', () => {
    const result = clipPolygonByRoadClearances(SQUARE, 0, 0, [road([14, -50], [14, 50], 4.04)]);
    expect(result).toEqual({ poly: SQUARE, clipped: false });
    expect(result !== 'remove' && result.poly).not.toBe(SQUARE);
  });

  it('高架など、空ける距離の無い道路では切らない', () => {
    expect(clipPolygonByRoadClearances(SQUARE, 0, 0, [road([0, -50], [0, 50])])).toMatchObject({ clipped: false });
  });

  it.each<[string, RoadSegmentRef]>([
    ['建物の中心が道路の上にある', road([0, -50], [0, 50], 12)],
    ['切った後に何も残らない', road([3, -50], [3, 50], 20)],
  ])('%sなら、建物ごと無くす', (_label, seg) => {
    expect(clipPolygonByRoadClearances(SQUARE, 0, 0, [seg])).toBe('remove');
  });
});

describe('歩道からの後退', () => {
  const UNCHANGED = { x: 0, y: 0, w: 20, d: 20 };

  it.each<[string, RoadSegmentRef, object]>([
    ['東に近い道路', road([12, -50], [12, 50], 6), { x: -2, y: 0, w: 16, d: 20 }],
    ['西に近い道路', road([-12, -50], [-12, 50], 6), { x: 2, y: 0, w: 16, d: 20 }],
    ['南に近い道路', road([-50, 12], [50, 12], 6), { x: 0, y: -2, w: 20, d: 16 }],
    ['北に近い道路', road([-50, -12], [50, -12], 6), { x: 0, y: 2, w: 20, d: 16 }],
    ['十分に離れた道路', road([16, -50], [16, 50], 6), UNCHANGED],
    ['空ける距離の無い道路', road([12, -50], [12, 50]), UNCHANGED],
    ['建物の中心を通る道路', road([0, -50], [0, 50], 6), UNCHANGED],
    // 中心から角の先の道路端までは約 17m。横だけで見れば近いが、縮めない
    ['斜め先で終わる道路', road([12, 12], [50, 50], 6), UNCHANGED],
  ])('%sでは、近い側だけを必要な分だけ縮める', (_label, seg, expected) => {
    expect(setbackBuildingFromSidewalk(0, 0, 20, 20, [seg])).toEqual(expected);
  });

  it('建物の幅は 4m 残す', () => {
    expect(setbackBuildingFromSidewalk(0, 0, 6, 20, [road([3, -50], [3, 50], 20)])).toEqual({
      x: -1,
      y: 0,
      w: 4,
      d: 20,
    });
  });
});

describe('斜めの道路に沿った敷地', () => {
  /** 建物の南東を通る 45° の道路（中心から 20m） */
  const DIAGONAL = road([Math.SQRT2 * 20 + 50, -50], [Math.SQRT2 * 20 - 50, 50]);

  it('道路に最も近い角を、道路と平行に 3.8m 切る', () => {
    const poly = computeRoadAlignedPolygon(0, 0, 20, 20, [DIAGONAL]) as Point[];
    // 角 (10, 10) から道路の向きへ 3.8m 手前の線 x + y = 20 - 3.8√2 で切る
    const cut = 10 - 3.8 * Math.SQRT2;
    expect(rounded(poly)).toEqual(
      rounded([
        [-10, 10],
        [cut, 10],
        [10, cut],
        [10, -10],
        [-10, -10],
      ]),
    );
  });

  it('小さい建物では、奥行きの 35% までしか切らない', () => {
    // 対角の長さ 4√2 の 35%
    const cut = 2 - 4 * Math.SQRT2 * 0.35 * Math.SQRT2;
    const poly = computeRoadAlignedPolygon(0, 0, 4, 4, [road([70, -50], [-30, 50])]);
    expect(rounded(poly)).toEqual(
      rounded([
        [-2, 2],
        [cut, 2],
        [2, cut],
        [2, -2],
        [-2, -2],
      ]),
    );
  });

  it('縦横の長さが違う建物でも、道路に近い角を切る', () => {
    const poly = computeRoadAlignedPolygon(0, 0, 20, 10, [DIAGONAL]) as Point[];
    const reach = Math.max(...poly.map(([x, y]) => (x + y) / Math.SQRT2));
    expect(reach).toBeCloseTo(15 / Math.SQRT2 - 3.8, 6);
  });

  it('同じ距離に 2 本あれば、先の道路に沿わせる', () => {
    const mirrored = road([-DIAGONAL.x0, DIAGONAL.y0], [-DIAGONAL.x1, DIAGONAL.y1]);
    const first = computeRoadAlignedPolygon(0, 0, 20, 20, [DIAGONAL]);
    expect(computeRoadAlignedPolygon(0, 0, 20, 20, [DIAGONAL, mirrored])).toEqual(first);
    expect(computeRoadAlignedPolygon(0, 0, 20, 20, [mirrored, DIAGONAL])).not.toEqual(first);
  });

  it('近い道路があれば、順番によらずそちらに沿わせる', () => {
    const far = road([-75, -50], [25, 50]);
    const near = computeRoadAlignedPolygon(0, 0, 20, 20, [road([-60, -50], [40, 50])]);
    expect(near).toBeDefined();
    expect(computeRoadAlignedPolygon(0, 0, 20, 20, [far, road([-60, -50], [40, 50])])).toEqual(near);
  });

  it.each<[string, RoadSegmentRef]>([
    ['ほぼ南北の道路', road([15, -50], [20, 50])],
    ['ほぼ東西の道路', road([-50, 15], [50, 20])],
    ['1m に満たない線分', road([15, 15], [15.6, 14.4])],
    ['28m より遠い道路', road([90, -50], [-10, 50])],
    ['建物の中心を通る道路', road([-50, -50], [50, 50])],
  ])('%sには沿わせない', (_label, seg) => {
    expect(computeRoadAlignedPolygon(0, 0, 20, 20, [seg])).toBeUndefined();
  });
});

describe('道路の線分の一覧', () => {
  /**
   * (0, 100) から (100, 100) までの線 1 本の線分
   * @param extra 線の指定
   * @returns 線分
   */
  function segmentsOf(extra: Partial<MapEdge>): RoadSegmentRef[] {
    const nodes = [gnode('a', 0, 100), gnode('b', 100, 100)];
    const project = createTestMapProject({ chunksX: 1, chunksY: 1, nodes, edges: [gedge('e', 'a', 'b', extra)] });
    return collectRoadSegments(project);
  }

  it('地上の道路は、車道の半分・広い方の歩道・2m を足した距離を空ける', () => {
    const plain = segmentsOf({ sidewalkLeft: 'S1_STANDARD', sidewalkRight: 'S1_STANDARD' });
    const clearance = plain[0].clearanceHalf as number;
    // 4 車線 13m の半分 + 標準の歩道 2.5m + 2m
    expect(clearance).toBeCloseTo(11, 9);
    const wide = segmentsOf({ sidewalkLeft: 'S1_STANDARD', sidewalkRight: 'S2_BOULEVARD' })[0].clearanceHalf;
    expect(segmentsOf({ sidewalkLeft: 'S2_BOULEVARD', sidewalkRight: 'S1_STANDARD' })[0].clearanceHalf).toBe(wide);
    expect(wide).toBeCloseTo(13, 9);
  });

  it('中心線の点を順につなぎ、両端まで途切れない', () => {
    const segs = segmentsOf({ geometryType: 'spline', controlPoints: [[50, 130]] });
    expect(segs.length).toBeGreaterThan(2);
    expect([segs[0].x0, segs[0].y0]).toEqual([0, 100]);
    expect([segs.at(-1)?.x1, segs.at(-1)?.y1]).toEqual([100, 100]);
    for (const [i, seg] of segs.slice(1).entries()) expect([seg.x0, seg.y0]).toEqual([segs[i].x1, segs[i].y1]);
    expect(minDistToRoadSegments(50, 100, segs)).toBeGreaterThan(5);
  });

  it('高架は空ける距離を持たず、鉄道と端の無い線は含めない', () => {
    expect(segmentsOf({ elevationMode: 'viaduct' })[0]).toMatchObject({ x0: 0, clearanceHalf: undefined });
    expect(segmentsOf({ kind: 'rail' })).toEqual([]);
    expect(segmentsOf({ to: 'none' })).toEqual([]);
    expect(segmentsOf({ from: 'none' })).toEqual([]);
  });
});

describe('原点から離れた建物', () => {
  const [MX, MY] = [137, -58];

  /**
   * 道路を平行移動する
   * @param seg 道路
   * @returns 移した道路
   */
  const moved = (seg: RoadSegmentRef): RoadSegmentRef => ({
    ...seg,
    x0: seg.x0 + MX,
    y0: seg.y0 + MY,
    x1: seg.x1 + MX,
    y1: seg.y1 + MY,
  });

  /**
   * 多角形を平行移動する
   * @param poly 多角形
   * @param dx X の移動量
   * @param dy Y の移動量
   * @returns 移した多角形
   */
  const shifted = (poly: ReadonlyArray<Point>, dx: number, dy: number): Point[] =>
    poly.map(([x, y]) => [x + dx, y + dy]);

  // 四方と斜めの道路（建物は幅 24m・奥行 14m）
  const roads = [
    road([15, -40], [15, 40], 7),
    road([-16, -40], [-15, 40], 7),
    road([-40, 10], [40, 10.5], 6),
    road([-40, -11], [40, -10], 6),
    road([30, -10], [-5, 25], 8),
    road([-30, 8], [5, -27], 8),
  ];

  it.each(roads.map((seg, i) => [i, seg] as const))(
    '切り取り・後退は、場所を移しても同じ形になる（道路 %i）',
    (_i, seg) => {
      const rect: Point[] = [
        [-12, -7],
        [12, -7],
        [12, 7],
        [-12, 7],
      ];
      const at = clipPolygonByRoadClearances(rect, 0, 0, [seg]);
      const far = clipPolygonByRoadClearances(shifted(rect, MX, MY), MX, MY, [moved(seg)]);
      if (at === 'remove' || far === 'remove') throw new Error('建物は残る');
      expect(far.clipped).toBe(at.clipped);
      expect(rounded(shifted(far.poly, -MX, -MY))).toEqual(rounded(at.poly));
      // 切った後は、どの角も道路から決まった距離（5cm まで許す）だけ離れる
      for (const [x, y] of at.poly)
        expect(minDistToRoadSegments(x, y, [seg])).toBeGreaterThan(seg.clearanceHalf! - 0.051);

      const a = setbackBuildingFromSidewalk(0, 0, 24, 14, [seg]);
      const b = setbackBuildingFromSidewalk(MX, MY, 24, 14, [moved(seg)]);
      expect(rounded([[b.x - MX, b.y - MY, b.w, b.d]])).toEqual(rounded([[a.x, a.y, a.w, a.d]]));
    },
  );

  it('斜めの道路に沿った形も、場所を移しても同じになる', () => {
    for (const seg of roads.slice(4)) {
      const at = computeRoadAlignedPolygon(0, 0, 24, 14, [seg]) as Point[];
      const far = computeRoadAlignedPolygon(MX, MY, 24, 14, [moved(seg)]) as Point[];
      expect(at.length).toBeGreaterThan(4);
      expect(rounded(shifted(far, -MX, -MY))).toEqual(rounded(at));
    }
    // 長い方の半分 + 18m（30m）より近い道路に沿わせる
    const beyondShortSide = road([Math.SQRT2 * 28 + 30, -30], [Math.SQRT2 * 28 - 30, 30]);
    expect(computeRoadAlignedPolygon(0, 0, 24, 14, [beyondShortSide])).toBeDefined();
  });

  it('後退は、道路に近い向きの幅だけを、必要な分だけ縮める', () => {
    // 南東の斜めの道路。中心から道路までの向きは 45° で、X 方向を縮める
    const seg = road([30, -10], [-10, 30], 8);
    expect(setbackBuildingFromSidewalk(0, 0, 24, 14, [seg])).toEqual({
      x: expect.closeTo(-5, 9),
      y: 0,
      w: expect.closeTo(14, 9),
      d: 14,
    });
    // 1cm までの縮みは無視する
    expect(setbackBuildingFromSidewalk(0, 0, 24, 14, [road([20, -40], [20, 40], 8.01)])).toMatchObject({ w: 24 });
    expect(setbackBuildingFromSidewalk(0, 0, 24, 14, [road([20, -40], [20, 40], 8.02)]).w).toBeCloseTo(23.98, 9);
  });

  it('横長の建物では、長い方の半分の先まで道路を調べる', () => {
    expect(setbackBuildingFromSidewalk(0, 0, 40, 8, [road([22, -40], [22, 40], 5)])).toMatchObject({ w: 37, x: -1.5 });
    expect(setbackBuildingFromSidewalk(0, 0, 8, 40, [road([-40, 22], [40, 22], 5)])).toMatchObject({ d: 37, y: -1.5 });
  });
});
