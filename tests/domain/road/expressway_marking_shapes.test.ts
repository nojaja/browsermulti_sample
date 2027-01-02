/**
 * 高速道路の標示の形と、標識・標高の求め方（road_geometry_and_junction §9.7）
 */
import { describe, expect, it } from 'vitest';
import { polylineLength, type Vec2 } from '../../../src/domain/road/centerline';
import {
  type ExpresswayEnd,
  expresswayEnd,
  heightAt,
  planCurveZebra,
  planExpresswayMarkings,
  planExpresswaySigns,
} from '../../../src/domain/road/expressway';
import { edgeLineOffset } from '../../../src/domain/road/roadLanes';
import type { MapEdge } from '../../../src/domain/schema/mapSchema';
import { gedge } from '../../helpers/world/roadGraphWorld';

const PLAIN_END: ExpresswayEnd = { hasGroundRoad: false, exitName: undefined };
const DECK = { roadClass: 'expressway', elevationMode: 'viaduct', roadProfile: 'R1_2L' } as const;

/**
 * 高速道路の線
 * @param patch 上書きする項目
 * @returns 線
 */
const lineOf = (patch: Partial<MapEdge> = {}): MapEdge => gedge('d', 'a', 'b', { ...DECK, ...patch });

/**
 * 点を 1µm 単位に丸める
 * @param points 点
 * @returns 丸めた点
 */
const round = (points: readonly Vec2[]): number[][] => points.map((p) => p.map((v) => Math.round(v * 1e6) / 1e6 + 0));

describe('線の上の標高', () => {
  it('折れ線に沿った距離で補間し、終点より先は終点の高さにする', () => {
    const pts: Vec2[] = [
      [0, 0],
      [0, 0],
      [10, 0],
      [10, 30],
    ];
    const zs = [1, 1, 6, 12];
    // 始点が重なっていても、始点の高さになる
    expect([0, 4, 10, 25, 40, 99].map((s) => heightAt(pts, zs, s))).toEqual([1, 3, 6, 9, 12, 12]);
  });
});

describe('線の端の情報', () => {
  it('地上の一般道だけを数え、名前の無い出入口は空の名前にする', () => {
    const line = lineOf();
    const rail = gedge('r', 'b', 'c', { kind: 'rail' });
    const ramp = gedge('ramp', 'b', 'c', { ...DECK, elevationMode: 'ramp' });
    expect(expresswayEnd(line, [line, rail], 3)).toEqual({ hasGroundRoad: false, exitName: undefined, setback: 3 });
    expect(expresswayEnd(line, [line, ramp], 0).exitName).toBe('');
    expect(expresswayEnd(line, [line, gedge('road', 'b', 'c')], 0).hasGroundRoad).toBe(true);
  });
});

describe('合流の矢印', () => {
  /**
   * 合流の矢印
   * @param patch 線の項目
   * @param side 寄っていく側
   * @param length 線の長さ
   * @returns 矢印
   */
  const arrowsOf = (patch: Partial<MapEdge>, side: 1 | -1, length = 100) => {
    const merging = { ...PLAIN_END, mergeSide: side };
    const ends =
      patch.onewayDirection === 'backward' ? ([merging, PLAIN_END] as const) : ([PLAIN_END, merging] as const);
    return planExpresswayMarkings(lineOf(patch), length, ends).shapes;
  };

  it.each([1, -1] as const)('長さ 5m の矢印を、寄っていく側（%s）へ 0.35 rad 傾ける', (side) => {
    const [arrow] = arrowsOf({ onewayDirection: 'forward' }, side);
    const [c, s] = [Math.cos(0.35), Math.sin(0.35) * side];
    /**
     * まっすぐな矢印の点を、寄っていく側へ傾ける
     * @param points 点
     * @returns 傾けた点
     */
    const lean = (points: Vec2[]): number[][] =>
      round(points.map((p): Vec2 => [p[0] * c + p[1] * s, p[1] * c - p[0] * s]));
    const [shaft, head] = arrow.polys;
    expect(round(head as Vec2[])).toEqual(
      lean([
        [-0.45, 0.9],
        [0.45, 0.9],
        [0, 2.5],
      ]),
    );
    expect(round(shaft as Vec2[])).toEqual(
      lean([
        [-0.11, -2.5],
        [0.11, -2.5],
        [0.11, 0.9],
        [-0.11, 0.9],
      ]),
    );
  });

  it('口元の 15m と 35m 手前に、走る向きの車線ごとに置く', () => {
    const forward = arrowsOf({ onewayDirection: 'forward' }, 1);
    expect(forward.map((a) => a.s)).toEqual([85, 85, 65, 65]);
    const backward = arrowsOf({ onewayDirection: 'backward' }, 1);
    expect(backward.map((a) => a.s)).toEqual([15, 15, 35, 35]);
    // 4 車線の道では、進む側の 2 車線だけに置く
    expect(arrowsOf({ onewayDirection: 'forward', roadProfile: 'R2_4L' }, 1)).toHaveLength(4);
  });

  it('線が 60m に満たなければ置かない', () => {
    expect(arrowsOf({ onewayDirection: 'forward' }, 1, 60)).toHaveLength(4);
    expect(arrowsOf({ onewayDirection: 'forward' }, 1, 59.9)).toEqual([]);
  });

  it('両端の停止線の間が残らない短い出入口には、中央線を引かない', () => {
    const ramp = lineOf({ elevationMode: 'ramp' });
    const end = { ...PLAIN_END, setback: 6 };
    expect(planExpresswayMarkings(ramp, 11, [end, end]).strips).toEqual([]);
    expect(planExpresswayMarkings(ramp, 14, [end, end]).strips).toMatchObject([{ s0: 6, s1: 8 }]);
  });
});

