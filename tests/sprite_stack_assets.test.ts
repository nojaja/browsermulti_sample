import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpriteStackAssets, type SpriteStackAtlasMeta } from '../src/engine/SpriteStackAssets';

const BASE = 'characters/player_sky';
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
 * @returns 保留中の画像リクエストとメタデータの取得モック
 */
function installAtlas() {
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
  const fetch = vi.fn().mockResolvedValue({ ok: true, json: vi.fn().mockResolvedValue(atlas) });
  vi.stubGlobal('fetch', fetch);
  return { requests, fetch };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('スプライトアトラスの読み込み', () => {
  it('並行する呼び出しをまとめ、最大6件ずつ画像を取得してから準備完了にする', async () => {
    const { requests, fetch } = installAtlas();
    const assets = new SpriteStackAssets();
    const loading = assets.loadAll();
    expect(assets.loadAll()).toBe(loading);
    await vi.waitFor(() => expect(requests).toHaveLength(6));
    expect(fetch).toHaveBeenCalledExactlyOnceWith('./assets/assets_atlas_meta.json');
    expect(assets.ready).toBe(false);
    expect(assets.getMeta(BASE)).toEqual(atlas.assets[BASE]);
    expect(assets.getTexture(BASE)).toBeUndefined();
    expect(requests.map((image) => image.url)).toEqual(Object.values(atlas.assets).map((entry) => `./${entry.path}`));

    requests[0].onload?.();
    await vi.waitFor(() => expect(requests).toHaveLength(7));
    expect(requests[6].url).toBe('./assets/vehicles/sedan_burned_slices.png');
    requests[1].onload?.();
    await vi.waitFor(() => expect(requests).toHaveLength(8));
    expect(requests[7].url).toBe('./assets/vfx/combat_vfx_atlas.png');
    for (const image of requests.slice(2, 7)) image.onload?.();
    expect(assets.ready).toBe(false);
    requests[7].onload?.();
    await loading;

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
    await loading;
    expect(assets.ready).toBe(true);
    expect(assets.getTexture('vehicles/sedan')?.image).toBe(requests[8]);
    expect(assets.getTexture(BASE)).toBeUndefined();
  });

  it.each(['http-error', 'invalid-json', 'offline', 'no-window', 'no-fetch'])(
    'メタデータを読めない場合は未準備のまま継続する (%s)',
    async (failure) => {
      const { requests, fetch } = installAtlas();
      if (failure === 'http-error') fetch.mockResolvedValue({ ok: false, json: vi.fn().mockResolvedValue(atlas) });
      if (failure === 'invalid-json')
        fetch.mockResolvedValue({ ok: true, json: vi.fn().mockRejectedValue(new SyntaxError()) });
      if (failure === 'offline') fetch.mockRejectedValue(new TypeError());
      if (failure === 'no-window') vi.stubGlobal('window', undefined);
      if (failure === 'no-fetch') vi.stubGlobal('fetch', undefined);
      const assets = new SpriteStackAssets();
      await assets.loadAll();
      expect(assets.ready).toBe(false);
      expect(requests).toEqual([]);
      expect(assets.getMeta(BASE)).toBeUndefined();
    },
  );

  it('歩行脚部と装備を正しいスライス位置に合成し、組み合わせごとにキャッシュする', async () => {
    vi.useFakeTimers();
    const { requests } = installAtlas();
    const assets = new SpriteStackAssets();
    const loading = assets.loadAll();
    for (let batch = 0; batch < 2; batch++) {
      await vi.advanceTimersByTimeAsync(0);
      for (const image of requests.slice(batch * 6)) image.onload?.();
    }
    await loading;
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
      [0, 'pistol', 5],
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
});
