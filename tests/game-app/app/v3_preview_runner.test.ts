import type * as THREE from 'three';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getProjectTerrainSurface } from '../../../src/domain/road/roadCorridor';
import type { MapProject } from '../../../src/domain/schema/mapSchema';
import type { V3PreviewOptions } from '../../../src/game-app/app/V3PreviewRunner';
import { createTestMapProject } from '../../helpers/world/testMapProject';

/** エディタから届く更新 */
interface SyncPayload {
  project: MapProject;
  focusCx: number;
  focusCy: number;
  focusX?: number;
  focusY?: number;
}

const mocks = vi.hoisted(() => ({
  renderers: [] as Array<{ options: unknown; domElement: EventTarget; setSize: unknown; render: unknown }>,
  populate: vi.fn(),
  release: vi.fn(),
  loadDraft: vi.fn(),
  receiveSync: vi.fn(),
  previewLights: vi.fn(),
  giantVisions: vi.fn(),
  applyLight: vi.fn(),
  updateLight: vi.fn(),
  noteFrame: vi.fn(),
  background: [] as Array<() => void>,
  seeThrough: { attach: vi.fn(), attachActors: vi.fn(), update: vi.fn(), disable: vi.fn() },
}));

vi.mock('three', async (importOriginal) => {
  /** WebGL を使わないレンダラーの代役 */
  class FakeWebGLRenderer {
    domElement = new EventTarget();
    setSize = vi.fn();
    render = vi.fn();
    /**
     * 生成を記録する
     * @param options 生成オプション
     */
    constructor(readonly options: unknown) {
      mocks.renderers.push(this);
    }
  }
  return { ...(await importOriginal<object>()), WebGLRenderer: FakeWebGLRenderer };
});
vi.mock('../../../src/map/V3SceneBuilder', () => ({
  populateV3SceneGroup: mocks.populate,
  releaseGpuGeometry: mocks.release,
}));
vi.mock('../../../src/map/V3RuntimeBridge', async () => ({
  RegionStreamManager: (await import('../../../src/map/runtime/RegionStreaming')).RegionStreamManager,
  loadEditorDraftFromIndexedDb: mocks.loadDraft,
  receiveEditorPreviewSync: mocks.receiveSync,
}));
vi.mock('../../../src/map/preview/PreviewLights', () => ({ addPreviewLights: mocks.previewLights }));
vi.mock('../../../src/map/buildings/GiantVisionMesh', () => ({ updateGiantVisions: mocks.giantVisions }));
vi.mock('../../../src/map/preview/PreviewSeeThrough', () => ({ createPreviewSeeThrough: vi.fn(() => mocks.seeThrough) }));
vi.mock('../../../src/map/shaders/WorldLightShader', () => ({
  applyWorldLightToGroup: mocks.applyLight,
  getWorldLightUniforms: vi.fn(() => 'uniforms'),
  updateWorldLightUniforms: mocks.updateLight,
}));
vi.mock('../../../src/game-app/app/BackgroundFrames', () => ({
  /** 画面が隠れている間の処理を、テストから呼べるように控える代役 */
  BackgroundFrames: class {
    noteFrame = mocks.noteFrame;
    /**
     * 処理を控える
     * @param onFrame 描画を省いた 1 フレームの処理
     */
    constructor(onFrame: () => void) {
      mocks.background.push(onFrame);
    }
  },
}));

// 同じワーカーのほかのテストと、差し替えたモジュール・本物のモジュールを混ぜない
vi.resetModules();
const { startV3PreviewMode } = await import('../../../src/game-app/app/V3PreviewRunner');
afterAll(() => {
  vi.resetModules();
});

/** 画面の要素の代役 */
class FakeElement {
  style: Record<string, string> = {};
  innerHTML = 'old';
  textContent = '';
  readonly children: unknown[] = [];
  /**
   * 子を加える
   * @param child 子
   */
  appendChild(child: unknown): void {
    this.children.push(child);
  }
}

let now = 0;
let frames: Array<() => void> = [];

