/**
 * 道路脇の斜面と擁壁の形を、単純な地面の上で手計算と比べる（terrain_elevation_and_road_draping §6.5）
 */
import { describe, expect, it } from 'vitest';
import type { Vec2 } from '../../../src/domain/road/centerline';
import type { RoadOutline } from '../../../src/domain/road/network/NetworkTypes';
import { type RoadsideGround, type RoadsideMesh, buildRoadside, wallShare } from '../../../src/domain/road/network/Roadside';
import { SUB_CELL_METERS, type TerrainSurface } from '../../../src/domain/terrain/terrainSurface';

type Height = (x: number, y: number) => number;

/** 歩道・広場の、地形からの高さ [m] */
const PAD = 0.12;

/**
 * どこでも同じ値を返す関数
 * @param value 値
 * @returns 位置によらず value を返す関数
 */
const always =
  <T>(value: T) =>
  (): T =>
    value;

/**
 * Y が範囲の中か外かで値を変える関数
 * @param from 範囲の始まり
 * @param to 範囲の終わり
 * @param inside 範囲の中の値
 * @param outside 範囲の外の値
 * @returns 位置から値を返す関数
 */
const inBand =
  <T, U>(from: number, to: number, inside: T, outside: U) =>
  (_x: number, y: number): T | U =>
    y > from && y < to ? inside : outside;

/**
 * X と Y を入れ替えて調べる関数
 * @param at 位置から値を返す関数
 * @returns 入れ替えた関数
 */
const swapped =
  <T>(at: (x: number, y: number) => T) =>
  (x: number, y: number): T =>
    at(y, x);

/**
 * 地面
 * @param height 地形の高さ
 * @param patch 上書きする項目
 * @returns 段差を調べる相手（道路・川なし、種別は公園）
 */
const groundOf = (height: Height, patch: Partial<RoadsideGround> = {}): RoadsideGround => ({
  surface: { meshHeightAt: height } as unknown as TerrainSurface,
  roadAt: always(null),
  isRiver: always(false),
  kindAt: always('park'),
  ...patch,
});

/** 高さ 0 の地形 */
const flat: Height = always(0);

/**
 * 外縁の線
 * @param p0 始点
 * @param p1 終点
 * @param z0 始点の高さ
 * @param z1 終点の高さ
 * @param side 外の側
 * @returns 外縁
 */
const outline = (p0: Vec2, p1: Vec2, z0: number, z1 = z0, side: 1 | -1 = 1): RoadOutline => ({ p0, p1, z0, z1, side });

/** 三角形の頂点 */
interface Vertex {
  x: number;
  y: number;
  z: number;
}

/**
 * 斜面の頂点
 * @param mesh 形状
 * @returns 頂点（3 つで 1 枚の三角形）
 */
function verticesOf(mesh: RoadsideMesh): Vertex[] {
  const { data } = mesh.slopes;
  return Array.from({ length: data.length / 3 }, (_, i) => ({
    x: data[i * 3],
    z: data[i * 3 + 1],
    y: data[i * 3 + 2],
  }));
}

/**
 * 斜面を上から見た面積
 * @param mesh 形状
 * @returns 面積 [m²]
 */
function areaOf(mesh: RoadsideMesh): number {
  const v = verticesOf(mesh);
  let area = 0;
  for (let i = 0; i < v.length; i += 3) {
    const [a, b, c] = v.slice(i, i + 3);
    area += Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2;
  }
  return area;
}

/**
 * 数の並びの、重なりを除いた昇順（1mm 単位）
 * @param values 数
 * @returns 並べ替えた数
 */
const uniq = (values: number[]): number[] =>
  [...new Set(values.map((v) => Math.round(v * 1000) / 1000 + 0))].sort((a, b) => a - b);

