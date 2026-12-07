import { describe, expect, it, vi } from 'vitest';
import type { AssetManifest, MapEdge, MapProject } from '../../domain/schema/mapSchema';
import {
  AbstractNpcRunner,
  buildPreviewSceneDescriptor,
  canEntitiesCollideByLayer,
  compileV3ProjectToCityMap,
  RegionStreamManager,
  receiveEditorPreviewSync,
  resolveRenderModeForAsset,
} from '../../src/map/V3RuntimeBridge';

const BUILDING_ASSET_ID = 'building-a';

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
    expect(canEntitiesCollideByLayer(0, 0)).toBe(true); // 地上同士
    expect(canEntitiesCollideByLayer(1, 1)).toBe(true); // 高架同士
    expect(canEntitiesCollideByLayer(0, 1)).toBe(false); // 地上と高架
    expect(canEntitiesCollideByLayer(-1, 0)).toBe(false); // トンネルと地上
  });

  it('別タブエディタからの BroadcastChannel プレビュー受信でプロジェクトを更新できる', () => {
    /** 受信専用の BroadcastChannel スタブ */
    class FakeBroadcastChannel {
      onmessage: ((ev: MessageEvent) => void) | null = null;
      /** チャンネルを閉じる（何もしない） */
      close() {}
    }
    vi.stubGlobal('BroadcastChannel', FakeBroadcastChannel);
    try {
      let received: MapProject | null = null;
      const dispose = receiveEditorPreviewSync('map-preview-channel', (payload) => {
        received = payload.project;
      });
      expect(typeof dispose).toBe('function');
      expect(received).toBeNull();
      dispose();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('プレビュー受信はワールド座標の注目点（focusX / focusY）があれば一緒に渡す（撮影用。無ければ undefined）', () => {
    const instances: Array<{ onmessage: ((ev: MessageEvent) => void) | null }> = [];
    /** 受信専用の BroadcastChannel スタブ（作られたものを記録する） */
    class FakeBroadcastChannel {
      onmessage: ((ev: MessageEvent) => void) | null = null;
      /** 作られたチャンネルを記録する */
      constructor() {
        instances.push(this);
      }
      /** チャンネルを閉じる（何もしない） */
      close() {}
    }
    vi.stubGlobal('BroadcastChannel', FakeBroadcastChannel);
    try {
      const got: Array<{ focusX?: number; focusY?: number; focusCx: number }> = [];
      const dispose = receiveEditorPreviewSync('map-preview-channel', (payload) => {
        got.push(payload);
      });
      const project = { nodes: [], edges: [] } as unknown as MapProject;
      /**
       * エディタからのメッセージを受信させる
       * @param data メッセージ
       */
      const send = (data: unknown): void => {
        instances[0].onmessage?.({ data } as MessageEvent);
      };
      send({ type: 'MAP_PREVIEW_UPDATE', project, focusCx: 1, focusCy: 2, focusX: 250, focusY: 430 });
      send({ type: 'MAP_PREVIEW_UPDATE', project, focusCx: 1, focusCy: 2 });
      expect(got[0]).toMatchObject({ focusCx: 1, focusX: 250, focusY: 430 });
      expect(got[1].focusX).toBeUndefined();
      dispose();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('実ゲームプレビューシーン構築で道路(地面より上)と建物・沿道プロップの3Dアセット配置が生成される', () => {
    const project: MapProject = {
      version: '3.0',
      spec: {
        id: 'runtime_test',
        name: 'runtime_test',
        description: '',
        chunksX: 1,
        chunksY: 1,
        seed: 1,
        hasCircularTrain: false,
        biomes: [{ id: 'shibuya_neon', name: 'shibuya_neon' }],
      },
      nodes: [
        { id: 'n1', x: 20, y: 100, z: 0, hasTrafficLight: true },
        { id: 'n2', x: 180, y: 100, z: 0, hasTrafficLight: true },
      ],
      edges: [
        {
          id: 'e1',
          kind: 'road',
          from: 'n1',
          to: 'n2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R2_4L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
      zoningAreas: [
        {
          id: 'z1',
          priority: 10,
          biome: 'shibuya_neon',
          archetype: 'commercial',
          heightMultiplier: 1,
          density: 1,
          seed: 10,
          polygon: [
            [0, 0],
            [200, 0],
            [200, 200],
            [0, 200],
          ],
        },
      ],
      terrainCells: Array.from({ length: 64 }, () => ({ z: 0, slopeEast: true, slopeSouth: true })),
      objects: [
        {
          id: 'st1',
          kind: 'other_asset',
          x: 60,
          y: 40,
          z: 0,
          rotationRad: 0,
          heightMode: 'terrain',
          assetId: BUILDING_ASSET_ID,
        },
      ],
    };
    const manifest: AssetManifest = {
      version: '1.0',
      items: {
        [BUILDING_ASSET_ID]: {
          assetId: BUILDING_ASSET_ID,
          renderMode: 'mesh_3d',
          modelPath: 'models/building-a.glb',
          boundsMeters: [10, 12, 10],
          spanBlocks: [1, 1],
          previewColor: '#64748b',
          alignToRoad: true,
          scaleFactor: 5,
          sourceHash: 'h1',
        },
        'light-square': {
          assetId: 'light-square',
          renderMode: 'mesh_3d',
          modelPath: 'models/light-square.glb',
          boundsMeters: [2, 5, 2],
          spanBlocks: [1, 1],
          previewColor: '#94a3b8',
          scaleFactor: 2.5,
          sourceHash: 'h2',
        },
      },
    };

    // 行き止まりには横断歩道を出さない仕様（road_geometry_and_junction_spec §4.1）のため、
    // 道路中央に度数2ノード（歩行者横断）を挿入して横断歩道を生成させる
    project.nodes.push({ id: 'n_mid', x: 100, y: 100, z: 0 });
    project.edges.push({ ...project.edges[0], id: 'e1b', from: 'n_mid', to: 'n2' });
    project.edges[0] = { ...project.edges[0], to: 'n_mid' };
    const desc = buildPreviewSceneDescriptor(project, manifest);
    expect(desc.roadVertices.length).toBeGreaterThan(0);
    expect(desc.roadVertices[1]).toBeGreaterThan(0.04);
    expect(desc.crosswalkDecals.length).toBeGreaterThan(0);
    expect(desc.proceduralEnv.buildings.length).toBeGreaterThan(0);
    expect(desc.modelInstances.length).toBeGreaterThanOrEqual(1);

    // zoningAreas が空のプロジェクトでもプロシージャル建物が自動配置されること
    const noZoneProject = { ...project, zoningAreas: [], objects: [] };
    const noZoneDesc = buildPreviewSceneDescriptor(noZoneProject, manifest);
    expect(noZoneDesc.proceduralEnv.buildings.length).toBeGreaterThan(0);
  });

  it('spline エッジの制御点カーブと object レイヤー配置物が compileV3ProjectToCityMap へ反映される', () => {
    const project: MapProject = {
      version: '3.0',
      spec: {
        id: 'runtime_test',
        name: 'runtime_test',
        description: '',
        chunksX: 1,
        chunksY: 1,
        seed: 1,
        hasCircularTrain: false,
        biomes: [{ id: 'shibuya_neon', name: 'shibuya_neon' }],
      },
      nodes: [
        { id: 'n1', x: 20, y: 40, z: 0 },
        { id: 'n2', x: 180, y: 40, z: 0 },
      ],
      edges: [
        {
          id: 'e_spline',
          kind: 'road',
          from: 'n1',
          to: 'n2',
          geometryType: 'spline',
          controlPoints: [[100, 160]], // y=160 側へ大きく膨らむカーブ
          elevationMode: 'ground',
          roadProfile: 'R2_4L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
      zoningAreas: [],
      terrainCells: Array.from({ length: 64 }, () => ({ z: 0, slopeEast: true, slopeSouth: true })),
      objects: [
        { id: 'obj_pk', kind: 'pickup_weapon', x: 50, y: 50, z: 0 },
        { id: 'obj_ps', kind: 'paint_shop', x: 140, y: 140, z: 0 },
      ],
    };

    const cityMap = compileV3ProjectToCityMap(project, 'shibuya');
    // スプライン頂点付近 (x=100m -> tx=25, y=100m -> ty=25) が道路としてラスタライズされていること
    const tx = Math.round(100 / cityMap.tileSize);
    const ty = Math.round(100 / cityMap.tileSize);
    expect(cityMap.roadMask[ty * cityMap.width + tx]).toBeGreaterThan(0);
    // object レイヤー配置物が反映されていること
    expect(cityMap.pickupSpawns.some((p) => p.id === 'obj_pk')).toBe(true);
    expect(cityMap.paintShops.some((p) => Math.abs(p.x - 140) < 1 && Math.abs(p.y - 140) < 1)).toBe(true);
  });
});
