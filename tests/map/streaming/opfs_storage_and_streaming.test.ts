import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MapProject } from '../../../src/domain/schema/mapSchema';
import {
  deleteOpfsMap,
  extractTarGzToOpfs,
  InMemoryMapFsAdapter,
  listOpfsMaps,
  loadFullProjectFromOpfs,
  loadV4ChunksInRangeFromOpfs,
  packOpfsMapAsTarGz,
  resetV4MapStorageAdapter,
  saveProjectToOpfs,
  setV4MapStorageAdapter,
} from '../../../src/map/storage/opfsMapStorage';
import { packV4MapTarGz } from '../../../src/map/storage/v4TarGz';

/**
 * 指定チャンク数のグリッドプロジェクトを生成する
 * @param id マップ ID
 * @param name マップ名
 * @param chunksX X チャンク数
 * @param chunksY Y チャンク数
 * @returns MapProject
 */
function createGridProject(id: string, name: string, chunksX: number, chunksY: number): MapProject {
  const cellsCount = chunksX * 8 * chunksY * 8;
  return {
    version: '3.0',
    id,
    spec: {
      id,
      name,
      description: `${name} の説明`,
      chunksX,
      chunksY,
      seed: 777,
      hasCircularTrain: false,
      biomes: [
        {
          id: 'shibuya_neon',
          name: '渋谷',
          color: '#f43f5e',
          carDensity: 500,
          carMultiplier: 1,
        },
      ],
    },
    nodes: [
      { id: 'n1', x: 50, y: 50, z: 0 },
      { id: 'n2', x: chunksX * 200 - 50, y: chunksY * 200 - 50, z: 0 },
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
        roadProfile: 'R1_2L',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
    ],
    zoningAreas: [],
    terrainCells: Array.from({ length: cellsCount }, () => ({
      z: 0,
      slopeNorth: true,
      slopeEast: true,
      slopeSouth: true,
      slopeWest: true,
    })),
    objects: [
      { id: 'obj_00', kind: 'lamp', x: 50, y: 50, z: 0, rotationRad: 0, heightMode: 'terrain' },
      {
        id: 'obj_far',
        kind: 'vending',
        x: (chunksX - 1) * 200 + 50,
        y: (chunksY - 1) * 200 + 50,
        z: 0,
        rotationRad: 0,
        heightMode: 'terrain',
      },
    ],
  };
}

describe('OPFS v4 map storage & range chunk loading', () => {
  let memFs: InMemoryMapFsAdapter;

  beforeEach(() => {
    memFs = new InMemoryMapFsAdapter();
    setV4MapStorageAdapter(memFs);
  });

  afterEach(() => {
    resetV4MapStorageAdapter();
  });

  it('tar.gz を OPFS に解凍配置し、規定範囲のチャンクのみを OPFS からロードできること', async () => {
    const project = createGridProject('big_city', '大都市', 6, 6);
    const tarGz = packV4MapTarGz(project, 123456);

    const meta = await extractTarGzToOpfs('big_city', tarGz, 'cache');
    expect(meta.id).toBe('big_city');

    const readSpy = vi.spyOn(memFs, 'readFile');
    // 中心 (100, 100) = チャンク (0,0)、半径 200m (チャンク半径 1) -> (0,0),(1,0),(0,1),(1,1) の4チャンクのみロード
    const rangeResult = await loadV4ChunksInRangeFromOpfs('big_city', 100, 100, 200, 'cache');
    expect(rangeResult).not.toBeNull();
    expect(rangeResult?.chunks.map((c) => `${c.cx}_${c.cy}`).sort()).toEqual(['0_0', '0_1', '1_0', '1_1']);
    // 36チャンク全体ではなく meta.json + 4チャンク分のみ readFile されること
    const chunkReads = readSpy.mock.calls.filter((call) => call[0].includes('chunks/'));
    expect(chunkReads).toHaveLength(4);
  });

  it('複数のカスタムマップを OPFS に保存し、一覧表示・ロード・削除ができること', async () => {
    const p1 = createGridProject('custom_a', 'カスタムA', 2, 2);
    const p2 = createGridProject('custom_b', 'カスタムB', 3, 2);

    await saveProjectToOpfs(p1, 'custom');
    await saveProjectToOpfs(p2, 'custom');

    const list = await listOpfsMaps('custom');
    expect(list.map((m) => m.id).sort()).toEqual(['custom_a', 'custom_b']);
    expect(list.find((m) => m.id === 'custom_a')?.name).toBe('カスタムA');

    const loadedA = await loadFullProjectFromOpfs('custom_a', 'custom');
    expect(loadedA?.spec.name).toBe('カスタムA');
    expect(loadedA?.objects?.map((o) => o.id)).toContain('obj_far');

    await deleteOpfsMap('custom_a', 'custom');
    const listAfter = await listOpfsMaps('custom');
    expect(listAfter.map((m) => m.id)).toEqual(['custom_b']);
  });

  it('OPFS に保存されたマップを tar.gz としてパックし、別スコープへ展開できること', async () => {
    const p = createGridProject('share_map', '共有マップ', 2, 2);
    await saveProjectToOpfs(p, 'custom');

    const tarGz = await packOpfsMapAsTarGz('share_map', 'custom');
    expect(tarGz).not.toBeNull();
    if (!tarGz) return;

    const extractedMeta = await extractTarGzToOpfs('share_map', tarGz, 'cache');
    expect(extractedMeta.spec.name).toBe('共有マップ');

    const restored = await loadFullProjectFromOpfs('share_map', 'cache');
    expect(restored?.spec.chunksX).toBe(2);
    expect(restored?.objects).toHaveLength(2);
  });
});
