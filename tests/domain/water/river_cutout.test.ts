import { describe, expect, it } from 'vitest';
import { pointsBounds } from '../../../src/domain/math/bounds';
import type { TerrainProject } from '../../../src/domain/road/roadCorridor';
import { getProjectTerrainSurface } from '../../../src/domain/road/roadCorridor';
import type { MapEdge } from '../../../src/domain/schema/mapSchema';
import { cutRivers } from '../../../src/domain/water/riverCutout';
import type { RiverNetwork, RiverQuad } from '../../../src/domain/water/riverNetwork';
import { getProjectGroundSurface, getRiverLevels } from '../../../src/domain/water/riverSurface';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';

type Vec2 = [number, number];
type Quad = RiverQuad['polygon'];

/** 傾いた川の四角形（面積 200m²、軸に沿わない） */
const TILTED: Quad = [
  [100, 200],
  [116, 212],
  [110, 220],
  [94, 208],
];
/** 軸に沿った 10m × 6m の四角形 */
const BOX: Quad = [
  [100, 200],
  [110, 200],
  [110, 206],
  [100, 206],
];

/**
 * 四角形だけからなる川
 * @param polygons 四角形
 * @returns 川
 */
function river(...polygons: Quad[]): RiverNetwork {
  const quads = polygons.map((polygon) => ({ polygon, bounds: pointsBounds(polygon) }));
  return {
    reaches: [{ line: [], halfWidth: 5, group: 0, deadEnds: [true, true], quads }],
    /** @returns 使わないので常に false */
    contains: () => false,
  };
}

/**
 * 傾いた地面の高さ
 * @param x X
 * @param y Y
 * @returns 高さ
 */
const groundZ = (x: number, y: number): number => 3 + 0.1 * x - 0.25 * y;

/**
 * 地面の上の三角形
 * @param points 頂点
 * @returns メッシュの頂点
 */
const triangle = (...points: Vec2[]): number[] => points.flatMap(([x, y]) => [x, groundZ(x, y), y]);

/**
 * メッシュを三角形へ分ける
 * @param verts 頂点
 * @returns 三角形（平面の頂点）と高さ
 */
function trianglesOf(verts: number[]): Array<{ points: Vec2[]; heights: number[]; area: number }> {
  return Array.from({ length: verts.length / 9 }, (_, i) => {
    const v = verts.slice(i * 9, i * 9 + 9);
    const [a, b, c]: Vec2[] = [
      [v[0], v[2]],
      [v[3], v[5]],
      [v[6], v[8]],
    ];
    const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
    return { points: [a, b, c], heights: [v[1], v[4], v[7]], area };
  });
}

/**
 * 点が四角形の中（縁を除く）か
 * @param quad 四角形
 * @param p 点
 * @returns 中なら true
 */
function isInside(quad: Quad, p: Vec2): boolean {
  const [x, y] = p;
  const sides = quad.map(([ax, ay], i) => {
    const [bx, by] = quad[(i + 1) % 4];
    return (bx - ax) * (y - ay) - (by - ay) * (x - ax);
  });
  return sides.every((s) => s > 1e-6) || sides.every((s) => s < -1e-6);
}

/**
 * 残った地面が、川の外だけを元の高さのまま覆うことを確かめる
 * @param verts 切り抜いた頂点
 * @param quad 川
 * @param area 残る面積
 */
function expectLand(verts: number[], quad: Quad, area: number): void {
  const parts = trianglesOf(verts);
  expect(parts.reduce((sum, t) => sum + t.area, 0)).toBeCloseTo(area, 6);
  for (const { points, heights, area: own } of parts) {
    expect(own).toBeGreaterThan(1e-9);
    points.forEach(([x, y], i) => expect(heights[i]).toBeCloseTo(groundZ(x, y), 9));
    const center: Vec2 = [0, 1].map((k) => (points[0][k] + points[1][k] + points[2][k]) / 3) as Vec2;
    expect(isInside(quad, center)).toBe(false);
  }
}