describe('まっすぐな外縁の斜面', () => {
  /** 向き (0.8, 0.6)・長さ 20m の線 */
  const [P0, P1]: [Vec2, Vec2] = [
    [10, 20],
    [26, 32],
  ];

  it.each([
    ['左の外へ下る', 1, 0.3, 3],
    ['右の外へ下る', -1, 0.2, 2],
    ['左の外へ上る', 1, -0.25, 2.5],
  ] as const)('%s斜面は、段差の 10 倍の幅で、裾が広場の高さにそろう', (_, side, step, width) => {
    const mesh = buildRoadside([outline(P0, P1, PAD + step, PAD + step, side)], groundOf(flat));
    expect(areaOf(mesh)).toBeCloseTo(20 * width, 6);
    for (const { x, y, z } of verticesOf(mesh)) {
      const out = ((x - 10) * -0.6 + (y - 20) * 0.8) * side;
      expect(Math.min(Math.abs(out), Math.abs(out - width))).toBeLessThan(1e-6);
      expect(z).toBeCloseTo(out < 0.01 ? PAD + step : PAD, 6);
    }
    expect(mesh.walls).toEqual([]);
    expect(mesh.wallTops).toEqual([]);
  });

  it('平らな地面では、余計に分けず 2 枚の三角形にする', () => {
    const mesh = buildRoadside([outline(P0, P1, PAD + 0.3)], groundOf(flat));
    expect(verticesOf(mesh)).toHaveLength(6);
  });

  it('坂が一定なら、地形の格子をまたいでも分けない', () => {
    /**
     * 両方向に傾いた 1 枚の平面
     * @param x X
     * @param y Y
     * @returns 高さ
     */
    const plane: Height = (x, y) => 3 + x * 0.04 - y * 0.03;
    const [z0, z1] = [plane(...P0), plane(...P1)];
    const slope = buildRoadside([outline(P0, P1, z0 + PAD + 0.3, z1 + PAD + 0.3)], groundOf(plane));
    expect(verticesOf(slope)).toHaveLength(6);
    const wall = buildRoadside([outline(P0, P1, z0 + 1, z1 + 1)], groundOf(plane));
    expect(wall.walls).toHaveLength(1);
  });

  it('裾の先が何もない地面のときだけ、地形から広場の高さまでの縁を立てる', () => {
    // 裾は y = 3。種別は裾のすぐ外で調べる
    const kindAt = inBand(3.05, Infinity, undefined, 'park' as const);
    const mesh = buildRoadside([outline([0, 0], [8, 0], PAD + 0.3)], groundOf(flat, { kindAt }));
    expect(mesh.walls).toHaveLength(1);
    expect(mesh.walls[0]).toMatchObject({ x0: 0, x1: 8, zBottom: 0, zTop: PAD, zBottom1: 0, zTop1: PAD });
    expect([mesh.walls[0].y0, mesh.walls[0].y1]).toEqual([expect.closeTo(3, 6), expect.closeTo(3, 6)]);
    const inside = inBand(3.15, Infinity, undefined, 'plaza' as const);
    expect(buildRoadside([outline([0, 0], [8, 0], PAD + 0.3)], groundOf(flat, { kindAt: inside })).walls).toEqual([]);
  });

  it('+X へ張り出す斜面でも、裾のすぐ外の種別で縁を決める', () => {
    const line = outline([0, 0], [0, 8], PAD + 0.3, PAD + 0.3, -1);
    const bare = groundOf(flat, { kindAt: swapped(inBand(3.05, Infinity, undefined, 'park' as const)) });
    expect(buildRoadside([line], bare).walls).toHaveLength(1);
    const paved = groundOf(flat, { kindAt: swapped(inBand(3.15, Infinity, undefined, 'park' as const)) });
    expect(buildRoadside([line], paved).walls).toEqual([]);
  });

  it('長さのない区間は飛ばす', () => {
    const mesh = buildRoadside([outline([5, 5], [5, 5], 1)], groundOf(flat));
    expect([mesh.slopes.data, mesh.walls, mesh.wallTops]).toEqual([[], [], []]);
  });
});

