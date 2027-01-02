// @vitest-environment happy-dom
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorldState } from '../../../src/game-app/game/WorldState';
import { REPLAY_SEEK_STEP_MS } from '../../../src/game-app/net/ReplayPlayer';
import { ReplayRecorder } from '../../../src/game-app/net/ReplayRecorder';
import { gameAppParts } from '../../helpers/app/gameAppParts';
import { createMinimalTestWorld } from '../../helpers/world/testMapProject';

/**
 * シークで受け取るバイナリの復号・適用と、リザルト画面の描画の差し替え。
 * シーク・リプレイ・リザルトの配線（何をどの順に呼ぶか）だけを検証し、復号・適用・画面の中身は各モジュールのテストで検証する。
 */
const net = vi.hoisted(() => ({
  decodeSnapshotPacket: vi.fn(() => ({ entities: [{ id: 'snap' }] })),
  decodeRadarPositionsPacket: vi.fn(() => [{ id: 'radar' }]),
  applyInterpolatedSnapshot: vi.fn(),
  applyRadarPositions: vi.fn(),
  renderResultScreen: vi.fn(),
}));
vi.mock('../../../src/game-app/net/BinaryProtocol', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  decodeSnapshotPacket: net.decodeSnapshotPacket,
  decodeRadarPositionsPacket: net.decodeRadarPositionsPacket,
}));
vi.mock('../../../src/game-app/net/PeerSync', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  applyInterpolatedSnapshot: net.applyInterpolatedSnapshot,
  applyRadarPositions: net.applyRadarPositions,
}));
vi.mock('../../../src/game-app/app/screens/SettingsAndResultScreens', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  renderResultScreen: net.renderResultScreen,
}));

vi.resetModules();
const { GameApp } = await import('../../../src/game-app/app/GameApp');
afterAll(() => {
  vi.resetModules();
});

type Fn = ReturnType<typeof vi.fn>;
/** シーク先の状態 */
interface SeekState {
  timeMs: number;
  players: Array<{ id: string; name: string; isBot: boolean; colorIndex: number }>;
  worldSyncJson: string | null;
  snapshotData: ArrayBuffer | null;
  radarData: ArrayBuffer | null;
  matchEndJson: string | null;
}
/** リプレイ再生の代役 */
interface FakeReplayPlayer {
  seekBy: Fn;
  advance: Fn;
  isFinished: Fn;
  eventChannel: { onmessage: Fn | null };
}
/** リザルト画面へ渡す口 */
interface ResultCtx {
  replayDownload: (() => void) | null;
  clearResultAutoTimer: () => void;
  setResultAutoTimerId: (id: number) => void;
  returnGuestToLobbyScreen: () => void;
  leaveAndReturnToTitle: () => void;
  showLobbyScreen: (host: boolean) => void;
  startMatchAsHost: (cfg: unknown, bots: number, spec: boolean) => void;
  showTitleScreen: () => void;
}

/** リプレイ・デバッグ表示の検証で触る GameApp の内部 */
interface ReplayAccess {
  world: WorldState | null;
  hiddenMode: boolean;
  isReplay: boolean;
  isGuest: boolean;
  isSpectator: boolean;
  isMultiplayerHost: boolean;
  matchInProgress: boolean;
  matchSeed: number | null;
  paused: boolean;
  rafId: number | null;
  spectateTargetId: string | null;
  replayPlayer: FakeReplayPlayer | null;
  replayRecorder: unknown;
  resultAutoTimerId: number | null;
  lastRecordReplay: boolean;
  pendingReplay: { bytes: Uint8Array; fileName: string } | null;
  guestEventChannel: { onmessage: Fn | null; readyState?: string; send?: Fn } | null;
  guestStateChannel: unknown;
  botGoalOverlay: { toggle: Fn; isEnabled: Fn; render: Fn; dispose: Fn } | null;
  botGoalOverlayTimer: number;
  guestInterpolator: {
    pushSnapshot: (t: number, e: unknown[]) => void;
    sample: (t: number) => unknown[];
    clear: () => void;
  };
  noticeStack: { pushCenterNotice: (text: string, kind: string, sec: number) => void };
  hudUpdater: { resetAllSignatures: () => void };
  netBridge: { setupGuestReceivers: () => void; returnGuestToLobbyScreen: () => void };
  handleReplaySeekKey: (e: KeyboardEvent) => boolean;
  applyReplaySeek: (deltaMs: number) => void;
  syncReplaySeekPlayers: (players: SeekState['players']) => void;
  resetPlayersForInitialReplaySeek: () => void;
  formatReplaySeekNotice: (deltaMs: number, timeMs: number) => string;
  advanceReplay: (dt: number) => boolean;
  beginReplayRecording: (record: boolean, cfg: unknown, players: unknown[], guests: number) => void;
  endReplay: () => void;
  startReplay: (data: unknown) => void;
  startReplayFromFile: (file: File) => Promise<void>;
  downloadPendingReplay: () => void;
  shouldShowSpectateBanner: () => boolean;
  handleBotGoalDebugKey: (e: KeyboardEvent) => boolean;
  updateBotGoalOverlay: (focus: unknown, dt: number) => void;
  showResultScreen: () => void;
  stopGameLoop: () => void;
  clearResultAutoTimer: () => void;
  leaveAndReturnToTitle: () => void;
  showLobbyScreen: (host: boolean) => void;
  showTitleScreen: () => void;
  startMatchAsHost: (cfg: unknown, bots: number, spec: boolean, record: boolean) => Promise<void>;
}

