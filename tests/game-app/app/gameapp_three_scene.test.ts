// @vitest-environment happy-dom
import * as THREE from 'three';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorldState } from '../../../src/game-app/game/WorldState';
import { gameAppParts } from '../../helpers/app/gameAppParts';
import { createMinimalTestWorld } from '../../helpers/world/testMapProject';

/**
 * WebGL を使う描画部品の差し替え。
 * happy-dom には WebGL が無いため、GameApp.initThreeScene の組み立て（生成・配置・設定の受け渡し）だけを検証する。
 * 各部品の描画そのものは部品ごとのテストで検証する。
 */
const fakes = vi.hoisted(() => ({
  renderers: [] as Array<{
    options: unknown;
    pixelRatio: number;
    size: [number, number] | null;
    domElement: HTMLCanvasElement;
    dispose: () => void;
  }>,
  sprites: [] as Array<{ args: unknown[] }>,
  streamers: [] as Array<{ args: unknown[]; initAt: ReturnType<typeof import('vitest').vi.fn> }>,
  markerDispose: 0,
  knockableDispose: 0,
  streamerDispose: 0,
  cachedProject: null as null | { spec: { seed: number } },
  hasOpfs: false,
  populate: null as null | ((...args: unknown[]) => Promise<void>),
  initAtGate: null as null | Promise<void>,
  applyWorldLight: [] as unknown[][],
  applySeeThrough: [] as unknown[][],
  /** シェーダを差し込んだ順 */
  attachOrder: [] as string[],
  daylightArgs: [] as unknown[][],
  postFxArgs: [] as unknown[][],
  postFx: null as unknown,
}));

