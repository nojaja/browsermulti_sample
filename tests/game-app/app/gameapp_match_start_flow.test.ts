// @vitest-environment happy-dom
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorldState } from '../../../src/game-app/game/WorldState';
import { SPAWN_ZOOM_DURATION_SEC } from '../../../src/shared/BaseCameraController';
import { gameAppParts } from '../../helpers/app/gameAppParts';
import { createMinimalTestWorld } from '../../helpers/world/testMapProject';

/**
 * マップ読み込みの差し替え。
 * 試合開始の手順（読み込み順・ロード画面の文言・待ち合わせ）だけを検証し、読み込み自体は MapData / MapSpecs のテストで検証する。
 */
const mapLoad = vi.hoisted(() => ({
  loadV3MapProject: vi.fn(),
  loadMapCatalog: vi.fn(),
  getCatalogMapHash: vi.fn(),
}));
vi.mock('../../../src/map/MapData', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadV3MapProject: mapLoad.loadV3MapProject,
}));
vi.mock('../../../src/map/MapSpecs', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadMapCatalog: mapLoad.loadMapCatalog,
  getCatalogMapHash: mapLoad.getCatalogMapHash,
}));

// isolate: false のため、先に読み込まれた実モジュール版の GameApp ではなくモック版の依存へ結びつける
vi.resetModules();
const { GameApp } = await import('../../../src/game-app/app/GameApp');
const { MapWaitLobbyError } = await import('../../../src/game-app/app/MatchNetBridge');
afterAll(() => {
  vi.resetModules();
});

const MAP_PREPARE = 'マップデータを準備しています...';
const WORLD_BUILD = 'ワールドと物理空間を構築しています...';
const SCENE_LOAD = '3D シーンとアセットを読み込んでいます...';
const ASSET_LOAD = '3D シーン・スプライト・音声を読み込んでいます...';
const SHADER_PREP = '描画シェーダを準備しています...';
const OPEN = 'open';

/** ロード画面の更新記録 */
type ProgressLog = Array<[string, number | undefined]>;

/** ロード画面の更新口 */
interface LoadingUi {
  update: (text: string, percent?: number) => void;
}

/** テストで扱うゲストセッション */
interface TestHostSession {
  peerId: string;
  guestName?: string;
  guestColorIndex?: number;
  isSpectator?: boolean;
  session: {
    eventChannel: { readyState: string; send: (data: string) => void };
    stateChannel: { onmessage: ((ev: { data: unknown }) => void) | null };
  };
}

/** 試合開始の検証で触る GameApp の内部 */
interface StartAccess {
  world: WorldState | null;
  localPlayerId: string;
  isGuest: boolean;
  isSpectator: boolean;
  isReplay: boolean;
  paused: boolean;
  matchInProgress: boolean;
  matchEndedSent: boolean;
  spectateTargetId: string | null;
  activeRoomId: string | null;
  pendingReplay: { bytes: Uint8Array; fileName: string } | null;
  pendingReplayOverlay: HTMLDivElement | null;
  lastRecordReplay: boolean;
  lobbyPanel: { addSystemMessage: (text: string) => void } | null;
  hostSessions: TestHostSession[];
  guestEventChannel: { readyState: string; send: (data: string) => void } | null;
  cameraCtrl: {
    snapTo: (x: number, y: number) => void;
    startSpawnZoom: (origin: { x: number; y: number; z: number }) => void;
  } | null;
  spriteRenderer: { assets: { ready: boolean; loadAll: () => Promise<void> } } | null;
  v3SceneReadyPromise: Promise<void>;
  audio: { stopMenuBgm: () => void; preloadNonBgmAssets: () => Promise<void> };
  netBridge: { requestMapFromHost: (id: string) => Promise<Uint8Array> };
  createMatchWorld: (cfg: unknown) => WorldState;
  initThreeScene: (w: unknown) => void;
  waitForSpriteAssetsReady: (update?: (text: string, percent?: number) => void) => Promise<void>;
  showLoadingOverlay: (msg: string, pct?: number) => LoadingUi;
  populateGuestWorldPlayers: (world: WorldState, players: unknown, guestCount: number) => void;
  loadGuestMapOrWaitInLobby: (mapId: string, onProgress?: (t: string, p?: number) => void) => Promise<boolean>;
  showGuestJoinScreen: (roomId: string, alreadyConnected?: boolean) => void;
  tryLockLandscapeOrientation: () => void;
  warmUpSceneShaders: () => void;
  clearOverlay: () => void;
  mountHud: () => void;
  startGameLoop: () => void;
  startMatchAsGuest: (
    cfg: typeof CFG,
    assignedId: string,
    guestCount: number,
    players?: Array<{ id: string; name: string; isBot: boolean; colorIndex: number }>,
    isSpectator?: boolean,
  ) => Promise<void>;
  startMatchAsHost: (
    cfg: typeof CFG,
    botCount: number,
    hostSpectator?: boolean,
    recordReplay?: boolean,
  ) => Promise<void>;
}

