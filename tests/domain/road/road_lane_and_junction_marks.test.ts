import { describe, expect, it } from 'vitest';
import { planEdgeBusStopSlots } from '../../../src/domain/road/busStops';
import type { Vec2 } from '../../../src/domain/road/centerline';
import { emitNodeDecals } from '../../../src/domain/road/network/JunctionDecals';
import {
  buildEdgeMarkings,
  dashSetbackAt,
  edgeEndContext,
  emitLaneAndCenterMarkings,
} from '../../../src/domain/road/network/LaneMarkings';
import {
  type Decal,
  type EdgeCenterlineEntry,
  type Sinks,
  TriangleSink,
} from '../../../src/domain/road/network/NetworkTypes';
import { DECAL_SURFACE_OFFSET } from '../../../src/domain/road/roadDecals';
import type { JunctionKind, LayoutArm, LayoutEdge, LayoutNode } from '../../../src/domain/road/roadLayout';
import type { EdgeMarkingMeshes } from '../../../src/domain/road/roadMarkings';
import type { MapEdge, MapNode } from '../../../src/domain/schema/mapSchema';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';

/** 横断歩道のある端で、車線の線を始める距離 [m] */
const SETBACK = 5.2;
/** 線 1 本（始まり・終わり・道路中央からの両端の距離） */
type Line = [from: number, to: number, side0: number, side1: number];

/**
 * 小数 3 桁に丸める
 * @param v 値
 * @returns 丸めた値
 */
function r3(v: number): number {
  return Math.round(v * 1000) / 1000 + 0;
}

/**
 * まっすぐな道路の線を引く
 * @param roadProfile 道路断面
 * @param len 長さ
 * @param setback 両端で線を引かない距離
 * @returns 線
 */
function linesOf(roadProfile: MapEdge['roadProfile'], len: number, setback: [number, number]): Line[] {
  const lines = new TriangleSink();
  const pts: Vec2[] = [
    [0, 0],
    [len, 0],
  ];
  emitLaneAndCenterMarkings(gedge('e', 'a', 'b', { roadProfile }), pts, len, setback, () => 2, {
    lines,
  } as unknown as Sinks);
  const out: Line[] = [];
  for (let i = 0; i < lines.data.length; i += 18) {
    const quad = lines.data.slice(i, i + 18);
    const xs = quad.filter((_, k) => k % 3 === 0);
    const ys = quad.filter((_, k) => k % 3 === 2);
    expect(quad.filter((_, k) => k % 3 === 1).every((z) => Math.abs(z - 2.15) < 1e-9)).toBe(true);
    out.push([r3(Math.min(...xs)), r3(Math.max(...xs)), r3(Math.min(...ys)), r3(Math.max(...ys))]);
  }
  return out;
}

/**
 * 3m おきの破線
 * @param from 始まり
 * @param count 本数
 * @param y 道路中央からの距離
 * @param half 線の半幅
 * @returns 線
 */
function dashes(from: number, count: number, y: number, half: number): Line[] {
  return Array.from({ length: count }, (_, i) => [r3(from + i * 6), r3(from + i * 6 + 3), r3(y - half), r3(y + half)]);
}

