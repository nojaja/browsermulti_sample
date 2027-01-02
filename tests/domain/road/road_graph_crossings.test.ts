import { describe, expect, it } from 'vitest';
import { evaluateEdgeCenterline } from '../../../src/domain/road/centerline';
import {
  findEdgeCrossings,
  nearestPointOnEdge,
  splitEdgeAtPoint,
  splitEdgesAtCrossings,
} from '../../../src/domain/road/graphNormalize';
import type { MapEdge } from '../../../src/domain/schema/mapSchema';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';

/** 東西の線 h（(0, 0)→(100, 0)、標高 0→10m）と、x = 30 を縦に横切る線 v の端 */
const NODES = [gnode('w', 0, 0), gnode('e', 100, 0, { z: 10 }), gnode('n', 30, -40), gnode('s', 30, 60)];

/**
 * h と v の 2 本
 * @param h h の指定
 * @param v v の指定
 * @returns エッジ
 */
const cross = (h: Partial<MapEdge> = {}, v: Partial<MapEdge> = {}): MapEdge[] => [
  gedge('h', 'w', 'e', h),
  gedge('v', 'n', 's', v),
];

/**
 * 種類の違う組だけを選ぶ条件
 * @param a エッジ A
 * @param b エッジ B
 * @returns 種類が違えば true
 */
const differentKind = (a: MapEdge, b: MapEdge): boolean => a.kind !== b.kind;

