import { describe, expect, it } from 'vitest';
import { placeChunkBlocks, resolveWorldObjects } from '../../src/domain/index';
import {
  type BlueprintSlot,
  CHUNK_METERS,
  type MapProject,
  TERRAIN_CELLS_PER_CHUNK,
} from '../../src/domain/schema/mapSchema';
import {
  describeAssetItem,
  EDGE_KIND_COLORS,
  EditorLayerController,
  elevationToGrayscaleCss,
} from '../../src/editor/EditorLayerController';
import { MapEditorStore } from '../../src/editor/MapEditorStore';

const BUILDING_ASSET_ID = 'building-a';

/**
 * レイヤー編集テスト用プロジェクト生成
 * @returns テスト用 MapProject
 */
function createLayerTestProject(): MapProject {
  const chunksX = 2;
  const chunksY = 2;
  const cols = chunksX * TERRAIN_CELLS_PER_CHUNK;
  const rows = chunksY * TERRAIN_CELLS_PER_CHUNK;
  return {
    version: '3.0',
    spec: {
      id: 'layer_test',
      name: 'layer_test',
      description: '',
      chunksX,
      chunksY,
      seed: 1,
      hasCircularTrain: false,
      biomes: [
        { id: 'shibuya_neon', name: '渋谷', color: '#ec4899' },
        { id: 'bunkyo_hill', name: '文京', color: '#22c55e' },
      ],
    },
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
  };
}

