import { describe, expect, it } from 'vitest';
import { nearestPointOnEdge, splitEdgeAtPoint } from '../../domain/road/graphNormalize';
import { type MapEdge, type MapNode, type MapProject, TERRAIN_CELLS_PER_CHUNK } from '../../domain/schema/mapSchema';
import { EditorLayerController } from '../../editor/EditorLayerController';
import {
  collectLinterIssues,
  computeMapCenter,
  defaultConnectorControlPoints,
  HOVER_COLOR,
  NEW_EDGE_ELEVATION_MODE,
  NEW_EDGE_ROAD_PROFILE,
} from '../../editor/GraphEditOps';
import { MapEditorStore } from '../../editor/MapEditorStore';

/** map_architecture_and_editor_spec.md §5.1 グラフ層（コネクタ種別・選択移動・〇〇配置）・Linter 選択・読込後の中央表示 */

/**
 * テスト用ノード生成
 * @param id ノード ID
 * @param x X 座標
 * @param y Y 座標
 * @returns ノード
 */
const node = (id: string, x: number, y: number): MapNode => ({ id, x, y, z: 0 });

/**
 * テスト用エッジ生成
 * @param id エッジ ID
 * @param from 始点ノード ID
 * @param to 終点ノード ID
 * @param extra 上書き属性
 * @returns 直線エッジ
 */
const edge = (id: string, from: string, to: string, extra: Partial<MapEdge> = {}): MapEdge => ({
  id,
  kind: 'road',
  from,
  to,
  geometryType: 'line',
  controlPoints: [],
  elevationMode: 'ground',
  roadProfile: 'R2_4L',
  medianStyle: 'none',
  sidewalkLeft: 'S1_STANDARD',
  sidewalkRight: 'S1_STANDARD',
  ...extra,
});

/**
 * n1(100,100) —e1— n2(300,100) —e2— n3(400,200) の 3×3 チャンクプロジェクト
 * @param e2Extra e2 の上書き属性
 * @returns テスト用 MapProject
 */
function project(e2Extra: Partial<MapEdge> = {}): MapProject {
  const cols = 3 * TERRAIN_CELLS_PER_CHUNK;
  return {
    version: '3.0',
    seed: 1,
    chunksX: 3,
    chunksY: 3,
    nodes: [node('n1', 100, 100), node('n2', 300, 100), node('n3', 400, 200)],
    edges: [edge('e1', 'n1', 'n2'), edge('e2', 'n2', 'n3', e2Extra)],
    zoningAreas: [],
    terrainCells: Array.from({ length: cols * cols }, () => ({ z: 0, slopeEast: true, slopeSouth: true })),
    manualStamps: [],
  };
}

/**
 * graph レイヤーのコントローラを生成する
 * @param p 初期プロジェクト
 * @returns ストアとコントローラ
 */
function setup(p: MapProject = project()): { store: MapEditorStore; ctrl: EditorLayerController } {
  const store = new MapEditorStore(p);
  const ctrl = new EditorLayerController(store);
  ctrl.setActiveLayer('graph');
  return { store, ctrl };
}

/**
 * ID 指定でノードを取得する
 * @param store ストア
 * @param id ノード ID
 * @returns ノード
 */
const nodeOf = (store: MapEditorStore, id: string): MapNode | undefined => store.getProject().nodes.find((n) => n.id === id);

/**
 * ID 指定でエッジを取得する
 * @param store ストア
 * @param id エッジ ID
 * @returns エッジ
 */
const edgeOf = (store: MapEditorStore, id: string): MapEdge | undefined => store.getProject().edges.find((e) => e.id === id);

/**
 * ノードの接続数
 * @param store ストア
 * @param id ノード ID
 * @returns 接続エッジ数
 */
const degree = (store: MapEditorStore, id: string): number =>
  store.getProject().edges.filter((e) => e.from === id || e.to === id).length;

