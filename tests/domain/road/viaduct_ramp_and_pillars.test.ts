import { describe, expect, it } from 'vitest';
import { type DeckArea, visibleBarrierSpans } from '../../../src/domain/road/barrierOpenings';
import type { Vec2 } from '../../../src/domain/road/centerline';
import {
  emitRampSkirts,
  emitViaductCornerBarrier,
  emitViaductDeckAndBarriers,
  emitViaductPillars,
  type GroundRoadRef,
  pushAxisBox,
  type ViaductBarrierSegment,
  type ViaductDeckOutline,
  type ViaductPillarBox,
} from '../../../src/domain/road/viaductStructure';

type Vertex = [x: number, z: number, y: number];

/**
 * 小数 6 桁に丸める
 * @param v 値
 * @returns 丸めた値
 */
const r6 = (v: number): number => Math.round(v * 1e6) / 1e6 + 0;

/**
 * メッシュを四角形ごとの 4 頂点に分ける
 * @param verts 頂点の並び
 * @returns 四角形
 */
function quadsOf(verts: number[]): Vertex[][] {
  const quads: Vertex[][] = [];
  for (let i = 0; i < verts.length; i += 18) {
    const v = Array.from({ length: 6 }, (_, k) => verts.slice(i + k * 3, i + k * 3 + 3).map(r6) as Vertex);
    // 2 枚の三角形は、最初の頂点と対角の頂点を共有する
    expect([v[3], v[4]]).toEqual([v[0], v[2]]);
    quads.push([v[0], v[1], v[2], v[5]]);
  }
  return quads;
}

/**
 * 物の広がり
 * @param verts 頂点の並び
 * @returns 軸（X・高さ・Y）ごとの最小と最大
 */
function extent(verts: number[]): Array<[number, number]> {
  return [0, 1, 2].map((axis) => {
    const v = verts.filter((_, i) => i % 3 === axis);
    return [r6(Math.min(...v)), r6(Math.max(...v))];
  });
}

/**
 * 壁を [x0, y0, x1, y1, 下端, 上端] にする
 * @param b 壁
 * @returns 数の並び
 */
const wall = (b: ViaductBarrierSegment): number[] => [b.x0, b.y0, b.x1, b.y1, b.zBottom, b.zTop].map(r6);

/**
 * 東へ 10m の坂（壁の縁は中央から 4m）の側面を作る
 * @param z 始点と終点の路面の高さ
 * @param g 始点と終点の地面の高さ（左の縁は 1m 高く、右の縁は 1m 低い）
 * @returns 四角形と壁
 */
function skirts(z: [number, number], g: [number, number]) {
  const verts: number[] = [];
  const barriers: ViaductBarrierSegment[] = [];
  const pts: Vec2[] = [
    [0, 0],
    [10, 0],
  ];
  /**
   * 地面の高さ
   * @param p 位置
   * @returns 高さ
   */
  const groundAt = (p: Vec2): number => g[0] + ((g[1] - g[0]) * p[0]) / 10 + Math.sign(p[1]);
  emitRampSkirts(pts, 3.65, (_p, i) => z[i], groundAt, verts, barriers);
  return { quads: quadsOf(verts), walls: barriers.map(wall) };
}

/**
 * 東へ 10m で 5m から 7m へ上る、車道半幅 4m の床版を作る
 * @param openings 壁高欄を置かない床版
 * @returns 四角形・壁・床版の外形
 */
function deckOf(openings?: DeckArea[]) {
  const verts: number[] = [];
  const barriers: ViaductBarrierSegment[] = [];
  const decks: ViaductDeckOutline[] = [];
  const pts: Vec2[] = [
    [0, 0],
    [10, 0],
  ];
  emitViaductDeckAndBarriers(pts, 4, (_p, i) => 5 + i * 2, verts, barriers, decks, openings);
  return { quads: quadsOf(verts), barriers, decks };
}

