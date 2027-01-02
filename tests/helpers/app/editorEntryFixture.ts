import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterAll, afterEach, beforeEach, expect, vi } from 'vitest';
import type { MapProject } from '../../../src/domain/schema/mapSchema';
import type { EditorLayerController } from '../../../src/editor/EditorLayerController';
import type { EditorMapFilesHost } from '../../../src/editor/EditorMapFiles';
import type { EditorViewState } from '../../../src/editor/EditorViewState';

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
vi.mock('../../../src/editor/Editor2DRenderer', () => ({ drawEditor2D: mocks.draw }));
vi.mock('../../../src/editor/EditorMapFiles', () => ({
  /**
   * 保存・読み込みの結果の伝え先を控える
   * @param host 伝え先
   */
  bindEditorMapFiles: (host: unknown) => {
    mocks.host.current = host;
  },
  fetchDistributedMap: mocks.fetchMap,
}));
vi.mock('../../../src/editor/EditorPreviewScene', async () => {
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
vi.mock('../../../src/map/V3SceneBuilder', () => ({ updateV3SceneCulling: mocks.culling }));
vi.mock('../../../src/map/buildings/RooftopLayer', () => ({ setV3AviationLightLook: mocks.aviation }));
vi.mock('../../../src/map/shaders/WorldLightShader', () => ({
  applyWorldLightToGroup: mocks.applyLight,
  getWorldLightUniforms: vi.fn(() => 'uniforms'),
  updateWorldLightUniforms: mocks.updateLight,
}));
vi.mock('../../../src/shared/DaylightScene', () => ({ setupDaylightScene: mocks.setupDaylight }));
vi.mock('../../../src/shared/PostFxPipeline', () => ({ createPostFxPipeline: mocks.createPostFx }));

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
  const { MapEditorStore } = await import('../../../src/editor/MapEditorStore');
  saveDraft = vi.spyOn(MapEditorStore.prototype, 'saveDraftToIndexedDb').mockResolvedValue(undefined as never) as never;
  broadcast = vi.spyOn(MapEditorStore.prototype, 'broadcastPreview').mockReturnValue(undefined as never) as never;
  await import('../../../src/editor/main');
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

export {
  mocks,
  PAGE,
  PRESS,
  IDS,
  saveDraft,
  broadcast,
  openEditor,
  el,
  press,
  enlargeBrush,
  nextFrame,
  drawn,
  query,
  mouse,
  key,
  shown,
  activeButtons,
  sceneArgs,
  host,
};