describe('ファイル読み込み後の表示位置', () => {
  it('マップ中央 (chunksX*200/2, chunksY*200/2) を返す', () => {
    expect(computeMapCenter({ chunksX: 2, chunksY: 3 })).toEqual({ x: 200, y: 300 });
    expect(computeMapCenter({ chunksX: 6, chunksY: 6 })).toEqual({ x: 600, y: 600 });
  });
});

describe('静的検証 (Linter) クリックで該当要素を選択', () => {
  it('未接続ノードはノード、エッジ起因の警告はエッジを対象として列挙する', () => {
    const p = project({ geometryType: 'spline', controlPoints: [[302, 102]] });
    p.nodes.push(node('lonely', 500, 500));
    const issues = collectLinterIssues(p);
    const lonely = issues.find((i) => i.code === 'DISCONNECTED_NODE');
    expect(lonely?.target).toEqual({ kind: 'node', id: 'lonely' });
    expect(lonely).toMatchObject({ x: 500, y: 500, severity: 'warning' });
    const sharp = issues.find((i) => i.code === 'SHARP_CURVE');
    expect(sharp?.target).toEqual({ kind: 'edge', id: 'e2' });
  });

  it('selectGraphItemById でノード・エッジを選択状態にできる（存在しない ID は null）', () => {
    const { ctrl } = setup();
    expect(ctrl.selectGraphItemById({ kind: 'edge', id: 'e2' })).toMatchObject({ kind: 'edge', id: 'e2', from: 'n2' });
    expect(ctrl.getSelectedItem()).toMatchObject({ kind: 'edge', id: 'e2' });
    expect(ctrl.selectGraphItemById({ kind: 'node', id: 'n3' })).toMatchObject({ kind: 'node', id: 'n3', x: 400 });
    expect(ctrl.selectGraphItemById({ kind: 'node', id: 'missing' })).toBeNull();
    ctrl.setActiveLayer('tile');
    expect(ctrl.selectGraphItemById({ kind: 'node', id: 'n1' })).toBeNull();
  });
});

