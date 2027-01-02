import { describe, expect, it } from 'vitest';
import { runLintMap } from '../../../scripts/cli_pipeline';
import { evaluateEdgeCenterline, quadraticBezierPoint, type Vec2 } from '../../../src/domain/road/centerline';
import { findEdgeCrossings, splitEdgesAtCrossings } from '../../../src/domain/road/graphNormalize';
import type { AssetManifest, MapEdge, MapNode, MapProject } from '../../../src/domain/schema/mapSchema';
import { TERRAIN_CELLS_PER_CHUNK } from '../../../src/domain/schema/mapSchema';
import { EditorLayerController } from '../../../src/editor/EditorLayerController';
import { MapEditorStore } from '../../../src/editor/MapEditorStore';

/** road_geometry_and_junction_spec.md §7 ノード無し交差の自動ノード化 */

/**
 * テスト用ノード生成
 * @param id ノード ID
 * @param x X 座標
 * @param y Y 座標
 * @returns 指定座標のノード
 */
const node = (id: string, x: number, y: number): MapNode => ({ id, x, y, z: 0 });
/**
 * テスト用エッジ生成
 * @param id エッジ ID
 * @param from 始点ノード ID
 * @param to 終点ノード ID
 * @param extra 追加プロパティ
 * @returns 指定ノード間の直線エッジ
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
 * 東西 h と南北 v の X 字
 * @param vExtra 垂直エッジへの追加プロパティ
 * @returns X 字グラフのノードとエッジ
 */
function crossGraph(vExtra: Partial<MapEdge> = {}) {
  return {
    nodes: [node('w', -50, 0), node('e', 50, 0), node('n', 0, -50), node('s', 0, 50)],
    edges: [edge('h', 'w', 'e'), edge('v', 'n', 's', vExtra)],
  };
}

/**
 * グラフのエッジ総延長
 * @param nodes ノード配列
 * @param edges エッジ配列
 * @returns 全エッジの直線長の合計 (m)
 */
const lengthOf = (nodes: MapNode[], edges: MapEdge[]) => {
  const m = new Map(nodes.map((n) => [n.id, n]));
  let total = 0;
  for (const e of edges) {
    const a = m.get(e.from);
    const b = m.get(e.to);
    if (!a || !b) continue;
    const pts = evaluateEdgeCenterline(e, a, b);
    for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  }
  return total;
};

describe('findEdgeCrossings', () => {
  it('ノード無しの X 字交差を交点付きで検出する', () => {
    const { nodes, edges } = crossGraph();
    const xs = findEdgeCrossings(nodes, edges);
    expect(xs).toHaveLength(1);
    expect(xs[0].point[0]).toBeCloseTo(0);
    expect(xs[0].point[1]).toBeCloseTo(0);
    expect(new Set([xs[0].edgeA, xs[0].edgeB])).toEqual(new Set(['h', 'v']));
  });

  it('高架と地上の交差（立体交差）は対象外', () => {
    const { nodes, edges } = crossGraph({ elevationMode: 'viaduct' });
    expect(findEdgeCrossings(nodes, edges)).toHaveLength(0);
  });

  it('異なる種別（道路と線路）の交差は対象外', () => {
    const { nodes, edges } = crossGraph({ kind: 'rail' });
    expect(findEdgeCrossings(nodes, edges)).toHaveLength(0);
  });

  it('端点を共有する接続や、端点から 1m 以内の接触は交差としない', () => {
    const shared = {
      nodes: [node('a', 0, 0), node('b', 50, 0), node('c', 0, 50)],
      edges: [edge('ab', 'a', 'b'), edge('ac', 'a', 'c')],
    };
    expect(findEdgeCrossings(shared.nodes, shared.edges)).toHaveLength(0);
    const touch = {
      nodes: [node('w', -50, 0), node('e', 50, 0), node('t', 0, -0.5), node('n', 0, -50)],
      edges: [edge('h', 'w', 'e'), edge('v', 'n', 't')],
    };
    expect(findEdgeCrossings(touch.nodes, touch.edges)).toHaveLength(0);
  });

  it('edgeIds 指定時はそのエッジが関わる交差だけを返す', () => {
    const nodes = [
      node('w', -50, 0),
      node('e', 50, 0),
      node('n', 0, -50),
      node('s', 0, 50),
      node('w2', -50, 20),
      node('e2', 50, 20),
    ];
    const edges = [edge('h', 'w', 'e'), edge('v', 'n', 's'), edge('h2', 'w2', 'e2')];
    expect(findEdgeCrossings(nodes, edges)).toHaveLength(2);
    const only = findEdgeCrossings(nodes, edges, { edgeIds: ['h2'] });
    expect(only).toHaveLength(1);
    expect(only[0].point[1]).toBeCloseTo(20);
  });
});

