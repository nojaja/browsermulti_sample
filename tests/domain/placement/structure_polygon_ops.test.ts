import { describe, expect, it } from 'vitest';
import {
  clipPolygonHalfPlane,
  computePolygonCenterAndSize,
  insetPolygonRingUniform,
  outwardEdgeNormal,
  roundAcutePolygonCorners,
} from '../../../src/domain/placement/structures/PolygonOps';
import {
  clipPolygonByRoadClearances,
  computeRoadAlignedPolygon,
  isNearAnyRoad,
  minDistToRoadSegments,
  setbackBuildingFromSidewalk,
} from '../../../src/domain/placement/structures/RoadClearance';

type Ring = Array<[number, number]>;

/**
 * 軸に沿った長方形（反時計回り）
 * @param x0 左
 * @param y0 上
 * @param x1 右
 * @param y1 下
 * @returns 頂点列
 */
function rect(x0: number, y0: number, x1: number, y1: number): Ring {
  return [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
}

/**
 * 頂点列が期待値と一致することを確かめる
 * @param actual 実際の頂点列
 * @param expected 期待する頂点列
 */
function expectRing(
  actual: ReadonlyArray<readonly number[]> | undefined,
  expected: ReadonlyArray<readonly number[]>,
): void {
  expect(actual).toHaveLength(expected.length);
  for (const [i, [x, y]] of expected.entries()) {
    expect(actual?.[i][0]).toBeCloseTo(x, 4);
    expect(actual?.[i][1]).toBeCloseTo(y, 4);
  }
}

describe('敷地の多角形の計算', () => {
  const SQUARE = rect(0, 0, 10, 10);

  it('外接する長方形の中心と大きさを返す', () => {
    const triangle: Ring = [
      [2, 1],
      [8, 3],
      [4, 11],
    ];
    expect(computePolygonCenterAndSize(triangle)).toEqual({ x: 5, y: 6, w: 6, d: 10 });
  });

  it('重心へ向けて縮め、縮めすぎは 4 分の 1 で止める', () => {
    const diagonal = Math.hypot(5, 5);
    expectRing(insetPolygonRingUniform(SQUARE, diagonal / 2), rect(2.5, 2.5, 7.5, 7.5));
    expectRing(insetPolygonRingUniform(SQUARE, 100), rect(3.75, 3.75, 6.25, 6.25));
    expect(insetPolygonRingUniform(SQUARE, 0.001)).toEqual(SQUARE);
    // 半径 0.5m より小さい敷地は、半径 0.5m とみなす
    expectRing(insetPolygonRingUniform(rect(-0.1, -0.1, 0.1, 0.1), 0.25), rect(-0.05, -0.05, 0.05, 0.05));
  });

  it('辺の外向きの向きは、回る向きで反対になる', () => {
    expectRing([outwardEdgeNormal([1, 1], [4, 5], true)], [[0.8, -0.6]]);
    expectRing([outwardEdgeNormal([1, 1], [4, 5], false)], [[-0.8, 0.6]]);
    expect(outwardEdgeNormal([1, 1], [1, 1], true)).toEqual([1, 0]);
  });

  it('基準点から法線の向きに指定の距離を超えた部分を切り取る', () => {
    expectRing(clipPolygonHalfPlane(SQUARE, 5, 0, 1, 0, 2), rect(0, 0, 7, 10));
    expectRing(clipPolygonHalfPlane(SQUARE, 0, 5, 0, -1, -1), [
      [10, 6],
      [10, 10],
      [0, 10],
      [0, 6],
    ]);
    expect(clipPolygonHalfPlane(SQUARE, 5, 0, 1, 0, 5)).toEqual(SQUARE);
    expect(clipPolygonHalfPlane(SQUARE, 5, 0, 1, 0, -6)).toEqual([]);
  });

  it('30 度以下の角だけを、2m 手前から曲線で丸める', () => {
    // 原点の角は約 14 度。辺の長さは 20m と 20.6m
    const wedge: Ring = [
      [0, 0],
      [20, 5],
      [20, 0],
    ];
    const len = Math.hypot(20, 5);
    const end = [40 / len, 10 / len];
    const rounded = roundAcutePolygonCorners(wedge);
    expect(rounded).toHaveLength(7);
    expectRing([rounded[0], rounded[2], rounded[4]], [[2, 0], [(2 + end[0]) / 4, end[1] / 4], end]);
    expect(rounded.slice(5)).toEqual(wedge.slice(1));
    expect(roundAcutePolygonCorners(SQUARE)).toEqual(SQUARE);
    expect(roundAcutePolygonCorners(SQUARE, Math.PI / 2)).toHaveLength(20);
  });

  it('角の丸め方は、多角形の向きと位置によらない', () => {
    const wedge: Array<[number, number]> = [
      [0, 0],
      [10, 0],
      [9, 3],
    ];
    /**
     * (0.6, 0.8) の向きへ回してから、(20, 30) ずらす
     * @param p 点
     * @returns 動かした点
     */
    const move = (p: readonly [number, number]): [number, number] => [
      20 + 0.6 * p[0] - 0.8 * p[1],
      30 + 0.8 * p[0] + 0.6 * p[1],
    ];
    const want = roundAcutePolygonCorners(wedge).map(move);
    const got = roundAcutePolygonCorners(wedge.map(move));
    expect(want).toHaveLength(7);
    expect(got).toHaveLength(7);
    for (const [k, p] of got.entries()) {
      expect(p[0]).toBeCloseTo(want[k][0], 6);
      expect(p[1]).toBeCloseTo(want[k][1], 6);
    }
  });

  it('短い辺では、短い方の辺の 35% だけ手前から丸める', () => {
    const near = roundAcutePolygonCorners([
      [0, 0],
      [20, 1],
      [2, 0],
    ]);
    expectRing([near[0]], [[0.7, 0]]);
    const far = roundAcutePolygonCorners([
      [0, 0],
      [2, 0],
      [20, 1],
    ]);
    expectRing([far[4]], [[0.7, 0]]);
  });

  it('重なった頂点と、面にならない点列はそのまま返す', () => {
    const doubled: Ring = [
      [0, 0],
      [0, 0],
      [10, 0],
      [10, 10],
    ];
    expect(roundAcutePolygonCorners(doubled)).toEqual(doubled);
    expect(roundAcutePolygonCorners(doubled.slice(1, 3))).toEqual(doubled.slice(1, 3));
  });
});

describe('道路から建物までの離れ', () => {
  /** 東西の道路（中心から 10m は建物を置かない） */
  const EAST_WEST = { x0: -100, y0: 0, x1: 100, y1: 0, clearanceHalf: 10 };
  /** 南北の道路 */
  const NORTH_SOUTH = { x0: 0, y0: -100, x1: 0, y1: 100, clearanceHalf: 10 };
  const FREE = { ...EAST_WEST, clearanceHalf: undefined };

  it('道路側の辺だけを、離れが取れる位置まで下げる', () => {
    expect(setbackBuildingFromSidewalk(0, 12, 10, 10, [EAST_WEST])).toEqual({ x: 0, y: 13.5, w: 10, d: 7 });
    expect(setbackBuildingFromSidewalk(0, -12, 10, 10, [EAST_WEST])).toEqual({ x: 0, y: -13.5, w: 10, d: 7 });
    expect(setbackBuildingFromSidewalk(12, 0, 10, 10, [NORTH_SOUTH])).toEqual({ x: 13.5, y: 0, w: 7, d: 10 });
    expect(setbackBuildingFromSidewalk(-12, 0, 10, 10, [NORTH_SOUTH])).toEqual({ x: -13.5, y: 0, w: 7, d: 10 });
    expect(setbackBuildingFromSidewalk(12, 12, 10, 10, [EAST_WEST, NORTH_SOUTH])).toEqual({
      x: 13.5,
      y: 13.5,
      w: 7,
      d: 7,
    });
  });

  it('奥行は 4m より小さくしない。離れている建物・道路の真上・離れの指定が無い道路では変えない', () => {
    expect(setbackBuildingFromSidewalk(0, 8, 10, 10, [EAST_WEST])).toEqual({ x: 0, y: 11, w: 10, d: 4 });
    for (const [y, road] of [
      [15, EAST_WEST],
      [40, EAST_WEST],
      [0, EAST_WEST],
      [12, FREE],
    ] as const) {
      expect(setbackBuildingFromSidewalk(0, y, 10, 10, [road])).toEqual({ x: 0, y, w: 10, d: 10 });
    }
  });

  it('敷地の多角形から、道路に近い部分を切り取る', () => {
    const lot = rect(-5, 7, 5, 17);
    const result = clipPolygonByRoadClearances(lot, 0, 12, [FREE, EAST_WEST]);
    expect(result).toMatchObject({ clipped: true });
    const ys = result === 'remove' ? [] : result.poly.map((p) => p[1]);
    expect([ys.length, Math.min(...ys), Math.max(...ys)]).toEqual([4, 10, 17]);
    // 5cm までの食い込みは許す
    const near = rect(-5, 9.96, 5, 17);
    expect(clipPolygonByRoadClearances(near, 0, 13, [EAST_WEST])).toEqual({ poly: near, clipped: false });
  });

  it('敷地が残らないときと、中心が道路の上にあるときは建物を消す', () => {
    expect(clipPolygonByRoadClearances(rect(-5, 3, 5, 7), 0, 5, [EAST_WEST])).toBe('remove');
    expect(clipPolygonByRoadClearances(rect(-5, -5, 5, 5), 0, 0, [EAST_WEST])).toBe('remove');
  });

  it('最も近い道路までの距離で、道路のそばかを決める', () => {
    const roads = [{ ...EAST_WEST, y0: 30, y1: 30 }, NORTH_SOUTH];
    expect(minDistToRoadSegments(7, 0, roads)).toBe(7);
    expect(minDistToRoadSegments(7, 0, [])).toBe(Infinity);
    expect([isNearAnyRoad(7, 0, 7, roads), isNearAnyRoad(7, 0, 6.9, roads)]).toEqual([true, false]);
  });

  it('斜めの道路に面した角を、道路と平行に切り落とす', () => {
    // 道路は x + y = 30。角 (10, 10) から道路の向きに 3.8m 手前まで切る
    const road = { x0: 30, y0: 0, x1: 0, y1: 30 };
    const cut = 20 - 3.8 * Math.SQRT2 - 10;
    expectRing(computeRoadAlignedPolygon(0, 0, 20, 20, [road]), [
      [-10, 10],
      [cut, 10],
      [10, cut],
      [10, -10],
      [-10, -10],
    ]);
    // 小さい敷地では、対角の長さの 35% だけ切る（x + y = 6 − 12 × 0.35）
    const small = { x0: 20, y0: 0, x1: 0, y1: 20 };
    expectRing(computeRoadAlignedPolygon(0, 0, 6, 6, [small]), [
      [-3, 3],
      [-1.2, 3],
      [3, -1.2],
      [3, -3],
      [-3, -3],
    ]);
  });

  it('斜めの道路が無い・遠いときは、敷地の形を変えない', () => {
    expect(computeRoadAlignedPolygon(0, 12, 20, 20, [EAST_WEST])).toBeUndefined();
    // 届く範囲は、辺の半分 + 18m（28m）まで。x + y = 40 の道路は約 28.3m 先
    expect(computeRoadAlignedPolygon(0, 0, 20, 20, [{ x0: 40, y0: 0, x1: 0, y1: 40 }])).toBeUndefined();
    expect(computeRoadAlignedPolygon(0, 0, 20, 20, [{ x0: 39, y0: 0, x1: 0, y1: 39 }])).toHaveLength(5);
  });

  it('斜めの道路が 2 本あれば、近い方に合わせる', () => {
    const near = { x0: -28, y0: 0, x1: 0, y1: -28 };
    const far = { x0: 30, y0: 0, x1: 0, y1: 30 };
    for (const roads of [
      [near, far],
      [far, near],
    ]) {
      const ring = computeRoadAlignedPolygon(0, 0, 20, 20, roads);
      expect(ring).toContainEqual([10, 10]);
      expect(ring).not.toContainEqual([-10, -10]);
    }
  });
});
