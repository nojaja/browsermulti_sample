import { afterAll, beforeEach, vi } from 'vitest';
import type { MatchNetContext } from '../../../src/game-app/app/MatchNetBridge';
import type { HostSessionEntry } from '../../../src/game-app/app/screens/LobbyScreens';
import type { MatchConfig } from '../../../src/game-app/game/rules/GameRules';
import { WorldState } from '../../../src/game-app/game/WorldState';
import type { ChannelReadyState, PeerMessageChannel } from '../../../src/game-app/net/RoomSignaling';
import { testMatchConfig } from '../world/testMatchConfig';

const mocks = vi.hoisted(() => ({
  packOpfsMapAsTarGz: vi.fn(),
  loadV4MapProject: vi.fn(),
  applyMatchEndPayload: vi.fn(),
  applyWorldSyncPayload: vi.fn(),
  applyVfxEventsPayload: vi.fn(),
  applyRadarPositions: vi.fn(),
}));

vi.mock('../../../src/map/storage/opfsMapStorage', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  packOpfsMapAsTarGz: mocks.packOpfsMapAsTarGz,
}));
vi.mock('../../../src/map/MapData', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadV4MapProject: mocks.loadV4MapProject,
}));
vi.mock('../../../src/game-app/net/PeerSync', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  applyMatchEndPayload: mocks.applyMatchEndPayload,
  applyWorldSyncPayload: mocks.applyWorldSyncPayload,
  applyVfxEventsPayload: mocks.applyVfxEventsPayload,
  applyRadarPositions: mocks.applyRadarPositions,
}));

// vitest は isolate: false のため、同じワーカーで先に走った別ファイルが実モジュール版の
// MatchNetBridge を読み込み済みだと上のモックが効かない。
// モジュールキャッシュを捨ててから読み込み、必ずモック版の依存に結びつける。
vi.resetModules();
const { MapWaitLobbyError, MatchNetBridge } = await import('../../../src/game-app/app/MatchNetBridge');
// このファイルで読み込んだモック版モジュールを共有キャッシュに残さず、後続ファイルへ漏らさない
afterAll(() => {
  vi.resetModules();
});

const CONFIG: MatchConfig = testMatchConfig();

const OV = {} as HTMLDivElement;

/** 送信内容を記録するモックチャネル */
interface FakeChannel<T> extends Omit<PeerMessageChannel<T>, 'readyState'> {
  readyState: ChannelReadyState;
  sent: T[];
  listeners: Array<{ type: string; handler: () => void; options: unknown }>;
}

/**
 * 送信内容を記録するモックチャネルを生成する
 * @param readyState 接続状態
 * @returns モックチャネル
 */
function channel<T>(readyState: ChannelReadyState = 'open'): FakeChannel<T> {
  const ch: FakeChannel<T> = {
    readyState,
    binaryType: 'arraybuffer',
    onopen: null,
    onclose: null,
    onmessage: null,
    sent: [],
    listeners: [],
    /**
     * 送信内容を記録する
     * @param data 送信データ
     */
    send(data: T) {
      ch.sent.push(data);
    },
    /**
     * リスナー登録を記録する
     * @param type イベント種別
     * @param handler ハンドラ
     * @param options オプション
     */
    addEventListener(type: string, handler: () => void, options?: unknown) {
      ch.listeners.push({ type, handler, options });
    },
  } as FakeChannel<T>;
  return ch;
}

/** テスト用ホストセッション */
interface FakeSession extends HostSessionEntry {
  session: { stateChannel: FakeChannel<ArrayBuffer>; eventChannel: FakeChannel<string> };
}

/**
 * テスト用ホストセッションを生成する
 * @param peerId ピア ID
 * @param opts 上書き値
 * @returns ホストセッション
 */
