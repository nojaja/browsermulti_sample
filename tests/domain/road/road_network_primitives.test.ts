import { describe, expect, it, vi } from 'vitest';
import type { Vec2 } from '../../../src/domain/road/centerline';
import { emitEdgeOuterGapWalls } from '../../../src/domain/road/network/GapWalls';
import { emitJunctionOutlines } from '../../../src/domain/road/network/JunctionSurfaces';
import {
  computeRailBallastHalfWidth,
  type GroundNodeLevel,
  holdBackwards,
  SIDEWALK_SURFACE_OFFSET,
  type Sinks,
  TriangleSink,
} from '../../../src/domain/road/network/NetworkTypes';
import { triangulate } from '../../../src/domain/road/network/PolygonTriangulation';
import type { LayoutNode } from '../../../src/domain/road/roadLayout';
import type { RetainingWallDescriptor } from '../../../src/domain/schema/mapSchema';
import type { TerrainSurface } from '../../../src/domain/terrain/terrainSurface';

describe('舗装の三角形分割', () => {
  /** L 字（面積 7。へこんだ角は (1, 1)） */
  const L_SHAPE: Vec2[] = [
    [0, 0],
    [4, 0],
    [4, 1],
    [1, 1],
    [1, 4],
    [0, 4],
  ];

  /**
   * 三角形の符号付き面積
   * @param poly 多角形
   * @param tri 頂点の番号
   * @returns 面積
   */
  function area(poly: Vec2[], tri: readonly number[]): number {
    const [a, b, c] = tri.map((i) => poly[i]);
    return ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
  }

  it.each([
    ['反時計回り', 1],
    ['時計回り', -1],
  ])('へこんだ形も、%sのまま、はみ出さずに分ける', (_label, sign) => {
    const poly = sign === 1 ? L_SHAPE : [...L_SHAPE].reverse();
    const tris = triangulate(poly);
    expect(tris).toHaveLength(4);
    const areas = tris.map((t) => area(poly, t) * sign);
    expect(Math.min(...areas)).toBeGreaterThan(0);
    expect(areas.reduce((a, b) => a + b, 0)).toBeCloseTo(7, 9);
    for (const t of tris) {
      const [x, y] = [0, 1].map((k) => (poly[t[0]][k] + poly[t[1]][k] + poly[t[2]][k]) / 3);
      expect(x < 1 || y < 1).toBe(true);
    }
  });

  it.each<[string, Vec2[], number[]]>([
    // どれも最初に調べる角は (0, 0)。両隣は (0, 4) と (4, 0)
    [
      '手前の辺の外側',
      [
        [0, 0],
        [4, 0],
        [6, 8],
        [-4, 8],
        [-2, 2],
        [0, 4],
      ],
      [5, 0, 1],
    ],
    [
      '先の辺の外側',
      [
        [0, 0],
        [4, 0],
        [2, -2],
        [8, -4],
        [8, 6],
        [0, 4],
      ],
      [5, 0, 1],
    ],
    [
      '切り口の外側',
      [
        [0, 0],
        [4, 0],
        [3, 3],
        [6, 2],
        [6, 6],
        [0, 4],
      ],
      [5, 0, 1],
    ],
    [
      '切り口の上',
      [
        [0, 0],
        [4, 0],
        [2, 2],
        [6, 2],
        [6, 6],
        [0, 4],
      ],
      [0, 1, 2],
    ],
    [
      '三角形の内側',
      [
        [0, 0],
        [4, 0],
        [1, 1],
        [6, 2],
        [6, 6],
        [0, 4],
      ],
      [0, 1, 2],
    ],
  ])('先頭から順に、ほかの頂点に掛からない角を切り落とす（%sに頂点がある）', (_label, poly, first) => {
    const tris = triangulate(poly);
    expect(tris[0]).toEqual(first);
    expect(tris).toHaveLength(4);
    const n = poly.length;
    const shoelace = poly.reduce((s, p, i) => s + p[0] * poly[(i + 1) % n][1] - p[1] * poly[(i + 1) % n][0], 0) / 2;
    const areas = tris.map((t) => area(poly, t));
    expect(Math.min(...areas)).toBeGreaterThan(0);
    expect(areas.reduce((p, q) => p + q, 0)).toBeCloseTo(shoelace, 9);
  });

  it('三角形はそのまま、2 点以下は空、面にならない点列は最初の点からの扇形にする', () => {
    expect(triangulate(L_SHAPE.slice(0, 3))).toEqual([[0, 1, 2]]);
    expect([0, 1, 2].map((n) => triangulate(L_SHAPE.slice(0, n)))).toEqual([[], [], []]);
    const line: Vec2[] = [
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
    ];
    expect(triangulate(line)).toEqual([
      [0, 1, 2],
      [0, 2, 3],
    ]);
  });
});

