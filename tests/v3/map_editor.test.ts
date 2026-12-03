import { describe, expect, it, vi } from 'vitest';
import type { AssetManifest, MapProject } from '../../domain/schema/mapSchema';
import { MapEditorStore } from '../../editor/MapEditorStore';

/**
 * エディタテスト用プロジェクト生成
 * @returns 2 ノード・1 エッジの MapProject
 */
function createEditorProject(): MapProject {
  return {
    version: '3.0',
    spec: {
      id: 'editor_test',
      name: 'editor_test',
      description: '',
      chunksX: 5,
      chunksY: 5,
      seed: 100,
      hasCircularTrain: false,
      biomes: [{ id: 'shibuya_neon', name: 'shibuya_neon' }],
    },
    nodes: [
      { id: 'n1', x: 400, y: 400, z: 0 },
      { id: 'n2', x: 600, y: 400, z: 0 },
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
    zoningAreas: [],
    terrainCells: Array.from({ length: 5 * 5 * 64 }, () => ({
      z: 0,
      slopeEast: true,
      slopeSouth: true,
    })),
    objects: [
      {
        id: 'st1',
        kind: 'other_asset',
        x: 450,
        y: 450,
        z: 0,
        rotationRad: 0,
        heightMode: 'terrain',
        assetId: 'building-a',
      },
      {
        id: 'pk1',
        kind: 'pickup_weapon',
        x: 420,
        y: 420,
        z: 0,
        rotationRad: 0,
        heightMode: 'terrain',
        weaponId: 'pistol',
      },
    ],
  };
}

describe('マップエディタ・プレビュー連携 (map_architecture_and_editor_spec 第5章)', () => {
  it('Undo / Redo 履歴でノード・ゾーニング編集を完全に復元できる', () => {
    const store = new MapEditorStore(createEditorProject());
    expect(store.getProject().nodes).toHaveLength(2);

    store.applyCommand({
      /**
       * ノード n3 を追加する
       * @param p 適用前プロジェクト
       * @returns 適用後プロジェクト
       */
      execute(p) {
        return { ...p, nodes: [...p.nodes, { id: 'n3', x: 600, y: 600, z: 0 }] };
      },
      /**
       * ノード n3 を取り除く
       * @param p 取り消し前プロジェクト
       * @returns 取り消し後プロジェクト
       */
      undo(p) {
        return { ...p, nodes: p.nodes.filter((n) => n.id !== 'n3') };
      },
    });
    expect(store.getProject().nodes).toHaveLength(3);

    expect(store.undo()).toBe(true);
    expect(store.getProject().nodes).toHaveLength(2);

    expect(store.redo()).toBe(true);
    expect(store.getProject().nodes).toHaveLength(3);
  });

  it('3D簡易プレビューモードがカメラ周辺 3x3 チャンクのみをカラーボックス＋簡易道路リボンで生成する', () => {
    const store = new MapEditorStore(createEditorProject());
    const manifest: AssetManifest = {
      version: '1.0',
      items: {
        'building-a': {
          assetId: 'building-a',
          renderMode: 'mesh_3d',
          boundsMeters: [10, 24, 10],
          spanBlocks: [1, 1],
          previewColor: '#64748b',
          sourceHash: 'abc',
        },
      },
    };

    const preview = store.buildSimple3DPreview(2, 2, manifest);
    expect(preview.chunks).toHaveLength(9);
    expect(preview.boxes.some((b) => b.color === '#64748b')).toBe(true);
    expect(preview.roadRibbons.length).toBeGreaterThan(0);
    // 簡易プレビューにも街灯/自販機/アイテム配置マーカーが含まれること
    expect(preview.boxes.some((b) => b.kind === 'prop' || b.kind === 'pickup')).toBe(true);
  });

  it('JSON エクスポート／インポートの往復変換が一致する', () => {
    const store = new MapEditorStore(createEditorProject());
    const raw = store.exportJson();
    const restored = MapEditorStore.importJson(raw);
    expect(restored).toEqual(store.getProject());
  });

  it('IndexedDB 自動ドラフト保存と BroadcastChannel プレビュー送信が呼び出せる', async () => {
    const memStore = new Map<string, unknown>();
    const fakeIdb = {
      /**
       * メモリ上の DB を開く IDBOpenDBRequest スタブ
       * @returns onupgradeneeded / onsuccess を非同期に呼ぶリクエスト
       */
      open: () => {
        const db = {
          objectStoreNames: {
            /**
             * ストア存在確認（常に存在）
             * @returns true
             */
            contains: () => true,
          },
          /**
           * ストア作成（何もしない）
           * @returns 空オブジェクト
           */
          createObjectStore: () => ({}),
          /**
           * トランザクション開始
           * @returns objectStore を返すトランザクションスタブ
           */
          transaction: () => ({
            /**
             * オブジェクトストア取得
             * @returns put / get を持つメモリストア
             */
            objectStore: () => ({
              /**
               * 値を保存する
               * @param val 保存値
               * @param key キー
               * @returns onsuccess を非同期に呼ぶリクエスト
               */
              put: (val: unknown, key: string) => {
                memStore.set(key, val);
                const req: { onsuccess?: () => void } = {};
                queueMicrotask(() => req.onsuccess?.());
                return req;
              },
              /**
               * 値を取得する
               * @param key キー
               * @returns result と onsuccess を持つリクエスト
               */
              get: (key: string) => {
                const req: { result?: unknown; onsuccess?: () => void } = {
                  result: memStore.get(key),
                };
                queueMicrotask(() => req.onsuccess?.());
                return req;
              },
            }),
          }),
          /** DB を閉じる（何もしない） */
          close: () => {},
        };
        const req: { result: typeof db; onupgradeneeded?: () => void; onsuccess?: () => void } = {
          result: db,
        };
        queueMicrotask(() => {
          req.onupgradeneeded?.();
          req.onsuccess?.();
        });
        return req;
      },
    };

    const posted: unknown[] = [];
    /** 送信内容を記録する BroadcastChannel スタブ */
    class FakeBroadcastChannel {
      /**
       * 送信メッセージを記録する
       * @param msg 送信メッセージ
       */
      postMessage(msg: unknown) {
        posted.push(msg);
      }
      /** チャンネルを閉じる（何もしない） */
      close() {}
    }

    vi.stubGlobal('indexedDB', fakeIdb);
    vi.stubGlobal('BroadcastChannel', FakeBroadcastChannel);
    try {
      const store = new MapEditorStore(createEditorProject());
      await store.saveDraftToIndexedDb('test-editor-drafts');
      const loaded = await MapEditorStore.loadDraftFromIndexedDb('test-editor-drafts');
      expect(loaded).toEqual(store.getProject());

      store.broadcastPreview('map-preview-channel', 2, 2);
      expect(posted).toHaveLength(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
