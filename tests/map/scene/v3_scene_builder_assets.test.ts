import { afterEach, describe, expect, it, vi } from 'vitest';
import type { V3StreamSceneCache } from '../../../src/map/V3SceneBuilder';
import { crossRoads } from '../../helpers/world/roadGraphWorld';
import { buildParkTileRoles, createTestMapProject } from '../../helpers/world/testMapProject';

/** 窓のマスクの無い建物アトラスのメタデータ */
const ATLAS_META = { atlasWidth: 128, atlasHeight: 64, modules: {} };

/** 差し替える夜の光のモジュール */
const NIGHT_GLOW_MODULE = '../../../src/map/lighting/NightGlowMesh';

/** 差し替える屋上レイヤーのモジュール */
const ROOFTOP_MODULE = '../../../src/map/buildings/RooftopLayer';

type SceneModule = typeof import('../../../src/map/V3SceneBuilder');
type ThreeModule = typeof import('three');

/**
 * モジュールを読み直し、テクスチャの読み込みを記録に差し替えた V3SceneBuilder を返す
 * @returns 読み直したモジュールと読み込んだパスの記録
 */
async function freshScene(): Promise<{ scene: SceneModule; THREE: ThreeModule; loaded: string[] }> {
  vi.resetModules();
  const THREE = await import('three');
  const loaded: string[] = [];
  vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation((url: string) => {
    loaded.push(url);
    return new THREE.Texture();
  });
  const scene = await import('../../../src/map/V3SceneBuilder');
  return { scene, THREE, loaded };
}

/**
 * 1 チャンクの公園で構築し、ストリーミングキャッシュの共有アセットを返す
 * @param scene V3SceneBuilder
 * @param THREE three
 * @returns 共有アセット
 */
async function buildAssets(scene: SceneModule, THREE: ThreeModule): Promise<V3StreamSceneCache['assets']> {
  const world = new THREE.Group();
  const project = createTestMapProject({ chunksX: 1, chunksY: 1, tileRoles: buildParkTileRoles(1, 1) });
  await scene.populateV3SceneGroup(world, project, { enableStreamCache: true });
  return (world.userData.v3StreamCache as V3StreamSceneCache).assets;
}

/**
 * fetch の応答を作る
 * @param ok 成功か
 * @param body JSON 本文
 * @returns fetch の偽物
 */
function fakeFetch(ok: boolean, body: unknown) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status: ok ? 200 : 500 }));
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.doUnmock(NIGHT_GLOW_MODULE);
  vi.doUnmock(ROOFTOP_MODULE);
  vi.resetModules();
});

describe('建物アトラス・テクスチャの読み込み', () => {
  it('メタデータを取得できればアトラスと窓のマスクを読み込み、2 回目以降は取得し直さない', async () => {
    const meta = { atlasWidth: 128, atlasHeight: 64, windowMask: 'mask.png', modules: {} };
    const fetchMock = fakeFetch(true, meta);
    vi.stubGlobal('fetch', fetchMock);
    const { scene, THREE, loaded } = await freshScene();
    const assets = await buildAssets(scene, THREE);
    expect(fetchMock).toHaveBeenCalledWith('./assets/buildings/building_atlas_meta.json');
    expect(assets.meta).toEqual(meta);
    expect(assets.tex).toBeInstanceOf(THREE.Texture);
    expect(assets.tex?.magFilter).toBe(THREE.NearestFilter);
    expect(assets.tex?.minFilter).toBe(THREE.NearestFilter);
    expect(assets.tex?.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(loaded).toEqual(['./assets/buildings/building_atlas.png', './assets/buildings/mask.png']);
    await buildAssets(scene, THREE);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('窓のマスクが無ければアトラスだけ、取得に失敗・例外ならアトラス無し', async () => {
    vi.stubGlobal('fetch', fakeFetch(true, ATLAS_META));
    let ctx = await freshScene();
    expect((await buildAssets(ctx.scene, ctx.THREE)).meta).toEqual(ATLAS_META);
    expect(ctx.loaded).toEqual(['./assets/buildings/building_atlas.png']);

    vi.stubGlobal('fetch', fakeFetch(false, ATLAS_META));
    ctx = await freshScene();
    expect(await buildAssets(ctx.scene, ctx.THREE)).toMatchObject({ meta: null, tex: null });

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('offline');
      }),
    );
    ctx = await freshScene();
    expect(await buildAssets(ctx.scene, ctx.THREE)).toMatchObject({ meta: null, tex: null });
  });

  it('ブラウザでは草・広場のテクスチャを 1 度だけ読み込み、広場は繰り返し貼る', async () => {
    vi.stubGlobal('fetch', fakeFetch(false, null));
    vi.stubGlobal('Image', class {});
    const { scene, THREE, loaded } = await freshScene();
    const assets = await buildAssets(scene, THREE);
    expect(assets.grassTex).toBeInstanceOf(THREE.Texture);
    expect(assets.plazaTex?.wrapS).toBe(THREE.RepeatWrapping);
    expect(assets.plazaTex?.wrapT).toBe(THREE.RepeatWrapping);
    expect(assets.plazaTex?.magFilter).toBe(THREE.NearestFilter);
    const again = await buildAssets(scene, THREE);
    expect(again.grassTex).toBe(assets.grassTex);
    expect(again.plazaTex).toBe(assets.plazaTex);
    expect(loaded.sort()).toEqual(['./assets/terrain/grass_shells.png', './assets/terrain/plaza_pavement.png']);
  });

  it('ブラウザ外では草・広場のテクスチャを持たない', async () => {
    vi.stubGlobal('fetch', fakeFetch(false, null));
    const { scene, THREE } = await freshScene();
    expect(await buildAssets(scene, THREE)).toMatchObject({ grassTex: null, plazaTex: null });
  });
});

