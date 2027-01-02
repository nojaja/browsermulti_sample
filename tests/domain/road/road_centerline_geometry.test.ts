import { describe, expect, it } from 'vitest';
import {
  adaptiveBezierParams,
  densifyPolyline,
  evaluateEdgeCenterline,
  filletPolyline,
  intersectLines,
  offsetPolyline,
  pointAtDistance,
  polylineLength,
  quadraticBezierPoint,
  trimPolyline,
  type Vec2,
} from '../../../src/domain/road/centerline';
import { roadHalfWidth } from '../../../src/domain/road/profiles';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';

/**
 * 点列を小数 6 桁に丸める
 * @param pts 点列
 * @returns 丸めた点列
 */
const r6 = (pts: Vec2[]): number[][] => pts.map((p) => p.map((v) => Math.round(v * 1e6) / 1e6 + 0));

/** 東へ 10m、続けて南へ 10m の折れ線 */
const CORNER: Vec2[] = [
  [0, 0],
  [10, 0],
  [10, 10],
];

describe('曲線の分割', () => {
  it('真っすぐな曲線は、8 等分の 1 区間が 2m を超えるときだけ半分に分ける', () => {
    expect(adaptiveBezierParams([0, 0], [8, 0], [16, 0])).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => i / 8));
    expect(adaptiveBezierParams([0, 0], [8.5, 0], [17, 0])).toEqual(Array.from({ length: 17 }, (_, i) => i / 16));
  });

  it('短くても急に曲がる曲線は、1 区間の向きの変化が 4 度以下になるまで分ける', () => {
    const [a, c, b]: Vec2[] = [
      [0, 0],
      [3, 0],
      [3, 3],
    ];
    const ts = adaptiveBezierParams(a, c, b);
    /**
     * 曲線の向き（始点の東向きから終点の南向きまで単調に変わる）
     * @param t パラメータ
     * @returns 向き（度）
     */
    const heading = (t: number) => (Math.atan2(t, 1 - t) * 180) / Math.PI;
    const turns = ts.slice(1).map((t, i) => heading(t) - heading(ts[i]));
    expect(Math.min(...turns)).toBeGreaterThan(0);
    expect(Math.max(...turns)).toBeLessThanOrEqual(4);
    expect(ts[0]).toBe(0);
    expect(ts[ts.length - 1]).toBe(1);
    // 8 等分の端は約 8.1 度なので 4 等分、真ん中は約 14 度なので 4 等分以上になる
    expect(ts.length).toBeLessThanOrEqual(65);
  });

  it('どれだけ長くても 257 点までにする', () => {
    expect(adaptiveBezierParams([0, 0], [2000, 0], [4000, 0])).toHaveLength(257);
    // 終点へ向かって間延びする曲線は、一部の区間だけが分かれて上限に達する
    const uneven = adaptiveBezierParams([0, 0], [1, 0], [900, 0]);
    expect(uneven.length).toBeLessThanOrEqual(257);
    expect(uneven[uneven.length - 1]).toBe(1);
    expect(uneven.slice(1).every((t, i) => t > uneven[i])).toBe(true);
  });
});

describe('エッジの中心線', () => {
  const FROM = gnode('a', 0, 0);
  const TO = gnode('b', 20, 10);

  it('制御点が 1 点の曲線は、中央でその制御点に半分だけ寄る', () => {
    const pts = evaluateEdgeCenterline(
      gedge('e', 'a', 'b', { geometryType: 'spline', controlPoints: [[20, 0]] }),
      FROM,
      TO,
    );
    expect([pts[0], pts[pts.length - 1]]).toEqual([
      [0, 0],
      [20, 10],
    ]);
    // 0.25×始点 + 0.5×制御点 + 0.25×終点
    expect(r6(pts)).toContainEqual([15, 2.5]);
    expect(pts).toEqual(
      adaptiveBezierParams([0, 0], [20, 0], [20, 10]).map((t) => quadraticBezierPoint([0, 0], [20, 0], [20, 10], t)),
    );
  });

  it('制御点が複数の曲線は、隣り合う制御点の中点を通ってつながる', () => {
    const controlPoints: Vec2[] = [
      [10, 0],
      [10, 10],
      [20, 20],
    ];
    const pts = r6(evaluateEdgeCenterline(gedge('e', 'a', 'b', { geometryType: 'spline', controlPoints }), FROM, TO));
    expect(pts[0]).toEqual([0, 0]);
    expect(pts[pts.length - 1]).toEqual([20, 10]);
    for (const p of [
      [10, 5],
      [15, 15],
    ]) {
      expect(pts.filter((q) => q[0] === p[0] && q[1] === p[1])).toHaveLength(1);
    }
    // 区間ごとの中央: (0,0)-(10,0)-(10,5)、(10,5)-(10,10)-(15,15)、(15,15)-(20,20)-(20,10)
    expect(pts).toContainEqual([7.5, 1.25]);
    expect(pts).toContainEqual([11.25, 10]);
    expect(pts).toContainEqual([18.75, 16.25]);
  });

  it('制御点の無い線は両端だけ、折れ線は道路の半幅 + 1m（最小 7m）の丸みを付ける', () => {
    expect(evaluateEdgeCenterline(gedge('e', 'a', 'b'), FROM, TO)).toEqual([
      [0, 0],
      [20, 10],
    ]);
    expect(evaluateEdgeCenterline(gedge('e', 'a', 'b', { geometryType: 'spline' }), FROM, TO)).toHaveLength(2);
    const far = gnode('b', 100, 100);
    for (const roadProfile of ['R1_1L', 'R2_4L'] as const) {
      const pts = evaluateEdgeCenterline(gedge('e', 'a', 'b', { roadProfile, controlPoints: [[100, 0]] }), FROM, far);
      expect(100 - pts[1][0]).toBeCloseTo(Math.max(7, roadHalfWidth(roadProfile) + 1), 9);
    }
    expect(roadHalfWidth('R1_1L') + 1).toBeLessThan(7);
    expect(roadHalfWidth('R2_4L') + 1).toBeGreaterThan(7);
  });
});