describe('交差の検出', () => {
  it('地上どうしは、高さの指定が違っても交差とみなす', () => {
    expect(findEdgeCrossings(NODES, cross({ customHeightMeters: 0 }, { customHeightMeters: 5 }))).toHaveLength(1);
  });

  it.each([
    ['手前', 'p', 'q'],
    ['先', 'q', 'p'],
  ])('相手の線の%sを延ばした所でだけ交わる組は交差しない', (_, from, to) => {
    const nodes = [gnode('a', 0, 0), gnode('b', 100, 100), gnode('p', 60, 40), gnode('q', 90, 10)];
    expect(findEdgeCrossings(nodes, [gedge('ab', 'a', 'b'), gedge('pq', from, to)])).toEqual([]);
  });

  it('折れ線と 2 か所で交わるとき、折れ線の側の位置も区間ごとに返す', () => {
    // z: (0,-20)→(60,-20)→(60,20)→(0,20)。x = 30 の縦線と 1 番目と 3 番目の区間で交わる
    const nodes = [...NODES, gnode('z0', 0, -20), gnode('z1', 0, 20)];
    const zig = gedge('z', 'z0', 'z1', {
      controlPoints: [
        [60, -20],
        [60, 20],
      ],
    });
    const xs = findEdgeCrossings(nodes, [gedge('v', 'n', 's'), zig]);
    expect(xs.map((x) => [x.point, x.paramB])).toEqual([
      [[30, -20], 0.5],
      [[30, 20], 2.5],
    ]);
    const out = splitEdgesAtCrossings({ nodes, edges: [gedge('v', 'n', 's'), zig] });
    expect(new Set(out.insertedNodeIds).size).toBe(2);
    expect(out.edges).toHaveLength(6);
  });

  it('挿し込む接続点の標高は、両端の標高のあいだを位置の割合で決める', () => {
    const nodes = [gnode('w', 0, 0, { z: 4 }), gnode('e', 100, 0, { z: 10 }), ...NODES.slice(2)];
    const out = splitEdgesAtCrossings({ nodes, edges: cross() });
    expect(out.nodes.find((n) => n.id === out.insertedNodeIds[0])?.z).toBeCloseTo(5.8, 9);
  });

  it('それぞれの線の始点から見た位置を、交点と一緒に返す', () => {
    const [x, ...rest] = findEdgeCrossings(NODES, cross());
    expect(rest).toEqual([]);
    expect(x).toMatchObject({ edgeA: 'h', edgeB: 'v', point: [30, 0] });
    expect([x.paramA, x.paramB]).toEqual([0.3, 0.4]);
  });

  it('折れ線では、区間の番号に区間の中の比率を足した位置にする', () => {
    // h: (0,0)→(10,0)→(50,0)→(100,0)。x = 30 は 2 番目の区間の真ん中
    const bent = cross({
      controlPoints: [
        [10, 0],
        [50, 0],
      ],
    });
    expect(findEdgeCrossings(NODES, bent)[0].paramA).toBeCloseTo(1.5, 9);
  });

  it('高さ指定どうしは、高さの差が 0.5m 未満のときだけ交差とみなす', () => {
    /**
     * 高さ指定の 2 本の交差の数
     * @param a h の高さ
     * @param b v の高さ
     * @returns 交差の数
     */
    const count = (a?: number, b?: number) =>
      findEdgeCrossings(
        NODES,
        cross({ elevationMode: 'custom', customHeightMeters: a }, { elevationMode: 'custom', customHeightMeters: b }),
      ).length;
    expect([count(3, 3.4), count(3.4, 3), count(3, 3.5), count(3.5, 3)]).toEqual([1, 1, 0, 0]);
    expect([count(undefined, 0.4), count(0.4), count(undefined, 1), count(1)]).toEqual([1, 1, 0, 0]);
  });

  it('高さの違う高架と、高速道路の連絡路どうしは交差しない', () => {
    /**
     * 同じ標高モードの 2 本の交差の数
     * @param a 1 本目
     * @param b 2 本目
     * @returns 交差の数
     */
    const count = (a: Partial<MapEdge>, b: Partial<MapEdge>) => findEdgeCrossings(NODES, cross(a, b)).length;
    const deck = { elevationMode: 'viaduct' } as const;
    const ramp = { elevationMode: 'ramp' } as const;
    expect(count(deck, { ...deck, viaductHeightMeters: 10 })).toBe(1);
    expect(count(deck, { ...deck, viaductHeightMeters: 20 })).toBe(0);
    expect(count(ramp, ramp)).toBe(1);
    expect(count({ ...ramp, roadClass: 'expressway' }, ramp)).toBe(0);
    expect(count(ramp, { ...ramp, roadClass: 'expressway' })).toBe(0);
  });

  it('組み合わせの条件を渡したときは、種類や高さの違いより優先する', () => {
    const edges = cross({}, { kind: 'rail', elevationMode: 'viaduct' });
    expect(findEdgeCrossings(NODES, edges)).toEqual([]);
    expect(findEdgeCrossings(NODES, edges, { pairFilter: differentKind })).toHaveLength(1);
    expect(findEdgeCrossings(NODES, cross(), { pairFilter: differentKind })).toEqual([]);
  });

  it('接続先の無い線と、同じ接続点へ戻る線は調べない', () => {
    const loop = gedge('loop', 'w', 'w', {
      controlPoints: [
        [60, 40],
        [60, -40],
      ],
    });
    const lost = [gedge('x', 'none', 's'), gedge('y', 'n', 'none')];
    expect(findEdgeCrossings(NODES, [gedge('h', 'w', 'e'), loop, ...lost])).toEqual([]);
  });

  it('端が相手の線まで届かない組は交差しない', () => {
    const near = [...NODES, gnode('t', 30, -2)];
    expect(findEdgeCrossings(near, [gedge('h', 'w', 'e'), gedge('v', 'n', 't')])).toEqual([]);
    const beyond = [...NODES, gnode('a', 130, -40), gnode('b', 130, 60)];
    expect(findEdgeCrossings(beyond, [gedge('h', 'w', 'e'), gedge('v', 'a', 'b')])).toEqual([]);
    const parallel = [...NODES, gnode('a', 0, 5), gnode('b', 100, 5)];
    expect(findEdgeCrossings(parallel, [gedge('h', 'w', 'e'), gedge('v', 'a', 'b')])).toEqual([]);
  });

  it('端から 1m ちょうどの交点は交差、1m 未満なら接続とみなす', () => {
    /**
     * h の始点からの距離ごとの交差の数
     * @param x 横切る位置
     * @returns 交差の数
     */
    const count = (x: number) => {
      const nodes = [NODES[0], NODES[1], gnode('n', x, -40), gnode('s', x, 60)];
      return findEdgeCrossings(nodes, cross()).length;
    };
    expect([count(0.9), count(1), count(99), count(99.1)]).toEqual([0, 1, 1, 0]);
  });

  it('2 か所で交わる組は両方返し、1m 以内に並ぶ交点は 1 つにまとめる', () => {
    /**
     * h を谷形に 2 回横切る線
     * @param half 2 つの交点の間隔の半分
     * @returns 交点の X
     */
    const hits = (half: number) =>
      findEdgeCrossings(
        [NODES[0], NODES[1], gnode('n', 50 - 2 * half, -10), gnode('s', 50 + 2 * half, -10)],
        cross({}, { controlPoints: [[50, 10]] }),
      ).map((x) => Math.round(x.point[0] * 1e6) / 1e6);
    expect(hits(10)).toEqual([40, 60]);
    expect(hits(0.5)).toEqual([49.5, 50.5]);
    expect(hits(0.4)).toEqual([49.6]);
  });
});

