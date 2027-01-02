// @vitest-environment happy-dom
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { V4MapMeta } from '../../src/domain/map/v4ChunkArchive';
import type { MapProject } from '../../src/domain/schema/mapSchema';
import { deleteEditorOpfsMap, loadEditorOpfsMap, saveEditorOpfsMap } from '../../src/editor/EditorOpfsController';
import {
  computeEditorOrbitDelta,
  createEditorPreviewCameraRig,
  pickPreviewGroundPoint,
} from '../../src/editor/EditorPreviewCamera';
import {
  buildEditorScreenshotFilename,
  downloadDataUrl,
  mountEditorScreenshotButton,
} from '../../src/editor/EditorScreenshot';
import { buildEditorUrlSearch, type EditorUrlState, parseEditorUrlState } from '../../src/editor/EditorUrlState';
import { collectLinterIssues, edgeHandleShape, edgeHandles } from '../../src/editor/GraphEditOps';
import { type EditorCommand, MapEditorStore } from '../../src/editor/MapEditorStore';
import * as storage from '../../src/map/storage/opfsMapStorage';
import {
  InMemoryMapFsAdapter,
  resetV4MapStorageAdapter,
  setV4MapStorageAdapter,
} from '../../src/map/storage/opfsMapStorage';
import * as bridge from '../../src/map/V3RuntimeBridge';
import { gedge, gnode } from '../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../helpers/world/testMapProject';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('線の操作点', () => {
  it('実際の操作点の後に、隣り合う点の中間の操作点を並べる', () => {
    const edge = gedge('e', 'a', 'b', {
      controlPoints: [
        [10, 0],
        [10, 20],
      ],
    });
    expect(edgeHandles(edge, { x: 0, y: 0 }, { x: 30, y: 40 })).toEqual([
      { x: 10, y: 0, isVirtual: false, index: 0 },
      { x: 10, y: 20, isVirtual: false, index: 1 },
      { x: 5, y: 0, isVirtual: true, index: 0 },
      { x: 10, y: 10, isVirtual: true, index: 1 },
      { x: 20, y: 30, isVirtual: true, index: 2 },
    ]);
    expect([edgeHandleShape(edge), edgeHandleShape({ ...edge, geometryType: 'spline' })]).toEqual([
      'circle',
      'diamond',
    ]);
  });
});

describe('マップの指摘一覧', () => {
  const rail = { kind: 'rail', roadProfile: 'R1_1L' } as const;

  it('つながっていない点と、鉄道の急な角・交差点の指定を、場所と選ぶ対象つきで知らせる', () => {
    const project = createTestMapProject({
      chunksX: 1,
      chunksY: 1,
      nodes: [
        gnode('a', 0, 0),
        gnode('b', 100, 0, { override: 'scramble' }),
        gnode('c', 100, 100, { override: 'none' }),
        gnode('x', 5, 6, { override: 'scramble' }),
      ],
      edges: [gedge('r1', 'a', 'b', rail), gedge('r2', 'b', 'c', rail)],
    });
    const issues = collectLinterIssues({ ...project, terrainCells: [] });
    expect(issues).toEqual([
      {
        severity: 'warning',
        code: 'DISCONNECTED_NODE',
        msg: '未接続ノード: x',
        x: 5,
        y: 6,
        target: { kind: 'node', id: 'x' },
      },
      {
        severity: 'error',
        code: 'RAIL_SHARP_ANGLE',
        msg: '鉄道カーブ角が急すぎます (90° < 120°): b',
        x: 100,
        y: 0,
        target: { kind: 'node', id: 'b' },
      },
      {
        severity: 'warning',
        code: 'RAIL_JUNCTION_NOT_NONE',
        msg: '鉄道ノードの交差点は「なし（接続・分岐点）」のみです: b',
        x: 100,
        y: 0,
        target: { kind: 'node', id: 'b' },
      },
    ]);
  });

  it('地形があるときは、道路が崖を坂に変えた場所も知らせる', () => {
    const nodes = [gnode('W', 20, 100), gnode('E', 180, 100)];
    /**
     * 東半分が 8m 高い崖
     * @param gx 地形セルの列
     * @returns 地形セル
     */
    const configureCell = (gx: number) => ({ z: gx < 4 ? 0 : 8, slopeEast: false, slopeSouth: false });
    const project = createTestMapProject({
      chunksX: 1,
      chunksY: 1,
      nodes,
      edges: [gedge('r', 'W', 'E')],
      configureCell,
    });
    const cliff = collectLinterIssues(project).filter((i) => i.code === 'CLIFF_RAMP');
    expect(cliff.length).toBeGreaterThan(0);
    expect(cliff[0]).toMatchObject({ severity: 'info', msg: '道路警告: CLIFF_RAMP' });
    expect(collectLinterIssues({ ...project, terrainCells: [] }).some((i) => i.code === 'CLIFF_RAMP')).toBe(false);
  });
});