describe('エディタ 2D 3レイヤー分離と操作仕様 (TDD)', () => {
  it('1. 編集レイヤー (graph / tile / elevation) を排他選択し、非選択レイヤーの操作を拒否する', () => {
    const store = new MapEditorStore(createLayerTestProject());
    const ctrl = new EditorLayerController(store);

    expect(ctrl.selection.getActiveLayer()).toBe('graph');
    // graph 選択中に tile や elevation 操作を呼んでも無効（false / 状態不変）
    expect(ctrl.paintTileCell(0, 0, 'commercial')).toBe(false);
    expect(ctrl.applyElevationBrush(100, 100, 'left')).toBe(false);

    ctrl.selection.setActiveLayer('tile');
    expect(ctrl.selection.getActiveLayer()).toBe('tile');
    expect(ctrl.selection.dragCreateEdge(50, 50, 150, 50)).toBeNull();
  });

  it('2a. グラフ層の種別別色分け (road/sidewalk/railway/river) と線ドラッグ配置・同じ種類の既存ノードスナップ・新規配置は最小太さ固定', () => {
    expect(EDGE_KIND_COLORS.road).toBe('#06b6d4');
    expect(EDGE_KIND_COLORS.sidewalk).toBe('#10b981');
    expect(EDGE_KIND_COLORS.railway).toBe('#f59e0b');
    expect(EDGE_KIND_COLORS.river).toBe('#3b82f6');

    const store = new MapEditorStore(createLayerTestProject());
    const ctrl = new EditorLayerController(store);
    ctrl.selection.setActiveLayer('graph');
    // 始点 (104, 102) は既存ノード n1 (100, 100) にスナップし、終点 (100, 250) は新規ノード作成
    // (線は同じ種類同士でのみ接続するため、道路ノード n1 へは道路で接続する)
    ctrl.selection.setGraphEdgeKind('road');
    const createdEdge = ctrl.selection.dragCreateEdge(104, 102, 100, 250);
    expect(createdEdge).not.toBeNull();
    expect(createdEdge?.kind).toBe('road');
    expect(createdEdge?.from).toBe('n1');
    expect(createdEdge?.roadProfile).toBe('R1_2L');
    expect(store.getProject().nodes).toHaveLength(3);
  });

  it('2b. スプライン制御点ドラッグで直線エッジが自動的に spline へ変換され曲率が編集できる', () => {
    const store = new MapEditorStore(createLayerTestProject());
    const ctrl = new EditorLayerController(store);
    ctrl.selection.setActiveLayer('graph');

    ctrl.selection.dragSplineControlPoint('e1', 200, 180);
    const edge = store.getProject().edges.find((e) => e.id === 'e1');
    expect(edge?.geometryType).toBe('spline');
    expect(edge?.controlPoints[0]).toEqual([200, 180]);
  });

  it('3. タイル層の初期値はplazaであり、ペン太さホイール調整・矩形一括・4近傍塗りつぶしが動作する', () => {
    const store = new MapEditorStore(createLayerTestProject());
    const ctrl = new EditorLayerController(store);
    expect(ctrl.getTileRoleAt(0, 0)).toBe('plaza');
    ctrl.selection.setActiveLayer('tile');

    // ホイール上下でペン半径調整
    const r0 = ctrl.getTileBrushRadius();
    ctrl.adjustTileBrushRadius(1);
    expect(ctrl.getTileBrushRadius()).toBeGreaterThan(r0);

    // 矩形一括ペイント
    ctrl.setTileBrushMode('rect');
    ctrl.setTileRole('commercial');
    ctrl.paintTileRect(0, 0, 2, 2);
    expect(ctrl.getTileRoleAt(1, 1)).toBe('commercial');
    expect(ctrl.getTileRoleAt(3, 3)).toBe('plaza');

    // 塗りつぶし (4近傍同属性置換)
    ctrl.setTileBrushMode('fill');
    ctrl.setTileRole('office');
    const filled = ctrl.floodFillTile(1, 1);
    expect(filled).toBe(9); // (0..2) x (0..2) = 9セル
    expect(ctrl.getTileRoleAt(0, 0)).toBe('office');
    expect(ctrl.getTileRoleAt(2, 2)).toBe('office');
  });

  it('4. 標高層の絶対値グレースケール(最大64)・楕円/矩形(25mグリッド)ブラシ・グラデーション/一括切替・山型/すり鉢型', () => {
    expect(elevationToGrayscaleCss(0)).toBe('rgb(0, 0, 0)');
    expect(elevationToGrayscaleCss(64)).toBe('rgb(255, 255, 255)');
    expect(elevationToGrayscaleCss(32)).toBe('rgb(128, 128, 128)');

    const store = new MapEditorStore(createLayerTestProject());
    const ctrl = new EditorLayerController(store);
    ctrl.selection.setActiveLayer('elevation');
    ctrl.selection.elevationBrush.setShape('ellipse');
    ctrl.selection.elevationBrush.setRadiusMeters(60);
    ctrl.selection.elevationBrush.setPeakDelta(10);

    // 左クリック：中心から縁へ下がる山型グラデーション
    expect(ctrl.applyElevationBrush(CHUNK_METERS, CHUNK_METERS, 'left')).toBe(true);
    const centerZ = ctrl.selection.getTerrainCellZAtWorld(CHUNK_METERS, CHUNK_METERS);
    const edgeZ = ctrl.selection.getTerrainCellZAtWorld(CHUNK_METERS + 50, CHUNK_METERS);
    expect(centerZ).toBeGreaterThan(edgeZ);

    // 右クリック：中心が最も低いすり鉢型グラデーション
    ctrl.applyElevationBrush(100, 100, 'right');
    const pitCenterZ = ctrl.selection.getTerrainCellZAtWorld(100, 100);
    const pitRimZ = ctrl.selection.getTerrainCellZAtWorld(150, 100);
    expect(pitCenterZ).toBeLessThan(pitRimZ);

    // 矩形ブラシ：グリッド(25m)単位でのサイズ変更と一括モード
    ctrl.selection.elevationBrush.setShape('rect');
    ctrl.selection.elevationBrush.setGridCells(2); // 2x2 = 50m
    expect(ctrl.selection.elevationBrush.getGridCells()).toBe(2);
    ctrl.selection.elevationBrush.adjustSize(1);
    expect(ctrl.selection.elevationBrush.getGridCells()).toBe(3); // 3x3 = 75m
    ctrl.selection.elevationBrush.setFillMode('flat');
    ctrl.selection.elevationBrush.setGridCells(2);
    const zBefore = ctrl.selection.getTerrainCellZAtWorld(12, 12);
    ctrl.applyElevationBrush(12, 12, 'left');
    expect(ctrl.selection.getTerrainCellZAtWorld(12, 12)).toBeCloseTo(zBefore + 10, 1);
    expect(ctrl.selection.getTerrainCellZAtWorld(37, 37)).toBeCloseTo(ctrl.selection.getTerrainCellZAtWorld(12, 12), 1);
  });

  it('5. 2D編集でノードやその他アセット(建物)を選択して詳細取得・移動でき、Undo/Redoできる (レイヤー排他)', () => {
    const proj = createLayerTestProject();
    proj.objects = [
      {
        id: 'st_1',
        kind: 'lamp',
        x: 150,
        y: 150,
        z: 0,
        rotationRad: 0,
        heightMode: 'terrain',
      },
    ];
    const store = new MapEditorStore(proj);
    const ctrl = new EditorLayerController(store);

    // graph レイヤーではノードは選択できるが、オブジェクトやタイルは選択できない
    ctrl.selection.setActiveLayer('graph');
    const selNode = ctrl.selection.selectAtWorld(102, 98, 20);
    expect(selNode).toMatchObject({ kind: 'node', id: 'n1', x: 100, y: 100 });
    expect(ctrl.selection.selectAtWorld(152, 148, 20)).toBeNull();
    expect(ctrl.selection.selectAtWorld(102, 98, 20)).toMatchObject({ kind: 'node', id: 'n1' });
    expect(ctrl.selection.moveSelectedTo(140, 130)).toBe(true);
    expect(store.getProject().nodes.find((n) => n.id === 'n1')).toMatchObject({ x: 140, y: 130 });

    // object レイヤーでは配置オブジェクトが選択できるが、ノードやエッジは選択できない
    ctrl.selection.setActiveLayer('object');
    expect(ctrl.selection.selectAtWorld(140, 130, 20)).toBeNull();
    const selObj = ctrl.selection.selectAtWorld(152, 148, 20);
    expect(selObj).toMatchObject({ kind: 'object', objectKind: 'lamp', id: 'st_1' });
    expect(ctrl.selection.moveSelectedTo(220, 210)).toBe(true);
    expect(store.getProject().objects?.find((s) => s.id === 'st_1')).toMatchObject({
      x: 220,
      y: 210,
    });

    // Undo で元の位置に戻ること
    expect(store.undo()).toBe(true);
    expect(store.getProject().objects?.find((s) => s.id === 'st_1')).toMatchObject({
      x: 150,
      y: 150,
    });
  });

  it('6. グラフレイヤーで線(エッジ)をクリック選択して詳細を取得でき、アセットの日本語説明が得られる', () => {
    const store = new MapEditorStore(createLayerTestProject());
    const ctrl = new EditorLayerController(store);
    ctrl.selection.setActiveLayer('graph');

    // (100,100)-(300,100) 上の中間点 (200,104) をクリックしてエッジ選択
    const selEdge = ctrl.selection.selectAtWorld(200, 104, 15);
    expect(selEdge).toMatchObject({
      kind: 'edge',
      id: 'e1',
      edgeKind: 'road',
      roadProfile: 'R2_4L',
    });

    const bldgDesc = describeAssetItem({
      assetId: BUILDING_ASSET_ID,
      renderMode: 'mesh_3d',
      boundsMeters: [10, 11.45, 10],
      spanBlocks: [1, 1],
      previewColor: '#64748b',
      sourceHash: 'h',
    });
    expect(bldgDesc.category).toBe('商業ビル');
    expect(bldgDesc.label).toContain('商業ビル');

    const vendDesc = describeAssetItem({
      assetId: 'vending_machine',
      renderMode: 'mesh_3d',
      boundsMeters: [1.4, 2.2, 1.0],
      spanBlocks: [1, 1],
      previewColor: '#2563eb',
      sourceHash: 'h',
    });
    expect(vendDesc.category).toBe('自販機');
  });

  it('7. object レイヤーでアイテム・街灯・自販機・信号機を配置・選択・移動できる', () => {
    const store = new MapEditorStore(createLayerTestProject());
    const ctrl = new EditorLayerController(store);

    // graph レイヤー時は object 配置が拒否されること
    expect(ctrl.placeObject(120, 120, 'vending')).toBeNull();

    ctrl.selection.setActiveLayer('object');
    const placed = ctrl.placeObject(120, 120, 'pickup_weapon');
    expect(placed).not.toBeNull();
    expect(placed?.kind).toBe('pickup_weapon');
    expect(store.getProject().objects?.length).toBe(1);

    const sel = ctrl.selection.selectAtWorld(122, 118, 20);
    expect(sel).toMatchObject({ kind: 'object', objectKind: 'pickup_weapon' });
    expect(ctrl.selection.moveSelectedTo(180, 190)).toBe(true);
    expect(store.getProject().objects?.[0]).toMatchObject({ x: 180, y: 190 });
  });

  it('8. tile / elevation レイヤーでそれぞれのセルのみが選択でき、グラフ・オブジェクト等は選択できない', () => {
    const store = new MapEditorStore(createLayerTestProject());
    const ctrl = new EditorLayerController(store);

    // tile レイヤー：タイルセルのみ選択可能、ノードは選択不可
    ctrl.selection.setActiveLayer('tile');
    const tileSel = ctrl.selection.selectAtWorld(55, 55, 20);
    expect(tileSel).toMatchObject({ kind: 'tile_cell', bx: 5, by: 5, role: 'plaza' });
    // ノード (100, 100) 上をクリックしてもタイルセルが選ばれ、ノードは選ばれない
    const tileOnNode = ctrl.selection.selectAtWorld(100, 100, 20);
    expect(tileOnNode?.kind).toBe('tile_cell');

    // elevation レイヤー：標高セルのみ選択可能
    ctrl.selection.setActiveLayer('elevation');
    const elevSel = ctrl.selection.selectAtWorld(100, 100, 20);
    expect(elevSel).toMatchObject({ kind: 'elevation_cell', rx: 4, ry: 4, z: 0 });
  });

  it('9. resizeMap でマップサイズ (spec.chunksX, spec.chunksY) を変更でき、terrainCells 整合と Undo/Redo が効くこと', () => {
    const store = new MapEditorStore(createLayerTestProject());
    const ctrl = new EditorLayerController(store);
    expect(store.getProject().spec.chunksX).toBe(2);
    expect(store.getProject().spec.chunksY).toBe(2);

    ctrl.resizeMap(4, 3);
    expect(store.getProject().spec.chunksX).toBe(4);
    expect(store.getProject().spec.chunksY).toBe(3);
    // 4チャンク*8=32, 3チャンク*8=24 -> 768セル
    expect(store.getProject().terrainCells).toHaveLength(4 * 8 * (3 * 8));

    store.undo();
    expect(store.getProject().spec.chunksX).toBe(2);
    expect(store.getProject().spec.chunksY).toBe(2);
  });

  it('10. ドラッグ操作 (beginDrag -> 複数回移動 -> commitDrag) は 1 回の Undo でドラッグ開始前に戻ること', () => {
    const store = new MapEditorStore(createLayerTestProject());
    const ctrl = new EditorLayerController(store);
    ctrl.selection.setActiveLayer('graph');

    ctrl.selection.beginDrag();
    ctrl.selection.dragSplineControlPoint('e1', 150, 80);
    ctrl.selection.dragSplineControlPoint('e1', 150, 60);
    ctrl.selection.dragSplineControlPoint('e1', 150, 40);
    ctrl.selection.commitDrag();

    expect(store.getProject().edges[0].geometryType).toBe('spline');
    expect(store.getProject().edges[0].controlPoints[0]).toEqual([150, 40]);

    store.undo();
    expect(store.getProject().edges[0].geometryType).toBe('line');
    expect(store.getProject().edges[0].controlPoints).toEqual([]);
  });

  it('11. 自動生成オブジェクトは存在せず、手動配置オブジェクトを移動してもコピーされないこと', () => {
    const store = new MapEditorStore(createLayerTestProject());
    const ctrl = new EditorLayerController(store);
    ctrl.selection.setActiveLayer('object');

    expect(resolveWorldObjects(store.getProject())).toHaveLength(0);
    const placed = ctrl.placeObject(150, 150, 'lamp');
    expect(placed).not.toBeNull();
    const sel = ctrl.selection.selectAtWorld(150, 150, 15);
    expect(sel?.kind).toBe('object');
    ctrl.selection.moveSelectedTo(280, 280);

    const after = resolveWorldObjects(store.getProject());
    expect(after).toHaveLength(1);
    expect(after[0]).toMatchObject({ kind: 'lamp', x: 280, y: 280 });
  });

  it('12. タイルレイヤーで park に設定されたブロックには placeChunkBlocks が建物を配置しないこと', () => {
    const proj = createLayerTestProject();
    // テストプロジェクトではデフォルトが park だが、明示的に commercial へ塗った場所だけ建物が建ち、park は建たない
    const store = new MapEditorStore(proj);
    const ctrl = new EditorLayerController(store);
    ctrl.selection.setActiveLayer('tile');
    ctrl.setTileRole('commercial');
    ctrl.paintTileCell(0, 0);

    const pool: BlueprintSlot[] = [{ assetId: BUILDING_ASSET_ID, weight: 1, span: [1, 1], alignToRoad: false }];
    const placed = placeChunkBlocks(store.getProject(), 0, 0, pool);
    expect(placed.some((b) => b.bx === 0 && b.by === 0)).toBe(true);
    // (1, 1) は park のままなので建物は配置されない
    expect(placed.some((b) => b.bx === 1 && b.by === 1)).toBe(false);
  });

  it('13. グラフレイヤーの新規配置は標高モード ground 固定で、選択中エッジの太さ・標高モード変更が Undo/Redo 対応でできること', () => {
    const store = new MapEditorStore(createLayerTestProject());
    const ctrl = new EditorLayerController(store);
    ctrl.selection.setActiveLayer('graph');

    const created = ctrl.selection.dragCreateEdge(100, 100, 100, 260);
    expect(created?.elevationMode).toBe('ground');

    const sel = ctrl.selection.selectAtWorld(200, 100, 20);
    expect(sel?.kind).toBe('edge');
    expect(
      ctrl.selection.updateSelectedEdge({ roadProfile: 'R4_6L_MED', elevationMode: 'custom', customHeightMeters: -6 }),
    ).toBe(true);

    const updated = store.getProject().edges.find((e) => e.id === 'e1');
    expect(updated?.roadProfile).toBe('R4_6L_MED');
    expect(updated?.elevationMode).toBe('custom');
    expect(updated?.customHeightMeters).toBe(-6);

    store.undo();
    const reverted = store.getProject().edges.find((e) => e.id === 'e1');
    expect(reverted?.roadProfile).toBe('R2_4L');
    expect(reverted?.elevationMode).toBe('ground');
  });

  it('15. タイル層の円錐塗りつぶしは中心からの半径内にブロック中心がある区画だけを塗り、1 回の Undo で戻る', () => {
    const store = new MapEditorStore(createLayerTestProject());
    const ctrl = new EditorLayerController(store);
    ctrl.selection.setActiveLayer('tile');
    ctrl.setTileBrushMode('circle');
    expect(ctrl.getTileBrushMode()).toBe('circle');
    ctrl.setTileRole('office');
    // 中心 (50, 50)・半径 12m: ブロック (4,4)(5,4)(4,5)(5,5) の中心は約 7.1m、(4,3) の中心は約 15.8m
    expect(ctrl.paintTileCircle(50, 50, 12)).toBe(true);
    expect(ctrl.getTileRoleAt(4, 4)).toBe('office');
    expect(ctrl.getTileRoleAt(5, 5)).toBe('office');
    expect(ctrl.getTileRoleAt(4, 3)).toBe('plaza');
    store.undo();
    expect(ctrl.getTileRoleAt(4, 4)).toBe('plaza');
    ctrl.selection.setActiveLayer('graph');
    expect(ctrl.paintTileCircle(50, 50, 12)).toBe(false);
  });

  it('14. タイル/標高レイヤーの範囲選択で共通項目のみ表示(混在時はnull)し、一括更新とUndo/Redoができること', () => {
    const store = new MapEditorStore(createLayerTestProject());
    const ctrl = new EditorLayerController(store);

    // タイル範囲選択：混在時は commonRole === null、一括変更で全セル更新
    ctrl.selection.setActiveLayer('tile');
    ctrl.setTileRole('commercial');
    ctrl.paintTileCell(0, 0); // (0,0)=commercial, (1,0)=park
    const tileRange = ctrl.selectTileRange(0, 0, 15, 5);
    expect(tileRange).toMatchObject({ kind: 'tile_range', minBx: 0, maxBx: 1, minBy: 0, maxBy: 0, commonRole: null });
    expect(ctrl.updateSelectedTileRole('office')).toBe(true);
    expect(ctrl.getTileRoleAt(0, 0)).toBe('office');
    expect(ctrl.getTileRoleAt(1, 0)).toBe('office');
    expect((ctrl.selection.getSelectedItem() as { commonRole?: string | null })?.commonRole).toBe('office');

    // 標高範囲選択：zが異なるとき commonZ === null、slopeEast は共通 true
    ctrl.selection.setActiveLayer('elevation');
    ctrl.selection.elevationBrush.setShape('rect');
    ctrl.selection.elevationBrush.setGridCells(1);
    ctrl.selection.elevationBrush.setPeakDelta(10);
    ctrl.applyElevationBrush(12, 12, 'left'); // (0,0) だけ z=10
    const elevRange = ctrl.selectElevationRange(5, 5, 35, 15);
    expect(elevRange).toMatchObject({
      kind: 'elevation_range',
      minRx: 0,
      maxRx: 1,
      minRy: 0,
      maxRy: 0,
      commonZ: null,
      commonSlopeEast: true,
      commonSlopeSouth: true,
    });
    expect(ctrl.updateSelectedElevation({ z: 24, slopeEast: false })).toBe(true);
    expect(ctrl.selection.getTerrainCellZAtWorld(12, 12)).toBe(24);
    expect(ctrl.selection.getTerrainCellZAtWorld(37, 12)).toBe(24);
    store.undo();
    expect(ctrl.selection.getTerrainCellZAtWorld(37, 12)).toBe(0);
  });

  it('15. chunk レイヤーでチャンク単位のバイオーム設定・範囲選択・一括更新・塗りつぶしが動作すること', () => {
    const store = new MapEditorStore(createLayerTestProject());
    const ctrl = new EditorLayerController(store);
    ctrl.selection.setActiveLayer('chunk');
    expect(ctrl.getChunkBiomeAt(0, 0)).toBe('shibuya_neon');

    ctrl.setActiveBiomeId('bunkyo_hill');
    expect(ctrl.paintChunkCell(0, 0)).toBe(true);
    expect(ctrl.getChunkBiomeAt(0, 0)).toBe('bunkyo_hill');

    const range = ctrl.selectChunkRange(10, 10, 250, 50);
    expect(range).toMatchObject({ kind: 'chunk_range', minCx: 0, maxCx: 1, minCy: 0, maxCy: 0, commonBiomeId: null });
    expect(ctrl.updateSelectedChunkBiome('bunkyo_hill')).toBe(true);
    expect(ctrl.getChunkBiomeAt(1, 0)).toBe('bunkyo_hill');
  });

  it('16. object レイヤーで向き・高さモード・武器種別・その他アセットを設定し、Delete 削除ができること', () => {
    const store = new MapEditorStore(createLayerTestProject());
    const ctrl = new EditorLayerController(store);
    ctrl.selection.setActiveLayer('object');
    const obj = ctrl.placeObject(120, 120, 'pickup_weapon');
    expect(obj).not.toBeNull();
    ctrl.selection.selectAtWorld(120, 120, 20);
    expect(
      ctrl.updateSelectedObject({ rotationRad: Math.PI / 2, heightMode: 'manual', z: 5, weaponId: 'rocket' }),
    ).toBe(true);
    expect(store.getProject().objects?.[0]).toMatchObject({
      rotationRad: Math.PI / 2,
      heightMode: 'manual',
      z: 5,
      weaponId: 'rocket',
    });

    expect(ctrl.deleteSelected()).toBe(true);
    expect(store.getProject().objects).toHaveLength(0);
    store.undo();
    expect(store.getProject().objects).toHaveLength(1);
  });

  it('17. メタ情報 (spec) を更新でき、Undo で戻せること', () => {
    const store = new MapEditorStore(createLayerTestProject());
    const ctrl = new EditorLayerController(store);
    const prevName = store.getProject().spec.name;
    ctrl.updateMetaSpec({ name: '新マップ', seed: 999, hasCircularTrain: true });
    expect(store.getProject().spec.name).toBe('新マップ');
    expect(store.getProject().spec.seed).toBe(999);
    expect(store.getProject().spec.hasCircularTrain).toBe(true);
    store.undo();
    expect(store.getProject().spec.name).toBe(prevName);
  });

  it('18. グラフの線を削除したとき、どこにも接続されていない交差点ノードも同時に削除され Undo で復元できること', () => {
    const proj = createLayerTestProject();
    // n1(100,100) -e1- n2(300,100) に加えて、n2 -e2- n3(300,300) を追加
    proj.nodes.push({ id: 'n3', x: 300, y: 300, z: 0 });
    proj.edges.push({
      id: 'e2',
      kind: 'road',
      from: 'n2',
      to: 'n3',
      geometryType: 'line',
      controlPoints: [],
      elevationMode: 'ground',
      roadProfile: 'R1_2L',
      medianStyle: 'none',
      sidewalkLeft: 'S1_STANDARD',
      sidewalkRight: 'S1_STANDARD',
    });
    const store = new MapEditorStore(proj);
    const ctrl = new EditorLayerController(store);
    ctrl.selection.setActiveLayer('graph');

    // e2 を選択して削除 → n3 は未接続になるため同時削除され、e1 が繋がっている n1, n2 は残る
    ctrl.selection.selectGraphItemById({ kind: 'edge', id: 'e2' });
    expect(ctrl.deleteSelected()).toBe(true);
    expect(store.getProject().edges.map((e) => e.id)).toEqual(['e1']);
    expect(store.getProject().nodes.map((n) => n.id)).toEqual(['n1', 'n2']);

    // Undo で e2 と n3 が両方復元される
    store.undo();
    expect(store.getProject().edges.map((e) => e.id)).toEqual(['e1', 'e2']);
    expect(store.getProject().nodes.map((n) => n.id)).toEqual(['n1', 'n2', 'n3']);
  });

  it('19. object レイヤーの bulkPlaceDefaultObjects で道路沿いに手動オブジェクトを一括配置し Undo できること', () => {
    const proj = createLayerTestProject();
    proj.nodes[0].hasTrafficLight = true;
    const store = new MapEditorStore(proj);
    const ctrl = new EditorLayerController(store);
    // object レイヤー以外では 0
    expect(ctrl.bulkPlaceDefaultObjects()).toBe(0);

    ctrl.selection.setActiveLayer('object');
    const count = ctrl.bulkPlaceDefaultObjects();
    // 道路 1 本につき武器アイテム 1 つ（街灯と自販機は置かない）
    expect(count).toBeGreaterThanOrEqual(1);
    expect(store.getProject().objects?.every((o) => o.kind === 'pickup_weapon')).toBe(true);
    expect(store.getProject().objects?.length).toBe(count);
    // 重複実行しても増えない
    expect(ctrl.bulkPlaceDefaultObjects()).toBe(0);

    store.undo();
    expect(store.getProject().objects ?? []).toHaveLength(0);
  });
});
