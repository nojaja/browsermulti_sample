import { describe, expect, it } from 'vitest';
import { type EditorLayer, EditorLayerController } from '../../src/editor/EditorLayerController';
import { BIOME_A, BIOME_B, open } from '../helpers/app/editorLayerFixture';

/**
 * 塗られたマスのキーを並べる
 * @param cells マス
 * @returns 並べ替えたキー
 */
function keys(cells: Record<string, string> | undefined): string[] {
  return Object.keys(cells ?? {}).sort();
}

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
    expect(ctrl.selection.selectAtWorld(bx * 10 + 5, by * 10 + 5)).toBeNull();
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
    expect(ctrl.selection.selectAtWorld(599, 399)).toEqual({ kind: 'tile_cell', bx: 59, by: 39, role: 'plaza' });
    expect(ctrl.updateSelectedTileRole('office')).toBe(true);
    expect(store.getProject().tileRoles).toEqual({ '59,39': 'office' });
    expect(ctrl.selection.getSelectedItem()).toEqual({ kind: 'tile_cell', bx: 59, by: 39, role: 'office' });
    expect(ctrl.selection.moveSelectedTo(10, 10)).toBe(false);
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
    expect(ctrl.selection.selectAtWorld(cx * 200 + 50, cy * 200 + 50)).toBeNull();
  });

  it('1 チャンクまたは範囲を選んでバイオームを変える', () => {
    const { store, ctrl } = open('chunk');
    expect(ctrl.updateSelectedChunkBiome(BIOME_B)).toBe(false);
    expect(ctrl.selection.selectAtWorld(599, 399)).toEqual({ kind: 'chunk_cell', cx: 2, cy: 1, biomeId: BIOME_A });
    expect(ctrl.updateSelectedChunkBiome(BIOME_B)).toBe(true);
    expect(store.getProject().chunkBiomes).toEqual({ '2,1': BIOME_B });
    expect(ctrl.selection.getSelectedItem()).toMatchObject({ kind: 'chunk_cell', biomeId: BIOME_B });

    const range = { kind: 'chunk_range', minCx: 1, maxCx: 2, minCy: 0, maxCy: 1 };
    expect(ctrl.selectChunkRange(900, 900, 250, 50)).toEqual({ ...range, commonBiomeId: null });
    ctrl.updateSelectedChunkBiome(BIOME_B);
    expect(keys(store.getProject().chunkBiomes)).toEqual(['1,0', '1,1', '2,0', '2,1']);
    expect(ctrl.selection.getSelectedItem()).toEqual({ ...range, commonBiomeId: BIOME_B });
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
        expect(ctrl.selection.getSelectedItem()).toBeNull();
      }
      ctrl.selection.setActiveLayer('object');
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
    ctrl.selection.selectAtWorld(5, 5);
    for (const layer of ['chunk', 'elevation', 'object', 'graph'] as const) {
      ctrl.selection.setActiveLayer(layer);
      expect([
        ctrl.updateSelectedTileRole('office'),
        ctrl.updateSelectedChunkBiome(BIOME_B),
        ctrl.updateSelectedElevation({ z: 5 }),
        ctrl.updateSelectedObject({ z: 5 }),
        ctrl.selection.updateSelectedNode({ override: 'scramble' }),
        ctrl.selection.updateSelectedEdge({ roadProfile: 'R1_2L' }),
      ]).toEqual([false, false, false, false, false, false]);
    }
    ctrl.selection.setActiveLayer('chunk');
    ctrl.selection.selectAtWorld(5, 5);
    ctrl.selection.setActiveLayer('tile');
    expect([ctrl.updateSelectedTileRole('office'), ctrl.updateSelectedChunkBiome(BIOME_B)]).toEqual([false, false]);
    expect(store.undo()).toBe(false);
  });
});

describe('塗りのドラッグ', () => {
  it('塗り済みのマスを通る間は区画の表を作り直さず、全体を 1 回で取り消せる', () => {
    const { store, ctrl } = open('tile');
    ctrl.setTileRole('water');
    ctrl.selection.beginDrag();
    ctrl.paintTileCell(3, 4);
    const painted = store.getProject().tileRoles;
    expect(ctrl.paintTileCell(3, 4)).toBe(true);
    expect(store.getProject().tileRoles).toBe(painted);
    ctrl.paintTileCell(4, 4);
    expect(store.getProject().tileRoles).toEqual({ '3,4': 'water', '4,4': 'water' });
    expect(ctrl.selection.commitDrag()).toBe(true);
    expect(store.undo()).toBe(true);
    expect(store.getProject().tileRoles).toEqual({});
    expect(store.undo()).toBe(false);
  });
});
