import { expect, it } from 'vitest';
import { EditorLayerController } from '../../src/editor/EditorLayerController';
import { GridEditor } from '../../src/editor/layers/GridEditing';
import { MapEditorStore } from '../../src/editor/MapEditorStore';
import { createTestMapProject } from '../helpers/world/testMapProject';

it('格子の編集はドラッグ中の複数の塗りをまとめ、取り消し後も現在の表から選択範囲を集計する', () => {
  const store = new MapEditorStore(createTestMapProject({ chunksX: 2, chunksY: 1 }));
  const grid = new GridEditor(store);
  const initial = grid.getDefaultBiomeId();
  store.beginDragTransaction();
  grid.paintChunkCell(0, 0, 'port');
  grid.paintChunkCell(1, 0, 'port');
  expect(store.commitDragTransaction()).toBe(true);
  expect(grid.selectChunkRange(0, 0, 300, 0)).toMatchObject({ commonBiomeId: 'port' });
  expect(store.undo()).toBe(true);
  expect(grid.selectChunkRange(0, 0, 300, 0)).toMatchObject({ commonBiomeId: initial });
  expect(store.redo()).toBe(true);
  expect(grid.getChunkBiomeAt(1, 0)).toBe('port');
});

it('別レイヤーの塗りと範囲選択を拒否し、現在の選択と履歴を保持する', () => {
  const store = new MapEditorStore(createTestMapProject());
  const ctrl = new EditorLayerController(store);
  ctrl.selection.setActiveLayer('tile');
  const selection = ctrl.selectTileRange(0, 0, 20, 20);
  expect(selection?.kind).toBe('tile_range');
  expect(ctrl.paintChunkCell(0, 0, 'port')).toBe(false);
  expect(ctrl.selectChunkRange(0, 0, 0, 0)).toBeNull();
  expect(ctrl.selection.getSelectedItem()).toEqual(selection);
  expect(store.undo()).toBe(false);
});