function hostSession(
  peerId: string,
  opts: Partial<HostSessionEntry> & { eventState?: ChannelReadyState; stateState?: ChannelReadyState } = {},
): FakeSession {
  const { eventState, stateState, ...rest } = opts;
  return {
    peerId,
    trysteroPeerId: `tr_${peerId}`,
    announcedJoin: true,
    isSpectator: false,
    ...rest,
    session: { stateChannel: channel<ArrayBuffer>(stateState), eventChannel: channel<string>(eventState) },
  };
}

/**
 * 送信済み JSON をパースする
 * @param ch チャネル
 * @returns パース済みメッセージ
 */
function sentJson(ch: FakeChannel<string>): Array<Record<string, unknown>> {
  return ch.sent.map((s) => JSON.parse(s) as Record<string, unknown>);
}

/**
 * テスト用コンテキストを生成する
 * @param overrides 上書き値
 * @returns コンテキストと各モック
 */
function makeCtx(overrides: Partial<MatchNetContext> = {}) {
  const notice = { pushCenterNotice: vi.fn(), showVehicleBanner: vi.fn(), pushChatMessage: vi.fn() };
  const pool = { spawn: vi.fn() };
  const lobbyPanel = { setParticipants: vi.fn(), addChatMessage: vi.fn() };
  const interpolator = { pushSnapshot: vi.fn() };
  const ctx = {
    storage: { loadProfile: vi.fn(() => ({ name: 'Me', colorIndex: 3 })) },
    audio: { playPlayerDeathLaugh: vi.fn(), playMissionComplete: vi.fn() },
    getWorld: vi.fn(() => null),
    getLocalPlayerId: vi.fn(() => 'p1'),
    getHostSessions: vi.fn(() => []),
    getActiveMatchConfig: vi.fn(() => CONFIG),
    getMatchInProgress: vi.fn(() => true),
    setMatchInProgress: vi.fn(),
    getActiveRoomId: vi.fn(() => 'room-1'),
    getGuestStateChannel: vi.fn(() => null),
    getGuestEventChannel: vi.fn(() => null),
    getGuestInterpolator: vi.fn(() => interpolator),
    getNoticeStack: vi.fn(() => notice),
    getFloatingPool: vi.fn(() => pool),
    getLobbyPanel: vi.fn(() => lobbyPanel),
    getLobbySettings: vi.fn(() => ({ mapId: 'shibuya' })),
    sendMatchSeed: vi.fn(),
    buildMatchPlayersPayload: vi.fn(() => [{ id: 'p1', name: 'Host', isBot: false, colorIndex: 0 }]),
    onGuestLobbyConnected: vi.fn(),
    onGuestSettingsReceived: vi.fn(),
    onGuestKicked: vi.fn(),
    setHostDistributedSeed: vi.fn(),
    startMatchAsGuest: vi.fn(() => Promise.resolve()),
    stopGameLoop: vi.fn(),
    showTitleScreen: vi.fn(),
    showGuestJoinScreen: vi.fn(),
    showResultScreen: vi.fn(),
    ...overrides,
  } as unknown as MatchNetContext;
  return { ctx, notice, pool, lobbyPanel, interpolator };
}

/**
 * ホスト 1 人のワールドを生成する
 * @returns ワールド
 */
function makeWorld(): WorldState {
  const world = new WorldState(CONFIG, { seed: 1 });
  world.addPlayer('p1', 'Host', false);
  return world;
}

/**
 * 非同期処理の完了を待つ
 */
async function flush(): Promise<void> {
  for (let i = 0; i < 5; i++) await Promise.resolve();
  await new Promise((r) => setTimeout(r, 0));
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.loadV4MapProject.mockResolvedValue(undefined);
  mocks.packOpfsMapAsTarGz.mockResolvedValue(null);
});

export {
  mocks,
  MapWaitLobbyError,
  MatchNetBridge,
  CONFIG,
  OV,
  channel,
  type FakeSession,
  hostSession,
  sentJson,
  makeCtx,
  makeWorld,
  flush,
};
