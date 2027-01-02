// @vitest-environment happy-dom
import * as THREE from 'three';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameSceneChunks } from '../../../src/game-app/app/GameSceneChunks';
import type { WorldState } from '../../../src/game-app/game/WorldState';
import type { PlayerEntity } from '../../../src/game-app/game/WorldTypes';
import { InputAction } from '../../../src/game-app/input/InputManager';
import { gameAppParts } from '../../helpers/app/gameAppParts';
import { createMinimalTestWorld } from '../../helpers/world/testMapProject';

/**
 * 遮蔽判定・透かし・カリングの差し替え。
 * 毎フレームの呼び出し順・間引き・引数の受け渡しだけを検証し、判定そのものは SeeThroughShader / V3SceneBuilder のテストで検証する。
 */
const st = vi.hoisted(() => ({
  detectCameraOcclusion: vi.fn(() => true),
  updateSeeThroughUniforms: vi.fn(),
  updateV3SceneCulling: vi.fn(),
}));
vi.mock('../../../src/map/shaders/SeeThroughShader', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  detectCameraOcclusion: st.detectCameraOcclusion,
  updateSeeThroughUniforms: st.updateSeeThroughUniforms,
}));
vi.mock('../../../src/map/V3SceneBuilder', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  updateV3SceneCulling: st.updateV3SceneCulling,
}));

vi.resetModules();
const { GameApp } = await import('../../../src/game-app/app/GameApp');
const { CameraController } = await import('../../../src/game-app/engine/camera/CameraController');
const { TileType } = await import('../../../src/map/MapData');
const { DESTINATION_MARKER_COLORS } = await import('../../../src/game-app/engine/vfx/DestinationMarkerVfx');
const { PLAYER_COLORS } = await import('../../../src/game-app/game/constants');
const { CLOUD_SHADOW_DEPTH, cloudOffsetAt } = await import('../../../src/domain/placement/cloudShadow');
const { getNightGlowMaterial } = await import('../../../src/map/lighting/NightGlowMesh');
const { getWorldLightUniforms } = await import('../../../src/map/shaders/WorldLightShader');
const { getTimeOfDayPalette } = await import('../../../src/shared/LightingShadowSystem');
const { MISSION_MARKER_SIZE_METERS } = await import('../../../src/game-app/game/systems/mission/MissionMarkerFrame');
afterAll(() => {
  vi.resetModules();
});

type Fn = ReturnType<typeof vi.fn>;
/** 入力状態 */
interface Input {
  seq: number;
  moveX: number;
  moveY: number;
  aimAngle: number;
  actions: number;
}

/** 目的地マーカーの代役 */
type MarkerStub = { show: Fn; setTransform: Fn; setKind: Fn; setLabel: Fn; hide: Fn; update: Fn };

/** 毎フレーム処理の検証で触る GameApp の内部 */
interface FrameAccess {
  world: WorldState | null;
  localPlayerId: string;
  isGuest: boolean;
  isSpectator: boolean;
  isReplay: boolean;
  isMultiplayerHost: boolean;
  paused: boolean;
  matchEndedSent: boolean;
  spectateTargetId: string | null;
  rafId: number | null;
  nightStrength: number;
  worldLightTime: number;
  dayClockHours: number | null;
  v3OcclusionTimer: number;
  v3Occluded: boolean;
  shownMarkerKeys: Record<'main' | 'pickup', string | null>;
  hudLayer: HTMLDivElement | null;
  container: HTMLElement;
  renderer: unknown;
  scene: THREE.Scene | null;
  cameraCtrl: InstanceType<typeof CameraController> | null;
  spriteRenderer: unknown;
  chunkRenderer: { updateSeeThrough: Fn } | null;
  v3WorldGroup: THREE.Group | null;
  v3SeeThrough: unknown;
  chunks: GameSceneChunks;
  v4ChunkStreamer: { dispose?: () => void; update: Fn } | null;
  worldHudRenderer: { sync: Fn } | null;
  minimap: { update: Fn } | null;
  destinationMarkers: Record<'main' | 'pickup', MarkerStub> | null;
  postFx: { update: Fn; render: Fn } | null;
  crowRenderer: { update: Fn } | null;
  pigeonRenderer: { update: Fn } | null;
  signalLights: { update: Fn; setGlowStrength: Fn } | null;
  knockables: { props: unknown[]; step: Fn } | null;
  knockableRenderer: { update: Fn } | null;
  vehicleLightPools: { update: Fn } | null;
  searchlight: { update: Fn; group: { visible: boolean } } | null;
  fpsOverlay: { toggle: () => boolean } | null;
  botGoalOverlay: unknown;
  freeCamera: {
    toggle: (x: number, y: number) => boolean;
    isActive: () => boolean;
    getCenter: () => { x: number; y: number };
    getHeight: () => number;
    update: (dt: number) => void;
    applyTo: (c: THREE.PerspectiveCamera) => void;
  };
  input: { sampleState: () => Input };
  audio: { playMatchStartApplause: () => void; stopAllGameLoops: () => void };
  audioDirector: {
    reset: () => void;
    updatePlayerAudio: (...a: unknown[]) => void;
    processHostAudioEvents: (...a: unknown[]) => void;
    processHostCombatAudio: (...a: unknown[]) => void;
  };
  triggerPostFxShock: (...a: unknown[]) => void;
  netBridge: {
    broadcastHostCombatEvents: () => void;
    broadcastPeriodicHostSync: (t: number) => void;
    sendToOpenGuests: (m: unknown) => void;
  };
  hudUpdater: { fillHudPlayerBuffers: (w: unknown) => void };
  touchOverlay: {
    setInVehicle: (inVehicle: boolean, hasCannon: boolean) => void;
    setNearEnterableVehicle: (v: boolean) => void;
    reset: () => void;
    root: HTMLElement;
  };
  scoreHud: { update: (dt: number) => void };
  timerHud: { update: (sec: number, dt: number) => void };
  noticeStack: { update: (dt: number) => void };
  floatingPool: { update: (dt: number) => void };
  cleanupFpsOverlay: () => void;
  advanceReplay: (dt: number) => boolean;
  stepSimulationTick: (dt: number, tick: number) => Input;
  updateLocalPlayerPresentation: (local: PlayerEntity, dt: number, inp: Input | null) => void;
  updateCameraAndSeeThrough: (local: PlayerEntity, veh: unknown, dt: number, inp: Input | null) => void;
  updateViewCamera: (local: PlayerEntity, veh: unknown, dt: number, px: number, py: number) => void;
  updateV3SeeThrough: (head: THREE.Vector3, screen: Record<string, number>, dt: number) => void;
  updateWorldHudAndRender: (local: PlayerEntity | undefined, dt: number) => void;
  syncLocalWorldHud: (local: PlayerEntity, dt: number) => void;
  syncDestinationMarkerVfx: (mission: unknown, ownerId: string, dt: number) => void;
  updateHeightHaze: () => void;
  updateNightLights: (local: PlayerEntity | undefined) => void;
  updateBotGoalOverlay: (focus: unknown, dt: number) => void;
  handleMatchEndIfFinished: () => void;
  showResultScreen: () => void;
  updateFullscreenButtons: () => void;
  disposeThreeScene: () => void;
  mountHud: () => void;
  startGameLoop: () => void;
  stopGameLoop: () => void;
  dispose: () => void;
}