const CFG = { mapId: 'shibuya', mode: 'ffa' as const, durationSec: 120, botCount: 0, startTime: 'noon' as const };

const createdApps: InstanceType<typeof GameApp>[] = [];

/**
 * テスト用 GameApp を生成する。
 * @returns 内部へアクセスできる GameApp
 */
function createApp(): StartAccess {
  const app = new GameApp(document.getElementById('app')!);
  createdApps.push(app);
  return gameAppParts<StartAccess>(app);
}

/**
 * setTimeout(0) を挟む待ち合わせを 1 段進める。
 * @returns 次のタスクで解決する Promise
 */
function nextTask(): Promise<void> {
  return new Promise((r) => setTimeout(r, 0));
}

/**
 * 外から解決できる Promise を作る。
 * @returns Promise と解決関数
 */
function deferred<T = void>(): { promise: Promise<T>; resolve: (v: T) => void } {
  let resolve!: (v: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

/**
 * ロード画面の表示と更新を記録するよう差し替える。
 * @param app 対象アプリ
 * @returns 表示・更新の記録
 */
function recordLoading(app: StartAccess): ProgressLog {
  const log: ProgressLog = [];
  vi.spyOn(app, 'showLoadingOverlay').mockImplementation((msg, pct) => {
    log.push([msg, pct]);
    return { update: vi.fn((text: string, percent?: number) => log.push([text, percent])) };
  });
  return log;
}

/**
 * 3D シーン・HUD・ループの起動を差し替え、呼び出しを記録する。
 * @param app 対象アプリ
 * @param world createMatchWorld が返すワールド
 * @returns 差し替えたモック
 */
function stubScene(app: StartAccess, world: WorldState) {
  const snapTo = vi.fn();
  const startSpawnZoom = vi.fn();
  const createWorld = vi.spyOn(app, 'createMatchWorld').mockReturnValue(world);
  const initScene = vi.spyOn(app, 'initThreeScene').mockImplementation(() => {
    app.cameraCtrl = { snapTo, startSpawnZoom };
  });
  const waitAssets = vi.spyOn(app, 'waitForSpriteAssetsReady').mockResolvedValue(undefined);
  const mountHud = vi.spyOn(app, 'mountHud').mockImplementation(() => undefined);
  const loop = vi.spyOn(app, 'startGameLoop').mockImplementation(() => undefined);
  return { snapTo, startSpawnZoom, createWorld, initScene, waitAssets, mountHud, loop };
}

/**
 * ゲストセッションを作る。
 * @param peerId ピア ID
 * @param readyState イベントチャネルの状態
 * @param extra 追加の項目
 * @returns ゲストセッション
 */
function hostSession(peerId: string, readyState: string, extra: Partial<TestHostSession> = {}): TestHostSession {
  return {
    peerId,
    isSpectator: false,
    session: { eventChannel: { readyState, send: vi.fn() }, stateChannel: { onmessage: null } },
    ...extra,
  };
}

beforeEach(() => {
  document.body.innerHTML = '<div id="app"></div>';
  mapLoad.loadV3MapProject.mockReset().mockResolvedValue({});
  mapLoad.loadMapCatalog.mockReset().mockResolvedValue(undefined);
  mapLoad.getCatalogMapHash.mockReset().mockReturnValue('hash-1');
});

afterEach(() => {
  for (const app of createdApps.splice(0)) app.dispose();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('GameApp.startMatchAsGuest の手順', () => {
  it('ロード画面の文言・進捗を順に出し、状態を初期化してから HUD とループを起動する', async () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const log = recordLoading(app);
    const s = stubScene(app, world);
    const stopBgm = vi.spyOn(app.audio, 'stopMenuBgm');
    app.paused = true;
    app.matchEndedSent = true;
    app.matchInProgress = false;
    app.isReplay = false;
    app.spectateTargetId = 'stale';

    await app.startMatchAsGuest(CFG, 'g1', 1, [
      { id: 'p1', name: 'Host', isBot: false, colorIndex: 0 },
      { id: 'g1', name: 'Guest1', isBot: false, colorIndex: 1 },
    ]);

    expect(log).toEqual([
      [MAP_PREPARE, 5],
      [WORLD_BUILD, 65],
      [SCENE_LOAD, 80],
    ]);
    expect(stopBgm).toHaveBeenCalledTimes(1);
    expect(app.paused).toBe(false);
    expect(app.matchEndedSent).toBe(false);
    expect(app.matchInProgress).toBe(false);
    expect(app.spectateTargetId).toBeNull();
    expect(s.initScene).toHaveBeenCalledWith(world);
    expect(s.mountHud).toHaveBeenCalledTimes(1);
    expect(s.loop).toHaveBeenCalledTimes(1);
    const g1 = world.players.get('g1')!;
    expect(s.snapTo).toHaveBeenCalledWith(g1.x, g1.y);
    // 1 チャンク = 200m 四方のマップの中心
    const z = world.getGroundElevationAt(100, 100);
    expect(s.startSpawnZoom.mock.calls).toEqual([[{ x: 100, y: 100, z }]]);
  });

  it('各段の待ち合わせ（タスク境界・マップ読込・アセット待ち）を飛ばさない', async () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    recordLoading(app);
    const s = stubScene(app, world);
    const mapGate = deferred<boolean>();
    const loadMap = vi.spyOn(app, 'loadGuestMapOrWaitInLobby').mockReturnValue(mapGate.promise);
    const assetGate = deferred();
    s.waitAssets.mockReturnValue(assetGate.promise);

    const done = app.startMatchAsGuest(CFG, 'p1', 0, [{ id: 'p1', name: 'Host', isBot: false, colorIndex: 0 }]);
    await Promise.resolve();
    // 最初のタスク境界を待つまではマップを読みに行かない
    expect(loadMap).not.toHaveBeenCalled();
    await nextTask();
    expect(loadMap).toHaveBeenCalledWith('shibuya', expect.any(Function));
    await nextTask();
    // マップ読込が終わるまではワールドを作らない
    expect(s.createWorld).not.toHaveBeenCalled();
    mapGate.resolve(true);
    await Promise.resolve();
    await Promise.resolve();
    // 2 つめのタスク境界の前ではまだワールドを作らない
    expect(s.createWorld).not.toHaveBeenCalled();
    await nextTask();
    expect(s.createWorld).toHaveBeenCalledTimes(1);
    expect(world.players.get('p1')?.loading).toBe(true);
    // アセット待ちの間は出待ちのまま HUD を出さない
    expect(s.mountHud).not.toHaveBeenCalled();
    assetGate.resolve();
    await done;
    expect(world.players.get('p1')?.loading).toBe(false);
    expect(s.mountHud).toHaveBeenCalledTimes(1);
  });

  it('マップ待ちでロビーへ戻った場合は試合を始めない', async () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    recordLoading(app);
    const s = stubScene(app, world);
    vi.spyOn(app, 'loadGuestMapOrWaitInLobby').mockResolvedValue(false);

    await app.startMatchAsGuest(CFG, 'p1', 0);

    expect(s.createWorld).not.toHaveBeenCalled();
    expect(s.loop).not.toHaveBeenCalled();
  });

  it('観戦は先頭のプレイヤーを追い、自分の ID のプレイヤーへはカメラを向けない', async () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    recordLoading(app);
    const s = stubScene(app, world);

    await app.startMatchAsGuest(
      CFG,
      'g2',
      2,
      [
        { id: 'p7', name: 'Host', isBot: false, colorIndex: 0 },
        { id: 'g2', name: 'Guest2', isBot: false, colorIndex: 2 },
      ],
      true,
    );

    expect(app.spectateTargetId).toBe('p7');
    const first = world.players.get('p7')!;
    const self = world.players.get('g2')!;
    expect(s.snapTo).toHaveBeenCalledWith(first.x, first.y);
    expect(s.startSpawnZoom).not.toHaveBeenCalled();
    expect(first.loading).toBe(false);
    expect(self.loading).toBe(true);
  });

  it('参加者がいないワールドでは観戦対象を p1 とし、カメラは動かさない', async () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    recordLoading(app);
    const s = stubScene(app, world);
    vi.spyOn(app, 'populateGuestWorldPlayers').mockImplementation(() => undefined);

    await app.startMatchAsGuest(CFG, 'g1', 0, undefined, true);

    expect(app.spectateTargetId).toBe('p1');
    expect(s.snapTo).not.toHaveBeenCalled();
    expect(s.loop).toHaveBeenCalledTimes(1);
  });
});