describe('斜面を張り出せる幅', () => {
  /**
   * 外縁から離れた所に障害があるときの、斜面の幅（+Y と +X のどちらへ張り出しても同じになることも確かめる）
   * @param patch 地面の条件（+Y へ張り出すとき）
   * @returns 幅 [m]
   */
  const widthWith = (patch: Partial<RoadsideGround>): number => {
    const turned = Object.fromEntries(Object.entries(patch).map(([key, at]) => [key, swapped<unknown>(at as Height)]));
    const [down, right] = [
      buildRoadside([outline([0, 0], [10, 0], PAD + 0.3)], groundOf(flat, patch)),
      buildRoadside([outline([0, 0], [0, 10], PAD + 0.3, PAD + 0.3, -1)], groundOf(flat, turned)),
    ].map((mesh) => areaOf(mesh) / 10);
    expect(right).toBeCloseTo(down, 6);
    return down;
  };

  it.each([
    ['遠くの水面には掛からない', 3.1, 9, 3],
    ['裾が水面なら半分にする', 2.9, 9, 1.5],
    ['半分でも水面なら 4 分の 1 にする', 1.4, 9, 0.75],
    ['途中だけが水面でも、またがない', 1.4, 1.6, 0.75],
    ['すぐ外が水面なら作らない', 0.3, 9, 0],
  ])('%s', (_, from, to, width) => {
    expect(widthWith({ kindAt: inBand(from, to, 'water' as const, 'park' as const) })).toBeCloseTo(width, 6);
    expect(widthWith({ isRiver: inBand(from, to, true, false) })).toBeCloseTo(width, 6);
    expect(widthWith({ roadAt: inBand(from, to, 0, null) })).toBeCloseTo(width, 6);
  });
});

describe('折れ曲がる外縁', () => {
  /**
   * 外縁の頂点から張り出した裾の点
   * @param first 1 本目の長さ
   * @param second 2 本目の長さ
   * @returns 角 (first, 0) の断面の裾までのずれ
   */
  function cornerFoot(first: number, second: number): Vec2 {
    const lines = [outline([0, 0], [first, 0], PAD + 0.3), outline([first, 0], [first, second], PAD + 0.3)];
    const v = verticesOf(buildRoadside(lines, groundOf(flat)));
    // 1 本目の最後の三角形の裾（f.foot, g.foot, g.top の 2 番目）
    const foot = v[4];
    return [foot.x - first, foot.y];
  }

  it.each([
    [20, 20, 3],
    [4, 20, (4 * 0.475) / Math.SQRT1_2],
    [20, 4, (4 * 0.475) / Math.SQRT1_2],
    [2, 3, (2 * 0.475) / Math.SQRT1_2],
  ])(
    '内側へ曲がる角（長さ %d と %d）では、角を二等分する向きに、隣と交差しない幅で張り出す',
    (first, second, width) => {
      const [dx, dy] = cornerFoot(first, second);
      expect(dx).toBeCloseTo(-width * Math.SQRT1_2, 6);
      expect(dy).toBeCloseTo(width * Math.SQRT1_2, 6);
    },
  );

  it('外側へ曲がる角では、幅を狭めない', () => {
    const lines = [outline([0, 0], [2, 0], PAD + 0.3), outline([2, 0], [2, -2], PAD + 0.3)];
    const foot = verticesOf(buildRoadside(lines, groundOf(flat)))[4];
    expect([foot.x - 2, foot.y]).toEqual([expect.closeTo(3 * Math.SQRT1_2, 6), expect.closeTo(3 * Math.SQRT1_2, 6)]);
  });

  it('1cm 未満のずれは同じ点、10cm 離れた端は別の点とみなす', () => {
    /**
     * 2 本目の始点をずらしたときの、1 本目の終点の裾の X のずれ
     * @param gap ずれ [m]
     * @returns X のずれ
     */
    const lean = (gap: number): number => {
      const lines = [outline([0, 0], [20, 0], PAD + 0.3), outline([20 + gap, gap], [20 + gap, 20], PAD + 0.3)];
      return verticesOf(buildRoadside(lines, groundOf(flat)))[4].x - 20;
    };
    expect(lean(0.003)).toBeCloseTo(-3 * Math.SQRT1_2, 6);
    expect(lean(0.1)).toBeCloseTo(0, 6);
  });
});

