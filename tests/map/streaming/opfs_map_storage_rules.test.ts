import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { V4MapChunkData, V4MapMeta } from '../../../src/domain/map/v4ChunkArchive';
import * as storage from '../../../src/map/storage/opfsMapStorage';
import { packV4PartsTarGz, unpackV4MapTarGz } from '../../../src/map/storage/v4TarGz';
import { createTestMapProject } from '../../helpers/world/testMapProject';

/** ブラウザの保存領域のフォルダ（中身はファイルのバイト列か、下位のフォルダ） */
type Folder = Map<string, Uint8Array | Folder>;

/**
 * 後の処理が先に進める間を空ける（待たずに進む誤りを見つけるため、書き込みと削除を遅らせる）
 * @returns 次のタイマーで解決する Promise
 */
const delay = (): Promise<void> => new Promise((done) => setTimeout(done, 0));

/**
 * ブラウザの保存領域と同じ窓口を持つフォルダ
 * @param entries 中身
 * @param log 作成・削除の記録
 * @returns フォルダの窓口
 */
function folderHandle(entries: Folder, log: string[]): object {
  return {
    getDirectoryHandle: vi.fn(async (name: string, options: { create: boolean }) => {
      if (!entries.has(name)) {
        if (!options.create) throw new Error('NotFound');
        entries.set(name, new Map());
        log.push(`mkdir ${name}`);
      }
      const child = entries.get(name);
      if (!(child instanceof Map)) throw new Error('TypeMismatch');
      return folderHandle(child, log);
    }),
    getFileHandle: vi.fn(async (name: string, options: { create: boolean }) => {
      if (!entries.has(name)) {
        if (!options.create) throw new Error('NotFound');
        entries.set(name, new Uint8Array());
      }
      let pending = new Uint8Array();
      return {
        getFile: vi.fn(async () => ({
          arrayBuffer: vi.fn(async () => (entries.get(name) as Uint8Array).slice().buffer),
        })),
        createWritable: vi.fn(async () => ({
          write: vi.fn(async (data: Uint8Array) => {
            // 閉じる処理より長く掛かるようにして、待たずに閉じる誤りを見つける
            await delay();
            await delay();
            await delay();
            pending = data.slice();
          }),
          // 書き込みは閉じたときに確定する
          close: vi.fn(async () => {
            await delay();
            entries.set(name, pending);
          }),
        })),
      };
    }),
    removeEntry: vi.fn(async (name: string, options: { recursive: boolean }) => {
      if (!entries.has(name)) throw new Error('NotFound');
      if (!options.recursive) throw new Error('InvalidModification');
      await delay();
      entries.delete(name);
      log.push(`rm ${name}`);
    }),
    values: vi.fn(async function* () {
      for (const [name, entry] of entries) yield { name, kind: entry instanceof Map ? 'directory' : 'file' };
    }),
  };
}

/** 保存するファイルの例 */
const META_PATH = 'maps/a/meta.json';

/**
 * バイト列を作る
 * @param values 値
 * @returns バイト列
 */
const bytes = (...values: number[]): Uint8Array => new Uint8Array(values);

/**
 * ブラウザの保存領域がある環境で、保存処理を読み込み直す
 * @returns 保存処理の窓口・フォルダの中身・記録・フォルダの取得
 */
async function withBrowserStorage() {
  const root: Folder = new Map();
  const log: string[] = [];
  const getDirectory = vi.fn(async () => folderHandle(root, log));
  vi.stubGlobal('navigator', { storage: { getDirectory } });
  vi.resetModules();
  const { getV4MapStorageAdapter, deleteOpfsMap } = await import('../../../src/map/storage/opfsMapStorage');
  return { fs: getV4MapStorageAdapter(), deleteOpfsMap, root, log, getDirectory };
}

afterEach(() => {
  vi.unstubAllGlobals();
  storage.resetV4MapStorageAdapter();
});

