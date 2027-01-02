import { describe, expect, it } from 'vitest';
import { buildRailLineTracks, pairRailArms, type RailArm, railTrackOffsets } from '../../../src/domain/rail/railLines';

/**
 * 接続点から角度の向きへ離れる線路の端
 * @param edgeId エッジ ID
 * @param deg 離れる向き [度]
 * @param trackCount 線路の本数
 * @returns 線路の端
 */
function arm(edgeId: string, deg: number, trackCount = 2): RailArm {
  const rad = (deg * Math.PI) / 180;
  return { edgeId, trackCount, dir: [Math.cos(rad), Math.sin(rad)] };
}

describe('線路の並び', () => {
  it('中心線をはさんで 3.2m 間隔に、左から順に並べる', () => {
    expect(railTrackOffsets(1)).toEqual([0]);
    expect(railTrackOffsets(2)).toEqual([-1.6, 1.6]);
    const expected = [-8, -4.8, -1.6, 1.6, 4.8, 8];
    for (const [i, x] of railTrackOffsets(6).entries()) expect(x).toBeCloseTo(expected[i], 9);
  });
});

describe('接続点での線路のつなぎ方', () => {
  it('2 本だけなら、向きや本数が違ってもつなぐ', () => {
    expect(pairRailArms([arm('a', 0, 2), arm('b', 60, 4)])).toEqual([['a', 'b']]);
  });

  it('1 本だけの端はつながない', () => {
    expect(pairRailArms([arm('a', 0)])).toEqual([]);
  });

  it('分岐では、いちばんまっすぐな組をつなぎ、残りはその点で終わる', () => {
    expect(pairRailArms([arm('branch', 20), arm('east', 0), arm('west', 180)])).toEqual([['east', 'west']]);
  });

  it('分岐では、少し曲がっていても本数が同じ組を優先する', () => {
    const arms = [arm('west', 180, 2), arm('branch', 0, 1), arm('main', 15, 2)];
    expect(pairRailArms(arms)).toEqual([['west', 'main']]);
  });

  it('十字に交わる 4 本は、向かい合う 2 組になる', () => {
    const arms = [arm('e', 0), arm('s', 90), arm('w', 180), arm('n', 270)];
    expect(pairRailArms(arms).map((p) => p.join())).toEqual(expect.arrayContaining(['e,w', 's,n']));
    expect(pairRailArms(arms)).toHaveLength(2);
  });

  it('分岐では、直角かそれより鋭く折り返す組は作らない', () => {
    expect(pairRailArms([arm('a', 0), arm('b', 30), arm('c', 80)])).toEqual([]);
  });
});

describe('列車が走る線路の組み立て', () => {
  /** 東へ 100m の区間 */
  const EAST = [
    { x: 0, y: 0, z: 0 },
    { x: 100, y: 0, z: 10 },
  ];

  it('1 本の線路は、組になる相手の無い 1 本の線路になる（往復で使う）', () => {
    expect(buildRailLineTracks('r', [{ points: EAST, trackCount: 1 }], false)).toEqual([
      { id: 'r', points: EAST, closed: false },
    ]);
  });

  it.each([2, 4, 6])('%i 本の線路は、左から 2 本ずつが上りと下りの組になる', (trackCount) => {
    const tracks = buildRailLineTracks('r', [{ points: EAST, trackCount }], false);
    expect(tracks).toHaveLength(trackCount);
    for (const [i, t] of tracks.entries()) {
      const up = i % 2 === 0;
      expect(t.id).toBe(`r#${i + 1}`);
      expect(t.pairedTrackId).toBe(`r#${up ? i + 2 : i}`);
      expect(t.points.map((p) => [p.x, p.z])).toEqual(
        up
          ? [
              [0, 0],
              [100, 10],
            ]
          : [
              [100, 10],
              [0, 0],
            ],
      );
      for (const p of t.points) expect(p.y).toBeCloseTo((i - (trackCount - 1) / 2) * 3.2, 9);
    }
  });

  it('本数が増える所では、中央寄りの線路へつなぎ、多い側の 15m で寄せる', () => {
    const next = [
      { x: 100, y: 0 },
      { x: 200, y: 0 },
    ];
    const sections = [
      { points: EAST, trackCount: 1 },
      { points: next, trackCount: 2 },
    ];
    const [track, ...rest] = buildRailLineTracks('r', sections, false);
    expect(rest).toEqual([]);
    expect(track.points.map((p) => [p.x, p.y])).toEqual([
      [0, 0],
      [100, 0],
      [115, -1.6],
      [200, -1.6],
    ]);
    // 逆順でも、多い側の端で寄せる
    const [back] = buildRailLineTracks(
      'r',
      [
        { points: EAST, trackCount: 2 },
        { points: next, trackCount: 1 },
      ],
      false,
    );
    expect(back.points.map((p) => [p.x, p.y])).toEqual([
      [0, -1.6],
      [85, -1.6],
      [100, 0],
      [200, 0],
    ]);
  });

  it('30m より短い区間では、区間の真ん中までで寄せる', () => {
    const short = [
      { x: 100, y: 0 },
      { x: 120, y: 0 },
    ];
    const sections = [
      { points: EAST, trackCount: 1 },
      { points: short, trackCount: 2 },
    ];
    const [track] = buildRailLineTracks('r', sections, false);
    expect(track.points.map((p) => p.x)).toEqual([0, 100, 110, 120]);
  });

  it('環状線は、出発点を重ねず、すべての辺から同じ距離だけ離す', () => {
    const corners = [
      [0, 0],
      [100, 0],
      [100, 100],
      [0, 100],
    ].map(([x, y]) => ({ x, y }));
    const sections = corners.map((p, i) => ({ points: [p, corners[(i + 1) % 4]], trackCount: 2 }));
    const [up, down] = buildRailLineTracks('r', sections, true);
    /**
     * 一辺 100m の正方形を内側へ縮めた四隅
     * @param d 縮める距離 [m]
     * @returns 四隅
     */
    const square = (d: number) => [
      [d, d],
      [100 - d, d],
      [100 - d, 100 - d],
      [d, 100 - d],
    ];
    expect([up.closed, down.closed]).toEqual([true, true]);
    for (const [i, [x, y]] of square(-1.6).entries()) {
      expect(up.points[i].x).toBeCloseTo(x, 6);
      expect(up.points[i].y).toBeCloseTo(y, 6);
    }
    for (const [i, [x, y]] of square(1.6).reverse().entries()) {
      expect(down.points[i].x).toBeCloseTo(x, 6);
      expect(down.points[i].y).toBeCloseTo(y, 6);
    }
    expect([up.points.length, down.points.length]).toEqual([4, 4]);
  });
});
