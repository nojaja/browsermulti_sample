import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { MapObjectPlacement, MapProject } from '../../src/domain/schema/mapSchema';
import { EditorPreviewScene, type EditorPreviewSceneOptions } from '../../src/editor/EditorPreviewScene';
import type { V3ChunkRenderEntry } from '../../src/map/V3SceneBuilder';
import { buildParkTileRoles, createTestMapProject } from '../helpers/world/testMapProject';

/**
 * 表示中のチャンク
 * @param preview プレビュー
 * @returns チャンクの一覧
 */
const entriesOf = (preview: EditorPreviewScene): V3ChunkRenderEntry[] => preview.group.userData.v3ChunkEntries ?? [];

/**
 * 表示中のチャンクのキー
 * @param preview プレビュー
 * @returns キー（取り付けた順）
 */
const keysOf = (preview: EditorPreviewScene): string[] => entriesOf(preview).map((e) => `${e.cx},${e.cy}`);

/**
 * 公園だけの横並びのマップ（チャンクごとに街灯を 1 つ置く）
 * @param chunksX 横のチャンク数
 * @param chunksY 縦のチャンク数
 * @returns マップ
 */
function lampRow(chunksX: number, chunksY = 1): MapProject {
  const objects = Array.from({ length: chunksX * chunksY }, (_, i) => ({
    id: `lamp${i}`,
    kind: 'lamp',
    x: (i % chunksX) * 200 + 100,
    y: Math.floor(i / chunksX) * 200 + 100,
    z: 0,
  })) as MapObjectPlacement[];
  return createTestMapProject({ chunksX, chunksY, tileRoles: buildParkTileRoles(chunksX, chunksY), objects });
}

/**
 * 照明の付いたチャンクの列
 * @param preview プレビュー
 * @returns チャンクの列番号
 */
const litColumns = (preview: EditorPreviewScene): number[] =>
  entriesOf(preview)
    .filter((e) => e.group.getObjectByName('nightGlow'))
    .map((e) => e.cx);

/**
 * プレビューと、通知のたびに記録した値
 * @param record 通知のたびに記録する値
 * @param options シーンの指定
 * @returns プレビューと記録
 */
function recorded<T>(record: (preview: EditorPreviewScene) => T, options: EditorPreviewSceneOptions = {}) {
  const log: T[] = [];
  const preview: EditorPreviewScene = new EditorPreviewScene(
    { nightLights: true },
    vi.fn(() => log.push(record(preview))),
    options,
  );
  return { preview, log };
}

describe('構築する範囲', () => {
  const p = createTestMapProject({ chunksX: 5, chunksY: 4 });

  it.each([
    ['ちょうど半径の中心を含む', 500, 500, ['1,1', '2,1', '3,1', '1,2', '2,2', '3,2', '1,3', '2,3', '3,3']],
    ['右へずれると左端が外れる', 501, 500, ['2,1', '3,1', '2,2', '3,2', '2,3', '3,3']],
    ['左へずれると右端が外れる', 499, 500, ['1,1', '2,1', '1,2', '2,2', '1,3', '2,3']],
    ['下へずれると上端が外れる', 500, 501, ['1,2', '2,2', '3,2', '1,3', '2,3', '3,3']],
    ['マップの外は含まない', 0, 0, ['0,0']],
  ])('%s', async (_, x, y, keys) => {
    const preview = new EditorPreviewScene({}, vi.fn(), { loadRadiusMeters: 200 });
    await preview.update(p, x, y);
    expect(keysOf(preview).sort()).toEqual([...keys].sort());
  });

  it('保持する半径が構築する半径より小さい指定では、構築する半径まで保持する', async () => {
    const preview = new EditorPreviewScene({}, vi.fn(), { loadRadiusMeters: 200, unloadRadiusMeters: 10 });
    await preview.update(p, 500, 500);
    await preview.update(p, 501, 500);
    expect(keysOf(preview)).toHaveLength(6);
  });

  it('保持する半径の中のチャンクは、縦に離れても残す', async () => {
    const preview = new EditorPreviewScene({}, vi.fn(), { loadRadiusMeters: 100, unloadRadiusMeters: 200 });
    for (const [x, y] of [
      [100, 100],
      [300, 100],
      [300, 300],
      [300, 500],
    ])
      await preview.update(p, x, y);
    expect(keysOf(preview).sort()).toEqual(['1,1', '1,2']);
  });
});