const createdApps: InstanceType<typeof GameApp>[] = [];

/**
 * テスト用 GameApp を生成する。
 * @returns 内部へアクセスできる GameApp
 */
function createApp(): FrameAccess {
  const app = new GameApp(document.getElementById('app')!);
  createdApps.push(app);
  return gameAppParts<FrameAccess>(app);
}

/**
 * 描画に必要な最小限の部品（代役）を入れる。
 * @param app 対象アプリ
 * @returns 入れた代役
 */
function installRenderStubs(app: FrameAccess) {
  const renderer = {
    render: vi.fn(),
    dispose: vi.fn(),
    getDrawingBufferSize: vi.fn((v: THREE.Vector2) => v.set(800, 600)),
  };
  const sprite = { sync: vi.fn(), setTimeOfDay: vi.fn(), dispose: vi.fn() };
  app.renderer = renderer;
  app.spriteRenderer = sprite;
  app.scene = new THREE.Scene();
  app.cameraCtrl = new CameraController(16 / 9, 'classic');
  return { renderer, sprite };
}

/**
 * 入力状態を作る。
 * @param actions 操作ビット
 * @param moveX 移動 X
 * @param moveY 移動 Y
 * @returns 入力状態
 */
function input(actions = 0, moveX = 0, moveY = 0): Input {
  return { seq: 3, moveX, moveY, aimAngle: 0.25, actions };
}

beforeEach(() => {
  document.body.innerHTML = '<div id="app"></div>';
  st.detectCameraOcclusion.mockClear().mockReturnValue(true);
  st.updateSeeThroughUniforms.mockClear();
  st.updateV3SceneCulling.mockClear();
});