describe('路面と地形の段差をふさぐ壁', () => {
  const LINE: Vec2[] = [
    [0, 0],
    [10, 0],
  ];

  /**
   * 東西の道路の南 2m の縁に作られる壁
   * @param centerZs 両端の路面の高さ
   * @param ground 地面の高さ
   * @param pts 中心線
   * @returns 壁
   */
  function walls(centerZs: number[], ground = 0, pts = LINE): RetainingWallDescriptor[] {
    const out: RetainingWallDescriptor[] = [];
    const surface = { meshHeightAt: vi.fn(() => ground) } as unknown as TerrainSurface;
    emitEdgeOuterGapWalls(out, surface, pts, (_p, i) => centerZs[i], 2, 0.5);
    return out;
  }

  it('路面が地面より高い所も低い所も、両者の間をふさぐ', () => {
    const base = { x0: 0, y0: 2, x1: 10, y1: 2, batterX: 0, batterY: 0, noRail: true };
    expect(walls([1.5, 2.5], 1)).toEqual([{ ...base, zBottom: 1, zTop: 2, zBottom1: 1, zTop1: 3 }]);
    expect(walls([1.5, 2.5], 5)).toEqual([{ ...base, zBottom: 2, zTop: 5, zBottom1: 3, zTop1: 5 }]);
  });

  it('途中で高低が入れ替わるときは、同じ高さになる点で 2 枚に分ける', () => {
    // 路面は 1m 上から 3m 下へ。4 分の 1 の位置で地面と同じ高さになる
    const result = walls([2.5, -1.5], 2);
    expect(result.map((w) => [w.x0, w.x1, w.zBottom, w.zTop, w.zBottom1, w.zTop1])).toEqual([
      [0, 2.5, 2, 3, 2, 2],
      [2.5, 10, 2, 2, -1, 2],
    ]);
  });

  it('斜めの道路と坂の地面でも、高さが等しくなる点で分け、隙間を作らない', () => {
    // 中心線は (3, 4) 方向に 10m、縁は左へ 2m。地面は x が 1m 進むと 0.5m 上がる
    const out: RetainingWallDescriptor[] = [];
    const surface = { meshHeightAt: vi.fn((x: number) => x * 0.5) } as unknown as TerrainSurface;
    const pts: Vec2[] = [
      [10, 20],
      [16, 28],
    ];
    // 縁は (8.4, 21.2)→(14.4, 29.2)、地面は 4.2m→7.2m、路面は 5.2m→4.2m
    emitEdgeOuterGapWalls(out, surface, pts, (_p, i) => [4.7, 3.7][i], 2, 0.5);
    const want = [
      [8.4, 21.2, 9.9, 23.2, 4.2, 5.2, 4.95, 4.95],
      [9.9, 23.2, 14.4, 29.2, 4.95, 4.95, 4.2, 7.2],
    ];
    const got = out.map((w) => [w.x0, w.y0, w.x1, w.y1, w.zBottom, w.zTop, w.zBottom1, w.zTop1]);
    expect(got.map((row) => row.map((v) => Number(v?.toFixed(6))))).toEqual(want);
  });

  it('路面の高さは、縁の上の点ごとに、その点の位置で求める', () => {
    const out: RetainingWallDescriptor[] = [];
    const surface = { meshHeightAt: vi.fn(() => 0) } as unknown as TerrainSurface;
    const pts: Vec2[] = [
      [10, 0],
      [20, 0],
      [40, 0],
    ];
    emitEdgeOuterGapWalls(out, surface, pts, (p) => p[0] * 0.1, 2, 0.5);
    expect(out.map((w) => [w.zTop, w.zTop1])).toEqual([
      [1.5, 2.5],
      [2.5, 4.5],
    ]);
  });

  it('段差が両端とも 3cm 未満なら壁を作らず、片方でも超えれば作る', () => {
    expect(walls([0.52, 0.48], 1)).toEqual([]);
    expect(walls([0.5, 0.54], 1)).toHaveLength(1);
    expect(walls([0.54, 0.5], 1)).toHaveLength(1);
    expect(walls([5], 0, [[0, 0]])).toEqual([]);
  });

  it('交差点の角では、歩道の外縁の区間ごとに、上面の高さと道路の外の向きを記録する', () => {
    // 路面は x が 1m 進むと 0.1m 上がる。車道は外縁の下（y が小さい側）にある
    const outer: Vec2[] = [
      [10, 0],
      [20, 5],
      [30, 0],
    ];
    const inner = outer.map(([x, y]): Vec2 => [x, y - 3]);
    const level = { zAt: vi.fn((p: Vec2) => p[0] * 0.1) } as unknown as GroundNodeLevel;
    const h = SIDEWALK_SURFACE_OFFSET;
    /**
     * 記録された外縁
     * @param corner 角
     * @returns 外縁
     */
    const outlinesOf = (corner: LayoutNode['sidewalkCorners'][number]): Sinks['outlines'] => {
      const sinks = { outlines: [] as Sinks['outlines'] } as Sinks;
      emitJunctionOutlines({ sidewalkCorners: [corner] } as unknown as LayoutNode, level, sinks);
      return sinks.outlines;
    };
    expect(outlinesOf({ inner, outer })).toEqual([
      { p0: [10, 0], p1: [20, 5], z0: 1 + h, z1: 2 + h, side: 1 },
      { p0: [20, 5], p1: [30, 0], z0: 2 + h, z1: 3 + h, side: 1 },
    ]);
    const reversed = outlinesOf({ inner: [...inner].reverse(), outer: [...outer].reverse() });
    expect(reversed.map((o) => o.side)).toEqual([-1, -1]);
  });
});

