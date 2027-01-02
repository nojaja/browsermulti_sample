import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import type { MapProject } from '../../../src/domain/schema/mapSchema';
import { getCatalogMapHash, loadMapCatalog, MAPS, resetMapCatalogCache } from '../../../src/map/MapSpecs';
import {
  deleteOpfsMap,
  hasOpfsMap,
  InMemoryMapFsAdapter,
  loadV4MetaFromOpfs,
  packOpfsMapAsTarGz,
  resetV4MapStorageAdapter,
  saveProjectToOpfs,
  setV4MapStorageAdapter,
} from '../../../src/map/storage/opfsMapStorage';
import {
  getCachedV3MapProject,
  getV4MapOpfsScope,
  invalidateV3MapProjectCache,
  loadV3MapProject,
  loadV4MapProject,
  MapNotFoundError,
  registerV3MapProject,
  releaseOtherLoadedMaps,
} from '../../../src/map/V3RuntimeBridge';

/**
 * 1 チャンクの最小プロジェクト
 * @param id マップ ID
 * @param name 表示名（スコープの取り違えを見分ける）
 * @param chunksX 横方向のチャンク数
 * @returns MapProject
 */
function tinyProject(id: string, name: string, chunksX = 1): MapProject {
  return {
    version: '3.0',
    id,
    spec: { id, name, description: '', chunksX, chunksY: 1, seed: 7, hasCircularTrain: false, biomes: [] },
    nodes: [],
    edges: [],
    zoningAreas: [],
    terrainCells: [],
    objects: [],
  };
}

/**
 * 別の OPFS で作った tar.gz バイト列（配信ファイルの代わり）
 * @param id マップ ID
 * @param name 表示名
 * @param chunksX 横方向のチャンク数
 * @returns tar.gz バイト列
 */
async function makeTarGz(id: string, name: string, chunksX = 1): Promise<Uint8Array> {
  setV4MapStorageAdapter(new InMemoryMapFsAdapter());
  await saveProjectToOpfs(tinyProject(id, name, chunksX), 'custom');
  const bytes = await packOpfsMapAsTarGz(id, 'custom');
  if (!bytes) throw new Error('tar.gz の作成に失敗');
  return bytes;
}

/**
 * fetch を指定レスポンスに差し替え、呼び出しを記録するモックを返す
 * @param respond レスポンス生成
 * @returns fetch モック
 */
function stubFetch(respond: () => Response) {
  const mock = vi.fn(async (_url: string) => respond());
  vi.stubGlobal('fetch', mock);
  return mock;
}

/**
 * 進捗通知を記録する
 * @returns 記録配列と通知コールバック
 */
function progressLog() {
  const log: Array<[string, number | undefined]> = [];
  /**
   * 通知内容を記録する
   * @param text 状態テキスト
   * @param pct 進捗率
   */
  const onProgress = (text: string, pct?: number): void => {
    log.push([text, pct]);
  };
  return { log, onProgress };
}

