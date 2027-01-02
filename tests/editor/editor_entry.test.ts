// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MapProject } from '../../src/domain/schema/mapSchema';
import type { EditorLayerController } from '../../src/editor/EditorLayerController';
import type { EditorMapFilesHost } from '../../src/editor/EditorMapFiles';
import { computeEditorOrbitDelta } from '../../src/editor/EditorPreviewCamera';
import type { EditorViewState } from '../../src/editor/EditorViewState';
import { gedge, gnode } from '../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../helpers/world/testMapProject';

/** 2D の描画に渡された内容 */
type Drawn = EditorViewState & {
  ctx: unknown;
  width: number;
  height: number;
  project: MapProject;
  layerCtrl: EditorLayerController;
};

/** 3D プレビューのシーンの代役が控えるもの */
interface SceneArgs {
  options: Record<string, unknown>;
  onBuilt: (group: THREE.Group) => void;
  streaming: unknown;
}

const mocks = vi.hoisted(() => ({
  draw: vi.fn(),
  host: { current: null as unknown },
  fetchMap: vi.fn(),
  scene: {
    args: null as unknown,
    update: vi.fn((): Promise<void> | undefined => undefined),
    clear: vi.fn(),
    pause: vi.fn(),
    setNightLighting: vi.fn((): Promise<void> | undefined => undefined),
  },
  renderer: { setSize: vi.fn(), render: vi.fn(), renderLists: { dispose: vi.fn() } },
  daylight: { updateHaze: vi.fn() },
  setupDaylight: vi.fn(),
  postFx: { setDayBlend: vi.fn(), setSize: vi.fn(), render: vi.fn() },
  createPostFx: vi.fn(),
  culling: vi.fn(),
  aviation: vi.fn(),
  applyLight: vi.fn(),
  updateLight: vi.fn(),
}));

vi.mock('three', async (importOriginal) => {
  /** WebGL を使わないレンダラーの代役 */
  class FakeWebGLRenderer {
    domElement = Object.assign(document.createElement('canvas'), { id: 'gl' });
    setSize = mocks.renderer.setSize;
    render = mocks.renderer.render;
    renderLists = mocks.renderer.renderLists;
  }
  return { ...(await importOriginal<object>()), WebGLRenderer: FakeWebGLRenderer };
});
vi.mock('../../src/editor/Editor2DRenderer', () => ({ drawEditor2D: mocks.draw }));
vi.mock('../../src/editor/EditorMapFiles', () => ({
  /**
   * 保存・読み込みの結果の伝え先を控える
   * @param host 伝え先
   */
  bindEditorMapFiles: (host: unknown) => {
    mocks.host.current = host;
  },
  fetchDistributedMap: mocks.fetchMap,
}));
vi.mock('../../src/editor/EditorPreviewScene', async () => {
  const { Group } = await import('three');
  return {
    /** シーンを作らず、呼び出しだけを記録する代役 */
    EditorPreviewScene: class {
      group = new Group();
      update = mocks.scene.update;
      clear = mocks.scene.clear;
      pause = mocks.scene.pause;
      setNightLighting = mocks.scene.setNightLighting;
      /**
       * 引数を控える
       * @param options シーンの指定
       * @param onBuilt 構築後の処理
       * @param streaming 読み込む範囲
       */
      constructor(options: unknown, onBuilt: unknown, streaming: unknown) {
        mocks.scene.args = { options, onBuilt, streaming };
      }
    },
  };
});
vi.mock('../../src/map/V3SceneBuilder', () => ({ updateV3SceneCulling: mocks.culling }));
vi.mock('../../src/map/buildings/RooftopLayer', () => ({ setV3AviationLightLook: mocks.aviation }));
vi.mock('../../src/map/shaders/WorldLightShader', () => ({
  applyWorldLightToGroup: mocks.applyLight,
  getWorldLightUniforms: vi.fn(() => 'uniforms'),
  updateWorldLightUniforms: mocks.updateLight,
}));
vi.mock('../../src/shared/DaylightScene', () => ({ setupDaylightScene: mocks.setupDaylight }));
vi.mock('../../src/shared/PostFxPipeline', () => ({ createPostFxPipeline: mocks.createPostFx }));

const PAGE = readFileSync('editor.html', 'utf8')
  .replace(/^[\s\S]*<body>/, '')
  .replace(/<\/body>[\s\S]*$/, '')
  .replace(/<script[\s\S]*?<\/script>/g, '');
/** よく押すボタン（CSS セレクター） */
const PRESS = {
  chunkLayer: '#layer-chunk',
  objectLayer: '#layer-object',
  select: '#tool-select-move',
  draw: '#tool-draw',
  meta: '#nav-mode-meta',
  edit2d: '#nav-mode-2d',
  preview3d: '#nav-mode-3d',
} as const;
/** よく調べる要素の ID */
const IDS = {
  info: 'status-info',
  coords: 'status-coords',
  left: 'left-panel',
  leftGraph: 'left-panel-graph',
  leftObject: 'left-panel-object',
  leftTutorial: 'left-panel-tutorial',
  select: 'tool-select-move',
  graphLabel: 'graph-place-label',
  chunkLabel: 'chunk-place-label',
  tileLabel: 'tile-place-label',
  elevLabel: 'elev-radius-label',
  workspace: 'workspace-2d',
} as const;
const RECT = { left: 0, top: 0, width: 800, height: 600 } as DOMRect;

/** window・document に登録されたイベント処理（テストごとに外す） */
let listeners: Array<() => void> = [];
/** 次の描画フレームで行う処理 */
let frames: Array<() => void> = [];
/** ストアの保存・送信の記録 */
let saveDraft: ReturnType<typeof vi.fn>;
let broadcast: ReturnType<typeof vi.fn>;

/**
 * 登録されたイベント処理を控え、あとで外せるようにする
 * @param target 対象
 */
function trackListeners(target: Window | Document): void {
  const add = target.addEventListener.bind(target) as (...args: unknown[]) => void;
  vi.spyOn(target, 'addEventListener').mockImplementation((...args: unknown[]) => {
    listeners.push(() => (target.removeEventListener as (...a: unknown[]) => void)(...args));
    add(...args);
  });
}

/**
 * 指定の URL でエディタを開き、起動が終わるまで待つ
 * @param search URL の ? 以降
 */
async function openEditor(search = ''): Promise<void> {
  window.history.replaceState(null, '', `/editor.html${search}#frag`);
  document.body.innerHTML = PAGE;
  vi.resetModules();
  const { MapEditorStore } = await import('../../src/editor/MapEditorStore');
  saveDraft = vi.spyOn(MapEditorStore.prototype, 'saveDraftToIndexedDb').mockResolvedValue(undefined as never) as never;
  broadcast = vi.spyOn(MapEditorStore.prototype, 'broadcastPreview').mockReturnValue(undefined as never) as never;
  await import('../../src/editor/main');
  await vi.waitFor(() => expect(window.location.search).toContain('view='));
}

