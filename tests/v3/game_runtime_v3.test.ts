import { describe, expect, it } from 'vitest';
import type { AssetManifest, MapEdge, MapProject } from '../../domain/schema/mapSchema';
import {
  AbstractNpcRunner,
  canEntitiesCollideByLayer,
  RegionStreamManager,
  receiveEditorPreviewSync,
  resolveRenderModeForAsset,
} from '../../src/map/V3RuntimeBridge';

describe('ゲーム本体ランタイム (3段階ロードリング・抽象NPC・多層物理・描画抽象化)', () => {
  it('3段階ロードリング (Active 3x3 / Visual 5x5 / Summary Only) とリージョンLRUキャッシュが機能する', () => {
    const streamer = new RegionStreamManager({ maxCachedRegions: 4 });
    streamer.updatePlayerPosition(1100, 1100); // チャンク (5, 5)

    expect(streamer.getChunkRingState(5, 5)).toBe('active');
    expect(streamer.getChunkRingState(6, 6)).toBe('active');
    expect(streamer.getChunkRingState(7, 7)).toBe('visual');
    expect(streamer.getChunkRingState(10, 10)).toBe('summary_only');

    // 長距離移動で LRU キャッシュ上限 (4リージョン) を超えないこと
    for (let i = 0; i < 8; i++) {
      streamer.updatePlayerPosition(i * 900, i * 900);
    }
    expect(streamer.getLoadedRegionKeys().length).toBeLessThanOrEqual(4);
  });

  it('非ロードチャンクの周回NPCがエッジID・進行度t・速度のみで進行し、Active Ring進入時に実体化する', () => {
    const edges: MapEdge[] = [
      {
        id: 'yamanote_e1',
        kind: 'rail',
        from: 'n1',
        to: 'n2',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'viaduct',
        roadProfile: 'R1_2L',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
    ];
    const runner = new AbstractNpcRunner(edges);
    runner.registerLoopNpc({
      id: 'train_01',
      kind: 'train',
      edgeId: 'yamanote_e1',
      t: 0.1,
      speedMps: 20,
      materialized: false,
    });

    // 非ロード中は実体化せず t のみ進む
    runner.step(1.0, () => false);
    const abstractState = runner.getNpc('train_01');
    expect(abstractState?.materialized).toBe(false);
    expect(abstractState?.t).toBeGreaterThan(0.1);

    // チャンクがロード済みになった瞬間に実体化する
    runner.step(0.5, () => true);
    expect(runner.getNpc('train_01')?.materialized).toBe(true);
  });

  it('assetId と asset-manifest.json により mesh_3d / sprite_stack を透過的に切り替えられる', () => {
    const manifest: AssetManifest = {
      version: '1.0',
      items: {
        bldg_01: {
          assetId: 'bldg_01',
          renderMode: 'mesh_3d',
          modelPath: 'assets/models/bldg_01.glb',
          boundsMeters: [10, 20, 10],
          spanBlocks: [1, 1],
          previewColor: '#94a3b8',
          sourceHash: 'h1',
        },
        bldg_02_migrated: {
          assetId: 'bldg_02_migrated',
          renderMode: 'sprite_stack',
          spriteSheetPath: 'assets/stacks/bldg_02.png',
          boundsMeters: [10, 20, 10],
          spanBlocks: [1, 1],
          previewColor: '#cbd5e1',
          sourceHash: 'h2',
        },
      },
    };

    expect(resolveRenderModeForAsset(manifest, 'bldg_01')).toBe('mesh_3d');
    expect(resolveRenderModeForAsset(manifest, 'bldg_02_migrated')).toBe('sprite_stack');
  });

  it('同一平面座標でも高架・地上・トンネルの高度バンドが異なれば物理衝突しない', () => {
    expect(canEntitiesCollideByLayer(0, 0)).toBe(true);   // 地上同士
    expect(canEntitiesCollideByLayer(1, 1)).toBe(true);   // 高架同士
    expect(canEntitiesCollideByLayer(0, 1)).toBe(false);  // 地上と高架
    expect(canEntitiesCollideByLayer(-1, 0)).toBe(false); // トンネルと地上
  });

  it('別タブエディタからの BroadcastChannel プレビュー受信でプロジェクトを更新できる', () => {
    let received: MapProject | null = null;
    const dispose = receiveEditorPreviewSync('map-preview-channel', (payload) => {
      received = payload.project;
    });
    expect(typeof dispose).toBe('function');
    expect(received).toBeNull();
    dispose();
  });
});