describe('床版と左右の壁高欄', () => {
  it('床版の下面を路面の 80cm 下に張り、壁高欄を外側・内側・天端の 3 面で左右に立てる', () => {
    const { quads, barriers } = deckOf();
    expect(quads).toEqual([
      // 床版の下面
      [
        [0, 4.2, 4.35],
        [0, 4.2, -4.35],
        [10, 6.2, -4.35],
        [10, 6.2, 4.35],
      ],
      // 左の壁高欄（外側・内側・天端）
      [
        [0, 4.2, 4.35],
        [10, 6.2, 4.35],
        [10, 8, 4.35],
        [0, 6, 4.35],
      ],
      [
        [10, 7, 4],
        [0, 5, 4],
        [0, 6, 4],
        [10, 8, 4],
      ],
      [
        [0, 6, 4],
        [0, 6, 4.35],
        [10, 8, 4.35],
        [10, 8, 4],
      ],
      // 右の壁高欄（面の向きを外へそろえるため、終点側から回る）
      [
        [10, 6.2, -4.35],
        [0, 4.2, -4.35],
        [0, 6, -4.35],
        [10, 8, -4.35],
      ],
      [
        [0, 5, -4],
        [10, 7, -4],
        [10, 8, -4],
        [0, 6, -4],
      ],
      [
        [10, 8, -4],
        [10, 8, -4.35],
        [0, 6, -4.35],
        [0, 6, -4],
      ],
    ]);
    expect(barriers.map(wall)).toEqual([
      [0, 4, 10, 4, 6, 7],
      [0, -4, 10, -4, 6, 7],
    ]);
  });

  it('床版の外形は、壁高欄の外側の縁と路面の高さにする', () => {
    const [deck] = deckOf().decks;
    expect([deck.left, deck.right].map((side) => side.map((p) => p.map(r6)))).toEqual([
      [
        [0, 4.35, 5],
        [10, 4.35, 7],
      ],
      [
        [0, -4.35, 5],
        [10, -4.35, 7],
      ],
    ]);
  });

  it('途中が開いた坂の壁高欄は、残った範囲ごとに坂の高さへ合わせる', () => {
    const across: Vec2[] = [
      [5, -20],
      [5, 20],
    ];
    const { quads, barriers } = deckOf([{ pts: across, halfWidth: 3.01 }]);
    const expected = [
      [0, 4, 2, 4, 5.2, 6.2],
      [8, 4, 10, 4, 6.8, 7.8],
      [0, -4, 2, -4, 5.2, 6.2],
      [8, -4, 10, -4, 6.8, 7.8],
    ];
    expect(barriers).toHaveLength(4);
    for (const [i, b] of barriers.entries()) {
      for (const [k, v] of wall(b).entries()) expect(v).toBeCloseTo(expected[i][k], 2);
    }
    // 2 つ目の範囲（X = 8 から 10）の外側の面
    const outer = [
      [8, 5.8, 4.35],
      [10, 6.2, 4.35],
      [10, 8, 4.35],
      [8, 7.6, 4.35],
    ];
    expect(quads).toHaveLength(13);
    for (const [i, v] of quads[4].entries()) {
      for (const [k, x] of v.entries()) expect(x).toBeCloseTo(outer[i][k], 2);
    }
  });

  it('点が 1 つだけの線からは何も作らない', () => {
    const verts: number[] = [];
    const decks: ViaductDeckOutline[] = [];
    emitViaductDeckAndBarriers([[0, 0]], 4, () => 5, verts, [], decks);
    expect([verts, decks]).toEqual([[], []]);
  });
});