afterEach(() => {
  for (const app of createdApps.splice(0)) app.dispose();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('GameApp.startGameLoop', () => {
  /**
   * ループを 1 フレームずつ手で回せるようにする。
   * @param app 対象アプリ
   * @returns フレームを進める関数
   */
  function manualRaf(app: FrameAccess) {
    let cb: FrameRequestCallback | null = null;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((c) => {
      cb = c;
      return 7;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);
    vi.spyOn(performance, 'now').mockReturnValue(0);
    const step = vi.spyOn(app, 'stepSimulationTick').mockImplementation(() => input());
    vi.spyOn(app, 'updateLocalPlayerPresentation').mockImplementation(() => undefined);
    vi.spyOn(app, 'updateWorldHudAndRender').mockImplementation(() => undefined);
    vi.spyOn(app, 'handleMatchEndIfFinished').mockImplementation(() => undefined);
    return {
      step,
      /**
       * 指定時刻のフレームを実行する
       * @param now 時刻 [ms]
       */
      frame: (now: number) => {
        cb!(now);
      },
    };
  }

  it('前の FPS 表示を片付け、拍手はまだ鳴らさず、隠れた FPS 表示を右上に置いて F3 で切り替える', () => {
    const app = createApp();
    const cleanup = vi.spyOn(app, 'cleanupFpsOverlay');
    const reset = vi.spyOn(app.audioDirector, 'reset');
    const applause = vi.spyOn(app.audio, 'playMatchStartApplause');
    vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(5);

    app.startGameLoop();

    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(reset).toHaveBeenCalledTimes(1);
    expect(applause).not.toHaveBeenCalled();
    const fps = document.querySelector<HTMLElement>('[data-fps-overlay]')!;
    expect(fps.style.display).toBe('none');
    expect(fps.style.top).toBe('8px');
    expect(fps.style.right).toBe('8px');
    const other = new KeyboardEvent('keydown', { key: 'F2', cancelable: true });
    window.dispatchEvent(other);
    expect(fps.style.display).toBe('none');
    expect(other.defaultPrevented).toBe(false);
    const f3 = new KeyboardEvent('keydown', { key: 'F3', cancelable: true });
    window.dispatchEvent(f3);
    expect(f3.defaultPrevented).toBe(true);
    expect(fps.style.display).toBe('block');
  });

  it('試合開始の拍手は、開始時の寄りが終わったフレームで 1 回だけ鳴らす', () => {
    const app = createApp();
    app.world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    installRenderStubs(app);
    const loop = manualRaf(app);
    const applause = vi.spyOn(app.audio, 'playMatchStartApplause');
    const zooming = vi.spyOn(app.cameraCtrl!, 'isSpawnZooming').mockReturnValue(true);
    app.startGameLoop();
    const start = performance.now();
    loop.frame(start + 20);
    loop.frame(start + 40);
    expect(applause).not.toHaveBeenCalled();
    zooming.mockReturnValue(false);
    loop.frame(start + 60);
    zooming.mockReturnValue(true);
    loop.frame(start + 80);
    zooming.mockReturnValue(false);
    loop.frame(start + 100);
    expect(applause).toHaveBeenCalledTimes(1);
  });

  it('ちょうど 1 ティック分の経過で 1 回、ティック番号を 1 から数えて進め、リプレイも同じだけ進める', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.world = world;
    installRenderStubs(app);
    const loop = manualRaf(app);
    const advance = vi.spyOn(app, 'advanceReplay').mockReturnValue(false);
    app.startGameLoop();

    loop.frame(1000 / 60);
    expect(loop.step).toHaveBeenCalledTimes(1);
    // 画面が見えている間は、毎フレーム描く
    expect(app.updateWorldHudAndRender).toHaveBeenCalledTimes(1);
    expect(loop.step).toHaveBeenLastCalledWith(1 / 60, 1);
    expect(advance).toHaveBeenCalledWith(expect.closeTo(1 / 60, 6));
    loop.frame(1000 / 60 + 1000 / 30);
    expect(loop.step).toHaveBeenLastCalledWith(1 / 60, 2);
    // ホストはループ側でワールド時刻を進めない（ステップで進む）
    expect(world.elapsedSec).toBe(0);
  });

  it('止めている間はリプレイを進めず、リプレイが試合を終えたらそのフレームの残りを処理しない', () => {
    const app = createApp();
    app.world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    installRenderStubs(app);
    const loop = manualRaf(app);
    const advance = vi.spyOn(app, 'advanceReplay').mockReturnValue(true);
    app.startGameLoop();
    app.paused = true;
    loop.frame(100);
    expect(advance).not.toHaveBeenCalled();
    app.paused = false;
    loop.frame(200);
    expect(advance).toHaveBeenCalledTimes(1);
    expect(loop.step).not.toHaveBeenCalled();
  });

  it('画面が隠れて更新が止まると、描画を省いて進行と音を進め、ループを止めるとやめる', () => {
    const app = createApp();
    app.world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.world.addPlayer(app.localPlayerId, 'P', false);
    installRenderStubs(app);
    const loop = manualRaf(app);
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    vi.stubGlobal('Worker', undefined);
    app.startGameLoop();
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    vi.spyOn(performance, 'now').mockReturnValue(500);
    vi.advanceTimersByTime(20);
    expect(loop.step).toHaveBeenCalled();
    expect(app.updateLocalPlayerPresentation).toHaveBeenCalledTimes(1);
    expect(app.updateWorldHudAndRender).not.toHaveBeenCalled();
    loop.step.mockClear();
    app.cleanupFpsOverlay();
    vi.advanceTimersByTime(200);
    expect(loop.step).not.toHaveBeenCalled();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('ゲストは止めていなければワールド時刻を進め、リプレイのポーズ中は進めない', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.world = world;
    app.isGuest = true;
    installRenderStubs(app);
    const loop = manualRaf(app);
    app.startGameLoop();
    loop.frame(20);
    expect(world.elapsedSec).toBeCloseTo(0.02);
    app.isReplay = true;
    app.paused = true;
    loop.frame(40);
    expect(world.elapsedSec).toBeCloseTo(0.02);
  });
});

describe('GameApp.stepSimulationTick', () => {
  it('ポーズしていなければ入力をサンプルしてワールドへ渡す', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    world.addPlayer('p1', 'P', false);
    app.world = world;
    const sampled = input(InputAction.FIRE, 1, 0);
    vi.spyOn(app.input, 'sampleState').mockReturnValue(sampled);
    const apply = vi.spyOn(world, 'applyInput');
    vi.spyOn(app.netBridge, 'broadcastHostCombatEvents').mockImplementation(() => undefined);
    vi.spyOn(app.netBridge, 'broadcastPeriodicHostSync').mockImplementation(() => undefined);
    expect(app.stepSimulationTick(1 / 60, 1)).toBe(sampled);
    expect(apply).toHaveBeenCalledWith('p1', sampled);
  });

  it.each([
    ['ホスト', 'processHostAudioEvents'],
    ['ゲスト', 'processHostCombatAudio'],
  ] as const)('%s は爆発の効果音の通知（%s）から画面の衝撃を起こす', (role, method) => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'P', false);
    app.world = world;
    app.localPlayerId = 'p1';
    installRenderStubs(app);
    const blast = [1, 2, 3, 'EXPLODE_LARGE', 4, 5];
    vi.spyOn(app.audioDirector, method).mockImplementation((...args) => {
      (args[5] as (...a: unknown[]) => void)(...blast);
    });
    const shock = vi.spyOn(app, 'triggerPostFxShock').mockImplementation(() => undefined);
    app.isGuest = role === 'ゲスト';
    if (app.isGuest) app.updateWorldHudAndRender(p, 0.01);
    else app.stepSimulationTick(1 / 60, 1);
    expect(shock.mock.calls).toEqual([blast]);
  });
});

describe('GameApp.updateLocalPlayerPresentation', () => {
  it.each([
    ['徒歩・生存・近くに乗れる車', true, false, true, true],
    ['徒歩・死亡', false, false, true, false],
    ['乗車中', true, true, true, false],
    ['徒歩・生存・近くに車なし', true, false, false, false],
  ])('%s なら乗車ボタンの表示=%s', (_label, alive, inVehicle, near, expected) => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'P', false);
    app.world = world;
    p.alive = alive as boolean;
    const veh = world.spawnVehicle('taxi', p.x + 2, p.y, 0);
    if (inVehicle) p.vehicleId = veh.id;
    vi.spyOn(world.vehiclePhysics, 'hasEnterableVehicleNear').mockReturnValue(near as boolean);
    const audio = vi.spyOn(app.audioDirector, 'updatePlayerAudio').mockImplementation(() => undefined);
    const near$ = vi.spyOn(app.touchOverlay, 'setNearEnterableVehicle');
    vi.spyOn(app, 'updateCameraAndSeeThrough').mockImplementation(() => undefined);
    const inp = input();
    app.updateLocalPlayerPresentation(p, 0.02, inp);
    expect(near$).toHaveBeenCalledWith(expected);
    expect(audio).toHaveBeenCalledWith(world, p, inVehicle ? veh : null, 0.02, inp);
  });

  it.each([
    ['tank', true],
    ['taxi', false],
  ] as const)('%s に乗ると、砲の操作ボタンの表示=%s をタッチ操作へ渡す', (category, hasCannon) => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'P', false);
    app.world = world;
    p.vehicleId = world.spawnVehicle(category, p.x + 2, p.y, 0).id;
    vi.spyOn(app.audioDirector, 'updatePlayerAudio').mockImplementation(() => undefined);
    vi.spyOn(app, 'updateCameraAndSeeThrough').mockImplementation(() => undefined);
    const setInVehicle = vi.spyOn(app.touchOverlay, 'setInVehicle');
    app.updateLocalPlayerPresentation(p, 0.02, input());
    expect(setInVehicle).toHaveBeenCalledWith(true, hasCannon);
  });
});

