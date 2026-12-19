import type * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { EditorPreviewScene } from '../../src/editor/EditorPreviewScene';
import { buildPreviewSceneDescriptor, buildPreviewSceneDescriptorInSlices } from '../../src/map/V3RuntimeBridge';
import type { V3ChunkRenderEntry } from '../../src/map/V3SceneBuilder';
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
});