describe('坂の側面の壁', () => {
  it('地面の 50cm 下から床版の下面までを左右でふさぎ、車が入れない壁を立てる', () => {
    expect(skirts([3, 6], [1, 2])).toEqual({
      quads: [
        [
          [0, 0.5, 4],
          [10, 1.5, 4],
          [10, 5.2, 4],
          [0, 2.2, 4],
        ],
        [
          [10, 1.5, -4],
          [0, 0.5, -4],
          [0, 2.2, -4],
          [10, 5.2, -4],
        ],
      ],
      walls: [
        [0, 4, 10, 4, 1, 4.3],
        [0, -4, 10, -4, 1, 4.3],
      ],
    });
  });

  it.each<[string, [number, number], number, number]>([
    ['終点だけ床版の下が空く', [1, 3], 2, 2],
    ['始点だけ床版の下が空く', [3, 1], 2, 2],
    ['床版の下は空かないが、段差はある', [0.8, 0.8], 0, 2],
    ['段差がちょうど 45cm', [0.45, 0.45], 0, 2],
    ['段差が 45cm 未満', [0.44, 0.44], 0, 0],
  ])('%s（路面の高さ %j）', (_label, z, quads, walls) => {
    const s = skirts(z, [0, 0]);
    expect([s.quads.length, s.walls.length]).toEqual([quads, walls]);
  });

  it('段差は、標高ではなく地面からの高さで決める', () => {
    expect(skirts([10.4, 10.4], [10, 10])).toEqual({ quads: [], walls: [] });
  });

  it('床版の下面が地面より低い端では、下面の高さまでの壁にする', () => {
    const { quads } = skirts([0, 3], [0, 0]);
    expect(quads[0]).toEqual([
      [0, -0.8, 4],
      [10, -0.5, 4],
      [10, 2.2, 4],
      [0, -0.8, 4],
    ]);
    expect(skirts([3, 0], [0, 0]).quads[1]).toEqual([
      [10, -0.8, -4],
      [0, -0.5, -4],
      [0, 2.2, -4],
      [10, -0.8, -4],
    ]);
  });

  it.each<[string, [number, number], [number, number], number, number]>([
    ['上り', [3, 14], [1, 2], 0, 3],
    ['下り', [14, 3], [2, 1], 10, 7],
  ])('地面から 5m の高さで打ち切り、横向きの壁で閉じる（%s）', (_label, z, g, low, cut) => {
    const { quads, walls } = skirts(z, g);
    const [x0, x1] = [Math.min(low, cut), Math.max(low, cut)];
    expect(walls).toEqual([
      [x0, 4, x1, 4, 0.65, 4.45],
      [x0, -4, x1, -4, 0.65, 4.45],
      [cut, 4, cut, -4, 0.8, 6.1],
    ]);
    expect(quads).toHaveLength(4);
    /**
     * 側面の壁の、端ごとの下端と上端
     * @param x 端の X
     * @returns [下端, 上端]
     */
    const edge = (x: number) =>
      quads[0]
        .filter((v) => v[0] === x)
        .map((v) => v[1])
        .sort((a, b) => a - b);
    expect([edge(low), edge(cut)]).toEqual([
      [0.5, 2.2],
      [0.8, 5.5],
    ]);
    expect(quads.slice(2)).toEqual([
      [
        [cut, 0.8, 4],
        [cut, 0.8, -4],
        [cut, 5.5, -4],
        [cut, 5.5, 4],
      ],
      [
        [cut, 0.8, -4],
        [cut, 0.8, 4],
        [cut, 5.5, 4],
        [cut, 5.5, -4],
      ],
    ]);
  });

  it('5m ちょうどからは壁を立てない', () => {
    expect(skirts([5, 5], [0, 0])).toEqual({ quads: [], walls: [] });
    expect(skirts([4.9, 4.9], [0, 0]).walls).toHaveLength(2);
    expect(skirts([2, 5], [0, 0]).walls[2]).toEqual([10, 4, 10, -4, -0.5, 4.8]);
    expect(skirts([5, 2], [0, 0]).walls[2]).toEqual([0, 4, 0, -4, -0.5, 4.8]);
  });
});

describe('箱と、交差点の隅の壁高欄', () => {
  it('箱は底面を除く 5 面で、中心から幅と奥行の半分ずつ広がる', () => {
    const verts: number[] = [];
    pushAxisBox(verts, 10, 20, 2, 6, 1, 5);
    expect(quadsOf(verts)).toHaveLength(5);
    expect(extent(verts)).toEqual([
      [9, 11],
      [1, 5],
      [17, 23],
    ]);
  });

  it('隅の壁高欄は、両端の平均の高さで、床版の下面から 1m 上まで立てる', () => {
    const verts: number[] = [];
    const barriers: ViaductBarrierSegment[] = [];
    const corner: Vec2[] = [
      [0, 0],
      [10, 0],
    ];
    emitViaductCornerBarrier(corner, (p) => 5 + p[0] * 0.2, verts, barriers);
    expect(extent(verts)).toEqual([
      [0, 10],
      [5.2, 7],
      [-0.175, 0.175],
    ]);
    expect(barriers.map(wall)).toEqual([[0, 0, 10, 0, 6, 7]]);
  });
});

