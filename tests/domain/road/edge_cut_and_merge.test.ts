import { describe, expect, it } from 'vitest';
import { evaluateEdgeCenterline } from '../../../src/domain/road/centerline';
import { findMergePair, mergeEdgesAtNode } from '../../../src/domain/road/edgeMerge';
import { nearestPointOnEdge, splitEdgeAtPoint } from '../../../src/domain/road/graphNormalize';
import type { MapEdge, MapNode } from '../../../src/domain/schema/mapSchema';
import { EditorLayerController } from '../../../src/editor/EditorLayerController';
import { MapEditorStore } from '../../../src/editor/MapEditorStore';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../../helpers/world/testMapProject';

const A = gnode('A', 0, 0);
const M = gnode('M', 100, 0);
const B = gnode('B', 180, 60);
const NODES = [A, M, B];

/**
 * 接続点 M で結合した線
 * @param edges 線
 * @param nodes ノード
 * @returns 結合後の線（結合できなければ undefined）
 */
function merged(edges: MapEdge[], nodes: MapNode[] = NODES): MapEdge | undefined {
  const result = mergeEdgesAtNode({ nodes, edges }, 'M');
  return result?.edges.find((e) => e.id === result.edgeId);
}

describe('線の結合', () => {
  it.each([
    { roadProfile: 'R1_2L' },
    { elevationMode: 'viaduct' },
    { viaductHeightMeters: 9 },
    { customHeightMeters: 3 },
    { riverWidthMeters: 12 },
    { stationName: '駅' },
    { stationForm: 'elevated' },
    { medianStyle: undefined },
    { sidewalkLeft: false },
    { sidewalkRight: false },
  ] as Array<Partial<MapEdge>>)('%o が違えば設定の違う組とし、長い方の設定を引き継ぐ', (patch) => {
    const [p, q] = [gedge('p', 'A', 'M'), { ...gedge('q', 'M', 'B'), ...patch }];
    expect(findMergePair([p, q], 'M')).toEqual({ edges: [p, q], differs: true });
    // A–M は 100m、M–B は 100m なので、同じ長さでは先にある線、B を遠ざければ後の線
    expect(merged([p, q])?.id).toBe('p');
    expect(merged([p, q], [A, M, gnode('B', 190, 60)])).toMatchObject({ id: 'q', from: 'A', to: 'B', ...patch });
  });

  it('種類が違う線・輪になる線は、理由を付けて組を返す', () => {
    const p = gedge('p', 'A', 'M');
    const rail = gedge('q', 'M', 'B', { kind: 'rail' });
    expect(findMergePair([p, rail], 'M')).toEqual({ edges: [p, rail], block: 'kind', differs: false });
    const back = gedge('q', 'M', 'A');
    expect(findMergePair([p, back], 'M')).toEqual({ edges: [p, back], block: 'loop', differs: false });
  });

  it('端のノードが無い線は、設定が違っていても結合しない', () => {
    const edges = [gedge('p', 'A', 'M'), gedge('q', 'M', 'B', { stationName: '駅' })];
    expect(mergeEdgesAtNode({ nodes: [A, M], edges }, 'M')).toBeNull();
    expect(mergeEdgesAtNode({ nodes: [M, B], edges }, 'M')).toBeNull();
    expect(mergeEdgesAtNode({ nodes: [A, B], edges }, 'M')).toBeNull();
  });

  it('原点から離れた曲線も、分けてから結合すると制御点が 1 つに戻る', () => {
    const [start, end] = [gnode('A', 500, 300), gnode('B', 700, 380)];
    const edge = gedge('e', 'A', 'B', { geometryType: 'spline', controlPoints: [[580, 460]] });
    const point = nearestPointOnEdge(edge, start, end, [560, 360]).point;
    const split = splitEdgeAtPoint({ nodes: [start, end], edges: [edge] }, 'e', point, 'M');
    expect(merged(split!.edges, split!.nodes)?.controlPoints).toEqual([
      [expect.closeTo(580, 1), expect.closeTo(460, 1)],
    ]);
  });

  it('制御点と接続点がほぼ同じ所にある曲線は、1 点にまとめない', () => {
    // 接続点が後の線の制御点と重なる（比が 1 になり、分ける前の点を求められない）
    const edges = [
      gedge('p', 'A', 'M', { geometryType: 'spline', controlPoints: [[50, 40]] }),
      gedge('q', 'M', 'B', { geometryType: 'spline', controlPoints: [[100, 0]] }),
    ];
    expect(merged(edges)?.controlPoints.length).toBeGreaterThan(1);
  });
  it.each([
    ['まっすぐな線', 'line', []],
    [
      '折れ線',
      'line',
      [
        [60, 40],
        [120, -20],
      ],
    ],
    ['制御点 1 点の曲線', 'spline', [[90, 120]]],
  ] as Array<[string, MapEdge['geometryType'], Array<[number, number]>]>)(
    '%s は、分けてから結合すると元に戻る',
    (_, geometryType, controlPoints) => {
      const edge = gedge('e', 'A', 'B', { geometryType, controlPoints, roadProfile: 'R2_4L' });
      const graph = { nodes: [A, B], edges: [edge] };
      const middle = nearestPointOnEdge(edge, A, B, [70, 30]).point;
      const split = splitEdgeAtPoint(graph, 'e', middle, 'M');
      expect(split?.edges).toHaveLength(2);
      const back = mergeEdgesAtNode(split ?? graph, 'M');
      expect(back?.nodes).toEqual([A, B]);
      const near = controlPoints.map(([x, y]) => [expect.closeTo(x, 1), expect.closeTo(y, 1)]);
      expect(back?.edges).toEqual([{ ...edge, controlPoints: near }]);
    },
  );

  it('制御点が複数の曲線も、分ける前の制御点に戻る', () => {
    const edge = gedge('e', 'A', 'B', {
      geometryType: 'spline',
      controlPoints: [
        [40, 50],
        [90, -40],
        [140, 60],
      ],
    });
    const point = nearestPointOnEdge(edge, A, B, [65, 5]).point;
    const split = splitEdgeAtPoint({ nodes: [A, B], edges: [edge] }, 'e', point, 'M');
    expect(merged(split?.edges ?? [], split?.nodes)?.controlPoints).toEqual(edge.controlPoints);
  });

  it('曲がり角でつながる線は、接続点を制御点に残す', () => {
    expect(merged([gedge('p', 'A', 'M'), gedge('q', 'M', 'B')])).toMatchObject({
      from: 'A',
      to: 'B',
      controlPoints: [[100, 0]],
    });
  });

  it('線を引いた向きがばらばらでも、始点から終点へ順に制御点を並べる', () => {
    const p = {
      controlPoints: [
        [30, 10],
        [60, 10],
      ] as Array<[number, number]>,
    };
    const q = {
      controlPoints: [
        [150, 30],
        [120, 10],
      ] as Array<[number, number]>,
    };
    const forward = [
      [30, 10],
      [60, 10],
      [100, 0],
      [120, 10],
      [150, 30],
    ];
    expect(merged([gedge('p', 'A', 'M', p), gedge('q', 'B', 'M', q)])).toMatchObject({
      from: 'A',
      to: 'B',
      controlPoints: forward,
    });
    const reversed = { controlPoints: [...p.controlPoints].reverse() };
    expect(merged([gedge('p', 'M', 'A', reversed), gedge('q', 'B', 'M', q)])).toMatchObject({
      from: 'B',
      to: 'A',
      controlPoints: [...forward].reverse(),
    });
  });

  it('直線と曲線は曲線にまとめ、接続点の近くを通す', () => {
    const edge = merged([
      gedge('p', 'A', 'M'),
      gedge('q', 'M', 'B', { geometryType: 'spline', controlPoints: [[150, 0]] }),
    ]);
    expect(edge?.geometryType).toBe('spline');
    const line = evaluateEdgeCenterline(edge as MapEdge, A, B);
    expect(Math.min(...line.map(([x, y]) => Math.hypot(x - 100, y)))).toBeLessThan(5);
  });

  it('設定が違えば、長い方の線の設定と ID を引き継ぐ', () => {
    const nodes = [A, M, gnode('B', 400, 0)];
    const edges = [gedge('p', 'A', 'M', { roadProfile: 'R1_2L' }), gedge('q', 'M', 'B', { roadProfile: 'R2_4L' })];
    expect(findMergePair(edges, 'M')).toMatchObject({ differs: true });
    expect(merged(edges, nodes)).toMatchObject({
      id: 'q',
      from: 'A',
      to: 'B',
      roadProfile: 'R2_4L',
      controlPoints: [],
    });
    expect(merged(edges, [A, M, gnode('B', 120, 0)])).toMatchObject({ id: 'p', roadProfile: 'R1_2L' });
  });

  it('接続が 2 本でない点・種類の違う線・輪になる線は結合しない', () => {
    const [p, q] = [gedge('p', 'A', 'M'), gedge('q', 'M', 'B')];
    expect(findMergePair([p], 'M')).toBeNull();
    expect(findMergePair([p, q, gedge('r', 'M', 'C')], 'M')).toBeNull();
    expect(findMergePair([p, gedge('self', 'M', 'M')], 'M')).toBeNull();
    const station = { ...q, kind: 'station' as const };
    expect(findMergePair([{ ...p, kind: 'rail' }, station], 'M')).toMatchObject({ block: 'kind' });
    expect(merged([{ ...p, kind: 'rail' }, station])).toBeUndefined();
    const loop = [p, gedge('q', 'M', 'A')];
    expect(findMergePair(loop, 'M')).toMatchObject({ block: 'loop' });
    expect(merged(loop)).toBeUndefined();
  });
});

