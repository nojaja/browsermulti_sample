import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { generateCityMap } from '../../src/map/MapData';
import {
  getCatalogMapHash,
  loadMapCatalog,
  type MapCatalogEntry,
  type MapId,
  MAPS,
  resetMapCatalogCache,
} from '../../src/map/MapSpecs';
import { BIOME_LIST, BIOME_NAMES, SIDEWALK_STYLE_CODE, SIDEWALK_WIDTH } from '../../src/map/MapTypes';
import { readTestMapProject } from '../helpers/map/testMaps';

/** 組み込み一覧（テストで差し替えた後に戻す） */
const BUILTIN = MAPS.map((m) => ({ ...m }));

/**
 * カタログの 1 件を作る
 * @param id マップ ID
 * @param hash 配布ハッシュ（型外の値も渡せる）
 * @returns カタログのエントリ
 */
function entry(id: string, hash?: unknown): MapCatalogEntry {
  return { ...BUILTIN[0], id: id as MapId, name: `名称 ${id}`, hash: hash as string | undefined };
}

/**
 * index.json の応答を固定する
 * @param body 応答本文
 * @param status HTTP ステータス
 * @returns fetch のモック
 */
function stubCatalog(body: unknown, status = 200) {
  const mock = vi.fn(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal('fetch', mock);
  return mock;
}

beforeEach(() => resetMapCatalogCache());

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  resetMapCatalogCache();
  MAPS.splice(0, MAPS.length, ...BUILTIN.map((m) => ({ ...m })));
});

describe('組み込みマップ一覧', () => {
  it('カタログ取得前にロビーへ出す名称・説明・寸法・乱数の種・環状線の有無を持つ', () => {
    expect(BUILTIN).toEqual([
      {
        id: 'shibuya',
        name: '渋谷スクランブル・アリーナ',
        description: '密集商業ビルと交差点での乱戦向き（1〜6人）',
        width: 96,
        height: 96,
        seed: 101,
        hasCircularTrain: false,
      },
      {
        id: 'shinjuku',
        name: '新宿西口・歌舞伎町エリア',
        description: '高層ビル街とネオン路地裏の二面性（2〜6人）',
        width: 112,
        height: 112,
        seed: 202,
        hasCircularTrain: false,
      },
      {
        id: 'tokyo',
        name: '東京・皇居外苑エリア',
        description: '広い大通りとお濠を巡る高速チェイス（2〜6人）',
        width: 128,
        height: 96,
        seed: 303,
        hasCircularTrain: false,
      },
      {
        id: 'yamanote_full',
        name: '山手線 全域マップ',
        description: '環状列車が走るフルスケール都市（4〜6人/探索）',
        width: 320,
        height: 560,
        seed: 404,
        hasCircularTrain: true,
      },
      {
        id: 'test_layers',
        name: 'テスト区画（坂・段差・3レイヤー検証）',
        description: '坂・段差・高架・幹線/生活道路・抜け道を凝縮した検証専用マップ',
        width: 96,
        height: 96,
        seed: 505,
        hasCircularTrain: true,
      },
      {
        id: 'tutorial',
        name: 'チュートリアル（基本操作コース）',
        description: '一本道で移動・ジャンプ・車・目的地・武器・回復を順に学ぶチュートリアル',
        width: 250,
        height: 100,
        seed: 707,
        hasCircularTrain: false,
      },
    ]);
  });
});