describe('中央線と車線の線', () => {
  it('1 本の道路で破線を引くのは 6km まで', () => {
    const xs = linesOf('R1_2L', 7000, [0, 0]).map((l) => l[1]);
    const dashEnds = xs.filter((x) => x > 100 && x < 6900);
    expect(Math.max(...dashEnds)).toBeGreaterThan(5900);
    expect(Math.max(...dashEnds)).toBeLessThan(6100);
  });

  it('片側 1 車線は、停止線の手前 3m だけ実線、残りは破線の中央線を引く', () => {
    expect(linesOf('R1_2L', 100, [SETBACK, SETBACK])).toEqual([
      [5.2, 8.2, -0.1, 0.1],
      [91.8, 94.8, -0.1, 0.1],
      ...dashes(8.2, 14, 0, 0.1),
    ]);
  });

  it('横断歩道の無い端では、端から破線を引き、最後の 1 本は道路の端で止める', () => {
    expect(linesOf('R1_2L', 100, [0, 0])).toEqual(dashes(0, 17, 0, 0.1));
    expect(linesOf('R1_2L', 98, [0, 0]).at(-1)).toEqual([96, 98, -0.1, 0.1]);
    // 残りが 5cm 未満なら引かない
    expect(linesOf('R1_2L', 96.04, [0, 0])).toEqual(dashes(0, 16, 0, 0.1));
    expect(linesOf('R1_2L', 1, [0, 0])).toEqual([[0, 1, -0.1, 0.1]]);
    expect(linesOf('R1_2L', 100, [SETBACK, 0])).toEqual([
      [5.2, 8.2, -0.1, 0.1],
      ...dashes(8.2, 15, 0, 0.1),
      [98.2, 100, -0.1, 0.1],
    ]);
    expect(linesOf('R1_2L', 100, [0, SETBACK])).toEqual([
      [91.8, 94.8, -0.1, 0.1],
      ...dashes(0, 15, 0, 0.1),
      [90, 91.8, -0.1, 0.1],
    ]);
  });

  it('片側 2 車線は、中央線を実線、左右の車線の境を破線にする', () => {
    const lines = linesOf('R2_4L', 100, [SETBACK, SETBACK]);
    expect(lines[0]).toEqual([5.2, 94.8, -0.1, 0.1]);
    for (const [k, y] of [3.25, -3.25].entries()) {
      expect(lines.slice(1 + k * 16, 17 + k * 16)).toEqual([
        [5.2, 8.2, r3(y - 0.08), r3(y + 0.08)],
        [91.8, 94.8, r3(y - 0.08), r3(y + 0.08)],
        ...dashes(8.2, 14, y, 0.08),
      ]);
    }
    expect(lines).toHaveLength(33);
  });

  it('中央分離帯のある道路は、中央線を引かず、車線の境だけを引く', () => {
    expect(linesOf('R3_4L_MED', 100, [0, 0])).toEqual([...dashes(0, 17, 4, 0.08), ...dashes(0, 17, -4, 0.08)]);
    expect(linesOf('R4_6L_MED', 100, [0, 0])).toHaveLength(17 * 4);
  });

  it.each<[string, number, Line[]]>([
    ['1m 未満なら何も引かない', 11.3, []],
    ['片側の実線しか入らない', 12, [[5.2, 6.8, -0.1, 0.1]]],
    ['反対側の実線が 0.5m 未満なら引かない', 13.6, [[5.2, 8.2, -0.1, 0.1]]],
    [
      '反対側の実線を、重ならない分だけ引く',
      14,
      [
        [5.2, 8.2, -0.1, 0.1],
        [8.2, 8.8, -0.1, 0.1],
      ],
    ],
    [
      '間の破線が 1m 未満なら引かない',
      17,
      [
        [5.2, 8.2, -0.1, 0.1],
        [8.8, 11.8, -0.1, 0.1],
      ],
    ],
  ])('短い道路: %s（%f m）', (_label, len, expected) => {
    expect(linesOf('R1_2L', len, [SETBACK, SETBACK])).toEqual(expected);
  });

  it('1 車線の道路には線を引かない', () => {
    expect(linesOf('R1_1L', 100, [0, 0])).toEqual([]);
  });
});

/**
 * 原点の交差点から伸びる枝
 * @param edgeId 道路の ID
 * @param angle 向き [rad]
 * @param halfWidth 車道の半幅
 * @returns 枝
 */
function arm(edgeId: string, angle: number, halfWidth = 4): LayoutArm {
  const dir: Vec2 = [Math.cos(angle), Math.sin(angle)];
  return {
    edgeId,
    end: 'from',
    angle,
    trim: 10,
    mouth: [dir[0] * 10, dir[1] * 10],
    dir,
    halfWidth,
    sidewalkPlus: 2,
    sidewalkMinus: 2,
    bent: false,
    outward: [
      [0, 0],
      [dir[0] * 60, dir[1] * 60],
    ],
  };
}

/**
 * レイアウトノード
 * @param kind 種別
 * @param arms 枝
 * @returns ノード
 */
function layoutNode(kind: JunctionKind, arms: LayoutArm[]): LayoutNode {
  return { nodeId: 'J', kind, arms, carriageway: [], sidewalkCorners: [] };
}

/**
 * どこでも同じ高さの路面
 * @param z 高さ
 * @returns 位置 → 標高
 */
function flat(z: number): (p: Vec2) => number {
  /**
   * 標高
   * @returns 高さ
   */
  const surface = () => z;
  return surface;
}

/** 標示を置く条件 */
interface MarkCase {
  ln: LayoutNode;
  node?: Partial<MapNode>;
  edges?: MapEdge[];
  /** 両端を除いた道路の長さ */
  lengths?: Record<string, number>;
  centerlines?: Array<[string, EdgeCenterlineEntry]>;
  jz?: (p: Vec2) => number;
  elevated?: boolean;
  viaduct?: boolean;
}

