// @vitest-environment happy-dom
import * as THREE from 'three';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { InputAction } from '../../../src/game-app/input/InputManager';
import { encodeReplayFile } from '../../../src/game-app/net/ReplayFile';
import { ReplayRecorder } from '../../../src/game-app/net/ReplayRecorder';
import { gameAppParts } from '../../helpers/app/gameAppParts';
import { createMinimalTestWorld } from '../../helpers/world/testMapProject';

/**
 * 入力パケットのコーデックの差し替え。
 * このテストはゲスト入力を encode して送る配線だけを検証し、コーデック自体は tests/game-app/input/binary_protocol.test.ts で検証する
 * （コーデックの変異の判定で GameApp 全体を読み込まないようにするため）。
 */
const inputCodec = vi.hoisted(() => ({ encodeInputPacket: vi.fn(() => new ArrayBuffer(13)) }));
vi.mock('../../../src/game-app/net/BinaryProtocol', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...inputCodec,
}));

// vitest は isolate: false のため、同じワーカーで先に走った別ファイルが実モジュール版の
// GameApp を読み込み済みだと上のモックが効かない。
// モジュールキャッシュを捨ててから読み込み、必ずモック版の依存に結びつける。
vi.resetModules();
const { GameApp } = await import('../../../src/game-app/app/GameApp');
// このファイルで読み込んだモック版モジュールを共有キャッシュに残さず、後続ファイルへ漏らさない
afterAll(() => {
  vi.resetModules();
});

interface LoopReplayDebugAccess {
  world: ReturnType<typeof createMinimalTestWorld> | null;
  localPlayerId: string;
  paused: boolean;
  isMultiplayerHost: boolean;
  isGuest: boolean;
  isSpectator: boolean;
  spectateTargetId: string | null;
  isReplay: boolean;
  hiddenMode: boolean;
  matchSeed: number | null;
  matchInProgress: boolean;
  matchEndedSent: boolean;
  rafId: number | null;
  hudLayer: HTMLDivElement | null;
  replayRecorder: { setTimeMs: (ms: number) => void } | null;
  replayPlayer: { advance: (ms: number) => void; isFinished: () => boolean } | null;
  pendingReplay: { bytes: Uint8Array; fileName: string } | null;
  pendingReplayOverlay: HTMLDivElement | null;
  guestStateChannel: { readyState: string; send: (buf: ArrayBuffer) => void } | null;
  guestEventChannel: { readyState: string; send: (s: string) => void } | null;
  renderer: {
    render: (s: THREE.Scene, c: THREE.Camera) => void;
    dispose: () => void;
    getDrawingBufferSize: (v: THREE.Vector2) => THREE.Vector2;
  } | null;
  scene: THREE.Scene | null;
  cameraCtrl: {
    camera: THREE.PerspectiveCamera;
    getHudZoomScale: () => number;
    isSpawnZooming?: () => boolean;
    getHeight: () => number;
    getCenterX: () => number;
    getCenterY: () => number;
    update: (x: number, y: number, vx: number, vy: number, dt: number, px: number, py: number) => void;
  } | null;
  spriteRenderer: { sync: (w: unknown, dt: number, id: string) => void; dispose: () => void } | null;
  worldHudRenderer: { sync: (...args: unknown[]) => void } | null;
  fpsOverlay: { update: (dt: number) => void; dispose: () => void } | null;
  fpsKeyHandler: ((e: KeyboardEvent) => void) | null;
  v3SeeThrough: { uOccludedFactor: { value: number } } | null;
  input: {
    consumeGamepadMenuPress: () => boolean;
    sampleState: () => { seq: number; moveX: number; moveY: number; aimAngle: number; actions: number };
    getAimPreview: () => { active: boolean; angleRad: number | null };
  };
  audioDirector: {
    processHostAudioEvents: (...args: unknown[]) => void;
    processHostCombatAudio: (...args: unknown[]) => void;
    updatePlayerAudio: (...args: unknown[]) => void;
  };
  netBridge: {
    broadcastHostCombatEvents: () => void;
    broadcastPeriodicHostSync: (tick: number) => void;
    sendToOpenGuests: (msg: unknown) => void;
    setupGuestReceivers: () => void;
  };
  touchOverlay: {
    setInVehicle: (v: boolean) => void;
  };
  noticeStack: {
    setWasted: (w: boolean) => void;
  };
  updateLocalPlayerPresentation: (local: unknown, rawDt: number, inp: unknown) => void;
  updateMouseAim: () => void;
  shouldFreezeSimulation: () => boolean;
  resolveFocusPlayer: () => { id: string } | undefined;
  buildAimCrosshair: (p: {
    x: number;
    y: number;
    z: number;
    angle: number;
    alive: boolean;
    vehicleId: string | null;
  }) => {
    worldX: number;
    worldY: number;
    worldZ: number;
    angleRad: number;
  } | null;
  stepSimulationTick: (fixedDt: number, tickCounter: number) => { seq: number };
  updateWorldHudAndRender: (local: unknown, rawDt: number) => void;
  startGameLoop: () => void;
  stopGameLoop: () => void;
  cleanupFpsOverlay: () => void;
  handleMatchEndIfFinished: () => void;
  buildMatchPlayersPayload: () => Array<{ id: string; name: string; isBot: boolean; colorIndex: number }>;
  createMatchWorld: (config: {
    mapId: string;
    mode: 'ffa';
    durationSec: number;
    botCount: number;
    startTime: 'noon';
  }) => unknown;
  startReplay: (data: unknown) => void;
  advanceReplay: (dt: number) => boolean;
  endReplay: () => void;
  startReplayFromFile: (file: File) => Promise<void>;
  beginReplayRecording: (record: boolean, config: unknown, players: unknown[], guests: number) => void;
  discardPendingReplay: () => void;
  mountHud: () => void;
}

