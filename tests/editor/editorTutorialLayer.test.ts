// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { buildRoadNetworkGeometry } from '../../src/domain/road/roadNetwork';
import { EditorLayerController } from '../../src/editor/EditorLayerController';
import { createInitialSampleProject } from '../../src/editor/EditorSampleProject';
import { MapEditorStore } from '../../src/editor/MapEditorStore';
import { renderSelectionDetail } from '../../src/editor/SelectionDetailPanel';
import { renderTutorialLeftPanel } from '../../src/editor/TutorialDetailPanel';

describe('Editor Tutorial Layer', () => {
  it('チュートリアル設定の初期化・ステップ追加・移動・並べ替え・削除・Undo が動作する', () => {
    const store = new MapEditorStore(createInitialSampleProject());
    const ctrl = new EditorLayerController(store);
    ctrl.selection.setActiveLayer('tutorial');

    // ステップ追加
    const idx0 = ctrl.selection.tutorial.addStep(100, 200);
    expect(idx0).toBe(1); // ensureConfig で既定の 1 件 + 追加 1 件
    expect(store.getProject().tutorial?.steps).toHaveLength(2);

    // 選択・移動
    const sel = ctrl.selection.selectAtWorld(100, 200, 15);
    expect(sel?.kind).toBe('tutorial_step');
    expect(ctrl.selection.moveSelectedTo(140, 220)).toBe(true);
    expect(store.getProject().tutorial?.steps[1].targetZone).toEqual({ x: 140, y: 220, radius: 6 });

    // 並べ替え
    expect(ctrl.selection.tutorial.moveStep(1, -1)).toBe(true);
    expect(store.getProject().tutorial?.steps[0].targetZone?.x).toBe(140);

    // 詳細パネル＆左パネル描画（コントローラグリフプレビューを含む）
    const leftPanel = document.createElement('div');
    const detailPanel = document.createElement('div');
    renderTutorialLeftPanel(leftPanel, store.getProject(), ctrl, () => {});
    renderSelectionDetail(detailPanel, ctrl.selection.getSelectedItem(), ctrl, () => {});
    expect(leftPanel.innerHTML).toContain('ステップ一覧');
    expect(detailPanel.innerHTML).toContain('ctrl-glyph-svg');

    // 削除と Undo
    expect(ctrl.deleteSelected()).toBe(true);
    expect(store.getProject().tutorial?.steps).toHaveLength(1);
    expect(store.undo()).toBe(true);
    expect(store.getProject().tutorial?.steps).toHaveLength(2);
  });

  it('ガードレールグラフは歩道や車道を作らず白いガードレールのみを生成し、ノードの交差点種別は none のみになる', () => {
    const store = new MapEditorStore({
      ...createInitialSampleProject(),
      nodes: [],
      edges: [],
    });
    const ctrl = new EditorLayerController(store);
    ctrl.selection.setActiveLayer('graph');
    ctrl.selection.setGraphEdgeKind('guardrail');
    const created = ctrl.selection.dragCreateEdge(100, 190, 100, 210);
    expect(created).not.toBeNull();

    const proj = store.getProject();
    expect(proj.edges).toHaveLength(1);
    expect(proj.edges[0].kind).toBe('guardrail');
    // 端点ノードは override: 'none' で生成される
    expect(proj.nodes.every((n) => n.override === 'none')).toBe(true);

    // 道路メッシュ生成で車道・歩道頂点は 0、白いガードレールと当たり判定のみ生成される
    const mesh = buildRoadNetworkGeometry(proj.nodes, proj.edges, proj.terrainCells, proj.spec.chunksX);
    expect(mesh.layer1RoadVertices.length).toBe(0);
    expect(mesh.layer1SidewalkVertices.length).toBe(0);
    expect(mesh.wallGuardrails.length).toBeGreaterThan(0);
    expect(mesh.guardrailBarriers.length).toBeGreaterThan(0);

    // ノードを選択した詳細パネルでは交差点バリエーションが 'none' のみで、変更を試みても 'none' のまま
    const sel = ctrl.selection.selectAtWorld(100, 190, 10);
    expect(sel?.kind).toBe('node');
    const detailPanel = document.createElement('div');
    renderSelectionDetail(detailPanel, sel, ctrl, () => {});
    const optionVals = Array.from(detailPanel.querySelectorAll<HTMLOptionElement>('#detail-node-override option')).map(
      (o) => o.value,
    );
    expect(optionVals).toEqual(['none']);

    ctrl.selection.updateSelectedNode({ override: 'scramble' });
    expect(store.getProject().nodes[0].override).toBe('none');
  });
});