describe('折れ線の上の位置', () => {
  it('始点からの距離の位置と向きを返し、範囲外は端に留める', () => {
    expect(polylineLength(CORNER)).toBe(20);
    expect(pointAtDistance(CORNER, 4)).toEqual({ point: [4, 0], tangent: [1, 0] });
    expect(pointAtDistance(CORNER, 10)).toEqual({ point: [10, 0], tangent: [1, 0] });
    expect(pointAtDistance(CORNER, 13)).toEqual({ point: [10, 3], tangent: [0, 1] });
    expect(pointAtDistance(CORNER, -5)).toEqual({ point: [0, 0], tangent: [1, 0] });
    expect(pointAtDistance(CORNER, 99)).toEqual({ point: [10, 10], tangent: [0, 1] });
  });

  it('点が足りないときと、同じ点が続くときも向きを返す', () => {
    expect(pointAtDistance([], 3)).toEqual({ point: [0, 0], tangent: [1, 0] });
    expect(pointAtDistance([[4, 5]], 3)).toEqual({ point: [4, 5], tangent: [1, 0] });
    const repeated: Vec2[] = [
      [0, 0],
      [0, 0],
      [0, 10],
    ];
    expect(pointAtDistance(repeated, 0)).toEqual({ point: [0, 0], tangent: [0, 1] });
  });

  it('両端を切り詰め、途中の点は残った範囲の中だけ残す', () => {
    const line: Vec2[] = [
      [0, 0],
      [4, 0],
      [7, 0],
      [10, 0],
    ];
    expect(r6(trimPolyline(line, 2, 1))).toEqual([
      [2, 0],
      [4, 0],
      [7, 0],
      [9, 0],
    ]);
    expect(r6(trimPolyline(line, 4, 3))).toEqual([
      [4, 0],
      [7, 0],
    ]);
    expect(r6(trimPolyline(line, -2, -3))).toEqual(line);
  });

  it('切り詰める長さの合計が全長の 98% を超えるときは、同じ比率で縮める', () => {
    const line: Vec2[] = [
      [0, 0],
      [10, 0],
    ];
    // 9.8m を 1:3 に分ける
    expect(r6(trimPolyline(line, 5, 15))).toEqual([
      [2.45, 0],
      [2.65, 0],
    ]);
    expect(r6(trimPolyline(line, 4, 5.7))).toEqual([
      [4, 0],
      [4.3, 0],
    ]);
  });

  it('1 区間が上限以下になる最小の数で等分する', () => {
    expect(r6(densifyPolyline(CORNER, 5))).toEqual([
      [0, 0],
      [5, 0],
      [10, 0],
      [10, 5],
      [10, 10],
    ]);
    expect(densifyPolyline(CORNER, 4.9)).toHaveLength(7);
    expect(densifyPolyline(CORNER, 100)).toEqual(CORNER);
    expect(densifyPolyline([[3, 4]], 1)).toEqual([[3, 4]]);
    expect(densifyPolyline([], 1)).toEqual([]);
  });

  it('最大区間長の 512 倍を超える線は、間隔を広げて 512 区間に収める', () => {
    /**
     * 東へまっすぐな線を 6m 以下に細分化した点の X
     * @param len 長さ
     * @returns X の並び
     */
    const xs = (len: number) =>
      densifyPolyline(
        [
          [0, 0],
          [len, 0],
        ],
        6,
      ).map((p) => p[0]);
    expect(xs(3072)).toHaveLength(513);
    expect(xs(3072)[1]).toBe(6);
    expect(xs(6144)).toHaveLength(513);
    expect(xs(6144)[1]).toBe(12);
  });
});

