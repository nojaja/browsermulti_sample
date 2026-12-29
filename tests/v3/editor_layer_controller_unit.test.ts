import { describe, expect, it } from 'vitest';
import type { MapObjectPlacement, MapProject, TerrainCell } from '../../src/domain/schema/mapSchema';
import {
  describeAssetItem,
  type EditorLayer,
  EditorLayerController,
  fromSchemaEdgeKind,
} from '../../src/editor/EditorLayerController';
import { MapEditorStore } from '../../src/editor/MapEditorStore';
import { gedge, gnode } from '../helpers/roadGraphWorld';
import { createTestMapProject } from '../helpers/testMapProject';

/** map_architecture_and_editor.md の各編集レイヤーの操作（横 3 × 縦 2 チャンク = タイル 60×40・標高 24×16） */

const BIOME_A = 'biome_a';
const BIOME_B = 'biome_b';
const FLAT = { slopeNorth: true, slopeEast: true, slopeSouth: true, slopeWest: true };

type ProjectOptions = NonNullable<Parameters<typeof createTestMapProject>[0]>;

/**
 * 塗られていない 3×2 チャンクのマップで、指定レイヤーを開いたコントローラ
 * @param layer 編集レイヤー
 * @param options マップの指定
 * @param patch プロジェクトの上書き
 * @returns ストアとコントローラ
 */
function open(layer: EditorLayer, options: ProjectOptions = {}, patch: Partial<MapProject> = {}) {
  const base = createTestMapProject({ chunksX: 3, chunksY: 2, ...options });
  const biomes = [BIOME_A, BIOME_B].map((id) => ({ ...base.spec.biomes[0], id }));
  const store = new MapEditorStore({
    ...base,
    spec: { ...base.spec, biomes },
    chunkBiomes: {},
    tileRoles: {},
    ...patch,
  });
  const ctrl = new EditorLayerController(store);
  ctrl.setActiveLayer(layer);
  return { store, ctrl };
}

/**
 * 塗られたマスのキーを並べる
 * @param cells マス
 * @returns 並べ替えたキー
 */
function keys(cells: Record<string, string> | undefined): string[] {
  return Object.keys(cells ?? {}).sort();
}

/**
 * 標高セルの高さ
 * @param store ストア
 * @param rx 列
 * @param ry 行
 * @returns 高さ
 */
function zAt(store: MapEditorStore, rx: number, ry: number): number {
  return store.getProject().terrainCells[ry * 24 + rx].z;
}

/**
 * 配置物
 * @param id ID
 * @param x X
 * @param y Y
 * @param extra 上書き
 * @returns 配置物
 */
function placed(id: string, x: number, y: number, extra: Partial<MapObjectPlacement> = {}): MapObjectPlacement {
  return { id, kind: 'lamp', x, y, z: 0, rotationRad: 0, heightMode: 'terrain', ...extra };
}

/**
 * 列と行が読み取れる高さのセル
 * @param gx 列
 * @param gy 行
 * @returns 高さが 列 + 行×100 のセル
 */
function numberedCell(gx: number, gy: number): TerrainCell {
  return { z: gx + gy * 100, slopeEast: true, slopeSouth: true };
}

/**
 * 東へ 1 列ごとに 1m 高くなるセル
 * @param gx 列
 * @returns セル
 */
function columnCell(gx: number): TerrainCell {
  return numberedCell(gx, 0);
}

/**
 * どこでも高さ 4m のセル
 * @returns セル
 */
function levelCell(): TerrainCell {
  return numberedCell(4, 0);
}

