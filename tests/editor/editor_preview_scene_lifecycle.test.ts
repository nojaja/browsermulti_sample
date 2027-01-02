import * as THREE from 'three';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MapProject } from '../../src/domain/schema/mapSchema';
import type { EditorPreviewScene as PreviewScene, EditorPreviewSceneOptions } from '../../src/editor/EditorPreviewScene';
import type { PopulateV3SceneOptions } from '../../src/map/V3SceneBuilder';
import { createTestMapProject } from '../helpers/world/testMapProject';

/** シーン構築の 1 回分の呼び出し */
interface BuildCall {
  keys: string[];
  project: MapProject;
  skipWorldBorder: boolean | undefined;
  append: boolean | undefined;
  cache: unknown;
  signal: AbortSignal;
  /** 作った中身を入れる一時のグループ */
  next: THREE.Group;
}

const mocks = vi.hoisted(() => ({
  populate: vi.fn(),
  glow: vi.fn(),
}));
vi.mock('../../src/map/V3SceneBuilder', () => ({
  CHUNK_CULL_RADIUS_METERS: 380,
  populateV3SceneGroup: mocks.populate,
}));
vi.mock('../../src/map/lighting/NightGlowMesh', () => ({ buildNightGlowMeshInSlices: mocks.glow }));

// 同じワーカーのほかのテストと、差し替えたモジュール・本物のモジュールを混ぜない
vi.resetModules();
const { EditorPreviewScene } = await import('../../src/editor/EditorPreviewScene');
afterAll(() => {
  vi.resetModules();
});

/** 構築の呼び出しの記録と、構築の途中で割り込む処理 */
let calls: BuildCall[] = [];
let during: ((call: BuildCall) => void) | undefined;
/** 全チャンクが共有する形と素材 */
let sharedGeometry: THREE.BufferGeometry;
let sharedMaterial: THREE.Material;

/**
 * 少し待つ（構築が複数フレームに分かれることの代わり）
 * @returns 待ち
 */
const nextFrame = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  calls = [];
  during = undefined;
  sharedGeometry = new THREE.BufferGeometry();
  sharedMaterial = new THREE.Material();
  mocks.populate.mockImplementation(async (next: THREE.Group, project: MapProject, options: PopulateV3SceneOptions) => {
    const preview = options.preview as unknown as { cache: unknown; append: boolean; signal: AbortSignal };
    const keys = [...(options.chunkKeysFilter as Set<string>)];
    const call = { keys, project, skipWorldBorder: options.skipWorldBorder, next, ...preview };
    calls.push(call);
    const entries = keys.map((key) => {
      const [cx, cy] = key.split(',').map(Number);
      const group = new THREE.Group();
      group.add(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.Material()));
      group.add(new THREE.InstancedMesh(sharedGeometry, sharedMaterial, 1));
      next.add(group);
      return { cx, cy, group, nightGlow: { quads: [key], groundAt: vi.fn() } };
    });
    next.userData = { v3ChunkEntries: entries, worldBorderTexture: new THREE.Texture(), build: calls.length };
    await nextFrame();
    during?.(call);
  });
  mocks.glow.mockImplementation(async () => {
    await nextFrame();
    return new THREE.Mesh(new THREE.BufferGeometry(), new THREE.Material());
  });
});

afterEach(() => vi.resetAllMocks());

/**
 * プレビューを作る
 * @param options シーンの指定
 * @returns プレビューと、表示の通知
 */
function setup(options: EditorPreviewSceneOptions = { loadRadiusMeters: 200 }) {
  const onReady = vi.fn();
  return { preview: new EditorPreviewScene({ nightLights: true }, onReady, options), onReady };
}

/** 表示中のチャンク */
interface Entry {
  cx: number;
  cy: number;
  group: THREE.Group;
  nightGlow?: unknown;
}

/**
 * 表示中のチャンク
 * @param preview プレビュー
 * @returns チャンク
 */
const entriesOf = (preview: PreviewScene) => (preview.group.userData.v3ChunkEntries ?? []) as Entry[];

/**
 * 表示中のチャンクのキー
 * @param preview プレビュー
 * @returns キー（並べ替え済み）
 */
const keysOf = (preview: PreviewScene) =>
  entriesOf(preview)
    .map((e) => `${e.cx},${e.cy}`)
    .sort();

const ROW = createTestMapProject({ chunksX: 12, chunksY: 1 });