describe('画面の状態と URL', () => {
  it.each<[string, EditorUrlState]>([
    ['?view=meta', { view: 'meta' }],
    ['?view=2d&zoom=0.5&map=%20town%20', { view: '2d', zoom: 0.5, map: 'town' }],
    ['?map=%20&x=%20&y=&time=0&yaw=-5&tilt=0', { time: 0, yaw: -5, tilt: 0 }],
    ['?h=0&zoom=-1&x=Infinity&y=-3', { y: -3 }],
    ['?view=&cam=', {}],
  ])('%s を読み取る', (search, expected) => {
    expect(parseEditorUrlState(search)).toEqual(expected);
    expect(parseEditorUrlState(new URLSearchParams(search))).toEqual(expected);
  });

  it.each<[string, string, EditorUrlState, string]>([
    ['何も無ければ空にする', '', {}, ''],
    [
      '見ている場所を 0.1m 単位で残す',
      '?keep=1',
      { view: 'meta', x: 1.26, y: -2.34 },
      '?keep=1&view=meta&x=1.3&y=-2.3',
    ],
    [
      '2D の表示倍率を 0.01 単位で残し、3D だけの項目は消す',
      '?cam=free&h=60&yaw=1&tilt=2&time=3&map=old',
      { view: '2d', zoom: 1.256, cam: 'free', h: 10, yaw: 5, tilt: 6, time: 7 },
      '?view=2d&zoom=1.26',
    ],
    ['2D 以外では表示倍率を消す', '?zoom=3', { view: 'meta', zoom: 2 }, '?view=meta'],
    [
      '3D の時刻は 0.01 時間単位で残し、表示倍率は消す',
      '?zoom=3',
      { view: '3d', cam: 'free', h: 60, yaw: 0, tilt: 1.25, time: 12.345, zoom: 2 },
      '?view=3d&cam=free&h=60&yaw=0&tilt=1.3&time=12.35',
    ],
    ['高さと倍率は正の値だけ残す', '?h=5', { view: '3d', h: 0 }, '?view=3d'],
    ['視点の種類が無ければ消す', '?cam=free&time=5', { view: '3d', yaw: 3, time: null }, '?view=3d'],
    ['数にならない値は消す', '?x=1', { x: Number.NaN }, ''],
  ])('%s', (_label, current, state, expected) => {
    expect(buildEditorUrlSearch(current, state)).toBe(expected);
  });

  it('渡されたクエリの元のオブジェクトは書き換えない', () => {
    const params = new URLSearchParams('?a=1');
    buildEditorUrlSearch(params, { view: '2d' });
    expect(params.toString()).toBe('a=1');
  });
});