describe('夜の光・航空障害灯の配線', () => {
  /**
   * 夜の光・航空障害灯を記録に差し替えて読み直す
   * @returns モジュールと記録
   */
  async function mockedLights() {
    vi.resetModules();
    const glow = vi.fn();
    const aviation = vi.fn();
    vi.doMock(NIGHT_GLOW_MODULE, () => ({ addNightGlow: glow }));
    vi.doMock(ROOFTOP_MODULE, async (importOriginal) => ({
      ...(await importOriginal<typeof import('../../../src/map/buildings/RooftopLayer')>()),
      addAviationLights: aviation,
    }));
    const THREE = await import('three');
    const scene = await import('../../../src/map/V3SceneBuilder');
    return { scene, THREE, glow, aviation };
  }

  const project = createTestMapProject({ chunksX: 1, chunksY: 1, ...crossRoads(false) });
  const rooftop = { triangleBudget: 10, parapets: false };

  it('指定が無ければどちらも置かない', async () => {
    const { scene, THREE, glow, aviation } = await mockedLights();
    scene.addSceneLights(new THREE.Group(), project, [], () => 0, {}, []);
    expect(glow).not.toHaveBeenCalled();
    expect(aviation).not.toHaveBeenCalled();
  });

  it('屋上設備があるときだけバイオームを引き、日除けの指定で店先の明かりの位置を切り替える', async () => {
    const { scene, THREE, glow, aviation } = await mockedLights();
    const world = new THREE.Group();
    const lights = [{ x: 1, y: 2 }] as unknown as Parameters<SceneModule['addSceneLights']>[5];
    scene.addSceneLights(
      world,
      project,
      [],
      () => 0,
      { rooftop: { ...rooftop, aviationLights: true, equipment: false }, nightLights: true },
      lights,
    );
    expect(aviation.mock.calls[0][2]).toBeNull();
    expect(glow.mock.calls[0][4]).toBeNull();
    expect(glow.mock.calls[0][5]).toMatchObject({ streetLights: lights, windowSpill: true });
    expect(glow.mock.calls[0][5].shopFront.underAwnings).toBe(false);
    expect(Array.isArray(glow.mock.calls[0][5].shopFront.awnings)).toBe(true);

    scene.addSceneLights(
      world,
      project,
      [],
      () => 0,
      { rooftop: { ...rooftop, aviationLights: true, equipment: true }, nightLights: true, streetDressing: true },
      [],
    );
    expect(aviation.mock.calls[1][2]).toBeTypeOf('function');
    expect(glow.mock.calls[1][4]).toBeTypeOf('function');
    expect(glow.mock.calls[1][5].shopFront.underAwnings).toBe(true);
  });
});