describe('GameApp のカメラ追従と透かし', () => {
  it('パン操作が無ければ移動入力があってもカメラを振らず、カメラの逆行列を更新する', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'P', false);
    app.world = world;
    installRenderStubs(app);
    app.chunkRenderer = { updateSeeThrough: vi.fn() };
    const view = vi.spyOn(app, 'updateViewCamera');
    p.x = 30;
    p.y = 40;
    app.updateCameraAndSeeThrough(p, null, 0.02, input(0, 1, 1));
    expect(view).toHaveBeenCalledWith(p, null, 0.02, 0, 0);
    const cam = app.cameraCtrl!.camera;
    const product = cam.matrixWorld.clone().multiply(cam.matrixWorldInverse);
    expect(product.equals(new THREE.Matrix4())).toBe(false);
    for (let i = 0; i < 16; i++) {
      expect(product.elements[i]).toBeCloseTo(new THREE.Matrix4().elements[i]!, 5);
    }
  });

  it('旧タイル描画では南隣が建物のときだけ遮蔽とし、頭の高さ（z+0.8）で透かす', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'P', false);
    app.world = world;
    installRenderStubs(app);
    const updateSeeThrough = vi.fn();
    app.chunkRenderer = { updateSeeThrough };
    p.x = 10;
    p.y = 20;
    p.z = 2;
    const tile = vi.spyOn(world, 'getTileAtWorld').mockReturnValue(TileType.BUILDING);
    app.updateCameraAndSeeThrough(p, null, 0.03, null);
    expect(tile).toHaveBeenCalledWith(10, 20 + world.map.tileSize);
    const [state, dt] = updateSeeThrough.mock.calls[0] as [{ occluded: boolean; head: THREE.Vector3 }, number];
    expect(state.occluded).toBe(true);
    expect(state.head.y).toBeCloseTo(2.8);
    expect(dt).toBe(0.03);
    tile.mockReturnValue(TileType.ROAD);
    app.updateCameraAndSeeThrough(p, null, 0.03, null);
    expect((updateSeeThrough.mock.calls[1]![0] as { occluded: boolean }).occluded).toBe(false);
  });

  it('徒歩は地面からの高さを、乗車中は車の高さを使ってカメラを追従させる', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'P', false);
    app.world = world;
    installRenderStubs(app);
    vi.spyOn(world, 'getGroundElevationAt').mockReturnValue(1);
    const update = vi.spyOn(app.cameraCtrl!, 'update');
    p.z = 4;
    app.updateViewCamera(p, null, 0.02, 0, 0);
    expect(update.mock.calls[0]![9]).toBe(1);
    expect(update.mock.calls[0]![10]).toBe(3);
    p.z = 0;
    app.updateViewCamera(p, null, 0.02, 0, 0);
    expect(update.mock.calls[1]![10]).toBe(0);
    const veh = { vx: 5, vy: 6, z: 7 };
    p.z = 10;
    app.updateViewCamera(p, veh, 0.02, 0, 0);
    expect(update.mock.calls[2]![2]).toBe(5);
    expect(update.mock.calls[2]![3]).toBe(6);
    expect(update.mock.calls[2]![4]).toBe(true);
    expect(update.mock.calls[2]![9]).toBe(7);
    expect(update.mock.calls[2]![10]).toBe(0);
  });

  it('高架の上で降りた徒歩の自機は、真下の地上ではなく床版を基準に映す', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'P', false);
    app.world = world;
    installRenderStubs(app);
    vi.spyOn(world, 'getGroundElevationAt').mockImplementation((_x, _y, z = 0) => (z > 18 ? 20 : 0));
    const update = vi.spyOn(app.cameraCtrl!, 'update');
    p.z = 20;
    app.updateViewCamera(p, null, 0.02, 0, 0);
    expect(update.mock.calls[0]!.slice(9)).toEqual([20, 0]);
    p.z = 21;
    app.updateViewCamera(p, null, 0.02, 0, 0);
    expect(update.mock.calls[1]!.slice(9)).toEqual([20, 1]);
  });

  it('自分が復活した瞬間だけ、復活地点へ移して広域表示から寄る', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'P', false);
    const other = world.addPlayer('p2', 'Q', false);
    app.world = world;
    installRenderStubs(app);
    const zoom = vi.spyOn(app.cameraCtrl!, 'startSpawnZoom');
    const snap = vi.spyOn(app.cameraCtrl!, 'snapTo');
    app.updateViewCamera(p, null, 0.02, 0, 0);
    p.alive = false;
    app.updateViewCamera(p, null, 0.02, 0, 0);
    expect(zoom).not.toHaveBeenCalled();
    Object.assign(p, { alive: true, x: 30, y: 40 });
    app.updateViewCamera(p, null, 0.02, 0, 0);
    app.updateViewCamera(p, null, 0.02, 0, 0);
    expect(zoom).toHaveBeenCalledTimes(1);
    expect(snap.mock.calls).toEqual([[30, 40]]);
    // 1 チャンク = 200m 四方のマップの中心
    expect(zoom).toHaveBeenCalledWith({ x: 100, y: 100, z: expect.any(Number) });
    other.alive = false;
    app.updateViewCamera(other, null, 0.02, 0, 0);
    other.alive = true;
    app.updateViewCamera(other, null, 0.02, 0, 0);
    expect(zoom).toHaveBeenCalledTimes(1);
  });

  it('フリーカメラ中は追従せず、フリーカメラを進めてゲームのカメラへ写す', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'P', false);
    app.world = world;
    installRenderStubs(app);
    app.freeCamera.toggle(0, 0);
    const follow = vi.spyOn(app.cameraCtrl!, 'update');
    const fcUpdate = vi.spyOn(app.freeCamera, 'update');
    const apply = vi.spyOn(app.freeCamera, 'applyTo');
    app.updateViewCamera(p, null, 0.04, 0, 0);
    expect(follow).not.toHaveBeenCalled();
    expect(fcUpdate).toHaveBeenCalledWith(0.04);
    expect(apply).toHaveBeenCalledWith(app.cameraCtrl!.camera);
  });

  it('v3 の遮蔽判定は 0.1 秒ごとに間引き、カリング中心はフリーカメラ中ならフリーカメラの注視点にする', () => {
    const app = createApp();
    app.world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    installRenderStubs(app);
    app.v3WorldGroup = new THREE.Group();
    app.v3SeeThrough = {};
    const head = new THREE.Vector3(3, 1, 4);
    const screen = { radiusMeters: 30, nearCutMeters: 1 };
    app.updateV3SeeThrough(head, screen, 0.05);
    expect(st.detectCameraOcclusion).toHaveBeenCalledTimes(1);
    expect(app.v3OcclusionTimer).toBeCloseTo(0.1);
    expect(st.updateSeeThroughUniforms).toHaveBeenLastCalledWith(
      app.v3SeeThrough,
      { ...screen, occluded: true, ceilings: expect.objectContaining({ covered: expect.any(Array) }) },
      0.05,
    );
    expect(st.updateV3SceneCulling).toHaveBeenLastCalledWith(app.v3WorldGroup, 3, 4, app.world.elapsedSec);
    app.updateV3SeeThrough(head, screen, 0.05);
    expect(st.detectCameraOcclusion).toHaveBeenCalledTimes(1);
    expect(app.v3OcclusionTimer).toBeCloseTo(0.05);
    app.v3OcclusionTimer = 0.05;
    app.updateV3SeeThrough(head, screen, 0.05);
    expect(st.detectCameraOcclusion).toHaveBeenCalledTimes(2);

    app.freeCamera.toggle(50, 60);
    const center = app.freeCamera.getCenter();
    const streamer = { dispose: vi.fn(), update: vi.fn() };
    app.v4ChunkStreamer = streamer;
    app.updateV3SeeThrough(head, screen, 0.01);
    expect(streamer.update).toHaveBeenCalledWith(center, app.world.elapsedSec, { cullCenter: center, extraArea: null });
    expect(st.updateV3SceneCulling).toHaveBeenCalledTimes(3);
  });

  it('寄っている間は画面の中央を描き、マップの中心と自分の周りを読み込んだままにする', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 2, chunksY: 2 });
    app.world = world;
    installRenderStubs(app);
    app.v3WorldGroup = new THREE.Group();
    app.v3SeeThrough = {};
    const streamer = { dispose: vi.fn(), update: vi.fn() };
    app.v4ChunkStreamer = streamer;
    const screen = { radiusMeters: 30, nearCutMeters: 1 };
    const area = { x: 200, y: 200, radius: 200 };
    const me = { x: 3, y: 4 };
    app.updateV3SeeThrough(new THREE.Vector3(3, 1, 4), screen, 0.01);
    expect(streamer.update).toHaveBeenLastCalledWith(me, world.elapsedSec, { cullCenter: me, extraArea: null });
    app.cameraCtrl!.startSpawnZoom({ x: 200, y: 200, z: 0 });
    app.updateV3SeeThrough(new THREE.Vector3(3, 1, 4), screen, 0.01);
    expect(streamer.update).toHaveBeenLastCalledWith(me, world.elapsedSec, {
      cullCenter: { x: 200, y: 200 },
      extraArea: area,
    });
  });

  it('倒れている間に、復活で映すマップの中心を読み込んでおく', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 2, chunksY: 2 });
    const p = world.addPlayer('p1', 'P', false);
    app.world = world;
    installRenderStubs(app);
    app.v3WorldGroup = new THREE.Group();
    app.v3SeeThrough = {};
    const streamer = { dispose: vi.fn(), update: vi.fn() };
    app.v4ChunkStreamer = streamer;
    p.alive = false;
    app.updateViewCamera(p, null, 0.02, 0, 0);
    const screen = { radiusMeters: 30, nearCutMeters: 1 };
    app.updateV3SeeThrough(new THREE.Vector3(3, 1, 4), screen, 0.01);
    expect(streamer.update).toHaveBeenLastCalledWith({ x: 3, y: 4 }, world.elapsedSec, {
      cullCenter: { x: 3, y: 4 },
      extraArea: { x: 200, y: 200, radius: 200 },
    });
  });
});