describe('GameApp.populateGuestWorldPlayers', () => {
  it('参加者一覧があれば Bot 以外を出待ちにし、空なら Host とゲストを補う', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.populateGuestWorldPlayers(
      world,
      [
        { id: 'h', name: 'Hana', isBot: false, colorIndex: 3 },
        { id: 'b', name: 'Bot-1', isBot: true, colorIndex: 4 },
      ],
      5,
    );
    expect([...world.players.keys()]).toEqual(['h', 'b']);
    expect(world.players.get('h')?.loading).toBe(true);
    expect(world.players.get('b')?.loading).toBe(false);

    const fallback = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.populateGuestWorldPlayers(fallback, [], 7);
    const host = fallback.players.get('p1')!;
    expect(host.name).toBe('Host');
    expect(host.isBot).toBe(false);
    expect(host.loading).toBe(true);
    expect(fallback.players.size).toBe(8);
    for (let i = 1; i <= 7; i++) {
      const g = fallback.players.get(`guest_${i}`)!;
      expect(g.isBot).toBe(false);
      expect(g.loading).toBe(true);
    }
    expect(fallback.players.get('guest_7')?.colorIndex).toBe(1);
  });
});

describe('GameApp.startMatchAsHost の手順', () => {
  it('カタログ更新 → マップ読込（進捗は 60% に縮める）→ 状態初期化 → シーン構築の順に進める', async () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const log = recordLoading(app);
    const s = stubScene(app, world);
    const lock = vi.spyOn(app, 'tryLockLandscapeOrientation');
    const stopBgm = vi.spyOn(app.audio, 'stopMenuBgm');
    app.pendingReplay = { bytes: new Uint8Array(1), fileName: 'old.gz' };
    app.pendingReplayOverlay = document.createElement('div');
    app.spectateTargetId = 'stale';

    await app.startMatchAsHost(CFG, 1);

    expect(mapLoad.loadMapCatalog).toHaveBeenCalledWith({ refresh: true });
    expect(mapLoad.getCatalogMapHash).toHaveBeenCalledWith('shibuya');
    const [mapId, opts] = mapLoad.loadV3MapProject.mock.calls[0] as [
      string,
      { expectedHash: string; onProgress: (t: string, p?: number) => void },
    ];
    expect(mapId).toBe('shibuya');
    expect(opts.expectedHash).toBe('hash-1');
    opts.onProgress('チャンク', 50);
    opts.onProgress('仕上げ');
    expect(log).toEqual([
      [MAP_PREPARE, 5],
      [WORLD_BUILD, 65],
      [SCENE_LOAD, 80],
      ['チャンク', 30],
      ['仕上げ', undefined],
    ]);
    expect(lock).toHaveBeenCalledTimes(1);
    expect(stopBgm).toHaveBeenCalledTimes(1);
    expect(app.pendingReplay).toBeNull();
    expect(app.pendingReplayOverlay).toBeNull();
    expect(app.isSpectator).toBe(false);
    expect(app.lastRecordReplay).toBe(false);
    expect(app.spectateTargetId).toBeNull();
    expect(world.players.get('p1')?.isBot).toBe(false);
    expect([...world.players.keys()]).toEqual(['p1', 'bot_1']);
    expect(s.initScene).toHaveBeenCalledWith(world);
    const p1 = world.players.get('p1')!;
    expect(s.snapTo).toHaveBeenCalledWith(p1.x, p1.y);
    expect(s.mountHud).toHaveBeenCalledTimes(1);
  });

  it('カタログ・マップ・タスク境界・アセットの各待ち合わせを飛ばさない', async () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    recordLoading(app);
    const s = stubScene(app, world);
    const lock = vi.spyOn(app, 'tryLockLandscapeOrientation');
    const catalog = deferred();
    mapLoad.loadMapCatalog.mockReturnValue(catalog.promise);
    const map = deferred<object>();
    mapLoad.loadV3MapProject.mockReturnValue(map.promise);
    const assets = deferred();
    s.waitAssets.mockReturnValue(assets.promise);

    const done = app.startMatchAsHost(CFG, 0);
    await Promise.resolve();
    expect(mapLoad.loadMapCatalog).not.toHaveBeenCalled();
    await nextTask();
    expect(mapLoad.loadMapCatalog).toHaveBeenCalledTimes(1);
    expect(mapLoad.loadV3MapProject).not.toHaveBeenCalled();
    catalog.resolve();
    await nextTask();
    expect(mapLoad.loadV3MapProject).toHaveBeenCalledTimes(1);
    expect(lock).not.toHaveBeenCalled();
    map.resolve({});
    await Promise.resolve();
    await Promise.resolve();
    expect(lock).toHaveBeenCalledTimes(1);
    expect(s.createWorld).not.toHaveBeenCalled();
    await nextTask();
    expect(s.createWorld).toHaveBeenCalledTimes(1);
    expect(s.mountHud).not.toHaveBeenCalled();
    assets.resolve();
    await done;
    expect(s.mountHud).toHaveBeenCalledTimes(1);
  });

  it('ゲストがいると自機とゲストを出待ちにしてから開始通知を送り、名前が無ければ Guest-<ID> にする', async () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    recordLoading(app);
    const s = stubScene(app, world);
    const loadingAtScene: Record<string, boolean> = {};
    s.initScene.mockImplementation(() => {
      for (const p of world.players.values()) loadingAtScene[p.id] = p.loading;
      app.cameraCtrl = { snapTo: s.snapTo, startSpawnZoom: s.startSpawnZoom };
    });
    const g = hostSession('peer9', OPEN, { guestColorIndex: 4 });
    app.hostSessions = [g];

    await app.startMatchAsHost(CFG, 0);

    expect(loadingAtScene).toEqual({ p1: true, peer9: true });
    const guest = world.players.get('peer9')!;
    expect(guest.name).toBe('Guest-peer9');
    expect(guest.isBot).toBe(false);
    expect(guest.colorIndex).toBe(4);
    expect(guest.loading).toBe(true);
    expect(world.players.get('p1')?.loading).toBe(false);
    const sent = (g.session.eventChannel.send as ReturnType<typeof vi.fn>).mock.calls.map((c) => JSON.parse(c[0]));
    expect(sent.at(-1)).toMatchObject({ type: 'match_start', peerId: 'peer9', guestCount: 1 });

    // バイナリ以外の受信は入力として扱わない
    const apply = vi.spyOn(world, 'applyInput');
    g.session.stateChannel.onmessage!({ data: 'text' });
    expect(apply).not.toHaveBeenCalled();
  });

  it('ゲストがいない（閉じたチャネルのみ）ときは自機を出待ちにしない', async () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    recordLoading(app);
    const s = stubScene(app, world);
    let loadingAtScene: boolean | undefined;
    s.initScene.mockImplementation(() => {
      loadingAtScene = world.players.get('p1')?.loading;
      app.cameraCtrl = { snapTo: s.snapTo, startSpawnZoom: s.startSpawnZoom };
    });
    app.hostSessions = [hostSession('closed', 'closed')];

    await app.startMatchAsHost(CFG, 2);

    expect(loadingAtScene).toBe(false);
    expect([...world.players.keys()]).toEqual(['p1', 'bot_1', 'bot_2']);
  });

  it('観戦ホストで参加者がいなければ観戦対象なし・カメラも動かさない', async () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    recordLoading(app);
    const s = stubScene(app, world);

    await app.startMatchAsHost(CFG, 0, true);

    expect(app.isSpectator).toBe(true);
    expect(app.spectateTargetId).toBeNull();
    expect(world.players.size).toBe(0);
    expect(s.snapTo).not.toHaveBeenCalled();
    expect(s.loop).toHaveBeenCalledTimes(1);
  });
});