describe('コントローラの初期値と設定', () => {
  it('開いた直後は道路の直線・ペン・先頭のバイオーム・楕円の標高ブラシ', () => {
    const { ctrl } = open('graph');
    expect({
      layer: ctrl.getActiveLayer(),
      edge: ctrl.getGraphEdgeKind(),
      connector: ctrl.getGraphConnectorType(),
      override: ctrl.getDefaultNodeOverride(),
      tile: [ctrl.getTileBrushRadius(), ctrl.getTileBrushMode(), ctrl.getTileRole()],
      chunk: [ctrl.getChunkBrushRadius(), ctrl.getChunkBrushMode(), ctrl.getActiveBiomeId()],
      elevation: [ctrl.elevationBrush.getShape(), ctrl.elevationBrush.getFillMode()],
      size: [ctrl.elevationBrush.getRadiusMeters(), ctrl.elevationBrush.getGridCells()],
      object: ctrl.getObjectKind(),
      selected: ctrl.getSelectedItem(),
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
    expect(new EditorLayerController(new MapEditorStore(createTestMapProject())).getActiveLayer()).toBe('graph');
  });

  it('設定した値を返す', () => {
    const { ctrl } = open('graph');
    ctrl.setGraphEdgeKind('railway');
    ctrl.setGraphConnectorType('spline');
    ctrl.setDefaultNodeOverride('roundabout');
    ctrl.setTileBrushMode('rect');
    ctrl.setTileRole('office');
    ctrl.setChunkBrushMode('circle');
    ctrl.setActiveBiomeId(BIOME_B);
    ctrl.elevationBrush.setShape('rect');
    ctrl.elevationBrush.setFillMode('flat');
    ctrl.setObjectKind('vending');
    expect([
      ctrl.getGraphEdgeKind(),
      ctrl.getGraphConnectorType(),
      ctrl.getDefaultNodeOverride(),
      ctrl.getTileBrushMode(),
      ctrl.getTileRole(),
      ctrl.getChunkBrushMode(),
      ctrl.getActiveBiomeId(),
      ctrl.elevationBrush.getShape(),
      ctrl.elevationBrush.getFillMode(),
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

    ctrl.elevationBrush.setGridCells(4.6);
    expect(ctrl.elevationBrush.getGridCells()).toBe(5);
    ctrl.elevationBrush.setGridCells(40);
    expect(ctrl.elevationBrush.getGridCells()).toBe(12);
    ctrl.elevationBrush.setGridCells(-3);
    expect(ctrl.elevationBrush.getGridCells()).toBe(1);

    ctrl.elevationBrush.adjustSize(3);
    expect([ctrl.elevationBrush.getRadiusMeters(), ctrl.elevationBrush.getGridCells()]).toEqual([80, 1]);
    ctrl.elevationBrush.setRadiusMeters(999);
    expect(ctrl.elevationBrush.getRadiusMeters()).toBe(300);
    ctrl.elevationBrush.adjustRadiusMeters(-999);
    expect(ctrl.elevationBrush.getRadiusMeters()).toBe(25);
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

describe('タイル層', () => {
  it('ペンは半径の分だけ周りを塗り、マップの端で切る', () => {
    const { store, ctrl } = open('tile');
    ctrl.setTileRole('office');
    ctrl.adjustTileBrushRadius(1);
    expect(ctrl.paintTileCell(0, 0)).toBe(true);
    expect(keys(store.getProject().tileRoles)).toEqual(['0,0', '0,1', '1,0', '1,1']);
    store.undo();
    expect(store.getProject().tileRoles).toEqual({});
    ctrl.paintTileCell(59, 39, 'water');
    expect(store.getProject().tileRoles).toEqual({
      '58,38': 'water',
      '59,38': 'water',
      '58,39': 'water',
      '59,39': 'water',
    });
  });

  it('矩形はドラッグの向きによらず、マップの中だけを塗る', () => {
    const { store, ctrl } = open('tile');
    ctrl.setTileRole('office');
    expect(ctrl.paintTileRect(2, 41, -3, 38)).toBe(true);
    expect(keys(store.getProject().tileRoles)).toEqual(['0,38', '0,39', '1,38', '1,39', '2,38', '2,39']);
  });

  it('マップの外は公園、塗られていないマスは広場とみなす', () => {
    const { ctrl } = open('tile', { tileRoles: {} }, { tileRoles: { '59,39': 'office', '-1,0': 'office' } });
    expect(ctrl.getTileRoleAt(59, 39)).toBe('office');
    expect(ctrl.getTileRoleAt(0, 0)).toBe('plaza');
    const outside = [ctrl.getTileRoleAt(-1, 0), ctrl.getTileRoleAt(0, -1), ctrl.getTileRoleAt(60, 0)];
    expect([...outside, ctrl.getTileRoleAt(0, 40)]).toEqual(['park', 'park', 'park', 'park']);
  });

  it('塗りつぶしは同じ役割が上下左右に続く範囲だけを塗る', () => {
    const { store, ctrl } = open('tile');
    ctrl.setTileRole('water');
    ctrl.paintTileRect(10, 0, 10, 39);
    ctrl.setTileRole('office');
    expect(ctrl.floodFillTile(3, 20)).toBe(400);
    expect([ctrl.getTileRoleAt(0, 0), ctrl.getTileRoleAt(9, 39)]).toEqual(['office', 'office']);
    expect([ctrl.getTileRoleAt(10, 5), ctrl.getTileRoleAt(11, 5)]).toEqual(['water', 'plaza']);
    expect(ctrl.floodFillTile(3, 20)).toBe(0);
    store.undo();
    expect(ctrl.getTileRoleAt(3, 20)).toBe('plaza');
    expect(ctrl.floodFillTile(59, 39)).toBe(49 * 40);
  });

  it.each([
    [-1, 0],
    [0, -1],
    [60, 0],
    [0, 40],
  ])('マップの外 (%i, %i) からは塗りつぶさず、マスも選べない', (bx, by) => {
    const { store, ctrl } = open('tile');
    ctrl.setTileRole('office');
    expect(ctrl.floodFillTile(bx, by)).toBe(0);
    expect(ctrl.selectAtWorld(bx * 10 + 5, by * 10 + 5)).toBeNull();
    expect(store.undo()).toBe(false);
  });

  it('範囲選択はドラッグの向きによらず、端のマスまで選ぶ', () => {
    const { ctrl } = open('tile', {}, { tileRoles: { '58,38': 'office', '59,38': 'office' } });
    expect(ctrl.selectTileRange(599, 389, 581, 381)).toEqual({
      kind: 'tile_range',
      minBx: 58,
      maxBx: 59,
      minBy: 38,
      maxBy: 38,
      commonRole: 'office',
    });
    expect(ctrl.selectTileRange(581, 381, 900, 900)).toMatchObject({ maxBx: 59, maxBy: 39, commonRole: null });
  });

  it('選んだ 1 マスの役割だけを変え、選択中の表示も変える', () => {
    const { store, ctrl } = open('tile');
    expect(ctrl.updateSelectedTileRole('office')).toBe(false);
    expect(ctrl.selectAtWorld(599, 399)).toEqual({ kind: 'tile_cell', bx: 59, by: 39, role: 'plaza' });
    expect(ctrl.updateSelectedTileRole('office')).toBe(true);
    expect(store.getProject().tileRoles).toEqual({ '59,39': 'office' });
    expect(ctrl.getSelectedItem()).toEqual({ kind: 'tile_cell', bx: 59, by: 39, role: 'office' });
    expect(ctrl.moveSelectedTo(10, 10)).toBe(false);
    expect(ctrl.deleteSelected()).toBe(false);
  });
});

describe('チャンク層', () => {
  it('ペン・矩形・円でバイオームを塗る', () => {
    const { store, ctrl } = open('chunk');
    ctrl.setActiveBiomeId(BIOME_B);
    ctrl.adjustChunkBrushRadius(1);
    expect(ctrl.paintChunkCell(2, 1)).toBe(true);
    expect(keys(store.getProject().chunkBiomes)).toEqual(['1,0', '1,1', '2,0', '2,1']);
    store.undo();
    expect(ctrl.paintChunkRect(5, 1, 1, 1)).toBe(true);
    expect(store.getProject().chunkBiomes).toEqual({ '1,1': BIOME_B, '2,1': BIOME_B });
    store.undo();
    // 中心 (300, 100) から 200m ちょうどに中心があるチャンクまで塗る
    expect(ctrl.paintChunkCircle(300, 100, 200)).toBe(true);
    expect(keys(store.getProject().chunkBiomes)).toEqual(['0,0', '1,0', '1,1', '2,0']);
    ctrl.paintChunkCell(0, 0, BIOME_A);
    expect(ctrl.getChunkBiomeAt(0, 0)).toBe(BIOME_A);
  });

  it('塗りつぶしは、何も塗っていないマップでも既定のバイオームが続く範囲を塗る', () => {
    const { store, ctrl } = open('chunk');
    ctrl.setActiveBiomeId(BIOME_B);
    expect(ctrl.floodFillChunk(0, 0)).toBe(6);
    expect(keys(store.getProject().chunkBiomes)).toEqual(['0,0', '0,1', '1,0', '1,1', '2,0', '2,1']);
    expect(ctrl.floodFillChunk(0, 0)).toBe(0);
    store.undo();
    expect(store.getProject().chunkBiomes).toEqual({});
  });

  it('塗りつぶしは別のバイオームのチャンクを越えない', () => {
    const { ctrl } = open('chunk', {}, { chunkBiomes: { '1,0': BIOME_B, '1,1': BIOME_B, '0,1': BIOME_A } });
    ctrl.setActiveBiomeId('biome_c');
    expect(ctrl.floodFillChunk(0, 0)).toBe(2);
    expect([ctrl.getChunkBiomeAt(0, 1), ctrl.getChunkBiomeAt(1, 1)]).toEqual(['biome_c', BIOME_B]);
    expect(ctrl.getChunkBiomeAt(2, 0)).toBe(BIOME_A);
  });

  it.each([
    [-1, 0],
    [0, -1],
    [3, 0],
    [0, 2],
  ])('マップの外 (%i, %i) は既定のバイオームとみなし、塗りつぶしも選択もしない', (cx, cy) => {
    const { ctrl } = open('chunk', {}, { chunkBiomes: { [`${cx},${cy}`]: BIOME_B } });
    ctrl.setActiveBiomeId(BIOME_B);
    expect(ctrl.getChunkBiomeAt(cx, cy)).toBe(BIOME_A);
    expect(ctrl.floodFillChunk(cx, cy)).toBe(0);
    expect(ctrl.selectAtWorld(cx * 200 + 50, cy * 200 + 50)).toBeNull();
  });

  it('1 チャンクまたは範囲を選んでバイオームを変える', () => {
    const { store, ctrl } = open('chunk');
    expect(ctrl.updateSelectedChunkBiome(BIOME_B)).toBe(false);
    expect(ctrl.selectAtWorld(599, 399)).toEqual({ kind: 'chunk_cell', cx: 2, cy: 1, biomeId: BIOME_A });
    expect(ctrl.updateSelectedChunkBiome(BIOME_B)).toBe(true);
    expect(store.getProject().chunkBiomes).toEqual({ '2,1': BIOME_B });
    expect(ctrl.getSelectedItem()).toMatchObject({ kind: 'chunk_cell', biomeId: BIOME_B });

    const range = { kind: 'chunk_range', minCx: 1, maxCx: 2, minCy: 0, maxCy: 1 };
    expect(ctrl.selectChunkRange(900, 900, 250, 50)).toEqual({ ...range, commonBiomeId: null });
    ctrl.updateSelectedChunkBiome(BIOME_B);
    expect(keys(store.getProject().chunkBiomes)).toEqual(['1,0', '1,1', '2,0', '2,1']);
    expect(ctrl.getSelectedItem()).toEqual({ ...range, commonBiomeId: BIOME_B });
  });
});

describe('範囲選択の共通の決まり', () => {
  /**
   * レイヤーに応じた範囲選択
   * @param ctrl コントローラ
   * @param layer レイヤー
   * @param area 始点と終点
   * @returns 選択結果
   */
  function selectRange(ctrl: EditorLayerController, layer: EditorLayer, area: [number, number, number, number]) {
    if (layer === 'tile') return ctrl.selectTileRange(...area);
    if (layer === 'chunk') return ctrl.selectChunkRange(...area);
    return ctrl.selectElevationRange(...area);
  }

  it.each<EditorLayer>(['tile', 'chunk', 'elevation'])(
    '%s: マップの外だけをなぞれば選択を外し、ほかの層では受け付けない',
    (layer) => {
      const { ctrl } = open(layer);
      expect(selectRange(ctrl, layer, [0, 0, 0, 0])).not.toBeNull();
      const outside: Array<[number, number, number, number]> = [
        [700, 0, 800, 0],
        [0, 500, 0, 600],
        [-90, 0, -80, 0],
        [0, -90, 0, -80],
      ];
      for (const area of outside) {
        selectRange(ctrl, layer, [0, 0, 0, 0]);
        expect(selectRange(ctrl, layer, area)).toBeNull();
        expect(ctrl.getSelectedItem()).toBeNull();
      }
      ctrl.setActiveLayer('object');
      expect(selectRange(ctrl, layer, [0, 0, 0, 0])).toBeNull();
    },
  );

  it('ほかの層を開いている間は、塗る操作をすべて断る', () => {
    const { store, ctrl } = open('object');
    ctrl.setTileRole('office');
    ctrl.setActiveBiomeId(BIOME_B);
    const results = [
      ctrl.paintTileCell(0, 0),
      ctrl.paintTileRect(0, 0, 1, 1),
      ctrl.paintTileCircle(5, 5, 20),
      ctrl.floodFillTile(0, 0),
      ctrl.paintChunkCell(0, 0),
      ctrl.paintChunkRect(0, 0, 1, 1),
      ctrl.paintChunkCircle(100, 100, 200),
      ctrl.floodFillChunk(0, 0),
      ctrl.applyElevationBrush(100, 100, 'left'),
      ctrl.adjustElevationInBrush(100, 100, 3),
    ];
    expect(results.every((r) => r === false || r === 0)).toBe(true);
    expect(store.undo()).toBe(false);
  });

  it('選んだ後で別の層へ移ると、選択中の項目を変更できない', () => {
    const { store, ctrl } = open('tile');
    ctrl.selectAtWorld(5, 5);
    for (const layer of ['chunk', 'elevation', 'object', 'graph'] as const) {
      ctrl.setActiveLayer(layer);
      expect([
        ctrl.updateSelectedTileRole('office'),
        ctrl.updateSelectedChunkBiome(BIOME_B),
        ctrl.updateSelectedElevation({ z: 5 }),
        ctrl.updateSelectedObject({ z: 5 }),
        ctrl.updateSelectedNode({ override: 'scramble' }),
        ctrl.updateSelectedEdge({ roadProfile: 'R1_2L' }),
      ]).toEqual([false, false, false, false, false, false]);
    }
    ctrl.setActiveLayer('chunk');
    ctrl.selectAtWorld(5, 5);
    ctrl.setActiveLayer('tile');
    expect([ctrl.updateSelectedTileRole('office'), ctrl.updateSelectedChunkBiome(BIOME_B)]).toEqual([false, false]);
    expect(store.undo()).toBe(false);
  });
});

describe('標高層', () => {
  /** ブラシの中心（列 4・行 4 のマスの中心） */
  const C = 112.5;

  /**
   * 高さ 0 のマップを標高ブラシで 1 度塗り、列 3〜8 の高さを返す
   * @param setup ブラシの設定
   * @param ry 行
   * @param button 押したボタン
   * @returns 高さの並び
   */
  function brushRow(setup: (ctrl: EditorLayerController) => void, ry = 4, button: 'left' | 'right' = 'left'): number[] {
    const { store, ctrl } = open('elevation');
    ctrl.elevationBrush.setPeakDelta(8);
    setup(ctrl);
    expect(ctrl.applyElevationBrush(C, C, button)).toBe(true);
    return [3, 4, 5, 6, 7, 8].map((rx) => zAt(store, rx, ry));
  }

  it('楕円ブラシは中心から半径まで一様に下がり、半径の外は変えない', () => {
    /**
     * 半径 60m の楕円
     * @param ctrl コントローラ
     */
    function ellipse(ctrl: EditorLayerController): void {
      ctrl.elevationBrush.setRadiusMeters(60);
    }
    expect(brushRow(ellipse)).toEqual([4.67, 8, 4.67, 1.33, 0, 0]);
    // 斜め隣は 35.36m
    expect(brushRow(ellipse, 5)).toEqual([3.29, 4.67, 3.29, 0.55, 0, 0]);
    expect(brushRow(ellipse, 4, 'right')).toEqual([-4.67, -8, -4.67, -1.33, 0, 0]);
  });

  it('楕円ブラシの一括は、半径ちょうどのマスまで同じ高さだけ上げる', () => {
    const row = brushRow((ctrl) => {
      ctrl.elevationBrush.setFillMode('flat');
      ctrl.elevationBrush.setRadiusMeters(50);
    });
    expect(row).toEqual([8, 8, 8, 8, 0, 0]);
  });

  it.each([
    [1, 'gradient', [0, 8, 0, 0, 0, 0]],
    [3, 'gradient', [2.67, 8, 2.67, 0, 0, 0]],
    [4, 'gradient', [2, 6, 6, 2, 0, 0]],
    [4, 'flat', [8, 8, 8, 8, 0, 0]],
    [2, 'flat', [0, 8, 8, 0, 0, 0]],
  ] as const)('矩形ブラシ %i マス（%s）', (cells, mode, expected) => {
    const row = brushRow((ctrl) => {
      ctrl.elevationBrush.setShape('rect');
      ctrl.elevationBrush.setGridCells(cells);
      ctrl.elevationBrush.setFillMode(mode);
    });
    expect(row).toEqual(expected);
  });

  it('矩形ブラシは縦にも同じ範囲だけ塗り、端でも 15% は上げる', () => {
    const { store, ctrl } = open('elevation');
    ctrl.elevationBrush.setPeakDelta(8);
    ctrl.elevationBrush.setShape('rect');
    ctrl.elevationBrush.setGridCells(4);
    ctrl.applyElevationBrush(C, C, 'left');
    expect([2, 3, 4, 5, 6, 7].map((ry) => zAt(store, 4, ry))).toEqual([0, 2, 6, 6, 2, 0]);
    ctrl.elevationBrush.setGridCells(12);
    ctrl.applyElevationBrush(412.5, 212.5, 'left');
    expect([zAt(store, 11, 8), zAt(store, 22, 8)]).toEqual([1.2, 1.2]);
  });

  it('矩形ブラシの範囲は、偶数なら右下へ 1 マス広い', () => {
    const { ctrl } = open('elevation');
    ctrl.elevationBrush.setGridCells(3);
    expect(ctrl.elevationBrush.getRectGridBounds(C, 60)).toEqual({ minRx: 3, maxRx: 5, minRy: 1, maxRy: 3 });
    ctrl.elevationBrush.setGridCells(4);
    expect(ctrl.elevationBrush.getRectGridBounds(C, 60)).toEqual({ minRx: 3, maxRx: 6, minRy: 1, maxRy: 4 });
  });

  it('ブラシ内の高さをまとめて同じ量だけ動かす', () => {
    const { store, ctrl } = open('elevation');
    ctrl.elevationBrush.setRadiusMeters(30);
    expect(ctrl.adjustElevationInBrush(C, C, -2.345)).toBe(true);
    expect([zAt(store, 4, 4), zAt(store, 5, 4), zAt(store, 5, 5)]).toEqual([-2.35, -2.35, 0]);
    store.undo();
    expect(zAt(store, 4, 4)).toBe(0);
  });

  it('地点の高さは、マップの外なら最も近い端のマスから引く', () => {
    const { ctrl } = open('elevation', {
      configureCell: numberedCell,
    });
    expect(ctrl.getTerrainCellZAtWorld(60, 30)).toBe(102);
    expect(ctrl.getTerrainCellZAtWorld(-50, 9999)).toBe(1500);
    expect(ctrl.getTerrainCellZAtWorld(9999, -50)).toBe(23);
    expect(open('elevation', {}, { terrainCells: [] }).ctrl.getTerrainCellZAtWorld(0, 0)).toBe(0);
  });

  it('1 マスを選んで高さと傾きを変え、高さは ±64m に収める', () => {
    const { store, ctrl } = open('elevation');
    expect(ctrl.updateSelectedElevation({ z: 5 })).toBe(false);
    expect(ctrl.selectAtWorld(599, 399)).toEqual({ kind: 'elevation_cell', rx: 23, ry: 15, z: 0, ...FLAT });
    expect(ctrl.updateSelectedElevation({ z: 90, slopeNorth: false })).toBe(true);
    const raised = { z: 64, ...FLAT, slopeNorth: false };
    expect(store.getProject().terrainCells[15 * 24 + 23]).toEqual(raised);
    expect(ctrl.getSelectedItem()).toEqual({ kind: 'elevation_cell', rx: 23, ry: 15, ...raised });
    ctrl.updateSelectedElevation({ z: -90, slopeWest: false });
    ctrl.updateSelectedElevation({ slopeEast: false });
    ctrl.updateSelectedElevation({ slopeSouth: false });
    const sunk = { z: -64, slopeNorth: false, slopeEast: false, slopeSouth: false, slopeWest: false };
    expect(store.getProject().terrainCells[15 * 24 + 23]).toEqual(sunk);
    expect(zAt(store, 22, 15)).toBe(0);
  });

  it.each([
    [-1, 0],
    [0, -1],
    [24, 0],
    [0, 16],
  ])('マップの外 (%i, %i) の標高セルは選べない', (rx, ry) => {
    expect(open('elevation').ctrl.selectAtWorld(rx * 25 + 5, ry * 25 + 5)).toBeNull();
  });

  it('標高データの欠けたマスは、高さ 0・全方向に傾きありとみなす', () => {
    const { ctrl } = open('elevation', {}, { terrainCells: [] });
    expect(ctrl.selectAtWorld(30, 30)).toEqual({ kind: 'elevation_cell', rx: 1, ry: 1, z: 0, ...FLAT });
    expect(ctrl.selectElevationRange(0, 0, 30, 30)).toMatchObject({
      commonZ: 0,
      commonSlopeNorth: true,
      commonSlopeEast: true,
      commonSlopeSouth: true,
      commonSlopeWest: true,
    });
  });

  const slopes = ['slopeNorth', 'slopeEast', 'slopeSouth', 'slopeWest'] as const;
  const commons = ['commonSlopeNorth', 'commonSlopeEast', 'commonSlopeSouth', 'commonSlopeWest'] as const;

  it.each([0, 1, 2, 3])('範囲の傾き %i 番は、そろっていれば値、混ざれば不定とし、まとめて変えられる', (index) => {
    /**
     * 列 6 のマスだけ、対象の傾きを切る
     * @param gx 列
     * @returns セル
     */
    const configureCell = (gx: number): TerrainCell => ({ z: 7, ...FLAT, [slopes[index]]: gx !== 6 });
    const { store, ctrl } = open('elevation', { configureCell });
    const all = { commonSlopeNorth: true, commonSlopeEast: true, commonSlopeSouth: true, commonSlopeWest: true };
    const range = { kind: 'elevation_range', minRx: 5, maxRx: 6, minRy: 2, maxRy: 3, commonZ: 7 };
    expect(ctrl.selectElevationRange(160, 80, 130, 60)).toEqual({ ...range, ...all, [commons[index]]: null });
    expect(ctrl.selectElevationRange(151, 60, 160, 60)).toMatchObject({ commonZ: 7, [commons[index]]: false });

    ctrl.selectElevationRange(160, 80, 130, 60);
    expect(ctrl.updateSelectedElevation({ [slopes[index]]: false })).toBe(true);
    expect(ctrl.getSelectedItem()).toEqual({ ...range, ...all, [commons[index]]: false });
    const cells = store.getProject().terrainCells;
    const offs = cells.flatMap((c, i) => (c[slopes[index]] === false && i % 24 !== 6 ? [i] : []));
    expect(offs).toEqual([2 * 24 + 5, 3 * 24 + 5]);
    ctrl.updateSelectedElevation({ z: 3 });
    expect(ctrl.getSelectedItem()).toMatchObject({ commonZ: 3, [commons[index]]: false });
  });
});

describe('配置物の層', () => {
  it.each([
    ['pickup_weapon', { weaponId: 'pistol' }],
    ['vehicle', { subKind: 'taxi' }],
    ['lamp', {}],
  ] as const)('%s を、地面の高さと既定の種別で置く', (kind, extra) => {
    const { store, ctrl } = open('object', { configureCell: columnCell });
    ctrl.setObjectKind(kind);
    const obj = ctrl.placeObject(130.4, 59.6);
    expect(obj).toEqual({
      id: expect.stringMatching(/^obj_/),
      kind,
      x: 130,
      y: 60,
      z: 5,
      rotationRad: 0,
      heightMode: 'terrain',
      ...extra,
    });
    expect(store.getProject().objects).toEqual([obj]);
    store.undo();
    expect(store.getProject().objects).toEqual([]);
  });

  it('配置物の一覧が無いマップにも置け、取り消しは置いた物だけを消す', () => {
    const { store, ctrl } = open('object', {}, { objects: undefined });
    ctrl.placeObject(10, 10, 'lamp');
    const second = ctrl.placeObject(90, 90, 'vending');
    expect(store.getProject().objects?.map((o) => o.kind)).toEqual(['lamp', 'vending']);
    expect(second?.id).not.toBe(store.getProject().objects?.[0].id);
    store.undo();
    expect(store.getProject().objects?.map((o) => o.kind)).toEqual(['lamp']);
  });

  it('選んだ配置物だけを変え、地面に合わせる設定では高さの指定を使わない', () => {
    const objects = [placed('a', 60, 60), placed('b', 200, 60, { weaponId: 'uzi', subKind: 'bus', rotationRad: 1 })];
    const { store, ctrl } = open('object', {
      objects,
      configureCell: levelCell,
    });
    expect(ctrl.updateSelectedObject({ z: 1 })).toBe(false);
    ctrl.selectAtWorld(200, 60);
    expect(ctrl.updateSelectedObject({ z: 9 })).toBe(true);
    const same = { ...objects[1], z: 4 };
    expect(store.getProject().objects).toEqual([objects[0], same]);
    ctrl.updateSelectedObject({ heightMode: 'manual', z: 9, weaponId: 'rocket', subKind: 'van', rotationRad: 2 });
    const changed = { ...same, heightMode: 'manual', z: 9, weaponId: 'rocket', subKind: 'van', rotationRad: 2 };
    expect(store.getProject().objects?.[1]).toEqual(changed);
    const { kind: _kind, ...detail } = changed;
    expect(ctrl.getSelectedItem()).toEqual({ ...detail, kind: 'object', objectKind: 'lamp' });
    ctrl.updateSelectedObject({ rotationRad: 3 });
    expect(store.getProject().objects?.[1]).toMatchObject({ z: 9, rotationRad: 3 });
    store.undo();
    store.undo();
    expect(store.getProject().objects?.[1]).toEqual(same);
  });

  it('動かすと地面の高さに合わせ、手動の高さはそのまま保つ', () => {
    const { store, ctrl } = open('object', {
      objects: [placed('a', 60, 60), placed('m', 200, 60, { heightMode: 'manual', z: 30 })],
      configureCell: columnCell,
    });
    ctrl.selectAtWorld(60, 60);
    expect(ctrl.moveSelectedTo(255.4, 99.6)).toBe(true);
    expect(store.getProject().objects?.[0]).toMatchObject({ x: 255, y: 100, z: 10 });
    expect(ctrl.getSelectedItem()).toMatchObject({ id: 'a', x: 255, y: 100, z: 10 });
    store.undo();
    expect(store.getProject().objects?.[0]).toMatchObject({ x: 60, y: 60, z: 0 });
    ctrl.selectAtWorld(200, 60);
    ctrl.moveSelectedTo(400, 100);
    expect(store.getProject().objects?.[1]).toMatchObject({ x: 400, y: 100, z: 30 });
  });

  it('ドラッグで動かし、離すと 1 回の取り消しで戻る', () => {
    const { store, ctrl } = open('object', { objects: [placed('a', 60, 60)] });
    expect(ctrl.beginSelectDrag(500, 300)).toBeNull();
    expect(ctrl.updateSelectDrag(10, 10)).toBe(false);
    expect(ctrl.beginSelectDrag(62, 60)).toBe('item');
    expect(ctrl.getDragConnectTarget()).toBeNull();
    ctrl.updateSelectDrag(100, 90);
    expect(ctrl.updateSelectDrag(140, 95)).toBe(true);
    expect(ctrl.commitDrag()).toBe(true);
    expect(store.getProject().objects?.[0]).toMatchObject({ x: 140, y: 95 });
    expect(ctrl.updateSelectDrag(10, 10)).toBe(false);
    store.undo();
    expect(store.getProject().objects?.[0]).toMatchObject({ x: 60, y: 60 });
  });

  it('当たり判定の半径ちょうどまで選べ、選んだ物だけを消す', () => {
    const { store, ctrl } = open('object', { objects: [placed('a', 60, 60), placed('b', 200, 60)] });
    expect(ctrl.selectAtWorld(219, 60)).toBeNull();
    expect(ctrl.deleteSelected()).toBe(false);
    expect(ctrl.selectAtWorld(218, 60)).toMatchObject({ id: 'b' });
    expect(ctrl.deleteSelected()).toBe(true);
    expect(ctrl.getSelectedItem()).toBeNull();
    expect(store.getProject().objects?.map((o) => o.id)).toEqual(['a']);
    store.undo();
    expect(store.getProject().objects?.map((o) => o.id)).toEqual(['a', 'b']);
  });

  it('選択中の物が取り消しで消えた後は、変更も削除もしない', () => {
    const { store, ctrl } = open('object');
    ctrl.placeObject(60, 60, 'lamp');
    ctrl.selectAtWorld(60, 60);
    store.undo();
    expect(ctrl.updateSelectedObject({ rotationRad: 1 })).toBe(false);
    expect(ctrl.deleteSelected()).toBe(false);
    ctrl.moveSelectedTo(90, 90);
    expect(ctrl.getSelectedItem()).toMatchObject({ x: 60, y: 60 });
    expect(store.undo()).toBe(false);
  });

  it('一括配置は、同じ種類が 2m 以内にある場所を飛ばす', () => {
    const rows = [100, 200, 300];
    const roads = {
      nodes: rows.flatMap((y) => [gnode(`A${y}`, 50, y), gnode(`B${y}`, 550, y)]),
      edges: rows.map((y) => gedge(`r${y}`, `A${y}`, `B${y}`)),
    };
    const first = open('object', roads);
    const total = first.ctrl.bulkPlaceDefaultObjects();
    const auto = first.store.getProject().objects ?? [];
    expect(total).toBeGreaterThan(2);
    const [target] = auto;
    /**
     * 自動配置の 1 つ目からずらした物を先に置いて一括配置する
     * @param dx X のずれ
     * @param kind 先に置く物の種類
     * @returns 置いた数
     */
    const countWith = (dx: number, kind = target.kind) =>
      open('object', {
        ...roads,
        objects: [placed('mine', target.x + dx, target.y, { kind })],
      }).ctrl.bulkPlaceDefaultObjects();
    expect(countWith(2)).toBe(total - 1);
    expect(countWith(2.5)).toBe(total);
    expect(countWith(0, 'crusher')).toBe(total);

    const mine = placed('mine', 500, 350, { kind: 'crusher' });
    const { store, ctrl } = open('object', { ...roads, objects: [mine] });
    ctrl.bulkPlaceDefaultObjects();
    expect(store.getProject().objects).toHaveLength(total + 1);
    store.undo();
    expect(store.getProject().objects).toEqual([mine]);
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

describe('グラフ層', () => {
  const nodes = [gnode('A', 100, 100), gnode('B', 300, 100), gnode('C', 300, 300), gnode('D', 500, 100)];
  const edges = [gedge('ab', 'A', 'B'), gedge('bc', 'B', 'C'), gedge('bd', 'B', 'D')];

  it('ほかの層では、線を引く・曲げる・探す・選ぶ操作を断る', () => {
    const { store, ctrl } = open('tile', { nodes, edges });
    expect(ctrl.findGraphHoverTarget(100, 100)).toBeNull();
    expect(ctrl.dragCreateEdge(100, 300, 200, 300)).toBeNull();
    expect(ctrl.dragSplineControlPoint('ab', 200, 150)).toBe(false);
    expect(ctrl.dragEdgeHandle('ab', 200, 150)).toBe(false);
    expect(ctrl.selectGraphItemById({ kind: 'node', id: 'A' })).toBeNull();
    ctrl.setActiveLayer('graph');
    expect(ctrl.dragSplineControlPoint('none', 200, 150)).toBe(false);
    expect(ctrl.dragEdgeHandle('none', 200, 150)).toBe(false);
    expect(store.undo()).toBe(false);
  });

  it('近い方のノードを、半径ちょうどまで探す', () => {
    const { ctrl } = open('graph', { nodes: [gnode('P', 100, 100), gnode('Q', 110, 100), gnode('R', 125, 100)] });
    expect(ctrl.findGraphHoverTarget(112, 100)).toEqual({ kind: 'node', id: 'Q', x: 110, y: 100 });
    expect(ctrl.findGraphHoverTarget(84, 100)).toMatchObject({ id: 'P' });
    expect(ctrl.findGraphHoverTarget(83, 100)).toBeNull();
  });

  it('近い方の線を、半径ちょうどまで探す', () => {
    const lanes = {
      nodes: [gnode('a', 0, 100), gnode('b', 400, 100), gnode('c', 0, 120), gnode('d', 400, 120)],
      edges: [gedge('up', 'a', 'b'), gedge('low', 'c', 'd')],
    };
    const { ctrl } = open('graph', lanes);
    expect(ctrl.findGraphHoverTarget(200, 112)).toEqual({ kind: 'edge', id: 'low', x: 200, y: 120 });
    expect(ctrl.findGraphHoverTarget(200, 108)).toMatchObject({ id: 'up' });
    expect(ctrl.findGraphHoverTarget(200, 84)).toMatchObject({ id: 'up' });
    expect(ctrl.findGraphHoverTarget(200, 83)).toBeNull();
  });

  it('線路は高架・交差点の指定なしで、道路は既定の交差点の指定つきで引く', () => {
    const { store, ctrl } = open('graph');
    ctrl.setDefaultNodeOverride('scramble');
    expect(ctrl.dragCreateEdge(50.4, 50.6, 250, 50)).toMatchObject({ kind: 'road', elevationMode: 'ground' });
    expect(store.getProject().nodes.map((n) => [n.x, n.y, n.z, n.override])).toEqual([
      [50, 51, 0, 'scramble'],
      [250, 50, 0, 'scramble'],
    ]);
    store.undo();
    ctrl.setDefaultNodeOverride(undefined);
    ctrl.dragCreateEdge(50, 50, 250, 50);
    expect(store.getProject().nodes.some((n) => 'override' in n)).toBe(false);
    store.undo();

    ctrl.setGraphEdgeKind('railway');
    ctrl.setDefaultNodeOverride('scramble');
    expect(ctrl.dragCreateEdge(50, 50, 250, 50)).toMatchObject({ kind: 'railway', elevationMode: 'viaduct' });
    expect(store.getProject().edges[0].kind).toBe('rail');
    expect(store.getProject().nodes.map((n) => n.override)).toEqual(['none', 'none']);
  });

  it('始点と終点が同じ接続点になる線は引かない', () => {
    const { store, ctrl } = open('graph', { nodes, edges });
    expect(ctrl.dragCreateEdge(100, 100, 105, 100)).toBeNull();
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
      expect(ctrl.dragEdgeHandle('ab', 200.4, 139.6, index, isVirtual)).toBe(true);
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
    ctrl.selectGraphItemById({ kind: 'edge', id: 'ab' });
    expect(ctrl.updateSelectedEdge({ onewayDirection: 'backward', customHeightMeters: 3 })).toBe(true);
    ctrl.updateSelectedEdge({ elevationMode: 'viaduct' });
    const first = store.getProject().edges[0];
    expect(first).toMatchObject({ onewayDirection: 'backward', customHeightMeters: 3, elevationMode: 'viaduct' });
    const lowest = first.viaductHeightMeters as number;
    expect(lowest).toBeGreaterThan(0);
    ctrl.updateSelectedEdge({ viaductHeightMeters: lowest * 2 + 0.1 });
    expect(store.getProject().edges[0].viaductHeightMeters).toBe(lowest * 2);
    ctrl.updateSelectedEdge({ roadProfile: 'R1_2L' });
    expect(store.getProject().edges[0]).toMatchObject({ roadProfile: 'R1_2L', viaductHeightMeters: lowest * 2 });
    expect(ctrl.getSelectedItem()).toMatchObject({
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
    ctrl.selectGraphItemById({ kind: 'edge', id: 'ab' });
    ctrl.updateSelectedEdge({ geometryType: 'line' });
    expect(store.getProject().edges[0].controlPoints).toEqual([[200, 150]]);
    ctrl.updateSelectedEdge({ geometryType: 'spline' });
    expect(store.getProject().edges[0]).toMatchObject({ geometryType: 'spline', controlPoints: [[200, 150]] });
  });

  it('交差点の指定を変え、外せる。線路のつながる接続点は指定なしに固定する', () => {
    const { store, ctrl } = open('graph', { nodes, edges: [edges[0], gedge('rail', 'C', 'D', { kind: 'rail' })] });
    ctrl.selectAtWorld(100, 100);
    expect(ctrl.updateSelectedNode({ override: 'roundabout' })).toBe(true);
    expect(store.getProject().nodes[0].override).toBe('roundabout');
    expect(ctrl.getSelectedItem()).toEqual({ kind: 'node', id: 'A', x: 100, y: 100, z: 0, override: 'roundabout' });
    ctrl.updateSelectedNode({});
    expect('override' in store.getProject().nodes[0]).toBe(false);
    store.undo();
    expect(store.getProject().nodes[0].override).toBe('roundabout');
    for (const id of ['C', 'D']) {
      ctrl.selectGraphItemById({ kind: 'node', id });
      ctrl.updateSelectedNode({ override: 'scramble' });
      expect(store.getProject().nodes.find((n) => n.id === id)?.override).toBe('none');
    }
    expect(store.getProject().nodes[1]).toEqual(nodes[1]);
  });

  it('選択中の線・接続点が取り消しで消えた後は変更しない', () => {
    const { store, ctrl } = open('graph');
    const created = ctrl.dragCreateEdge(50, 50, 250, 50);
    ctrl.selectAtWorld(150, 50);
    store.undo();
    expect(ctrl.getSelectedItem()).toMatchObject({ kind: 'edge', id: created?.id });
    expect(ctrl.updateSelectedEdge({ roadProfile: 'R2_4L' })).toBe(false);
    store.redo();
    ctrl.selectAtWorld(50, 50);
    store.undo();
    expect(ctrl.updateSelectedNode({ override: 'scramble' })).toBe(false);
    expect(ctrl.moveSelectedTo(80, 80)).toBe(false);
  });

  it('接続点を消すと、つながる線と、どこにもつながらなくなった接続点も消える', () => {
    const { store, ctrl } = open('graph', { nodes, edges: [edges[0], gedge('cd', 'C', 'D'), edges[1]] });
    ctrl.selectAtWorld(300, 100);
    expect(ctrl.deleteSelected()).toBe(true);
    expect(store.getProject().edges.map((e) => e.id)).toEqual(['cd']);
    expect(store.getProject().nodes.map((n) => n.id)).toEqual(['C', 'D']);
    expect(ctrl.getSelectedItem()).toBeNull();
    store.undo();
    expect(store.getProject().nodes).toHaveLength(4);
  });

  it('線路は、折れ角がきつくなる向きへは動かせず、ゆるむ向きへは動かせる', () => {
    const rail = {
      nodes: [gnode('A', 100, 200), gnode('B', 300, 200), gnode('C', 500, 200)],
      edges: [gedge('r1', 'A', 'B', { kind: 'rail' }), gedge('r2', 'B', 'C', { kind: 'rail' })],
    };
    const { store, ctrl } = open('graph', rail);
    ctrl.selectAtWorld(300, 200);
    expect(ctrl.moveSelectedTo(300, 240)).toBe(true);
    expect(ctrl.moveSelectedTo(300, 390)).toBe(false);
    expect(store.getProject().nodes[1]).toMatchObject({ x: 300, y: 240 });
    expect(ctrl.getSelectedItem()).toMatchObject({ x: 300, y: 240 });

    const sharp = open('graph', { ...rail, nodes: [rail.nodes[0], gnode('B', 300, 390), rail.nodes[2]] });
    sharp.ctrl.selectAtWorld(300, 390);
    expect(sharp.ctrl.moveSelectedTo(300, 370)).toBe(true);
  });

  it('線を選んで端を動かすと切り離し、切り離した接続点の ID は既存と重ねない', () => {
    const { store, ctrl } = open('graph', { nodes: [...nodes, gnode('B_d1', 550, 350)], edges });
    ctrl.selectGraphItemById({ kind: 'edge', id: 'bc' });
    expect(ctrl.beginSelectDrag(300, 100)).toBe('node');
    expect(ctrl.getSelectedItem()).toMatchObject({ id: 'bc', from: 'B_d2', to: 'C' });
    ctrl.updateSelectDrag(340, 180);
    expect(ctrl.commitDrag()).toBe(true);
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
    expect(ctrl.beginSelectDrag(200, 100)).toBe('node');
    ctrl.updateSelectDrag(220, 100);
    expect(ctrl.getDragConnectTarget()).toBeNull();
    ctrl.updateSelectDrag(295, 100);
    expect(ctrl.getDragConnectTarget()).toMatchObject({ kind: 'node', id: 'C' });
    ctrl.commitDrag();
    expect(store.getProject().nodes.map((n) => n.id)).toEqual(['A', 'C', 'D']);
    expect(store.getProject().edges.map((e) => [e.from, e.to])).toEqual([
      ['A', 'C'],
      ['C', 'D'],
    ]);
    expect(ctrl.getSelectedItem()).toMatchObject({ kind: 'node', id: 'C' });
    store.undo();
    expect(store.getProject().nodes).toHaveLength(4);
  });

  it('線をドラッグすると、両端と操作点を動かした分だけずらす', () => {
    const bent = gedge('ab', 'A', 'B', { controlPoints: [[200, 160]] });
    const { store, ctrl } = open('graph', { nodes, edges: [bent, edges[1]] });
    // 操作点・仮の点（150,130）（250,130）から離れた位置をつかむ
    expect(ctrl.beginSelectDrag(125, 115, 10)).toBe('edge');
    ctrl.updateSelectDrag(145, 105);
    expect(ctrl.updateSelectDrag(155.4, 125.4)).toBe(true);
    ctrl.commitDrag();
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
    expect(ctrl.beginSelectDrag(214, 100)).toBe('handle');
    expect(ctrl.getSelectedItem()).toMatchObject({ kind: 'edge', id: 'ab' });
    ctrl.updateSelectDrag(200, 130);
    ctrl.updateSelectDrag(200, 150);
    ctrl.commitDrag();
    expect(store.getProject().edges[0].controlPoints).toEqual([[200, 150]]);
    // 操作点をつかめるのは、当たり判定の 8 割の距離まで
    const again = open('graph', { nodes, edges });
    expect(again.ctrl.beginSelectDrag(215, 100)).toBe('edge');
  });
});

describe('塗りのドラッグ', () => {
  it('塗り済みのマスを通る間は区画の表を作り直さず、全体を 1 回で取り消せる', () => {
    const { store, ctrl } = open('tile');
    ctrl.setTileRole('water');
    ctrl.beginDrag();
    ctrl.paintTileCell(3, 4);
    const painted = store.getProject().tileRoles;
    expect(ctrl.paintTileCell(3, 4)).toBe(true);
    expect(store.getProject().tileRoles).toBe(painted);
    ctrl.paintTileCell(4, 4);
    expect(store.getProject().tileRoles).toEqual({ '3,4': 'water', '4,4': 'water' });
    expect(ctrl.commitDrag()).toBe(true);
    expect(store.undo()).toBe(true);
    expect(store.getProject().tileRoles).toEqual({});
    expect(store.undo()).toBe(false);
  });
});