/**
 * ID で要素を探す
 * @param id ID
 * @returns 要素
 */
function el<T extends HTMLElement = HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

/**
 * 要素を押す
 * @param selector CSS セレクター
 */
function press(selector: string): void {
  document.querySelector<HTMLElement>(selector)!.click();
}

/**
 * Ctrl を押しながらホイールを回し、ブラシを大きくする
 * @param target 送り先
 */
function enlargeBrush(target: EventTarget): void {
  // happy-dom の WheelEvent は修飾キーを受け取らないので、後から付ける
  target.dispatchEvent(Object.assign(new WheelEvent('wheel', { deltaY: -1 }), { ctrlKey: true }) as Event);
}

/** 控えた描画フレームを 1 回分進める */
function nextFrame(): void {
  for (const run of frames.splice(0)) run();
}

/** @returns 最後に 2D へ描いた内容 */
function drawn(): Drawn {
  return mocks.draw.mock.calls.at(-1)![0] as Drawn;
}

/** @returns 現在の URL の指定 */
function query(): Record<string, string> {
  return Object.fromEntries(new URLSearchParams(window.location.search));
}

/** @returns 3D のシーンの代役が受け取った引数 */
function sceneArgs(): SceneArgs {
  return mocks.scene.args as SceneArgs;
}

/** @returns 保存・読み込みの結果の伝え先 */
function host(): EditorMapFilesHost {
  return mocks.host.current as EditorMapFilesHost;
}

/**
 * マウスの操作を送る
 * @param target 送り先
 * @param type 種類
 * @param x X [px]
 * @param y Y [px]
 * @param extra 追加の指定
 */
function mouse(target: EventTarget, type: string, x: number, y: number, extra: MouseEventInit = {}): void {
  target.dispatchEvent(
    new MouseEvent(type, { clientX: x, clientY: y, bubbles: true, cancelable: true, ...extra }) as Event,
  );
}

/**
 * キーを押す
 * @param key キー
 * @param extra 追加の指定
 * @param target 送り先
 * @returns 既定の動作を止めたら true
 */
function key(key: string, extra: KeyboardEventInit = {}, target: EventTarget = document.body): boolean {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...extra });
  target.dispatchEvent(e as Event);
  return e.defaultPrevented;
}

/**
 * 表示されている要素の ID だけを選ぶ（ボタンのほかはスタイルシートで隠れているものがあるので、表示の指定があるものだけを数える）
 * @param ids ID の候補
 * @returns 表示されているもの
 */
function shown(...ids: string[]): string[] {
  return ids.filter((id) => {
    const { tagName, style } = el(id);
    return ['block', 'flex', ...(tagName === 'BUTTON' ? [''] : [])].includes(style.display);
  });
}

/** @returns 選択表示になっているボタンの ID か種別（標高ブラシの形を除く） */
function activeButtons(): string[] {
  return [...document.querySelectorAll<HTMLElement>('#layer-bar button.active:not([data-elev-shape])')].map(
    (b) => b.id || Object.values(b.dataset)[0]!,
  );
}

beforeEach(() => {
  frames = [];
  listeners = [];
  trackListeners(window);
  trackListeners(document);
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true, advanceTimeDelta: 1 });
  vi.stubGlobal('requestAnimationFrame', (run: () => void) => frames.push(run));
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(RECT);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((kind: string) => `ctx-${kind}`) as never);
  mocks.setupDaylight.mockReturnValue({
    ...mocks.daylight,
    hemi: new THREE.HemisphereLight(),
    sun: new THREE.DirectionalLight(),
    palette: null,
  });
  mocks.createPostFx.mockReturnValue(mocks.postFx);
  // 本物の描画と同じく、カメラの行列を更新する（画面から地面の位置を求めるのに使う）
  mocks.postFx.render.mockImplementation((_scene: THREE.Scene, camera: THREE.Camera) => camera.updateMatrixWorld());
});