describe('ブラウザの保存領域への読み書き', () => {
  it('途中のフォルダを作って書き、同じ内容を読み戻す', async () => {
    const { fs, log, getDirectory } = await withBrowserStorage();
    await fs.writeFile(META_PATH, bytes(1, 2, 3));
    expect(log).toEqual(['mkdir maps', 'mkdir a']);
    expect(await fs.readFile('/maps//a/meta.json')).toEqual(bytes(1, 2, 3));
    // 保存領域の入口は 1 度だけ取得する
    expect(getDirectory).toHaveBeenCalledTimes(1);
  });

  it('無いファイル・フォルダを読むと null を返し、フォルダもファイルも作らない', async () => {
    const { fs, root } = await withBrowserStorage();
    expect(await fs.readFile(META_PATH)).toBeNull();
    expect(await fs.readFile('')).toBeNull();
    expect(root.size).toBe(0);
    await fs.writeFile('maps/a.json', bytes(1));
    expect(await fs.readFile('maps/b.json')).toBeNull();
    expect([...(root.get('maps') as Folder).keys()]).toEqual(['a.json']);
  });

  it('ファイル名の無い所や、ファイルの下には書けない', async () => {
    const { fs } = await withBrowserStorage();
    await expect(fs.writeFile('/', bytes(1))).rejects.toThrow('Invalid OPFS file path: /');
    await fs.writeFile('maps', bytes(1));
    await expect(fs.writeFile('maps/a.json', bytes(1))).rejects.toThrow(
      'Failed to resolve OPFS directory for maps/a.json',
    );
  });

  it('直下のフォルダだけを名前順に並べる', async () => {
    const { fs } = await withBrowserStorage();
    for (const path of ['maps/b/x', 'maps/a/x', 'maps/file']) await fs.writeFile(path, bytes(1));
    expect(await fs.listSubDirs('maps')).toEqual(['a', 'b']);
    expect(await fs.listSubDirs('none')).toEqual([]);
  });

  it('フォルダを中身ごと消し、無いフォルダを消しても失敗しない', async () => {
    const { fs, root, log } = await withBrowserStorage();
    await fs.writeFile(META_PATH, bytes(1));
    log.length = 0;
    for (const path of ['maps/none', 'none/a', '', 'maps/a']) await fs.deleteDir(path);
    expect(log).toEqual(['rm a']);
    expect((root.get('maps') as Folder).size).toBe(0);
  });

  it('余分な区切りのあるパスでも、同じフォルダを読み書き・一覧・削除する', async () => {
    const { fs, root } = await withBrowserStorage();
    await fs.writeFile('/maps//a/meta.json', bytes(1));
    expect(await fs.readFile(META_PATH)).toEqual(bytes(1));
    expect(await fs.listSubDirs('/maps/')).toEqual(['a']);
    await fs.deleteDir('/maps//a/');
    expect((root.get('maps') as Folder).size).toBe(0);
  });

  it('無いフォルダの一覧では、フォルダを作らない', async () => {
    const { fs, root } = await withBrowserStorage();
    expect(await fs.listSubDirs('none/a')).toEqual([]);
    expect(root.size).toBe(0);
  });

  it('マップの削除は、消し終わるまで待つ', async () => {
    const { fs, deleteOpfsMap, root } = await withBrowserStorage();
    await fs.writeFile('maps_custom/m1/meta.json', bytes(1));
    await deleteOpfsMap('m1');
    expect((root.get('maps_custom') as Folder).size).toBe(0);
  });

  it('保存領域が途中で使えなくなったら、読み書きを失敗にする', async () => {
    const { fs } = await withBrowserStorage();
    vi.stubGlobal('navigator', {});
    await expect(fs.readFile('a')).rejects.toThrow('OPFS is not supported in this environment');
  });
});

describe('保存先の選び方', () => {
  it.each([
    ['navigator が無い', undefined],
    ['保存領域が無い', {}],
    ['フォルダを取得できない', { storage: {} }],
  ])('%s環境では、メモリに保存する', (_label, nav) => {
    vi.stubGlobal('navigator', nav);
    expect(storage.getV4MapStorageAdapter()).toBeInstanceOf(storage.InMemoryMapFsAdapter);
  });

  it('差し替えた保存先を優先し、解除すると元に戻す', () => {
    const adapter = new storage.InMemoryMapFsAdapter();
    const before = storage.getV4MapStorageAdapter();
    storage.setV4MapStorageAdapter(adapter);
    expect(storage.getV4MapStorageAdapter()).toBe(adapter);
    storage.resetV4MapStorageAdapter();
    expect(storage.getV4MapStorageAdapter()).toBe(before);
    expect(before).not.toBe(adapter);
  });
});