describe('カーブのゼブラの形', () => {
  /**
   * 直線 40m・半径 50m で 50m のカーブ・直線 40m（1m ごとの点）
   * @param turn 曲がる向き（右 = 1、左 = -1）
   * @param straight 前後の直線の長さ
   * @param arc カーブの長さ
   * @returns 中心線
   */
  function curve(turn: 1 | -1, straight: number, arc: number): Vec2[] {
    const pts: Vec2[] = [[0, 0]];
    for (let i = 0; i < straight * 2 + arc; i++) {
      const turned = Math.min(arc, Math.max(0, i + 0.5 - straight));
      const angle = (turned / 50) * turn;
      const [x, y] = pts[i];
      pts.push([x + Math.cos(angle), y + Math.sin(angle)]);
    }
    return pts;
  }
  const EDGE_LINE = edgeLineOffset('R1_2L');

  it.each([
    [
      1,
      -1,
      [
        [-0.65, 0.175],
        [0.65, -0.625],
        [0.65, -0.175],
        [-0.65, 0.625],
      ],
      [0.59, 0.71],
    ],
    [
      -1,
      1,
      [
        [-0.65, -0.625],
        [0.65, 0.175],
        [0.65, 0.625],
        [-0.65, -0.175],
      ],
      [-0.71, -0.59],
    ],
  ] as const)('曲がる向き %s では、外側（%s）に斜めの縞と、内側の縁の線を置く', (turn, outer, stripe, line) => {
    const marks = planCurveZebra(lineOf(), curve(turn, 40, 50));
    // カーブ（40〜90m）の前後 12m から始め、幅 25cm に満たない両端は省く
    expect(marks.map((m) => Math.round(m.s))).toEqual(Array.from({ length: 34 }, (_, i) => 32 + i * 2));
    const middle = marks.find((m) => Math.round(m.s) === 64)!;
    expect(middle.offset).toBeCloseTo(outer * (EDGE_LINE - 0.65), 6);
    expect(round(middle.polys[0] as Vec2[])).toEqual(stripe);
    expect(round(middle.polys[1] as Vec2[])).toEqual([
      [line[0], -1],
      [line[1], -1],
      [line[1], 1],
      [line[0], 1],
    ]);
    // 端から 4m の縞は、幅もずれも 3 分の 1 にする
    const first = marks[0].polys[0] as Vec2[];
    expect(first[0][0]).toBeCloseTo(-0.65 / 3, 5);
    expect(first[0][1]).toBeCloseTo(-0.225 - (outer * 0.4) / 3, 5);
    expect(marks[0].offset).toBeCloseTo(outer * (EDGE_LINE - 0.65 / 3), 5);
  });

  it('線の端まで続くカーブでは、線の中に収めて端を細くする', () => {
    const pts = curve(1, 0, 60);
    const marks = planCurveZebra(lineOf(), pts);
    expect(polylineLength(pts)).toBeCloseTo(60, 6);
    expect(marks.map((m) => Math.round(m.s))).toEqual(Array.from({ length: 27 }, (_, i) => 4 + i * 2));
    const widths = marks.map((m) => m.polys[0][1][0] - m.polys[0][0][0]);
    expect(widths[0]).toBeCloseTo(1.3 / 3, 5);
    expect(widths.at(-1)).toBeCloseTo(1.3 / 3, 5);
  });
});

describe('最高速度の標識と出口の標識', () => {
  it.each([
    [160, ['exit']],
    [170, ['exit', 'speed_limit']],
  ])('長さ %sm の線では、出口の標識から 20m 以上離れるときだけ最高速度を置く', (length, kinds) => {
    const pts: Vec2[] = [
      [0, 0],
      [length, 0],
    ];
    const exit = { ...PLAIN_END, exitName: '試験' };
    const signs = planExpresswaySigns(lineOf({ onewayDirection: 'forward' }), pts, [0, 0], [PLAIN_END, exit]);
    expect(signs.map((s) => s.kind)).toEqual(kinds);
  });
});