describe('路面の帯', () => {
  it('中心線と逆に戻る縁の点は、直前の点に留める', () => {
    const center: Vec2[] = [
      [0, 0],
      [5, 0],
      [10, 0],
    ];
    const edge: Vec2[] = [
      [0, 1],
      [-1, 1],
      [8, 1],
    ];
    expect(holdBackwards(center, edge)).toEqual([
      [0, 1],
      [0, 1],
      [8, 1],
    ]);
    const north = center.map(([x, y]): Vec2 => [y, x]);
    expect(
      holdBackwards(north, [
        [1, 0],
        [1, -1],
        [1, 8],
      ]),
    ).toEqual([
      [1, 0],
      [1, 0],
      [1, 8],
    ]);
  });

  it('1 区間を 2 枚の三角形で埋め、頂点を x・高さ・y の順に積む', () => {
    const sink = new TriangleSink();
    /**
     * 点の y と番号で変わる高さ
     * @param p 点
     * @param i 中心線の番号
     * @returns 高さ
     */
    const heights = (p: Vec2, i: number): number => p[1] + i * 10;
    sink.ribbon(
      [
        [0, 0],
        [4, 0],
      ],
      1,
      3,
      0.5,
      heights,
    );
    expect(sink.data).toEqual([...[0, 1.5, 1, 0, 3.5, 3, 4, 11.5, 1], ...[0, 3.5, 3, 4, 13.5, 3, 4, 11.5, 1]]);
    const empty = new TriangleSink();
    empty.ribbon([[0, 0]], 1, 3, 0, heights);
    expect(empty.data).toEqual([]);
  });

  it('線路の道床の半幅は、線路の本数 × 1.6m に 0.4m を足す', () => {
    const halves = (['R1_1L', 'R1_2L', 'R2_4L', 'R4_6L_MED'] as const).map(computeRailBallastHalfWidth);
    for (const [i, half] of [2, 3.6, 6.8, 10].entries()) expect(halves[i]).toBeCloseTo(half, 9);
  });
});