describe('GameApp の目的地マーカー同期', () => {
  /**
   * 目的地マーカーの代役を作る。
   * @returns 代役
   */
  function markerStub(): MarkerStub {
    return {
      show: vi.fn(),
      setTransform: vi.fn(),
      setKind: vi.fn(),
      setLabel: vi.fn(),
      hide: vi.fn(),
      update: vi.fn(),
    };
  }

  /**
   * 目的地マーカーの代役を入れる。
   * @param app 対象アプリ
   * @returns 売却・降車のマーカーと乗車のマーカーの代役
   */
  function installMarkers(app: FrameAccess) {
    const markers = { main: markerStub(), pickup: markerStub() };
    app.destinationMarkers = markers;
    return markers;
  }
  const mission = { id: 'm1', destX: 1, destY: 2, destZ: 3, destYaw: 0.5, hasDestination: true };

  it('新しい目的地で表示し、同じ目的地では位置だけ更新し、毎回アニメーションを進める', () => {
    const app = createApp();
    const { main, pickup } = installMarkers(app);
    app.syncDestinationMarkerVfx(mission, 'p1', 0.1);
    expect(main.show).toHaveBeenCalledWith(1, 2, 3, 0.5, MISSION_MARKER_SIZE_METERS);
    expect(app.shownMarkerKeys).toEqual({ main: 'm1:1:2', pickup: null });
    app.syncDestinationMarkerVfx({ ...mission, destYaw: 0.6 }, 'p1', 0.2);
    expect(main.show).toHaveBeenCalledTimes(1);
    expect(main.setTransform).toHaveBeenCalledWith(1, 2, 3, 0.6);
    expect(main.update.mock.calls).toEqual([[0.1], [0.2]]);
    expect(pickup.show).not.toHaveBeenCalled();
    app.syncDestinationMarkerVfx({ ...mission, destX: 9, marker: { x: 4, y: 5, yaw: 0.7, size: 13 } }, 'p1', 0);
    expect(main.show).toHaveBeenLastCalledWith(4, 5, 3, 0.7, 13);
    app.shownMarkerKeys.main = null;
    app.syncDestinationMarkerVfx(null, 'p1', 0.3);
    expect(main.hide).not.toHaveBeenCalled();
    expect(main.update).toHaveBeenLastCalledWith(0.3);
  });

  it('同じミッションのまま乗車地点から降車地点へ変わったら、乗車マーカーを消して降車マーカーを出す', () => {
    const app = createApp();
    const { main, pickup } = installMarkers(app);
    app.syncDestinationMarkerVfx({ ...mission, mode: 'taxi', phase: 'pickup' }, 'p1', 0.1);
    expect(pickup.setKind).toHaveBeenCalledWith('pickup');
    expect(main.show).not.toHaveBeenCalled();
    app.syncDestinationMarkerVfx({ ...mission, mode: 'taxi', phase: 'driving', destX: 8 }, 'p1', 0.1);
    expect(pickup.hide).toHaveBeenCalledWith('cancelled');
    expect(main.setKind).toHaveBeenCalledWith('dropoff');
    expect(main.show).toHaveBeenCalledTimes(1);
  });

  it('乗客のいるバスは、降車マーカーと人数つきの乗車マーカーを同時に出す（§4.7）', () => {
    const app = createApp();
    const { main, pickup } = installMarkers(app);
    const stop = { x: 40, y: 2, z: 0, marker: { x: 40, y: 0, yaw: 0, size: 13 } };
    const bus = { ...mission, mode: 'bus', phase: 'driving', passengerCapacity: 12, pickupStop: stop };
    app.syncDestinationMarkerVfx({ ...bus, onboardPassengerCount: 3 }, 'p1', 0.1);
    app.syncDestinationMarkerVfx({ ...bus, onboardPassengerCount: 4 }, 'p1', 0.1);
    expect(main.setLabel).toHaveBeenLastCalledWith(null);
    expect(main.show).toHaveBeenCalledTimes(1);
    expect(pickup.show.mock.calls).toEqual([[40, 0, 0, 0, 13]]);
    expect(pickup.setLabel.mock.calls).toEqual([['3/12'], ['4/12']]);
  });

  it.each([
    ['本人のミッション完了', [{ ownerId: 'p1', missionId: 'm1', type: 'completed' }], 'reached'],
    [
      '他の完了も混ざっている',
      [
        { ownerId: 'p2', missionId: 'm9', type: 'completed' },
        { ownerId: 'p1', missionId: 'm1', type: 'completed' },
      ],
      'reached',
    ],
    ['別人の完了', [{ ownerId: 'p2', missionId: 'm1', type: 'completed' }], 'cancelled'],
    ['別ミッションの完了', [{ ownerId: 'p1', missionId: 'm2', type: 'completed' }], 'cancelled'],
    ['失敗', [{ ownerId: 'p1', missionId: 'm1', type: 'failed' }], 'cancelled'],
    ['イベントなし', [], 'cancelled'],
  ])('ミッションが消えたら %s なら %s で隠す', (_label, events, expected) => {
    const app = createApp();
    const { main } = installMarkers(app);
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.world = world;
    world.vehicleMissions.recentEvents.push(
      ...(events as Array<{ ownerId: string; missionId: string; type: 'completed' }>).map((e) => ({
        ...e,
        vehicleId: 'v',
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
      })),
    );
    app.shownMarkerKeys.main = 'm1:1:2';
    app.syncDestinationMarkerVfx(null, 'p1', 0.1);
    expect(main.hide).toHaveBeenCalledWith(expected);
    expect(app.shownMarkerKeys.main).toBeNull();
  });

  it('自機・観戦対象のミッションだけを表示し、プレイヤー情報のバッファを埋める', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const me = world.addPlayer('p1', 'P', false);
    const other = world.addPlayer('b1', 'B', true);
    app.world = world;
    installRenderStubs(app);
    app.worldHudRenderer = { sync: vi.fn() };
    const own = { id: 'mine' };
    const getMission = vi.spyOn(world.vehicleMissions, 'getMission').mockReturnValue(own as never);
    const sync = vi.spyOn(app, 'syncDestinationMarkerVfx').mockImplementation(() => undefined);
    const fill = vi.spyOn(app.hudUpdater, 'fillHudPlayerBuffers');
    app.syncLocalWorldHud(me, 0.1);
    expect(getMission).toHaveBeenCalledWith('p1');
    expect(sync).toHaveBeenLastCalledWith(own, 'p1', 0.1);
    expect(fill).toHaveBeenCalledWith(world);
    app.syncLocalWorldHud(other, 0.1);
    expect(sync).toHaveBeenLastCalledWith(null, 'b1', 0.1);
    app.isSpectator = true;
    app.syncLocalWorldHud(other, 0.1);
    expect(getMission).toHaveBeenLastCalledWith('b1');
    expect(sync).toHaveBeenLastCalledWith(own, 'b1', 0.1);
  });
});

