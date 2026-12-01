import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChunkRenderer } from '../src/engine/ChunkRenderer';
import { TerrainAssets } from '../src/engine/TerrainAssets';
import { compileCityMap } from '../src/map/MapCompiler';
import { TileType } from '../src/map/MapData';
import { generateDefaultTopology } from '../src/map/MapTopology';

const { loadAsync } = vi.hoisted(() => ({ loadAsync: vi.fn() }));

vi.mock('three/examples/jsm/loaders/GLTFLoader.js', () => ({
  /** loadAsync をモックに差し替えた GLTFLoader */
  GLTFLoader: class {
    loadAsync = loadAsync;
  },
}));

const LAMP_URL = './assets/v3/models/light-square.glb';
const VENDING_URL = './assets/v3/models/vending_machine.glb';

/**
 * 歩道タイルを (6, 6) の 1 枚だけにした shibuya マップ
 *
 * 街灯・自販機の配置候補は 14 タイル間隔の歩道タイルで、(6, 6) は街灯と自販機の両方が置かれる位置になる
 * @param withSidewalk false の場合は歩道タイルを 1 枚も残さない
 * @returns 都市マップ
 */
function mapWithSingleSidewalk(withSidewalk = true) {
  const map = compileCityMap(generateDefaultTopology('shibuya'), { blocks: {} }, { patches: [] }, 'shibuya');
  for (let i = 0; i < map.tiles.length; i++) {
    if (map.tiles[i] === TileType.SIDEWALK) map.tiles[i] = TileType.ROAD;
  }
  if (withSidewalk) map.tiles[6 * map.width + 6] = TileType.SIDEWALK;
  return map;
}

/**
 * 読み込み成功のモック応答
 * @param url モデル URL
 * @returns URL を名前に持つシーン
 */
function resolvedModel(url: string) {
  const scene = new THREE.Group();
  scene.name = url;
  return Promise.resolve({ scene });
}

/**
 * モデルを読み込まず、小物も置かれていないことを検証する
 * @param renderer 検証対象
 */
function expectNoPropLoad(renderer: ChunkRenderer): void {
  expect(loadAsync).not.toHaveBeenCalled();
  expect(renderer.group.children.some((c) => c.name === LAMP_URL || c.name === VENDING_URL)).toBe(false);
}

describe('ChunkRenderer 外部 GLB 小物（街灯・自販機）の配置', () => {
  afterEach(() => {
    loadAsync.mockReset();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('読み込んだモデルの複製を歩道上の配置座標と地面標高へ置き、街灯は 2 倍に拡大する', async () => {
    loadAsync.mockImplementation(resolvedModel);
    const map = mapWithSingleSidewalk();
    const renderer = new ChunkRenderer(map, 'noon', new TerrainAssets());

    await vi.waitFor(() => expect(renderer.group.children.some((c) => c.name === VENDING_URL)).toBe(true));
    const ts = map.tileSize;
    const lamps = renderer.group.children.filter((c) => c.name === LAMP_URL);
    const vendings = renderer.group.children.filter((c) => c.name === VENDING_URL);
    expect(lamps).toHaveLength(1);
    expect(vendings).toHaveLength(1);
    expect(lamps[0].position.x).toBeCloseTo(6.25 * ts);
    expect(lamps[0].position.z).toBeCloseTo(6.25 * ts);
    expect(lamps[0].scale.x).toBe(2);
    expect(vendings[0].position.x).toBeCloseTo(6.8 * ts);
    expect(vendings[0].scale.x).toBe(1);
  });

  it('配置先の歩道が無い場合はモデルを読み込まない', () => {
    loadAsync.mockImplementation(resolvedModel);
    expectNoPropLoad(new ChunkRenderer(mapWithSingleSidewalk(false), 'noon', new TerrainAssets()));
  });

  it('fetch の無い環境ではモデルを読み込まない', () => {
    loadAsync.mockImplementation(resolvedModel);
    vi.stubGlobal('fetch', undefined);
    expectNoPropLoad(new ChunkRenderer(mapWithSingleSidewalk(), 'noon', new TerrainAssets()));
  });

  it('window の無い環境ではモデルを読み込まない', () => {
    loadAsync.mockImplementation(resolvedModel);
    vi.stubGlobal('window', undefined);
    expectNoPropLoad(new ChunkRenderer(mapWithSingleSidewalk(), 'noon', new TerrainAssets()));
  });

  it('読み込みに失敗しても例外を漏らさず、警告を出して小物を省略する', async () => {
    loadAsync.mockRejectedValue(new Error('404'));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const renderer = new ChunkRenderer(mapWithSingleSidewalk(), 'noon', new TerrainAssets());

    await vi.waitFor(() => expect(warn).toHaveBeenCalledTimes(2));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining(LAMP_URL), expect.any(Error));
    expect(renderer.group.children.some((c) => c.name === LAMP_URL)).toBe(false);
  });
});