vi.mock('three', async (importOriginal) => {
  const actual = await importOriginal<typeof import('three')>();
  /** WebGL を使わないレンダラーの代役 */
  class FakeWebGLRenderer {
    options: unknown;
    pixelRatio = 0;
    size: [number, number] | null = null;
    domElement = document.createElement('canvas');
    toneMapping = 0;
    toneMappingExposure = 1;
    debug = { checkShaderErrors: false };
    /**
     * 生成オプションを記録する
     * @param options 生成オプション
     */
    constructor(options: unknown) {
      this.options = options;
      fakes.renderers.push(this);
    }
    /**
     * 画素比を記録する
     * @param r 画素比
     */
    setPixelRatio(r: number): void {
      this.pixelRatio = r;
    }
    /**
     * 描画サイズを記録する
     * @param w 幅
     * @param h 高さ
     */
    setSize(w: number, h: number): void {
      this.size = [w, h];
    }
    /** 何もしない */
    dispose(): void {}
    /** 何もしない */
    render(): void {}
    /** 何もしない */
    compile(): void {}
    /**
     * 描画バッファのサイズを返す
     * @param v 書き込み先
     * @returns 書き込み先
     */
    getDrawingBufferSize(v: InstanceType<typeof actual.Vector2>): InstanceType<typeof actual.Vector2> {
      return v.set(800, 600);
    }
  }
  return { ...actual, WebGLRenderer: FakeWebGLRenderer };
});
vi.mock('../../../src/shared/DaylightScene', async (importOriginal) => {
  const T = await import('three');
  return {
    ...(await importOriginal<object>()),
    /**
     * 環境マップを作らずに空と光だけ置く
     * @param _r レンダラー
     * @param scene シーン
     * @param rest 時間帯・高さのかすみの有無
     * @returns 半球光・太陽光
     */
    setupDaylightScene: (_r: unknown, scene: InstanceType<typeof T.Scene>, ...rest: unknown[]) => {
      fakes.daylightArgs.push(rest);
      scene.fog = new T.Fog(0xffffff, 10, 100);
      return { hemi: new T.HemisphereLight(), sun: new T.DirectionalLight(), envRenderTarget: null };
    },
  };
});
vi.mock('../../../src/shared/PostFxPipeline', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  /**
   * 引数を記録し、ポストエフェクトの代役を返す
   * @param _r レンダラー
   * @param rest 描画オプション・時間帯
   * @returns 代役（null ならポストエフェクトなし）
   */
  createPostFxPipeline: (_r: unknown, ...rest: unknown[]) => {
    fakes.postFxArgs.push(rest);
    return fakes.postFx;
  },
}));
vi.mock('../../../src/game-app/engine/sprite/SpriteStackRenderer', async () => {
  const T = await import('three');
  /** スプライト描画の代役 */
  class SpriteStackRenderer {
    group = new T.Group();
    args: unknown[];
    setTimeOfDay = vi.fn();
    setShadowField = vi.fn();
    setUnderDeckField = vi.fn();
    setCloudShade = vi.fn();
    dispose = vi.fn();
    assets = { ready: true };
    /**
     * 生成引数を記録する
     * @param args 生成引数
     */
    constructor(...args: unknown[]) {
      this.args = args;
      fakes.sprites.push(this);
    }
  }
  return { SpriteStackRenderer };
});
vi.mock('../../../src/game-app/ui/WorldHudRenderer', async () => {
  const T = await import('three');
  /** ワールド HUD の代役 */
  class WorldHudRenderer {
    group = new T.Group();
  }
  return { WorldHudRenderer };
});
vi.mock('../../../src/game-app/engine/vfx/DestinationMarkerVfx', async () => {
  const T = await import('three');
  /** 目的地マーカーの代役 */
  class DestinationMarkerVfx {
    group = new T.Group();
    /** 破棄回数を数える */
    dispose(): void {
      fakes.markerDispose++;
    }
  }
  return { DestinationMarkerVfx };
});
vi.mock('../../../src/game-app/engine/world/KnockablePropRenderer', async () => {
  const T = await import('three');
  /** 配置物描画の代役 */
  class KnockablePropRenderer {
    group = new T.Group();
    /** 破棄回数を数える */
    dispose(): void {
      fakes.knockableDispose++;
    }
  }
  return { KnockablePropRenderer };
});
vi.mock('../../../src/game-app/game/KnockablePropSystem', () => ({
  KnockablePropSystem: {
    /**
     * 配置物なしのシステムを返す
     * @returns 配置物なし
     */
    fromProject: () => ({ props: [], step: vi.fn() }),
  },
}));
vi.mock('../../../src/domain/placement/streetFront', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  /**
   * 地面高さ 0 の関数を返す
   * @returns 地面高さ関数
   */
  createStreetGroundFn: () => () => 0,
}));
vi.mock('../../../src/map/V3RuntimeBridge', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  /**
   * テストで決めたマッププロジェクトを返す
   * @returns マッププロジェクト（旧タイル描画なら null）
   */
  getCachedV3MapProject: () => fakes.cachedProject,
  /**
   * OPFS スコープを返す
   * @returns スコープ
   */
  getV4MapOpfsScope: () => 'cache',
}));
vi.mock('../../../src/map/storage/opfsMapStorage', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  /**
   * OPFS にマップがあるか
   * @returns テストで決めた値
   */
  hasOpfsMap: () => Promise.resolve(fakes.hasOpfs),
}));
vi.mock('../../../src/map/V3SceneBuilder', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  /**
   * 一括構築の代役
   * @param args 引数
   * @returns 構築完了
   */
  populateV3SceneGroup: (...args: unknown[]) => fakes.populate?.(...args) ?? Promise.resolve(),
}));
vi.mock('../../../src/map/storage/v4ChunkStreamer', () => {
  /** チャンク逐次読込の代役 */
  class V4ChunkSceneStreamer {
    args: unknown[];
    initAt = vi.fn(() => fakes.initAtGate ?? Promise.resolve());
    update = vi.fn();
    /**
     * 生成引数を記録する
     * @param args 生成引数
     */
    constructor(...args: unknown[]) {
      this.args = args;
      fakes.streamers.push(this);
    }
    /** 破棄回数を数える */
    dispose(): void {
      fakes.streamerDispose++;
    }
  }
  return { V4ChunkSceneStreamer };
});
vi.mock('../../../src/map/shaders/WorldLightShader', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  /**
   * 呼び出しを記録する
   * @param args 引数
   */
  applyWorldLightToGroup: (...args: unknown[]) => {
    fakes.applyWorldLight.push(args);
    fakes.attachOrder.push('worldLight');
  },
}));
vi.mock('../../../src/map/shaders/SeeThroughShader', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  /**
   * 呼び出しを記録する
   * @param args 引数
   */
  applySeeThroughToGroup: (...args: unknown[]) => {
    fakes.applySeeThrough.push(args);
    fakes.attachOrder.push('seeThrough');
  },
}));