beforeEach(() => {
  now = 1000;
  frames = [];
  mocks.renderers.length = 0;
  mocks.background.length = 0;
  mocks.populate.mockResolvedValue(undefined);
  mocks.loadDraft.mockResolvedValue(createTestMapProject({ chunksX: 2, chunksY: 1, nodes: [] }));
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.stubGlobal('window', Object.assign(new EventTarget(), { innerWidth: 800, innerHeight: 400 }));
  vi.stubGlobal('document', { createElement: vi.fn(() => new FakeElement()) });
  vi.stubGlobal('requestAnimationFrame', (callback: () => void) => frames.push(callback));
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

/**
 * カメラリグの代役
 * @returns リグ（中心は setCenter・focusOn で動く）
 */
function fakeRig() {
  const center = { x: 0, y: 0 };
  /**
   * 中心を動かす
   * @param x X
   * @param y Y
   */
  const move = (x: number, y: number): void => {
    Object.assign(center, { x, y });
  };
  return {
    camera: { updateMatrixWorld: vi.fn() },
    /** @returns カメラ */
    getCamera(): THREE.PerspectiveCamera {
      return this.camera as unknown as THREE.PerspectiveCamera;
    },
    getCenter: vi.fn(() => center),
    setCenter: vi.fn(move),
    focusOn: vi.fn(move),
    getHeight: vi.fn(() => 160.4),
    isFreeView: vi.fn(() => false),
    getDragScale: vi.fn(() => 0.5),
    zoom: vi.fn(),
    resize: vi.fn(),
    update: vi.fn(),
  };
}

/**
 * プレビューを起動する
 * @param extra 起動オプション
 * @param root 描画先のルート要素
 * @returns 起動後の部品と操作
 */
async function start(extra: Partial<V3PreviewOptions> = {}, root = new FakeElement()) {
  const rig = fakeRig();
  const createCameraRig = vi.fn(() => rig);
  await startV3PreviewMode(root as unknown as HTMLElement, { createCameraRig, ...extra });
  const [renderer] = mocks.renderers;
  return {
    rig,
    root,
    renderer: renderer as unknown as {
      options: unknown;
      setSize: ReturnType<typeof vi.fn>;
      render: ReturnType<typeof vi.fn>;
    },
    canvas: renderer.domElement,
    createCameraRig,
    hud: root.children[0] as FakeElement,
    /** エディタからの更新を届ける処理 */
    sync: mocks.receiveSync.mock.calls[0]?.[1] as (payload: SyncPayload) => void,
    /**
     * 時間を進めて次のフレームを動かす
     * @param ms 進める時間
     */
    frame(ms: number): void {
      now += ms;
      frames.splice(0).forEach((run) => run());
    },
  };
}

/**
 * 入力のイベントを起こす
 * @param target 対象
 * @param type 種類
 * @param props イベントの値
 * @returns 既定の動作が止められたら true
 */
function fire(target: EventTarget, type: string, props: object = {}): boolean {
  const event = Object.assign(new Event(type, { cancelable: true }), props);
  target.dispatchEvent(event);
  return event.defaultPrevented;
}

/**
 * Mob の代役
 * @returns Mob
 */
function fakeMobs() {
  return { group: {} as THREE.Group, attach: vi.fn(), update: vi.fn(), dispose: vi.fn() };
}

/** 積まれた非同期の処理をすべて終わらせる */
async function settle(): Promise<void> {
  await new Promise((resolve) => setImmediate(resolve));
}

describe('実ゲームプレビューの起動', () => {
  it('ルートを画面いっぱいにし、起動中の表示と描画先を置く', async () => {
    let textWhileLoading = '';
    const root = new FakeElement();
    mocks.loadDraft.mockImplementation(async () => {
      textWhileLoading = (root.children[0] as FakeElement).textContent;
      return createTestMapProject({ chunksX: 1, chunksY: 1 });
    });
    const { renderer, canvas, hud, createCameraRig } = await start({}, root);
    expect(root.innerHTML).toBe('');
    expect(root.style).toEqual({ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden' });
    expect(root.children).toEqual([hud, canvas]);
    expect(textWhileLoading).toBe('Tokyo Car Thief 実ゲームプレビューモード 起動中...');
    expect(hud.style.cssText).toContain('position:fixed;top:12px;left:12px;');
    expect(hud.style.cssText).toContain('pointer-events:none;');
    expect(renderer.options).toEqual({ antialias: true, stencil: true });
    expect(renderer.setSize).toHaveBeenCalledExactlyOnceWith(800, 400);
    expect(createCameraRig).toHaveBeenCalledExactlyOnceWith(2);
  });

  it('高さ 0 の画面でも、縦横比を割り算で壊さない', async () => {
    Object.assign(window, { innerHeight: 0 });
    const { createCameraRig } = await start();
    expect(createCameraRig).toHaveBeenCalledWith(800);
  });

  it('描画環境の注入があればそれを使い、無ければ共通のライトを置く', async () => {
    await start();
    expect(mocks.previewLights).toHaveBeenCalledTimes(1);
    const scene = mocks.previewLights.mock.calls[0][0] as THREE.Scene;
    expect((scene.background as THREE.Color).getHex()).toBe(0x0f172a);
    mocks.previewLights.mockClear();
    const updateHaze = vi.fn();
    const setupScene = vi.fn(() => ({ updateHaze }));
    const { renderer } = await start({ setupScene });
    expect(setupScene).toHaveBeenCalledTimes(1);
    expect(renderer).toBeDefined();
    expect(mocks.previewLights).not.toHaveBeenCalled();
    expect(updateHaze).toHaveBeenLastCalledWith(160.4);
  });

  it('下書きの最初のノードへ注目し、ノードが無ければ既定の位置のままにする', async () => {
    const empty = await start();
    expect(empty.rig.focusOn.mock.calls).toEqual([[200, 200]]);
    mocks.loadDraft.mockResolvedValue({
      ...createTestMapProject({ chunksX: 1, chunksY: 1 }),
      nodes: [{ id: 'a', x: 33, y: 44 }],
    });
    const { rig } = await start();
    expect(rig.focusOn.mock.calls).toEqual([
      [200, 200],
      [33, 44],
    ]);
  });

  it('下書きが無ければ、エディタからの起動を促して失敗する', async () => {
    mocks.loadDraft.mockResolvedValue(null);
    await expect(start()).rejects.toThrow(
      'IndexedDB にプレビュー対象プロジェクトが見つかりません。エディタから起動してください。',
    );
    expect(mocks.populate).not.toHaveBeenCalled();
  });

  it('アイテムの印と注入された描画機能でシーンを作り、透かしと世界の光を付ける', async () => {
    const worldLight = { cloudShadows: true } as never;
    const project = createTestMapProject({ chunksX: 1, chunksY: 1 });
    mocks.loadDraft.mockResolvedValue(project);
    await start({ sceneOptions: { glassGlare: true }, worldLight });
    const [group, built, options] = mocks.populate.mock.calls[0];
    expect(built).toBe(project);
    expect(options).toEqual({ includePickupMarkers: true, glassGlare: true });
    expect(mocks.applyLight).toHaveBeenCalledExactlyOnceWith(group, 'uniforms', worldLight);
    expect(mocks.seeThrough.attach).toHaveBeenCalledExactlyOnceWith(group);
    const scene = mocks.previewLights.mock.calls[0][0] as THREE.Scene;
    expect(scene.children).toEqual([group]);
    mocks.applyLight.mockClear();
    await start();
    expect(mocks.applyLight).not.toHaveBeenCalled();
  });

  it('カメラの操作部品に、ルートとリグを渡す', async () => {
    const mountCameraControls = vi.fn();
    const { root, rig } = await start({ mountCameraControls });
    expect(mountCameraControls).toHaveBeenCalledExactlyOnceWith(root, rig);
  });
});

describe('実ゲームプレビューの操作', () => {
  it.each([
    [['d'], 1, 0],
    [['ArrowRight'], 1, 0],
    [['a'], -1, 0],
    [['ArrowLeft'], -1, 0],
    [['S'], 0, 1],
    [['ArrowDown'], 0, 1],
    [['W'], 0, -1],
    [['ArrowUp'], 0, -1],
    [['a', 'd', 'w', 's'], 0, 0],
    [['d', 's'], 1, 1],
    [['q'], 0, 0],
  ])('キー %j でカメラを (%i, %i) へ動かし、離すと止める', async (keys, moveX, moveY) => {
    const { rig, frame } = await start();
    for (const key of keys) expect(fire(window, 'keydown', { key })).toBe(false);
    frame(20);
    expect(rig.update).toHaveBeenLastCalledWith(0.02, moveX, moveY);
    for (const key of keys) fire(window, 'keyup', { key: key.toUpperCase() });
    frame(20);
    expect(rig.update).toHaveBeenLastCalledWith(0.02, 0, 0);
  });

  it('F3 で FPS の表示を切り替え、毎フレームの時間を渡す', async () => {
    const fps = { update: vi.fn(), toggle: vi.fn(() => true) };
    const mountFpsMonitor = vi.fn(() => fps);
    const { root, frame } = await start({ mountFpsMonitor });
    expect(mountFpsMonitor).toHaveBeenCalledExactlyOnceWith(root);
    fire(window, 'keydown', { key: 'a' });
    expect(fps.toggle).not.toHaveBeenCalled();
    expect(fire(window, 'keydown', { key: 'F3' })).toBe(true);
    expect(fps.toggle).toHaveBeenCalledTimes(1);
    frame(25);
    expect(fps.update).toHaveBeenLastCalledWith(25);
  });

  it('FPS の表示が無くても F3 で失敗しない', async () => {
    await start();
    expect(fire(window, 'keydown', { key: 'F3' })).toBe(true);
  });

  it('ドラッグした分だけ、押した時の中心から逆へ動かす', async () => {
    const { rig, canvas } = await start();
    fire(window, 'mousemove', { clientX: 5, clientY: 5 });
    expect(rig.setCenter).not.toHaveBeenCalled();
    fire(canvas, 'mousedown', { clientX: 100, clientY: 50 });
    fire(window, 'mousemove', { clientX: 110, clientY: 80 });
    fire(window, 'mousemove', { clientX: 90, clientY: 40 });
    expect(rig.setCenter.mock.calls).toEqual([
      [195, 185],
      [205, 205],
    ]);
    fire(window, 'mouseup');
    fire(window, 'mousemove', { clientX: 0, clientY: 0 });
    expect(rig.setCenter).toHaveBeenCalledTimes(2);
  });

  it('ホイールでズームし、ページの移動と右クリックのメニューは止める', async () => {
    const { rig, canvas } = await start();
    expect(fire(canvas, 'wheel', { deltaY: 120 })).toBe(true);
    expect(rig.zoom).toHaveBeenCalledExactlyOnceWith(120);
    expect(fire(canvas, 'contextmenu')).toBe(true);
  });

  it('ホイールは、既定の動作を止められる形で受け取る', async () => {
    const listen = vi.spyOn(EventTarget.prototype, 'addEventListener');
    await start();
    expect(listen.mock.calls.find(([type]) => type === 'wheel')?.[2]).toEqual({ passive: false });
  });

  it('画面の大きさが変わったら、描画先・ポストエフェクト・カメラへ伝える', async () => {
    const postFx = { setSize: vi.fn(), update: vi.fn(), render: vi.fn(), triggerShock: vi.fn() };
    const { rig, renderer } = await start({ createPostFx: vi.fn(() => postFx) });
    Object.assign(window, { innerWidth: 640, innerHeight: 480 });
    fire(window, 'resize');
    expect(renderer.setSize).toHaveBeenLastCalledWith(640, 480);
    expect(rig.resize).toHaveBeenCalledExactlyOnceWith(640, 480);
    expect(postFx.setSize).toHaveBeenCalledTimes(1);
  });

  it('X キーで、画面中央の地面の高さに衝撃を起こす', async () => {
    const project = createTestMapProject({ chunksX: 2, chunksY: 1, nodes: [] });
    project.terrainCells = project.terrainCells.map((cell) => ({ ...cell, elevation: 6 }));
    const flat = { ...project, terrainCells: [] };
    const postFx = { setSize: vi.fn(), update: vi.fn(), render: vi.fn(), triggerShock: vi.fn() };
    for (const draft of [project, flat]) {
      mocks.loadDraft.mockResolvedValue(draft);
      const { rig } = await start({ createPostFx: vi.fn(() => postFx) });
      rig.focusOn(150, 60);
      postFx.triggerShock.mockClear();
      fire(window, 'keydown', { key: 'z' });
      expect(postFx.triggerShock).not.toHaveBeenCalled();
      fire(window, 'keydown', { key: 'X' });
      const height = draft === flat ? 0 : getProjectTerrainSurface(project).meshHeightAt(150, 60);
      expect(postFx.triggerShock).toHaveBeenLastCalledWith(150, 60, height, 1);
      vi.stubGlobal('window', Object.assign(new EventTarget(), { innerWidth: 800, innerHeight: 400 }));
    }
    await start();
    expect(() => fire(window, 'keydown', { key: 'x' })).not.toThrow();
  });
});

describe('実ゲームプレビューのフレーム', () => {
  it('ポストエフェクトがあればそれで描き、無ければシーンを直接描いて、次のフレームを予約する', async () => {
    const plain = await start({ createPostFx: vi.fn(() => null) });
    const scene = mocks.previewLights.mock.calls[0][0] as THREE.Scene;
    expect(plain.renderer.render).toHaveBeenCalledExactlyOnceWith(scene, plain.rig.camera);
    expect(plain.rig.camera.updateMatrixWorld).toHaveBeenCalledWith(true);
    expect(frames).toHaveLength(1);
    plain.frame(16);
    expect(plain.renderer.render).toHaveBeenCalledTimes(2);
    expect(mocks.noteFrame).toHaveBeenCalledTimes(2);
    expect(frames).toHaveLength(1);

    const postFx = { setSize: vi.fn(), update: vi.fn(), render: vi.fn(), triggerShock: vi.fn() };
    const createPostFx = vi.fn(() => postFx);
    frames = [];
    mocks.renderers.length = 0;
    const { rig, renderer, frame } = await start({ createPostFx });
    expect(createPostFx).toHaveBeenCalledExactlyOnceWith(renderer);
    frame(20);
    expect(postFx.update).toHaveBeenLastCalledWith(0.02, rig.camera);
    expect(postFx.render).toHaveBeenCalledTimes(2);
    expect(renderer.render).not.toHaveBeenCalled();
  });

  it('経過時間は 0.5ms から 0.1 秒の間に収め、雲と巨大ビジョンの時刻を進める', async () => {
    const { rig, frame } = await start();
    expect(rig.update).toHaveBeenLastCalledWith(0.0005, 0, 0);
    frame(40);
    expect(rig.update).toHaveBeenLastCalledWith(0.04, 0, 0);
    frame(5000);
    expect(rig.update).toHaveBeenLastCalledWith(0.1, 0, 0);
    const [uniforms, time, strength] = mocks.updateLight.mock.lastCall as [unknown, number, number];
    expect([uniforms, strength]).toEqual(['uniforms', 1]);
    expect(time).toBeCloseTo(0.1405, 9);
    expect(mocks.giantVisions.mock.lastCall?.[0]).toBeCloseTo(0.1405, 9);
  });

  it('追跡カメラでは注視点の足元から透かし、自由俯瞰では透かさない', async () => {
    const { rig, frame } = await start();
    const group = mocks.populate.mock.calls[0][0];
    mocks.seeThrough.update.mockClear();
    frame(20);
    expect(mocks.seeThrough.update).toHaveBeenCalledExactlyOnceWith(
      rig.camera,
      group,
      { x: 200, y: 200, z: expect.any(Number) },
      0.02,
    );
    expect(mocks.seeThrough.disable).not.toHaveBeenCalled();
    rig.isFreeView.mockReturnValue(true);
    frame(20);
    expect(mocks.seeThrough.update).toHaveBeenCalledTimes(1);
    expect(mocks.seeThrough.disable).toHaveBeenCalledTimes(1);
  });

  it('位置・高度・チャンク・カメラモード・読み込んだ区画を表示する', async () => {
    const { rig, hud, frame } = await start({ describeCameraMode: vi.fn(() => '標準（徒歩）') });
    rig.focusOn(950.4, 230.6);
    frame(16);
    const lines = hud.innerHTML.split('<br/>');
    expect(lines[0]).toBe('<b>実ゲームプレビュー (?preview=1 / 4レイヤー道路・25m地形統一)</b>');
    expect(lines[1]).toBe('カメラ: (950m, 231m) | 高度: 160m | チャンク: (4, 1) [active]');
    expect(lines[2]).toBe('カメラモード: 標準（徒歩）');
    expect(lines[3]).toBe('キャッシュリージョン: 0_0, 1_0');
    expect(lines[4]).toBe(
      '操作: マウスドラッグ / WASD で移動 / ホイールでズーム（自由俯瞰系のみ。標準・航空写真はゲーム本体同様の速度連動ズーム）',
    );
    const plain = await start();
    expect(plain.hud.innerHTML.split('<br/>')).toHaveLength(4);
    expect(plain.hud.innerHTML).not.toContain('カメラモード');
    expect(plain.hud.innerHTML).toMatch(/^<b>[^<]*<\/b><br\/>カメラ: [^<]*<br\/>キャッシュリージョン: /);
  });

  it('表示の内容が変わったときだけ、画面の文字を書き直す', async () => {
    const { rig, hud, frame } = await start();
    let writes = 0;
    let html = hud.innerHTML;
    Object.defineProperty(hud, 'innerHTML', {
      get: vi.fn(() => html),
      set: vi.fn((value: string) => {
        writes += 1;
        html = value;
      }),
    });
    frame(16);
    frame(16);
    expect(writes).toBe(0);
    rig.focusOn(230, 200);
    frame(16);
    frame(16);
    expect(writes).toBe(1);
    expect(html).toContain('カメラ: (230m, 200m)');
  });

  it('読み込んだ区画は 16 個まで覚える', async () => {
    const { rig, hud, frame } = await start();
    for (let i = 0; i < 20; i++) {
      rig.focusOn(i * 800 + 400, 400);
      frame(16);
    }
    const line = hud.innerHTML.split('<br/>')[2];
    expect(line.split(', ')).toHaveLength(16);
  });

  it('Mob を注視点の周りで動かし、透かしを付ける', async () => {
    const mobs = fakeMobs();
    const project = createTestMapProject({ chunksX: 1, chunksY: 1, nodes: [] });
    mocks.loadDraft.mockResolvedValue(project);
    const createMobs = vi.fn(() => mobs);
    const { frame } = await start({ createMobs });
    expect(createMobs).toHaveBeenCalledExactlyOnceWith(project);
    const scene = mocks.previewLights.mock.calls[0][0];
    expect(mobs.attach).toHaveBeenCalledExactlyOnceWith(scene, mocks.populate.mock.calls[0][0]);
    frame(20);
    expect(mobs.update).toHaveBeenLastCalledWith(0.02, { x: 200, y: 200 }, expect.closeTo(0.0205, 9));
    expect(mocks.seeThrough.attachActors).toHaveBeenLastCalledWith(mobs.group);
  });

  it('画面が隠れている間は、描かずに Mob と雲の時刻だけを進める', async () => {
    const mobs = fakeMobs();
    const { renderer, rig, frame } = await start({ createMobs: vi.fn(() => mobs) });
    renderer.render.mockClear();
    now += 60;
    mocks.background[0]();
    expect(mobs.update).toHaveBeenLastCalledWith(0.06, rig.getCenter(), expect.closeTo(0.0605, 9));
    now += 900;
    mocks.background[0]();
    expect(mobs.update).toHaveBeenLastCalledWith(0.1, rig.getCenter(), expect.closeTo(0.1605, 9));
    expect(renderer.render).not.toHaveBeenCalled();
    frame(10);
    expect(rig.update).toHaveBeenLastCalledWith(0.01, 0, 0);
    await start();
    expect(() => mocks.background[1]()).not.toThrow();
  });
});

describe('エディタからの更新', () => {
  const next = createTestMapProject({ chunksX: 3, chunksY: 1, nodes: [] });

  it('注目点が座標で届けばそこへ、無ければチャンクの中央へ動かして作り直す', async () => {
    const { rig, sync } = await start();
    expect(mocks.receiveSync.mock.calls[0][0]).toBe('map-preview-channel');
    sync({ project: next, focusCx: 2, focusCy: 1 });
    expect(rig.focusOn).toHaveBeenLastCalledWith(500, 300);
    sync({ project: next, focusCx: 2, focusCy: 1, focusX: 0, focusY: 7 });
    expect(rig.focusOn).toHaveBeenLastCalledWith(0, 7);
    await settle();
    expect(mocks.populate.mock.lastCall?.[1]).toBe(next);
  });

  it('作り直しを始めたら古い Mob をすぐに片付け、終わってから新しい Mob を出す', async () => {
    const [first, second] = [fakeMobs(), fakeMobs()];
    const createMobs = vi.fn().mockReturnValueOnce(first).mockReturnValueOnce(second);
    const { sync, frame } = await start({ createMobs });
    let finish: () => void = vi.fn();
    mocks.populate.mockReturnValueOnce(new Promise<void>((resolve) => (finish = resolve)));
    sync({ project: next, focusCx: 0, focusCy: 0 });
    expect(first.dispose).toHaveBeenCalledTimes(1);
    await settle();
    first.update.mockClear();
    frame(16);
    expect(first.update).not.toHaveBeenCalled();
    expect(createMobs).toHaveBeenCalledTimes(1);
    finish();
    await settle();
    expect(createMobs).toHaveBeenLastCalledWith(next);
    frame(16);
    expect(second.update).toHaveBeenCalledTimes(1);
  });

  it('作り直しの途中で次の更新が届いたら、途中のマップの Mob は出さない', async () => {
    const createMobs = vi.fn(() => fakeMobs());
    const { sync } = await start({ createMobs });
    createMobs.mockClear();
    const latest = { ...next };
    sync({ project: next, focusCx: 0, focusCy: 0 });
    sync({ project: latest, focusCx: 0, focusCy: 0 });
    await settle();
    expect(createMobs.mock.calls).toEqual([[latest]]);
  });

  it('作り直す前に、古い形状を GPU から解放する', async () => {
    const { sync } = await start();
    const group = mocks.populate.mock.calls[0][0];
    mocks.release.mockClear();
    const order: string[] = [];
    mocks.release.mockImplementation(() => order.push('release'));
    mocks.populate.mockImplementation(async () => {
      order.push('populate');
    });
    sync({ project: next, focusCx: 0, focusCy: 0 });
    await settle();
    expect(order).toEqual(['release', 'populate']);
    expect(mocks.release).toHaveBeenCalledExactlyOnceWith(group);
  });

  it('作り直しは 1 つずつ行い、待っている間に古くなった更新は飛ばす', async () => {
    const createMobs = vi.fn(() => fakeMobs());
    const { sync } = await start({ createMobs });
    mocks.populate.mockClear();
    createMobs.mockClear();
    let finish: () => void = vi.fn();
    mocks.populate.mockReturnValueOnce(new Promise<void>((resolve) => (finish = resolve)));
    const [first, skipped, latest] = [{ ...next }, { ...next }, { ...next }];
    sync({ project: first, focusCx: 0, focusCy: 0 });
    await settle();
    sync({ project: skipped, focusCx: 0, focusCy: 0 });
    sync({ project: latest, focusCx: 0, focusCy: 0 });
    await settle();
    expect(mocks.populate).toHaveBeenCalledTimes(1);
    finish();
    await settle();
    expect(mocks.populate).toHaveBeenCalledTimes(2);
    expect(mocks.populate.mock.calls[0][1]).toBe(first);
    expect(mocks.populate.mock.calls[1][1]).toBe(latest);
    expect(createMobs).toHaveBeenCalledTimes(1);
  });

  it('作り直しに失敗しても知らせるだけにし、次の更新は作り直す', async () => {
    const report = vi.spyOn(console, 'error').mockImplementation(vi.fn());
    const { sync } = await start();
    const failure = new Error('壊れたマップ');
    mocks.populate.mockRejectedValueOnce(failure);
    sync({ project: next, focusCx: 0, focusCy: 0 });
    await settle();
    expect(report).toHaveBeenCalledExactlyOnceWith(expect.any(String), failure);
    const latest = { ...next };
    sync({ project: latest, focusCx: 0, focusCy: 0 });
    await settle();
    expect(mocks.populate.mock.lastCall?.[1]).toBe(latest);
  });

  it('最初のマップを作れなければ、起動を失敗にする', async () => {
    mocks.populate.mockRejectedValueOnce(new Error('壊れたマップ'));
    await expect(start()).rejects.toThrow('壊れたマップ');
  });
});