describe('GameApp のロード画面とアセット待ち', () => {
  it('showLoadingOverlay は背景を塗り、進捗を 0〜100% に丸め、進捗省略時は幅を変えない', () => {
    const app = createApp();
    const ui = app.showLoadingOverlay('はじめ', 12);
    const ov = document.querySelector<HTMLDivElement>('.screen-overlay')!;
    expect(ov.style.background).toBe('#090d16');
    const text = ov.querySelector('#loading-status-text')!;
    const bar = ov.querySelector<HTMLElement>('#loading-progress-bar')!;
    expect(text.textContent).toBe('はじめ');
    expect(bar.style.width).toBe('12%');
    ui.update('多すぎ', 150);
    expect(text.textContent).toBe('多すぎ');
    expect(bar.style.width).toBe('100%');
    ui.update('負', -5);
    expect(bar.style.width).toBe('0%');
    ui.update('途中', 42);
    ui.update('文言だけ');
    expect(text.textContent).toBe('文言だけ');
    expect(bar.style.width).toBe('42%');
  });

  it('waitForSpriteAssetsReady はスプライト描画が無ければ何もしない', async () => {
    const app = createApp();
    const log = recordLoading(app);
    const warm = vi.spyOn(app, 'warmUpSceneShaders');
    app.spriteRenderer = null;
    await app.waitForSpriteAssetsReady();
    expect(log).toEqual([]);
    expect(warm).not.toHaveBeenCalled();
  });

  it('waitForSpriteAssetsReady は未読込のアセット・シーン・音声を待ってからシェーダを温めて画面を消す', async () => {
    const app = createApp();
    const log = recordLoading(app);
    const warm = vi.spyOn(app, 'warmUpSceneShaders').mockImplementation(() => undefined);
    const clear = vi.spyOn(app, 'clearOverlay');
    const assets = deferred();
    const loadAll = vi.fn(() => assets.promise);
    app.spriteRenderer = { assets: { ready: false, loadAll } };
    const scene = deferred();
    app.v3SceneReadyPromise = scene.promise;
    vi.spyOn(app.audio, 'preloadNonBgmAssets').mockResolvedValue(undefined);

    const done = app.waitForSpriteAssetsReady();
    expect(log).toEqual([
      ['アセットを読み込んでいます。しばらくお待ちください。', 80],
      [ASSET_LOAD, 82],
    ]);
    expect(loadAll).toHaveBeenCalledTimes(1);
    assets.resolve();
    await nextTask();
    // シーンの構築が終わるまではシェーダを温めない
    expect(warm).not.toHaveBeenCalled();
    scene.resolve();
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    expect(log.at(-1)).toEqual([SHADER_PREP, 95]);
    // 描画シェーダの準備文言を出したあと、1 タスク待ってから温める
    expect(warm).not.toHaveBeenCalled();
    await done;
    expect(warm).toHaveBeenCalledTimes(1);
    expect(clear).toHaveBeenCalled();
  });

  it('waitForSpriteAssetsReady は読込済みのアセットを読み直さず、渡された進捗口へ書く', async () => {
    const app = createApp();
    const log = recordLoading(app);
    vi.spyOn(app, 'warmUpSceneShaders').mockImplementation(() => undefined);
    const loadAll = vi.fn(() => Promise.resolve());
    app.spriteRenderer = { assets: { ready: true, loadAll } };
    const own: ProgressLog = [];
    await app.waitForSpriteAssetsReady((t, p) => own.push([t, p]));
    expect(loadAll).not.toHaveBeenCalled();
    expect(log).toEqual([]);
    expect(own).toEqual([
      [ASSET_LOAD, 82],
      [SHADER_PREP, 95],
    ]);
  });
});