describe('斜めの壁高欄', () => {
  it('壁の向きと直角に、左右へ 17.5cm ずつ厚みを付け、4 面で囲む', () => {
    const verts: number[] = [];
    // 向きは (0.6, 0.8)、左は (-0.8, 0.6)
    const corner: Vec2[] = [
      [1, 2],
      [7, 10],
    ];
    emitViaductCornerBarrier(corner, () => 5, verts, []);
    const [left0, left1] = [
      [0.86, 2.105],
      [6.86, 10.105],
    ];
    const [right0, right1] = [
      [1.14, 1.895],
      [7.14, 9.895],
    ];
    /**
     * 高さを付けた頂点
     * @param at 位置
     * @param z 高さ
     * @returns 頂点
     */
    const v = (at: number[], z: number): Vertex => [at[0], z, at[1]];
    const [low, top] = [4.2, 6];
    expect(quadsOf(verts)).toEqual([
      [v(left0, low), v(left1, low), v(left1, top), v(left0, top)],
      [v(right1, low), v(right0, low), v(right0, top), v(right1, top)],
      [v(left0, top), v(left1, top), v(right1, top), v(right0, top)],
      [v(right0, low), v(right1, low), v(left1, low), v(left0, low)],
    ]);
  });

  it('長さの無い区間には壁を作らない', () => {
    const verts: number[] = [];
    const point: Vec2[] = [
      [1, 2],
      [1, 2],
    ];
    emitViaductCornerBarrier(point, () => 5, verts, []);
    expect(verts).toEqual([]);
  });
});

/** 橋脚の条件 */
interface PillarCase {
  len?: number;
  /** 始点の路面の高さ */
  z?: number;
  /** 1m 進むごとに上がる高さ */
  slope?: number;
  ground?: number;
  roads?: GroundRoadRef[];
  min?: number;
}

/**
 * 東へ伸びる高架の橋脚を置く
 * @param c 条件
 * @returns 橋脚とメッシュ
 */
function pillarsOf(c: PillarCase): { pillars: ViaductPillarBox[]; verts: number[] } {
  const { len = 30, z = 10, slope = 0, ground = 0, roads = [], min } = c;
  const steps = Math.ceil(len / 6);
  const pts = Array.from({ length: steps + 1 }, (_, i): Vec2 => [(len * i) / steps, 0]);
  const verts: number[] = [];
  const pillars: ViaductPillarBox[] = [];
  emitViaductPillars(
    pts,
    (p) => z + p[0] * slope,
    () => ground,
    roads,
    verts,
    pillars,
    min,
  );
  return { pillars, verts };
}

/**
 * 高架の下を東西に通る道路
 * @param y 道路の位置
 * @param hasMedian 中央分離帯があるか
 * @returns 車道の半幅 4m・歩道 2m の道路
 */
function roadAt(y: number, hasMedian = false): GroundRoadRef {
  const pts: Vec2[] = [
    [-50, y],
    [-50, y],
    [100, y],
  ];
  return { pts, halfWidth: 4, sidewalkWidth: 2, hasMedian };
}

