/**
 * 逐次読込のために、範囲外のチャンクの擁壁を作っておく処理と、読み込みの順番・中止
 */
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createShadowField } from '../../../src/domain/placement/projectedShadow';
import type { RetainingWallDescriptor } from '../../../src/domain/schema/mapSchema';
import { buildPreviewSceneDescriptor } from '../../../src/map/runtime/PreviewSceneDescriptor';
import { addProceduralEnvironment } from '../../../src/map/scene/ChunkEnvironment';
import type { V3ChunkRenderEntry } from '../../../src/map/scene/SceneTypes';
import {
  extractTarGzToOpfs,
  InMemoryMapFsAdapter,
  resetV4MapStorageAdapter,
  setV4MapStorageAdapter,
} from '../../../src/map/storage/opfsMapStorage';
import { V4ChunkSceneStreamer } from '../../../src/map/storage/v4ChunkStreamer';
import { packV4MapTarGz } from '../../../src/map/storage/v4TarGz';
import { createSlopePlateauTestProject, createTestMapProject } from '../../helpers/world/testMapProject';

afterEach(() => resetV4MapStorageAdapter());

describe('範囲外のチャンクの擁壁', () => {
  const project = createSlopePlateauTestProject();
  // 3 つのチャンクに 1 枚ずつ、長さ 10m・高さ 4m の擁壁を置く
  const retainingWalls = [100, 300, 500].map((x0): RetainingWallDescriptor => {
    const [y0, y1] = [100, 100];
    return { x0, y0, x1: x0 + 10, y1, zBottom: 0, zTop: 4, batterX: 0, batterY: 0 };
  });
  const env = { ...buildPreviewSceneDescriptor(project).proceduralEnv, retainingWalls };
  const wallChunks = ['0,0', '1,0', '2,0'];
  const [inside] = wallChunks;

  /**
   * 擁壁のあるチャンク 1 つだけを対象に、環境を組み立てる
   * @param extra 追加の指定
   * @returns 作られたチャンク
   */
  async function build(extra: Parameters<typeof addProceduralEnvironment>[6]): Promise<{
    entries: Map<string, V3ChunkRenderEntry>;
    assets: Awaited<ReturnType<typeof addProceduralEnvironment>>;
  }> {
    const entries = new Map<string, V3ChunkRenderEntry>();
    const slice = { sliceStart: performance.now() };
    const field = createShadowField([]);
    const options = { chunkKeysFilter: new Set([inside]), ...extra };
    const assets = await addProceduralEnvironment(
      new THREE.Group(),
      env,
      vi.fn(() => 0),
      field,
      entries,
      slice,
      options,
    );
    return { entries, assets };
  }

  it('残す指定のときだけ、擁壁のある範囲外のチャンクに擁壁だけを作る', async () => {
    expect([...(await build({})).entries.keys()]).toEqual([inside]);
    const { entries } = await build({ keepsOtherWalls: true });
    expect([...entries.keys()].sort()).toEqual(wallChunks);
    for (const key of wallChunks.slice(1)) {
      expect(entries.get(key)?.group.children.map((c) => c.userData.streamReusable)).toEqual([true]);
    }
  });

  it('使い回す擁壁以外には、チャンクと一緒に作り直す印を付ける', async () => {
    const { entries } = await build({});
    const children = entries.get(inside)?.group.children ?? [];
    const flags = children.map((c) => [c.userData.streamReusable === true, c.userData.v3TerrainOrEnv]);
    expect(new Set(flags.map(String))).toEqual(new Set(['true,false', 'false,true']));
  });

  it('夜の路面の光は、指定したときだけ用意する', async () => {
    expect((await build({})).assets.nightLights).toBe(false);
    expect((await build({ nightLights: true })).assets.nightLights).toBe(true);
  });
});

/** 書き込みに時間の掛かる保存先 */
class SlowAdapter extends InMemoryMapFsAdapter {
  /** @inheritdoc */
  async writeFile(relPath: string, data: Uint8Array): Promise<void> {
    await new Promise((done) => setTimeout(done, 1));
    await super.writeFile(relPath, data);
  }
}

describe('逐次読込の中止と書き込み待ち', () => {
  /**
   * 2×2 チャンクのマップを保存し、読み込みを用意する
   * @param group 追加先
   * @param onChunksAdded チャンクを加えたときの通知
   * @returns 保存先と読み込み
   */
  async function open(group: THREE.Group, onChunksAdded: (added: V3ChunkRenderEntry[]) => void) {
    const fs = new SlowAdapter();
    setV4MapStorageAdapter(fs);
    await extractTarGzToOpfs('m', packV4MapTarGz(createTestMapProject({ chunksX: 4, chunksY: 1 })), 'cache');
    const streamer = new V4ChunkSceneStreamer(group, 'm', 'cache', {
      loadRadiusMeters: 50,
      unloadRadiusMeters: 150,
      onChunksAdded,
    });
    return { fs, streamer };
  }

  it('保存の完了は、メタデータと全チャンクの書き込みが終わってから返す', async () => {
    const { fs } = await open(new THREE.Group(), vi.fn());
    const files = await Promise.all(
      ['meta', 'chunks/0_0', 'chunks/3_0'].map((name) => fs.readFile(`maps_cache/m/${name}.json`)),
    );
    expect(files.every((file) => file !== null)).toBe(true);
  });

  it('頼んだ直後に破棄すると、チャンクを読まない', async () => {
    const { fs, streamer } = await open(new THREE.Group(), vi.fn());
    await streamer.initAt(100, 100);
    const read = vi.spyOn(fs, 'readFile');
    streamer.update({ x: 700, y: 100 }, 0);
    streamer.dispose();
    await streamer.waitForPendingLoads();
    expect(read).not.toHaveBeenCalled();
  });

  it('チャンクを加えると知らせ、加えている間に破棄したら知らせない', async () => {
    const group = new THREE.Group();
    const onAdded = vi.fn();
    const { streamer } = await open(group, onAdded);
    await streamer.initAt(100, 100);
    onAdded.mockClear();
    streamer.update({ x: 700, y: 100 }, 0);
    await streamer.waitForPendingLoads();
    expect(onAdded.mock.calls.map(([added]) => (added as V3ChunkRenderEntry[]).map((e) => e.cx))).toEqual([[3]]);
    onAdded.mockClear();
    const add = group.add.bind(group);
    vi.spyOn(group, 'add').mockImplementation((...objects) => {
      streamer.dispose();
      return add(...objects);
    });
    streamer.update({ x: 100, y: 100 }, 1);
    await streamer.waitForPendingLoads();
    expect(group.add).toHaveBeenCalled();
    expect(onAdded).not.toHaveBeenCalled();
  });
});
