import { describe, expect, it } from 'vitest';
import { resolveChunkStreamRadii } from '../src/game-app/app/chunkStreamRadii';
import { CHUNK_CULL_RADIUS_METERS } from '../src/map/V3SceneBuilder';

describe('チャンクの読み込み・解放半径（map_architecture_and_editor §1.2）', () => {
  it('PC は読み込み 520m・解放 800m', () => {
    expect(resolveChunkStreamRadii(false)).toEqual({ loadRadiusMeters: 520, unloadRadiusMeters: 800 });
  });

  it('タッチ端末はメモリ上限が低いため読み込み 460m・解放 640m に絞る', () => {
    expect(resolveChunkStreamRadii(true)).toEqual({ loadRadiusMeters: 460, unloadRadiusMeters: 640 });
  });

  it('どの端末でも表示範囲より先まで読み込み、解放は読み込みより遠い', () => {
    for (const touch of [false, true]) {
      const r = resolveChunkStreamRadii(touch);
      expect(r.loadRadiusMeters).toBeGreaterThan(CHUNK_CULL_RADIUS_METERS);
      expect(r.unloadRadiusMeters).toBeGreaterThan(r.loadRadiusMeters);
    }
  });
});
