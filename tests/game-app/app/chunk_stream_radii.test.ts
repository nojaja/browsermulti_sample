import { describe, expect, it } from 'vitest';
import { resolveChunkStreamRadii } from '../../../src/game-app/app/chunkStreamRadii';
import { CHUNK_CULL_RADIUS_METERS } from '../../../src/map/V3SceneBuilder';

describe('チャンクの読み込み・解放半径（map_architecture_and_editor §1.2）', () => {
  it.each([
    { name: 'PC は読み込み 520m・解放 800m', touch: false, load: 520, unload: 800 },
    { name: 'タッチ端末はメモリ上限が低いため読み込み 460m・解放 640m に絞る', touch: true, load: 460, unload: 640 },
  ])('$name', ({ touch, load, unload }) => {
    expect(resolveChunkStreamRadii(touch)).toEqual({ loadRadiusMeters: load, unloadRadiusMeters: unload });
  });

  it('どの端末でも表示範囲より先まで読み込み、解放は読み込みより遠い', () => {
    for (const touch of [false, true]) {
      const r = resolveChunkStreamRadii(touch);
      expect(r.loadRadiusMeters).toBeGreaterThan(CHUNK_CULL_RADIUS_METERS);
      expect(r.unloadRadiusMeters).toBeGreaterThan(r.loadRadiusMeters);
    }
  });
});
