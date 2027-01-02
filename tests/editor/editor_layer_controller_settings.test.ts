import { describe, expect, it } from 'vitest';
import { describeAssetItem, EditorLayerController, fromSchemaEdgeKind } from '../../src/editor/EditorLayerController';
import { MapEditorStore } from '../../src/editor/MapEditorStore';
import { BIOME_A, BIOME_B, FLAT, numberedCell, open } from '../helpers/app/editorLayerFixture';
import { createTestMapProject } from '../helpers/world/testMapProject';

describe('コントローラの初期値と設定', () => {
  it('開いた直後は道路の直線・ペン・先頭のバイオーム・楕円の標高ブラシ', () => {
    const { ctrl } = open('graph');
    expect({
      layer: ctrl.selection.getActiveLayer(),
      edge: ctrl.selection.getGraphEdgeKind(),
      connector: ctrl.selection.getGraphConnectorType(),
      override: ctrl.selection.getDefaultNodeOverride(),
      tile: [ctrl.getTileBrushRadius(), ctrl.getTileBrushMode(), ctrl.getTileRole()],
      chunk: [ctrl.getChunkBrushRadius(), ctrl.getChunkBrushMode(), ctrl.getActiveBiomeId()],
      elevation: [ctrl.selection.elevationBrush.getShape(), ctrl.selection.elevationBrush.getFillMode()],
      size: [ctrl.selection.elevationBrush.getRadiusMeters(), ctrl.selection.elevationBrush.getGridCells()],
      object: ctrl.getObjectKind(),
      selected: ctrl.selection.getSelectedItem(),
    }).toEqual({
      layer: 'graph',
      edge: 'road',
      connector: 'line',
      override: undefined,
      tile: [1, 'pen', 'plaza'],
      chunk: [1, 'pen', BIOME_A],
      elevation: ['ellipse', 'gradient'],
      size: [50, 2],
      object: 'pickup_weapon',
      selected: null,
    });
    expect(new EditorLayerController(new MapEditorStore(createTestMapProject())).selection.getActiveLayer()).toBe(
      'graph',
    );
  });

  it('設定した値を返す', () => {
    const { ctrl } = open('graph');
    ctrl.selection.setGraphEdgeKind('railway');
    ctrl.selection.setGraphConnectorType('spline');
    ctrl.selection.setDefaultNodeOverride('roundabout');
    ctrl.setTileBrushMode('rect');
    ctrl.setTileRole('office');
    ctrl.setChunkBrushMode('circle');
    ctrl.setActiveBiomeId(BIOME_B);
    ctrl.selection.elevationBrush.setShape('rect');
    ctrl.selection.elevationBrush.setFillMode('flat');
    ctrl.setObjectKind('vending');
    expect([
      ctrl.selection.getGraphEdgeKind(),
      ctrl.selection.getGraphConnectorType(),
      ctrl.selection.getDefaultNodeOverride(),
      ctrl.getTileBrushMode(),
      ctrl.getTileRole(),
      ctrl.getChunkBrushMode(),
      ctrl.getActiveBiomeId(),
      ctrl.selection.elevationBrush.getShape(),
      ctrl.selection.elevationBrush.getFillMode(),
      ctrl.getObjectKind(),
    ]).toEqual(['railway', 'spline', 'roundabout', 'rect', 'office', 'circle', BIOME_B, 'rect', 'flat', 'vending']);
  });

  it('ブラシの大きさは範囲内に収める', () => {
    const { ctrl } = open('elevation');
    ctrl.adjustTileBrushRadius(3);
    expect(ctrl.getTileBrushRadius()).toBe(4);
    ctrl.adjustTileBrushRadius(9);
    expect(ctrl.getTileBrushRadius()).toBe(8);
    ctrl.adjustTileBrushRadius(-20);
    expect(ctrl.getTileBrushRadius()).toBe(1);

    ctrl.adjustChunkBrushRadius(2);
    expect(ctrl.getChunkBrushRadius()).toBe(3);
    ctrl.adjustChunkBrushRadius(5);
    expect(ctrl.getChunkBrushRadius()).toBe(4);
    ctrl.adjustChunkBrushRadius(-9);
    expect(ctrl.getChunkBrushRadius()).toBe(1);

    ctrl.selection.elevationBrush.setGridCells(4.6);
    expect(ctrl.selection.elevationBrush.getGridCells()).toBe(5);
    ctrl.selection.elevationBrush.setGridCells(40);
    expect(ctrl.selection.elevationBrush.getGridCells()).toBe(12);
    ctrl.selection.elevationBrush.setGridCells(-3);
    expect(ctrl.selection.elevationBrush.getGridCells()).toBe(1);

    ctrl.selection.elevationBrush.adjustSize(3);
    expect([ctrl.selection.elevationBrush.getRadiusMeters(), ctrl.selection.elevationBrush.getGridCells()]).toEqual([
      80, 1,
    ]);
    ctrl.selection.elevationBrush.setRadiusMeters(999);
    expect(ctrl.selection.elevationBrush.getRadiusMeters()).toBe(300);
    ctrl.selection.elevationBrush.adjustRadiusMeters(-999);
    expect(ctrl.selection.elevationBrush.getRadiusMeters()).toBe(25);
  });

  it('タイル・バイオームの塗りが無いマップには空の塗りを補い、あるものは残す', () => {
    const { store } = open('tile', {}, { tileRoles: undefined, chunkBiomes: { '1,1': BIOME_B } });
    expect(store.getProject()).toMatchObject({ tileRoles: {}, chunkBiomes: { '1,1': BIOME_B } });
    const other = open('tile', {}, { tileRoles: { '2,3': 'water' }, chunkBiomes: undefined });
    expect(other.store.getProject()).toMatchObject({ tileRoles: { '2,3': 'water' }, chunkBiomes: {} });
  });

  it('バイオームの定義が無いマップでは渋谷を既定にする', () => {
    const spec = { ...createTestMapProject({ chunksX: 3, chunksY: 2 }).spec, biomes: [] };
    const { ctrl } = open('chunk', {}, { spec });
    expect([ctrl.getDefaultBiomeId(), ctrl.getActiveBiomeId()]).toEqual(['shibuya_neon', 'shibuya_neon']);
  });
});