describe('loadV4MapProject: メモリ → OPFS(custom/cache) → ネットワークの順に解決する', () => {
  beforeEach(() => {
    setV4MapStorageAdapter(new InMemoryMapFsAdapter());
    invalidateV3MapProjectCache();
  });

  afterEach(() => {
    resetV4MapStorageAdapter();
    invalidateV3MapProjectCache();
    vi.unstubAllGlobals();
  });

  it('メモリキャッシュがあれば OPFS もネットワークも見ずに返す', async () => {
    const fetchMock = stubFetch(() => new Response(null, { status: 500 }));
    const project = tinyProject('mem_map', 'memory');
    registerV3MapProject('mem_map', project);
    const { log, onProgress } = progressLog();
    await expect(loadV4MapProject('mem_map', { onProgress })).resolves.toBe(project);
    expect(log).toEqual([['マップデータをキャッシュから準備しました', 100]]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('custom スコープを優先して読み込み、スコープとメモリキャッシュを記録する', async () => {
    const fetchMock = stubFetch(() => new Response(null, { status: 500 }));
    await saveProjectToOpfs(tinyProject('opfs_map', 'custom版'), 'custom');
    await saveProjectToOpfs(tinyProject('opfs_map', 'cache版'), 'cache');
    const { log, onProgress } = progressLog();
    const loaded = await loadV4MapProject('opfs_map', { onProgress });
    expect(loaded.spec.name).toBe('custom版');
    expect(getV4MapOpfsScope('opfs_map')).toBe('custom');
    expect(getCachedV3MapProject('opfs_map')).toBe(loaded);
    expect(log).toEqual([
      ['OPFS のマップデータを確認しています...', 10],
      ['OPFS からマップデータを読み込みました', 100],
    ]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('custom が無ければ cache スコープを読み込む', async () => {
    stubFetch(() => new Response(null, { status: 500 }));
    await saveProjectToOpfs(tinyProject('cached_map', 'cache版'), 'cache');
    const loaded = await loadV4MapProject('cached_map');
    expect(loaded.spec.name).toBe('cache版');
    expect(getV4MapOpfsScope('cached_map')).toBe('cache');
    expect(getCachedV3MapProject('cached_map')).toBe(loaded);
  });

  it('forceReload はメモリと cache スコープを無視してネットワークから取り直し、進捗を順に通知する', async () => {
    const bytes = await makeTarGz('net_map', 'network版');
    setV4MapStorageAdapter(new InMemoryMapFsAdapter());
    await saveProjectToOpfs(tinyProject('net_map', '古いcache版'), 'cache');
    registerV3MapProject('net_map', tinyProject('net_map', 'memory'));
    const fetchMock = stubFetch(() => new Response(Uint8Array.from(bytes), { status: 200 }));
    const { log, onProgress } = progressLog();

    const loaded = await loadV4MapProject('net_map', { forceReload: true, onProgress });

    expect(fetchMock).toHaveBeenCalledWith('./maps/v4/net_map.tar.gz');
    expect(loaded.spec.name).toBe('network版');
    expect(getV4MapOpfsScope('net_map')).toBe('cache');
    expect(getCachedV3MapProject('net_map')).toBe(loaded);
    expect(log[0]).toEqual(['OPFS のマップデータを確認しています...', 10]);
    expect(log[1]).toEqual(['マップデータをダウンロードしています...', 20]);
    expect(log[2]).toEqual(['マップデータを OPFS へ展開しています...', 40]);
    expect(log.at(-2)).toEqual(['OPFS からマップデータを読み込んでいます...', 90]);
    expect(log.at(-1)).toEqual(['マップデータの読み込みが完了しました', 100]);
    const chunkSteps = log.slice(3, -2);
    expect(chunkSteps.at(-1)).toEqual(['マップデータを OPFS へ展開しています... (1/1 チャンク)', 85]);
  });

  it('404 時は onNotFound が返したバイト列を展開して読み込む', async () => {
    const bytes = await makeTarGz('p2p_map', 'P2P版');
    setV4MapStorageAdapter(new InMemoryMapFsAdapter());
    stubFetch(() => new Response(null, { status: 404 }));
    const onNotFound = vi.fn(async () => bytes);
    const loaded = await loadV3MapProject('p2p_map', { onNotFound });
    expect(onNotFound).toHaveBeenCalledWith('p2p_map');
    expect(loaded.spec.name).toBe('P2P版');
    expect(await hasOpfsMap('p2p_map', 'cache')).toBe(true);
  });

  it('404 以外の HTTP エラーはステータス付きの例外にする', async () => {
    stubFetch(() => new Response(null, { status: 503 }));
    await expect(loadV4MapProject('broken_map')).rejects.toThrow('Failed to load v4 map broken_map: HTTP 503');
  });

  it('fetch が無い環境ではマップ ID 付きの例外にする', async () => {
    vi.stubGlobal('fetch', undefined);
    await expect(loadV4MapProject('offline_map')).rejects.toThrow(
      'loadV4MapProject: fetch is unavailable for offline_map',
    );
  });
});

describe('V3 マップのメモリキャッシュ操作', () => {
  afterEach(() => {
    invalidateV3MapProjectCache();
    resetV4MapStorageAdapter();
  });

  it('ID 指定の無効化は該当マップだけを消し、省略時は全件を消す', async () => {
    setV4MapStorageAdapter(new InMemoryMapFsAdapter());
    await saveProjectToOpfs(tinyProject('scoped_a', 'a'), 'custom');
    await saveProjectToOpfs(tinyProject('scoped_b', 'b'), 'custom');
    await loadV4MapProject('scoped_a');
    await loadV4MapProject('scoped_b');

    invalidateV3MapProjectCache('scoped_a');
    expect(getV4MapOpfsScope('scoped_a')).toBe('cache');
    expect(getV4MapOpfsScope('scoped_b')).toBe('custom');
    expect(getCachedV3MapProject('scoped_b')?.spec.name).toBe('b');

    invalidateV3MapProjectCache();
    expect(getV4MapOpfsScope('scoped_b')).toBe('cache');
  });
});

describe('loadV4MapProject: 展開進捗・スコープ更新・応答の差異', () => {
  beforeEach(() => {
    setV4MapStorageAdapter(new InMemoryMapFsAdapter());
    invalidateV3MapProjectCache();
  });

  afterEach(() => {
    resetV4MapStorageAdapter();
    invalidateV3MapProjectCache();
    vi.unstubAllGlobals();
  });

  it('展開の進捗率は 40% から 85% までを書き込み済みチャンク数（16 件単位）で按分する', async () => {
    const bytes = await makeTarGz('many_chunks', 'many', 20);
    setV4MapStorageAdapter(new InMemoryMapFsAdapter());
    stubFetch(() => new Response(Uint8Array.from(bytes), { status: 200 }));
    const { log, onProgress } = progressLog();
    await loadV4MapProject('many_chunks', { onProgress });
    expect(log.filter(([text]) => text.includes('チャンク'))).toEqual([
      ['マップデータを OPFS へ展開しています... (16/20 チャンク)', 76],
      ['マップデータを OPFS へ展開しています... (20/20 チャンク)', 85],
    ]);
  });

  it('custom が消えた後の再読込はネットワークから取り直し、スコープを cache に戻す', async () => {
    const bytes = await makeTarGz('moved_map', 'network版');
    setV4MapStorageAdapter(new InMemoryMapFsAdapter());
    await saveProjectToOpfs(tinyProject('moved_map', 'custom版'), 'custom');
    await loadV4MapProject('moved_map');
    expect(getV4MapOpfsScope('moved_map')).toBe('custom');

    await deleteOpfsMap('moved_map', 'custom');
    stubFetch(() => new Response(Uint8Array.from(bytes), { status: 200 }));
    const reloaded = await loadV4MapProject('moved_map', { forceReload: true });
    expect(reloaded.spec.name).toBe('network版');
    expect(getV4MapOpfsScope('moved_map')).toBe('cache');
  });

  it('ヘッダーを持たない応答でも本文を読み込む', async () => {
    const bytes = await makeTarGz('bare_map', 'bare');
    setV4MapStorageAdapter(new InMemoryMapFsAdapter());
    const body = Uint8Array.from(bytes).buffer;
    /** @returns 本文のバイト列 */
    const arrayBuffer = async () => body;
    /** @returns headers を持たない最小の応答 */
    const bareResponse = async () => ({ status: 200, ok: true, arrayBuffer });
    vi.stubGlobal('fetch', vi.fn(bareResponse));
    await expect(loadV4MapProject('bare_map')).resolves.toMatchObject({ spec: { name: 'bare' } });
  });

  it('ID 指定・全件の無効化でメモリ上のプロジェクトも消える', () => {
    registerV3MapProject('mem_a', tinyProject('mem_a', 'a'));
    registerV3MapProject('mem_b', tinyProject('mem_b', 'b'));
    invalidateV3MapProjectCache('mem_a');
    expect(getCachedV3MapProject('mem_a')).toBeUndefined();
    expect(getCachedV3MapProject('mem_b')?.spec.name).toBe('b');
    invalidateV3MapProjectCache();
    expect(getCachedV3MapProject('mem_b')).toBeUndefined();
  });

  it('使うマップ以外をメモリから手放し、次に選ばれたら OPFS から読み直す', async () => {
    const fetchMock = stubFetch(() => new Response(null, { status: 500 }));
    await saveProjectToOpfs(tinyProject('play_a', 'a'), 'custom');
    await saveProjectToOpfs(tinyProject('play_b', 'b'), 'custom');
    const a = await loadV4MapProject('play_a');
    const b = await loadV4MapProject('play_b');
    registerV3MapProject('unsaved', tinyProject('unsaved', '保存していない版'));
    releaseOtherLoadedMaps('play_b');
    expect(getCachedV3MapProject('play_b')).toBe(b);
    expect(getCachedV3MapProject('play_a')).toBeUndefined();
    expect(getCachedV3MapProject('unsaved'), '読み直せないマップは残す').toBeDefined();
    expect(getV4MapOpfsScope('play_a')).toBe('custom');

    const again = await loadV4MapProject('play_a');
    expect(again).not.toBe(a);
    expect(again).toEqual(a);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('MapNotFoundError', () => {
  it('404 とマップ ID を保持し、識別できる名前とメッセージを持つ', () => {
    const error = new MapNotFoundError('lost_map');
    expect(error).toBeInstanceOf(Error);
    expect([error.name, error.message, error.status, error.mapId]).toEqual([
      'MapNotFoundError',
      'Map "lost_map" was not found (404)',
      404,
      'lost_map',
    ]);
  });
});

describe('loadV4MapProject: カタログハッシュによる OPFS キャッシュ自動更新', () => {
  beforeEach(() => {
    setV4MapStorageAdapter(new InMemoryMapFsAdapter());
    invalidateV3MapProjectCache();
    resetMapCatalogCache();
  });

  afterEach(() => {
    resetV4MapStorageAdapter();
    invalidateV3MapProjectCache();
    resetMapCatalogCache();
    vi.unstubAllGlobals();
  });

  it('cache スコープの hash が expectedHash と一致すれば再取得しない', async () => {
    const bytes = await makeTarGz('hash_same', 'v1');
    setV4MapStorageAdapter(new InMemoryMapFsAdapter());
    const fetchMock = stubFetch(() => new Response(Uint8Array.from(bytes), { status: 200 }));
    await loadV4MapProject('hash_same', { expectedHash: 'aaaa1111bbbb2222' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('./maps/v4/hash_same.tar.gz?v=aaaa1111bbbb2222');

    invalidateV3MapProjectCache('hash_same');
    const reloaded = await loadV4MapProject('hash_same', { expectedHash: 'aaaa1111bbbb2222' });
    expect(reloaded.spec.name).toBe('v1');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('cache スコープの hash が expectedHash と異なればネットワークから再取得して上書き更新する', async () => {
    const oldBytes = await makeTarGz('hash_update', '古い版');
    const newBytes = await makeTarGz('hash_update', '最新版');
    setV4MapStorageAdapter(new InMemoryMapFsAdapter());
    let callCount = 0;
    const fetchMock = stubFetch(() => {
      callCount += 1;
      const body = callCount === 1 ? oldBytes : newBytes;
      return new Response(Uint8Array.from(body), { status: 200 });
    });

    const first = await loadV4MapProject('hash_update', { expectedHash: 'hash_v1' });
    expect(first.spec.name).toBe('古い版');
    expect((await loadV4MetaFromOpfs('hash_update', 'cache'))?.hash).toBe('hash_v1');

    // メモリキャッシュに古い版が残っていても hash 不一致で自動更新される
    const second = await loadV4MapProject('hash_update', { expectedHash: 'hash_v2' });
    expect(second.spec.name).toBe('最新版');
    expect((await loadV4MetaFromOpfs('hash_update', 'cache'))?.hash).toBe('hash_v2');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenNthCalledWith(2, './maps/v4/hash_update.tar.gz?v=hash_v2');
  });

  it('cache スコープの meta.json に hash が無い旧キャッシュでも expectedHash があれば更新する', async () => {
    const newBytes = await makeTarGz('legacy_cache', '最新版');
    setV4MapStorageAdapter(new InMemoryMapFsAdapter());
    await saveProjectToOpfs(tinyProject('legacy_cache', '旧版'), 'cache');
    const fetchMock = stubFetch(() => new Response(Uint8Array.from(newBytes), { status: 200 }));

    const loaded = await loadV4MapProject('legacy_cache', { expectedHash: 'new_hash' });
    expect(loaded.spec.name).toBe('最新版');
    expect((await loadV4MetaFromOpfs('legacy_cache', 'cache'))?.hash).toBe('new_hash');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('custom スコープは expectedHash が変わってもローカル編集版を優先する', async () => {
    const fetchMock = stubFetch(() => new Response(null, { status: 500 }));
    await saveProjectToOpfs(tinyProject('custom_keep', 'ローカル編集版'), 'custom');
    const loaded = await loadV4MapProject('custom_keep', { expectedHash: 'dist_hash' });
    expect(loaded.spec.name).toBe('ローカル編集版');
    expect(getV4MapOpfsScope('custom_keep')).toBe('custom');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('custom を読み込み済みなら、期待ハッシュを渡しても読み直さず同じものを返す', async () => {
    stubFetch(() => new Response(null, { status: 500 }));
    await saveProjectToOpfs(tinyProject('custom_mem', 'ローカル編集版'), 'custom');
    const first = await loadV4MapProject('custom_mem');
    await expect(loadV4MapProject('custom_mem', { expectedHash: 'dist_hash' })).resolves.toBe(first);
  });

  it('ダウンロードした版も OPFS から読んだ版も、ハッシュが同じか指定が無ければメモリの同じものを返す', async () => {
    const bytes = await makeTarGz('hash_mem', 'v1');
    setV4MapStorageAdapter(new InMemoryMapFsAdapter());
    stubFetch(() => new Response(Uint8Array.from(bytes), { status: 200 }));
    const downloaded = await loadV4MapProject('hash_mem', { expectedHash: 'h1' });
    await expect(loadV4MapProject('hash_mem', { expectedHash: 'h1' })).resolves.toBe(downloaded);
    await expect(loadV4MapProject('hash_mem')).resolves.toBe(downloaded);

    invalidateV3MapProjectCache('hash_mem');
    const fromOpfs = await loadV4MapProject('hash_mem', { expectedHash: 'h1' });
    expect(fromOpfs).not.toBe(downloaded);
    await expect(loadV4MapProject('hash_mem', { expectedHash: 'h1' })).resolves.toBe(fromOpfs);
  });

  it('古い版を捨てた後の再取得に失敗したら、古い版をメモリに残さない', async () => {
    registerV3MapProject('stale_map', tinyProject('stale_map', '古い版'));
    stubFetch(() => new Response(null, { status: 503 }));
    await expect(loadV4MapProject('stale_map', { expectedHash: 'h2' })).rejects.toThrow('HTTP 503');
    expect(getCachedV3MapProject('stale_map')).toBeUndefined();
  });

  it('200 でも HTML が返ったら（SPA の代替ページ）見つからない扱いにする', async () => {
    stubFetch(() => new Response('<html></html>', { status: 200, headers: { 'content-type': 'text/html' } }));
    await expect(loadV4MapProject('html_map')).rejects.toBeInstanceOf(MapNotFoundError);
  });

  it('loadMapCatalog は no-cache で index.json を取得し、refresh で最新ハッシュへ更新する', async () => {
    // MAPS は同じワーカーの他のテストと共有しているため、差し替えた一覧を元へ戻す
    const builtin = [...MAPS];
    onTestFinished(() => {
      MAPS.splice(0, MAPS.length, ...builtin);
    });
    let version = 1;
    const fetchMock = vi.fn(async () => {
      const payload = [
        {
          id: 'shinjuku',
          name: '新宿',
          description: '',
          width: 100,
          height: 100,
          seed: 202,
          hasCircularTrain: false,
          hash: version === 1 ? 'h1' : 'h2',
          updatedAt: version === 1 ? 1000 : 2000,
        },
      ];
      return new Response(JSON.stringify(payload), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    await loadMapCatalog();
    expect(getCatalogMapHash('shinjuku')).toBe('h1');
    expect(fetchMock).toHaveBeenCalledWith('./maps/v4/index.json', { cache: 'no-cache' });

    version = 2;
    await loadMapCatalog({ refresh: true });
    expect(getCatalogMapHash('shinjuku')).toBe('h2');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