/**
 * 交差点の標示を置く
 * @param c 条件
 * @returns 標示と、メッシュの頂点の高さ
 */
function marksOf(c: MarkCase): { decals: Decal[]; heights: number[] } {
  const mesh: number[] = [];
  const layoutEdges = new Map(
    c.ln.arms.map(({ edgeId }): [string, LayoutEdge] => {
      const base: Vec2[] = [
        [0, 0],
        [c.lengths?.[edgeId] ?? 40, 0],
      ];
      return [edgeId, { edgeId, centerline: base, trimStart: 0, trimEnd: 0, base }];
    }),
  );
  const edges = c.edges ?? c.ln.arms.map((a) => gedge(a.edgeId, 'J', `end-${a.edgeId}`));
  const decals = emitNodeDecals(
    c.ln,
    gnode('J', 0, 0, c.node),
    layoutEdges,
    new Map(edges.map((e) => [e.id, e])),
    c.jz ?? (() => 1),
    new Map(c.centerlines),
    c.elevated ?? false,
    c.viaduct ?? false,
    mesh,
  );
  return { decals, heights: mesh.filter((_, i) => i % 3 === 1).map((h) => h - DECAL_SURFACE_OFFSET) };
}

/**
 * 標示を、比べやすい形にする
 * @param decals 標示
 * @returns 種類・位置・高さ・向き・幅
 */
function rows(decals: Decal[]): Array<[string, number, number, number, number, number]> {
  return decals.map((d) => [d.kind, r3(d.x), r3(d.y), r3(d.z), r3(d.angle), r3(d.width ?? 0)]);
}

const PI = r3(Math.PI);

describe('交差点の横断歩道と停止線', () => {
  const east = arm('east', 0);
  const west = arm('west', Math.PI);
  const north = arm('north', Math.PI / 2, 3);

  it('口元から 2m に横断歩道、その 3.2m 先の進入車線側に停止線を置く', () => {
    expect(rows(marksOf({ ln: layoutNode('junction', [east, north, west]) }).decals)).toEqual([
      ['crosswalk', 12, 0, 1, 0, 7.6],
      ['stop_line', 15.2, 1.92, 1, 0, 3.4],
      ['crosswalk', 0, 12, 1, r3(Math.PI / 2), 5.7],
      ['stop_line', -1.44, 15.2, 1, r3(Math.PI / 2), 2.55],
      ['crosswalk', -12, 0, 1, PI, 7.6],
      ['stop_line', -15.2, -1.92, 1, PI, 3.4],
    ]);
  });

  it('1 車線の道路は、交差点へ入る向きのときだけ、中央に停止線を置く', () => {
    const roadProfile = 'R1_1L';
    const edges = [
      gedge('east', 'J', 'x', { roadProfile, onewayDirection: 'forward' }),
      gedge('north', 'J', 'x', { roadProfile, onewayDirection: 'backward' }),
      gedge('west', 'x', 'J', { roadProfile }),
    ];
    const { decals } = marksOf({ ln: layoutNode('junction', [east, north, west]), edges });
    expect(rows(decals.filter((d) => d.kind === 'stop_line'))).toEqual([
      ['stop_line', 0, 15.2, 1, r3(Math.PI / 2), 4.5],
      ['stop_line', -15.2, 0, 1, PI, 6],
    ]);
  });

  it('8m に満たない道路には置かず、坂道の取付道路には停止線だけを置く', () => {
    const edges = [
      gedge('east', 'J', 'x', { elevationMode: 'ramp' }),
      gedge('north', 'J', 'x'),
      gedge('west', 'J', 'x'),
    ];
    const { decals } = marksOf({
      ln: layoutNode('junction', [east, north, west]),
      edges,
      lengths: { north: 7.9, west: 8 },
    });
    expect(decals.map((d) => [d.kind, Math.sign(r3(d.x))])).toEqual([
      ['stop_line', 1],
      ['crosswalk', -1],
      ['stop_line', -1],
    ]);
  });

  it('高さは、道路の路面・道路の中心線・交差点の順にあるものを使う', () => {
    const pts: Vec2[] = [
      [0, 0],
      [0, 60],
    ];
    const { decals, heights } = marksOf({
      ln: layoutNode('junction', [east, north, west]),
      centerlines: [
        ['east', { pts, centerZs: [9, 9], surfaceAt: flat(3) }],
        ['north', { pts, centerZs: [5, 5] }],
      ],
    });
    expect(decals.map((d) => d.z)).toEqual([3, 3, 5, 5, 1, 1]);
    expect([...new Set(heights.map(r3))]).toEqual([3, 5, 1]);
  });

  it.each<[string, Omit<MarkCase, 'ln'>, JunctionKind]>([
    ['行き止まり', {}, 'dead_end'],
    ['道なりの点', {}, 'waypoint'],
    ['交差点として扱わない点', {}, 'none'],
    ['横断歩道なしの指定', { node: { override: 'no_crosswalk' } }, 'junction'],
    ['高架の交差点', { viaduct: true }, 'junction'],
  ])('%sには何も置かない', (_label, c, kind) => {
    expect(marksOf({ ...c, ln: layoutNode(kind, [east, north, west]) })).toEqual({ decals: [], heights: [] });
  });
});

