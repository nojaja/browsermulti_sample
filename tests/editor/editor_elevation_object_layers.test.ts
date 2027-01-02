import { describe, expect, it } from 'vitest';
import type { MapObjectPlacement, TerrainCell } from '../../src/domain/schema/mapSchema';
import { EditorLayerController } from '../../src/editor/EditorLayerController';
import { MapEditorStore } from '../../src/editor/MapEditorStore';
import { FLAT, numberedCell, open } from '../helpers/app/editorLayerFixture';
import { gedge, gnode } from '../helpers/world/roadGraphWorld';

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
    ctrl.selection.elevationBrush.setPeakDelta(8);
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
      ctrl.selection.elevationBrush.setRadiusMeters(60);
    }
    expect(brushRow(ellipse)).toEqual([4.67, 8, 4.67, 1.33, 0, 0]);
    // 斜め隣は 35.36m
    expect(brushRow(ellipse, 5)).toEqual([3.29, 4.67, 3.29, 0.55, 0, 0]);
    expect(brushRow(ellipse, 4, 'right')).toEqual([-4.67, -8, -4.67, -1.33, 0, 0]);
  });

  it('楕円ブラシの一括は、半径ちょうどのマスまで同じ高さだけ上げる', () => {
    const row = brushRow((ctrl) => {
      ctrl.selection.elevationBrush.setFillMode('flat');
      ctrl.selection.elevationBrush.setRadiusMeters(50);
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
      ctrl.selection.elevationBrush.setShape('rect');
      ctrl.selection.elevationBrush.setGridCells(cells);
      ctrl.selection.elevationBrush.setFillMode(mode);
    });
    expect(row).toEqual(expected);
  });

  it('矩形ブラシは縦にも同じ範囲だけ塗り、端でも 15% は上げる', () => {
    const { store, ctrl } = open('elevation');
    ctrl.selection.elevationBrush.setPeakDelta(8);
    ctrl.selection.elevationBrush.setShape('rect');
    ctrl.selection.elevationBrush.setGridCells(4);
    ctrl.applyElevationBrush(C, C, 'left');
    expect([2, 3, 4, 5, 6, 7].map((ry) => zAt(store, 4, ry))).toEqual([0, 2, 6, 6, 2, 0]);
    ctrl.selection.elevationBrush.setGridCells(12);
    ctrl.applyElevationBrush(412.5, 212.5, 'left');
    expect([zAt(store, 11, 8), zAt(store, 22, 8)]).toEqual([1.2, 1.2]);
  });

  it('矩形ブラシの範囲は、偶数なら右下へ 1 マス広い', () => {
    const { ctrl } = open('elevation');
    ctrl.selection.elevationBrush.setGridCells(3);
    expect(ctrl.selection.elevationBrush.getRectGridBounds(C, 60)).toEqual({ minRx: 3, maxRx: 5, minRy: 1, maxRy: 3 });
    ctrl.selection.elevationBrush.setGridCells(4);
    expect(ctrl.selection.elevationBrush.getRectGridBounds(C, 60)).toEqual({ minRx: 3, maxRx: 6, minRy: 1, maxRy: 4 });
  });

  it('ブラシ内の高さをまとめて同じ量だけ動かす', () => {
    const { store, ctrl } = open('elevation');
    ctrl.selection.elevationBrush.setRadiusMeters(30);
    expect(ctrl.adjustElevationInBrush(C, C, -2.345)).toBe(true);
    expect([zAt(store, 4, 4), zAt(store, 5, 4), zAt(store, 5, 5)]).toEqual([-2.35, -2.35, 0]);
    store.undo();
    expect(zAt(store, 4, 4)).toBe(0);
  });

  it('地点の高さは、マップの外なら最も近い端のマスから引く', () => {
    const { ctrl } = open('elevation', {
      configureCell: numberedCell,
    });
    expect(ctrl.selection.getTerrainCellZAtWorld(60, 30)).toBe(102);
    expect(ctrl.selection.getTerrainCellZAtWorld(-50, 9999)).toBe(1500);
    expect(ctrl.selection.getTerrainCellZAtWorld(9999, -50)).toBe(23);
    expect(open('elevation', {}, { terrainCells: [] }).ctrl.selection.getTerrainCellZAtWorld(0, 0)).toBe(0);
  });

  it('1 マスを選んで高さと傾きを変え、高さは ±64m に収める', () => {
    const { store, ctrl } = open('elevation');
    expect(ctrl.updateSelectedElevation({ z: 5 })).toBe(false);
    expect(ctrl.selection.selectAtWorld(599, 399)).toEqual({ kind: 'elevation_cell', rx: 23, ry: 15, z: 0, ...FLAT });
    expect(ctrl.updateSelectedElevation({ z: 90, slopeNorth: false })).toBe(true);
    const raised = { z: 64, ...FLAT, slopeNorth: false };
    expect(store.getProject().terrainCells[15 * 24 + 23]).toEqual(raised);
    expect(ctrl.selection.getSelectedItem()).toEqual({ kind: 'elevation_cell', rx: 23, ry: 15, ...raised });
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
    expect(open('elevation').ctrl.selection.selectAtWorld(rx * 25 + 5, ry * 25 + 5)).toBeNull();
  });

  it('標高データの欠けたマスは、高さ 0・全方向に傾きありとみなす', () => {
    const { ctrl } = open('elevation', {}, { terrainCells: [] });
    expect(ctrl.selection.selectAtWorld(30, 30)).toEqual({ kind: 'elevation_cell', rx: 1, ry: 1, z: 0, ...FLAT });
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
    expect(ctrl.selection.getSelectedItem()).toEqual({ ...range, ...all, [commons[index]]: false });
    const cells = store.getProject().terrainCells;
    const offs = cells.flatMap((c, i) => (c[slopes[index]] === false && i % 24 !== 6 ? [i] : []));
    expect(offs).toEqual([2 * 24 + 5, 3 * 24 + 5]);
    ctrl.updateSelectedElevation({ z: 3 });
    expect(ctrl.selection.getSelectedItem()).toMatchObject({ commonZ: 3, [commons[index]]: false });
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
    ctrl.selection.selectAtWorld(200, 60);
    expect(ctrl.updateSelectedObject({ z: 9 })).toBe(true);
    const same = { ...objects[1], z: 4 };
    expect(store.getProject().objects).toEqual([objects[0], same]);
    ctrl.updateSelectedObject({ heightMode: 'manual', z: 9, weaponId: 'rocket', subKind: 'van', rotationRad: 2 });
    const changed = { ...same, heightMode: 'manual', z: 9, weaponId: 'rocket', subKind: 'van', rotationRad: 2 };
    expect(store.getProject().objects?.[1]).toEqual(changed);
    const { kind: _kind, ...detail } = changed;
    expect(ctrl.selection.getSelectedItem()).toEqual({ ...detail, kind: 'object', objectKind: 'lamp' });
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
    ctrl.selection.selectAtWorld(60, 60);
    expect(ctrl.selection.moveSelectedTo(255.4, 99.6)).toBe(true);
    expect(store.getProject().objects?.[0]).toMatchObject({ x: 255, y: 100, z: 10 });
    expect(ctrl.selection.getSelectedItem()).toMatchObject({ id: 'a', x: 255, y: 100, z: 10 });
    store.undo();
    expect(store.getProject().objects?.[0]).toMatchObject({ x: 60, y: 60, z: 0 });
    ctrl.selection.selectAtWorld(200, 60);
    ctrl.selection.moveSelectedTo(400, 100);
    expect(store.getProject().objects?.[1]).toMatchObject({ x: 400, y: 100, z: 30 });
  });

  it('ドラッグで動かし、離すと 1 回の取り消しで戻る', () => {
    const { store, ctrl } = open('object', { objects: [placed('a', 60, 60)] });
    expect(ctrl.selection.beginSelectDrag(500, 300)).toBeNull();
    expect(ctrl.selection.updateSelectDrag(10, 10)).toBe(false);
    expect(ctrl.selection.beginSelectDrag(62, 60)).toBe('item');
    expect(ctrl.selection.getDragConnectTarget()).toBeNull();
    ctrl.selection.updateSelectDrag(100, 90);
    expect(ctrl.selection.updateSelectDrag(140, 95)).toBe(true);
    expect(ctrl.selection.commitDrag()).toBe(true);
    expect(store.getProject().objects?.[0]).toMatchObject({ x: 140, y: 95 });
    expect(ctrl.selection.updateSelectDrag(10, 10)).toBe(false);
    store.undo();
    expect(store.getProject().objects?.[0]).toMatchObject({ x: 60, y: 60 });
  });

  it('当たり判定の半径ちょうどまで選べ、選んだ物だけを消す', () => {
    const { store, ctrl } = open('object', { objects: [placed('a', 60, 60), placed('b', 200, 60)] });
    expect(ctrl.selection.selectAtWorld(219, 60)).toBeNull();
    expect(ctrl.deleteSelected()).toBe(false);
    expect(ctrl.selection.selectAtWorld(218, 60)).toMatchObject({ id: 'b' });
    expect(ctrl.deleteSelected()).toBe(true);
    expect(ctrl.selection.getSelectedItem()).toBeNull();
    expect(store.getProject().objects?.map((o) => o.id)).toEqual(['a']);
    store.undo();
    expect(store.getProject().objects?.map((o) => o.id)).toEqual(['a', 'b']);
  });

  it('選択中の物が取り消しで消えた後は、変更も削除もしない', () => {
    const { store, ctrl } = open('object');
    ctrl.placeObject(60, 60, 'lamp');
    ctrl.selection.selectAtWorld(60, 60);
    store.undo();
    expect(ctrl.updateSelectedObject({ rotationRad: 1 })).toBe(false);
    expect(ctrl.deleteSelected()).toBe(false);
    ctrl.selection.moveSelectedTo(90, 90);
    expect(ctrl.selection.getSelectedItem()).toMatchObject({ x: 60, y: 60 });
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