describe('GameSceneRuntime.prewarmFirstView', () => {
  /**
   * 開始時の視点を描ける状態のアプリを作る
   * @returns アプリと、描画・カメラの更新の記録
   */
  function createPrewarmApp() {
    const app = createApp();
    const steps: number[] = [];
    const target = app as unknown as Record<string, unknown>;
    const renderScene = vi.fn();
    Object.assign(target, {
      world: {},
      renderer: { getContext: vi.fn(() => ({})) },
      cameraCtrl: { snapTo: vi.fn() },
      spriteRenderer: { sync: vi.fn() },
      resolveFocusPlayer: vi.fn(() => ({ id: 'p1', x: 3, y: 4 })),
      startSpawnZoomFromMapCenter: vi.fn(),
      updateCameraAndSeeThrough: vi.fn((_p: unknown, _i: unknown, dt: number) => steps.push(dt)),
      updateDayCycle: vi.fn(),
      updatePostFx: vi.fn(),
      updateNightLights: vi.fn(),
      renderScene,
    });
    /** @returns 先描きの完了 */
    const run = () => (target.prewarmFirstView as () => Promise<void>).call(app);
    return { target, steps, renderScene, run };
  }

  it('ロード画面の裏で、広域表示から寄り終わる手前までを描く（寄りは終わらせない）', async () => {
    const { target, steps, renderScene, run } = createPrewarmApp();
    await run();
    expect((target.cameraCtrl as { snapTo: unknown }).snapTo).toHaveBeenCalledWith(3, 4);
    expect(target.startSpawnZoomFromMapCenter).toHaveBeenCalledTimes(1);
    expect(renderScene).toHaveBeenCalledTimes(steps.length);
    const total = steps.reduce((sum, dt) => sum + dt, 0);
    expect(total).toBeGreaterThan(SPAWN_ZOOM_DURATION_SEC * 0.9);
    expect(total).toBeLessThan(SPAWN_ZOOM_DURATION_SEC);
  });

  it('描いている途中で試合が破棄されたら、残りは描かない', async () => {
    const { target, renderScene, run } = createPrewarmApp();
    renderScene.mockImplementationOnce(() => {
      target.world = null;
    });
    await run();
    expect(renderScene).toHaveBeenCalledTimes(1);
  });

  it('観戦では寄らずに描き、自機がいなければ何もしない', async () => {
    const { target, renderScene, run } = createPrewarmApp();
    target.isSpectator = true;
    await run();
    expect(target.startSpawnZoomFromMapCenter).not.toHaveBeenCalled();
    renderScene.mockClear();
    target.resolveFocusPlayer = vi.fn();
    await run();
    expect(renderScene).not.toHaveBeenCalled();
  });
});