describe('一本道の横断歩道', () => {
  const east = arm('east', 0);
  const west = arm('west', Math.PI, 5);

  it('中央に 1 本だけ置き、両側に停止線を置く', () => {
    expect(rows(marksOf({ ln: layoutNode('pedestrian_crossing', [east, west]) }).decals)).toEqual([
      ['crosswalk', 0, 0, 1, 0, 9.5],
      ['stop_line', 3.2, 1.92, 1, 0, 3.4],
      ['stop_line', -3.2, -2.4, 1, PI, 4.25],
    ]);
  });

  it('横断歩道は、中央より低い路面に沈めない', () => {
    /**
     * 中央から離れるほど低い路面
     * @param p 位置
     * @returns 標高
     */
    const slope = (p: Vec2) => 1 - Math.abs(p[0]) - Math.abs(p[1]);
    const entry: EdgeCenterlineEntry = { pts: [], centerZs: [], surfaceAt: flat(5) };
    const { heights } = marksOf({
      ln: layoutNode('pedestrian_crossing', [east, west]),
      jz: slope,
      centerlines: [
        ['east', entry],
        ['west', entry],
      ],
    });
    expect([...new Set(heights.map(r3))]).toEqual([1, 5]);
  });

  it('片側でも 8m に満たなければ置かない', () => {
    expect(marksOf({ ln: layoutNode('pedestrian_crossing', [east, west]), lengths: { west: 7 } }).decals).toEqual([]);
  });

  it.each([
    [161, 3],
    [159, 4],
  ])('曲がり角（%i 度）では、20 度を超えて曲がるときだけ道路ごとに置く', (deg, count) => {
    const bent = arm('west', (deg * Math.PI) / 180);
    expect(marksOf({ ln: layoutNode('pedestrian_crossing', [east, bent]) }).decals).toHaveLength(count);
  });
});

describe('スクランブル交差点', () => {
  const arms = [arm('a', 0.1), arm('b', 2), arm('c', 4)];
  const node: Partial<MapNode> = { override: 'scramble' };

  it('斜めの横断歩道 2 本を、いちばん遠い口元の 1.35 倍の幅で先頭に置く', () => {
    arms[1].mouth = [0, 12];
    const { decals } = marksOf({ ln: layoutNode('junction', arms), node });
    expect(decals).toHaveLength(8);
    expect(rows(decals.slice(0, 2))).toEqual([
      ['scramble_crosswalk', 0, 0, 1, r3(0.1 + Math.PI / 4), 16.2],
      ['scramble_crosswalk', 0, 0, 1, r3(0.1 - Math.PI / 4), 16.2],
    ]);
  });

  it('幅は、交差点の中心から口元までの距離で決める', () => {
    const mouths: Vec2[] = [
      [105, 50],
      [100, 62],
      [95, 50],
    ];
    const ln = layoutNode(
      'junction',
      arms.map((a, i): LayoutArm => ({ ...a, mouth: mouths[i] })),
    );
    expect(marksOf({ ln, node: { ...node, x: 100, y: 50 } }).decals[0].width).toBeCloseTo(16.2, 9);
  });

  it('狭い交差点でも 10.8m の幅にし、地面から離れた交差点には置かない', () => {
    const near = arms.map((a): LayoutArm => ({ ...a, mouth: [5, 0] }));
    const ln = layoutNode('junction', near);
    expect(marksOf({ ln, node }).decals[0].width).toBeCloseTo(10.8, 9);
    expect(marksOf({ ln, node, elevated: true }).decals.map((d) => d.kind)).not.toContain('scramble_crosswalk');
    expect(marksOf({ ln }).decals.map((d) => d.kind)).not.toContain('scramble_crosswalk');
  });
});

