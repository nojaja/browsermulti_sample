import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CHUNK_METERS, type MapProject } from '../../../src/domain/schema/mapSchema';
import {
  extractTarGzToOpfs,
  InMemoryMapFsAdapter,
  resetV4MapStorageAdapter,
  setV4MapStorageAdapter,
} from '../../../src/map/storage/opfsMapStorage';
import { V4ChunkSceneStreamer, type V4ChunkStreamerOptions } from '../../../src/map/storage/v4ChunkStreamer';
import { packV4MapTarGz } from '../../../src/map/storage/v4TarGz';
import type { V3ChunkRenderEntry } from '../../../src/map/V3SceneBuilder';
import { buildPlazaTileRoles, createTestMapProject } from '../../helpers/world/testMapProject';

const MAP_ID = 'stream_order_test';
/** 読み込んだチャンクだけを、すぐ解放する半径 */
const RADII = { loadRadiusMeters: 50, unloadRadiusMeters: 150 };

/**
 * チャンクの中心
 * @param cx チャンク X
 * @param cy チャンク Y
 * @returns ワールド座標
 */
const centerOf = (cx: number, cy: number) => ({ x: (cx + 0.5) * CHUNK_METERS, y: (cy + 0.5) * CHUNK_METERS });

describe('チャンクの逐次読込の順序と後始末', () => {
  let fs: InMemoryMapFsAdapter;
  let group: THREE.Group;
  let reads: string[];
  /** 保存されていないことにするチャンク */
  let noData: string;
  /** チャンクの読み込みを止めておく約束（null なら止めない） */
  let gate: Promise<void> | null;

  /**
   * チャンクの読み込みを記録しながら、保存先から読む
   * @param read 元の読み込み
   * @param path ファイルのパス
   * @returns 内容
   */
  const readRecorded = async (read: InMemoryMapFsAdapter['readFile'], path: string) => {
    if (!path.includes('/chunks/')) return read(path);
    const chunk = path.replace(/^.*\/(\d+_\d+)\.json$/, '$1');
    reads.push(chunk);
    await gate;
    return chunk === noData ? null : read(path);
  };

  beforeEach(async () => {
    fs = new InMemoryMapFsAdapter();
    setV4MapStorageAdapter(fs);
    group = new THREE.Group();
    const project: MapProject = createTestMapProject({
      chunksX: 5,
      chunksY: 3,
      tileRoles: buildPlazaTileRoles(5, 3),
    });
    await extractTarGzToOpfs(MAP_ID, packV4MapTarGz(project), 'cache');
    reads = [];
    noData = '';
    gate = null;
    const read = fs.readFile.bind(fs);
    vi.spyOn(fs, 'readFile').mockImplementation((path) => readRecorded(read, path));
  });
  afterEach(() => {
    vi.restoreAllMocks();
    resetV4MapStorageAdapter();
  });

  /**
   * ストリーマーを作る
   * @param options 設定
   * @param mapId マップ
   * @returns ストリーマー
   */
  const create = (options: V4ChunkStreamerOptions = RADII, mapId = MAP_ID) =>
    new V4ChunkSceneStreamer(group, mapId, undefined, options);

  it('まとめて読み込んでいる途中で遠くへ離れて解放されたチャンクも、戻れば読み込み直す', async () => {
    const far = centerOf(4, 1);
    const home = centerOf(0, 0);
    let hasLeft = false;
    /**
     * (0,0) を置いた直後、残りのチャンクを読み込み終える前に遠くへ離れる
     * @param added 置いたチャンク
     */
    const leaveOnHome = (added: V3ChunkRenderEntry[]): void => {
      const [e] = added;
      if (e.cx !== 0 || e.cy !== 0 || hasLeft) return;
      hasLeft = true;
      streamer.update(far, 1);
      expect(streamer.getLoadedChunkKeys()).not.toContain('0,0');
    };
    const streamer = create({ loadRadiusMeters: 250, unloadRadiusMeters: 250, onChunksAdded: leaveOnHome });
    await streamer.initAt(far.x, far.y);
    streamer.update(home, 0);
    await streamer.waitForPendingLoads();
    expect(hasLeft).toBe(true);
    streamer.update(home, 2);
    await streamer.waitForPendingLoads();
    streamer.update(home, 3);
    await streamer.waitForPendingLoads();
    expect(streamer.getLoadedChunkKeys().sort()).toEqual(['0,0', '0,1', '1,0', '1,1']);
  });

  it('チャンクを作っている間に解放したチャンクが、一覧に戻らない', async () => {
    const streamer = create();
    const [home, far] = [centerOf(0, 0), centerOf(4, 0)];
    await streamer.initAt(home.x, home.y);
    const entries = group.userData.v3ChunkEntries as V3ChunkRenderEntry[];
    const [first] = entries;
    const released = vi.fn();
    first.group.traverse((o) => (o as THREE.Mesh).geometry?.addEventListener('dispose', released));
    streamer.update(far, 0);
    await streamer.waitForPendingLoads();
    expect(streamer.getLoadedChunkKeys()).toEqual(['4,0']);
    expect(first.group.parent).toBeNull();
    expect(released).toHaveBeenCalled();
    // 一覧の配列は作り直さない（追加中の処理が持つ配列と食い違わせない）
    expect(group.userData.v3ChunkEntries === entries).toBe(true);
  });

  it('範囲の端はちょうどの距離まで読み込み、解放は半径を超えてから。マップの外は読まない', async () => {
    const streamer = create({ loadRadiusMeters: CHUNK_METERS, unloadRadiusMeters: 2 * CHUNK_METERS });
    const at = centerOf(4, 2);
    await streamer.initAt(at.x, at.y);
    expect(reads.sort()).toEqual(['3_1', '3_2', '4_1', '4_2']);
    const moved = centerOf(2, 1);
    streamer.update(moved, 0);
    await streamer.waitForPendingLoads();
    expect(streamer.getLoadedChunkKeys().sort()).toContain('4,2');
    streamer.update({ x: moved.x - 1, y: moved.y }, 0);
    expect(streamer.getLoadedChunkKeys()).not.toContain('4,2');
    expect(streamer.getLoadedChunkKeys()).toContain('3,2');
    // 縦だけ離れたチャンクも解放する
    // （追加の範囲から外れていれば、残さない）
    const extraArea = { ...centerOf(0, 2), radius: 2.5 * CHUNK_METERS };
    streamer.update({ x: centerOf(3, 0).x, y: -CHUNK_METERS }, 0, { extraArea });
    expect(streamer.getLoadedChunkKeys()).not.toContain('3,2');
  });

  it('設定を省くと、380m まで読み込み、650m を超えたら解放する', async () => {
    const streamer = create({});
    await streamer.initAt(centerOf(0, 0).x, centerOf(0, 0).y);
    expect(reads.sort()).toEqual(['0_0', '0_1', '1_0', '1_1']);
    streamer.update({ x: 100 + 650, y: 100 }, 0);
    expect(streamer.getLoadedChunkKeys()).toContain('0,0');
    streamer.update({ x: 100 + 651, y: 100 }, 0);
    expect(streamer.getLoadedChunkKeys()).not.toContain('0,0');
  });

  it('範囲が重なっても同じチャンクは 1 度だけ読む。無いチャンクは読み飛ばす', async () => {
    const at = centerOf(1, 1);
    noData = '2_1';
    const streamer = create({ loadRadiusMeters: 200, unloadRadiusMeters: 900 });
    await streamer.initAt(at.x, at.y, { ...centerOf(2, 1), radius: 200 });
    expect(reads).toHaveLength(12);
    expect(new Set(reads).size).toBe(12);
    streamer.update(at, 0, { extraArea: { ...centerOf(2, 1), radius: 200 } });
    await streamer.waitForPendingLoads();
    expect(reads).toHaveLength(12);
    expect(streamer.getLoadedChunkKeys()).toHaveLength(11);
  });

  it('置いたチャンクは 1 つずつ知らせる', async () => {
    const added: string[][] = [];
    const onChunksAdded = vi.fn((list: V3ChunkRenderEntry[]) => {
      added.push(list.map((e) => `${e.cx},${e.cy}`));
    });
    const streamer = create({ loadRadiusMeters: 200, unloadRadiusMeters: 900, onChunksAdded });
    await streamer.initAt(centerOf(0, 0).x, centerOf(0, 0).y);
    expect(added).toEqual([]);
    streamer.update(centerOf(1, 0), 0);
    await streamer.waitForPendingLoads();
    expect(added).toEqual([['2,0'], ['2,1']]);
  });

  it('マップが無ければ何も置かず、読み込みも始めない', async () => {
    const streamer = create(RADII, 'missing');
    await streamer.initAt(100, 100);
    streamer.update({ x: 100, y: 100 }, 0);
    await streamer.waitForPendingLoads();
    expect([group.children.length, reads.length]).toEqual([0, 0]);
    expect(streamer.getLoadedChunkKeys()).toEqual([]);
  });

  it('初期化の途中で破棄したら、何も置かない', async () => {
    const streamer = create();
    const ready = streamer.initAt(100, 100);
    streamer.dispose();
    await ready;
    expect([group.children.length, reads.length]).toEqual([0, 0]);

    // チャンクを読んでいる間の破棄
    let release: () => void = vi.fn();
    gate = new Promise((resolve) => {
      release = resolve;
    });
    const late = create();
    const lateReady = late.initAt(100, 100);
    await vi.waitFor(() => expect(reads).toHaveLength(1));
    late.dispose();
    release();
    await lateReady;
    expect(group.children).toHaveLength(0);
  });

  it('破棄した後は、待っていた読み込みも知らせも続けない', async () => {
    const added: string[] = [];
    const streamer = create({
      loadRadiusMeters: 200,
      unloadRadiusMeters: 900,
      onChunksAdded: vi.fn(([e]: V3ChunkRenderEntry[]) => {
        added.push(`${e.cx},${e.cy}`);
        streamer.dispose();
      }),
    });
    await streamer.initAt(centerOf(0, 0).x, centerOf(0, 0).y);
    streamer.update(centerOf(1, 0), 0);
    streamer.update(centerOf(3, 0), 0);
    await streamer.waitForPendingLoads();
    expect(added).toEqual(['2,0']);
    expect(streamer.getLoadedChunkKeys()).not.toContain('2,1');
    const readCount = reads.length;
    streamer.update(centerOf(4, 2), 0);
    await streamer.waitForPendingLoads();
    expect(reads).toHaveLength(readCount);
  });

  it('読み込みに失敗しても、後の読み込みは続ける', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const streamer = create();
    await streamer.initAt(centerOf(0, 0).x, centerOf(0, 0).y);
    vi.mocked(fs.readFile).mockRejectedValueOnce(new Error('読めない'));
    streamer.update(centerOf(2, 0), 0);
    streamer.update(centerOf(4, 0), 0);
    await streamer.waitForPendingLoads();
    expect(streamer.getLoadedChunkKeys()).toEqual(['4,0']);
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining('チャンク'),
      expect.objectContaining({ message: '読めない' }),
    );
  });
});