describe('地形から川を切り抜く', () => {
  it('川が無ければ、頂点の配列をそのまま返す', () => {
    const verts = triangle([0, 0], [10, 0], [0, 10]);
    expect(cutRivers(verts, null)).toBe(verts);
    expect(cutRivers(verts, river())).toEqual(verts);
  });

  it.each([
    ['右回り', TILTED],
    ['左回り', TILTED.slice().reverse() as Quad],
    ['軸に沿う', BOX],
  ])('三角形の中にある川（%s）を、高さを変えずにくり抜く', (_label, quad) => {
    const verts = triangle([40, 180], [200, 180], [100, 300]);
    const hole = trianglesOf([...triangle(quad[0], quad[1], quad[2]), ...triangle(quad[0], quad[2], quad[3])]);
    expectLand(cutRivers(verts, river(quad)), quad, 9600 - hole[0].area - hole[1].area);
  });

  it('川の中にある三角形は消し、縁からのはみ出しが誤差の範囲なら残さない', () => {
    expect(cutRivers(triangle([102, 201], [108, 201], [105, 205]), river(BOX))).toEqual([]);
    expect(cutRivers(triangle([102, 200 - 5e-7], [108, 200 - 5e-7], [105, 205]), river(BOX))).toEqual([]);
    expect(cutRivers(triangle([102, 199.99], [108, 199.99], [105, 205]), river(BOX)).length).toBeGreaterThan(0);
  });

  it('頂点がちょうど川の縁に乗っていても、つぶれた三角形を作らない', () => {
    // 右の角だけが川の外へ出る
    expectLand(cutRivers(triangle([105, 200], [120, 203], [105, 206]), river(BOX)), BOX, 45 - 25);
    // 川の縁と辺が重なる
    const outside = triangle([100, 200], [110, 200], [105, 190]);
    expect(cutRivers(outside, river(BOX))).toEqual(outside);
  });

  it.each<[string, Vec2[]]>([
    [
      '右',
      [
        [111, 190],
        [111, 220],
        [130, 203],
      ],
    ],
    [
      '左',
      [
        [99, 190],
        [99, 220],
        [80, 203],
      ],
    ],
    [
      '上',
      [
        [90, 207],
        [120, 207],
        [105, 230],
      ],
    ],
    [
      '下',
      [
        [90, 199],
        [120, 199],
        [105, 180],
      ],
    ],
    [
      '右の縁に接する所',
      [
        [110, 190],
        [110, 220],
        [130, 203],
      ],
    ],
    [
      '左の縁に接する所',
      [
        [100, 190],
        [100, 220],
        [80, 203],
      ],
    ],
    [
      '上の縁に接する所',
      [
        [90, 206],
        [120, 206],
        [105, 230],
      ],
    ],
    [
      '下の縁に接する所',
      [
        [90, 200],
        [120, 200],
        [105, 180],
      ],
    ],
  ])('川の%sにある三角形は、川の縁の延長では分けない', (_label, points) => {
    const verts = triangle(...points);
    // どの辺から順に調べる四角形でも変わらない
    for (let start = 0; start < 4; start++) {
      const quad = [...BOX.slice(start), ...BOX.slice(0, start)] as Quad;
      expect(cutRivers(verts, river(quad))).toEqual(verts);
    }
  });

  it('複数の三角形と四角形をそれぞれ切り抜き、ほかの三角形は元の順に残す', () => {
    const next: Quad = [
      [110, 200],
      [120, 200],
      [120, 206],
      [110, 206],
    ];
    const far = triangle([0, 0], [10, 0], [0, 10]);
    const verts = [...far, ...triangle([40, 180], [200, 180], [100, 300]), ...far];
    const cut = cutRivers(verts, river(BOX, next));
    expect([cut.slice(0, 9), cut.slice(-9)]).toEqual([far, far]);
    const middle = cut.slice(9, -9);
    expectLand(middle, BOX, 9600 - 120);
    expectLand(middle, next, 9600 - 120);
  });
});

describe('川の水面の高さ', () => {
  /**
   * y = 100 を東へ流れる幅 24m の川
   * @param z 位置ごとの標高
   * @param extra 足す川
   * @returns マップ
   */
  function project(z: (col: number, row: number) => number, extra: MapEdge[] = []): TerrainProject {
    return {
      nodes: [gnode('w', 0, 100), gnode('e', 200, 100), gnode('w2', 0, 30), gnode('e2', 200, 30)],
      edges: [gedge('r', 'w', 'e', { kind: 'river', riverWidthMeters: 24 }), ...extra],
      terrainCells: Array.from({ length: 64 }, (_, i) => ({
        z: z(i % 8, Math.floor(i / 8)),
        slopeEast: true,
        slopeSouth: true,
      })),
      spec: { chunksX: 1, chunksY: 1 },
    } as unknown as TerrainProject;
  }

  /**
   * 川ごとの水面の高さ
   * @param p マップ
   * @returns 高さ
   */
  function waterOf(p: TerrainProject): number[] {
    const levels = getRiverLevels(p.nodes, p.edges, getProjectTerrainSurface(p));
    return levels?.network.reaches.map((reach) => levels.waterZ(reach)) ?? [];
  }

  it('どちらの岸が低くても、低い方の岸に合わせる', () => {
    const north = waterOf(project((_c, row) => (row < 4 ? 6 : 10)))[0];
    const south = waterOf(project((_c, row) => (row < 4 ? 10 : 6)))[0];
    const flat = waterOf(project(() => 10))[0];
    expect(flat).toBeCloseTo(6.5, 9);
    expect(north).toBeLessThan(6);
    expect(south).toBeLessThan(6);
  });

  it('つながっていない川は、それぞれの岸の高さで決める', () => {
    const other = gedge('r2', 'w2', 'e2', { kind: 'river', riverWidthMeters: 10 });
    const levels = waterOf(project((_c, row) => (row < 3 ? 20 : 10), [other]));
    expect(levels).toHaveLength(2);
    expect(Math.max(...levels)).toBeGreaterThan(Math.min(...levels) + 5);
  });

  it('同じマップと地形なら計算し直さず、地形が変われば計算し直す', () => {
    const p = project(() => 10);
    const surface = getProjectTerrainSurface(p);
    const levels = getRiverLevels(p.nodes, p.edges, surface);
    expect(getRiverLevels(p.nodes, p.edges, surface)).toBe(levels);
    const flat = getRiverLevels(p.nodes, p.edges, undefined);
    expect(flat).not.toBe(levels);
    expect(flat?.waterZ(flat.network.reaches[0])).toBe(-3.5);
    expect(getProjectGroundSurface(p)).toBe(getProjectGroundSurface(p));
  });
});