vi.resetModules();
const { GameApp } = await import('../../../src/game-app/app/GameApp');
const { CameraController } = await import('../../../src/game-app/engine/camera/CameraController');
const { VehicleLightPoolRenderer } = await import('../../../src/game-app/engine/lighting/VehicleLightPoolRenderer');
const { SearchlightRenderer } = await import('../../../src/game-app/engine/lighting/SearchlightRenderer');
const { ChunkRenderer } = await import('../../../src/game-app/engine/world/ChunkRenderer');
const features = await import('../../../src/shared/GraphicsFeatures');
afterAll(() => {
  vi.resetModules();
});

const SETTINGS_KEY = 'urban25d_v1_settings';

/** initThreeScene の検証で触る GameApp の内部 */
interface SceneAccess {
  world: WorldState | null;
  isGuest: boolean;
  localPlayerId: string;
  container: HTMLElement;
  renderer: {
    options: unknown;
    pixelRatio: number;
    size: [number, number] | null;
    domElement: HTMLCanvasElement;
  } | null;
  scene: THREE.Scene | null;
  postFx: unknown;
  hemiLight: THREE.HemisphereLight | null;
  sunLight: THREE.DirectionalLight | null;
  spriteRenderer: Record<string, ReturnType<typeof vi.fn>> & { group: THREE.Group; args: unknown[] };
  worldHudRenderer: { group: THREE.Group } | null;
  destinationMarkers: Record<'main' | 'pickup', { group: THREE.Group }> | null;
  knockableRenderer: { group: THREE.Group } | null;
  knockables: unknown;
  chunkRenderer: InstanceType<typeof ChunkRenderer> | null;
  v3WorldGroup: THREE.Group | null;
  v3SeeThrough: unknown;
  v3SceneReadyPromise: Promise<void>;
  v4ChunkStreamer: unknown;
  vehicleLightPools: unknown;
  searchlight: unknown;
  cameraCtrl: InstanceType<typeof CameraController> | null;
  signalLights: unknown;
  shownMarkerKeys: Record<'main' | 'pickup', string | null>;
  dayLook: { tuning: Record<string, number> };
  dominantTod: string;
  worldLightTime: number;
  matchStartTime: string;
  graphicsFeatures: { crowdWave: boolean };
  actorCloudShade: (x: number, y: number) => number;
  updateViewportRotation: () => void;
  disposeThreeScene: () => void;
  mountCrows: (g: THREE.Group, seed: number) => void;
  applyAviationLightLook: (palette: unknown) => void;
  bindMouseInput: (canvas: HTMLCanvasElement) => void;
  initThreeScene: (world: WorldState) => void;
  contextLost: boolean;
  input: { handleMouseButton: (button: number, down: boolean) => void };
  spriteAssets: unknown;
  onContextLost: (() => void) | null;
  buildV3InitialScene: (
    group: THREE.Group,
    world: WorldState,
    project: unknown,
    seeThrough: unknown,
    worldLight: unknown,
    sceneOptions: unknown,
  ) => Promise<void>;
}

const createdApps: InstanceType<typeof GameApp>[] = [];

/**
 * テスト用 GameApp を生成する。
 * @returns 内部へアクセスできる GameApp
 */
function createApp(): SceneAccess {
  const app = new GameApp(document.getElementById('app')!);
  createdApps.push(app);
  return gameAppParts<SceneAccess>(app);
}

/**
 * 保存済みの設定を書き込む。
 * @param settings 設定
 */
function saveSettings(settings: Record<string, unknown>): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

