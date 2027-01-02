import { describe, expect, it } from 'vitest';
import {
  exposedWalls,
  isInsideBand,
  mergePieces,
  type RailBand,
  type StationPiece,
  splitByBand,
} from '../../../src/domain/placement/structures/StationPieces';
import type { Vec2 } from '../../../src/domain/road/centerline';

/**
 * 長方形
 * @param x0 西の端
 * @param y0 北の端
 * @param x1 東の端
 * @param y1 南の端
 * @param ceiling 高さの上限
 * @returns 長方形
 */
function piece(x0: number, y0: number, x1: number, y1: number, ceiling = Infinity): StationPiece {
  return { x0, y0, x1, y1, ceiling };
}

/**
 * 半幅 5m・高さの上限 6m の帯
 * @param line 中心線
 * @returns 帯
 */
function band(...line: Vec2[]): RailBand {
  return { line, half: 5, ceiling: 6 };
}

/**
 * 長方形の座標と高さの上限（小数の誤差を丸める）
 * @param pieces 長方形
 * @returns [西, 北, 東, 南, 上限] の並び
 */
function rows(pieces: readonly StationPiece[]): number[][] {
  return pieces.map((p) => [p.x0, p.y0, p.x1, p.y1, p.ceiling].map((v) => Math.round(v * 1000) / 1000));
}

/** 40m × 20m の敷地 */
const SITE = piece(0, 0, 40, 20);

describe('線路の帯で駅の敷地を分ける', () => {
  it('中心線から半幅より近い点だけを、帯の中とみなす', () => {
    const b = band([0, 0], [0, 100]);
    expect([4.9, 5, -4.9].map((x) => isInsideBand([x, 50], b))).toEqual([true, false, true]);
  });

  it('南北の線路では、左・帯の下・右に分け、帯の下だけ高さを抑える', () => {
    expect(rows(splitByBand(SITE, band([20, -10], [20, 30])))).toEqual([
      [0, 0, 15, 20, Infinity],
      [15, 0, 25, 20, 6],
      [25, 0, 40, 20, Infinity],
    ]);
    const low = splitByBand(piece(0, 0, 40, 20, 4), band([20, -10], [20, 30]));
    expect(low.map((p) => p.ceiling)).toEqual([4, 4, 4]);
  });

  it('東西の線路では、北・帯の下・南に分ける', () => {
    expect(rows(splitByBand(SITE, band([-10, 9], [50, 9])))).toEqual([
      [0, 0, 40, 4, Infinity],
      [0, 4, 40, 14, 6],
      [0, 14, 40, 20, Infinity],
    ]);
  });

  it('斜めの線路では、敷地の中で帯が占める幅いっぱいを帯の下にする', () => {
    // 45 度の帯の横幅は、半幅の √2 倍
    expect(rows(splitByBand(SITE, band([0, -10], [40, 30])))).toEqual([
      [0, 0, 2.929, 20, Infinity],
      [2.929, 0, 37.071, 20, 6],
      [37.071, 0, 40, 20, Infinity],
    ]);
  });

  it('残りの幅が 2.4m に満たない側は、帯の下に含める', () => {
    /**
     * 線路の位置ごとの、東西の区切り
     * @param x 線路の位置
     * @returns 長方形ごとの西と東の端
     */
    const cuts = (x: number): number[][] =>
      rows(splitByBand(SITE, band([x, -10], [x, 30]))).map(([x0, , x1]) => [x0, x1]);
    expect(cuts(7.5)).toEqual([
      [0, 2.5],
      [2.5, 12.5],
      [12.5, 40],
    ]);
    expect(cuts(7.3)).toEqual([
      [0, 12.3],
      [12.3, 40],
    ]);
    expect(cuts(32.7)).toEqual([
      [0, 27.7],
      [27.7, 40],
    ]);
  });

  it.each<[string, RailBand]>([
    ['東の端に接するだけ', band([45, -10], [45, 30])],
    ['西の端に接するだけ', band([-5, -10], [-5, 30])],
    ['南へ外れている', band([20, 30], [20, 90])],
    ['北の端で終わる', band([20, -90], [20, 0])],
  ])('帯が掛からなければ分けない（%s）', (_label, b) => {
    expect(splitByBand(SITE, b)).toEqual([SITE]);
  });

  it('曲がる線路は、敷地にいちばん近い区間の向きで分ける', () => {
    const fromWest = splitByBand(SITE, band([-100, 10], [30, 10], [30, 200]));
    expect(rows(fromWest).map((r) => [r[1], r[3]])).toEqual([
      [0, 5],
      [5, 15],
      [15, 20],
    ]);
    const farTurn = splitByBand(SITE, band([-100, -60], [20, -60], [20, 200]));
    expect(rows(farTurn).map((r) => [r[0], r[2]])).toEqual([
      [0, 15],
      [15, 25],
      [25, 40],
    ]);
  });
});