const CFG = { mapId: 'v3_tokyo', mode: 'ffa' as const, durationSec: 120, botCount: 0, startTime: 'noon' as const };
const PLAYERS = [
  { id: 'a', name: 'A', isBot: false, colorIndex: 0 },
  { id: 'b', name: 'B', isBot: true, colorIndex: 1 },
];

const createdApps: InstanceType<typeof GameApp>[] = [];

/**
 * テスト用 GameApp を生成する。
 * @returns 内部へアクセスできる GameApp
 */
function createApp(): ReplayAccess {
  const app = new GameApp(document.getElementById('app')!);
  createdApps.push(app);
  return gameAppParts<ReplayAccess>(app);
}

/**
 * シーク先の状態を作る。
 * @param patch 上書きする項目
 * @returns シーク先の状態
 */
function seekState(patch: Partial<SeekState> = {}): SeekState {
  return {
    timeMs: 5000,
    players: PLAYERS,
    worldSyncJson: null,
    snapshotData: null,
    radarData: null,
    matchEndJson: null,
    ...patch,
  };
}

/**
 * hidden=1 のリプレイ再生中で、シークできる状態のアプリを作る。
 * @param state シーク先の状態
 * @returns アプリとリプレイ再生の代役
 */
function seekableApp(state: SeekState = seekState()) {
  const app = createApp();
  const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
  app.world = world;
  app.hiddenMode = true;
  app.isReplay = true;
  app.rafId = 1;
  const player: FakeReplayPlayer = {
    seekBy: vi.fn(() => state),
    advance: vi.fn(),
    isFinished: vi.fn(() => false),
    eventChannel: { onmessage: vi.fn() },
  };
  app.replayPlayer = player;
  return { app, world, player };
}

/**
 * Ctrl 付きのキー押下を作る。
 * @param code キーコード
 * @param init 追加の項目
 * @returns イベント
 */
function ctrlKey(code: string, init: KeyboardEventInit = {}): KeyboardEvent {
  return new KeyboardEvent('keydown', { code, ctrlKey: true, cancelable: true, ...init });
}

beforeEach(() => {
  document.body.innerHTML = '<div id="app"></div>';
  for (const f of Object.values(net)) f.mockClear();
});