describe('splitEdgesAtCrossings', () => {
  it('直線同士: 交点ノードを挿入して 4 本に分割し、前半は元 ID を保持して全長を保つ', () => {
    const { nodes, edges } = crossGraph();
    const out = splitEdgesAtCrossings({ nodes, edges });
    expect(out.insertedNodeIds).toHaveLength(1);
    const x = out.nodes.find((n) => n.id === out.insertedNodeIds[0]);
    expect(x?.x).toBeCloseTo(0);
    expect(x?.y).toBeCloseTo(0);
    expect(out.edges).toHaveLength(4);
    expect(out.edges.some((e) => e.id === 'h')).toBe(true);
    expect(out.edges.some((e) => e.id === 'v')).toBe(true);
    expect(new Set(out.edges.map((e) => e.id)).size).toBe(4);
    expect(out.edges.filter((e) => e.from === x?.id || e.to === x?.id)).toHaveLength(4);
    expect(lengthOf(out.nodes, out.edges)).toBeCloseTo(lengthOf(nodes, edges), 3);
    expect(findEdgeCrossings(out.nodes, out.edges)).toHaveLength(0);
    // 属性は引き継ぐ
    for (const e of out.edges) expect(e.roadProfile).toBe('R2_4L');
  });

  it('スプラインは de Casteljau 法で分割し、分割後の曲線は元の曲線と一致する', () => {
    const nodes = [node('w', -60, 0), node('e', 60, 0), node('n', 0, -60), node('s', 0, 60)];
    const spline = edge('sp', 'w', 'e', { geometryType: 'spline', controlPoints: [[0, 40]] });
    const edges = [spline, edge('v', 'n', 's')];
    const out = splitEdgesAtCrossings({ nodes, edges });
    expect(out.insertedNodeIds).toHaveLength(1);
    const m = new Map(out.nodes.map((n) => [n.id, n]));
    const pieces = out.edges.filter((e) => e.id === 'sp' || e.id.startsWith('sp_p'));
    expect(pieces).toHaveLength(2);
    const piecePts: Vec2[] = pieces.flatMap((e) => {
      const a = m.get(e.from);
      const b = m.get(e.to);
      return a && b ? evaluateEdgeCenterline(e, a, b) : [];
    });
    for (let i = 0; i <= 50; i++) {
      const p = quadraticBezierPoint([-60, 0], [0, 40], [60, 0], i / 50);
      const d = Math.min(...piecePts.map((q) => Math.hypot(q[0] - p[0], q[1] - p[1])));
      expect(d).toBeLessThan(1.2);
    }
    for (const e of pieces) expect(e.geometryType).toBe('spline');
  });

  it('1 本が 2 本と交差する場合は 2 ノードを挿入し、そのエッジは 3 本になる', () => {
    const nodes = [
      node('w', -50, 0),
      node('e', 50, 0),
      node('a1', -20, -50),
      node('a2', -20, 50),
      node('b1', 20, -50),
      node('b2', 20, 50),
    ];
    const edges = [edge('h', 'w', 'e'), edge('va', 'a1', 'a2'), edge('vb', 'b1', 'b2')];
    const out = splitEdgesAtCrossings({ nodes, edges }, { edgeIds: ['h'] });
    expect(out.insertedNodeIds).toHaveLength(2);
    expect(out.edges.filter((e) => e.id === 'h' || e.id.startsWith('h_p'))).toHaveLength(3);
    expect(out.edges).toHaveLength(7);
  });
});

/**
 * エディタ用の 2x2 チャンクテストプロジェクト
 * @returns テスト用 MapProject
 */
function editorProject(): MapProject {
  const cols = 2 * TERRAIN_CELLS_PER_CHUNK;
  return {
    version: '3.0',
    spec: {
      id: 'norm',
      name: 'norm',
      description: '',
      chunksX: 2,
      chunksY: 2,
      seed: 1,
      hasCircularTrain: false,
      biomes: [{ id: 'shibuya_neon', name: 'shibuya_neon' }],
    },
    nodes: [node('n1', 100, 200), node('n2', 300, 200)],
    edges: [edge('e1', 'n1', 'n2')],
    zoningAreas: [],
    terrainCells: Array.from({ length: cols * cols }, () => ({ z: 0, slopeEast: false, slopeSouth: false })),
  };
}

describe('エディタ: エッジ確定時の自動ノード化', () => {
  it('既存道路を横切る線ドラッグで交点ノードを挿入し、Undo で元に戻る', () => {
    const store = new MapEditorStore(editorProject());
    const ctrl = new EditorLayerController(store);
    ctrl.selection.setActiveLayer('graph');
    const before = structuredClone(store.getProject());

    const created = ctrl.selection.dragCreateEdge(200, 100, 200, 300);
    expect(created).not.toBeNull();
    const p = store.getProject();
    const crossing = p.nodes.find((n) => Math.abs(n.x - 200) < 0.01 && Math.abs(n.y - 200) < 0.01);
    expect(crossing).toBeDefined();
    expect(p.edges).toHaveLength(4);
    expect(p.edges.filter((e) => e.from === crossing?.id || e.to === crossing?.id)).toHaveLength(4);

    expect(store.undo()).toBe(true);
    expect(store.getProject().nodes).toEqual(before.nodes);
    expect(store.getProject().edges).toEqual(before.edges);
  });

  it('高架の既存線を横切る場合はノードを挿入しない', () => {
    const p = editorProject();
    p.edges = [edge('e1', 'n1', 'n2', { elevationMode: 'viaduct' })];
    const store = new MapEditorStore(p);
    const ctrl = new EditorLayerController(store);
    ctrl.selection.setActiveLayer('graph');
    ctrl.selection.dragCreateEdge(200, 100, 200, 300);
    expect(store.getProject().edges).toHaveLength(2);
  });
});

describe('lint:map', () => {
  it('ノード無しの平面交差を UNNODED_CROSSING として報告する', () => {
    const { nodes, edges } = crossGraph();
    const project: MapProject = { ...editorProject(), nodes, edges };
    const manifest: AssetManifest = { version: '1', items: {} };
    const issues = runLintMap(project, manifest);
    expect(issues.some((i) => i.code === 'UNNODED_CROSSING')).toBe(true);
  });
});