describe('GameApp のミニマップ', () => {
  it('試合の HUD と一緒に置き、自機・他プレイヤー・自分のミッションの場所を渡し、試合を終えると片付ける', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const me = world.addPlayer('p1', 'P', false);
    const other = world.addPlayer('b1', 'B', true, 1);
    Object.assign(me, { x: 50, y: 60, angle: 0.5 });
    Object.assign(other, { x: 80, y: 100 });
    app.world = world;
    installRenderStubs(app);
    app.mountHud();
    expect(document.querySelectorAll('.hud-layer > .hud-minimap')).toHaveLength(1);

    app.worldHudRenderer = { sync: vi.fn() };
    const update = vi.spyOn(app.minimap!, 'update').mockImplementation(() => undefined);
    const mission = { id: 'm1', mode: 'taxi', phase: 'pickup', destX: 1, destY: 2, destZ: 3, destYaw: 0 };
    const getMission = vi
      .spyOn(world.vehicleMissions, 'getMission')
      .mockReturnValue({ ...mission, hasDestination: true } as never);
    app.syncLocalWorldHud(me, 0.1);
    expect(update).toHaveBeenLastCalledWith(
      { x: 50, y: 60, angle: 0.5, colorHex: PLAYER_COLORS[me.colorIndex] },
      [expect.objectContaining({ id: 'b1', distanceMeters: 50, colorHex: PLAYER_COLORS[other.colorIndex] })],
      [{ x: 1, y: 2, colorHex: DESTINATION_MARKER_COLORS.pickup.primary }],
    );
    getMission.mockReturnValue(null);
    app.syncLocalWorldHud(me, 0.1);
    expect(update.mock.lastCall![2]).toEqual([]);

    app.stopGameLoop();
    expect(app.minimap).toBeNull();
    expect(document.querySelector('.hud-minimap')).toBeNull();
  });
});