describe('エディタプレビューのシーン構築の呼び出し', () => {
  it('最初だけ全域の部品も作り、次からは足りないチャンクだけを追加で作る', async () => {
    const { preview } = setup();
    await preview.update(ROW, 300, 100);
    await preview.update(ROW, 500, 100);
    expect(calls.map(({ keys, append, skipWorldBorder }) => ({ keys, append, skipWorldBorder }))).toEqual([
      { keys: ['0,0', '1,0', '2,0'], append: false, skipWorldBorder: false },
      { keys: ['3,0'], append: true, skipWorldBorder: true },
    ]);
    expect(calls[1].cache).toBe(calls[0].cache);
    // 全域の情報は最初に作ったものを使い続ける
    expect(preview.group.userData.build).toBe(1);
  });

  it('片付けた後は、使い回しを捨てて全域の部品から作り直す', async () => {
    const { preview } = setup();
    await preview.update(ROW, 300, 100);
    preview.clear();
    await preview.update(ROW, 300, 100);
    expect(calls[1]).toMatchObject({ append: false, skipWorldBorder: false });
    expect(calls[1].cache).not.toBe(calls[0].cache);
  });

  it('足りないチャンクが無ければ作らずに、範囲の外だけを外して知らせる', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    for (const progressive of [false, true]) {
      const { preview, onReady } = setup({ loadRadiusMeters: 200, progressive });
      await preview.update(ROW, 500, 100);
      const [built, ready] = [calls.length, onReady.mock.calls.length];
      await preview.update(ROW, 501, 100);
      expect(calls).toHaveLength(built);
      expect(onReady).toHaveBeenCalledTimes(ready + 1);
      expect(keysOf(preview)).toEqual(['2,0', '3,0']);
    }
    expect(error).not.toHaveBeenCalled();
  });

  it('表示範囲が空になった後に戻っても、全域の部品は作り直さない', async () => {
    const { preview } = setup({ loadRadiusMeters: 90 });
    await preview.update(ROW, 100, 100);
    await preview.update(ROW, 200, 100);
    expect(keysOf(preview)).toEqual([]);
    await preview.update(ROW, 300, 100);
    expect(calls.map((c) => c.append)).toEqual([false, true]);
  });

  it('1 つずつ出す途中で止めても、出したチャンクへ続きを追加する', async () => {
    const { preview, onReady } = setup({ loadRadiusMeters: 200, progressive: true });
    onReady.mockImplementationOnce(() => preview.pause());
    await preview.update(ROW, 300, 100);
    expect(calls).toHaveLength(1);
    await preview.update(ROW, 300, 100);
    expect(calls.map((c) => [c.keys, c.append])).toEqual([
      [['1,0'], false],
      [['0,0'], true],
      [['2,0'], true],
    ]);
  });

  it('マップの外を見ているときは、最も近い端のチャンクから出す', async () => {
    const square = createTestMapProject({ chunksX: 3, chunksY: 3 });
    for (const [x, y, first] of [
      [700, 300, '2,1'],
      [300, 700, '1,2'],
    ] as const) {
      calls = [];
      await setup({ loadRadiusMeters: 400, progressive: true }).preview.update(square, x, y);
      expect(calls[0].keys).toEqual([first]);
    }
  });

  it('保持する範囲は、注視点のチャンクの中心から左右同じ距離にする', async () => {
    const { preview } = setup({ loadRadiusMeters: 100, unloadRadiusMeters: 200 });
    for (const x of [100, 300, 500]) await preview.update(ROW, x, 100);
    expect(keysOf(preview)).toEqual(['1,0', '2,0']);
  });
});

describe('エディタプレビューの構築の中断', () => {
  it('構築中に動かすと、作りかけを捨てて最新の範囲だけを表示する', async () => {
    const { preview, onReady } = setup();
    let second: Promise<void> | undefined | null = null;
    const dropped = vi.fn();
    during = vi.fn((call: BuildCall) => {
      during = undefined;
      call.next.traverse((o) => {
        if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh)) {
          o.geometry.addEventListener('dispose', dropped);
        }
      });
      second = preview.update(ROW, 1500, 100);
      expect(call.signal.aborted).toBe(true);
    });
    await preview.update(ROW, 300, 100);
    expect(second).toBeUndefined();
    expect(dropped).toHaveBeenCalledTimes(3);
    expect(onReady).toHaveBeenCalledOnce();
    expect(keysOf(preview)).toEqual(['6,0', '7,0', '8,0']);
  });

  it('構築中に一時停止すると中断を伝え、作りかけを表示しない', async () => {
    const { preview, onReady } = setup();
    during = vi.fn(() => preview.pause());
    await preview.update(ROW, 300, 100);
    expect(calls[0].signal.aborted).toBe(true);
    expect(onReady).not.toHaveBeenCalled();
    expect(keysOf(preview)).toEqual([]);
  });

  it('最初のマップを出し終える前に別のマップへ替えると、前のマップのチャンクを残さない', async () => {
    const { preview, onReady } = setup({ loadRadiusMeters: 200, progressive: true });
    const other = createTestMapProject({ chunksX: 12, chunksY: 1 });
    onReady.mockImplementationOnce(() => {
      void preview.update(other, 300, 100);
      expect(keysOf(preview)).toEqual([]);
    });
    await preview.update(ROW, 300, 100);
    expect(calls.filter((c) => c.project === other).map((c) => c.keys[0])).toEqual(['1,0', '0,0', '2,0']);
    expect(keysOf(preview)).toEqual(['0,0', '1,0', '2,0']);
  });

  it('何も始めていなければ、止めても昼夜を替えても何も起きない', () => {
    const { preview } = setup();
    expect(() => preview.pause()).not.toThrow();
    expect(preview.setNightLighting(true)).toBeUndefined();
    expect(preview.setNightLighting(false)).toBeUndefined();
    expect(calls).toHaveLength(0);
  });
});