const createdApps: InstanceType<typeof GameApp>[] = [];

/**
 * テスト用 GameApp インスタンスを生成する。
 * @returns テストアクセス用 GameApp
 */
function createApp(): LoopReplayDebugAccess {
  const app = new GameApp(document.getElementById('app')!);
  createdApps.push(app);
  return gameAppParts<LoopReplayDebugAccess>(app);
}

// vi.stubGlobal で差し替えたグローバル（fetch / alert 等）を戻し、後続のテスト（別ファイル含む）へ残さない
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('GameApp のゲームループ・リプレイ・デバッグ API', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
  });

  afterEach(() => {
    for (const app of createdApps.splice(0)) {
      app.dispose();
    }
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('shouldFreezeSimulation / resolveFocusPlayer / buildAimCrosshair の分岐を正しく判定する', () => {
    const app = createApp();
    expect(app.shouldFreezeSimulation()).toBe(false);
    app.paused = true;
    expect(app.shouldFreezeSimulation()).toBe(true);
    app.isMultiplayerHost = true;
    expect(app.shouldFreezeSimulation()).toBe(false);
    app.isReplay = true;
    expect(app.shouldFreezeSimulation()).toBe(true);

    expect(app.resolveFocusPlayer()).toBeUndefined();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p1 = world.addPlayer('p1', 'One', false);
    world.addPlayer('p2', 'Two', true);
    app.world = world;
    app.localPlayerId = 'p1';
    expect(app.resolveFocusPlayer()?.id).toBe('p1');

    app.isSpectator = true;
    app.spectateTargetId = 'p2';
    expect(app.resolveFocusPlayer()?.id).toBe('p2');
    app.spectateTargetId = 'unknown';
    expect(app.resolveFocusPlayer()?.id).toBe('p1');

    // buildAimCrosshair
    vi.spyOn(app.input, 'getAimPreview').mockReturnValueOnce({ active: false, angleRad: 0 });
    expect(app.buildAimCrosshair(p1)).toBeNull();

    vi.spyOn(app.input, 'getAimPreview').mockReturnValue({ active: true, angleRad: Math.PI / 2 });
    p1.alive = false;
    expect(app.buildAimCrosshair(p1)).toBeNull();
    p1.alive = true;
    p1.x = 10;
    p1.y = 20;
    p1.z = 1;
    const ch = app.buildAimCrosshair(p1);
    expect(ch).not.toBeNull();
    expect(ch!.worldX).toBeCloseTo(10, 5);
    expect(ch!.worldY).toBeCloseTo(24, 5);
    expect(ch!.worldZ).toBe(1);
    expect(ch!.angleRad).toBeCloseTo(Math.PI / 2, 5);
  });

  it('stepSimulationTick はゲスト送信・ポーズ中ゼロ入力・ホスト進行を正しく処理する', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    world.addPlayer('p1', 'Player1', false);
    app.world = world;
    app.localPlayerId = 'p1';

    // ポーズ中
    app.paused = true;
    app.isGuest = true;
    const aimSpy = vi.spyOn(app, 'updateMouseAim').mockImplementation(() => undefined);
    const guestSend = vi.fn();
    app.guestStateChannel = { readyState: 'open', send: guestSend };
    const encoded = new ArrayBuffer(13);
    inputCodec.encodeInputPacket.mockReturnValueOnce(encoded);
    const pausedInp = app.stepSimulationTick(1 / 60, 1);
    expect(pausedInp.seq).toBe(0);
    expect(aimSpy).not.toHaveBeenCalled();
    expect(inputCodec.encodeInputPacket).toHaveBeenCalledWith(pausedInp);
    expect(guestSend).toHaveBeenCalledTimes(1);
    expect(guestSend).toHaveBeenCalledWith(encoded);

    // 観戦中は applyInput を呼ばない
    app.paused = false;
    app.isGuest = false;
    app.isSpectator = true;
    const applySpy = vi.spyOn(world, 'applyInput');
    const audioSpy = vi.spyOn(app.audioDirector, 'processHostAudioEvents').mockImplementation(() => undefined);
    const combatSpy = vi.spyOn(app.netBridge, 'broadcastHostCombatEvents').mockImplementation(() => undefined);
    const syncSpy = vi.spyOn(app.netBridge, 'broadcastPeriodicHostSync').mockImplementation(() => undefined);
    app.stepSimulationTick(1 / 60, 1);
    expect(aimSpy).toHaveBeenCalledTimes(1);
    expect(applySpy).not.toHaveBeenCalled();

    // ホスト/ソロ進行
    app.isSpectator = false;
    const setTimeSpy = vi.fn();
    app.replayRecorder = { setTimeMs: setTimeSpy };
    const stepSpy = vi.spyOn(world, 'step');
    audioSpy.mockClear();
    combatSpy.mockClear();
    syncSpy.mockClear();

    app.stepSimulationTick(1 / 60, 60);
    expect(setTimeSpy).toHaveBeenCalledWith(1000);
    expect(applySpy).toHaveBeenCalledTimes(1);
    expect(stepSpy).toHaveBeenCalledWith(1 / 60);
    expect(audioSpy).toHaveBeenCalledTimes(1);
    expect(combatSpy).toHaveBeenCalledTimes(1);
    expect(syncSpy).toHaveBeenCalledWith(60);
  });

  it('updateWorldHudAndRender / startGameLoop / stopGameLoop / handleMatchEndIfFinished が動作する', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p1 = world.addPlayer('p1', 'Player1', false);
    app.world = world;
    app.localPlayerId = 'p1';
    app.mountHud();

    const syncHudSpy = vi.fn();
    const syncSpriteSpy = vi.fn();
    const renderFn = vi.fn();
    const disposeRenderer = vi.fn();
    const disposeSprite = vi.fn();
    app.scene = new THREE.Scene();
    app.cameraCtrl = {
      camera: new THREE.PerspectiveCamera(60, 1, 0.1, 1000),
      getHudZoomScale: vi.fn(() => 1.5),
      isSpawnZooming: vi.fn(() => false),
      getHeight: vi.fn(() => 40),
      getCenterX: vi.fn(() => 0),
      getCenterY: vi.fn(() => 0),
      update: vi.fn(),
    };
    app.worldHudRenderer = { sync: syncHudSpy };
    app.spriteRenderer = { sync: syncSpriteSpy, dispose: disposeSprite };
    app.renderer = {
      render: renderFn,
      dispose: disposeRenderer,
      getDrawingBufferSize: vi.fn((v: THREE.Vector2) => v.set(800, 600)),
    };

    app.isGuest = true;
    const clearTickSpy = vi.spyOn(world, 'clearTickEvents');
    const hostCombatAudioSpy = vi
      .spyOn(app.audioDirector, 'processHostCombatAudio')
      .mockImplementation(() => undefined);
    app.updateWorldHudAndRender(p1, 0.016);
    expect(syncHudSpy).toHaveBeenCalledTimes(1);
    expect(syncSpriteSpy).toHaveBeenCalledWith(world, 0.016, 'p1');
    expect(clearTickSpy).toHaveBeenCalledTimes(1);
    expect(hostCombatAudioSpy).toHaveBeenCalledTimes(1);

    // startGameLoop -> 1 フレームだけ実行して stopGameLoop
    let rafCb: FrameRequestCallback | null = null;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCb = cb;
      return 99;
    });
    const cancelSpy = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);
    vi.spyOn(app.audioDirector, 'updatePlayerAudio').mockImplementation(() => undefined);
    vi.spyOn(app.netBridge, 'broadcastHostCombatEvents').mockImplementation(() => undefined);
    vi.spyOn(app.netBridge, 'broadcastPeriodicHostSync').mockImplementation(() => undefined);

    app.isGuest = false;
    let simCalls = 0;
    const origStep = app.stepSimulationTick.bind(app);
    vi.spyOn(app, 'stepSimulationTick').mockImplementation((dt, tick) => {
      simCalls += 1;
      if (simCalls > 10) throw new Error('infinite simulation loop');
      return origStep(dt, tick);
    });
    // ループ開始時刻を 1000ms に固定する（プロセス起動直後は performance.now() が 1000 未満になり、
    // 1 フレーム目に経過時間が生じてシミュレーションが走ってしまうため）
    vi.spyOn(performance, 'now').mockReturnValue(1000);
    app.startGameLoop();
    const fpsUpdate = vi.fn();
    const fpsDispose = vi.fn();
    app.fpsOverlay = { update: fpsUpdate, dispose: fpsDispose };
    expect(app.rafId).toBe(99);
    expect(rafCb).not.toBeNull();
    // 1フレーム目 (dt=0ms) はシミュレーションを実行しない (acc === 0 < fixedDt)
    rafCb!(1000);
    expect(simCalls).toBe(0);
    // 2フレーム目 (+17ms >= fixedDt) は 1 回だけ実行し fpsOverlay を更新する
    rafCb!(1017);
    expect(simCalls).toBe(1);
    expect(fpsUpdate).toHaveBeenCalledTimes(2);
    // ポーズ中 (ソロ) はシミュレーションを停止する
    app.paused = true;
    rafCb!(1050);
    expect(simCalls).toBe(1);
    app.paused = false;

    // コントローラの START は、試合中ならポーズ中でも効いてメニューを開閉する
    const menuPress = vi.spyOn(app.input, 'consumeGamepadMenuPress');
    /** @returns START を押した 1 フレーム後にポーズ中か */
    const pressStart = () => {
      menuPress.mockReturnValueOnce(true);
      rafCb!(1050);
      return app.paused;
    };
    app.matchInProgress = false;
    expect(pressStart()).toBe(false);
    app.matchInProgress = true;
    expect([pressStart(), pressStart()]).toEqual([true, false]);

    // updateLocalPlayerPresentation: 乗車・死亡・CAMERA_PAN
    const veh = world.spawnVehicle('compact', p1.x + 1, p1.y, 0);
    p1.vehicleId = veh.id;
    p1.alive = false;
    const setVehSpy = vi.spyOn(app.touchOverlay, 'setInVehicle');
    const setWastedSpy = vi.spyOn(app.noticeStack, 'setWasted');
    const camUpdateSpy = vi.spyOn(app.cameraCtrl!, 'update');
    app.updateLocalPlayerPresentation(p1, 0.016, {
      seq: 1,
      moveX: 1,
      moveY: -1,
      aimAngle: 0,
      actions: InputAction.CAMERA_PAN,
    });
    expect(setVehSpy).toHaveBeenCalledWith(true, false);
    expect(setWastedSpy).toHaveBeenCalledWith(true);
    expect(camUpdateSpy).toHaveBeenLastCalledWith(
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
      true,
      0.016,
      16,
      -16,
      true,
      expect.any(Number),
      expect.any(Number),
    );
    p1.vehicleId = null;
    p1.alive = true;

    // 試合終了ハンドリング
    vi.spyOn(world.rules, 'isFinished').mockReturnValue(true);
    const sendEndSpy = vi.spyOn(app.netBridge, 'sendToOpenGuests').mockImplementation(() => undefined);
    app.handleMatchEndIfFinished();
    expect(app.matchEndedSent).toBe(true);
    expect(sendEndSpy).toHaveBeenCalledWith(expect.objectContaining({ type: 'match_end' }));
    expect(document.querySelector('#btn-again')).not.toBeNull();

    // cleanupFpsOverlay & stopGameLoop
    app.fpsKeyHandler = vi.fn();
    app.rafId = 123;
    app.stopGameLoop();
    expect(cancelSpy).toHaveBeenCalledWith(123);
    expect(fpsDispose).toHaveBeenCalledTimes(1);
    expect(disposeRenderer).toHaveBeenCalledTimes(1);
    expect(app.hudLayer).toBeNull();
  });

  it('リプレイ再生・録画・破棄とデバッグコンソール API (window.gameDebug) が正しく動作する', async () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p1 = world.addPlayer('p1', 'Player1', false);

    // 試合外は null
    const debugApi = (
      window as unknown as {
        gameDebug: {
          seed: () => number | null;
          reproUrl: () => string | null;
          localPlayer: () => Record<string, unknown> | null;
          teleport: (x: number, y: number) => Record<string, unknown> | null;
        };
      }
    ).gameDebug;
    expect(debugApi.seed()).toBeNull();
    expect(debugApi.reproUrl()).toBeNull();
    expect(debugApi.localPlayer()).toBeNull();
    expect(debugApi.teleport(10, 20)).toBeNull();

    // 試合中は状態取得・テレポート可能
    app.world = world;
    app.localPlayerId = 'p1';
    app.matchSeed = 777;
    app.v3SeeThrough = { uOccludedFactor: { value: 0.75 } };
    const forceExitSpy = vi.spyOn(world, 'forceExitVehicle');
    expect(debugApi.seed()).toBe(777);
    expect(debugApi.reproUrl()).toContain('seed=777');
    expect(debugApi.localPlayer()).toMatchObject({ id: 'p1', occluded: false, seeThroughFactor: 0.75 });
    const tp = debugApi.teleport(15, 25);
    expect(tp).toMatchObject({ id: 'p1', x: 15, y: 25 });
    expect(p1.x).toBe(15);
    expect(forceExitSpy).not.toHaveBeenCalled();

    // buildMatchPlayersPayload
    expect(app.buildMatchPlayersPayload()).toEqual([
      { id: 'p1', name: 'Player1', isBot: false, colorIndex: p1.colorIndex },
    ]);

    // beginReplayRecording / discardPendingReplay
    app.hiddenMode = true;
    app.isMultiplayerHost = true;
    app.beginReplayRecording(
      true,
      { mapId: 'v3_tokyo', mode: 'ffa', durationSec: 120, botCount: 0, startTime: 'noon' },
      [],
      0,
    );
    expect(app.replayRecorder).not.toBeNull();
    app.pendingReplay = { bytes: new Uint8Array([1]), fileName: 'test.tctreplay' };
    app.discardPendingReplay();
    expect(app.pendingReplay).toBeNull();

    // startReplayFromFile (不正データ時は alert)
    const alertSpy = vi.fn();
    vi.stubGlobal('alert', alertSpy);
    const badFile = { arrayBuffer: vi.fn(async () => new Uint8Array([1, 2, 3]).buffer) } as unknown as File;
    await app.startReplayFromFile(badFile);
    expect(alertSpy).toHaveBeenCalledTimes(1);

    // 正常リプレイファイル -> startReplay -> advanceReplay -> endReplay
    const validBytes = encodeReplayFile(new ReplayRecorder('v3_tokyo').finish(new Date('2026-01-01T00:00:00.000Z')));
    vi.spyOn(app.netBridge, 'setupGuestReceivers').mockImplementation(() => undefined);
    const validFile = { arrayBuffer: vi.fn(async () => validBytes.buffer) } as unknown as File;
    await app.startReplayFromFile(validFile);
    expect(app.isReplay).toBe(true);
    expect(app.isGuest).toBe(true);

    app.world = world;
    const forceFinishSpy = vi.spyOn(world.rules, 'forceFinish');
    app.advanceReplay(1);
    expect(forceFinishSpy).toHaveBeenCalled();

    app.endReplay();
    expect(app.isReplay).toBe(false);
    expect(app.replayPlayer).toBeNull();
  });

  it('hidden=1 のリプレイ再生中は参照モードバナーを出さず、Ctrl+←/Ctrl+→ で5秒シークし状態を整合パッチする', () => {
    const app = createApp() as unknown as LoopReplayDebugAccess & {
      hudUpdater: { updateHud: (...args: unknown[]) => void; resetAllSignatures: () => void };
      scoreHud: { snapScore: (id: string, score: number) => void; getDisplayScore: (id: string) => number };
      guestInterpolator: { pushSnapshot: (t: number, entities: unknown[]) => void; sample: (t: number) => unknown[] };
      handleReplaySeekKey: (e: KeyboardEvent) => boolean;
      startReplay: (data: ReturnType<ReplayRecorder['finish']>) => void;
    };
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    /**
     * テスト用の world_sync イベントを生成する
     * @param score プレイヤー1のスコア
     * @param hp プレイヤー1のHP
     * @param kills プレイヤー1のキル数
     * @returns world_sync イベント
     */
    const makeSyncEvent = (score: number, hp: number, kills: number) => ({
      type: 'world_sync',
      payload: {
        players: [
          {
            id: 'p1',
            alive: true,
            hp,
            armor: 0,
            score,
            kills,
            deaths: 0,
            wantedLevel: 0,
            activeWeaponIndex: 0,
            weapons: [{ id: 'fist', ammo: null }],
            respawnTimer: 0,
            stunTimer: 0,
            invulnTimer: 0,
            invisTimer: 0,
            electroTimer: 0,
            doubleDamageTimer: 0,
            fastReloadTimer: 0,
          },
        ],
        respawningPickupIds: [],
        vehicleWeapons: [],
        combatants: [{ id: 'p1', score, kills, deaths: 0, tagTimeSec: 0, isTagTarget: false }],
      },
    });
    const rec = new ReplayRecorder('v3_tokyo');
    rec.recordEvent({ type: 'match_seed', seed: 10 });
    rec.recordEvent({
      type: 'match_start',
      players: [{ id: 'p1', name: 'Host', isBot: false, colorIndex: 0 }],
    });
    rec.setTimeMs(2000);
    rec.recordEvent(makeSyncEvent(500, 80, 1));
    rec.setTimeMs(4000);
    rec.recordEvent({
      type: 'player_joined',
      player: { id: 'p2', name: 'Guest', isBot: false, colorIndex: 1 },
    });
    rec.setTimeMs(10000);
    rec.recordEvent(makeSyncEvent(1200, 50, 2));
    const replayData = rec.finish(new Date('2026-01-01T00:00:00.000Z'));

    app.hiddenMode = true;
    vi.spyOn(app as unknown as { startMatchAsGuest: () => Promise<void> }, 'startMatchAsGuest').mockResolvedValue(
      undefined,
    );
    app.startReplay(replayData);
    app.world = world;
    world.addPlayer('p1', 'Host', false, 0);
    app.isSpectator = true;
    app.spectateTargetId = 'p1';
    app.rafId = 1;
    app.paused = false;
    app.hudLayer = document.createElement('div');
    app.scene = new THREE.Scene();
    app.renderer = { render: vi.fn(), dispose: vi.fn(), getDrawingBufferSize: vi.fn((v: THREE.Vector2) => v) };
    app.cameraCtrl = {
      camera: new THREE.PerspectiveCamera(48, 16 / 9, 0.5, 400),
      getHudZoomScale: vi.fn(() => 1),
      getHeight: vi.fn(() => 40),
      getCenterX: vi.fn(() => 0),
      getCenterY: vi.fn(() => 0),
      update: vi.fn(),
    };
    app.spriteRenderer = { sync: vi.fn(), dispose: vi.fn() };

    // 1. updateHud へ渡される isSpectator が false（「参照モード」非表示）
    const updateHudSpy = vi.spyOn(app.hudUpdater, 'updateHud').mockImplementation(() => undefined);
    app.updateWorldHudAndRender(undefined, 1 / 60);
    expect(updateHudSpy.mock.calls[0]?.[3]).toBe(false);

    // 2. Ctrl+→ で 5 秒進む（p2 参加後、score 500）
    app.guestInterpolator.pushSnapshot(100, []);
    const rightEv = new KeyboardEvent('keydown', { code: 'ArrowRight', ctrlKey: true, cancelable: true });
    expect(app.handleReplaySeekKey(rightEv)).toBe(true);
    expect(rightEv.defaultPrevented).toBe(true);
    expect(world.elapsedSec).toBeCloseTo(5, 5);
    expect(world.rules.elapsedSec).toBeCloseTo(5, 5);
    expect(Array.from(world.players.keys())).toEqual(['p1', 'p2']);
    expect(world.players.get('p1')?.score).toBe(500);
    expect(app.scoreHud.getDisplayScore('p1')).toBe(500);

    // 3. さらに Ctrl+→ で 10 秒へ
    const rightEv2 = new KeyboardEvent('keydown', { code: 'ArrowRight', ctrlKey: true, cancelable: true });
    expect(app.handleReplaySeekKey(rightEv2)).toBe(true);
    expect(world.elapsedSec).toBeCloseTo(10, 5);
    expect(world.players.get('p1')?.score).toBe(1200);

    // 4. Ctrl+← で 5 秒へ戻る（補間バッファもリセット済み）
    const leftEv = new KeyboardEvent('keydown', { code: 'ArrowLeft', ctrlKey: true, cancelable: true });
    expect(app.handleReplaySeekKey(leftEv)).toBe(true);
    expect(world.elapsedSec).toBeCloseTo(5, 5);
    expect(world.players.get('p1')?.score).toBe(500);
    expect(app.guestInterpolator.sample(100)).toEqual([]);

    // 5. さらに Ctrl+← で 0 秒へ戻る（冒頭未受信の累積値と途中参加プレイヤーもパッチ）
    const leftEv2 = new KeyboardEvent('keydown', { code: 'ArrowLeft', ctrlKey: true, cancelable: true });
    expect(app.handleReplaySeekKey(leftEv2)).toBe(true);
    expect(world.elapsedSec).toBe(0);
    expect(Array.from(world.players.keys())).toEqual(['p1']);
    expect(world.players.get('p1')?.score).toBe(0);
    expect(app.scoreHud.getDisplayScore('p1')).toBe(0);
  });
});