describe('グラフ層: 選択・移動モード', () => {
  it('操作点ハンドル（直線の中間点）は選択・移動のドラッグで spline 化でき、1 回の Undo で戻る', () => {
    const { store, ctrl } = setup();
    expect(ctrl.beginSelectDrag(200, 100, 18)).toBe('handle');
    ctrl.updateSelectDrag(200, 150);
    ctrl.updateSelectDrag(200, 180);
    expect(ctrl.commitDrag()).toBe(true);
    expect(edgeOf(store, 'e1')).toMatchObject({ geometryType: 'spline', controlPoints: [[200, 180]] });
    expect(ctrl.getSelectedItem()).toMatchObject({ kind: 'edge', id: 'e1' });
    store.undo();
    expect(edgeOf(store, 'e1')).toMatchObject({ geometryType: 'line', controlPoints: [] });
  });

  it('線を選択していない状態で接続点を移動すると、接続するすべての線が追従する（既存動作）', () => {
    const { store, ctrl } = setup();
    expect(ctrl.beginSelectDrag(300, 100, 18)).toBe('node');
    ctrl.updateSelectDrag(320, 150);
    ctrl.commitDrag();
    expect(nodeOf(store, 'n2')).toMatchObject({ x: 320, y: 150 });
    expect(edgeOf(store, 'e1')?.to).toBe('n2');
    expect(edgeOf(store, 'e2')?.from).toBe('n2');
    expect(store.getProject().nodes).toHaveLength(3);
  });

  it('線を選択した状態でその線の接続点を移動すると、他の線との接続を切って移動する', () => {
    const { store, ctrl } = setup();
    expect(ctrl.selectAtWorld(150, 100, 18)).toMatchObject({ kind: 'edge', id: 'e1' });
    expect(ctrl.beginSelectDrag(300, 100, 18)).toBe('node');
    ctrl.updateSelectDrag(320, 150);
    expect(ctrl.commitDrag()).toBe(true);

    const e1 = edgeOf(store, 'e1');
    expect(e1?.to).not.toBe('n2');
    expect(nodeOf(store, e1?.to ?? '')).toMatchObject({ x: 320, y: 150 });
    // 元の接続点と他の線はそのまま
    expect(nodeOf(store, 'n2')).toMatchObject({ x: 300, y: 100 });
    expect(edgeOf(store, 'e2')?.from).toBe('n2');
    expect(degree(store, 'n2')).toBe(1);
    // 選択中の線は維持され、接続先表示も更新される
    expect(ctrl.getSelectedItem()).toMatchObject({ kind: 'edge', id: 'e1', to: e1?.to });

    store.undo();
    expect(edgeOf(store, 'e1')?.to).toBe('n2');
    expect(store.getProject().nodes).toHaveLength(3);
  });

  it('線を選択した状態で他の線が接続していない端点を移動すると、ノードを複製せずそのまま移動する', () => {
    const { store, ctrl } = setup();
    ctrl.selectAtWorld(150, 100, 18);
    expect(ctrl.beginSelectDrag(100, 100, 18)).toBe('node');
    ctrl.updateSelectDrag(80, 60);
    ctrl.commitDrag();
    expect(edgeOf(store, 'e1')?.from).toBe('n1');
    expect(nodeOf(store, 'n1')).toMatchObject({ x: 80, y: 60 });
    expect(store.getProject().nodes).toHaveLength(3);
  });

  it('線を選択した状態で線を移動すると、両端ノードと制御点を平行移動し、接続する線も追従する', () => {
    const { store, ctrl } = setup();
    store.applyTransient((p) => ({
      ...p,
      edges: p.edges.map((e) => (e.id === 'e1' ? { ...e, geometryType: 'spline', controlPoints: [[200, 60]] } : e)),
    }));
    expect(ctrl.selectAtWorld(150, 90, 18)).toMatchObject({ kind: 'edge', id: 'e1' });
    expect(ctrl.beginSelectDrag(150, 90, 18)).toBe('edge');
    ctrl.updateSelectDrag(160, 100);
    ctrl.updateSelectDrag(170, 120);
    expect(ctrl.commitDrag()).toBe(true);
    expect(nodeOf(store, 'n1')).toMatchObject({ x: 120, y: 130 });
    expect(nodeOf(store, 'n2')).toMatchObject({ x: 320, y: 130 });
    expect(edgeOf(store, 'e1')?.controlPoints).toEqual([[220, 90]]);
    expect(edgeOf(store, 'e2')?.from).toBe('n2');
    expect(nodeOf(store, 'n3')).toMatchObject({ x: 400, y: 200 });
    store.undo();
    expect(nodeOf(store, 'n1')).toMatchObject({ x: 100, y: 100 });
    expect(edgeOf(store, 'e1')?.controlPoints).toEqual([[200, 60]]);
  });

  it('何も無い場所では null を返しドラッグを開始しない', () => {
    const { ctrl } = setup();
    expect(ctrl.beginSelectDrag(500, 500, 18)).toBeNull();
    expect(ctrl.getSelectedItem()).toBeNull();
  });

  it('線の選択中に右パネルから描画方式（直線/カギ線/曲線）を変更でき、Undo で戻る', () => {
    const { store, ctrl } = setup();
    ctrl.selectGraphItemById({ kind: 'edge', id: 'e2' });
    expect(ctrl.updateSelectedEdge({ geometryType: 'orthogonal' })).toBe(true);
    expect(edgeOf(store, 'e2')).toMatchObject({
      geometryType: 'orthogonal',
      controlPoints: [
        [350, 100],
        [350, 200],
      ],
    });
    expect(ctrl.getSelectedItem()).toMatchObject({ kind: 'edge', geometryType: 'orthogonal' });

    expect(ctrl.updateSelectedEdge({ geometryType: 'spline' })).toBe(true);
    const spline = edgeOf(store, 'e2');
    expect(spline?.geometryType).toBe('spline');
    expect(spline?.controlPoints).toEqual(defaultConnectorControlPoints('spline', { x: 300, y: 100 }, { x: 400, y: 200 }));

    expect(ctrl.updateSelectedEdge({ geometryType: 'line' })).toBe(true);
    expect(edgeOf(store, 'e2')).toMatchObject({ geometryType: 'line', controlPoints: [] });

    store.undo();
    expect(edgeOf(store, 'e2')?.geometryType).toBe('spline');
  });

  it('カギ線（折れ点 2 つのクランク）は端点ノードの移動に追従し、向きと中間区間の比率を保つ', () => {
    const hvh = project({
      geometryType: 'orthogonal',
      controlPoints: [
        [325, 100],
        [325, 200],
      ],
    });
    const { store, ctrl } = setup(hvh);
    ctrl.beginSelectDrag(400, 200, 18);
    ctrl.updateSelectDrag(500, 250);
    ctrl.commitDrag();
    // 中間区間の位置 25% を維持: 300 + 0.25 * 200 = 350
    expect(edgeOf(store, 'e2')?.controlPoints).toEqual([
      [350, 100],
      [350, 250],
    ]);

    // 垂直→水平→垂直のクランクはその向きを保つ
    const v = setup(
      project({
        geometryType: 'orthogonal',
        controlPoints: [
          [300, 150],
          [400, 150],
        ],
      }),
    );
    v.ctrl.beginSelectDrag(400, 200, 18);
    v.ctrl.updateSelectDrag(450, 300);
    v.ctrl.commitDrag();
    expect(edgeOf(v.store, 'e2')?.controlPoints).toEqual([
      [300, 200],
      [450, 200],
    ]);
  });

  it('カギ線の操作点（中間区間の中点）をドラッグすると中間区間だけが平行移動する', () => {
    const { store, ctrl } = setup(
      project({
        geometryType: 'orthogonal',
        controlPoints: [
          [350, 100],
          [350, 200],
        ],
      }),
    );
    expect(ctrl.beginSelectDrag(350, 150, 18)).toBe('handle');
    ctrl.updateSelectDrag(380, 120);
    ctrl.commitDrag();
    expect(edgeOf(store, 'e2')).toMatchObject({
      geometryType: 'orthogonal',
      controlPoints: [
        [380, 100],
        [380, 200],
      ],
    });
  });

  it('未接続の末端を同じ種類の線の末端へドラッグして離すと接続される（1 回の Undo で戻る）', () => {
    const p = project();
    p.nodes.push(node('n4', 100, 300), node('n5', 200, 300));
    p.edges.push(edge('e3', 'n4', 'n5'));
    const { store, ctrl } = setup(p);
    expect(ctrl.beginSelectDrag(200, 300, 18)).toBe('node');
    ctrl.updateSelectDrag(395, 205);
    expect(ctrl.getDragConnectTarget()).toMatchObject({ kind: 'node', id: 'n3' });
    expect(ctrl.commitDrag()).toBe(true);
    expect(edgeOf(store, 'e3')?.to).toBe('n3');
    expect(nodeOf(store, 'n5')).toBeUndefined();
    expect(degree(store, 'n3')).toBe(2);
    store.undo();
    expect(nodeOf(store, 'n5')).toMatchObject({ x: 200, y: 300 });
    expect(edgeOf(store, 'e3')?.to).toBe('n5');
  });

  it('種類の異なる線の末端や、接続済みのノードのドラッグでは接続しない', () => {
    const p = project();
    p.nodes.push(node('n4', 100, 300), node('n5', 200, 300));
    p.edges.push(edge('e3', 'n4', 'n5', { kind: 'rail' }));
    const { store, ctrl } = setup(p);
    ctrl.beginSelectDrag(200, 300, 18);
    ctrl.updateSelectDrag(398, 202);
    expect(ctrl.getDragConnectTarget()).toBeNull();
    ctrl.commitDrag();
    expect(edgeOf(store, 'e3')?.to).toBe('n5');
    expect(nodeOf(store, 'n5')).toMatchObject({ x: 398, y: 202 });

    // n2 は e1・e2 が接続済みのため末端ではない
    const q = setup();
    q.ctrl.beginSelectDrag(300, 100, 18);
    q.ctrl.updateSelectDrag(102, 101);
    expect(q.ctrl.getDragConnectTarget()).toBeNull();
    q.ctrl.commitDrag();
    expect(q.store.getProject().nodes).toHaveLength(3);
  });
});

