import { describe, expect, it } from 'vitest';
import { CHUNK_METERS, type MapProject, TERRAIN_CELLS_PER_CHUNK } from '../../domain/schema/mapSchema';
import { EDGE_KIND_COLORS, EditorLayerController, elevationToGrayscaleCss } from '../../editor/EditorLayerController';
import { MapEditorStore } from '../../editor/MapEditorStore';

function createLayerTestProject(): MapProject {
  const chunksX = 2;
  const chunksY = 2;
  const cols = chunksX * TERRAIN_CELLS_PER_CHUNK;
  const rows = chunksY * TERRAIN_CELLS_PER_CHUNK;
  return {
    version: '3.0',
    seed: 1,
    chunksX,
    chunksY,
    nodes: [
      { id: 'n1', x: 100, y: 100, z: 0 },
      { id: 'n2', x: 300, y: 100, z: 0 },
    ],
    edges: [
      {
        id: 'e1',
        kind: 'road',
        from: 'n1',
        to: 'n2',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: 'R2_4L',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
    ],
    zoningAreas: [],
    terrainCells: Array.from({ length: cols * rows }, () => ({
      z: 0,
      slopeEast: true,
      slopeSouth: true,
    })),
    manualStamps: [],
  };
}

describe('エディタ 2D 3レイヤー分離と操作仕様 (TDD)', () => {
  it('1. 編集レイヤー (graph / tile / elevation) を排他選択し、非選択レイヤーの操作を拒否する', () => {
    const store = new MapEditorStore(createLayerTestProject());
    const ctrl = new EditorLayerController(store);

    expect(ctrl.getActiveLayer()).toBe('graph');
    // graph 選択中に tile や elevation 操作を呼んでも無効（false / 状態不変）
    expect(ctrl.paintTileCell(0, 0, 'commercial')).toBe(false);
    expect(ctrl.applyElevationBrush(100, 100, 'left')).toBe(false);

    ctrl.setActiveLayer('tile');
    expect(ctrl.getActiveLayer()).toBe('tile');
    expect(ctrl.dragCreateEdge(50, 50, 150, 50)).toBeNull();
  });

  it('2a. グラフ層の種別別色分け (road/sidewalk/railway/river) と線ドラッグ配置・既存ノードスナップ・太さ反映', () => {
    expect(EDGE_KIND_COLORS.road).toBe('#06b6d4');
    expect(EDGE_KIND_COLORS.sidewalk).toBe('#10b981');
    expect(EDGE_KIND_COLORS.railway).toBe('#f59e0b');
    expect(EDGE_KIND_COLORS.river).toBe('#3b82f6');

    const store = new MapEditorStore(createLayerTestProject());
    const ctrl = new EditorLayerController(store);
    ctrl.setActiveLayer('graph');
    ctrl.setGraphEdgeKind('railway');
    ctrl.setGraphRoadProfile('R4_6L_MED');

    // 始点 (104, 102) は既存ノード n1 (100, 100) にスナップし、終点 (100, 250) は新規ノード作成
    const createdEdge = ctrl.dragCreateEdge(104, 102, 100, 250);
    expect(createdEdge).not.toBeNull();
    expect(createdEdge?.kind).toBe('railway');
    expect(createdEdge?.from).toBe('n1');
    expect(createdEdge?.roadProfile).toBe('R4_6L_MED');
    expect(store.getProject().nodes).toHaveLength(3);
  });

  it('2b. スプライン制御点ドラッグで直線エッジが自動的に spline へ変換され曲率が編集できる', () => {
    const store = new MapEditorStore(createLayerTestProject());
    const ctrl = new EditorLayerController(store);
    ctrl.setActiveLayer('graph');

    ctrl.dragSplineControlPoint('e1', 200, 180);
    const edge = store.getProject().edges.find((e) => e.id === 'e1');
    expect(edge?.geometryType).toBe('spline');
    expect(edge?.controlPoints[0]).toEqual([200, 180]);
  });

  it('3. タイル層のペン太さホイール調整・矩形一括・4近傍塗りつぶしが動作する', () => {
    const store = new MapEditorStore(createLayerTestProject());
    const ctrl = new EditorLayerController(store);
    ctrl.setActiveLayer('tile');

    // ホイール上下でペン半径調整
    const r0 = ctrl.getTileBrushRadius();
    ctrl.adjustTileBrushRadius(1);
    expect(ctrl.getTileBrushRadius()).toBeGreaterThan(r0);

    // 矩形一括ペイント
    ctrl.setTileBrushMode('rect');
    ctrl.setTileRole('commercial');
    ctrl.paintTileRect(0, 0, 2, 2);
    expect(ctrl.getTileRoleAt(1, 1)).toBe('commercial');
    expect(ctrl.getTileRoleAt(3, 3)).not.toBe('commercial');

    // 塗りつぶし (4近傍同属性置換)
    ctrl.setTileBrushMode('fill');
    ctrl.setTileRole('park');
    const filled = ctrl.floodFillTile(1, 1);
    expect(filled).toBe(9); // (0..2) x (0..2) = 9セル
    expect(ctrl.getTileRoleAt(0, 0)).toBe('park');
    expect(ctrl.getTileRoleAt(2, 2)).toBe('park');
  });

  it('4. 標高層のグレースケール変換・楕円/矩形ブラシ・左右クリック山型/すり鉢型グラデーション・ホイール昇降', () => {
    expect(elevationToGrayscaleCss(-10, -10, 20)).toBe('rgb(0, 0, 0)');
    expect(elevationToGrayscaleCss(20, -10, 20)).toBe('rgb(255, 255, 255)');

    const store = new MapEditorStore(createLayerTestProject());
    const ctrl = new EditorLayerController(store);
    ctrl.setActiveLayer('elevation');
    ctrl.setElevationBrushShape('ellipse');
    ctrl.setElevationBrushRadiusMeters(60);
    ctrl.setElevationPeakDelta(10);

    // 左クリック：中心から縁へ下がる山型グラデーション
    expect(ctrl.applyElevationBrush(CHUNK_METERS, CHUNK_METERS, 'left')).toBe(true);
    const centerZ = ctrl.getTerrainCellZAtWorld(CHUNK_METERS, CHUNK_METERS);
    const edgeZ = ctrl.getTerrainCellZAtWorld(CHUNK_METERS + 50, CHUNK_METERS);
    expect(centerZ).toBeGreaterThan(edgeZ);

    // 右クリック：中心が最も低いすり鉢型グラデーション
    ctrl.applyElevationBrush(100, 100, 'right');
    const pitCenterZ = ctrl.getTerrainCellZAtWorld(100, 100);
    const pitRimZ = ctrl.getTerrainCellZAtWorld(150, 100);
    expect(pitCenterZ).toBeLessThan(pitRimZ);

    // 範囲内ホイール昇降は廃止し、代わりにブラシ半径の Ctrl+ホイール変更が機能すること
    const beforeR = ctrl.getElevationBrushRadiusMeters();
    ctrl.adjustElevationBrushRadiusMeters(25);
    expect(ctrl.getElevationBrushRadiusMeters()).toBe(beforeR + 25);
  });

  it('5. 2D編集でノードや建物スタンプを選択して詳細取得・移動でき、Undo/Redoできる', () => {
    const proj = createLayerTestProject();
    proj.manualStamps = [{ id: 'st_1', x: 150, y: 150, z: 0, rotationRad: 0, assetId: 'building-a' }];
    const store = new MapEditorStore(proj);
    const ctrl = new EditorLayerController(store);

    // ノード選択と移動
    const selNode = ctrl.selectAtWorld(102, 98, 20);
    expect(selNode).toMatchObject({ kind: 'node', id: 'n1', x: 100, y: 100 });
    expect(ctrl.moveSelectedTo(140, 130)).toBe(true);
    expect(store.getProject().nodes.find((n) => n.id === 'n1')).toMatchObject({ x: 140, y: 130 });

    // スタンプ選択と移動
    const selStamp = ctrl.selectAtWorld(152, 148, 20);
    expect(selStamp).toMatchObject({ kind: 'stamp', id: 'st_1', assetId: 'building-a' });
    expect(ctrl.moveSelectedTo(220, 210)).toBe(true);
    expect(store.getProject().manualStamps.find((s) => s.id === 'st_1')).toMatchObject({
      x: 220,
      y: 210,
    });

    // Undo で元の位置に戻ること
    expect(store.undo()).toBe(true);
    expect(store.getProject().manualStamps.find((s) => s.id === 'st_1')).toMatchObject({
      x: 150,
      y: 150,
    });
  });
});