describe('loadMapCatalog', () => {
  it('取得した一覧で MAPS を丸ごと置き換え、有効なハッシュだけを登録する', async () => {
    stubCatalog([entry('a', 'hash-a'), entry('b', ''), entry('c', 12), entry('d')]);
    await expect(loadMapCatalog()).resolves.toBe(MAPS);
    expect(MAPS.map((m) => m.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(getCatalogMapHash('a')).toBe('hash-a');
    for (const id of ['b', 'c', 'd']) expect(getCatalogMapHash(id)).toBeUndefined();
  });

  it('同時・再度の呼び出しは同じ Promise を共有し、refresh とキャッシュ消去の後だけ取り直す', async () => {
    const mock = stubCatalog([entry('a', 'hash-a')]);
    const first = loadMapCatalog();
    expect(loadMapCatalog()).toBe(first);
    expect(loadMapCatalog({})).toBe(first);
    await first;
    expect(mock).toHaveBeenCalledTimes(1);
    await loadMapCatalog({ refresh: true });
    expect(mock).toHaveBeenCalledTimes(2);
    resetMapCatalogCache();
    expect(getCatalogMapHash('a')).toBeUndefined();
    await loadMapCatalog();
    expect(mock).toHaveBeenCalledTimes(3);
  });

  it('再取得で一覧から消えたマップのハッシュは残さない', async () => {
    stubCatalog([entry('a', 'hash-a')]);
    await loadMapCatalog();
    stubCatalog([entry('b', 'hash-b')]);
    await loadMapCatalog({ refresh: true });
    expect(getCatalogMapHash('a')).toBeUndefined();
    expect(getCatalogMapHash('b')).toBe('hash-b');
  });

  it.each([
    ['HTTP エラー', [entry('a', 'hash-a')], 404],
    ['空の一覧', [], 200],
    ['配列でない応答', { length: 1, 0: entry('a', 'hash-a') }, 200],
  ])('%s では組み込み一覧とハッシュを変えない', async (_label, body, status) => {
    stubCatalog([entry('keep', 'hash-keep')]);
    await loadMapCatalog();
    stubCatalog(body, status);
    await expect(loadMapCatalog({ refresh: true })).resolves.toBe(MAPS);
    expect(MAPS.map((m) => m.id)).toEqual(['keep']);
    expect(getCatalogMapHash('keep')).toBe('hash-keep');
    expect(getCatalogMapHash('a')).toBeUndefined();
  });

  it('通信が失敗しても一覧を返す', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    await expect(loadMapCatalog()).resolves.toBe(MAPS);
    expect(MAPS).toEqual(BUILTIN);
  });

  it('fetch が無い環境では取得を始めず、使えるようになったら取得する', async () => {
    vi.stubGlobal('fetch', undefined);
    await expect(loadMapCatalog()).resolves.toBe(MAPS);
    expect(MAPS).toEqual(BUILTIN);
    const mock = stubCatalog([entry('a')]);
    await loadMapCatalog();
    expect(mock).toHaveBeenCalledTimes(1);
  });
});

describe('マップ種別の対応表', () => {
  it('バイオーム進入時に出すエリア名を全バイオームに持つ', () => {
    expect(BIOME_LIST.map((id) => BIOME_NAMES[id])).toEqual([
      '皇居・日比谷エリア',
      '丸の内・大手町ビジネス街',
      '渋谷・原宿繁華街',
      '西新宿高層ビル街',
      '秋葉原・神田電気街',
      '本郷・文京山の手台地',
      '上野・御徒町下町',
      '芝浦・東京湾岸埠頭',
    ]);
  });

  it('歩道の幅とスタイル番号の対応が決まっている', () => {
    expect(Object.values(SIDEWALK_WIDTH)).toEqual([1, 2, 2, 1, 1]);
    expect(Object.values(SIDEWALK_STYLE_CODE)).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('generateCityMap の Node 同期読み込み', () => {
  const PUBLIC = './public/maps/v3/';
  const ASSETS = './assets/map/v3/';

  /**
   * node:fs / node:path を差し替えて、存在するファイルと読み込みを固定する
   * @param files 存在するファイルのパスと内容
   * @returns 読み込みの記録用モック
   */
  function stubNodeFs(files: Record<string, string>) {
    const readFileSync = vi.fn((p: string, _enc: string) => files[p]);
    const modules: Record<string, unknown> = {
      'node:fs': { existsSync: vi.fn((p: string) => p in files), readFileSync },
      'node:path': { resolve: vi.fn((...parts: string[]) => parts.join('/')) },
    };
    vi.stubGlobal('process', { ...process, getBuiltinModule: vi.fn((id: string) => modules[id]) });
    return { readFileSync, modules };
  }

  /**
   * 未登録のマップ ID で都市マップを作る
   * @param id マップ ID
   * @returns 都市マップ
   */
  const generate = (id: string) => generateCityMap(id as MapId);

  it('ビルド済みマップを優先して読み、2 回目は登録済みのマップを使う', () => {
    const json = JSON.stringify(readTestMapProject('shibuya'));
    const id = 'node_public_map';
    const { readFileSync } = stubNodeFs({ [`${PUBLIC}${id}.json`]: json, [`${ASSETS}${id}.json`]: '{}' });
    const map = generate(id);
    expect(map.id).toBe(id);
    expect(readFileSync.mock.calls).toEqual([[`${PUBLIC}${id}.json`, 'utf8']]);
    generate(id);
    expect(readFileSync).toHaveBeenCalledTimes(1);
  });

  it('ビルド済みが無ければ原本のマップを読む', () => {
    const id = 'node_assets_map';
    const { readFileSync } = stubNodeFs({ [`${ASSETS}${id}.json`]: JSON.stringify(readTestMapProject('shibuya')) });
    expect(generate(id).id).toBe(id);
    expect(readFileSync).toHaveBeenCalledWith(`${ASSETS}${id}.json`, 'utf8');
  });

  it('どこにも無いマップは、先に読み込む必要があることをエラーで伝える', () => {
    stubNodeFs({});
    expect(() => generate('missing_map')).toThrow(
      'v3 map "missing_map" is not loaded. Call loadV3MapProject("missing_map") before starting the match.',
    );
  });

  it.each(['node:fs', 'node:path'])('%s が使えない環境でも同じエラーになる', (name) => {
    const { modules } = stubNodeFs({});
    delete modules[name];
    expect(() => generate('missing_map')).toThrow('v3 map "missing_map" is not loaded.');
  });

  it.each([undefined, {}])('process が Node のものでない環境でも同じエラーになる', (proc) => {
    vi.stubGlobal('process', proc);
    expect(() => generate('missing_map')).toThrow('v3 map "missing_map" is not loaded.');
  });
});
