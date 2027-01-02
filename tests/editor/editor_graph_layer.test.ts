import { describe, expect, it } from 'vitest';
import { open } from '../helpers/app/editorLayerFixture';
import { gedge, gnode } from '../helpers/world/roadGraphWorld';

describe('グラフ層', () => {
  const nodes = [gnode('A', 100, 100), gnode('B', 300, 100), gnode('C', 300, 300), gnode('D', 500, 100)];
  const edges = [gedge('ab', 'A', 'B'), gedge('bc', 'B', 'C'), gedge('bd', 'B', 'D')];

  it('ほかの層では、線を引く・曲げる・探す・選ぶ操作を断る', () => {
    const { store, ctrl } = open('tile', { nodes, edges });
    expect(ctrl.selection.findGraphHoverTarget(100, 100)).toBeNull();
    expect(ctrl.selection.dragCreateEdge(100, 300, 200, 300)).toBeNull();
    expect(ctrl.selection.dragSplineControlPoint('ab', 200, 150)).toBe(false);
    expect(ctrl.selection.dragEdgeHandle('ab', 200, 150)).toBe(false);
    expect(ctrl.selection.selectGraphItemById({ kind: 'node', id: 'A' })).toBeNull();
    ctrl.selection.setActiveLayer('graph');
    expect(ctrl.selection.dragSplineControlPoint('none', 200, 150)).toBe(false);
    expect(ctrl.selection.dragEdgeHandle('none', 200, 150)).toBe(false);
    expect(store.undo()).toBe(false);
  });

  it('近い方のノードを、半径ちょうどまで探す', () => {
    const { ctrl } = open('graph', { nodes: [gnode('P', 100, 100), gnode('Q', 110, 100), gnode('R', 125, 100)] });
    expect(ctrl.selection.findGraphHoverTarget(112, 100)).toEqual({ kind: 'node', id: 'Q', x: 110, y: 100 });
    expect(ctrl.selection.findGraphHoverTarget(84, 100)).toMatchObject({ id: 'P' });
    expect(ctrl.selection.findGraphHoverTarget(83, 100)).toBeNull();
  });

  it('近い方の線を、半径ちょうどまで探す', () => {
    const lanes = {
      nodes: [gnode('a', 0, 100), gnode('b', 400, 100), gnode('c', 0, 120), gnode('d', 400, 120)],
      edges: [gedge('up', 'a', 'b'), gedge('low', 'c', 'd')],
    };
    const { ctrl } = open('graph', lanes);
    expect(ctrl.selection.findGraphHoverTarget(200, 112)).toEqual({ kind: 'edge', id: 'low', x: 200, y: 120 });
    expect(ctrl.selection.findGraphHoverTarget(200, 108)).toMatchObject({ id: 'up' });
    expect(ctrl.selection.findGraphHoverTarget(200, 84)).toMatchObject({ id: 'up' });
    expect(ctrl.selection.findGraphHoverTarget(200, 83)).toBeNull();
  });

  it('線路は高架・交差点の指定なしで、道路は既定の交差点の指定つきで引く', () => {
    const { store, ctrl } = open('graph');
    ctrl.selection.setDefaultNodeOverride('scramble');
    expect(ctrl.selection.dragCreateEdge(50.4, 50.6, 250, 50)).toMatchObject({ kind: 'road', elevationMode: 'ground' });
    expect(store.getProject().nodes.map((n) => [n.x, n.y, n.z, n.override])).toEqual([
      [50, 51, 0, 'scramble'],
      [250, 50, 0, 'scramble'],
    ]);
    store.undo();
    ctrl.selection.setDefaultNodeOverride(undefined);
    ctrl.selection.dragCreateEdge(50, 50, 250, 50);
    expect(store.getProject().nodes.some((n) => 'override' in n)).toBe(false);
    store.undo();

    ctrl.selection.setGraphEdgeKind('railway');
    ctrl.selection.setDefaultNodeOverride('scramble');
    expect(ctrl.selection.dragCreateEdge(50, 50, 250, 50)).toMatchObject({ kind: 'railway', elevationMode: 'viaduct' });
    expect(store.getProject().edges[0].kind).toBe('rail');
    expect(store.getProject().nodes.map((n) => n.override)).toEqual(['none', 'none']);
  });

  it('始点と終点が同じ接続点になる線は引かない', () => {
    const { store, ctrl } = open('graph', { nodes, edges });
    expect(ctrl.selection.dragCreateEdge(100, 100, 105, 100)).toBeNull();
    expect(store.undo()).toBe(false);
  });

  it('操作点は、仮の点なら途中へ挿し込み、実在の点なら置き換え、範囲外なら末尾へ足す', () => {
    const bent = gedge('ab', 'A', 'B', {
      controlPoints: [
        [150, 120],
        [250, 120],
      ],
    });
    const { store, ctrl } = open('graph', { nodes, edges: [bent, edges[1]] });
    /**
     * 操作点を動かした後の点を見て、元に戻す
     * @param index 操作点の番号
     * @param isVirtual 仮の点か
     * @returns 操作点
     */
    const after = (index: number | undefined, isVirtual?: boolean) => {
      expect(ctrl.selection.dragEdgeHandle('ab', 200.4, 139.6, index, isVirtual)).toBe(true);
      const [moved, untouched] = store.getProject().edges;
      expect(untouched).toEqual(edges[1]);
      store.undo();
      expect(store.getProject().edges[0]).toEqual(bent);
      return moved.controlPoints;
    };
    const [p, q, m] = [
      [150, 120],
      [250, 120],
      [200, 140],
    ];
    expect(after(1, true)).toEqual([p, m, q]);
    expect(after(-4, true)).toEqual([m, p, q]);
    expect(after(9, true)).toEqual([p, q, m]);
    expect(after(1)).toEqual([p, m]);
    expect(after(undefined)).toEqual([m, q]);
    expect(after(2)).toEqual([p, q, m]);
    expect(after(-1)).toEqual([p, q, m]);
  });

  it('選んだ線の太さ・一方通行・高さを変え、指定しない項目は残す', () => {
    const { store, ctrl } = open('graph', { nodes, edges });
    ctrl.selection.selectGraphItemById({ kind: 'edge', id: 'ab' });
    expect(ctrl.selection.updateSelectedEdge({ onewayDirection: 'backward', customHeightMeters: 3 })).toBe(true);
    ctrl.selection.updateSelectedEdge({ elevationMode: 'viaduct' });
    const first = store.getProject().edges[0];
    expect(first).toMatchObject({ onewayDirection: 'backward', customHeightMeters: 3, elevationMode: 'viaduct' });
    const lowest = first.viaductHeightMeters as number;
    expect(lowest).toBeGreaterThan(0);
    ctrl.selection.updateSelectedEdge({ viaductHeightMeters: lowest * 2 + 0.1 });
    expect(store.getProject().edges[0].viaductHeightMeters).toBe(lowest * 2);
    ctrl.selection.updateSelectedEdge({ roadProfile: 'R1_2L' });
    expect(store.getProject().edges[0]).toMatchObject({ roadProfile: 'R1_2L', viaductHeightMeters: lowest * 2 });
    expect(ctrl.selection.getSelectedItem()).toMatchObject({
      kind: 'edge',
      id: 'ab',
      from: 'A',
      to: 'B',
      roadProfile: 'R1_2L',
      onewayDirection: 'backward',
      elevationMode: 'viaduct',
      viaductHeightMeters: lowest * 2,
      customHeightMeters: 3,
    });
    expect(store.getProject().edges.slice(1)).toEqual(edges.slice(1));
  });

  it('描き方が同じなら、線の形を作り直さない', () => {
    const bent = gedge('ab', 'A', 'B', { controlPoints: [[200, 150]] });
    const { store, ctrl } = open('graph', { nodes, edges: [bent] });
    ctrl.selection.selectGraphItemById({ kind: 'edge', id: 'ab' });
    ctrl.selection.updateSelectedEdge({ geometryType: 'line' });
    expect(store.getProject().edges[0].controlPoints).toEqual([[200, 150]]);
    ctrl.selection.updateSelectedEdge({ geometryType: 'spline' });
    expect(store.getProject().edges[0]).toMatchObject({ geometryType: 'spline', controlPoints: [[200, 150]] });
  });

  it('交差点の指定を変え、外せる。線路のつながる接続点は指定なしに固定する', () => {
    const { store, ctrl } = open('graph', { nodes, edges: [edges[0], gedge('rail', 'C', 'D', { kind: 'rail' })] });
    ctrl.selection.selectAtWorld(100, 100);
    expect(ctrl.selection.updateSelectedNode({ override: 'roundabout' })).toBe(true);
    expect(store.getProject().nodes[0].override).toBe('roundabout');
    expect(ctrl.selection.getSelectedItem()).toEqual({
      kind: 'node',
      id: 'A',
      x: 100,
      y: 100,
      z: 0,
      override: 'roundabout',
    });
    ctrl.selection.updateSelectedNode({});
    expect('override' in store.getProject().nodes[0]).toBe(false);
    store.undo();
    expect(store.getProject().nodes[0].override).toBe('roundabout');
    for (const id of ['C', 'D']) {
      ctrl.selection.selectGraphItemById({ kind: 'node', id });
      ctrl.selection.updateSelectedNode({ override: 'scramble' });
      expect(store.getProject().nodes.find((n) => n.id === id)?.override).toBe('none');
    }
    expect(store.getProject().nodes[1]).toEqual(nodes[1]);
  });

  it('選択中の線・接続点が取り消しで消えた後は変更しない', () => {
    const { store, ctrl } = open('graph');
    const created = ctrl.selection.dragCreateEdge(50, 50, 250, 50);
    ctrl.selection.selectAtWorld(150, 50);
    store.undo();
    expect(ctrl.selection.getSelectedItem()).toMatchObject({ kind: 'edge', id: created?.id });
    expect(ctrl.selection.updateSelectedEdge({ roadProfile: 'R2_4L' })).toBe(false);
    store.redo();
    ctrl.selection.selectAtWorld(50, 50);
    store.undo();
    expect(ctrl.selection.updateSelectedNode({ override: 'scramble' })).toBe(false);
    expect(ctrl.selection.moveSelectedTo(80, 80)).toBe(false);
  });

  it('接続点を消すと、つながる線と、どこにもつながらなくなった接続点も消える', () => {
    const { store, ctrl } = open('graph', { nodes, edges: [edges[0], gedge('cd', 'C', 'D'), edges[1]] });
    ctrl.selection.selectAtWorld(300, 100);
    expect(ctrl.deleteSelected()).toBe(true);
    expect(store.getProject().edges.map((e) => e.id)).toEqual(['cd']);
    expect(store.getProject().nodes.map((n) => n.id)).toEqual(['C', 'D']);
    expect(ctrl.selection.getSelectedItem()).toBeNull();
    store.undo();
    expect(store.getProject().nodes).toHaveLength(4);
  });

  it('線路は、折れ角がきつくなる向きへは動かせず、ゆるむ向きへは動かせる', () => {
    const rail = {
      nodes: [gnode('A', 100, 200), gnode('B', 300, 200), gnode('C', 500, 200)],
      edges: [gedge('r1', 'A', 'B', { kind: 'rail' }), gedge('r2', 'B', 'C', { kind: 'rail' })],
    };
    const { store, ctrl } = open('graph', rail);
    ctrl.selection.selectAtWorld(300, 200);
    expect(ctrl.selection.moveSelectedTo(300, 240)).toBe(true);
    expect(ctrl.selection.moveSelectedTo(300, 390)).toBe(false);
    expect(store.getProject().nodes[1]).toMatchObject({ x: 300, y: 240 });
    expect(ctrl.selection.getSelectedItem()).toMatchObject({ x: 300, y: 240 });

    const sharp = open('graph', { ...rail, nodes: [rail.nodes[0], gnode('B', 300, 390), rail.nodes[2]] });
    sharp.ctrl.selection.selectAtWorld(300, 390);
    expect(sharp.ctrl.selection.moveSelectedTo(300, 370)).toBe(true);
  });

  it('線を選んで端を動かすと切り離し、切り離した接続点の ID は既存と重ねない', () => {
    const { store, ctrl } = open('graph', { nodes: [...nodes, gnode('B_d1', 550, 350)], edges });
    ctrl.selection.selectGraphItemById({ kind: 'edge', id: 'bc' });
    expect(ctrl.selection.beginSelectDrag(300, 100)).toBe('node');
    expect(ctrl.selection.getSelectedItem()).toMatchObject({ id: 'bc', from: 'B_d2', to: 'C' });
    ctrl.selection.updateSelectDrag(340, 180);
    expect(ctrl.selection.commitDrag()).toBe(true);
    const p = store.getProject();
    expect(p.edges.map((e) => [e.id, e.from, e.to])).toEqual([
      ['ab', 'A', 'B'],
      ['bc', 'B_d2', 'C'],
      ['bd', 'B', 'D'],
    ]);
    expect(p.nodes.find((n) => n.id === 'B_d2')).toMatchObject({ x: 340, y: 180 });
    expect(p.nodes.find((n) => n.id === 'B')).toMatchObject({ x: 300, y: 100 });
  });

  it('末端を別の末端へ重ねて離すとつながり、選択は残った接続点へ移る', () => {
    const { store, ctrl } = open('graph', {
      nodes: [gnode('A', 100, 100), gnode('B', 200, 100), gnode('C', 300, 100), gnode('D', 450, 100)],
      edges: [edges[0], gedge('cd', 'C', 'D')],
    });
    expect(ctrl.selection.beginSelectDrag(200, 100)).toBe('node');
    ctrl.selection.updateSelectDrag(220, 100);
    expect(ctrl.selection.getDragConnectTarget()).toBeNull();
    ctrl.selection.updateSelectDrag(295, 100);
    expect(ctrl.selection.getDragConnectTarget()).toMatchObject({ kind: 'node', id: 'C' });
    ctrl.selection.commitDrag();
    expect(store.getProject().nodes.map((n) => n.id)).toEqual(['A', 'C', 'D']);
    expect(store.getProject().edges.map((e) => [e.from, e.to])).toEqual([
      ['A', 'C'],
      ['C', 'D'],
    ]);
    expect(ctrl.selection.getSelectedItem()).toMatchObject({ kind: 'node', id: 'C' });
    store.undo();
    expect(store.getProject().nodes).toHaveLength(4);
  });

  it('線をドラッグすると、両端と操作点を動かした分だけずらす', () => {
    const bent = gedge('ab', 'A', 'B', { controlPoints: [[200, 160]] });
    const { store, ctrl } = open('graph', { nodes, edges: [bent, edges[1]] });
    // 操作点・仮の点（150,130）（250,130）から離れた位置をつかむ
    expect(ctrl.selection.beginSelectDrag(125, 115, 10)).toBe('edge');
    ctrl.selection.updateSelectDrag(145, 105);
    expect(ctrl.selection.updateSelectDrag(155.4, 125.4)).toBe(true);
    ctrl.selection.commitDrag();
    const p = store.getProject();
    expect(p.nodes.slice(0, 3).map((n) => [n.x, n.y])).toEqual([
      [130, 110],
      [330, 110],
      [300, 300],
    ]);
    expect(p.edges[0].controlPoints).toEqual([[230, 170]]);
    expect(p.edges[1]).toEqual(edges[1]);
  });

  it('仮の操作点は、ドラッグの間に 1 つだけ増える', () => {
    const { store, ctrl } = open('graph', { nodes, edges });
    expect(ctrl.selection.beginSelectDrag(214, 100)).toBe('handle');
    expect(ctrl.selection.getSelectedItem()).toMatchObject({ kind: 'edge', id: 'ab' });
    ctrl.selection.updateSelectDrag(200, 130);
    ctrl.selection.updateSelectDrag(200, 150);
    ctrl.selection.commitDrag();
    expect(store.getProject().edges[0].controlPoints).toEqual([[200, 150]]);
    // 操作点をつかめるのは、当たり判定の 8 割の距離まで
    const again = open('graph', { nodes, edges });
    expect(again.ctrl.selection.beginSelectDrag(215, 100)).toBe('edge');
  });
});