describe('アセットの説明', () => {
  it.each([
    ['vending_machine', '自販機'],
    ['traffic_light_standard', '信号機'],
    ['paint_shop_gate', '塗装修理施設'],
    ['car_crusher_unit', 'クラッシャー'],
    ['building-skyscraper-a', '高層ビル'],
    ['building-c', '商業ビル'],
    ['low-detail-building-b', '商業ビル'],
    ['light-curved', '街灯'],
    ['bridge-pillar-wide', '高架橋脚'],
    ['construction-cone', '工事プロップ'],
    ['sign-stop', '道路標識'],
    ['detail-awning', '建物装飾'],
    ['old-building', 'その他プロップ'],
  ])('%s は「%s」に分類し、寸法を添える', (assetId, category) => {
    const text = describeAssetItem({
      assetId,
      renderMode: 'mesh_3d',
      boundsMeters: [3, 4.5, 6],
      spanBlocks: [1, 1],
      previewColor: '#000000',
      sourceHash: 'h',
    });
    expect(text.category).toBe(category);
    expect(text.label).toBe(`[${category}] ${assetId} (3x4.5x6m)`);
    expect(text.description.length).toBeGreaterThan(0);
  });

  it('保存形式の線種を編集画面の線種へ読み替える', () => {
    expect([fromSchemaEdgeKind('rail'), fromSchemaEdgeKind('road')]).toEqual(['railway', 'road']);
  });
});

describe('マップの大きさと情報', () => {
  it('広げても縮めても、同じ位置の標高を保つ', () => {
    const { store, ctrl } = open('elevation', {
      configureCell: numberedCell,
    });
    ctrl.resizeMap(4, 3);
    const wide = store.getProject().terrainCells;
    expect(wide).toHaveLength(32 * 24);
    expect([wide[15 * 32 + 23].z, wide[1 * 32 + 5].z]).toEqual([1523, 105]);
    expect(wide[1 * 32 + 24]).toEqual({ z: 0, ...FLAT });
    expect(wide[16 * 32]).toEqual({ z: 0, ...FLAT });
    ctrl.resizeMap(1, 1);
    const small = store.getProject().terrainCells;
    expect(small).toHaveLength(64);
    expect(small[7 * 8 + 7].z).toBe(707);
    store.undo();
    store.undo();
    expect(store.getProject().terrainCells[15 * 24 + 23].z).toBe(1523);
    expect(store.getProject().spec).toMatchObject({ chunksX: 3, chunksY: 2 });
  });

  it('大きさは 1〜16 チャンクの整数に収め、変わらなければ何もしない', () => {
    const { store, ctrl } = open('graph');
    ctrl.resizeMap(3.2, 1.8);
    expect(store.undo()).toBe(false);
    ctrl.resizeMap(3, 1);
    expect(store.getProject().spec).toMatchObject({ chunksX: 3, chunksY: 1 });
    ctrl.resizeMap(0, 40);
    expect(store.getProject().spec).toMatchObject({ chunksX: 1, chunksY: 16 });
    ctrl.resizeMap(40, 0);
    expect(store.getProject().spec).toMatchObject({ chunksX: 16, chunksY: 1 });
  });

  it.each([
    [{ chunksX: 40 }, 16, 2],
    [{ chunksY: 0 }, 3, 1],
    [{ chunksX: 1.6, chunksY: 2.6 }, 2, 3],
    [{ name: '改名' }, 3, 2],
  ])('情報の変更 %o で、大きさと標高データをそろえる', (patch, chunksX, chunksY) => {
    const { store, ctrl } = open('graph');
    ctrl.updateMetaSpec(patch);
    const { spec, terrainCells } = store.getProject();
    expect(spec).toMatchObject({ ...patch, chunksX, chunksY });
    expect(terrainCells).toHaveLength(chunksX * chunksY * 64);
  });

  it('ID を変えるとマップ自体の ID もそろえ、取り消しで両方戻す', () => {
    const { store, ctrl } = open('graph', {}, { id: 'old_id' });
    ctrl.updateMetaSpec({ id: 'new_id' });
    expect([store.getProject().id, store.getProject().spec.id]).toEqual(['new_id', 'new_id']);
    store.undo();
    expect(store.getProject().id).toBe('old_id');
  });
});