describe('高架の橋脚', () => {
  it('14m の所から 28m おきに、地面から床版の下面まで立てる', () => {
    const { pillars, verts } = pillarsOf({ len: 60, z: 6, slope: 0.1, ground: 1 });
    expect(pillars).toHaveLength(2);
    for (const [i, [x, zTop]] of [
      [14, 6.6],
      [42, 9.4],
    ].entries()) {
      expect(pillars[i]).toMatchObject({ y: 0, w: 1.8, d: 1.8, zBottom: 1, kind: 'column' });
      expect(pillars[i].x).toBeCloseTo(x, 9);
      expect(pillars[i].zTop).toBeCloseTo(zTop, 9);
    }
    expect(extent(verts)).toEqual([
      [13.1, 42.9],
      [1, 9.4],
      [-0.9, 0.9],
    ]);
  });

  it.each([
    [15.9, []],
    [16, [8]],
    [47.9, [14]],
    [48, [14, 42]],
  ])('長さ %f m の高架では %j m の所に立てる（終点の 6m 手前まで）', (len, expected) => {
    expect(pillarsOf({ len }).pillars.map((p) => r6(p.x))).toEqual(expected);
  });

  it.each([
    [2.8, undefined, 1],
    [2.7, undefined, 0],
    [5, 5, 1],
    [4.9, 5, 0],
  ])('地面からの高さ %f m（下限 %s）では %i 本', (z, min, count) => {
    expect(pillarsOf({ z, min }).pillars).toHaveLength(count);
  });

  it('中央分離帯のある道路の上では、分離帯に細い柱を立てる', () => {
    const { pillars, verts } = pillarsOf({ roads: [roadAt(2, true)] });
    expect(pillars).toHaveLength(1);
    expect(pillars[0]).toMatchObject({ y: 2, w: 1.1, d: 1.1, zBottom: 0, zTop: 9.2, kind: 'column' });
    expect(extent(verts)[2]).toEqual([1.45, 2.55]);
  });

  it('ほかの道路の上では、歩道の外に 2 本の脚を立て、梁でつなぐ', () => {
    const { pillars, verts } = pillarsOf({ roads: [roadAt(1)] });
    const leg = { w: 1.2, d: 1.2, zBottom: 0, zTop: 9.2, kind: 'portal' };
    expect(pillars).toHaveLength(2);
    expect(pillars[0]).toMatchObject({ ...leg, y: 8.5, beam: { toY: -6.5, halfThick: 0.7 } });
    expect(pillars[0].beam?.toX).toBeCloseTo(14, 9);
    expect(pillars[0].beam?.zBottom).toBeCloseTo(8, 9);
    expect(pillars[1]).toMatchObject({ ...leg, y: -6.5 });
    expect(pillars[1]).not.toHaveProperty('beam');
    expect(extent(verts)).toEqual([
      [13.3, 14.7],
      [0, 9.2],
      [-7.1, 9.1],
    ]);
  });

  it('低い高架でも、梁の下は地面から 4.5m 空ける', () => {
    const { pillars } = pillarsOf({ z: 7, ground: 1, roads: [roadAt(0)] });
    expect(pillars[0].beam?.zBottom).toBeCloseTo(5.5, 9);
  });

  it('道路は歩道の 1m 外まで見て、いちばん近いものに合わせる', () => {
    expect(pillarsOf({ roads: [roadAt(7)] }).pillars[0].kind).toBe('portal');
    expect(pillarsOf({ roads: [roadAt(7.1)] }).pillars[0].kind).toBe('column');
    const [near, far] = [roadAt(1), roadAt(5, true)];
    for (const roads of [
      [near, far],
      [far, near],
    ]) {
      expect(pillarsOf({ roads }).pillars[0]).toMatchObject({ y: 8.5, kind: 'portal' });
    }
  });
});

describe('壁高欄を開ける範囲を探す細かさ', () => {
  /**
   * 南北に通る床版
   * @param x 中央の X
   * @param halfWidth 半幅
   * @returns 床版
   */
  const deckAt = (x: number, halfWidth: number) => ({
    pts: [
      [x, -50],
      [x, 50],
    ] as Vec2[],
    halfWidth,
  });

  it('床版の端の線上にある壁は、床版の内側とみなす', () => {
    const deck: DeckArea = {
      pts: [
        [0, 0],
        [10, 0],
      ],
      halfWidth: 2.01,
    };
    for (const x of [0, 10]) {
      const spans = visibleBarrierSpans([x, 0], [x, 5], [deck]);
      expect(spans).toHaveLength(1);
      expect(spans[0][0]).toBeCloseTo(0.4, 3);
    }
  });

  it('幅 60cm の床版でも見落とさない', () => {
    const spans = visibleBarrierSpans([-5, 0], [5, 0], [deckAt(-1.9, 0.31)]);
    expect(spans).toHaveLength(2);
    expect(spans[0][1]).toBeCloseTo(0.28, 3);
    expect(spans[1][0]).toBeCloseTo(0.34, 3);
  });

  it('終わりの 20cm だけが床版に入る壁も短くする', () => {
    const [span] = visibleBarrierSpans([0, 0], [10, 0], [deckAt(12, 2.21)]);
    expect(span[0]).toBe(0);
    expect(span[1]).toBeCloseTo(0.98, 3);
  });
});