describe('段差が変わっていく外縁', () => {
  /** 断面の決まり方が変わる段差 [m] */
  const BREAKS = [0.3, 0.45, 0.5, 0.55, 0.6, 0.65];

  it.each([
    ['道路が高くなる', 1],
    ['地面が高くなる', -1],
  ])('%s所では、決まりの変わる段差で分け、65cm から擁壁とガードレールだけにする', (_, sign) => {
    const mesh = buildRoadside([outline([0, 0], [8, 0], PAD, PAD + 0.8 * sign)], groundOf(flat));
    const tops = verticesOf(mesh).filter((v) => v.y === 0);
    expect(uniq(tops.map((v) => v.x))).toEqual(uniq([0, ...BREAKS.map((s) => s * 10)]));
    for (const { x, z } of tops) expect(z).toBeCloseTo(PAD + (x / 10 - wallShare(x / 10)) * sign, 6);
    for (const { x, y } of verticesOf(mesh).filter((v) => v.y > 0)) {
      expect(y).toBeCloseTo(Math.min(3, (x / 10 - wallShare(x / 10)) * 10), 6);
    }
    expect(mesh.wallTops).toHaveLength(1);
    const [top] = mesh.wallTops;
    const isRoadHigh = sign > 0;
    expect([top.p0[0], top.p1[0]]).toEqual([expect.closeTo(6.5, 6), 8]);
    expect([top.z0, top.z1]).toEqual([
      expect.closeTo(isRoadHigh ? PAD + 0.65 : PAD, 6),
      expect.closeTo(isRoadHigh ? PAD + 0.8 : PAD, 6),
    ]);
    // 高い側（道路が高ければ道路の側 = -Y）を向く
    expect([top.n0[1], top.n1[1]]).toEqual([-sign, -sign]);
    // 最後の壁は、道路が高ければ地形まで、地面が高ければ広場の上面まで
    const last = mesh.walls[mesh.walls.length - 1];
    expect([last.zBottom1, last.zTop1]).toEqual([
      expect.closeTo(isRoadHigh ? 0 : PAD - 0.8, 6),
      expect.closeTo(isRoadHigh ? PAD + 0.8 : PAD, 6),
    ]);
  });

  it('途中から坂になる地面でも、坂の中の決まりの変わる所で分ける', () => {
    // x = 6.25 までは平ら（段差 0.7m）、その先は 1m あたり 8cm 上る
    const mesh = buildRoadside(
      [outline([0, 0], [12.5, 0], PAD + 0.7)],
      groundOf((x) => Math.max(0, x - 6.25) * 0.08),
    );
    const tops = verticesOf(mesh).filter((v) => v.y === 0);
    expect(uniq(tops.map((v) => v.x))).toEqual([6.875, 7.5, 8.125, 8.75, 9.375, 11.25, 12.5]);
  });

  it('道路の高低が入れ替わる所は、段差 0 の点で分ける', () => {
    const mesh = buildRoadside([outline([0, 0], [6, 0], PAD - 0.2, PAD + 0.4)], groundOf(flat));
    const tops = verticesOf(mesh).filter((v) => v.y === 0);
    expect(uniq(tops.map((v) => v.x))).toEqual([0, 2, 5, 6]);
  });
});

describe('ほかの道路や川に接する外縁', () => {
  it.each<[string, Partial<RoadsideGround>, number]>([
    ['低い道路', { roadAt: always(-0.3) }, -0.3],
    ['川', { isRiver: always(true) }, 0],
  ])('%s の側には、ガードレールの無い壁だけを立てる', (_, patch, bottom) => {
    const mesh = buildRoadside([outline([0, 0], [8, 0], 1, 1.2)], groundOf(flat, patch));
    expect(mesh.slopes.data).toEqual([]);
    expect(mesh.wallTops).toEqual([]);
    expect(mesh.walls).toHaveLength(1);
    const [w] = mesh.walls;
    expect([w.zBottom, w.zTop, w.zBottom1, w.zTop1]).toEqual([bottom, 1, bottom, 1.2]);
    expect(w.noRail).toBe(true);
  });

  it('段差が 3cm 未満なら、壁を出さない', () => {
    expect(buildRoadside([outline([0, 0], [8, 0], 0.02)], groundOf(flat, { roadAt: always(0) })).walls).toEqual([]);
    expect(buildRoadside([outline([0, 0], [8, 0], 0.04)], groundOf(flat, { roadAt: always(0) })).walls).toHaveLength(1);
  });

  it('片方の端だけが低い壁も出す', () => {
    expect(
      buildRoadside([outline([0, 0], [8, 0], 0.01, 0.2)], groundOf(flat, { roadAt: always(0) })).walls,
    ).toHaveLength(1);
    expect(
      buildRoadside([outline([0, 0], [8, 0], 0.2, 0.01)], groundOf(flat, { roadAt: always(0) })).walls,
    ).toHaveLength(1);
  });

  it('片方の端だけがほかの道路に接する区間にも、ガードレールを立てない', () => {
    for (const roadAt of [(x: number) => (x < 1 ? 0 : null), (x: number) => (x > 7 ? 0 : null)]) {
      expect(buildRoadside([outline([0, 0], [8, 0], 1)], groundOf(flat, { roadAt })).wallTops).toEqual([]);
    }
  });

  it('+X の 10cm 外にある道路も見つける', () => {
    const roadAt = swapped(inBand(0.05, 0.15, 0, null));
    expect(buildRoadside([outline([0, 0], [0, 8], 1, 1, -1)], groundOf(flat, { roadAt })).wallTops).toEqual([]);
  });

  it('外縁の 10cm 外にある道路を見つける', () => {
    const near = inBand(0.05, 0.15, 0, null);
    expect(buildRoadside([outline([0, 0], [8, 0], 1)], groundOf(flat, { roadAt: near })).wallTops).toEqual([]);
  });
});