afterEach(() => {
  for (const app of createdApps.splice(0)) app.dispose();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('GameApp.handleReplaySeekKey', () => {
  it.each([
    ['隠しモードでない', (a: ReplayAccess) => (a.hiddenMode = false), ctrlKey('ArrowLeft')],
    ['リプレイでない', (a: ReplayAccess) => (a.isReplay = false), ctrlKey('ArrowLeft')],
    ['再生が無い', (a: ReplayAccess) => (a.replayPlayer = null), ctrlKey('ArrowLeft')],
    ['ワールドが無い', (a: ReplayAccess) => (a.world = null), ctrlKey('ArrowLeft')],
    ['ループ停止中', (a: ReplayAccess) => (a.rafId = null), ctrlKey('ArrowLeft')],
    ['ポーズ中', (a: ReplayAccess) => (a.paused = true), ctrlKey('ArrowLeft')],
    ['Ctrl なし', () => undefined, new KeyboardEvent('keydown', { code: 'ArrowLeft', cancelable: true })],
    ['Alt 併用', () => undefined, ctrlKey('ArrowLeft', { altKey: true })],
    ['Shift 併用', () => undefined, ctrlKey('ArrowRight', { shiftKey: true })],
    ['矢印以外', () => undefined, ctrlKey('KeyA')],
  ])('%s ならシークしない', (_label, setup, ev) => {
    const { app, player } = seekableApp();
    const replayPlayer = app.replayPlayer;
    setup(app);
    expect(app.handleReplaySeekKey(ev)).toBe(false);
    expect(ev.defaultPrevented).toBe(false);
    expect(player.seekBy).not.toHaveBeenCalled();
    app.replayPlayer = replayPlayer;
  });

  it('Ctrl+← は戻し、Ctrl+→ は進め、どちらも既定動作を止める', () => {
    const { app, player } = seekableApp();
    const left = ctrlKey('ArrowLeft');
    expect(app.handleReplaySeekKey(left)).toBe(true);
    expect(left.defaultPrevented).toBe(true);
    expect(player.seekBy).toHaveBeenLastCalledWith(-REPLAY_SEEK_STEP_MS);
    const right = ctrlKey('ArrowRight');
    expect(app.handleReplaySeekKey(right)).toBe(true);
    expect(right.defaultPrevented).toBe(true);
    expect(player.seekBy).toHaveBeenLastCalledWith(REPLAY_SEEK_STEP_MS);
  });
});

describe('GameApp.applyReplaySeek', () => {
  it('ティックのイベント・ミッションを捨て、world_sync の前後で参加者をそろえ、補間・HUD を作り直して通知する', () => {
    const { app, world, player } = seekableApp(
      seekState({ worldSyncJson: '{"type":"world_sync"}', matchEndJson: '{"type":"match_end"}' }),
    );
    world.addPlayer('b', 'B', true);
    world.addPlayer('a', 'A', false);
    world.vehicleMissions.activeMissions.set('m', {} as never);
    const clearTick = vi.spyOn(world, 'clearTickEvents');
    const signatures = vi.spyOn(app.hudUpdater, 'resetAllSignatures');
    const notice = vi.spyOn(app.noticeStack, 'pushCenterNotice');
    app.guestInterpolator.pushSnapshot(10, []);
    const orderAtSync: string[][] = [];
    player.eventChannel.onmessage = vi.fn(() => orderAtSync.push([...world.players.keys()]));

    const clearInterp = vi.spyOn(app.guestInterpolator, 'clear');
    app.applyReplaySeek(REPLAY_SEEK_STEP_MS);

    expect(clearInterp).toHaveBeenCalledTimes(1);
    expect(clearTick).toHaveBeenCalled();
    expect(world.vehicleMissions.activeMissions.size).toBe(0);
    // world_sync を流す前に参加者の順序をそろえる
    expect(orderAtSync[0]).toEqual(['a', 'b']);
    expect(player.eventChannel.onmessage.mock.calls.map((c) => (c[0] as { data: string }).data)).toEqual([
      '{"type":"world_sync"}',
      '{"type":"match_end"}',
    ]);
    expect(app.guestInterpolator.sample(10)).toEqual([]);
    expect(signatures).toHaveBeenCalled();
    expect(notice).toHaveBeenCalledWith('⏩ +5s (00:05)', 'pickup', 1.2);
  });

  it('スナップショット・レーダーがあれば即座に反映して補間へ積む', () => {
    const snapshotData = new ArrayBuffer(4);
    const radarData = new ArrayBuffer(2);
    const { app, world } = seekableApp(seekState({ snapshotData, radarData }));
    world.addPlayer('a', 'A', false);
    const push = vi.spyOn(app.guestInterpolator, 'pushSnapshot');
    app.applyReplaySeek(-REPLAY_SEEK_STEP_MS);
    expect(net.decodeSnapshotPacket).toHaveBeenCalledWith(snapshotData);
    expect(net.applyInterpolatedSnapshot).toHaveBeenCalledWith(world, [{ id: 'snap' }]);
    expect(push).toHaveBeenCalledWith(expect.any(Number), [{ id: 'snap' }]);
    expect(net.decodeRadarPositionsPacket).toHaveBeenCalledWith(radarData);
    expect(net.applyRadarPositions).toHaveBeenCalledWith(world, [{ id: 'radar' }]);
  });
});

describe('GameApp.syncReplaySeekPlayers', () => {
  it('参加者が空なら何もしない', () => {
    const { app, world } = seekableApp();
    world.addPlayer('x', 'X', false);
    app.syncReplaySeekPlayers([]);
    expect([...world.players.keys()]).toEqual(['x']);
  });

  it('いない参加者はワールドから外し（戦績も）、シーク先の順序に並べ直す', () => {
    const { app, world } = seekableApp();
    world.addPlayer('gone', 'G', false);
    world.addPlayer('b', 'B', true);
    world.addPlayer('a', 'A', false);
    app.syncReplaySeekPlayers(PLAYERS);
    expect([...world.players.keys()]).toEqual(['a', 'b']);
    expect(world.rules.combatants.map((c) => c.id)).not.toContain('gone');
  });

  it('観戦対象はいれば残し、未決定・いなくなったなら先頭にする', () => {
    const { app } = seekableApp();
    app.spectateTargetId = 'b';
    app.syncReplaySeekPlayers(PLAYERS);
    expect(app.spectateTargetId).toBe('b');
    app.spectateTargetId = null;
    app.syncReplaySeekPlayers(PLAYERS);
    expect(app.spectateTargetId).toBe('a');
    app.spectateTargetId = 'gone';
    app.syncReplaySeekPlayers(PLAYERS);
    expect(app.spectateTargetId).toBe('a');
  });

  it('冒頭へ戻したら生存・戦績・各タイマーと拾い物の復活待ちを初期状態へ戻す', () => {
    const { app, world } = seekableApp();
    const p = world.addPlayer('a', 'A', false);
    p.alive = false;
    p.hp = 3;
    p.score = 9;
    world.pickups.push({ respawnTimer: 4 } as never);
    app.resetPlayersForInitialReplaySeek();
    expect(p.alive).toBe(true);
    expect(p.hp).toBe(100);
    expect(p.score).toBe(0);
    expect(world.pickups.at(-1)!.respawnTimer).toBe(0);
  });
});

describe('GameApp.formatReplaySeekNotice', () => {
  it.each([
    [-5000, 65000, '⏪ -5s (01:05)'],
    [5000, 125500, '⏩ +5s (02:05)'],
    [0, 600000, '⏩ +0s (10:00)'],
    [-5000, -3000, '⏪ -5s (00:00)'],
    [10000, 9999, '⏩ +10s (00:09)'],
  ])('移動 %s ms・時刻 %s ms は「%s」', (delta, time, expected) => {
    expect(createApp().formatReplaySeekNotice(delta, time)).toBe(expected);
  });
});

describe('GameApp のリプレイ再生・記録', () => {
  it('advanceReplay は経過秒をミリ秒で進め、ループが止まったかを返す', () => {
    const { app, player } = seekableApp();
    expect(app.advanceReplay(0.5)).toBe(false);
    expect(player.advance).toHaveBeenCalledWith(500);
    app.rafId = null;
    expect(app.advanceReplay(0.1)).toBe(true);
  });

  it.each([
    ['隠しモードでない', { hiddenMode: false }],
    ['記録 OFF', { record: false }],
    ['マルチプレイのホストでない', { isMultiplayerHost: false }],
    ['シード未決定', { matchSeed: null }],
  ])('%s なら記録しない', (_label, patch) => {
    const app = createApp();
    const opts = { hiddenMode: true, record: true, isMultiplayerHost: true, matchSeed: 5 as number | null, ...patch };
    app.hiddenMode = opts.hiddenMode;
    app.isMultiplayerHost = opts.isMultiplayerHost;
    app.matchSeed = opts.matchSeed;
    app.beginReplayRecording(opts.record, CFG, PLAYERS, 1);
    expect(app.replayRecorder).toBeNull();
  });

  it('リプレイ中でなければ終了処理でチャネルを捨てない', () => {
    const app = createApp();
    const channel = { onmessage: null };
    app.guestEventChannel = channel;
    app.isReplay = false;
    app.endReplay();
    expect(app.guestEventChannel).toBe(channel);
  });

  it('再生開始はループを止めてゲストとして受信を組み、冒頭を流す', () => {
    const app = createApp();
    app.isMultiplayerHost = true;
    const stop = vi.spyOn(app, 'stopGameLoop');
    const received: string[] = [];
    vi.spyOn(app.netBridge, 'setupGuestReceivers').mockImplementation(() => {
      app.guestEventChannel!.onmessage = vi.fn((ev: { data: string }) => received.push(JSON.parse(ev.data).type));
    });
    const rec = new ReplayRecorder('v3_tokyo');
    rec.recordEvent({ type: 'match_seed', seed: 3 });
    app.startReplay(rec.finish(new Date('2026-01-01T00:00:00.000Z')));
    expect(stop).toHaveBeenCalled();
    expect(app.isMultiplayerHost).toBe(false);
    expect(app.isGuest).toBe(true);
    expect(received).toContain('match_seed');
  });

  it('読めないファイルは案内を出して再生しない', async () => {
    const app = createApp();
    const alertSpy = vi.fn();
    vi.stubGlobal('alert', alertSpy);
    const file = { arrayBuffer: vi.fn(() => Promise.resolve(new Uint8Array([9, 9]).buffer)) } as unknown as File;
    await app.startReplayFromFile(file);
    expect(alertSpy).toHaveBeenCalledWith('リプレイファイルを読み込めませんでした');
    expect(app.isReplay).toBe(false);
  });

  it('保存は gzip としてダウンロードさせ、1 秒後に URL を解放する', () => {
    vi.useFakeTimers();
    const app = createApp();
    app.pendingReplay = { bytes: new Uint8Array([1, 2]), fileName: 'r.tctreplay' };
    let blob: Blob | null = null;
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn((b: Blob) => {
        blob = b;
        return 'blob:x';
      }),
      revokeObjectURL: vi.fn(),
    });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    app.downloadPendingReplay();
    expect(blob!.type).toBe('application/gzip');
    expect(click).toHaveBeenCalledTimes(1);
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(999);
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:x');
  });

  it.each([
    [true, false, false, true],
    [true, true, true, false],
    [true, true, false, true],
    [true, false, true, true],
    [false, true, true, false],
  ])('観戦=%s・隠しモード=%s・リプレイ=%s なら参照モードの帯を出す=%s', (spec, hidden, replay, expected) => {
    const app = createApp();
    app.isSpectator = spec;
    app.hiddenMode = hidden;
    app.isReplay = replay;
    expect(app.shouldShowSpectateBanner()).toBe(expected);
  });
});

