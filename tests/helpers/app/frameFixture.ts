import * as THREE from 'three';
import { afterAll, afterEach, beforeEach, vi } from 'vitest';
import type { GameSceneChunks } from '../../../src/game-app/app/GameSceneChunks';
import type { WorldState } from '../../../src/game-app/game/WorldState';
import type { PlayerEntity } from '../../../src/game-app/game/WorldTypes';
import { gameAppParts } from './gameAppParts';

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

export {
  st,
  GameApp,
  TileType,
  type FrameAccess,
  createApp,
  installRenderStubs,
  input,
  DESTINATION_MARKER_COLORS,
  PLAYER_COLORS,
  CLOUD_SHADOW_DEPTH,
  cloudOffsetAt,
  getNightGlowMaterial,
  getWorldLightUniforms,
  getTimeOfDayPalette,
  MISSION_MARKER_SIZE_METERS,
  type MarkerStub,
};