beforeEach(() => {
  document.body.innerHTML = '<div id="app"></div>';
  fakes.renderers.length = 0;
  fakes.sprites.length = 0;
  fakes.streamers.length = 0;
  fakes.markerDispose = 0;
  fakes.knockableDispose = 0;
  fakes.streamerDispose = 0;
  fakes.cachedProject = null;
  fakes.hasOpfs = false;
  fakes.populate = null;
  fakes.initAtGate = null;
  fakes.applyWorldLight.length = 0;
  fakes.applySeeThrough.length = 0;
  fakes.attachOrder.length = 0;
  fakes.daylightArgs.length = 0;
  fakes.postFxArgs.length = 0;
  fakes.postFx = null;
});

afterEach(() => {
  for (const app of createdApps.splice(0)) app.dispose();
  vi.restoreAllMocks();
  localStorage.removeItem(SETTINGS_KEY);
  window.history.replaceState(null, '', '/');
  document.body.innerHTML = '';
});

describe('GameApp.initThreeScene（旧タイル描画）', () => {
  it('品質に応じたレンダラー・カメラ・灯りを作り、古いキャンバスと描画資源を捨てる', () => {
    saveSettings({ quality: 'low', cameraMode: 'classic', mobileBaseZoom: 2 });
    vi.stubGlobal('devicePixelRatio', 3);
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const stale = document.createElement('canvas');
    app.container.appendChild(stale);
    const dispose = vi.spyOn(app, 'disposeThreeScene');
    const rotate = vi.spyOn(app, 'updateViewportRotation');
    const bind = vi.spyOn(app, 'bindMouseInput');
    const baseZoom = vi.spyOn(CameraController.prototype, 'setBaseZoom');

    app.initThreeScene(world);
    vi.unstubAllGlobals();

    expect(dispose).toHaveBeenCalledTimes(1);
    expect(rotate).toHaveBeenCalled();
    expect(stale.isConnected).toBe(false);
    const r = fakes.renderers[0]!;
    expect(r.options).toEqual({ antialias: false, powerPreference: 'high-performance', stencil: true });
    // low は DPR 1.0 まで
    expect(r.pixelRatio).toBe(1);
    expect(r.size).toEqual([window.innerWidth, window.innerHeight]);
    expect(r.domElement.parentElement).toBe(app.container);
    expect(bind).toHaveBeenCalledWith(r.domElement);
    // low はデカール 256 枚
    expect(fakes.sprites[0]!.args[1]).toBe(256);
    expect(app.v3WorldGroup).toBeNull();
    expect(app.v3SeeThrough).toBeNull();
    expect(app.chunkRenderer).toBeInstanceOf(ChunkRenderer);
    const scene = app.scene!;
    expect(scene.children).toContain(app.chunkRenderer!.group);
    expect(scene.children).toContain(app.spriteRenderer.group);
    expect(scene.children).toContain(app.worldHudRenderer!.group);
    expect(scene.children).toContain(app.destinationMarkers!.main.group);
    expect(scene.children).toContain(app.destinationMarkers!.pickup.group);
    expect(app.vehicleLightPools).toBeInstanceOf(VehicleLightPoolRenderer);
    expect(app.searchlight).toBeInstanceOf(SearchlightRenderer);
    expect(scene.children).toContain((app.vehicleLightPools as { group: THREE.Group }).group);
    expect(scene.children).toContain((app.searchlight as { group: THREE.Group }).group);
    expect(app.cameraCtrl!.getMode()).toBe('classic');
    expect(app.cameraCtrl!.camera.aspect).toBeCloseTo(window.innerWidth / window.innerHeight);
    // 基礎ズームは隠しモードのタッチ端末だけ
    expect(baseZoom).not.toHaveBeenCalled();
    expect(app.shownMarkerKeys).toEqual({ main: null, pickup: null });
    expect(app.worldLightTime).toBe(0);
    // ホストは群衆の波を作る（low は機能が無効）
    expect(world.crowdWaveEnabled).toBe(false);
  });

  it('既定の品質（medium）では DPR 1.5・デカール 1024 枚・空撮カメラ・ホストの群衆の波を使う', () => {
    saveSettings({ quality: 'medium', cameraMode: 'aerial' });
    vi.stubGlobal('devicePixelRatio', 3);
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.initThreeScene(world);
    vi.unstubAllGlobals();
    expect(fakes.renderers[0]!.pixelRatio).toBe(1.5);
    expect(fakes.sprites[0]!.args[1]).toBe(1024);
    expect(app.cameraCtrl!.getMode()).toBe('aerial');
    expect(world.crowdWaveEnabled).toBe(true);
  });

  it('未知の品質は DPR 2・デカール 2048 枚、DPR が取れない端末は 1 として扱う', () => {
    saveSettings({ quality: 'ultra' });
    vi.stubGlobal('devicePixelRatio', 0);
    const app = createApp();
    app.initThreeScene(createMinimalTestWorld({ chunksX: 1, chunksY: 1 }));
    vi.unstubAllGlobals();
    expect(fakes.renderers[0]!.pixelRatio).toBe(1);
    expect(fakes.sprites[0]!.args[1]).toBe(2048);
    // カメラモード未設定は classic
    expect(createdApps.length).toBe(1);
    expect((app.cameraCtrl as InstanceType<typeof CameraController>).getMode()).toBe('classic');
  });

  it('DPR が品質上限より低ければ端末の DPR を使う', () => {
    saveSettings({ quality: 'high' });
    vi.stubGlobal('devicePixelRatio', 1.25);
    const app = createApp();
    app.initThreeScene(createMinimalTestWorld({ chunksX: 1, chunksY: 1 }));
    vi.unstubAllGlobals();
    expect(fakes.renderers[0]!.pixelRatio).toBe(1.25);
  });

  it('ゲストは群衆の波を作らず、?gfx= で路面照射・サーチライトを切れる', () => {
    window.history.replaceState(null, '', '/?gfx=vehicleLightPools:off,searchlight:off');
    const app = createApp();
    app.isGuest = true;
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.initThreeScene(world);
    expect(world.crowdWaveEnabled).toBe(false);
    expect(app.vehicleLightPools).toBeNull();
    expect(app.searchlight).toBeNull();
  });

  it('保存済みの夜の調整を時刻の見た目へ反映する', () => {
    saveSettings({ nightTuning: { fog: 1.7 } });
    const app = createApp();
    app.dayLook.tuning.fog = 0.1;
    app.initThreeScene(createMinimalTestWorld({ chunksX: 1, chunksY: 1 }));
    expect(app.dayLook.tuning.fog).toBe(1.7);
  });

  it('開始時間の時刻の見た目で部品を作り、最後に時間帯をポストエフェクトへ反映する', () => {
    const postFx = { setDayBlend: vi.fn(), setNightTone: vi.fn(), setSize: vi.fn(), dispose: vi.fn() };
    fakes.postFx = postFx;
    const app = createApp();
    app.matchStartTime = 'night';
    app.initThreeScene(createMinimalTestWorld({ chunksX: 1, chunksY: 1 }));
    expect(fakes.sprites[0]!.args[0]).toBe('night');
    expect(app.dominantTod).toBe('night');
    expect(postFx.setDayBlend).toHaveBeenCalledTimes(1);
  });

  it('試合の終わりと作り直しで、前のキャンバスに結び付いた window の入力を解除する', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const button = vi.spyOn(app.input, 'handleMouseButton').mockImplementation(() => undefined);
    /** マウスのボタンを離す */
    const release = () => {
      window.dispatchEvent(new PointerEvent('pointerup', { pointerType: 'mouse' }));
      window.dispatchEvent(new PointerEvent('pointercancel', { pointerType: 'mouse' }));
    };
    app.initThreeScene(world);
    app.initThreeScene(world);
    release();
    expect(button).toHaveBeenCalledTimes(2);
    app.disposeThreeScene();
    release();
    expect(button).toHaveBeenCalledTimes(2);
  });

  it('使用中のキャンバスのコンテキスト喪失だけを知らせ、作り直すと喪失の記録を消す', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const onLost = vi.fn();
    app.onContextLost = onLost;
    app.initThreeScene(world);
    const old = app.renderer!.domElement;
    old.dispatchEvent(new Event('webglcontextlost'));
    expect(onLost).toHaveBeenCalledTimes(1);
    expect(app.contextLost).toBe(true);

    app.initThreeScene(world);
    expect(app.contextLost).toBe(false);
    // 前の試合のキャンバスと、片付けた後のキャンバスの喪失は自分で手放したもの
    old.dispatchEvent(new Event('webglcontextlost'));
    const current = app.renderer!.domElement;
    app.disposeThreeScene();
    current.dispatchEvent(new Event('webglcontextlost'));
    expect(onLost).toHaveBeenCalledTimes(1);
    expect(app.contextLost).toBe(false);
  });

  it('作り直すと前の目的地マーカーを捨てる', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.initThreeScene(world);
    expect(fakes.markerDispose).toBe(0);
    app.shownMarkerKeys.main = 'm1:0:0';
    app.initThreeScene(world);
    // 画像は試合をまたいで同じものを渡す（読み直さない）
    expect(fakes.sprites[0]!.args[3]).toBe(app.spriteAssets);
    expect(fakes.sprites[1]!.args[3]).toBe(app.spriteAssets);
    expect(fakes.markerDispose).toBe(2);
    expect(app.shownMarkerKeys).toEqual({ main: null, pickup: null });
  });
});