describe('構築の順番と取り外し', () => {
  it('1 つずつ出すときは、注視点に近いチャンクから出し、終わったら範囲の外を外す', async () => {
    const { preview, log } = recorded(keysOf, { loadRadiusMeters: 400, progressive: true });
    const p = createTestMapProject({ chunksX: 12, chunksY: 1 });
    await preview.update(p, 900, 100);
    expect(log.map((keys) => keys.at(-1))).toEqual(['4,0', '3,0', '5,0', '2,0', '6,0']);
    await preview.update(p, 1300, 100);
    expect(log.slice(5).map((keys) => keys.length)).toEqual([6, 7]);
    expect(keysOf(preview).sort()).toEqual(['4,0', '5,0', '6,0', '7,0', '8,0']);
    expect(preview.group.children.filter((c) => entriesOf(preview).some((e) => e.group === c))).toHaveLength(5);
  });

  it('縦に並ぶチャンクも、注視点に近い順に出す', async () => {
    const { preview, log } = recorded(keysOf, { loadRadiusMeters: 400, progressive: true });
    await preview.update(createTestMapProject({ chunksX: 1, chunksY: 6 }), 100, 500);
    expect(log.map((keys) => keys.at(-1))).toEqual(['0,2', '0,1', '0,3', '0,0', '0,4']);
  });

  it('外したチャンクの形だけを解放し、使い続ける素材は残す', async () => {
    const preview = new EditorPreviewScene({}, vi.fn(), { loadRadiusMeters: 200 });
    const p = lampRow(8);
    await preview.update(p, 300, 100);
    /**
     * チャンクの中のメッシュ
     * @param cx 列
     * @returns メッシュ
     */
    const meshes = (cx: number) => {
      const found: THREE.Mesh[] = [];
      entriesOf(preview)
        .find((e) => e.cx === cx)
        ?.group.traverse((o) => {
          if (o instanceof THREE.Mesh) found.push(o);
        });
      return found;
    };
    const [gone, kept] = [meshes(0), meshes(2)];
    expect(gone.length).toBeGreaterThan(0);
    const goneGeometry = gone.map((m) => vi.spyOn(m.geometry, 'dispose'));
    const keptGeometry = kept.map((m) => vi.spyOn(m.geometry, 'dispose'));
    const shared = new Set(kept.flatMap((m) => [m.material].flat()));
    const sharedDispose = [...shared].map((m) => vi.spyOn(m, 'dispose'));
    const own = gone.flatMap((m) => [m.material].flat()).filter((m) => !shared.has(m));
    const ownDispose = own.map((m) => vi.spyOn(m, 'dispose'));
    await preview.update(p, 500, 100);
    for (const spy of [...goneGeometry, ...ownDispose]) expect(spy).toHaveBeenCalled();
    for (const spy of [...keptGeometry, ...sharedDispose]) expect(spy).not.toHaveBeenCalled();
    preview.clear();
    for (const spy of [...keptGeometry, ...sharedDispose]) expect(spy).toHaveBeenCalled();
    expect(preview.group.userData).toEqual({});
  });

  it('違うマップを渡すと、前の表示をすぐに片付けてから作り直す', async () => {
    const preview = new EditorPreviewScene({}, vi.fn());
    await preview.update(lampRow(2), 100, 100);
    const pending = preview.update(lampRow(1), 100, 100);
    expect(preview.group.children).toHaveLength(0);
    await pending;
    expect(keysOf(preview)).toEqual(['0,0']);
  });

  it('範囲から一度すべて外れても、戻ったときに共通の部品を二重に作らない', async () => {
    const preview = new EditorPreviewScene({}, vi.fn(), { loadRadiusMeters: 90 });
    const p = lampRow(3);
    await preview.update(p, 100, 100);
    const count = preview.group.children.length;
    await preview.update(p, 200, 100);
    expect(keysOf(preview)).toEqual([]);
    await preview.update(p, 100, 100);
    expect(preview.group.children).toHaveLength(count);
  });

  it('構築に失敗したら呼び出し元へ伝え、直した後に同じ位置からやり直せる', async () => {
    const preview = new EditorPreviewScene({}, vi.fn());
    const p = lampRow(1);
    const { nodes } = p;
    Object.assign(p, { nodes: null });
    await expect(preview.update(p, 100, 100)).rejects.toThrow();
    p.nodes = nodes;
    await preview.update(p, 100, 100);
    expect(keysOf(preview)).toEqual(['0,0']);
  });
});

