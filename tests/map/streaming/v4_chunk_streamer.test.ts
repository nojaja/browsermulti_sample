import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MapProject } from '../../../src/domain/schema/mapSchema';
import {
  extractTarGzToOpfs,
  InMemoryMapFsAdapter,
  resetV4MapStorageAdapter,
  setV4MapStorageAdapter,
} from '../../../src/map/storage/opfsMapStorage';
import { V4ChunkSceneStreamer } from '../../../src/map/storage/v4ChunkStreamer';
import { packV4MapTarGz } from '../../../src/map/storage/v4TarGz';

/**
 * ストリーミング検証用の大規模グリッドプロジェクトを生成する
 * @param chunksX X チャンク数
 * @param chunksY Y チャンク数
 * @returns MapProject
 */
function createLargeProject(chunksX: number, chunksY: number): MapProject {
  const cellsCount = chunksX * 8 * chunksY * 8;
  return {
    version: '3.0',
    id: 'stream_test',
    spec: {
      id: 'stream_test',
      name: 'ストリーミングテスト',
      description: 'OPFS 規定範囲チャンクロード検証用',
      chunksX,
      chunksY,
      seed: 999,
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
    objects: [],
  };
}

describe('V4ChunkSceneStreamer (OPFS 規定範囲ロード & 動的アンロード)', () => {
  let memFs: InMemoryMapFsAdapter;

  beforeEach(() => {
    memFs = new InMemoryMapFsAdapter();
    setV4MapStorageAdapter(memFs);
  });

  afterEach(() => {
    resetV4MapStorageAdapter();
  });

  it('初期位置の規定範囲チャンクのみを OPFS からロードし、移動で新チャンクをロード・遠方チャンクをアンロードすること', async () => {
    const project = createLargeProject(6, 6);
    const tarGz = packV4MapTarGz(project);
    await extractTarGzToOpfs('stream_test', tarGz, 'cache');

    const readSpy = vi.spyOn(memFs, 'readFile');
    const worldGroup = new THREE.Group();
    const streamer = new V4ChunkSceneStreamer(worldGroup, 'stream_test', 'cache', {
      loadRadiusMeters: 250,
      unloadRadiusMeters: 500,
    });

    await streamer.initAt(100, 100);
    const initialKeys = streamer.getLoadedChunkKeys().sort();
    // 中心(100,100) チャンク(0,0) から半径250m -> (0,0),(1,0),(0,1),(1,1) のみロードされ、(5,5)等は読まれない
    expect(initialKeys).toContain('0,0');
    expect(initialKeys).not.toContain('5,5');
    expect(readSpy.mock.calls.some((c) => c[0].includes('chunks/5_5.json'))).toBe(false);

    // 遠方 (1100, 1100) = チャンク(5,5) へ移動
    streamer.update({ x: 1100, y: 1100 }, 1.0);
    await streamer.waitForPendingLoads();

    const movedKeys = streamer.getLoadedChunkKeys();
    expect(movedKeys).toContain('5,5');
    // 距離 1000m 超の (0,0) はアンロード半径(500m)を超えて破棄されていること
    expect(movedKeys).not.toContain('0,0');

    // 同じ位置で update() を繰り返し呼んでも OPFS から再ロードされないこと（無限ループ防止）
    const callsBefore = readSpy.mock.calls.length;
    streamer.update({ x: 1100, y: 1100 }, 1.1);
    streamer.update({ x: 1100, y: 1100 }, 1.2);
    await streamer.waitForPendingLoads();
    expect(readSpy.mock.calls).toHaveLength(callsBefore);
  });

  it('初期ロードも移動時と同じく、チャンク中心が読み込み半径に入るチャンクだけを OPFS から読む', async () => {
    const project = createLargeProject(6, 6);
    await extractTarGzToOpfs('stream_test', packV4MapTarGz(project), 'cache');
    const readSpy = vi.spyOn(memFs, 'readFile');
    const streamer = new V4ChunkSceneStreamer(new THREE.Group(), 'stream_test', 'cache', {
      loadRadiusMeters: 150,
      unloadRadiusMeters: 500,
    });
    // 中心 (100,100)。チャンク(1,0) の中心 (300,100) は 200m 先なので、範囲の正方形にかかっても読まない
    await streamer.initAt(100, 100);
    expect(streamer.getLoadedChunkKeys()).toEqual(['0,0']);
    const chunkReads = readSpy.mock.calls.filter((c) => c[0].includes('chunks/'));
    expect(chunkReads.map((c) => c[0])).toEqual(['maps_cache/stream_test/chunks/0_0.json']);
    streamer.update({ x: 100, y: 100 }, 0.1);
    await streamer.waitForPendingLoads();
    expect(readSpy.mock.calls.filter((c) => c[0].includes('chunks/'))).toHaveLength(1);
  });

  it('V3ChunkRenderEntry が生成されない空チャンクがあっても再ロードを無限に繰り返さないこと', async () => {
    const project = createLargeProject(4, 4);
    project.terrainCells = []; // 地形なし・エッジなし -> チャンクエントリが作られないケース
    project.edges = [];
    const tarGz = packV4MapTarGz(project);
    await extractTarGzToOpfs('empty_chunks_map', tarGz, 'cache');

    const readSpy = vi.spyOn(memFs, 'readFile');
    const worldGroup = new THREE.Group();
    const streamer = new V4ChunkSceneStreamer(worldGroup, 'empty_chunks_map', 'cache', {
      loadRadiusMeters: 250,
      unloadRadiusMeters: 500,
    });

    await streamer.initAt(100, 100);
    const callsAfterInit = readSpy.mock.calls.length;

    streamer.update({ x: 100, y: 100 }, 0.1);
    await streamer.waitForPendingLoads();
    streamer.update({ x: 100, y: 100 }, 0.2);
    await streamer.waitForPendingLoads();

    expect(readSpy.mock.calls).toHaveLength(callsAfterInit);
  });

  it('離れた範囲（寄りを始めるマップの中心）も読み込み、指定が無くなったら解放する', async () => {
    await extractTarGzToOpfs('stream_test', packV4MapTarGz(createLargeProject(6, 6)), 'cache');
    const group = new THREE.Group();
    const streamer = new V4ChunkSceneStreamer(group, 'stream_test', 'cache', {
      loadRadiusMeters: 50,
      unloadRadiusMeters: 150,
    });
    const extraArea = { x: 900, y: 900, radius: 50 };
    await streamer.initAt(100, 100, extraArea);
    expect(streamer.getLoadedChunkKeys().sort()).toEqual(['0,0', '4,4']);
    // 描くのは画面の中央の周りだけ
    const me = { x: 100, y: 100 };
    streamer.update(me, 0, { cullCenter: extraArea, extraArea });
    expect(streamer.getLoadedChunkKeys().sort()).toEqual(['0,0', '4,4']);
    const entries = group.userData.v3ChunkEntries as Array<{ cx: number; group: THREE.Group }>;
    expect(entries.filter((e) => e.group.visible).map((e) => e.cx)).toEqual([4]);
    streamer.update(me, 0.1);
    expect(streamer.getLoadedChunkKeys()).toEqual(['0,0']);
    // 復活の前に、もう一度読み込める
    streamer.update(me, 0.2, { cullCenter: me, extraArea });
    await streamer.waitForPendingLoads();
    expect(streamer.getLoadedChunkKeys().sort()).toEqual(['0,0', '4,4']);
    streamer.dispose();
  });
});