describe('GameApp.initThreeScene（v3 マップ）', () => {
  it('ワールドグループ・配置物を置き、構築後にワールドライト・透かし・影・雲の影・群れ・信号を差し込む', async () => {
    fakes.cachedProject = { spec: { seed: 77 } };
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const crows = vi.spyOn(app, 'mountCrows');
    const aviation = vi.spyOn(app, 'applyAviationLightLook');
    const signal = { update: vi.fn() };
    const shadowField = { id: 'shadow' };
    const underDeck = { id: 'deck' };
    fakes.populate = vi.fn((group: unknown) => {
      const g = group as THREE.Group;
      g.userData.shadowField = shadowField;
      g.userData.underDeckField = underDeck;
      g.userData.trafficSignalLights = signal;
      return Promise.resolve();
    });

    app.initThreeScene(world);

    const group = app.v3WorldGroup!;
    expect(group).toBeInstanceOf(THREE.Group);
    expect(app.chunkRenderer).toBeNull();
    const scene = app.scene!;
    for (const child of [
      group,
      app.spriteRenderer.group,
      app.worldHudRenderer!.group,
      app.destinationMarkers!.main.group,
      app.destinationMarkers!.pickup.group,
    ]) {
      expect(scene.children).toContain(child);
    }
    expect(scene.children).toContain(app.knockableRenderer!.group);
    expect(app.knockables).not.toBeNull();
    expect(app.v3SeeThrough).not.toBeNull();
    expect(app.v4ChunkStreamer).toBeNull();
    // 構築が終わるまでは差し込まない
    expect(fakes.applyWorldLight).toHaveLength(0);
    aviation.mockClear();

    await app.v3SceneReadyPromise;

    expect(fakes.applyWorldLight).toHaveLength(1);
    expect(fakes.applyWorldLight[0]![0]).toBe(group);
    expect(fakes.applyWorldLight[0]![2]).toEqual({ cloudShadows: true, dappledLight: true });
    expect(fakes.applySeeThrough).toEqual([[group, app.v3SeeThrough]]);
    // 透かし窓は影・木漏れ日を差し込んだ後のシェーダへ重ねる
    expect(fakes.attachOrder).toEqual(['worldLight', 'seeThrough']);
    expect(aviation).toHaveBeenCalledTimes(1);
    expect(app.spriteRenderer.setShadowField).toHaveBeenCalledWith(shadowField);
    expect(app.spriteRenderer.setUnderDeckField).toHaveBeenCalledWith(underDeck);
    expect(app.spriteRenderer.setCloudShade).toHaveBeenCalledWith(app.actorCloudShade);
    expect(crows).toHaveBeenCalledWith(group, 77);
    expect(app.signalLights).toBe(signal);
  });

  it.each([
    ['high', ''],
    ['low', ''],
    ['high', '?gfx=heightHaze:off,bloom:off,footprintAo:off,streetDressing:off'],
  ])(
    '品質 %s・指定「%s」の描画機能を、空と光・ポストエフェクト・車両と人物・シーン構築へ渡す',
    async (quality, search) => {
      fakes.cachedProject = { spec: { seed: 1 } };
      saveSettings({ quality });
      window.history.replaceState(null, '', `/${search}`);
      const populate = vi.fn((..._args: unknown[]) => Promise.resolve());
      fakes.populate = populate;
      const app = createApp();
      app.initThreeScene(createMinimalTestWorld({ chunksX: 1, chunksY: 1 }));
      await app.v3SceneReadyPromise;
      const f = features.resolveGraphicsFeatures(quality, features.parseGfxOverrides(search));
      expect(fakes.daylightArgs).toEqual([['noon', f.heightHaze]]);
      expect(fakes.postFxArgs).toEqual([[features.toPostFxOptions(f), 'noon']]);
      expect(fakes.sprites[0]!.args[2]).toEqual(features.toSpriteRendererOptions(f));
      expect(populate.mock.calls[0]![2]).toMatchObject(features.toSceneFeatureOptions(f, quality));
    },
  );

  it('一括構築にはピックアップの目印を含めず、影・信号が無ければ null を渡す', async () => {
    fakes.cachedProject = { spec: { seed: 1 } };
    window.history.replaceState(null, '', '/?gfx=cloudShadows:off');
    const app = createApp();
    const calls: unknown[][] = [];
    fakes.populate = vi.fn((...args: unknown[]) => {
      calls.push(args);
      return Promise.resolve();
    });
    app.initThreeScene(createMinimalTestWorld({ chunksX: 1, chunksY: 1 }));
    await app.v3SceneReadyPromise;
    expect(calls).toHaveLength(1);
    expect(calls[0]![1]).toBe(fakes.cachedProject);
    expect((calls[0]![2] as { includePickupMarkers: boolean }).includePickupMarkers).toBe(false);
    expect(app.spriteRenderer.setShadowField).toHaveBeenCalledWith(null);
    expect(app.spriteRenderer.setUnderDeckField).toHaveBeenCalledWith(null);
    expect(app.spriteRenderer.setCloudShade).toHaveBeenCalledWith(null);
    expect(app.signalLights).toBeNull();
  });

  it('作り直すと前の配置物描画・チャンク逐次読込を捨てる', async () => {
    fakes.cachedProject = { spec: { seed: 1 } };
    fakes.hasOpfs = true;
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.initThreeScene(world);
    await app.v3SceneReadyPromise;
    expect(app.v4ChunkStreamer).not.toBeNull();
    expect(fakes.knockableDispose).toBe(0);
    expect(fakes.streamerDispose).toBe(0);
    // チャンクの逐次読込は、シーンの破棄と一緒に手放す（結果画面の間もメッシュを抱え続けないため）
    app.disposeThreeScene();
    expect(app.v4ChunkStreamer).toBeNull();
    expect(fakes.streamerDispose).toBe(1);
    expect(fakes.knockableDispose).toBe(1);
    app.initThreeScene(world);
    // 配置物描画が残っていても、作り直すときに捨てる
    const keepKnockable = app.knockableRenderer;
    expect(keepKnockable).not.toBeNull();
    vi.spyOn(app, 'disposeThreeScene').mockImplementation(() => undefined);
    app.initThreeScene(world);
    expect(fakes.knockableDispose).toBe(2);
  });
});