describe('GameApp.loadGuestMapOrWaitInLobby', () => {
  it('カタログを更新してからマップを読み、404 はホストへ依頼して進捗を出す', async () => {
    const app = createApp();
    const catalog = deferred();
    mapLoad.loadMapCatalog.mockReturnValue(catalog.promise);
    const bytes = new Uint8Array([1, 2]);
    const request = vi.spyOn(app.netBridge, 'requestMapFromHost').mockResolvedValue(bytes);
    const log: ProgressLog = [];
    const done = app.loadGuestMapOrWaitInLobby('custom', (t, p) => log.push([t, p]));
    await Promise.resolve();
    expect(mapLoad.loadMapCatalog).toHaveBeenCalledWith({ refresh: true });
    expect(mapLoad.loadV3MapProject).not.toHaveBeenCalled();
    catalog.resolve();
    expect(await done).toBe(true);
    const [mapId, opts] = mapLoad.loadV3MapProject.mock.calls[0] as [
      string,
      {
        expectedHash: string;
        onNotFound: (id: string) => Promise<Uint8Array>;
        onProgress: (t: string, p?: number) => void;
      },
    ];
    expect(mapId).toBe('custom');
    expect(opts.expectedHash).toBe('hash-1');
    expect(await opts.onNotFound('custom')).toBe(bytes);
    expect(request).toHaveBeenCalledWith('custom');
    opts.onProgress('展開', 100);
    opts.onProgress('完了');
    expect(log).toEqual([
      ['ホストからマップデータを受信しています...', 25],
      ['展開', 60],
      ['完了', undefined],
    ]);
  });

  it('マップ読込を待ってから true を返す（読込失敗はそのまま投げる）', async () => {
    const app = createApp();
    mapLoad.loadV3MapProject.mockRejectedValue(new Error('broken'));
    await expect(app.loadGuestMapOrWaitInLobby('x')).rejects.toThrow('broken');
  });

  it('試合中のためマップを配れないと言われたら退出を伝えてロビーで待つ', async () => {
    const app = createApp();
    mapLoad.loadV3MapProject.mockRejectedValue(new MapWaitLobbyError('custom', 'in_match'));
    const send = vi.fn();
    app.guestEventChannel = { readyState: OPEN, send };
    app.activeRoomId = 'ROOM1';
    const addSystemMessage = vi.fn();
    const join = vi.spyOn(app, 'showGuestJoinScreen').mockImplementation(() => {
      app.lobbyPanel = { addSystemMessage };
    });

    expect(await app.loadGuestMapOrWaitInLobby('custom')).toBe(false);

    expect(send).toHaveBeenCalledWith(JSON.stringify({ type: 'guest_left_game' }));
    expect(join).toHaveBeenCalledWith('ROOM1', true);
    expect(addSystemMessage).toHaveBeenCalledWith(
      'ホストは現在試合中です。カスタムマップの配布は試合開始前のみ可能なため、終了までロビーで待機してください。',
    );
  });

  it('チャネルが閉じていれば退出を送らず、ルーム ID が無ければ空で参加画面を開く', async () => {
    const app = createApp();
    mapLoad.loadV3MapProject.mockRejectedValue(new MapWaitLobbyError('custom', 'in_match'));
    const send = vi.fn();
    app.guestEventChannel = { readyState: 'closed', send };
    app.activeRoomId = null;
    const join = vi.spyOn(app, 'showGuestJoinScreen').mockImplementation(() => undefined);

    expect(await app.loadGuestMapOrWaitInLobby('custom')).toBe(false);

    expect(send).not.toHaveBeenCalled();
    expect(join).toHaveBeenCalledWith('', true);
  });
});