describe('コネクタ既定制御点', () => {
  it('直線は制御点なし、カギ線は長い軸から折れる 2 点クランク、曲線は中点から法線へ 25%', () => {
    const a = { x: 0, y: 0 };
    const b = { x: 100, y: 0 };
    expect(defaultConnectorControlPoints('line', a, { x: 50, y: 80 })).toEqual([]);
    // 縦長: 垂直→水平→垂直
    expect(defaultConnectorControlPoints('orthogonal', a, { x: 50, y: 80 })).toEqual([
      [0, 40],
      [50, 40],
    ]);
    // 横長: 水平→垂直→水平
    expect(defaultConnectorControlPoints('orthogonal', a, { x: 100, y: 30 })).toEqual([
      [50, 0],
      [50, 30],
    ]);
    expect(defaultConnectorControlPoints('spline', a, b)).toEqual([[50, 25]]);
  });
});

describe('グラフ層: 〇〇配置モード', () => {
  it('新規配置は線種・描画方式を反映し、太さは最小 R1_2L・標高モードは ground に固定する', () => {
    expect(NEW_EDGE_ROAD_PROFILE).toBe('R1_2L');
    expect(NEW_EDGE_ELEVATION_MODE).toBe('ground');
    const { store, ctrl } = setup();
    ctrl.setGraphEdgeKind('river');
    ctrl.setGraphConnectorType('orthogonal');
    expect(ctrl.getGraphConnectorType()).toBe('orthogonal');
    const created = ctrl.dragCreateEdge(100, 400, 300, 500);
    expect(created).toMatchObject({
      kind: 'river',
      geometryType: 'orthogonal',
      controlPoints: [
        [200, 400],
        [200, 500],
      ],
      roadProfile: 'R1_2L',
      elevationMode: 'ground',
    });
    expect(edgeOf(store, created?.id ?? '')?.kind).toBe('river');
  });

  it('既存の線へのホバー判定: ノード優先、線の途中は射影点、外れは null', () => {
    const { ctrl } = setup();
    expect(HOVER_COLOR).toBe('#f472b6');
    expect(ctrl.findGraphHoverTarget(104, 103, 16)).toMatchObject({ kind: 'node', id: 'n1', x: 100, y: 100 });
    expect(ctrl.findGraphHoverTarget(200, 108, 16)).toMatchObject({ kind: 'edge', id: 'e1', x: 200, y: 100 });
    expect(ctrl.findGraphHoverTarget(200, 300, 16)).toBeNull();
  });

  it('既存の線の上で描き始めると、その位置で既存線を分割して接続した状態で線を描く', () => {
    const { store, ctrl } = setup();
    const created = ctrl.dragCreateEdge(200, 104, 200, 400);
    expect(created).not.toBeNull();
    const start = nodeOf(store, created?.from ?? '');
    expect(start).toMatchObject({ x: 200, y: 100 });
    expect(degree(store, start?.id ?? '')).toBe(3);
    expect(store.getProject().edges).toHaveLength(4);
    // 終点は接続無しの末端
    expect(degree(store, created?.to ?? '')).toBe(1);
  });

  it('既存の線の上で描き終えると、その位置で接続した状態で線の描画が終わる', () => {
    const { store, ctrl } = setup();
    const created = ctrl.dragCreateEdge(200, 400, 351, 149);
    const end = nodeOf(store, created?.to ?? '');
    expect(end?.x).toBeCloseTo(350, 0);
    expect(end?.y).toBeCloseTo(150, 0);
    expect(degree(store, end?.id ?? '')).toBe(3);
    expect(degree(store, created?.from ?? '')).toBe(1);
  });

  it('既存の線に当たっていなければ両端とも接続無しの末端で描画し、Undo で分割ごと元に戻る', () => {
    const { store, ctrl } = setup();
    const before = structuredClone(store.getProject());
    const free = ctrl.dragCreateEdge(50, 300, 150, 300);
    expect(degree(store, free?.from ?? '')).toBe(1);
    expect(degree(store, free?.to ?? '')).toBe(1);
    store.undo();

    ctrl.dragCreateEdge(200, 100, 200, 400);
    expect(store.getProject().edges).toHaveLength(4);
    store.undo();
    expect(store.getProject().nodes).toEqual(before.nodes);
    expect(store.getProject().edges).toEqual(before.edges);
  });
});