describe('スクリーンショット', () => {
  it('ID が無いマップは map という名前にする', () => {
    expect(buildEditorScreenshotFilename('', 1.4, 2.5, 3.6)).toBe('editor_map_x1_y3_h4.png');
  });

  it('画像をファイル名つきで保存する', () => {
    const clicked: Array<[string, string]> = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push([this.href, this.download]);
    });
    downloadDataUrl('data:image/png;base64,AAA', 'shot.png');
    expect(clicked).toEqual([['data:image/png;base64,AAA', 'shot.png']]);
  });

  it('ボタンを押すと 1 度だけ撮り、背後の画面には伝えず、選択も外す', () => {
    const container = document.createElement('div');
    document.body.append(container);
    const [onCapture, behind] = [vi.fn(), vi.fn()];
    container.addEventListener('click', behind);
    const button = mountEditorScreenshotButton(container, onCapture);
    button.focus();
    button.click();
    expect(onCapture).toHaveBeenCalledTimes(1);
    expect(behind).not.toHaveBeenCalled();
    expect(document.activeElement).not.toBe(button);
    expect(container.outerHTML).toMatchSnapshot();
    container.remove();
  });
});

describe('3D プレビューの視点', () => {
  it('ドラッグ 1px で方位を 0.3°、俯角を 0.25° 動かし、画面の下半分では左右を逆にする', () => {
    const degrees = Math.PI / 180;
    // 上端 100・高さ 200 の画面なので、境目は 200
    for (const [y, sign] of [
      [199, 1],
      [200, -1],
    ]) {
      const delta = computeEditorOrbitDelta(10, 20, y, 100, 200);
      expect(delta.deltaYawRad).toBeCloseTo(3 * degrees * sign, 9);
      expect(delta.deltaTiltRad).toBeCloseTo(-5 * degrees, 9);
    }
  });

  it('高さは 60〜800m に収める', () => {
    const rig = createEditorPreviewCameraRig(1, 'free', 300);
    expect(rig.getHeight()).toBe(300);
    for (let i = 0; i < 100; i++) rig.zoom(100);
    expect(rig.getHeight()).toBe(800);
  });

  describe('画面の位置から地面を求める', () => {
    const RECT = { left: 10, top: 20, width: 200, height: 100 };

    /**
     * (100, 50, 200) から 45° 下を見るカメラ
     * @param pitch 見下ろす角度 [度]
     * @returns カメラ
     */
    function cameraAt(pitch = 45): THREE.PerspectiveCamera {
      const camera = new THREE.PerspectiveCamera(90, 2, 0.1, 1000);
      camera.position.set(100, 50, 200);
      camera.rotation.x = -THREE.MathUtils.degToRad(pitch);
      camera.updateMatrixWorld();
      return camera;
    }

    it('画面の中央は、視線が高さ 0 の面に当たる点になる', () => {
      const point = pickPreviewGroundPoint(cameraAt(), 110, 70, RECT);
      expect([point?.x, point?.y]).toEqual([expect.closeTo(100, 4), expect.closeTo(150, 4)]);
    });

    it('画面の端は、画角の分だけ視線を傾ける', () => {
      // 下端は真下、左端は 45° 見下ろしたまま横へ 2 倍
      const bottom = pickPreviewGroundPoint(cameraAt(), 110, 120, RECT);
      expect([bottom?.x, bottom?.y]).toEqual([expect.closeTo(100, 4), expect.closeTo(200, 4)]);
      const left = pickPreviewGroundPoint(cameraAt(), 10, 70, RECT);
      expect([left?.x, left?.y]).toEqual([expect.closeTo(100 - 2 * Math.hypot(50, 50), 3), expect.closeTo(150, 4)]);
    });

    it('地形があれば、その高さに合わせて 3 回求め直す', () => {
      const heightAt = vi.fn((_x: number, y: number) => (200 - y) / 2);
      const point = pickPreviewGroundPoint(cameraAt(), 110, 70, RECT, heightAt);
      // 高さ 0 → 奥へ 50m、高さ 25 → 25m、高さ 12.5 → 37.5m
      expect(point?.y).toBeCloseTo(162.5, 4);
      expect(heightAt.mock.calls[0]).toEqual([expect.closeTo(100, 4), expect.closeTo(150, 4)]);
    });

    it.each<[string, number, typeof RECT, (() => number) | undefined]>([
      ['水平を見ている', 0, RECT, undefined],
      ['ほぼ水平で、当たる点が 100km 以上先になる', 0.003, RECT, undefined],
      ['空を見ている', -30, RECT, undefined],
      ['地面がカメラより高い', 45, RECT, () => 60],
      ['画面に幅が無い', 45, { ...RECT, width: 0 }, undefined],
      ['画面に高さが無い', 45, { ...RECT, height: 0 }, undefined],
    ])('%sときは null にする', (_label, pitch, rect, heightAt) => {
      expect(pickPreviewGroundPoint(cameraAt(pitch), 110, 70, rect, heightAt)).toBeNull();
    });
  });
});