describe('メモリの保存先', () => {
  it('書いた後や読んだ後に元の配列を変えても、保存した内容は変わらない', async () => {
    const fs = new storage.InMemoryMapFsAdapter();
    const data = bytes(1, 2);
    await fs.writeFile('a', data);
    data[0] = 9;
    const read = (await fs.readFile('a')) as Uint8Array;
    read[1] = 9;
    expect(await fs.readFile('a')).toEqual(bytes(1, 2));
    expect(await fs.readFile('b')).toBeNull();
  });

  it.each(['maps', 'maps/'])('%s の直下のフォルダだけを並べ、そのフォルダだけを消す', async (dir) => {
    const fs = new storage.InMemoryMapFsAdapter();
    for (const path of ['maps/b/x', 'maps/b/y', 'maps/a/deep/x', 'maps/file', 'maps2/c/x']) {
      await fs.writeFile(path, bytes(1));
    }
    expect(await fs.listSubDirs(dir)).toEqual(['a', 'b']);
    await fs.deleteDir(dir);
    expect(await fs.listSubDirs(dir)).toEqual([]);
    expect(await fs.readFile('maps/file')).toBeNull();
    expect(await fs.readFile('maps2/c/x')).toEqual(bytes(1));
  });
});

describe('マップの保存と読み込み', () => {
  let fs: storage.InMemoryMapFsAdapter;

  beforeEach(() => {
    fs = new storage.InMemoryMapFsAdapter();
    storage.setV4MapStorageAdapter(fs);
  });

  /**
   * 5×4 チャンクのメタデータ
   * @param over 上書きする項目
   * @returns メタデータ
   */
  function metaOf(over: Partial<V4MapMeta> = {}): V4MapMeta {
    const { spec } = createTestMapProject({ chunksX: 5, chunksY: 4 });
    return { version: '4.0', id: 'orig', spec, nodes: [], edges: [], zoningAreas: [], ...over };
  }

  /** 5×4 チャンクの中身（行ごと） */
  const CHUNKS: V4MapChunkData[] = Array.from({ length: 20 }, (_, i) => ({
    cx: i % 5,
    cy: Math.floor(i / 5),
    terrainCells: [],
    tileRoles: {},
    objects: [],
  }));

  /**
   * チャンクの番号の一覧
   * @param chunks チャンク
   * @returns "x_y" の並び
   */
  const keysOf = (chunks: readonly V4MapChunkData[] | undefined) => chunks?.map((c) => `${c.cx}_${c.cy}`);

  it('配布ファイルを、指定した ID の配信用フォルダへ展開し、16 チャンクごとに進み具合を知らせる', async () => {
    const onProgress = vi.fn();
    const archive = packV4PartsTarGz(metaOf({ hash: 'own' }), CHUNKS);
    const meta = await storage.extractTarGzToOpfs('city', archive, undefined, onProgress, 'fallback');
    expect(meta).toMatchObject({ id: 'city', hash: 'own', spec: { id: 'city', chunksX: 5 } });
    expect(onProgress.mock.calls).toEqual([
      [16, 20],
      [20, 20],
    ]);
    expect(await storage.loadV4MetaFromOpfs('city')).toEqual(meta);
    expect(await storage.loadV4ChunkFromOpfs('city', 4, 3)).toEqual(CHUNKS[19]);
    expect(await fs.readFile('maps_cache/city/chunks/4_3.json')).not.toBeNull();
    expect(await storage.loadV4ChunkFromOpfs('city', 5, 3)).toBeNull();
  });

  it('配布ファイルにハッシュが無ければ指定のハッシュを付け、どちらも無ければ項目を作らない', async () => {
    const archive = packV4PartsTarGz(metaOf(), CHUNKS.slice(0, 1));
    expect((await storage.extractTarGzToOpfs('a', archive, 'cache', undefined, 'given')).hash).toBe('given');
    expect(await storage.extractTarGzToOpfs('a', archive)).not.toHaveProperty('hash');
  });

  it.each([
    // 1 チャンクは 200m。中心から半径までに掛かるチャンクだけを読む
    [500, 500, 100, ['2_2', '3_2', '2_3', '3_3']],
    [500, 300, 99, ['2_1']],
    [-50, 100, 60, ['0_0']],
    [990, 790, 50, ['4_3']],
    [2000, 2000, 50, []],
  ])('中心 (%i, %i)・半径 %im のチャンクを読む', async (x, y, radius, expected) => {
    await storage.extractTarGzToOpfs('city', packV4PartsTarGz(metaOf(), CHUNKS));
    const loaded = await storage.loadV4ChunksInRangeFromOpfs('city', x, y, radius);
    expect(loaded?.meta.id).toBe('city');
    expect(keysOf(loaded?.chunks)).toEqual(expected);
  });

  it('保存していないマップは、どの読み方でも null になる', async () => {
    expect(await storage.loadV4ChunksInRangeFromOpfs('none', 0, 0, 100)).toBeNull();
    expect(await storage.loadFullProjectFromOpfs('none')).toBeNull();
    expect(await storage.packOpfsMapAsTarGz('none')).toBeNull();
    expect(await storage.hasOpfsMap('none')).toBe(false);
  });

  it('配布用にまとめるときは、編集して保存したマップを配信用より優先する', async () => {
    const [mine, cached] = [CHUNKS.slice(0, 2), CHUNKS.slice(2, 5)];
    await storage.extractTarGzToOpfs('city', packV4PartsTarGz(metaOf(), cached), 'cache');
    /**
     * まとめたファイルに入っているチャンク
     * @param scope 参照先
     * @returns チャンクの番号
     */
    const packed = async (scope?: storage.OpfsMapScope) => {
      const archive = await storage.packOpfsMapAsTarGz('city', scope);
      return archive && keysOf(unpackV4MapTarGz(archive).chunks);
    };
    expect(await packed()).toEqual(['2_0', '3_0', '4_0']);
    expect(await packed('custom')).toBeNull();
    await storage.extractTarGzToOpfs('city', packV4PartsTarGz(metaOf(), mine), 'custom');
    expect(await packed()).toEqual(['0_0', '1_0']);
    expect(await packed('cache')).toEqual(['2_0', '3_0', '4_0']);
  });

  it('編集したマップは専用のフォルダへ保存し、指定が無ければそこを見る', async () => {
    const project = createTestMapProject({ chunksX: 1, chunksY: 1 });
    const { id } = await storage.saveProjectToOpfs(project);
    expect(await fs.listSubDirs('maps_custom')).toEqual([id]);
    expect(await fs.listSubDirs('maps_cache')).toEqual([]);
    expect(await storage.hasOpfsMap(id)).toBe(true);
    expect((await storage.loadFullProjectFromOpfs(id))?.spec).toEqual(project.spec);
    await storage.deleteOpfsMap(id);
    expect(await storage.hasOpfsMap(id)).toBe(false);
  });

  it('一覧は更新の新しい順に並べ、読めないフォルダを除く', async () => {
    const { spec } = metaOf();
    for (const [id, updatedAt] of [
      ['a', undefined],
      ['b', 5],
      ['c', 9],
    ] as const) {
      await storage.extractTarGzToOpfs(id, packV4PartsTarGz(metaOf({ updatedAt }), []), 'custom');
    }
    await fs.writeFile('maps_custom/broken/other.json', bytes(1));
    const list = await storage.listOpfsMaps();
    expect(list.map((m) => [m.id, m.updatedAt])).toEqual([
      ['c', 9],
      ['b', 5],
      ['a', 0],
    ]);
    expect(list[0]).toEqual({
      id: 'c',
      name: spec.name,
      description: spec.description,
      chunksX: 5,
      chunksY: 4,
      seed: spec.seed,
      hasCircularTrain: false,
      updatedAt: 9,
      scope: 'custom',
    });
    expect(await storage.listOpfsMaps('cache')).toEqual([]);
  });
});
