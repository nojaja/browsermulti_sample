import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadV3AssetManifest } from '../../src/map/V3SceneBuilder';

describe('loadV3AssetManifest のデプロイ時フォールバック', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('asset-manifest.json が 404 の場合でも例外で停止せず空のマニフェストを返す', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
      }),
    );
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const manifest = await loadV3AssetManifest();

    expect(manifest).toEqual({ version: '0', items: {} });
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });
});