afterEach(() => {
  for (const remove of listeners) remove();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

afterAll(() => {
  vi.resetModules();
});

describe('エディタの起動', () => {
  it('指定が無ければ、サンプルのマップを 2D で描き、表示の状態を URL に残す', async () => {
    await openEditor();
    expect(drawn()).toMatchObject({ ctx: 'ctx-2d', width: 800, height: 600, mode: '2d', camX: 550, camY: 500 });
    expect(drawn().project.nodes.map((n) => n.id)).toContain('shibuya_c');
    expect(el<HTMLCanvasElement>('canvas-2d').width).toBe(800);
    expect(query()).toEqual({ view: '2d', x: '550', y: '500', zoom: '0.8' });
    expect(window.location.hash).toBe('#frag');
    expect(window.location.pathname).toBe('/editor.html');
    expect(el('linter-list').children.length).toBeGreaterThan(0);
    expect(document.querySelectorAll('[data-place-biome]').length).toBe(drawn().project.spec.biomes.length);
  });

  it('URL の座標と拡大率を使い、拡大率は範囲に収める', async () => {
    await openEditor('?x=120&y=80&zoom=9');
    press(PRESS.chunkLayer);
    expect(drawn()).toMatchObject({ camX: 120, camY: 80, zoom: 4 });
    expect(query()).toEqual({ view: '2d', x: '120', y: '80', zoom: '4' });
  });

  it('URL のマップを開き、中央を映す。座標の指定があれば優先する', async () => {
    mocks.fetchMap.mockResolvedValue(createTestMapProject({ chunksX: 2, chunksY: 6 }));
    await openEditor('?map=shinjuku');
    expect(mocks.fetchMap.mock.calls).toEqual([['shinjuku']]);
    expect(drawn()).toMatchObject({ camX: 200, camY: 600 });
    expect(drawn().project.spec.id).toBe('test_map');
    expect(el<HTMLSelectElement>('preset-v3-select').value).toBe('shinjuku');
    expect(query()).toMatchObject({ map: 'shinjuku', x: '200', y: '600' });
  });

  it('URL のマップが開けなければ、サンプルのままにする', async () => {
    mocks.fetchMap.mockResolvedValue(404);
    await openEditor('?map=nowhere');
    expect(drawn().project.nodes.map((n) => n.id)).toContain('shibuya_c');
    expect(query()).not.toHaveProperty('map');
  });

  it('起動に失敗したら、理由をステータス欄と記録に出す', async () => {
    const logged = vi.spyOn(console, 'error').mockReturnValue();
    const failure = new Error('offline');
    mocks.fetchMap.mockRejectedValue(failure);
    document.body.innerHTML = PAGE;
    window.history.replaceState(null, '', '/editor.html?map=tokyo');
    vi.resetModules();
    await import('../../src/editor/main');
    await vi.waitFor(() => expect(logged).toHaveBeenCalledWith(failure));
    expect(el(IDS.info).textContent).toBe('エラー: Error: offline');
  });
});

describe('レイヤーとツール', () => {
  it.each([
    ['graph', ['toolbar-graph'], [IDS.left, IDS.leftGraph]],
    ['chunk', ['toolbar-chunk'], []],
    ['tile', ['toolbar-tile'], []],
    ['zone', ['toolbar-zone'], []],
    ['elevation', ['toolbar-elevation', 'tool-draw'], []],
    ['object', ['tool-draw'], [IDS.left, IDS.leftObject]],
  ])('%s レイヤーでは、専用の道具だけを出して選択ツールに戻す', async (layer, bars, panels) => {
    await openEditor();
    press('#tool-cut');
    press(`#layer-${layer}`);
    const all = ['graph', 'chunk', 'tile', 'zone', 'elevation'].map((k) => `toolbar-${k}`);
    expect(shown(...all, 'tool-draw')).toEqual(bars);
    expect(shown(IDS.left, IDS.leftGraph, IDS.leftObject)).toEqual(panels);
    expect(activeButtons()).toEqual([`layer-${layer}`, IDS.select]);
    expect(drawn().layerCtrl.selection.getActiveLayer()).toBe(layer);
    expect(drawn().subTool).toBe('select');
  });

  it('選択・ハサミ・描画のボタンで、使う道具を切り替える', async () => {
    await openEditor();
    for (const [id, tool] of [
      ['tool-cut', 'cut'],
      ['tool-draw', 'draw'],
      [IDS.select, 'select'],
    ]) {
      press(`#${id}`);
      expect(activeButtons().filter((b) => b.startsWith('tool-'))).toEqual([id]);
      window.dispatchEvent(new Event('resize'));
      expect(drawn()).toMatchObject({ subTool: tool, hoverTarget: null });
    }
  });

  it.each([
    ['road', '[data-connector="spline"]:not([data-place-as])', 'road', 'road', '描画方式: '],
    ['road', '[data-place-as="expressway"][data-connector="line"]', 'expressway', 'road', '高速道路・上段・描画方式: '],
    ['road', '[data-place-as="expressway_lower"]', 'expressway_lower', 'road', '高速道路・下段・描画方式: '],
    ['road', '[data-place-as="expressway_ramp"]', 'expressway_ramp', 'road', '高速道路の出入口・連絡路・描画方式: '],
    ['railway', '[data-place-as="station"]', 'station', 'railway', '駅・描画方式: '],
  ])('%s の配置で %s を選ぶと、その種類を描く状態になる', async (kind, item, edgeKind, lit, label) => {
    await openEditor();
    press(`[data-place-kind="${kind}"]`);
    expect(el('connector-menu').classList.contains('open')).toBe(true);
    press(`#connector-menu ${item}`);
    const ctrl = drawn().layerCtrl;
    expect(ctrl.selection.getGraphEdgeKind()).toBe(edgeKind);
    expect(ctrl.selection.getGraphConnectorType()).toBe(item.includes('spline') ? 'spline' : 'line');
    expect(el(IDS.graphLabel).textContent!.startsWith(label)).toBe(true);
    expect(el(IDS.graphLabel).textContent!.length).toBeGreaterThan(label.length);
    expect(activeButtons()).toEqual(['layer-graph', 'tool-draw', lit]);
    press(PRESS.select);
    expect(el(IDS.graphLabel).textContent).toBe('');
    expect(activeButtons()).toEqual(['layer-graph', IDS.select]);
  });

  it('チャンクは、選んだバイオームと塗り方で描く状態になる', async () => {
    await openEditor();
    press(PRESS.chunkLayer);
    press('[data-place-biome="bunkyo_hill"]');
    press('[data-chunk-mode="rect"]');
    const ctrl = drawn().layerCtrl;
    expect([ctrl.getActiveBiomeId(), ctrl.getChunkBrushMode(), drawn().subTool]).toEqual([
      'bunkyo_hill',
      'rect',
      'draw',
    ]);
    expect(activeButtons()).toEqual(['layer-chunk', 'tool-draw', 'bunkyo_hill']);
    expect(el(IDS.chunkLabel).textContent).toMatch(/^描画方式: ./);
    expect(el(IDS.tileLabel).textContent).toBe('');
    const button = document.querySelector<HTMLElement>('[data-place-biome="bunkyo_hill"]')!;
    expect(button.textContent).toBe('本郷・文京台地');
    expect(button.style.borderLeft).toContain('6px solid');
    expect(button.parentElement!.className).toBe('graph-place');
    press(PRESS.select);
    expect(el(IDS.chunkLabel).textContent).toBe('');
  });

  it('区画の役割は、選んだ役割と塗り方で描く状態になる', async () => {
    await openEditor();
    press('#layer-tile');
    press('[data-place-role="park"]');
    press('[data-tile-mode="circle"]');
    const ctrl = drawn().layerCtrl;
    expect([ctrl.getTileRole(), ctrl.getTileBrushMode(), drawn().subTool]).toEqual(['park', 'circle', 'draw']);
    expect(activeButtons()).toEqual(['layer-tile', 'tool-draw', 'park']);
    expect(el(IDS.tileLabel).textContent).toMatch(/^描画方式: ./);
    expect(el(IDS.chunkLabel).textContent).toBe('');
    press(PRESS.select);
    expect(el(IDS.tileLabel).textContent).toBe('');
  });

  it('開いたままの配置メニューは、レイヤーを替えると閉じる', async () => {
    await openEditor();
    for (const [place, menu, other] of [
      ['[data-place-kind="road"]', 'connector-menu', 'chunk'],
      ['[data-place-biome]', 'chunk-mode-menu', 'tile'],
      ['[data-place-role="park"]', 'tile-mode-menu', 'graph'],
    ]) {
      press(place);
      expect(el(menu).classList.contains('open')).toBe(true);
      // クリックの伝わりで閉じる処理と区別するため、伝わらないクリックを送る
      el(`layer-${other}`).dispatchEvent(new MouseEvent('click', { bubbles: false }) as Event);
      expect(el(menu).classList.contains('open')).toBe(false);
    }
  });

  it('区画の道具と配置物の種類を選ぶと、描く状態になる', async () => {
    await openEditor();
    press('#layer-zone');
    press('[data-zone-tool="landmark"]');
    expect(drawn().layerCtrl.selection.zones.getTool()).toBe('landmark');
    expect(activeButtons()).toEqual(['layer-zone', 'tool-draw', 'landmark']);
    press(PRESS.objectLayer);
    press('[data-obj-kind="crusher"]');
    expect(activeButtons()).toEqual(['layer-object', 'tool-draw']);
    mouse(el('canvas-2d'), 'mousedown', 400, 300);
    expect(drawn().project.objects?.at(-1)).toMatchObject({ kind: 'crusher', x: 550, y: 500 });
  });

  it('配置物をまとめて置くと、置いた数を知らせる', async () => {
    await openEditor();
    press(PRESS.objectLayer);
    press('#btn-bulk-place-objects');
    const placed = drawn().project.objects!.length;
    expect(placed).toBeGreaterThan(0);
    expect(el(IDS.info).textContent).toBe(`${placed} 件のオブジェクトを一括配置しました`);
  });
});

describe('標高ブラシと大きさの表示', () => {
  it('形・塗り方・向きを切り替え、表示も合わせる', async () => {
    await openEditor();
    press('#layer-elevation');
    const ctrl = drawn().layerCtrl;
    press('[data-elev-shape="rect"]');
    const cells = ctrl.selection.elevationBrush.getGridCells();
    expect(ctrl.selection.elevationBrush.getShape()).toBe('rect');
    expect(el(IDS.elevLabel).textContent).toBe(`範囲: ${cells}×${cells}セル (${cells * 25}m)`);
    press('[data-elev-shape="ellipse"]');
    expect(el(IDS.elevLabel).textContent).toBe(`半径: ${ctrl.selection.elevationBrush.getRadiusMeters()}m`);

    const fill = el('btn-elev-fill-mode');
    fill.click();
    expect([ctrl.selection.elevationBrush.getFillMode(), fill.dataset.fillMode, fill.textContent]).toEqual([
      'flat',
      'flat',
      '一括',
    ]);
    fill.click();
    expect([ctrl.selection.elevationBrush.getFillMode(), fill.dataset.fillMode, fill.textContent]).toEqual([
      'gradient',
      'gradient',
      'グラデーション',
    ]);

    const polarity = el('btn-elev-polarity');
    polarity.click();
    expect([polarity.dataset.polarity, polarity.textContent]).toEqual(['right', 'すり鉢型 (-)']);
    press(PRESS.draw);
    mouse(el('canvas-2d'), 'mousedown', 400, 300);
    expect(Math.min(...drawn().project.terrainCells.map((c) => c.z))).toBeLessThan(0);
    mouse(window, 'mouseup', 400, 300);
    polarity.click();
    expect([polarity.dataset.polarity, polarity.textContent]).toEqual(['left', '山型 (+)']);
  });

  it('Ctrl を押したホイールで大きさを変えると、レイヤーごとの表示が変わる', async () => {
    await openEditor();
    const canvas = el('canvas-2d');
    for (const [layer, label, text] of [
      ['chunk', 'chunk-radius-label', 'ペン半径: 2チャンク'],
      ['tile', 'tile-radius-label', 'ペン半径: 2ブロック'],
    ]) {
      press(`#layer-${layer}`);
      enlargeBrush(canvas);
      expect(el(label).textContent).toBe(text);
    }
    press('#layer-elevation');
    const before = drawn().layerCtrl.selection.elevationBrush.getRadiusMeters();
    enlargeBrush(canvas);
    const after = drawn().layerCtrl.selection.elevationBrush.getRadiusMeters();
    expect(after).toBeGreaterThan(before);
    expect(el(IDS.elevLabel).textContent).toBe(`半径: ${after}m`);
  });
});

describe('2D の編集操作', () => {
  /**
   * 選択ツールで、サンプルのマップの交差点を選ぶ
   */
  function selectCenter(): void {
    // 渋谷の交差点 (500, 500)。画面の中央は (550, 500)、拡大率は 0.8
    mouse(el('canvas-2d'), 'mousedown', 360, 300);
    mouse(window, 'mouseup', 360, 300);
    window.dispatchEvent(new Event('resize'));
  }

  it('カーソルの位置の座標とチャンクを表示し、描き直しは 1 フレームに 1 回にまとめる', async () => {
    await openEditor();
    press('#layer-graph');
    press(PRESS.draw);
    mocks.draw.mockClear();
    // 線の始点を決めてからのドラッグは、動くたびに描き直しを頼む
    mouse(el('canvas-2d'), 'mousedown', 200, 100);
    mouse(window, 'mousemove', 240, 140);
    mouse(window, 'mousemove', 400, 460);
    expect(el(IDS.coords).textContent).toBe('x: 550m, y: 700m | chunk: (2, 3)');
    expect(mocks.draw).not.toHaveBeenCalled();
    nextFrame();
    expect(mocks.draw).toHaveBeenCalledTimes(1);
  });

  it('2D を離れたら、待っていた描き直しはしない', async () => {
    await openEditor();
    el('canvas-2d').dispatchEvent(new WheelEvent('wheel', { deltaY: -1, cancelable: true }) as Event);
    press(PRESS.meta);
    mocks.draw.mockClear();
    nextFrame();
    expect(mocks.draw).not.toHaveBeenCalled();
  });

  it('交差点を選んでいればその種別を変え、選んでいなければ新しく置くものの種別にする', async () => {
    await openEditor();
    const select = el<HTMLSelectElement>('graph-node-override-select');
    /**
     * 種別を選ぶ
     * @param value 種別
     */
    const choose = (value: string): void => {
      select.value = value;
      select.dispatchEvent(new Event('change'));
    };
    choose('scramble');
    expect(drawn().layerCtrl.selection.getDefaultNodeOverride()).toBe('scramble');
    expect(el(IDS.info).textContent).toBe('新規交差点ノード種別: scramble');
    choose('');
    expect(drawn().layerCtrl.selection.getDefaultNodeOverride()).toBeUndefined();
    expect(el(IDS.info).textContent).toBe('新規交差点ノード種別: 通常交差点');
    choose('no_crosswalk');
    window.dispatchEvent(new Event('resize'));
    expect(select.value).toBe('no_crosswalk');

    selectCenter();
    expect(drawn().layerCtrl.selection.getSelectedItem()).toMatchObject({ kind: 'node', id: 'shibuya_c' });
    expect(select.value).toBe('');
    choose('scramble');
    expect(drawn().project.nodes.find((n) => n.id === 'shibuya_c')).toMatchObject({ override: 'scramble' });
    expect(select.value).toBe('scramble');
    expect(drawn().layerCtrl.selection.getDefaultNodeOverride()).toBe('no_crosswalk');
    expect(el('selection-detail').textContent).not.toContain('未選択');
  });

  it('Delete は 2D で選んでいるものだけを消し、入力欄では働かない', async () => {
    await openEditor();
    selectCenter();
    const count = drawn().project.nodes.length;
    /** @returns 残っている交差点の数 */
    const left = (): number => {
      window.dispatchEvent(new Event('resize'));
      return drawn().project.nodes.length;
    };
    for (const tag of ['input', 'textarea', 'select']) {
      const field = document.body.appendChild(document.createElement(tag));
      key('Delete', {}, field);
      expect(key('z', { ctrlKey: true }, field)).toBe(false);
    }
    key('Backspace');
    expect(left()).toBe(count);
    press(PRESS.meta);
    key('Delete');
    press(PRESS.edit2d);
    expect(left()).toBe(count);
    broadcast.mockClear();
    key('Delete');
    expect(left()).toBeLessThan(count);
    expect(broadcast).toHaveBeenCalledTimes(1);
    key('Delete');
    expect(broadcast).toHaveBeenCalledTimes(1);
  });

  it('ボタンとキーで、取り消しとやり直しをする', async () => {
    await openEditor();
    press(PRESS.objectLayer);
    press('#btn-bulk-place-objects');
    const placed = drawn().project.objects!.length;
    /** @returns 配置物の数 */
    const count = (): number => drawn().project.objects?.length ?? 0;
    press('#btn-undo');
    expect(count()).toBe(0);
    press('#btn-redo');
    expect(count()).toBe(placed);
    for (const [undo, redo] of [
      [
        { key: 'z', ctrlKey: true },
        { key: 'y', ctrlKey: true },
      ],
      [
        { key: 'Z', metaKey: true },
        { key: 'Y', metaKey: true },
      ],
      [
        { key: 'z', ctrlKey: true },
        { key: 'Z', ctrlKey: true, shiftKey: true },
      ],
      [
        { key: 'z', metaKey: true },
        { key: 'z', metaKey: true, shiftKey: true },
      ],
    ]) {
      expect(key(undo.key, undo)).toBe(true);
      expect(count()).toBe(0);
      expect(key(redo.key, redo)).toBe(true);
      expect(count()).toBe(placed);
    }
    broadcast.mockClear();
    for (const plain of ['z', 'y']) expect(key(plain)).toBe(false);
    expect(key('z', { shiftKey: true })).toBe(false);
    expect(key('x', { ctrlKey: true })).toBe(false);
    expect(key('x', { ctrlKey: true, shiftKey: true })).toBe(false);
    // やり直すものが無ければ、描き直しも送信もしない
    expect(key('y', { ctrlKey: true })).toBe(true);
    expect(broadcast).not.toHaveBeenCalled();
    expect(count()).toBe(placed);
  });

  it('編集すると、画面中央のチャンクを添えて別タブのプレビューへ送る（保存先があれば下書きも残す）', async () => {
    await openEditor('?x=450&y=250');
    press('#btn-undo');
    expect(broadcast).toHaveBeenLastCalledWith('map-preview-channel', 2, 1);
    expect(saveDraft).not.toHaveBeenCalled();
    vi.stubGlobal('indexedDB', {});
    press('#btn-undo');
    expect(saveDraft).toHaveBeenCalledTimes(1);
  });

  it('マップの外を映していても、送るチャンクは 0 を下回らない', async () => {
    await openEditor('?x=-450&y=-250');
    press('#btn-undo');
    expect(broadcast).toHaveBeenLastCalledWith('map-preview-channel', 0, 0);
  });

  it('静的検証の指摘を押すと、その場所を映して対象を選ぶ', async () => {
    mocks.fetchMap.mockResolvedValue(
      createTestMapProject({
        nodes: [gnode('a', 100, 100), gnode('b', 300, 100), gnode('alone', 620, 340)],
        edges: [gedge('r', 'a', 'b')],
      }),
    );
    await openEditor('?map=m');
    vi.advanceTimersByTime(300);
    press(PRESS.chunkLayer);
    press(PRESS.draw);
    const issue = [...document.querySelectorAll<HTMLElement>('.linter-item')].find((e) =>
      e.textContent!.includes('(620, 340)'),
    )!;
    issue.click();
    expect(drawn()).toMatchObject({ camX: 620, camY: 340, subTool: 'select' });
    expect(drawn().layerCtrl.selection.getActiveLayer()).toBe('graph');
    expect(drawn().layerCtrl.selection.getSelectedItem()).toMatchObject({ id: 'alone' });
  });
});

describe('画面の切り替え', () => {
  const PARTS = ['meta-view', 'layer-bar', IDS.workspace, IDS.left, 'right-panel', 'canvas-2d', 'canvas-3d'];

  it('メタ情報・2D・3D で、使う部分だけを表示する', async () => {
    await openEditor();
    for (const [mode, parts] of [
      ['meta', ['meta-view']],
      ['2d', ['layer-bar', IDS.workspace, IDS.left, 'right-panel', 'canvas-2d']],
      ['3d', [IDS.workspace, 'canvas-3d']],
    ] as const) {
      press(`#nav-mode-${mode}`);
      expect(shown(...PARTS)).toEqual(parts);
      expect([...document.querySelectorAll('[data-nav-mode].active')].map((b) => b.id)).toEqual([`nav-mode-${mode}`]);
      expect(query().view).toBe(mode);
    }
    expect(el('meta-view').children.length).toBeGreaterThan(0);
  });

  it('左の欄は、2D の交通網・配置物・チュートリアルのレイヤーだけで出す', async () => {
    await openEditor();
    for (const [layer, panels] of [
      ['tile', []],
      ['object', [IDS.left, IDS.leftObject]],
      ['graph', [IDS.left, IDS.leftGraph]],
      ['tutorial', [IDS.left, IDS.leftTutorial]],
    ] as const) {
      press(`#layer-${layer}`);
      press(PRESS.meta);
      expect(shown(IDS.left)).toEqual([]);
      press(`#layer-${layer}`);
      expect(shown(IDS.left)).toEqual([]);
      press(PRESS.edit2d);
      const candidates = [IDS.left, IDS.leftGraph, IDS.leftObject, IDS.leftTutorial];
      expect(shown(...candidates)).toEqual(panels);
      press(PRESS.preview3d);
      expect(shown(IDS.left)).toEqual([]);
      press(PRESS.edit2d);
      expect(shown(...candidates)).toEqual(panels);
    }
  });

  it('チュートリアルの欄は、レイヤーを選んだときに出し、操作のたびに描き直す', async () => {
    await openEditor();
    expect(el(IDS.leftTutorial).children).toHaveLength(0);
    press('#layer-tutorial');
    press('#tut-init-btn');
    press('#tut-add-step');
    expect(el(IDS.leftTutorial).querySelectorAll('[data-tut-select]')).toHaveLength(2);
    expect(drawn().project.tutorial?.steps).toHaveLength(2);
    press('#btn-undo');
    expect(el(IDS.leftTutorial).querySelectorAll('[data-tut-select]')).toHaveLength(1);
  });

  it('メニューの幅を切り替える', async () => {
    await openEditor();
    press('#btn-toggle-drawer');
    expect(el('nav-drawer').classList.contains('mini')).toBe(true);
    press('#btn-toggle-drawer');
    expect(el('nav-drawer').classList.contains('mini')).toBe(false);
  });

  it('3D から離れたときだけ、構築を止めて描画の一時情報を捨てる', async () => {
    await openEditor('?view=3d');
    press(PRESS.preview3d);
    expect(mocks.scene.pause).not.toHaveBeenCalled();
    press(PRESS.meta);
    expect(mocks.scene.pause).toHaveBeenCalledTimes(1);
    press(PRESS.edit2d);
    expect(mocks.scene.pause).toHaveBeenCalledTimes(1);
    expect(mocks.renderer.renderLists.dispose).toHaveBeenCalledTimes(1);
  });

  it('編集の結果は、開いている画面にだけ反映する', async () => {
    await openEditor();
    press(PRESS.meta);
    mocks.draw.mockClear();
    el('meta-view').innerHTML = '';
    press('#btn-undo');
    expect(el('meta-view').children.length).toBeGreaterThan(0);
    expect(mocks.draw).not.toHaveBeenCalled();
    press(PRESS.preview3d);
    mocks.scene.update.mockClear();
    press('#btn-undo');
    expect(mocks.scene.clear).toHaveBeenCalledTimes(1);
    expect(mocks.scene.update).toHaveBeenCalledTimes(1);
    expect(mocks.draw).not.toHaveBeenCalled();
  });

  it('画面の大きさが変わったら、開いている画面を描き直す', async () => {
    await openEditor();
    /**
     * 大きさの変化で描き直した回数
     * @returns 2D と 3D の回数
     */
    const redrawn = (): number[] => {
      mocks.draw.mockClear();
      mocks.postFx.render.mockClear();
      window.dispatchEvent(new Event('resize'));
      return [mocks.draw.mock.calls.length, mocks.postFx.render.mock.calls.length];
    };
    expect(redrawn()).toEqual([1, 0]);
    press(PRESS.meta);
    expect(redrawn()).toEqual([0, 0]);
    press(PRESS.preview3d);
    expect(redrawn()).toEqual([0, 1]);
  });
});

describe('3D 簡易プレビュー', () => {
  /** @returns 3D の描画先 */
  const canvas3d = (): HTMLElement => el('gl');

  /** @returns 直前に描いたカメラ */
  const camera = (): THREE.PerspectiveCamera => mocks.postFx.render.mock.calls.at(-1)![1] as THREE.PerspectiveCamera;

  it('画面中央の周辺を構築し、大きさ・霞・見える範囲を合わせて描く', async () => {
    await openEditor('?view=3d&x=450&y=250&h=300');
    expect(mocks.scene.update).toHaveBeenLastCalledWith(expect.objectContaining({ id: expect.any(String) }), 450, 250);
    expect(sceneArgs().streaming).toEqual({ loadRadiusMeters: 550, unloadRadiusMeters: 800, progressive: true });
    expect(mocks.renderer.setSize.mock.calls).toEqual([[800, 600]]);
    expect(mocks.postFx.setSize).toHaveBeenCalledTimes(1);
    expect(mocks.culling).toHaveBeenLastCalledWith(expect.any(THREE.Group), 450, 250, 0);
    expect(mocks.daylight.updateHaze).toHaveBeenLastCalledWith(300);
    expect(mocks.renderer.render).not.toHaveBeenCalled();
    expect(el(IDS.info).textContent).toContain('チャンク (2, 1) | 高度 300m');
    expect(query()).toEqual({ view: '3d', x: '450', y: '250', cam: 'free', h: '300', yaw: '0', tilt: '33' });

    window.dispatchEvent(new Event('resize'));
    expect(mocks.renderer.setSize).toHaveBeenCalledTimes(1);
    Object.defineProperty(el('canvas-3d'), 'clientWidth', { value: 1000, configurable: true });
    window.dispatchEvent(new Event('resize'));
    expect(mocks.renderer.setSize).toHaveBeenLastCalledWith(1000, 600);
    Object.defineProperty(el('canvas-3d'), 'clientHeight', { value: 500, configurable: true });
    window.dispatchEvent(new Event('resize'));
    expect(mocks.renderer.setSize).toHaveBeenLastCalledWith(1000, 500);
    expect(mocks.postFx.setSize).toHaveBeenCalledTimes(3);
    expect(camera().aspect).toBe(2);
  });

  it('マップの外を映しても、チャンクは 0 と表示する', async () => {
    await openEditor('?view=3d&x=-450&y=-250');
    expect(el(IDS.info).textContent).toContain('チャンク (0, 0)');
  });

  it('ポストエフェクトが使えなければ、そのまま描く', async () => {
    mocks.createPostFx.mockReturnValue(null);
    await openEditor('?view=3d&time=20');
    expect(mocks.renderer.render).toHaveBeenCalled();
    expect(mocks.renderer.render.mock.calls.at(-1)![0]).toBeInstanceOf(THREE.Scene);
  });

  it('URL のカメラ・向き・傾きを使い、片方だけの指定では他方を既定のままにする', async () => {
    for (const [search, expected] of [
      ['&yaw=90&tilt=20', { cam: 'free', yaw: '90', tilt: '20' }],
      ['&yaw=45', { cam: 'free', yaw: '45', tilt: '33' }],
      ['&tilt=50', { cam: 'free', yaw: '0', tilt: '50' }],
      ['&cam=free-aerial', { cam: 'free-aerial' }],
    ] as const) {
      await openEditor(`?view=3d${search}`);
      expect(query()).toMatchObject(expected);
    }
  });

  it('品質と個別の指定を、シーンとポストエフェクトへ渡す', async () => {
    const features = await import('../../src/shared/GraphicsFeatures');
    for (const [search, quality] of [
      ['', 'high'],
      ['?quality=low', 'low'],
      ['?gfx=windowGlow:off,heightHaze:off,bloom:off', 'high'],
    ]) {
      await openEditor(search);
      const f = features.resolveGraphicsFeatures(quality, features.parseGfxOverrides(search));
      expect(sceneArgs().options).toEqual({
        includePickupMarkers: false,
        ...features.toSceneFeatureOptions(f, quality),
      });
      expect(mocks.setupDaylight.mock.calls.at(-1)!.slice(2)).toEqual(['noon', f.heightHaze]);
      expect(mocks.createPostFx.mock.calls.at(-1)!.slice(1)).toEqual([features.toPostFxOptions(f), 'noon']);
      sceneArgs().onBuilt(new THREE.Group());
      expect(mocks.applyLight.mock.calls.at(-1)!.slice(1)).toEqual(['uniforms', features.toWorldLightOptions(f)]);
    }
  });

  it('構築が終わったら、時刻の見た目を付けて次のフレームで描く', async () => {
    await openEditor('?view=3d');
    const scene = mocks.postFx.render.mock.calls.at(-1)![0] as THREE.Scene;
    const chunk = new THREE.Group();
    (mocks.culling.mock.calls.at(-1)![0] as THREE.Group).add(chunk);
    mocks.postFx.render.mockClear();
    const built = new THREE.Group();
    sceneArgs().onBuilt(built);
    expect(mocks.applyLight.mock.calls.at(-1)![0]).toBe(built);
    expect(mocks.postFx.setDayBlend).toHaveBeenLastCalledWith({ a: 'noon', b: 'noon', t: 0 });
    expect(mocks.updateLight).toHaveBeenLastCalledWith('uniforms', 0, 1);
    expect(mocks.aviation.mock.calls.at(-1)![0]).toBe(chunk);
    expect((scene.background as THREE.Color).getHex()).not.toBe(0x0f172a);
    expect(mocks.postFx.render).not.toHaveBeenCalled();
    nextFrame();
    expect(mocks.postFx.render).toHaveBeenCalledTimes(1);
  });

  it('2D を開いている間は、3D を構築も描画もしない', async () => {
    await openEditor();
    sceneArgs().onBuilt(new THREE.Group());
    nextFrame();
    expect(mocks.scene.update).not.toHaveBeenCalled();
    expect(mocks.postFx.render).not.toHaveBeenCalled();
  });

  it('構築や灯りの準備に失敗したら、理由をステータス欄と記録に出す', async () => {
    const logged = vi.spyOn(console, 'error').mockReturnValue();
    await openEditor('?view=3d');
    const failures = ['build', 'light'].map((m) => new Error(m));
    mocks.scene.update.mockReturnValueOnce(Promise.reject(failures[0]));
    press(PRESS.preview3d);
    await vi.waitFor(() => expect(logged).toHaveBeenLastCalledWith(failures[0]));
    expect(el(IDS.info).textContent).toBe('3Dプレビューの構築に失敗しました: Error: build');
    mocks.scene.setNightLighting.mockReturnValueOnce(Promise.reject(failures[1]));
    press('.day-time-slider button');
    await vi.waitFor(() => expect(logged).toHaveBeenLastCalledWith(failures[1]));
  });

  it('時刻を動かすと、灯りと見た目を変えて描き、URL には少し待ってから残す', async () => {
    await openEditor('?view=3d');
    const input = document.querySelector<HTMLInputElement>('.day-time-slider input')!;
    mocks.postFx.render.mockClear();
    input.value = String(22 * 60);
    input.dispatchEvent(new Event('input'));
    expect(mocks.scene.setNightLighting).toHaveBeenLastCalledWith(true);
    expect(mocks.postFx.setDayBlend.mock.calls.at(-1)![0]).toMatchObject({ a: 'night' });
    nextFrame();
    expect(mocks.postFx.render).toHaveBeenCalledTimes(1);
    expect(query()).not.toHaveProperty('time');
    vi.advanceTimersByTime(130);
    expect(query().time).toBe('22');
    press('.day-time-slider button');
    expect(mocks.scene.setNightLighting).toHaveBeenLastCalledWith(false);
    vi.advanceTimersByTime(130);
    expect(query()).not.toHaveProperty('time');
  });

  it('URL の時刻を、スライダーと灯りに反映する', async () => {
    await openEditor('?view=3d&time=21.5');
    expect(document.querySelector<HTMLInputElement>('.day-time-slider input')!.value).toBe('1290');
    expect(mocks.scene.setNightLighting.mock.calls).toEqual([[true]]);
    expect(mocks.postFx.setDayBlend).toHaveBeenCalled();
    const { getNightGlowMaterial } = await import('../../src/map/lighting/NightGlowMesh');
    expect(getNightGlowMaterial().visible).toBe(true);
    expect(query().time).toBe('21.5');
    mocks.scene.setNightLighting.mockClear();
    await openEditor('?view=3d&time=12');
    expect(mocks.scene.setNightLighting.mock.calls).toEqual([[false]]);
  });

  it('左ドラッグで回し、右ドラッグで動かす。離すと URL にすぐ残す', async () => {
    await openEditor('?view=3d&x=500&y=500&h=260');
    mouse(canvas3d(), 'mousedown', 400, 200, { button: 0 });
    mouse(window, 'mousemove', 450, 180);
    mouse(window, 'mousemove', 500, 160);
    expect(query().yaw).toBe('0');
    mouse(window, 'mouseup', 500, 160);
    const turned = query();
    // 画面の上半分で、右へ 100px・上へ 40px 動かした分だけ回る
    const { deltaYawRad } = computeEditorOrbitDelta(100, -40, 160, 0, 600);
    expect(Number(turned.yaw)).toBeCloseTo((deltaYawRad * 180) / Math.PI, 1);
    expect(Number(turned.tilt)).toBeGreaterThan(33);
    expect(turned).toMatchObject({ x: '500', y: '500' });
    mouse(window, 'mousemove', 700, 160);
    vi.advanceTimersByTime(130);
    expect(query()).toEqual(turned);

    key('h');
    expect(query()).toMatchObject({ yaw: '0', tilt: '33' });
    mocks.scene.update.mockClear();
    mouse(canvas3d(), 'mousedown', 400, 300, { button: 2 });
    mouse(window, 'mousemove', 380, 290);
    mouse(window, 'mousemove', 360, 280);
    nextFrame();
    expect(mocks.scene.update).toHaveBeenCalledTimes(1);
    mouse(window, 'mouseup', 360, 280);
    const [, x, y] = mocks.scene.update.mock.calls.at(-1) as unknown as [unknown, number, number];
    // 動かした量は、最後の位置と押した位置の差だけで決まる
    expect((x - 500) / (y - 500)).toBeCloseTo(2, 6);
    expect(x).toBeGreaterThan(500);
    expect(query()).toMatchObject({ x: String(Math.round(x * 10) / 10), y: String(Math.round(y * 10) / 10) });
  });

  it('描画先の外で押しても、視点は動かない', async () => {
    await openEditor('?view=3d');
    const before = query();
    const select = el('editor-camera-mode');
    mouse(select, 'mousedown', 400, 200, { button: 0 });
    mouse(window, 'mousemove', 500, 160);
    mouse(window, 'mouseup', 500, 160);
    vi.advanceTimersByTime(130);
    expect(query()).toEqual(before);
    const menu = new MouseEvent('contextmenu', { cancelable: true });
    el('canvas-3d').dispatchEvent(menu as Event);
    expect(menu.defaultPrevented).toBe(true);
  });

  it('カーソルの下の地面の座標を表示し、空や描画先の外では変えない', async () => {
    await openEditor('?view=3d&x=500&y=500');
    const coords = el(IDS.coords);
    mouse(window, 'mousemove', 400, 300);
    expect(coords.textContent).toBe('x: 0m, y: 0m | chunk: (0, 0)');
    mouse(canvas3d(), 'mousemove', 400, 300);
    expect(coords.textContent).toBe('x: 500m, y: 500m | chunk: (2, 2)');
    press(PRESS.meta);
    mouse(canvas3d(), 'mousemove', 100, 100);
    expect(coords.textContent).toBe('x: 500m, y: 500m | chunk: (2, 2)');
  });

  it('地形があれば、その高さの地面の座標を表示する', async () => {
    /**
     * 指定の高さの平らなマップを開き、画面の端の座標を読む
     * @param z 地面の高さ
     * @returns 表示
     */
    const edgeCoords = async (z: number): Promise<string> => {
      mocks.fetchMap.mockResolvedValue(
        createTestMapProject({
          /** @returns 地形セル */
          configureCell: () => ({ z, slopeEast: true, slopeSouth: true }),
        }),
      );
      await openEditor('?view=3d&map=m&x=400&y=400');
      mouse(canvas3d(), 'mousemove', 780, 300);
      return el(IDS.coords).textContent!;
    };
    const low = Number(/x: (\d+)m/.exec(await edgeCoords(0))![1]);
    const high = Number(/x: (\d+)m/.exec(await edgeCoords(60))![1]);
    expect(high).toBeLessThan(low - 10);
  });

  it('ホイールで高度を変え、まとめて 1 回だけ描く', async () => {
    await openEditor('?view=3d&h=200');
    mocks.postFx.render.mockClear();
    const wheel = new WheelEvent('wheel', { deltaY: 100, cancelable: true });
    el('canvas-3d').dispatchEvent(wheel as Event);
    expect(wheel.defaultPrevented).toBe(true);
    nextFrame();
    expect(mocks.postFx.render).toHaveBeenCalledTimes(1);
    expect(mocks.daylight.updateHaze).toHaveBeenLastCalledWith(expect.closeTo(224, 6));
    expect(query().h).toBe('200');
    vi.advanceTimersByTime(130);
    expect(query().h).toBe('224');
  });

  it('H キーは、3D で修飾キーも入力欄も使っていないときだけ角度を戻す', async () => {
    await openEditor('?view=3d&yaw=90');
    for (const extra of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }]) key('h', extra);
    key('g');
    key('h', {}, document.body.appendChild(document.createElement('input')));
    press(PRESS.meta);
    key('h');
    press(PRESS.preview3d);
    expect(query().yaw).toBe('90');
    mocks.postFx.render.mockClear();
    key('H');
    expect(query().yaw).toBe('0');
    expect(mocks.postFx.render).toHaveBeenCalledTimes(1);
  });

  it('カメラの種類を選ぶと、次のフレームで描き、URL にすぐ残す', async () => {
    await openEditor('?view=3d');
    const holder = el('editor-camera-mode');
    const select = (holder instanceof HTMLSelectElement ? holder : holder.querySelector('select')) as HTMLSelectElement;
    mocks.postFx.render.mockClear();
    select.value = 'classic';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    expect(query().cam).toBe('classic');
    nextFrame();
    expect(mocks.postFx.render).toHaveBeenCalledTimes(1);
  });

  it('スクリーンショットは描き直してから撮り、マップ・位置・高度の名前で保存する', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:png');
    const saved: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      saved.push(this.download);
    });
    await openEditor('?view=3d&x=100&y=300&h=150');
    const id = (mocks.scene.update.mock.calls.at(-1) as unknown as [MapProject])[0].spec.id;
    mocks.postFx.render.mockClear();
    press('#btn-editor-3d-screenshot');
    expect(mocks.postFx.render).toHaveBeenCalledTimes(1);
    expect(saved).toEqual([`editor_${id}_x100_y300_h150.png`]);
    expect(el(IDS.info).textContent).toBe(`スクリーンショットを保存しました: ${saved[0]}`);
    host().onDistributedMapOpened('tokyo');
    press('#btn-editor-3d-screenshot');
    expect(saved[1]).toBe('editor_tokyo_x100_y300_h150.png');
    const capture = (window as unknown as { __editorCapture3D: () => string }).__editorCapture3D;
    expect(capture()).toBe('data:png');
    expect(mocks.postFx.render).toHaveBeenCalledTimes(3);
  });
});