describe('交差での分割', () => {
  it('挿し込む接続点は先の線の標高を引き継ぎ、ID は既存と重ねない', () => {
    const nodes = [...NODES, gnode('h_x_v', 500, 500), gnode('h_x_v_1', 600, 500)];
    const edges = [...cross(), gedge('h_p1', 'h_x_v', 'h_x_v_1')];
    const out = splitEdgesAtCrossings({ nodes, edges });
    expect(out.insertedNodeIds).toEqual(['h_x_v_2']);
    expect(out.nodes[out.nodes.length - 1]).toEqual({ id: 'h_x_v_2', x: 30, y: 0, z: 3 });
    expect(out.edges.map((e) => [e.id, e.from, e.to])).toEqual([
      ['h', 'w', 'h_x_v_2'],
      ['h_p2', 'h_x_v_2', 'e'],
      ['v', 'n', 'h_x_v_2'],
      ['v_p1', 'h_x_v_2', 's'],
      ['h_p1', 'h_x_v', 'h_x_v_1'],
    ]);
    // 渡したグラフは変えない
    expect([nodes.length, edges.length]).toEqual([6, 3]);
  });

  it('折れ線の制御点は、交点の前と後ろへ振り分ける', () => {
    const controlPoints: Array<[number, number]> = [
      [10, 0],
      [20, 0],
      [60, 0],
    ];
    const out = splitEdgesAtCrossings({ nodes: NODES, edges: cross({ controlPoints }) });
    expect(out.edges.slice(0, 2).map((e) => e.controlPoints)).toEqual([
      [
        [10, 0],
        [20, 0],
      ],
      [[60, 0]],
    ]);
    // 4 区間のうち 2.25 区間進んだ所 → 10m の 9/16
    expect(out.nodes[4].z).toBeCloseTo(5.625, 9);
  });

  it('制御点が 2 点以上ある曲線では、交点より前の制御点を前半、後の制御点を後半へ振り分ける', () => {
    const controlPoints: Array<[number, number]> = [
      [10, 0],
      [50, 0],
      [90, 0],
    ];
    const out = splitEdgesAtCrossings({ nodes: NODES, edges: cross({ geometryType: 'spline', controlPoints }) });
    // x = 30 は 1 番目と 2 番目の制御点の中点で、3 区間のうち 1 区間進んだ所
    expect(out.edges.slice(0, 2).map((e) => e.controlPoints)).toEqual([[[10, 0]], controlPoints.slice(1)]);
    expect(out.nodes[4].z).toBeCloseTo(10 / 3, 6);
  });

  it('対象の線を絞ると、分けた後の片割れも対象に含め、ほかの交差は残す', () => {
    const nodes = [...NODES, gnode('n2', 70, -40), gnode('s2', 70, 60), gnode('w3', 0, 30), gnode('e3', 100, 30)];
    const edges = [...cross(), gedge('v2', 'n2', 's2'), gedge('h3', 'w3', 'e3')];
    const out = splitEdgesAtCrossings({ nodes, edges }, { edgeIds: ['h'] });
    expect(out.insertedNodeIds).toEqual(['h_x_v', 'h_p1_x_v2']);
    expect(findEdgeCrossings(out.nodes, out.edges)).toHaveLength(2);
    expect(splitEdgesAtCrossings({ nodes, edges }).insertedNodeIds).toHaveLength(4);
  });
});

describe('制御点が 2 点以上ある曲線', () => {
  /** 上へ膨らんでから下へ膨らむ S 字。中央 (50, 0) で折り返す */
  const sCurve: Partial<MapEdge> = {
    geometryType: 'spline',
    controlPoints: [
      [25, 60],
      [75, -60],
    ],
  };
  const [A, B] = NODES;

  it('描かれる曲線のどの点でも、最も近い点までの距離は 0 になる', () => {
    const edge = gedge('h', 'w', 'e', sCurve);
    const far = evaluateEdgeCenterline(edge, A, B).map((p) => nearestPointOnEdge(edge, A, B, p).distance);
    expect(Math.max(...far)).toBeLessThan(1e-6);
  });

  it('最も近い点の位置は、区間の番号に区間の中のパラメータを足した値にする', () => {
    const edge = gedge('h', 'w', 'e', sCurve);
    // 2 番目の区間 (50,0)→(75,-60)→(100,0) の中央
    const hit = nearestPointOnEdge(edge, A, B, [75, -30]);
    expect(hit.param).toBeCloseTo(1.5, 6);
    expect(hit.distance).toBeCloseTo(0, 6);
  });

  it('後ろの膨らみを横切る線との交点を、描かれる曲線の上で見つける', () => {
    const nodes = [A, B, gnode('n', 75, -60), gnode('s', 75, 60)];
    const xs = findEdgeCrossings(nodes, cross(sCurve));
    expect(xs).toHaveLength(1);
    expect(xs[0].point[0]).toBeCloseTo(75, 6);
    expect(xs[0].point[1]).toBeCloseTo(-30, 6);
    expect(xs[0].paramA).toBeCloseTo(1.5, 6);
  });

  it('最初の制御点だけの曲線なら交わる線でも、描かれる曲線に届かなければ交差しない', () => {
    // 制御点が (25, 60) だけなら x = 75 で y ≒ 25 を通るが、描かれる曲線は y = -30 を通る
    const nodes = [A, B, gnode('n', 75, 10), gnode('s', 75, 60)];
    expect(findEdgeCrossings(nodes, cross(sCurve))).toEqual([]);
  });
});