describe('GameApp の Bot 目標表示（F4）', () => {
  /**
   * F4 を使える状態（隠しモードの観戦・試合中）のアプリを作る。
   * @returns アプリと表示の代役
   */
  function botGoalApp() {
    const app = createApp();
    app.hiddenMode = true;
    app.isSpectator = true;
    app.matchInProgress = true;
    const overlay = { toggle: vi.fn(() => true), isEnabled: vi.fn(() => true), render: vi.fn(), dispose: vi.fn() };
    app.botGoalOverlay = overlay;
    return { app, overlay };
  }
  /**
   * F4 の押下を作る。
   * @param init 追加の項目
   * @returns イベント
   */
  function f4(init: KeyboardEventInit = {}): KeyboardEvent {
    return new KeyboardEvent('keydown', { code: 'F4', cancelable: true, ...init });
  }

  it.each([
    ['F4 以外', (a: ReplayAccess) => a, new KeyboardEvent('keydown', { code: 'F5', cancelable: true })],
    ['押しっぱなし', (a: ReplayAccess) => a, f4({ repeat: true })],
    ['試合外', (a: ReplayAccess) => (a.matchInProgress = false), f4()],
    ['ポーズ中', (a: ReplayAccess) => (a.paused = true), f4()],
    ['表示が無い', (a: ReplayAccess) => (a.botGoalOverlay = null), f4()],
    ['隠しモードでない', (a: ReplayAccess) => (a.hiddenMode = false), f4()],
    ['観戦でない', (a: ReplayAccess) => (a.isSpectator = false), f4()],
  ])('%s なら切り替えない', (_label, setup, ev) => {
    const { app, overlay } = botGoalApp();
    setup(app);
    expect(app.handleBotGoalDebugKey(ev)).toBe(false);
    expect(ev.defaultPrevented).toBe(false);
    expect(overlay.toggle).not.toHaveBeenCalled();
  });

  it('切り替えると次の更新をすぐ行うようにし、状態を中央に出す', () => {
    const { app, overlay } = botGoalApp();
    const notice = vi.spyOn(app.noticeStack, 'pushCenterNotice');
    app.botGoalOverlayTimer = 0.15;
    const ev = f4();
    expect(app.handleBotGoalDebugKey(ev)).toBe(true);
    expect(ev.defaultPrevented).toBe(true);
    expect(app.botGoalOverlayTimer).toBe(0);
    expect(notice).toHaveBeenLastCalledWith('BOT GOALS: ON', 'pickup', 1.5);
    overlay.toggle.mockReturnValue(false);
    app.handleBotGoalDebugKey(f4());
    expect(notice).toHaveBeenLastCalledWith('BOT GOALS: OFF', 'pickup', 1.5);
  });

  it('0.2 秒ごとに描き直し、Bot を観戦していなければ隠す', () => {
    const { app, overlay } = botGoalApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.world = world;
    const bot = world.addPlayer('b1', 'Bot', true);
    const human = world.addPlayer('h1', 'H', false);
    app.botGoalOverlayTimer = 0.1;
    app.updateBotGoalOverlay(bot, 0.05);
    expect(overlay.render).not.toHaveBeenCalled();
    expect(app.botGoalOverlayTimer).toBeCloseTo(0.05);
    app.botGoalOverlayTimer = 0.05;
    app.updateBotGoalOverlay(bot, 0.05);
    expect(overlay.render).toHaveBeenCalledTimes(1);
    expect(overlay.render.mock.calls[0]![0]).toEqual(expect.any(Array));
    expect(app.botGoalOverlayTimer).toBeCloseTo(0.2);
    app.botGoalOverlayTimer = 0;
    app.updateBotGoalOverlay(human, 0.01);
    expect(overlay.render).toHaveBeenLastCalledWith(null);
    app.botGoalOverlayTimer = 0;
    app.isSpectator = false;
    app.updateBotGoalOverlay(bot, 0.01);
    expect(overlay.render).toHaveBeenLastCalledWith(null);
    overlay.isEnabled.mockReturnValue(false);
    app.botGoalOverlayTimer = 0;
    app.updateBotGoalOverlay(bot, 0.01);
    expect(overlay.render).toHaveBeenCalledTimes(3);
  });
});