describe('マップの読み込みとプレビューの起動', () => {
  it('読み込んだマップへ差し替えて中央を映し、取り消せる', async () => {
    await openEditor();
    broadcast.mockClear();
    host().loadIntoEditor(createTestMapProject({ chunksX: 8, chunksY: 2 }));
    expect(drawn().project.spec.id).toBe('test_map');
    expect(drawn()).toMatchObject({ camX: 800, camY: 200, hoverTarget: null });
    expect(broadcast).toHaveBeenCalledTimes(1);
    host().showStatus('保存しました');
    expect(el(IDS.info).textContent).toBe('保存しました');
    press('#btn-undo');
    expect(drawn().project.spec.id).toBe('test_map');
  });

  it('配布マップを開いたら、その ID を URL にすぐ残す', async () => {
    await openEditor();
    host().onDistributedMapOpened('shibuya');
    expect(query().map).toBe('shibuya');
  });

  it('続けて操作しても、URL への反映は最後の 1 回にまとめる', async () => {
    await openEditor();
    const replace = vi.spyOn(window.history, 'replaceState');
    const canvas = el('canvas-2d');
    for (let i = 0; i < 3; i++) {
      canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -1, cancelable: true }) as Event);
      vi.advanceTimersByTime(60);
    }
    expect(replace).not.toHaveBeenCalled();
    vi.advanceTimersByTime(130);
    expect(replace).toHaveBeenCalledTimes(1);
    expect(query().zoom).toBe('1.22');
    canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -1, cancelable: true }) as Event);
    press(PRESS.meta);
    expect(replace).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(130);
    expect(replace).toHaveBeenCalledTimes(2);
  });

  it('実ゲームプレビューは、下書きを保存してから別タブで開き、開いた頃に編集内容を送る', async () => {
    await openEditor();
    const open = vi.fn();
    vi.stubGlobal('open', open);
    broadcast.mockClear();
    press('#btn-open-preview');
    expect(saveDraft).toHaveBeenCalledTimes(1);
    expect(open).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(open.mock.calls).toEqual([['./?preview=1', 'tokyo25d-preview']]));
    expect(broadcast).not.toHaveBeenCalled();
    vi.advanceTimersByTime(610);
    expect(broadcast).toHaveBeenCalledTimes(1);
  });
});