describe('エディタのハサミと結合', () => {
  /**
   * 線路 1 本のマップの編集を始める
   * @returns マップの保管場所と編集処理
   */
  function open() {
    const nodes = [gnode('A', 0, 100), gnode('B', 200, 100)];
    const edges = [gedge('rail', 'A', 'B', { kind: 'rail', roadProfile: 'R2_4L' })];
    const store = new MapEditorStore(createTestMapProject({ chunksX: 1, chunksY: 1, nodes, edges }));
    const ctrl = new EditorLayerController(store);
    ctrl.selection.setActiveLayer('graph');
    return { store, ctrl, before: store.getProject() };
  }

  it('線の上で切ると接続点ができて選ばれ、結合すると 1 本に戻る', () => {
    const { store, ctrl, before } = open();
    expect(ctrl.selection.findCutTarget(80, 105)).toEqual({ kind: 'edge', id: 'rail', x: 80, y: 100 });
    expect(ctrl.selection.cutEdgeAt(80, 105)).toBe(true);
    const node = ctrl.selection.getSelectedItem();
    expect(store.getProject().nodes.filter((n) => n.id === '')).toEqual([]);
    expect(node).toMatchObject({ kind: 'node', x: 80, y: 100, override: 'none', merge: { differs: false } });
    expect(store.getProject().edges.map((e) => [e.kind, e.roadProfile])).toEqual([
      ['rail', 'R2_4L'],
      ['rail', 'R2_4L'],
    ]);
    expect(ctrl.selection.mergeAtSelectedNode()).toBe(true);
    expect(ctrl.selection.getSelectedItem()).toMatchObject({ kind: 'edge', id: 'rail', from: 'A', to: 'B' });
    expect(store.getProject().edges).toEqual(before.edges);
    store.undo();
    expect(store.getProject().nodes).toHaveLength(3);
    store.undo();
    expect(store.getProject().nodes).toEqual(before.nodes);
  });

  it('線の無い所・端・グラフ以外のレイヤーでは切らない', () => {
    const { store, ctrl, before } = open();
    expect([ctrl.selection.cutEdgeAt(80, 160), ctrl.selection.cutEdgeAt(0, 100)]).toEqual([false, false]);
    ctrl.selection.setActiveLayer('tile');
    expect([ctrl.selection.findCutTarget(80, 100), ctrl.selection.cutEdgeAt(80, 100)]).toEqual([null, false]);
    expect(store.getProject()).toBe(before);
  });

  it('接続点を選んでいないとき・接続が 1 本の端では結合しない', () => {
    const { ctrl } = open();
    expect(ctrl.selection.mergeAtSelectedNode()).toBe(false);
    ctrl.selection.selectAtWorld(0, 100);
    expect(ctrl.selection.getSelectedItem()).not.toHaveProperty('merge');
    expect(ctrl.selection.mergeAtSelectedNode()).toBe(false);
  });

  it('線路の区間に重ねて駅を描くと、描く向きによらず、その区間だけが駅になる', () => {
    const { store, ctrl } = open();
    ctrl.selection.cutEdgeAt(80, 100);
    const [left, right] = store.getProject().edges;
    ctrl.selection.setGraphEdgeKind('station');
    // 右の区間は、線路と逆向きに描く
    expect(ctrl.selection.dragCreateEdge(200, 100, 80, 100)).toMatchObject({
      id: right.id,
      from: right.from,
      to: right.to,
    });
    expect(store.getProject().edges.map((e) => [e.id, e.kind])).toEqual([
      [left.id, 'rail'],
      [right.id, 'station'],
    ]);
    expect(ctrl.selection.dragCreateEdge(0, 100, 80, 100)).toMatchObject({ id: left.id });
    expect(store.getProject().edges.map((e) => e.kind)).toEqual(['station', 'station']);
  });

  it('切り分けた区間だけを駅にできる', () => {
    const { store, ctrl } = open();
    ctrl.selection.cutEdgeAt(50, 100);
    ctrl.selection.cutEdgeAt(150, 100);
    ctrl.selection.selectAtWorld(100, 100);
    ctrl.selection.updateSelectedEdge({ kind: 'station' });
    expect(
      store
        .getProject()
        .edges.map((e) => e.kind)
        .sort(),
    ).toEqual(['rail', 'rail', 'station']);
    ctrl.selection.selectAtWorld(50, 100);
    expect(ctrl.selection.getSelectedItem()).toMatchObject({ merge: { block: 'kind' } });
  });
});