describe('グラフ層: 同じ種類の線のみ接続', () => {
  it('配置中の線種と異なる既存線はホバー対象にならず、接続・分割しない', () => {
    const { store, ctrl } = setup();
    ctrl.setGraphEdgeKind('railway');
    expect(ctrl.findGraphHoverTarget(200, 104, 16)).toBeNull();
    expect(ctrl.findGraphHoverTarget(102, 100, 16)).toBeNull();
    const created = ctrl.dragCreateEdge(200, 104, 200, 400);
    expect(nodeOf(store, created?.from ?? '')).toMatchObject({ x: 200, y: 104 });
    expect(store.getProject().edges).toHaveLength(3);
    ctrl.setGraphEdgeKind('road');
    expect(ctrl.findGraphHoverTarget(200, 104, 16)).toMatchObject({ kind: 'edge', id: 'e1' });
  });
});

describe('ドメイン: 点でのエッジ分割', () => {
  it('nearestPointOnEdge は spline 上の最近点と距離を返し、splitEdgeAtPoint は形状を保って 2 本に分割する', () => {
    const a = node('a', 0, 0);
    const b = node('b', 100, 0);
    const s = edge('s', 'a', 'b', { geometryType: 'spline', controlPoints: [[50, 50]] });
    const hit = nearestPointOnEdge(s, a, b, [50, 30]);
    expect(hit.point[0]).toBeCloseTo(50, 0);
    expect(hit.point[1]).toBeCloseTo(25, 0);
    expect(hit.distance).toBeCloseTo(5, 0);

    const out = splitEdgeAtPoint({ nodes: [a, b], edges: [s] }, 's', [50, 30], 'mid');
    expect(out).not.toBeNull();
    expect(out?.nodeId).toBe('mid');
    expect(out?.nodes.find((n) => n.id === 'mid')?.y).toBeCloseTo(25, 0);
    expect(out?.edges).toHaveLength(2);
    expect(out?.edges.every((e) => e.geometryType === 'spline')).toBe(true);
    expect(out?.edges[0]).toMatchObject({ id: 's', from: 'a', to: 'mid' });
    expect(out?.edges[1]).toMatchObject({ from: 'mid', to: 'b' });
    expect(splitEdgeAtPoint({ nodes: [a, b], edges: [s] }, 'none', [50, 30], 'mid')).toBeNull();
  });

  it('折れ線（カギ線）は折れ点を含む区間で分割する', () => {
    const a = node('a', 0, 0);
    const b = node('b', 100, 100);
    const o = edge('o', 'a', 'b', { geometryType: 'orthogonal', controlPoints: [[100, 0]] });
    const out = splitEdgeAtPoint({ nodes: [a, b], edges: [o] }, 'o', [100, 50], 'm');
    expect(out?.nodes.find((n) => n.id === 'm')).toMatchObject({ x: 100, y: 50 });
    expect(out?.edges[0].controlPoints).toEqual([[100, 0]]);
    expect(out?.edges[1].controlPoints).toEqual([]);
  });
});
