import type * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { EditorPreviewScene } from '../../src/editor/EditorPreviewScene';
import { buildPreviewSceneDescriptor, buildPreviewSceneDescriptorInSlices } from '../../src/map/V3RuntimeBridge';
import {
  DETAIL_CULL_RADIUS_METERS,
  updateV3SceneCulling,
  type V3ChunkRenderEntry,
} from '../../src/map/V3SceneBuilder';
import { buildParkTileRoles, createTestMapProject } from '../helpers/testMapProject';

/**
 * 生成されたエントリをチャンクの X 座標で引く
 * @param preview 検証対象
 * @param cx チャンクの X 座標
 * @returns チャンクエントリ
 */
function getChunk(preview: EditorPreviewScene, cx: number): V3ChunkRenderEntry | undefined {
  const entries = preview.group.userData.v3ChunkEntries as V3ChunkRenderEntry[];
  return entries.find((entry) => entry.cx === cx);
}

describe('EditorPreviewScene', () => {
  it('注視点周辺だけを生成し、パンで外れたチャンクのジオメトリを解放する', async () => {
    const project = createTestMapProject({
      chunksX: 6,
      chunksY: 1,
      tileRoles: buildParkTileRoles(6, 1),
      objects: [
        { id: 'near-lamp', kind: 'lamp', x: 100, y: 100, z: 0 },
        { id: 'far-lamp', kind: 'lamp', x: 1100, y: 100, z: 0 },
      ],
    });
    const preview = new EditorPreviewScene({ nightLights: true }, vi.fn());
    await preview.update(project, 100, 100);
    const first = getChunk(preview, 0);
    expect(first).toBeDefined();
    if (!first) throw new Error('注視点のチャンクがありません');
    const terrain = first.group.getObjectByName('terrainMesh') as THREE.Mesh;
    const dispose = vi.spyOn(terrain.geometry, 'dispose');
    expect(first.group.getObjectByName('nightGlow')).toBeUndefined();
    await preview.setNightLighting(true);
    expect(first.group.getObjectByName('nightGlow')).toBeDefined();
    expect(first.group.getObjectByName('terrainMesh')).toBe(terrain);
    expect(preview.group.children.some((child) => child.name === 'nightGlow')).toBe(false);
    expect(getChunk(preview, 5)).toBeUndefined();
    preview.setNightLighting(false);

    await preview.update(project, 1100, 100);
    expect(dispose).toHaveBeenCalledOnce();
    expect(getChunk(preview, 0)).toBeUndefined();
    expect(getChunk(preview, 5)).toBeDefined();
  });

  it('隣接チャンクへのパンでは重複するメッシュを再利用する', async () => {
    const project = createTestMapProject({ chunksX: 12, chunksY: 1 });
    const preview = new EditorPreviewScene({}, vi.fn());
    await preview.update(project, 500, 100);
    const retained = getChunk(preview, 2);
    expect(retained).toBeDefined();

    await preview.update(project, 700, 100);
    expect(getChunk(preview, 2)?.group.uuid).toBe(retained?.group.uuid);
    expect(getChunk(preview, 0)).toBeUndefined();
    expect(getChunk(preview, 4)).toBeDefined();
    expect(getChunk(preview, 5)).toBeUndefined();
  });

  it('チャンクを部分構築してもチャンク境界の水面は全域構築と一致する', async () => {
    const tileRoles = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`${16 + i},10`, 'water']));
    const project = createTestMapProject({ chunksX: 2, chunksY: 1, tileRoles });
    const expected = buildPreviewSceneDescriptor(project).proceduralEnv.dualWaterCells;
    expect(expected.length).toBeGreaterThan(0);
    const partial = await buildPreviewSceneDescriptorInSlices(project, new Set(['1,0']), {}, vi.fn());
    expect(partial.proceduralEnv.dualWaterCells).toEqual(expected);
  });

  it('連続パンでは最後の範囲を表示し、3Dを閉じた後は構築中のシーンを表示しない', async () => {
    const project = createTestMapProject({ chunksX: 12, chunksY: 1 });
    const onReady = vi.fn();
    const preview = new EditorPreviewScene({}, onReady);
    const initial = preview.update(project, 100, 100);
    void preview.update(project, 2300, 100);
    await initial;
    expect(preview.update(project, 2310, 100)).toBeUndefined();
    expect(onReady).toHaveBeenCalledOnce();

    const pending = preview.update(project, 100, 100);
    preview.clear();
    await pending;
    expect(onReady).toHaveBeenCalledOnce();
    expect(preview.group.children).toHaveLength(0);
  });

  it('ゲーム本体と同じチェビシェフ距離380m以内のチャンクだけを構築する', async () => {
    const project = createTestMapProject({ chunksX: 6, chunksY: 6 });
    const preview = new EditorPreviewScene({}, vi.fn());
    // (500, 500) から距離380m以内のチャンク中心は x,y ∈ {300, 500, 700} の 3x3=9 チャンクのみ
    await preview.update(project, 500, 500);
    const entries = preview.group.userData.v3ChunkEntries as V3ChunkRenderEntry[];
    expect(entries).toHaveLength(9);
    for (const entry of entries) {
      expect(Math.max(Math.abs(entry.centerX - 500), Math.abs(entry.centerY - 500))).toBeLessThanOrEqual(380);
    }
  });

  it('updateV3SceneCullingは近景ディテールをDETAIL_CULL_RADIUS_METERSで切り替える', async () => {
    const project = createTestMapProject({
      chunksX: 6,
      chunksY: 1,
      tileRoles: buildParkTileRoles(6, 1),
    });
    const preview = new EditorPreviewScene({ footprintAo: true }, vi.fn());
    await preview.update(project, 100, 100);
    const entries = preview.group.userData.v3ChunkEntries as V3ChunkRenderEntry[];
    const dummy = { visible: true } as THREE.Object3D;
    entries[0].detailObjects = [dummy];

    updateV3SceneCulling(preview.group, entries[0].centerX, entries[0].centerY, 0);
    expect(dummy.visible).toBe(true);

    updateV3SceneCulling(preview.group, entries[0].centerX + DETAIL_CULL_RADIUS_METERS + 10, entries[0].centerY, 0);
    expect(dummy.visible).toBe(false);
  });

  it('loadRadiusMetersとunloadRadiusMetersを分離すると通過済みチャンクを保持する', async () => {
    const project = createTestMapProject({ chunksX: 12, chunksY: 1 });
    const preview = new EditorPreviewScene({}, vi.fn(), { loadRadiusMeters: 380, unloadRadiusMeters: 780 });
    await preview.update(project, 500, 100);
    const retained = getChunk(preview, 1);
    expect(retained).toBeDefined();

    // 700m へ移動するとチャンク1（中心300m）は loadRadius(380m) 外だが unloadRadius(780m) 内なので保持される
    await preview.update(project, 700, 100);
    expect(getChunk(preview, 1)?.group.uuid).toBe(retained?.group.uuid);
    expect(getChunk(preview, 4)).toBeDefined();

    // さらに遠くへ移動して unloadRadius(780m) を超えると破棄される
    await preview.update(project, 1500, 100);
    expect(getChunk(preview, 1)).toBeUndefined();
  });

  it('progressiveモードでは注視点に近いチャンクから逐次コミットして通知する', async () => {
    const project = createTestMapProject({ chunksX: 6, chunksY: 1 });
    const committedCounts: number[] = [];
    const onReady = vi.fn((group: THREE.Group) => {
      const list = (group.userData.v3ChunkEntries as V3ChunkRenderEntry[] | undefined) ?? [];
      committedCounts.push(list.length);
    });
    const preview = new EditorPreviewScene({}, onReady, { loadRadiusMeters: 380, progressive: true });
    await preview.update(project, 500, 100);
    // (500, 100) から 380m 以内は cx ∈ {1, 2, 3} の3チャンク
    expect(committedCounts).toEqual([1, 2, 3]);
    expect(onReady).toHaveBeenCalledTimes(3);
  });

  it('pauseは構築済みチャンクを保持しつつ進行中の要求のみを中断する', async () => {
    const project = createTestMapProject({ chunksX: 12, chunksY: 1 });
    const onReady = vi.fn();
    const preview = new EditorPreviewScene({}, onReady);
    await preview.update(project, 500, 100);
    const retained = getChunk(preview, 2);
    expect(retained).toBeDefined();
    expect(onReady).toHaveBeenCalledOnce();

    // 別位置へ移動要求を出した直後に pause すると、前のチャンクを保持したまま新規構築は中止される
    const pending = preview.update(project, 2100, 100);
    preview.pause();
    await pending;
    expect(getChunk(preview, 2)?.group.uuid).toBe(retained?.group.uuid);
    expect(onReady).toHaveBeenCalledOnce();
  });

  it('progressiveモードで構築途中に中断されても、未構築チャンクをloadedKeysに含めない', async () => {
    const project = createTestMapProject({ chunksX: 6, chunksY: 1 });
    const holder: { preview?: EditorPreviewScene } = {};
    let pausedOnce = false;
    const onReady = vi.fn(() => {
      if (!pausedOnce) {
        pausedOnce = true;
        holder.preview?.pause();
      }
    });
    const preview = new EditorPreviewScene({}, onReady, {
      loadRadiusMeters: 380,
      unloadRadiusMeters: 780,
      progressive: true,
    });
    holder.preview = preview;
    // (500, 100) は cx ∈ {1, 2, 3} の3チャンク。1チャンク目で pause して中断する
    await preview.update(project, 500, 100);
    expect(preview.group.userData.v3ChunkEntries as V3ChunkRenderEntry[]).toHaveLength(1);

    // 同じ位置で再開したとき、残りの未構築チャンクが漏れなくすべて構築されること
    await preview.update(project, 500, 100);
    const entries = preview.group.userData.v3ChunkEntries as V3ChunkRenderEntry[];
    expect(entries.map((e) => e.cx).sort((a, b) => a - b)).toEqual([1, 2, 3]);
  });
});
