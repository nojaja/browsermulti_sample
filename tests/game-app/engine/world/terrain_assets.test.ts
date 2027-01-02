import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TERRAIN_TEXTURE_KEYS, TerrainAssets } from '../../../../src/game-app/engine/world/TerrainAssets';

/**
 * 読み込み結果をテスト側から発火できる Image の代替。
 * 生成されたインスタンスを記録し、onload / onerror を任意のタイミングで呼び出せるようにする。
 */
class FakeImage {
  static readonly instances: FakeImage[] = [];
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  src = '';

  /** 生成したインスタンスを記録する。 */
  constructor() {
    FakeImage.instances.push(this);
  }
}

/**
 * window と Image をテスト用に差し替え、ブラウザ相当の読み込み環境を作る。
 * @param options 差し替える対象（省略時は両方）
 * @param options.window false なら window を差し替えない
 * @param options.image false なら Image を差し替えない
 */
function stubBrowser(options: { window?: boolean; image?: boolean } = {}): void {
  FakeImage.instances.length = 0;
  if (options.window !== false) vi.stubGlobal('window', {});
  if (options.image !== false) vi.stubGlobal('Image', FakeImage);
}

/**
 * 記録済みの FakeImage を src から取り出す。
 * @param key 地形テクスチャキー
 * @returns 該当キーを読み込んでいる FakeImage
 */
function imageFor(key: string): FakeImage {
  const img = FakeImage.instances.find((i) => i.src === `./assets/terrain/${key}.png`);
  if (!img) throw new Error(`image for ${key} was not requested`);
  return img;
}

/**
 * 保留中のマイクロタスクをすべて消化させる。
 * 解決されない Promise を await して待ち続けないよう、判定はマクロタスク境界で行う。
 * @returns 次のマクロタスクで解決する Promise
 */
function flushMacrotask(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/**
 * Promise がマクロタスク 1 回分のうちに確定したかを調べる。
 * 確定しない Promise を await して待ち続けない（テストを Timeout にせず失敗させる）ため。
 * @param promise 調べる Promise
 * @returns 解決なら 'resolved'、拒否なら 'rejected'、未確定なら 'pending'
 */
async function settleState(promise: Promise<unknown>): Promise<'resolved' | 'rejected' | 'pending'> {
  let state: 'resolved' | 'rejected' | 'pending' = 'pending';
  promise.then(
    () => {
      state = 'resolved';
    },
    () => {
      state = 'rejected';
    },
  );
  await flushMacrotask();
  return state;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('TerrainAssets 初期テクスチャ', () => {
  it('全キーに Nearest・ミップマップ無し・sRGB の空テクスチャを用意し、ground_base だけ繰り返し貼りにする', () => {
    const assets = new TerrainAssets(false);
    expect(assets.ready).toBe(false);
    for (const key of TERRAIN_TEXTURE_KEYS) {
      const tex = assets.getTexture(key);
      expect(tex, key).toBeInstanceOf(THREE.Texture);
      expect(tex?.magFilter, key).toBe(THREE.NearestFilter);
      expect(tex?.minFilter, key).toBe(THREE.NearestFilter);
      expect(tex?.generateMipmaps, key).toBe(false);
      expect(tex?.colorSpace, key).toBe(THREE.SRGBColorSpace);
      const wrap = key === 'ground_base' ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
      expect(tex?.wrapS, key).toBe(wrap);
      expect(tex?.wrapT, key).toBe(wrap);
    }
    expect(assets.getTexture('unknown_key')).toBeUndefined();
  });
});

describe('TerrainAssets 読み込み', () => {
  it('ブラウザ環境が無ければ画像を要求せず即座に解決し、ready は false のまま', async () => {
    const assets = new TerrainAssets(false);
    await expect(settleState(assets.loadAll())).resolves.toBe('resolved');
    expect(assets.ready).toBe(false);
  });

  it('Image だけあって window が無い環境では画像を要求しない', async () => {
    stubBrowser({ window: false });
    const assets = new TerrainAssets(false);
    await expect(settleState(assets.loadAll())).resolves.toBe('resolved');
    expect(FakeImage.instances).toHaveLength(0);
  });

  it('window だけあって Image が無い環境でも失敗せず解決する', async () => {
    stubBrowser({ image: false });
    const assets = new TerrainAssets(false);
    await expect(settleState(assets.loadAll())).resolves.toBe('resolved');
    expect(assets.ready).toBe(false);
  });

  it('autoLoad 既定では生成時に全キーの PNG を要求し、autoLoad=false では要求しない', () => {
    stubBrowser();
    const manual = new TerrainAssets(false);
    expect(FakeImage.instances).toHaveLength(0);
    const auto = new TerrainAssets();
    expect(FakeImage.instances.map((i) => i.src)).toEqual(TERRAIN_TEXTURE_KEYS.map((k) => `./assets/terrain/${k}.png`));
    expect(manual.loadAll()).not.toBe(auto.loadAll());
  });

  it('読み込み完了で画像をテクスチャへ設定して更新を要求し、全件完了後に ready になる', async () => {
    stubBrowser();
    const assets = new TerrainAssets(false);
    const promise = assets.loadAll();
    expect(assets.loadAll()).toBe(promise);
    expect(FakeImage.instances).toHaveLength(TERRAIN_TEXTURE_KEYS.length);

    const tex = assets.getTexture('road_asphalt');
    const versionBefore = tex?.version ?? 0;
    const img = imageFor('road_asphalt');
    img.onload?.();
    expect(tex?.image).toBe(img);
    expect(tex?.version).toBe(versionBefore + 1);
    expect(assets.ready).toBe(false);

    for (const key of TERRAIN_TEXTURE_KEYS) {
      if (key === 'road_asphalt') continue;
      const other = imageFor(key);
      if (key === 'ground_base') other.onerror?.();
      else other.onload?.();
    }
    await flushMacrotask();
    expect(assets.ready).toBe(true);
    await expect(promise).resolves.toBeUndefined();
    expect(assets.getTexture('ground_base')?.image).not.toBe(imageFor('ground_base'));
  });

  it('読み込みが終わらない画像があれば ready にならない', async () => {
    stubBrowser();
    const assets = new TerrainAssets(false);
    void assets.loadAll();
    for (const key of TERRAIN_TEXTURE_KEYS.slice(1)) imageFor(key).onload?.();
    await flushMacrotask();
    expect(assets.ready).toBe(false);
  });
});
