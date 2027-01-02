import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PopulateV3SceneOptions } from '../../../src/map/V3SceneBuilder';
import { crossRoads } from '../../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../../helpers/world/testMapProject';

const DOMAIN_MODULE = '../../../src/domain/index';
const DRESSING_MODULE = '../../../src/domain/placement/streetDressing';
const FRONT_MODULE = '../../../src/domain/placement/streetFront';
const BORDER_MODULE = '../../../src/map/scene/WorldBorder';

/** 建物と十字路のある 2×2 チャンクのマップ */
const project = createTestMapProject({ chunksX: 2, chunksY: 2, ...crossRoads(false) });

/**
 * マップ全体の計算を、元の処理のまま呼び出しを記録する形に差し替えて読み直す
 * @returns モジュールと呼び出しの記録
 */
async function countedScene() {
  const domain = await vi.importActual<typeof import('../../../src/domain/index')>(DOMAIN_MODULE);
  const dressing = await vi.importActual<typeof import('../../../src/domain/placement/streetDressing')>(DRESSING_MODULE);
  const front = await vi.importActual<typeof import('../../../src/domain/placement/streetFront')>(FRONT_MODULE);
  const buildEnv = vi.fn(domain.buildProceduralEnvironment);
  const planDressing = vi.fn(dressing.planStreetDressing);
  const wholeFront = vi.fn(front.getProjectStreetFront);
  const borderWalls = vi.fn();
  vi.doMock(DOMAIN_MODULE, () => ({ ...domain, buildProceduralEnvironment: buildEnv }));
  vi.doMock(DRESSING_MODULE, () => ({ ...dressing, planStreetDressing: planDressing }));
  vi.doMock(FRONT_MODULE, () => ({ ...front, getProjectStreetFront: wholeFront }));
  vi.doMock(BORDER_MODULE, () => ({ addWorldBorderWalls: borderWalls, createWorldBorderTexture: vi.fn() }));
  const THREE = await import('three');
  const scene = await import('../../../src/map/V3SceneBuilder');
  return { THREE, scene, buildEnv, planDressing, wholeFront, borderWalls };
}

beforeEach(() => {
  vi.resetModules();
});

afterEach(() => {
  for (const path of [DOMAIN_MODULE, DRESSING_MODULE, FRONT_MODULE, BORDER_MODULE]) vi.doUnmock(path);
  vi.resetModules();
});

describe('シーン構築で余計な計算をしない', () => {
  it.each<[string, PopulateV3SceneOptions, boolean, number]>([
    ['日除けだけ', { streetDressing: true }, true, 1],
    ['夜の光だけ', { nightLights: true }, true, 1],
    ['どちらも無し', {}, true, 0],
    ['地形セルの無いマップ', { streetDressing: true }, false, 0],
  ])('編集プレビューの店先の配置は、使うときに対象の建物の分だけ求める（%s）', async (_label, flags, cells, plans) => {
    const { THREE, scene, planDressing, wholeFront } = await countedScene();
    const target = cells ? project : { ...project, nodes: [], edges: [], terrainCells: [] };
    await scene.populateV3SceneGroup(new THREE.Group(), target, {
      ...flags,
      chunkKeysFilter: new Set(['0,0']),
      preview: { cache: {}, append: false, signal: new AbortController().signal },
    });
    expect(planDressing).toHaveBeenCalledTimes(plans);
    expect(wholeFront).not.toHaveBeenCalled();
  });

  it('実ゲームの店先の配置は、マップ全体で 1 度求めたものを使う', async () => {
    const { THREE, scene, wholeFront } = await countedScene();
    await scene.populateV3SceneGroup(new THREE.Group(), project, { streetDressing: true });
    expect(wholeFront).toHaveBeenCalledWith(project);
  });

  it('キャッシュからのチャンク追加では、環境を対象チャンクだけ、水面と壁を除いて作る', async () => {
    const { THREE, scene, buildEnv } = await countedScene();
    const world = new THREE.Group();
    await scene.populateV3SceneGroup(world, project, { chunkKeysFilter: new Set(['0,0']), enableStreamCache: true });
    const cache = world.userData.v3StreamCache as import('../../../src/map/V3SceneBuilder').V3StreamSceneCache;
    buildEnv.mockClear();
    await scene.appendV3SceneChunks(world, project, new Set(['1,0']));
    expect(buildEnv).toHaveBeenCalledExactlyOnceWith(project, {
      chunkKeysFilter: new Set(['1,0']),
      cachedSurface: cache.surface,
      cachedCarriagewayMask: cache.carriagewayMask,
      skipGlobalWaterAndWalls: true,
    });
  });

  it('境界壁は最初の構築で 1 度だけ作り、チャンクの追加では作らない', async () => {
    const { THREE, scene, borderWalls } = await countedScene();
    const world = new THREE.Group();
    await scene.populateV3SceneGroup(world, project, { chunkKeysFilter: new Set(['0,0']) });
    await scene.appendV3SceneChunks(world, project, new Set(['1,0']));
    // 引数ごと比べると、失敗したときにシーン全体の差分を作って何十秒も止まる
    expect(borderWalls.mock.calls.map(([group]) => group === world)).toEqual([true]);
  });
});