describe('起伏のある地面', () => {
  /**
   * 格子の点ごとの高さ（±4cm）
   * @param i 列
   * @param j 行
   * @returns 高さ
   */
  const bump = (i: number, j: number): number => (((i * 7 + j * 13 + i * j * 5) % 9) - 4) * 0.01;

  /**
   * 6.25m の格子を北西-南東の対角線で分けた地形メッシュの高さ
   * @param x X
   * @param y Y
   * @returns 高さ
   */
  const mesh: Height = (x, y) => {
    const [i, j] = [Math.floor(x / SUB_CELL_METERS), Math.floor(y / SUB_CELL_METERS)];
    const [u, v] = [x / SUB_CELL_METERS - i, y / SUB_CELL_METERS - j];
    const [nw, ne, sw, se] = [bump(i, j), bump(i + 1, j), bump(i, j + 1), bump(i + 1, j + 1)];
    return u >= v ? nw + (ne - nw) * u + (se - ne) * v : nw + (sw - nw) * v + (se - sw) * u;
  };

  /** いろいろな向きの外縁 */
  const LINES: Array<[Vec2, Vec2]> = [
    [
      [3, 4],
      [47, 9],
    ],
    [
      [45, 8],
      [11, 41],
    ],
    [
      [5, 44],
      [9, 2],
    ],
    [
      [40, 48],
      [4, 13],
    ],
  ];

  it.each(LINES)('%j から %j の斜面の裾が、途中のどこでも地面から 2cm 以内に沿う', (p0, p1) => {
    const v = verticesOf(buildRoadside([outline(p0, p1, PAD + 0.25)], groundOf(mesh)));
    expect(v.length).toBeGreaterThan(12);
    // 裾の辺は、2 枚組の三角形の後半（f.foot, g.foot, g.top）の最初の 2 点
    for (let i = 3; i < v.length; i += 6) {
      const [f, g] = [v[i], v[i + 1]];
      for (const t of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
        const at = mesh(f.x + (g.x - f.x) * t, f.y + (g.y - f.y) * t) + PAD;
        expect(Math.abs(f.z + (g.z - f.z) * t - at)).toBeLessThan(0.02);
      }
    }
  });

  it.each(LINES)('%j から %j の擁壁の下端が、途中のどこでも地面から 2cm 以内に沿い、すき間なく続く', (p0, p1) => {
    const { walls } = buildRoadside([outline(p0, p1, 1)], groundOf(mesh));
    expect(walls.length).toBeGreaterThan(2);
    const length = walls.reduce((sum, w) => sum + Math.hypot(w.x1 - w.x0, w.y1 - w.y0), 0);
    expect(length).toBeCloseTo(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), 6);
    for (const w of walls) {
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        const at = mesh(w.x0 + (w.x1 - w.x0) * t, w.y0 + (w.y1 - w.y0) * t);
        expect(Math.abs(w.zBottom + ((w.zBottom1 ?? 0) - w.zBottom) * t - at)).toBeLessThan(0.02);
      }
    }
  });
});