describe('編集の履歴', () => {
  /**
   * 名前を変える編集
   * @param before 変更前
   * @param after 変更後
   * @returns 編集
   */
  function rename(before: string, after: string): EditorCommand {
    return {
      execute: vi.fn((p) => ({ ...p, spec: { ...p.spec, name: after } })),
      undo: vi.fn((p) => ({ ...p, spec: { ...p.spec, name: before } })),
    };
  }

  /**
   * 名前が A のマップの編集を始める
   * @returns ストアと、現在の名前を返す処理
   */
  function openStore() {
    const project = createTestMapProject({ chunksX: 1, chunksY: 1 });
    project.spec.name = 'A';
    const store = new MapEditorStore(project);
    return { project, store, name: vi.fn(() => store.getProject().spec.name) };
  }

  it('渡したマップを後から変えても、編集中のマップは変わらない', () => {
    const { project, name } = openStore();
    project.spec.name = 'Z';
    expect(name()).toBe('A');
  });

  it('取り消した後に別の編集をすると、やり直せなくなる', () => {
    const { store, name } = openStore();
    expect([store.undo(), store.redo()]).toEqual([false, false]);
    store.applyCommand(rename('A', 'B'));
    expect([store.undo(), name()]).toEqual([true, 'A']);
    expect([store.redo(), name()]).toEqual([true, 'B']);
    expect([store.undo(), name()]).toEqual([true, 'A']);
    store.applyCommand(rename('A', 'C'));
    expect([store.redo(), name()]).toEqual([false, 'C']);
  });

  it('ドラッグ中の変更を 1 回の取り消しにまとめ、やり直しの履歴を消す', () => {
    const { store, name } = openStore();
    store.applyCommand(rename('A', 'B'));
    store.undo();
    store.beginDragTransaction();
    expect(store.isInDragTransaction()).toBe(true);
    for (const next of ['C', 'D']) store.applyTransient((p) => ({ ...p, spec: { ...p.spec, name: next } }));
    expect(store.commitDragTransaction()).toBe(true);
    expect(store.isInDragTransaction()).toBe(false);
    expect(store.redo()).toBe(false);
    expect([store.undo(), name()]).toEqual([true, 'A']);
    expect([store.redo(), name()]).toEqual([true, 'D']);
    // 復元したマップを直接変えても、履歴の中身は変わらない
    store.getProject().spec.name = 'Z';
    store.undo();
    store.getProject().spec.name = 'Z';
    expect([store.redo(), name()]).toEqual([true, 'D']);
    expect([store.undo(), name()]).toEqual([true, 'A']);
  });

  it('ドラッグの記録は、変えていない地形セルを複製せずに共有する', () => {
    const { store } = openStore();
    const { terrainCells } = store.getProject();
    store.beginDragTransaction();
    store.applyTransient((p) => ({ ...p, spec: { ...p.spec, name: 'B' } }));
    store.commitDragTransaction();
    store.undo();
    expect(store.getProject().terrainCells).toBe(terrainCells);
    store.redo();
    expect(store.getProject().terrainCells).toBe(terrainCells);
  });

  it('同じ内容に作り直しただけのドラッグは変更とみなさず、要素の増減と値の違いは変更とみなす', () => {
    const { store } = openStore();
    /**
     * 地形セルを差し替えるドラッグを 1 回行う
     * @param edit 差し替え後の地形セルを作る関数
     * @returns 履歴に積んだ場合は true
     */
    const drag = (edit: (cells: MapProject['terrainCells']) => MapProject['terrainCells']): boolean => {
      store.beginDragTransaction();
      store.applyTransient((p) => ({ ...p, terrainCells: edit(p.terrainCells) }));
      return store.commitDragTransaction();
    };
    expect(drag((cells) => cells.map((c) => ({ ...c })))).toBe(false);
    expect(drag((cells) => cells.map((c, i) => (i === cells.length - 1 ? { ...c, z: c.z + 1 } : c)))).toBe(true);
    expect(drag((cells) => cells.slice(1))).toBe(true);
    expect(drag((cells) => [...cells, cells[0]])).toBe(true);
  });

  it('ドラッグ中に項目を足す・消す変更も履歴に残す', () => {
    const { store } = openStore();
    store.applyTransient(({ tileRoles: _tileRoles, ...rest }) => rest);
    store.beginDragTransaction();
    store.applyTransient((p) => ({ ...p, tileRoles: { '0,0': 'park' } }));
    expect(store.commitDragTransaction()).toBe(true);
    store.beginDragTransaction();
    store.applyTransient(({ tileRoles: _tileRoles, ...rest }) => rest);
    expect(store.commitDragTransaction()).toBe(true);
  });

  it('ドラッグしていない・何も変わっていないときは、履歴に残さない', () => {
    const { store } = openStore();
    expect(store.commitDragTransaction()).toBe(false);
    store.beginDragTransaction();
    expect(store.commitDragTransaction()).toBe(false);
    expect([store.isInDragTransaction(), store.undo()]).toEqual([false, false]);
  });
});