describe('斜めの高架と折れ曲がった道路の橋脚', () => {
  /**
   * (0.6, 0.8) の向きへ、100m で 10m 上る高架の橋脚
   * @param step 中心線の点の間隔
   * @returns 橋脚の [X, Y, 下端, 上端]
   */
  function diagonal(step: number): number[][] {
    const pts = Array.from({ length: 100 / step + 1 }, (_, i): Vec2 => [0.6 * step * i, 0.8 * step * i]);
    const pillars: ViaductPillarBox[] = [];
    emitViaductPillars(
      pts,
      (_p, i) => 10 + (step * i) / 10,
      (p) => p[1] / 80,
      [],
      [],
      pillars,
    );
    return pillars.map((b) => [b.x, b.y, b.zBottom, b.zTop].map(r6));
  }

  it('始点から 14m、以後 28m おきに、床版の下面から地面まで立てる', () => {
    const expected = [14, 42, 70].map((s) => [0.6 * s, 0.8 * s, s / 100, 9.2 + s / 10].map(r6));
    expect(diagonal(10)).toEqual(expected);
    // 点の間隔が橋脚の間隔より長くても、間を飛ばさない
    expect(diagonal(100)).toEqual(expected);
  });

  /**
   * 東へ 28m の高架の橋脚（位置は (14, 0)）を、地上の道路をまたいで立てる
   * @param roads 地上の道路の中心線（車道の半幅 3m・歩道 2m）
   * @param median 中央分離帯のある道路の番号
   * @param ground 地面の高さ（路面は 12m）
   * @returns 橋脚の [X, Y]
   */
  function over(roads: Vec2[][], median = -1, ground = 0): number[][] {
    const pillars: ViaductPillarBox[] = [];
    const refs = roads.map((pts, i): GroundRoadRef => ({
      pts,
      halfWidth: 3,
      sidewalkWidth: 2,
      hasMedian: i === median,
    }));
    const deck: Vec2[] = [
      [0, 0],
      [28, 0],
    ];
    emitViaductPillars(
      deck,
      () => 12,
      () => ground,
      refs,
      [],
      pillars,
    );
    return pillars.map((b) => [b.x, b.y].map(r6));
  }

  it('道路と直角の向きに、歩道の外 1.5m まで離して 2 本立てる', () => {
    const bent: Vec2[] = [
      [8, -8],
      [20, 8],
      [114, 8],
    ];
    expect(over([bent])).toEqual([
      [8.8, 3.9],
      [19.2, -3.9],
    ]);
  });

  it('折れ目が最も近いときは、手前の区間の向きに合わせる', () => {
    const corner: Vec2[] = [
      [4, 6],
      [14, 1],
      [24, 6],
    ];
    expect(over([corner])).toEqual([
      [16.906888, 6.813777],
      [11.093112, -4.813777],
    ]);
  });

  it('始点が重なった道路でも、続く区間の向きに合わせる', () => {
    const doubled: Vec2[] = [
      [14, 1],
      [14, 1],
      [14, 50],
    ];
    expect(over([doubled])).toEqual([
      [7.5, 1],
      [20.5, 1],
    ]);
  });

  it('同じ距離に 2 本の道路があるときは、先の道路に合わせる', () => {
    const [north, south] = [-2, 2].map((y): Vec2[] => [
      [0, y],
      [28, y],
    ]);
    expect(over([north, south], 0)).toEqual([[14, -2]]);
    expect(over([north, south], 1)).toHaveLength(2);
  });

  it('標高ではなく、地面からの高さが足りないときに橋脚を省く', () => {
    expect(over([], -1, 9.1)).toHaveLength(1);
    expect(over([], -1, 9.3)).toEqual([]);
  });
});