describe('GameApp.updateWorldHudAndRender', () => {
  /**
   * 毎フレーム更新される部品の代役を入れる。
   * @param app 対象アプリ
   * @returns 代役
   */
  function installFrameParts(app: FrameAccess) {
    const parts = {
      postFx: {
        update: vi.fn(),
        render: vi.fn(),
        setDayBlend: vi.fn(),
        setNightTone: vi.fn(),
        setZoomBlur: vi.fn(),
        dispose: vi.fn(),
      },
      crow: { update: vi.fn(), dispose: vi.fn() },
      pigeon: { update: vi.fn(), dispose: vi.fn() },
      signal: { update: vi.fn(), setGlowStrength: vi.fn() },
      knockables: { props: [{ id: 'k' }], step: vi.fn() },
      knockableRenderer: { update: vi.fn(), dispose: vi.fn() },
    };
    app.postFx = parts.postFx;
    app.crowRenderer = parts.crow;
    app.pigeonRenderer = parts.pigeon;
    app.signalLights = parts.signal;
    app.knockables = parts.knockables;
    app.knockableRenderer = parts.knockableRenderer;
    return parts;
  }

  it('HUD・時計・空気遠近・光・鳥・信号・配置物を経過時間だけ進めて描く', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'P', false);
    app.world = world;
    world.elapsedSec = 12;
    const { sprite } = installRenderStubs(app);
    const parts = installFrameParts(app);
    app.worldLightTime = 1;
    app.dayClockHours = 9;
    const score = vi.spyOn(app.scoreHud, 'update');
    const timer = vi.spyOn(app.timerHud, 'update');
    const notice = vi.spyOn(app.noticeStack, 'update');
    const floating = vi.spyOn(app.floatingPool, 'update');
    const haze = vi.spyOn(app, 'updateHeightHaze');
    const clearTick = vi.spyOn(world, 'clearTickEvents');

    app.updateWorldHudAndRender(p, 0.05);

    expect(score).toHaveBeenCalledWith(0.05);
    expect(timer).toHaveBeenCalledWith(world.rules.getRemainingSec(), 0.05);
    expect(notice).toHaveBeenCalledWith(0.05);
    expect(floating).toHaveBeenCalledWith(0.05);
    expect(haze).toHaveBeenCalled();
    expect(app.worldLightTime).toBeCloseTo(1.05);
    expect(parts.postFx.update).toHaveBeenCalledWith(0.05, app.cameraCtrl!.camera);
    expect(parts.postFx.render).toHaveBeenCalled();
    expect(parts.postFx.update).toHaveBeenCalledBefore(parts.postFx.render);
    expect(parts.postFx.setZoomBlur).toHaveBeenCalledWith(0);
    expect(parts.crow.update).toHaveBeenCalledWith(0.05, expect.anything(), expect.any(Boolean));
    expect(parts.pigeon.update).toHaveBeenCalledWith(0.05, expect.anything(), expect.any(Boolean));
    expect(parts.signal.update).toHaveBeenCalledWith(12);
    expect(parts.knockables.step).toHaveBeenCalled();
    expect(parts.knockableRenderer.update).toHaveBeenCalledWith(parts.knockables.props);
    expect(sprite.sync).toHaveBeenCalledWith(world, 0.05, 'p1');
    // ホストはティックのイベントを消さない（ステップ側で消す）
    expect(clearTick).not.toHaveBeenCalled();
  });

  it.each([
    [9, true, false],
    [15, false, true],
    [22, false, false],
  ])('%s 時のカラスの出番は %s、ハトの出番は %s', (hours, crow, pigeon) => {
    const app = createApp();
    app.world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    installRenderStubs(app);
    const parts = installFrameParts(app);
    app.dayClockHours = hours;
    app.updateWorldHudAndRender(undefined, 0.05);
    expect(parts.crow.update.mock.calls[0]![2]).toBe(crow);
    expect(parts.pigeon.update.mock.calls[0]![2]).toBe(pigeon);
  });

  it('毎フレーム時計を進め、空・灯り・雲の影をその時刻の見た目にする', () => {
    const app = createApp();
    app.world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    installRenderStubs(app);
    const light = getWorldLightUniforms();
    for (const [hours, tod, cloudDepth] of [
      [12, 'noon', CLOUD_SHADOW_DEPTH],
      [22, 'night', 0],
    ] as const) {
      app.dayClockHours = hours;
      app.worldLightTime = 100;
      app.updateWorldHudAndRender(undefined, 0.05);
      expect(app.dayClockHours).toBeGreaterThan(hours);
      expect((app.scene!.background as THREE.Color).getHex()).toBe(getTimeOfDayPalette(tod).skyHex);
      expect(getNightGlowMaterial().visible).toBe(tod === 'night');
      expect(light.uCloudDepth.value).toBeCloseTo(cloudDepth, 9);
      expect(light.uCloudOffset.value.x).toBeCloseTo(cloudOffsetAt(100.05, 'x'), 9);
    }
  });

  it('時計が無くても毎フレーム空気遠近を更新する', () => {
    const app = createApp();
    app.world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    installRenderStubs(app);
    app.dayClockHours = null;
    const haze = vi.spyOn(app, 'updateHeightHaze');
    app.updateWorldHudAndRender(undefined, 0.01);
    expect(haze).toHaveBeenCalledTimes(1);
  });

  it('観戦中は観戦対象（未決定なら自機 ID）を中心にスプライトを同期する', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.world = world;
    app.localPlayerId = 'me';
    const { sprite } = installRenderStubs(app);
    app.isSpectator = true;
    app.spectateTargetId = 'b3';
    app.updateWorldHudAndRender(undefined, 0.01);
    expect(sprite.sync).toHaveBeenLastCalledWith(world, 0.01, 'b3');
    app.spectateTargetId = null;
    app.updateWorldHudAndRender(undefined, 0.01);
    expect(sprite.sync).toHaveBeenLastCalledWith(world, 0.01, 'me');
    app.isSpectator = false;
    app.spectateTargetId = 'b3';
    app.updateWorldHudAndRender(undefined, 0.01);
    expect(sprite.sync).toHaveBeenLastCalledWith(world, 0.01, 'me');
  });
});