describe('夜の照明', () => {
  it('表示中のチャンクへ、注視点に近い順で 1 つずつ付ける', async () => {
    const { preview, log } = recorded(litColumns, { loadRadiusMeters: 400 });
    await preview.update(lampRow(5), 500, 100);
    expect(log).toEqual([[]]);
    await preview.setNightLighting(true);
    expect(log.slice(1)).toEqual([[2], [1, 2], [1, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3, 4]]);
    // 付け終えたチャンクには二度付けない
    await preview.setNightLighting(false);
    await preview.setNightLighting(true);
    expect(log).toHaveLength(6);
  });

  it('縦に並ぶチャンクも、注視点に近い順に付ける', async () => {
    /**
     * 照明の付いたチャンクの行
     * @param preview プレビュー
     * @returns 行番号
     */
    const litRows = (preview: EditorPreviewScene) =>
      entriesOf(preview)
        .filter((e) => e.group.getObjectByName('nightGlow'))
        .map((e) => e.cy);
    const { preview, log } = recorded(litRows, { loadRadiusMeters: 400 });
    await preview.update(lampRow(1, 3), 100, 500);
    await preview.setNightLighting(true);
    expect(log.slice(1)).toEqual([[2], [1, 2], [0, 1, 2]]);
  });

  it('照明を使わない設定では何もしない', async () => {
    const onReady = vi.fn();
    const preview = new EditorPreviewScene({}, onReady);
    await preview.update(lampRow(1), 100, 100);
    expect(preview.setNightLighting(true)).toBeUndefined();
    expect(onReady).toHaveBeenCalledOnce();
  });

  it('マップを渡す前に夜になっても、渡した後に照明まで作る', async () => {
    const { preview, log } = recorded(litColumns);
    expect(preview.setNightLighting(true)).toBeUndefined();
    await preview.update(lampRow(1), 100, 100);
    expect(log).toEqual([[], [0]]);
  });

  it('途中で昼に戻ると、残りの照明は作らない', async () => {
    const { preview, log } = recorded(
      (p) => {
        const lit = litColumns(p);
        if (lit.length === 1) void p.setNightLighting(false);
        return lit;
      },
      { loadRadiusMeters: 400 },
    );
    await preview.update(lampRow(5), 500, 100);
    await preview.setNightLighting(true);
    expect(log).toEqual([[], [2]]);
    expect(entriesOf(preview)).toHaveLength(5);
  });

  it('形の構築中に昼に戻っても、チャンクの表示は最後まで進める', async () => {
    const { preview, log } = recorded(litColumns);
    const pending = preview.update(lampRow(1), 100, 100);
    void preview.setNightLighting(true);
    void preview.setNightLighting(false);
    await pending;
    expect(log).toEqual([[]]);
    expect(keysOf(preview)).toEqual(['0,0']);
  });

  it('照明を付けている間に動かすと、新しい範囲を作り直してから続きの照明を付ける', async () => {
    const p = lampRow(8);
    let moved = false;
    const { preview, log } = recorded(
      (scene) => {
        const lit = litColumns(scene);
        if (lit.length === 1 && !moved) {
          moved = true;
          void scene.update(p, 700, 100);
        }
        return lit;
      },
      { loadRadiusMeters: 200 },
    );
    await preview.update(p, 500, 100);
    await preview.setNightLighting(true);
    expect(keysOf(preview).sort()).toEqual(['2,0', '3,0', '4,0']);
    expect(log.at(-1)?.sort()).toEqual([2, 3, 4]);
  });
});
