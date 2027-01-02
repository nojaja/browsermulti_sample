import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { MapProject } from '../../src/domain/schema/mapSchema';
import {
  deleteEditorOpfsMap,
  listEditorOpfsMaps,
  loadEditorOpfsMap,
  saveEditorOpfsMap,
} from '../../src/editor/EditorOpfsController';
import {
  InMemoryMapFsAdapter,
  resetV4MapStorageAdapter,
  setV4MapStorageAdapter,
} from '../../src/map/storage/opfsMapStorage';

/**
 * テスト用プロジェクトを生成する
 * @param id マップ ID
 * @param name マップ名
 * @returns MapProject
 */
function makeProject(id: string, name: string): MapProject {
  return {
    version: '3.0',
    id,
    spec: {
      id,
      name,
      description: 'エディタテスト',
      chunksX: 2,
      chunksY: 2,
      seed: 100,
      hasCircularTrain: false,
      biomes: [],
    },
    nodes: [],
    edges: [],
    zoningAreas: [],
    terrainCells: Array.from({ length: 16 * 16 }, () => ({
      z: 0,
      slopeNorth: true,
      slopeEast: true,
      slopeSouth: true,
      slopeWest: true,
    })),
    objects: [],
  };
}

describe('EditorOpfsController (マップエディタ OPFS 複数保存・一覧・ロード)', () => {
  beforeEach(() => {
    setV4MapStorageAdapter(new InMemoryMapFsAdapter());
  });

  afterEach(() => {
    resetV4MapStorageAdapter();
  });

  it('複数のマップを OPFS に保存し、一覧取得・ロード・削除ができること', async () => {
    await saveEditorOpfsMap(makeProject('my_town_1', 'マイタウン1'));
    await saveEditorOpfsMap(makeProject('my_town_2', 'マイタウン2'));

    const list = await listEditorOpfsMaps();
    expect(list).toHaveLength(2);
    expect(list.map((m) => m.id).sort()).toEqual(['my_town_1', 'my_town_2']);

    const loaded = await loadEditorOpfsMap('my_town_1');
    expect(loaded?.spec.name).toBe('マイタウン1');

    // 別名(別ID)で保存できること
    await saveEditorOpfsMap(loaded!, 'my_town_copy');
    const listAfterCopy = await listEditorOpfsMaps();
    expect(listAfterCopy).toHaveLength(3);
    expect(listAfterCopy.some((m) => m.id === 'my_town_copy')).toBe(true);

    await deleteEditorOpfsMap('my_town_2');
    const listAfterDelete = await listEditorOpfsMaps();
    expect(listAfterDelete.map((m) => m.id).sort()).toEqual(['my_town_1', 'my_town_copy']);
  });
});