describe('GameApp の灯り・空気遠近', () => {
  it('路面照射は夜の強さ（日中も最低 0.4）で、フリーカメラ中はその注視点を中心に置く', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.world = world;
    installRenderStubs(app);
    const pools = { update: vi.fn(), dispose: vi.fn() };
    app.vehicleLightPools = pools;
    app.nightStrength = 0.9;
    app.dayClockHours = 20.5;
    world.elapsedSec = 7;
    app.updateNightLights(undefined);
    expect(pools.update.mock.calls[0]![1]).toBe(0.9);
    // 点灯状態（ロービーム・パッシング）は時刻と経過時間で決まる
    expect(pools.update.mock.calls[0]!.slice(4, 6)).toEqual([20.5, 7]);
    expect(pools.update.mock.calls[0]![2]).toBe(app.cameraCtrl!.getCenterX());
    app.nightStrength = 0;
    app.updateNightLights(undefined);
    expect(pools.update.mock.calls[1]![1]).toBe(0.4);
    app.freeCamera.toggle(70, 80);
    const c = app.freeCamera.getCenter();
    app.updateNightLights(undefined);
    expect(pools.update.mock.calls[2]![2]).toBe(c.x);
    expect(pools.update.mock.calls[2]![3]).toBe(c.y);
  });

  it('霧の範囲をカメラの高度に比例させる', () => {
    const app = createApp();
    installRenderStubs(app);
    const fog = new THREE.Fog(0xffffff, 1, 2);
    app.scene!.fog = fog;
    vi.spyOn(app.cameraCtrl!, 'getHeight').mockReturnValue(50);
    app.updateHeightHaze();
    const noon = getTimeOfDayPalette('noon');
    expect(fog.near).toBeCloseTo(50 * noon.hazeNearRatio, 9);
    expect(fog.far).toBeCloseTo(50 * noon.hazeFarRatio, 9);
  });

  it('フリーカメラ中はフリーカメラの高度でかすませる', () => {
    const app = createApp();
    installRenderStubs(app);
    app.scene!.fog = new THREE.Fog(0xffffff, 1, 2);
    app.freeCamera.toggle(0, 0);
    const fcHeight = vi.spyOn(app.freeCamera, 'getHeight');
    const camHeight = vi.spyOn(app.cameraCtrl!, 'getHeight');
    app.updateHeightHaze();
    expect(fcHeight).toHaveBeenCalled();
    expect(camHeight).not.toHaveBeenCalled();
  });
});

describe('GameApp の試合終了・ループ停止・破棄', () => {
  it('ゲストは試合終了を自分から配らずリザルトへ移る', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.world = world;
    app.isGuest = true;
    vi.spyOn(world.rules, 'isFinished').mockReturnValue(true);
    const send = vi.spyOn(app.netBridge, 'sendToOpenGuests').mockImplementation(() => undefined);
    const result = vi.spyOn(app, 'showResultScreen').mockImplementation(() => undefined);
    app.handleMatchEndIfFinished();
    expect(send).not.toHaveBeenCalled();
    expect(app.matchEndedSent).toBe(false);
    expect(result).toHaveBeenCalledTimes(1);
  });

  it('stopGameLoop はフリーカメラ・音・HUD・タッチ操作を片付ける', () => {
    const app = createApp();
    app.world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.mountHud();
    const hud = app.hudLayer!;
    const root = app.touchOverlay.root;
    expect(root.isConnected).toBe(true);
    app.freeCamera.toggle(0, 0);
    const stopLoops = vi.spyOn(app.audio, 'stopAllGameLoops');
    const touchReset = vi.spyOn(app.touchOverlay, 'reset');
    const fs = vi.spyOn(app, 'updateFullscreenButtons');
    app.stopGameLoop();
    expect(app.freeCamera.isActive()).toBe(false);
    expect(stopLoops).toHaveBeenCalledTimes(1);
    expect(hud.isConnected).toBe(false);
    expect(app.hudLayer).toBeNull();
    expect(touchReset).toHaveBeenCalled();
    expect(root.isConnected).toBe(false);
    expect(fs).toHaveBeenCalled();
  });

  it('レンダラーが無い、または破棄できないものなら描画資源を捨てない', () => {
    const app = createApp();
    const sprite = { dispose: vi.fn() };
    app.spriteRenderer = sprite;
    app.renderer = null;
    app.stopGameLoop();
    expect(app.spriteRenderer).toBe(sprite);
    app.renderer = {};
    app.stopGameLoop();
    app.dispose();
    expect(app.spriteRenderer).toBe(sprite);
    expect(sprite.dispose).not.toHaveBeenCalled();
  });

  it('dispose はレンダラーがあれば描画資源を捨て、Bot 目標表示も片付ける', () => {
    const app = createApp();
    const renderer = { dispose: vi.fn() };
    app.renderer = renderer;
    const botOverlay = { dispose: vi.fn() };
    app.botGoalOverlay = botOverlay;
    const disposeScene = vi.spyOn(app, 'disposeThreeScene');
    app.dispose();
    expect(disposeScene).toHaveBeenCalledTimes(1);
    expect(renderer.dispose).toHaveBeenCalledTimes(1);
    expect(botOverlay.dispose).toHaveBeenCalledTimes(1);
    expect(app.botGoalOverlay).toBeNull();
  });
});

it('チャンクの解放を繰り返してもストリーマーを二重に破棄しない', () => {
  const app = createApp();
  const { chunks } = app;
  const dispose = vi.fn();
  app.v4ChunkStreamer = { dispose, update: vi.fn() };
  chunks.dispose();
  chunks.dispose();
  expect(dispose).toHaveBeenCalledTimes(1);
  expect(app.v4ChunkStreamer).toBeNull();
});