describe('道路の端の扱い', () => {
  const J = gnode('J', 0, 0);
  const ln = layoutNode('junction', []);
  /**
   * 交差点につながる道路
   * @param modes 道路ごとの高さの種類
   * @returns ノードごとの道路
   */
  const joined = (...modes: MapEdge['elevationMode'][]): Map<string, MapEdge[]> =>
    new Map([['J', modes.map((elevationMode, i) => gedge(`e${i}`, 'J', 'x', { elevationMode }))]]);

  it('横断歩道を置く端だけ、線を 5.2m 引っ込める', () => {
    const ground = joined('ground', 'viaduct');
    expect(dashSetbackAt(ln, J, ground)).toBeCloseTo(SETBACK, 9);
    expect(dashSetbackAt(layoutNode('pedestrian_crossing', []), J, new Map())).toBeCloseTo(SETBACK, 9);
    expect(dashSetbackAt(layoutNode('waypoint', []), J, ground)).toBe(0);
    expect(dashSetbackAt(ln, { ...J, override: 'no_crosswalk' }, ground)).toBe(0);
    expect(dashSetbackAt(ln, J, joined('viaduct', 'ramp'))).toBe(0);
    expect(dashSetbackAt(undefined, J, ground)).toBe(0);
  });

  it('路面標示の計画へ、停止線の有無と交差点かどうかを渡す', () => {
    const base = { crosswalkFromMouth: 2, signalized: false };
    expect(edgeEndContext(ln, J, SETBACK, new Map())).toMatchObject({
      crosswalkFromMouth: 2,
      hasStopLine: true,
      stopLineFromMouth: SETBACK,
      isJunction: true,
    });
    expect(edgeEndContext(undefined, J, 0, new Map())).toEqual({
      ...base,
      hasStopLine: false,
      stopLineFromMouth: 0,
      isJunction: false,
    });
  });

  /**
   * まっすぐな地上の道路の標示を出す
   * @param extra 道路の指定
   * @param len 長さ
   * @param signalized 両端に信号があるか
   * @returns 標示
   */
  function markingsOf(extra: Partial<MapEdge>, len: number, signalized = false): EdgeMarkingMeshes {
    const out: EdgeMarkingMeshes = {
      white: [],
      tintVertices: [],
      tintColors: [],
      planterVertices: [],
      planterColors: [],
    };
    const end = { ...edgeEndContext(ln, J, SETBACK, new Map()), signalized };
    const pts: Vec2[] = [
      [0, 0],
      [len, 0],
    ];
    buildEdgeMarkings(gedge('e', 'J', 'x', extra), pts, () => 0, [end, end], out);
    return out;
  }

  it('信号のある端と無い端とで、違う白い標示を出す', () => {
    const plain = markingsOf({ roadProfile: 'R1_2L' }, 100).white;
    const signalized = markingsOf({ roadProfile: 'R1_2L' }, 100, true).white;
    expect(plain.length).toBeGreaterThan(0);
    expect(signalized.length).toBeGreaterThan(0);
    expect(signalized.length).not.toBe(plain.length);
  });

  it('バス停のある 4 車線の道路には、バス停の標示を縁石側に足す', () => {
    const len = 300;
    const slots = planEdgeBusStopSlots('e', 'R2_4L', len, true, undefined, [2.5, 2.5]);
    expect(slots.length).toBeGreaterThan(0);
    const { white } = markingsOf({ roadProfile: 'R2_4L' }, len);
    for (const slot of slots) {
      const near = white.some((x, i) => {
        if (i % 3 !== 0) return false;
        return Math.abs(x - slot.zoneCenterS) < 3 && Math.abs(white[i + 2] - slot.bayCenterOffset) < 1.5;
      });
      expect(near).toBe(true);
    }
  });

  it.each<[string, Partial<MapEdge>, number, boolean]>([
    ['地上の道路', {}, 100, true],
    ['線路', { kind: 'rail' }, 100, false],
    ['高架', { elevationMode: 'viaduct' }, 100, false],
    ['1m 未満の道路', {}, 0.9, false],
  ])('路面の汚れや矢印を出すのは地上の道路だけ（%s）', (_label, extra, len, drawn) => {
    expect(Object.values(markingsOf(extra, len)).some((list: number[]) => list.length > 0)).toBe(drawn);
  });
});