describe('マップの読み書きと別タブへの送信', () => {
  const project = createTestMapProject({ chunksX: 1, chunksY: 1 });

  it('JSON は字下げ 2 で書き出し、事前計算つきの書き出しには計算結果を足す', () => {
    const store = new MapEditorStore(project);
    expect(store.exportJson()).toBe(JSON.stringify(project, null, 2));
    const compiled = store.exportPrecompiledJson();
    expect(JSON.parse(compiled).precomputed).toBeDefined();
    expect(compiled).toMatch(/^\{\n {2}"/);
  });

  it.each<[string, object]>([
    ['版の番号', { version: 3 }],
    ['基本仕様', { spec: undefined }],
    ['横の大きさ', { spec: { ...project.spec, chunksX: '1' } }],
    ['縦の大きさ', { spec: { ...project.spec, chunksY: '1' } }],
    ['シード', { spec: { ...project.spec, seed: '1' } }],
    ['点の一覧', { nodes: {} }],
    ['線の一覧', { edges: {} }],
  ])('%sが正しくない JSON は読み込まない', (_label, over) => {
    const raw = JSON.stringify({ ...project, ...over });
    expect(() => MapEditorStore.importJson(raw)).toThrow('Invalid MapProject JSON format');
  });

  it('下書きは、指定が無ければ決まった名前の保存先を使う', async () => {
    const save = vi.spyOn(bridge, 'saveEditorDraftToIndexedDb').mockResolvedValue();
    const load = vi.spyOn(bridge, 'loadEditorDraftFromIndexedDb').mockResolvedValue(null);
    const store = new MapEditorStore(project);
    await store.saveDraftToIndexedDb();
    expect(await MapEditorStore.loadDraftFromIndexedDb()).toBeNull();
    expect([save.mock.calls, load.mock.calls]).toEqual([
      [[store.getProject(), 'map-editor-drafts']],
      [['map-editor-drafts']],
    ]);
  });

  it('編集中のマップと見ている場所を送り、失敗しても通信路を閉じる', () => {
    const log: unknown[] = [];
    let broken = false;
    vi.stubGlobal(
      'BroadcastChannel',
      vi.fn(function (this: object, channel: string) {
        log.push(channel);
        Object.assign(this, {
          postMessage: vi.fn((message: unknown) => {
            if (broken) throw new Error('送れない');
            log.push(message);
          }),
          close: vi.fn(() => log.push('close')),
        });
      }),
    );
    const store = new MapEditorStore(project);
    store.broadcastPreview('ch', 3, 4);
    const message = { type: 'MAP_PREVIEW_UPDATE', project: store.getProject(), focusCx: 3, focusCy: 4 };
    expect(log).toEqual(['ch', message, 'close']);
    broken = true;
    expect(() => store.broadcastPreview('ch', 3, 4)).toThrow('送れない');
    expect(log.at(-1)).toBe('close');
    vi.stubGlobal('BroadcastChannel', undefined);
    expect(() => store.broadcastPreview('ch', 3, 4)).toThrow('BroadcastChannel is not available in this environment');
  });
});

describe('編集したマップのブラウザ内保存', () => {
  afterEach(() => {
    resetV4MapStorageAdapter();
  });

  it.each([
    ['別名', ' my town! ', '_', 'my_town_'],
    ['空の別名', '  ', 'spec/id', 'spec_id'],
    ['別名なし', undefined, 'spec-1', 'spec-1'],
  ])('%sで保存すると、使えない文字を _ にした ID で保存し直す', async (_label, override, specId, expected) => {
    setV4MapStorageAdapter(new InMemoryMapFsAdapter());
    const invalidate = vi.spyOn(bridge, 'invalidateV3MapProjectCache');
    const base = createTestMapProject({ chunksX: 1, chunksY: 1 });
    const project = { ...base, spec: { ...base.spec, id: specId } };
    expect(await saveEditorOpfsMap(project, override)).toBe(expected);
    const loaded = await loadEditorOpfsMap(expected);
    expect([loaded?.id, loaded?.spec.id, project.spec.id]).toEqual([expected, expected, specId]);
    await deleteEditorOpfsMap(expected);
    expect(await loadEditorOpfsMap(expected)).toBeNull();
    // 保存と削除のどちらでも、読み込み済みの控えを捨てる
    expect(invalidate.mock.calls).toEqual([[expected], [expected]]);
  });

  it('書き込みや削除が終わってから、読み込み済みの控えを捨てる', async () => {
    const order: string[] = [];
    /**
     * 時間のかかる処理の代わり
     * @param name 記録する名前
     * @returns 保存した概要の代わり
     */
    const slow = async (name: string): Promise<V4MapMeta> => {
      await new Promise((done) => setTimeout(done));
      order.push(name);
      return {} as V4MapMeta;
    };
    vi.spyOn(storage, 'saveProjectToOpfs').mockImplementation(() => slow('saved'));
    vi.spyOn(storage, 'deleteOpfsMap').mockImplementation(async () => {
      await slow('deleted');
    });
    vi.spyOn(bridge, 'invalidateV3MapProjectCache').mockImplementation(() => {
      order.push('invalidated');
    });
    await saveEditorOpfsMap(createTestMapProject({ chunksX: 1, chunksY: 1 }));
    await deleteEditorOpfsMap('m');
    expect(order).toEqual(['saved', 'invalidated', 'deleted', 'invalidated']);
  });

  it('ID がどこにも無ければ untitled で保存する', async () => {
    setV4MapStorageAdapter(new InMemoryMapFsAdapter());
    const base = createTestMapProject({ chunksX: 1, chunksY: 1 });
    const noId = { ...base, spec: { ...base.spec, id: undefined } };
    expect(await saveEditorOpfsMap({ ...noId, id: 'outer' })).toBe('outer');
    expect(await saveEditorOpfsMap({ ...noId, id: undefined })).toBe('untitled');
  });
});
