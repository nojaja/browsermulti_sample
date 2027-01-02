import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { compileCityMap } from '../../src/map/MapCompiler';
import { generateDefaultTopology } from '../../src/map/MapTopology';

const { loadAsync } = vi.hoisted(() => ({ loadAsync: vi.fn() }));

vi.mock('three/examples/jsm/loaders/GLTFLoader.js', () => ({
  /** loadAsync をモックに差し替えた GLTFLoader */
  GLTFLoader: class {
    loadAsync = loadAsync;
  },
}));

// vitest は isolate: false のため、同じワーカーで先に走った別ファイルが実モジュール版の
// ChunkRenderer / TerrainAssets を読み込み済みだと上のモックが効かない。
// モジュールキャッシュを捨ててから読み込み、必ずモック版の依存に結びつける。
vi.resetModules();
const { ChunkRenderer } = await import('../../src/game-app/engine/world/ChunkRenderer');
const { TerrainAssets } = await import('../../src/game-app/engine/world/TerrainAssets');
// このファイルで読み込んだモック版モジュールを共有キャッシュに残さず、後続ファイルへ漏らさない
afterAll(() => {
  vi.resetModules();
});

describe('ChunkRenderer 自動プロップ配置の廃止', () => {
  afterEach(() => {
    loadAsync.mockReset();
    vi.restoreAllMocks();
  });

  it('歩道タイルがあっても ChunkRenderer は街灯・自販機を自動生成・読み込みしない', () => {
    const map = compileCityMap(generateDefaultTopology('shibuya'), { blocks: {} }, { patches: [] }, 'shibuya');
    const renderer = new ChunkRenderer(map, 'noon', new TerrainAssets());
    expect(loadAsync).not.toHaveBeenCalled();
    expect(
      renderer.group.children.some((c) => c.name.includes('light-square') || c.name.includes('vending_machine')),
    ).toBe(false);
  });
});