/** 1 チャンク = 200m 四方のマップの中心（m）から読み込むときの引数 */
const CENTER_AREA = [100, 100, { x: 100, y: 100, radius: 200 }] as const;

describe('GameApp.buildV3InitialScene', () => {
  it('OPFS にあれば自機の位置からチャンクを逐次読み込み、追加チャンクへシェーダを差し込む', async () => {
    fakes.hasOpfs = true;
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'P', false);
    p.x = 12;
    p.y = 34;
    app.world = world;
    const group = new THREE.Group();
    const seeThrough = { tag: 'st' };
    const worldLight = { cloudShadows: true, dappledLight: false };
    const sceneOptions = { includePickupMarkers: false };
    let populated = false;
    fakes.populate = vi.fn(() => {
      populated = true;
      return Promise.resolve();
    });

    const v3Project = { terrainCells: [], tileRoles: {}, objects: [] };
    await app.buildV3InitialScene(group, world, v3Project, seeThrough, worldLight, sceneOptions);
    const s = fakes.streamers[0]!;
    expect(s.args[0]).toBe(group);
    expect(s.args[1]).toBe(world.map.id);
    expect(s.args[2]).toBe('cache');
    const opts = s.args[3] as {
      loadRadiusMeters: number;
      unloadRadiusMeters: number;
      sceneOptions: unknown;
      wholeMap: unknown;
      onChunksAdded: (added: Array<{ group: THREE.Group }>) => void;
    };
    // 読み込み済みチャンクの分だけでなく、全域のデータを渡す
    expect(opts.wholeMap).toBe(v3Project);
    expect(opts.loadRadiusMeters).toBe(520);
    expect(opts.unloadRadiusMeters).toBe(800);
    expect(opts.sceneOptions).toBe(sceneOptions);
    // スポーンの寄りはマップの中心から始めるため、中心の周りも最初に読み込む
    expect(s.initAt).toHaveBeenCalledWith(12, 34, CENTER_AREA[2]);
    expect(app.v4ChunkStreamer).toBe(s);
    expect(populated).toBe(false);
    const a = new THREE.Group();
    const b = new THREE.Group();
    opts.onChunksAdded([{ group: a }, { group: b }]);
    expect(fakes.applyWorldLight.map((c) => c[0])).toEqual([a, b]);
    expect(fakes.applyWorldLight[0]![2]).toBe(worldLight);
    expect(fakes.applySeeThrough).toEqual([
      [a, seeThrough],
      [b, seeThrough],
    ]);
  });

  it('逐次読込の初期化を待ってから終わる', async () => {
    fakes.hasOpfs = true;
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.world = world;
    let release!: () => void;
    fakes.initAtGate = new Promise<void>((r) => (release = r));
    let finished = false;
    const done = app.buildV3InitialScene(new THREE.Group(), world, {}, {}, {}, {}).then(() => {
      finished = true;
    });
    await new Promise((r) => setTimeout(r, 0));
    expect(fakes.streamers).toHaveLength(1);
    expect(finished).toBe(false);
    release();
    await done;
    expect(finished).toBe(true);
  });

  it('自機がいなければ先頭のプレイヤー、誰もいなければマップ中央から読み込む', async () => {
    fakes.hasOpfs = true;
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.world = world;
    app.localPlayerId = 'nobody';
    await app.buildV3InitialScene(new THREE.Group(), world, {}, {}, {}, {});
    expect(fakes.streamers[0]!.initAt).toHaveBeenCalledWith(...CENTER_AREA);

    const other = world.addPlayer('b1', 'Bot', true);
    other.x = 5;
    other.y = 6;
    await app.buildV3InitialScene(new THREE.Group(), world, {}, {}, {}, {});
    expect(fakes.streamers[1]!.initAt).toHaveBeenCalledWith(5, 6, CENTER_AREA[2]);

    app.world = null;
    await app.buildV3InitialScene(new THREE.Group(), world, {}, {}, {}, {});
    expect(fakes.streamers[2]!.initAt).toHaveBeenCalledWith(...CENTER_AREA);
  });

  it('OPFS に無ければ一括構築を待つ', async () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    let release!: () => void;
    const args: unknown[][] = [];
    fakes.populate = vi.fn((...a: unknown[]) => {
      args.push(a);
      return new Promise<void>((r) => (release = r));
    });
    const group = new THREE.Group();
    const project = { p: 1 };
    const opts = { o: 1 };
    let finished = false;
    const done = app.buildV3InitialScene(group, world, project, {}, {}, opts).then(() => {
      finished = true;
    });
    await new Promise((r) => setTimeout(r, 0));
    expect(args).toEqual([[group, project, opts]]);
    expect(fakes.streamers).toHaveLength(0);
    expect(finished).toBe(false);
    release();
    await done;
    expect(finished).toBe(true);
  });
});