describe('駅の区画をつなぐ', () => {
  it('横に接する区画をつなぎ、同じ幅になった上下の区画もつなぐ', () => {
    const pieces = [piece(10, 0, 20, 5), piece(0, 5, 20, 12), piece(0, 0, 10, 5)];
    expect(rows(mergePieces(pieces))).toEqual([[0, 0, 20, 12, Infinity]]);
    expect(pieces[2]).toEqual(piece(0, 0, 10, 5));
  });

  it.each<[string, StationPiece]>([
    ['すき間がある', piece(10.1, 0, 20, 5)],
    ['北の端がずれている', piece(10, 1, 20, 5)],
    ['南の端がずれている', piece(10, 0, 20, 6)],
  ])('ぴったり並んでいなければつながない（%s）', (_label, other) => {
    expect(mergePieces([piece(0, 0, 10, 5), other])).toHaveLength(2);
  });
});

describe('駅ビルの外に面した壁', () => {
  /**
   * 外に面した壁（-0 を 0 にそろえる）
   * @param p 長方形
   * @param others 同じ棟のほかの長方形
   * @returns [始点, 終点, 外向きの法線] の並び
   */
  function walls(p: StationPiece, ...others: StationPiece[]): number[][][] {
    return exposedWalls(p, [p, ...others]).map((w) => [w.from, w.to, w.normal].map((v) => v.map((n) => n + 0)));
  }
  const EAST = [
    [10, 0],
    [10, 6],
    [1, 0],
  ];
  const REST = [
    [
      [0, 0],
      [0, 6],
      [-1, 0],
    ],
    [
      [0, 6],
      [10, 6],
      [0, 1],
    ],
    [
      [10, 0],
      [0, 0],
      [0, -1],
    ],
  ];

  it('1 つだけなら、東・西・南・北の 4 面とも外に面する', () => {
    expect(walls(piece(0, 0, 10, 6))).toEqual([EAST, ...REST]);
  });

  it('ほかの区画に接する部分を除き、残りを分けて返す', () => {
    const east = walls(piece(0, 0, 10, 6), piece(10, 3, 15, 3.5), piece(10, 1, 20, 4)).slice(0, -3);
    expect(east).toEqual([
      [
        [10, 0],
        [10, 1],
        [1, 0],
      ],
      [
        [10, 4],
        [10, 6],
        [1, 0],
      ],
    ]);
    expect(walls(piece(0, 0, 10, 6), piece(10, -1, 20, 7))).toEqual(REST);
  });

  it('同じ線上でも、辺の先にある区画までは壁を延ばさない', () => {
    const p = piece(0, 0, 10, 6);
    expect(walls(p, piece(10, 20, 20, 30))).toEqual([EAST, ...REST]);
    expect(walls(p, piece(10, -30, 20, -20))).toEqual([EAST, ...REST]);
  });

  it('角だけで接する区画や、離れた区画では除かない', () => {
    const p = piece(0, 0, 10, 6);
    expect(walls(p, piece(10, 6, 20, 9), piece(10, -5, 20, 0), piece(11, 0, 20, 6))).toEqual([EAST, ...REST]);
  });
});

describe('途中で曲がる線路の帯', () => {
  /** 東へ 100m 進み、南へ 100m 曲がる線路 */
  const corner = band([0, 0], [100, 0], [100, 100]);

  it('敷地の近くの区間の向きで切り分ける', () => {
    // 東西の区間の近く: 南北に 3 つ
    expect(rows(splitByBand(piece(40, -12, 60, 22), corner))).toEqual([
      [40, -12, 60, -5, Infinity],
      [40, -5, 60, 5, 6],
      [40, 5, 60, 22, Infinity],
    ]);
    // 南北の区間の近く: 東西に 3 つ
    expect(rows(splitByBand(piece(85, 50, 135, 80), corner))).toEqual([
      [85, 50, 95, 80, Infinity],
      [95, 50, 105, 80, 6],
      [105, 50, 135, 80, Infinity],
    ]);
  });

  it('幅がちょうど 2.4m 残れば駅ビルを建て、それより狭ければ線路の下に含める', () => {
    const line = band([20, -10], [20, 30]);
    expect(rows(splitByBand(piece(15 - 2.4, 0, 40, 20), line)).map((r) => r[0])).toEqual([12.6, 15, 25]);
    expect(rows(splitByBand(piece(12.7, 0, 27.3, 20), line))).toEqual([[12.7, 0, 27.3, 20, 6]]);
  });
});