describe('折れ線のオフセット', () => {
  it('曲がり角では、両側の線から同じ距離だけ離れた点にする', () => {
    expect(r6(offsetPolyline(CORNER, 1))).toEqual([
      [0, 1],
      [9, 1],
      [9, 10],
    ]);
    expect(r6(offsetPolyline(CORNER, -2))).toEqual([
      [0, -2],
      [12, -2],
      [12, 10],
    ]);
  });

  it('鋭い角でも、離す距離は 2 倍までにする', () => {
    const angle = (150 * Math.PI) / 180;
    const sharp: Vec2[] = [
      [0, 0],
      [10, 0],
      [10 + 10 * Math.cos(angle), 10 * Math.sin(angle)],
    ];
    const [x, y] = offsetPolyline(sharp, 1)[1];
    // 両側の法線（90 度と 240 度）の真ん中の 165 度へ 2m
    expect(x).toBeCloseTo(10 + 2 * Math.cos((165 * Math.PI) / 180), 9);
    expect(y).toBeCloseTo(2 * Math.sin((165 * Math.PI) / 180), 9);
  });

  it('同じ点が続く所は隣の区間の向きを使い、向きが決まらない点は動かさない', () => {
    const repeated: Vec2[] = [
      [0, 0],
      [10, 0],
      [10, 0],
      [20, 0],
    ];
    expect(r6(offsetPolyline(repeated, 3))).toEqual([
      [0, 3],
      [10, 3],
      [10, 3],
      [20, 3],
    ]);
    expect(offsetPolyline([[5, 6]], 3)).toEqual([[5, 6]]);
  });
});

describe('折れ点の角丸め', () => {
  it('折れ点の手前と先の、半径の距離の点の間を 5 度ごとの曲線でつなぐ', () => {
    const pts = r6(filletPolyline(CORNER, 2));
    // 90 度 ÷ 5 度 = 18 区間（19 点）と両端
    expect(pts).toHaveLength(21);
    expect([pts[0], pts[1], pts[10], pts[19], pts[20]]).toEqual([
      [0, 0],
      [8, 0],
      [9.5, 0.5],
      [10, 2],
      [10, 10],
    ]);
  });

  it('半径は両隣の区間の短い方の半分までにし、つながった丸みの間に同じ点を残さない', () => {
    const zigzag: Vec2[] = [
      [0, 0],
      [10, 0],
      [10, 6],
      [30, 6],
    ];
    const pts = r6(filletPolyline(zigzag, 50));
    expect(pts[1]).toEqual([7, 0]);
    expect(pts.filter(([x, y]) => x === 10 && y === 3)).toHaveLength(1);
    expect(pts[pts.length - 2]).toEqual([13, 6]);
    expect(pts).toHaveLength(2 + 19 + 18);
  });

  it('わずかな折れは 2 区間で丸め、真っすぐな点はそのまま残す', () => {
    const bent: Vec2[] = [
      [0, 0],
      [10, 0],
      [20, 0.5],
    ];
    expect(filletPolyline(bent, 2)).toHaveLength(5);
    const straight: Vec2[] = [
      [0, 0],
      [10, 0],
      [20, 0],
    ];
    expect(filletPolyline(straight, 2)).toEqual(straight);
  });

  it('同じ点は 1 つにまとめる', () => {
    const twice: Vec2[] = [
      [0, 0],
      [0, 0],
      [10, 0],
      [10, 0],
    ];
    expect(filletPolyline(twice, 2)).toEqual([
      [0, 0],
      [10, 0],
    ]);
  });
});

describe('2 直線の交点', () => {
  it('それぞれの通過点から、向きの何倍進んだ所で交わるかを返す', () => {
    // (0,0) から東、(5,-3) から南 → (5, 0)
    expect(intersectLines([0, 0], [1, 0], [5, -3], [0, 1])).toEqual({ s: 5, r: 3 });
    expect(intersectLines([0, 0], [2, 0], [5, -3], [0, 1])).toEqual({ s: 2.5, r: 3 });
    // (1,1) から (1,1) 向き、(7,1) から (-1,2) 向き → (5, 5)
    expect(intersectLines([1, 1], [1, 1], [7, 1], [-1, 2])).toEqual({ s: 4, r: 2 });
  });

  it('平行なら null', () => {
    expect(intersectLines([0, 0], [1, 2], [5, 0], [-2, -4])).toBeNull();
  });
});