describe('GameApp.showResultScreen の配線', () => {
  /**
   * リザルト画面を出し、描画へ渡した口を返す。
   * @param app 対象アプリ
   * @returns リザルト画面へ渡した口
   */
  function openResult(app: ReplayAccess): ResultCtx {
    app.world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.showResultScreen();
    return net.renderResultScreen.mock.calls.at(-1)![0] as ResultCtx;
  }

  it('試合を終えてループを止め、記録が無ければ保存の口を渡さない', () => {
    const app = createApp();
    app.matchInProgress = true;
    const stop = vi.spyOn(app, 'stopGameLoop');
    const ctx = openResult(app);
    expect(app.matchInProgress).toBe(false);
    expect(stop).toHaveBeenCalled();
    expect(ctx.replayDownload).toBeNull();
  });

  it('画面からの操作を本体の処理へつなぐ', () => {
    const app = createApp();
    const ctx = openResult(app);
    const clear = vi.spyOn(app, 'clearResultAutoTimer');
    ctx.clearResultAutoTimer();
    expect(clear).toHaveBeenCalledTimes(1);
    ctx.setResultAutoTimerId(17);
    expect(app.resultAutoTimerId).toBe(17);
    const lobbyBack = vi.spyOn(app.netBridge, 'returnGuestToLobbyScreen').mockImplementation(() => undefined);
    ctx.returnGuestToLobbyScreen();
    expect(lobbyBack).toHaveBeenCalledTimes(1);
    const leave = vi.spyOn(app, 'leaveAndReturnToTitle').mockImplementation(() => undefined);
    ctx.leaveAndReturnToTitle();
    expect(leave).toHaveBeenCalledTimes(1);
    const lobby = vi.spyOn(app, 'showLobbyScreen').mockImplementation(() => undefined);
    ctx.showLobbyScreen(true);
    expect(lobby).toHaveBeenCalledWith(true);
    app.lastRecordReplay = true;
    const host = vi.spyOn(app, 'startMatchAsHost').mockResolvedValue(undefined);
    ctx.startMatchAsHost(CFG, 2, false);
    expect(host).toHaveBeenCalledWith(CFG, 2, false, true);
    const title = vi.spyOn(app, 'showTitleScreen').mockImplementation(() => undefined);
    ctx.showTitleScreen();
    expect(title).toHaveBeenCalledTimes(1);
  });
});