describe('エディタプレビューの GPU リソースの解放', () => {
  it('外したチャンクだけのものを解放し、残るチャンクと共有するものは残す', async () => {
    const { preview } = setup();
    await preview.update(ROW, 300, 100);
    const [gone, kept] = [0, 2].map((cx) => {
      const group = entriesOf(preview).find((e) => e.cx === cx)?.group;
      const [mesh, instanced] = (group?.children ?? []) as [THREE.Mesh, THREE.InstancedMesh];
      return {
        geometry: vi.spyOn(mesh.geometry, 'dispose'),
        material: vi.spyOn(mesh.material as THREE.Material, 'dispose'),
        instances: vi.spyOn(instanced, 'dispose'),
      };
    });
    const shared = [vi.spyOn(sharedGeometry, 'dispose'), vi.spyOn(sharedMaterial, 'dispose')];
    await preview.update(ROW, 500, 100);
    for (const spy of Object.values(gone)) expect(spy).toHaveBeenCalledOnce();
    for (const spy of [...Object.values(kept), ...shared]) expect(spy).not.toHaveBeenCalled();
    preview.clear();
    for (const spy of [...Object.values(kept), ...shared]) expect(spy).toHaveBeenCalled();
  });

  it('マップの外周の絵は表示中は残し、片付けると解放する。追加の構築で余った絵はすぐ解放する', async () => {
    const { preview } = setup();
    const disposals: number[] = [];
    during = vi.fn(({ next }) => {
      const build = next.userData.build as number;
      (next.userData.worldBorderTexture as THREE.Texture).addEventListener('dispose', () => disposals.push(build));
    });
    await preview.update(ROW, 300, 100);
    expect(disposals).toEqual([]);
    await preview.update(ROW, 500, 100);
    expect(disposals).toEqual([2]);
    preview.clear();
    expect(disposals).toEqual([2, 1]);
    expect(preview.group.userData).toEqual({});
  });
});

describe('エディタプレビューの夜の照明の中断', () => {
  /**
   * 照明の付いたチャンクの列
   * @param preview プレビュー
   * @returns 列
   */
  const lit = (preview: PreviewScene) =>
    entriesOf(preview)
      .filter((e) => e.nightGlow === undefined)
      .map((e) => e.cx)
      .sort();

  it('照明を付け終えてから完了を知らせる', async () => {
    const { preview } = setup();
    await preview.update(ROW, 300, 100);
    await preview.setNightLighting(true);
    expect(calls[0].signal.aborted).toBe(false);
    expect(lit(preview)).toEqual([0, 1, 2]);
  });

  it('構築中に昼夜が変わらなければ、進行中の処理を返す', async () => {
    const { preview } = setup();
    const work = preview.update(ROW, 300, 100);
    expect(preview.setNightLighting(false)).toBe(work);
    await work;
    expect(preview.setNightLighting(false)).toBeUndefined();
  });

  it('チャンクの構築中に昼へ戻っても、構築は中断しない', async () => {
    const { preview } = setup();
    during = vi.fn(() => {
      void preview.setNightLighting(true);
      void preview.setNightLighting(false);
    });
    await preview.update(ROW, 300, 100);
    expect(calls[0].signal.aborted).toBe(false);
    expect(calls).toHaveLength(1);
    expect(mocks.glow).not.toHaveBeenCalled();
  });

  it('照明の生成中に昼へ戻ると中断を伝え、できた照明を解放して残りを作らない', async () => {
    const { preview } = setup();
    await preview.update(ROW, 300, 100);
    const geometry = new THREE.BufferGeometry();
    const dispose = vi.spyOn(geometry, 'dispose');
    mocks.glow.mockImplementation(async (_quads: unknown, _ground: unknown, signal: AbortSignal) => {
      await nextFrame();
      void preview.setNightLighting(false);
      expect(signal.aborted).toBe(true);
      return new THREE.Mesh(geometry);
    });
    await preview.setNightLighting(true);
    expect(mocks.glow).toHaveBeenCalledOnce();
    expect(dispose).toHaveBeenCalledOnce();
    expect(lit(preview)).toEqual([]);
  });

  it('照明を 1 つ付けたところで昼へ戻ると、次の照明の生成を始めない', async () => {
    const { preview, onReady } = setup();
    await preview.update(ROW, 300, 100);
    onReady.mockImplementationOnce(() => void preview.setNightLighting(false));
    await preview.setNightLighting(true);
    expect(mocks.glow).toHaveBeenCalledOnce();
    expect(lit(preview)).toEqual([1]);
  });

  it('照明の生成中に昼へ戻してすぐ夜にすると、続きの照明を付け直す', async () => {
    const { preview } = setup();
    await preview.update(ROW, 300, 100);
    mocks.glow.mockImplementationOnce(async () => {
      await nextFrame();
      void preview.setNightLighting(false);
      void preview.setNightLighting(true);
      return null;
    });
    await preview.setNightLighting(true);
    expect(lit(preview)).toEqual([0, 1, 2]);
  });
});
