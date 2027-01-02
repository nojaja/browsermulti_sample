import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  listVehicleVariantTextures,
  SpriteStackAssets,
  type SpriteStackAtlasMeta,
} from '../../../../src/game-app/engine/sprite/SpriteStackAssets';

const BASE = 'characters/player';
const INVALID_JSON = 'invalid-json';
/** ビルド時に埋め込まれる画像の版 */
const ASSET_VERSION = 'abc123';
/** 画像 URL に付く版のクエリ */
const VERSION_QUERY = `?v=${ASSET_VERSION}`;
/** アトラスメタ取得時の fetch 引数（ブラウザキャッシュを使わず再検証する） */
const META_FETCH_ARGS = ['./assets/assets_atlas_meta.json', { cache: 'no-cache' }] as const;
const atlas: SpriteStackAtlasMeta = {
  palette: 'test',
  projection: 'orthographic',
  squashWorld: 1,
  squashUiBake: 1,
  assets: Object.fromEntries(
    [
      'vehicles/sedan',
      BASE,
      'characters/walk_2',
      'characters/weapon_fist',
      'characters/weapon_fist_w1',
      'characters/weapon_pistol',
    ].map((key) => [
      key,
      {
        path: `assets/${key}.png`,
        category: key.startsWith('vehicles/') ? 'vehicle' : 'character',
        sliceW: 13,
        sliceH: 17,
        sliceCount: 8,
      },
    ]),
  ),
};

/**
 * テクスチャの画像リクエストをテストから完了させる。
 * @param metadata 読み込ませるアトラスのメタデータ
 * @returns 保留中の画像リクエストとメタデータの取得モック
 */