describe('線の上の点', () => {
  const [A, B] = NODES;

  it('最も近い点と、その位置・距離を返す', () => {
    const bent = gedge('h', 'w', 'e', { controlPoints: [[100, 0]] });
    const end = gnode('e', 100, 100);
    expect(nearestPointOnEdge(bent, A, end, [25, 8])).toEqual({ point: [25, 0], param: 0.25, distance: 8 });
    expect(nearestPointOnEdge(bent, A, end, [103, 50])).toEqual({ point: [100, 50], param: 1.5, distance: 3 });
    expect(nearestPointOnEdge(bent, A, end, [-3, -4])).toEqual({ point: [0, 0], param: 0, distance: 5 });
    expect(nearestPointOnEdge(bent, A, end, [100, 110])).toEqual({ point: [100, 100], param: 2, distance: 10 });
  });

  it('同じ距離の点が 2 つあれば、始点に近い方を返す', () => {
    const peak = gedge('h', 'w', 'e', { controlPoints: [[50, 50]] });
    expect(nearestPointOnEdge(peak, A, B, [50, 0])).toMatchObject({ point: [25, 25], param: 0.5 });
  });

  it('曲線では、曲線のパラメータを返す', () => {
    const curve = gedge('h', 'w', 'e', { geometryType: 'spline', controlPoints: [[50, 40]] });
    const hit = nearestPointOnEdge(curve, A, B, [50, 60]);
    expect(hit.param).toBeCloseTo(0.5, 9);
    expect(hit.point[1]).toBeCloseTo(20, 9);
    expect(hit.distance).toBeCloseTo(40, 9);
  });

  it('近い点へ接続点を挿し込んで 2 本に分け、ID は既存と重ねない', () => {
    const graph = { nodes: NODES, edges: cross() };
    const out = splitEdgeAtPoint(graph, 'h', [40, 9], 'n');
    expect(out?.nodeId).toBe('n_1');
    expect(out?.nodes[4]).toEqual({ id: 'n_1', x: 40, y: 0, z: 4 });
    expect(out?.edges.map((e) => [e.id, e.from, e.to])).toEqual([
      ['h', 'w', 'n_1'],
      ['h_p1', 'n_1', 'e'],
      ['v', 'n', 's'],
    ]);
    expect(splitEdgeAtPoint(graph, 'h', [40, 9], 'new')?.nodeId).toBe('new');
    expect(graph.edges).toHaveLength(2);
  });

  it('曲線は、分けた点までの割合で制御点と標高を決める', () => {
    const edges = cross({ geometryType: 'spline', controlPoints: [[50, 40]] });
    const out = splitEdgeAtPoint({ nodes: NODES, edges }, 'h', [50, 60], 'mid');
    expect(out?.nodes[4].z).toBeCloseTo(5, 9);
    const [c1, c2] = (out?.edges ?? []).slice(0, 2).map((e) => e.controlPoints[0]);
    for (const [got, want] of [
      [c1, [25, 20]],
      [c2, [75, 20]],
    ]) {
      expect(got[0]).toBeCloseTo(want[0], 6);
      expect(got[1]).toBeCloseTo(want[1], 6);
    }
  });

  it('線や接続先が無いとき、端から 1m 以内のときは分けない', () => {
    const graph = { nodes: NODES, edges: [...cross(), gedge('x', 'none', 'e'), gedge('y', 'w', 'none')] };
    expect(splitEdgeAtPoint(graph, 'zzz', [40, 0], 'm')).toBeNull();
    expect(splitEdgeAtPoint(graph, 'x', [40, 0], 'm')).toBeNull();
    expect(splitEdgeAtPoint(graph, 'y', [40, 0], 'm')).toBeNull();
    expect(splitEdgeAtPoint(graph, 'h', [1, 5], 'm')).toBeNull();
    expect(splitEdgeAtPoint(graph, 'h', [99, 5], 'm')).toBeNull();
    expect(splitEdgeAtPoint(graph, 'h', [1.1, 5], 'm')).not.toBeNull();
    const lifted = { nodes: NODES.map((n) => ({ ...n, y: n.y + 50 })), edges: cross() };
    expect(splitEdgeAtPoint(lifted, 'h', [0.5, 50], 'm')).toBeNull();
  });
});