function installAtlas(metadata = atlas) {
  vi.stubGlobal('__SPRITE_ASSET_VERSION__', ASSET_VERSION);
  const requests: AtlasImage[] = [];
  /** 手動で完了・失敗を通知できる画像 */
  class AtlasImage {
    onload?: () => void;
    onerror?: () => void;
    url = '';

    /** @param url リクエストする相対 URL */
    set src(url: string) {
      this.url = url;
      requests.push(this);
    }
  }
  vi.stubGlobal('window', {});
  vi.stubGlobal('Image', AtlasImage);
  const fetch = vi.fn().mockResolvedValue({ ok: true, json: vi.fn().mockResolvedValue(metadata) });
  vi.stubGlobal('fetch', fetch);
  return { requests, fetch };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('スプライトアトラスの読み込み', () => {
  it('車両カテゴリかつ vehicles/ 配下のアセットだけに黒焦げ差分を追加する', () => {
    const sedan = atlas.assets['vehicles/sedan'];
    expect(
      listVehicleVariantTextures({
        'vehicles/sedan': sedan,
        'items/parked_sedan': sedan,
        'vehicles/decoration': atlas.assets[BASE],
      }),
    ).toEqual([{ key: 'vehicles/sedan_burned', url: './assets/vehicles/sedan_burned_slices.png' }]);
  });

  it('並行する呼び出しをまとめ、最大6件ずつ画像を取得してから準備完了にする', async () => {
    vi.useFakeTimers();
    const { requests, fetch } = installAtlas();
    const assets = new SpriteStackAssets();
    const loading = assets.loadAll();
    const onLoaded = vi.fn();
    void loading.then(onLoaded);
    expect(assets.loadAll()).toBe(loading);
    await vi.advanceTimersByTimeAsync(0);
    expect(requests).toHaveLength(6);
    expect(fetch).toHaveBeenCalledExactlyOnceWith(...META_FETCH_ARGS);
    expect(assets.ready).toBe(false);
    expect(assets.getMeta(BASE)).toEqual(atlas.assets[BASE]);
    expect(assets.getTexture(BASE)).toBeUndefined();
    expect(requests.map((image) => image.url)).toEqual(
      Object.values(atlas.assets).map((entry) => `./${entry.path}${VERSION_QUERY}`),
    );

    requests[0].onload?.();
    await vi.advanceTimersByTimeAsync(0);
    expect(requests).toHaveLength(7);
    expect(requests[6].url).toBe(`./assets/vehicles/sedan_burned_slices.png${VERSION_QUERY}`);
    requests[1].onload?.();
    await vi.advanceTimersByTimeAsync(0);
    expect(requests).toHaveLength(8);
    expect(requests[7].url).toBe(`./assets/vfx/combat_vfx_atlas.png${VERSION_QUERY}`);
    for (const image of requests.slice(2, 7)) image.onload?.();
    await vi.advanceTimersByTimeAsync(0);
    expect(assets.ready).toBe(false);
    expect(onLoaded).not.toHaveBeenCalled();
    requests[7].onload?.();
    await vi.advanceTimersByTimeAsync(0);

    expect(onLoaded).toHaveBeenCalledTimes(1);
    expect(assets.ready).toBe(true);
    expect(assets.loadAll()).toBe(loading);
    expect(assets.getTexture('vehicles/sedan_burned')?.image).toBe(requests[6]);
    expect(assets.getTexture('vfx/combat_vfx_atlas')?.image).toBe(requests[7]);
    expect(assets.getTexture(BASE)).toMatchObject({
      image: requests[1],
      magFilter: THREE.NearestFilter,
      minFilter: THREE.NearestFilter,
      generateMipmaps: false,
      colorSpace: THREE.SRGBColorSpace,
      version: 1,
    });
  });

  it('失敗した画像だけ150 ms後に1回再試行し、再失敗したものは欠落扱いで完了する', async () => {
    vi.useFakeTimers();
    const { requests } = installAtlas();
    const assets = new SpriteStackAssets();
    const loading = assets.loadAll();
    const onLoaded = vi.fn();
    void loading.then(onLoaded);
    await vi.advanceTimersByTimeAsync(0);
    const failed = requests.slice(0, 2);
    for (const image of failed) image.onerror?.();
    for (const image of requests.slice(2)) image.onload?.();
    await vi.advanceTimersByTimeAsync(149);
    expect(requests).toHaveLength(8);
    expect(assets.ready).toBe(false);
    for (const image of requests.slice(6)) image.onload?.();
    await vi.advanceTimersByTimeAsync(1);
    expect(requests.slice(8).map((image) => image.url)).toEqual(failed.map((image) => image.url));
    requests[8].onload?.();
    requests[9].onerror?.();
    await vi.advanceTimersByTimeAsync(500);
    expect(requests).toHaveLength(10);
    expect(onLoaded).toHaveBeenCalledTimes(1);
    expect(assets.ready).toBe(true);
    expect(assets.getTexture('vehicles/sedan')?.image).toBe(requests[8]);
    expect(assets.getTexture(BASE)).toBeUndefined();
  });

  it('試合をまたいで使うと、読めなかった画像だけを次の呼び出しで読み直す', async () => {
    vi.useFakeTimers();
    const { requests } = installAtlas();
    vi.stubGlobal('__SPRITE_ASSET_VERSION__', undefined);
    const assets = new SpriteStackAssets();
    const first = assets.loadAll();
    await vi.advanceTimersByTimeAsync(0);
    const broken = requests[1].url;
    // 版が埋め込まれていなければクエリを付けない
    expect(broken).toBe(`./assets/${BASE}.png`);
    requests[1].onerror?.();
    for (const image of requests.filter((i) => i.url !== broken)) image.onload?.();
    await vi.advanceTimersByTimeAsync(0);
    for (const image of requests.slice(6)) image.onload?.();
    await vi.advanceTimersByTimeAsync(150);
    requests.at(-1)?.onerror?.();
    await first;
    expect(assets.getTexture(BASE)).toBeUndefined();

    requests.length = 0;
    const second = assets.loadAll();
    expect(second).not.toBe(first);
    await vi.advanceTimersByTimeAsync(0);
    expect(requests.map((image) => image.url)).toEqual([broken]);
    requests[0].onload?.();
    await second;
    expect(assets.getTexture(BASE)?.image).toBe(requests[0]);
    expect(assets.loadAll()).toBe(second);
  });

  it('GPU 側を手放しても、読み込んだ画像と合成済みの絵は同じものを使い回す', async () => {
    vi.useFakeTimers();
    const { requests } = installAtlas();
    const assets = new SpriteStackAssets();
    const loading = assets.loadAll();
    for (let batch = 0; batch < 2; batch++) {
      await vi.advanceTimersByTimeAsync(0);
      for (const image of requests.slice(batch * 6)) image.onload?.();
    }
    await loading;
    const context = { clearRect: vi.fn(), drawImage: vi.fn() };
    const createElement = vi.fn().mockReturnValue({ getContext: vi.fn().mockReturnValue(context) });
    vi.stubGlobal('document', { createElement });
    const base = assets.getTexture(BASE)!;
    const walking = assets.getComposedCharacterTexture(BASE, 2, 'fist')!;
    const onDispose = vi.fn();
    for (const tex of [base, walking]) tex.addEventListener('dispose', onDispose);

    assets.releaseGpu();

    expect(onDispose).toHaveBeenCalledTimes(2);
    expect(assets.getTexture(BASE)).toBe(base);
    expect(assets.getComposedCharacterTexture(BASE, 2, 'fist')).toBe(walking);
    expect(createElement).toHaveBeenCalledTimes(1);
  });

  it.each(['http-error', INVALID_JSON, 'offline'])(
    'メタデータを読めない場合は未準備のまま継続する (%s)',
    async (failure) => {
      vi.useFakeTimers();
      const { requests, fetch } = installAtlas();
      const json = vi.fn().mockResolvedValue(atlas);
      if (failure === 'http-error') fetch.mockResolvedValue({ ok: false, json });
      if (failure === INVALID_JSON)
        fetch.mockResolvedValue({ ok: true, json: json.mockRejectedValue(new SyntaxError()) });
      if (failure === 'offline') fetch.mockRejectedValue(new TypeError());
      const assets = new SpriteStackAssets();
      const onLoaded = vi.fn();
      void assets.loadAll().then(onLoaded);
      await vi.advanceTimersByTimeAsync(0);
      expect(json).toHaveBeenCalledTimes(failure === INVALID_JSON ? 1 : 0);
      expect(onLoaded).toHaveBeenCalledTimes(1);
      expect(assets.ready).toBe(false);
      expect(requests).toEqual([]);
      expect(assets.getMeta(BASE)).toBeUndefined();
      // 次の試合では読み直す
      void assets.loadAll();
      expect(fetch).toHaveBeenCalledTimes(2);
    },
  );

  it.each(['window', 'fetch'])('%s が利用可能になったときに読み込みを開始できる', async (missingGlobal) => {
    vi.useFakeTimers();
    const { fetch } = installAtlas();
    fetch.mockResolvedValue({ ok: false });
    vi.stubGlobal(missingGlobal, undefined);
    const assets = new SpriteStackAssets();
    const skipped = vi.fn();
    void assets.loadAll().then(skipped);
    await vi.advanceTimersByTimeAsync(0);
    expect(fetch).not.toHaveBeenCalled();
    expect(skipped).toHaveBeenCalledTimes(1);

    vi.stubGlobal(missingGlobal, missingGlobal === 'window' ? {} : fetch);
    const loaded = vi.fn();
    void assets.loadAll().then(loaded);
    await vi.advanceTimersByTimeAsync(0);
    expect(fetch).toHaveBeenCalledExactlyOnceWith(...META_FETCH_ARGS);
    expect(loaded).toHaveBeenCalledTimes(1);
  });

  it('歩行脚部と装備を正しいスライス位置に合成し、組み合わせごとにキャッシュする', async () => {
    vi.useFakeTimers();
    const { requests } = installAtlas({
      ...atlas,
      assets: {
        ...atlas.assets,
        'characters/walk_0': { ...atlas.assets[BASE], path: 'assets/characters/walk_0.png' },
        'characters/weapon_fist_w0': { ...atlas.assets[BASE], path: 'assets/characters/weapon_fist_w0.png' },
      },
    });
    const assets = new SpriteStackAssets();
    const onLoaded = vi.fn();
    void assets.loadAll().then(onLoaded);
    for (let batch = 0; batch < 2; batch++) {
      await vi.advanceTimersByTimeAsync(0);
      for (const image of requests.slice(batch * 6)) image.onload?.();
    }
    await vi.advanceTimersByTimeAsync(0);
    expect(onLoaded).toHaveBeenCalledTimes(1);
    expect(assets.getComposedCharacterTexture(BASE, 0, 'fist')).toBe(assets.getTexture(BASE));
    expect(assets.getComposedCharacterTexture('characters/missing', 0, 'fist')).toBeUndefined();

    const context = { clearRect: vi.fn(), drawImage: vi.fn(), imageSmoothingEnabled: true };
    const canvas = { width: 0, height: 0, getContext: vi.fn().mockReturnValue(null) };
    const createElement = vi.fn().mockReturnValue(canvas);
    vi.stubGlobal('document', { createElement });
    expect(assets.getComposedCharacterTexture(BASE, 2, 'fist')).toBe(assets.getTexture(BASE));
    canvas.getContext.mockReturnValue(context);
    const walking = assets.getComposedCharacterTexture(BASE, 2, 'fist');
    expect(walking).toBeInstanceOf(THREE.CanvasTexture);
    expect(walking).toMatchObject({
      image: canvas,
      magFilter: THREE.NearestFilter,
      minFilter: THREE.NearestFilter,
      generateMipmaps: false,
      colorSpace: THREE.SRGBColorSpace,
      version: 2,
    });
    expect(canvas).toMatchObject({ width: 104, height: 17 });
    expect(createElement).toHaveBeenLastCalledWith('canvas');
    expect(canvas.getContext).toHaveBeenLastCalledWith('2d');
    expect(context.imageSmoothingEnabled).toBe(false);
    expect(context.clearRect).toHaveBeenCalledExactlyOnceWith(0, 0, 52, 17);
    expect(context.drawImage.mock.calls).toEqual([
      [requests[1], 0, 0],
      [requests[2], 0, 0],
      [requests[3], 52, 0],
    ]);
    expect(assets.getComposedCharacterTexture(BASE, 2, 'fist')).toBe(walking);
    expect(context.drawImage).toHaveBeenCalledTimes(3);

    for (const [frame, weapon, part] of [
      [1, 'fist', 4],
      [1, 'pistol', 5],
      [0, 'fist', 3],
    ] as const) {
      context.drawImage.mockClear();
      expect(assets.getComposedCharacterTexture(BASE, frame, weapon)).not.toBe(walking);
      expect(context.drawImage.mock.calls).toEqual([
        [requests[1], 0, 0],
        [requests[part], 52, 0],
      ]);
    }
    expect(context.clearRect).toHaveBeenCalledTimes(1);
  });

  it('20層キャラクター素体では歩行脚部の実層数(9層)と胴体開始層(10層目)で合成する', async () => {
    vi.useFakeTimers();
    const tallAtlas: SpriteStackAtlasMeta = {
      ...atlas,
      assets: {
        [BASE]: { path: `assets/${BASE}.png`, category: 'character', sliceW: 16, sliceH: 16, sliceCount: 20 },
        'characters/walk_1': {
          path: 'assets/characters/walk_1.png',
          category: 'character',
          sliceW: 16,
          sliceH: 16,
          sliceCount: 9,
        },
        'characters/weapon_pistol': {
          path: 'assets/characters/weapon_pistol.png',
          category: 'character',
          sliceW: 16,
          sliceH: 16,
          sliceCount: 5,
        },
      },
    };
    const { requests } = installAtlas(tallAtlas);
    const assets = new SpriteStackAssets();
    const loading = assets.loadAll();
    await vi.advanceTimersByTimeAsync(0);
    for (const image of requests) image.onload?.();
    await loading;

    const context = { clearRect: vi.fn(), drawImage: vi.fn(), imageSmoothingEnabled: true };
    const canvas = { width: 0, height: 0, getContext: vi.fn().mockReturnValue(context) };
    vi.stubGlobal('document', { createElement: vi.fn().mockReturnValue(canvas) });

    assets.getComposedCharacterTexture(BASE, 1, 'pistol');
    expect(canvas).toMatchObject({ width: 320, height: 16 });
    expect(context.clearRect).toHaveBeenCalledExactlyOnceWith(0, 0, 144, 16);
    expect(context.drawImage.mock.calls).toEqual([
      [requests[0], 0, 0],
      [requests[1], 0, 0],
      [requests[2], 160, 0],
    ]);
  });
});
