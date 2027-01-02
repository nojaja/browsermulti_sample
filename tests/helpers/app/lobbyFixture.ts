import { afterAll, afterEach, beforeEach, vi } from 'vitest';
import type { HostSessionEntry, LobbyScreenContext } from '../../../src/game-app/app/screens/LobbyScreens';
import type { HostLobbySettings, PlayerProfile, StorageService } from '../../../src/game-app/app/StorageService';
import type { LobbyMatchSettings } from '../../../src/game-app/net/LobbyState';
import type { ActiveRoomHandle, PeerChannelSession, PeerMessageChannel } from '../../../src/game-app/net/RoomSignaling';
import { MAPS } from '../../../src/map/MapData';

const SEL_HOST_NAME = '#inp-host-name';
const SEL_REPLAY_PLAY = '#btn-replay-play';
const SEL_RECORD = '#sel-record';
const SEL_HOST_MODE = '#sel-host-mode';
const SEL_START_MATCH = '#btn-start-match';
const SEL_MID_JOIN = '#sel-mid-join';
const SEL_MAP = '#sel-map';
const SEL_BOTS = '#sel-bots';
const SEL_COPS = '#sel-cops';
const SEL_CHAT_LOG = '#lobby-chat-log';
const SEL_PARTICIPANTS = '#lobby-participants';
const SEL_PARTICIPANTS_TITLE = '#lobby-participants-title';
const TYPE_LOBBY_PLAYERS = 'lobby_players';
const STRYKER_MARKER = 'Stryker was here';
const SEL_ROOM_INPUT = '#inp-room-id';
const SEL_JOIN_ROOM = '#btn-join-room';
const SEL_JOIN_STATUS = '#join-status';
const SEL_TOGGLE_ROOM_ID = '#btn-toggle-join-room-id';
const MSG_TAG_MIN_PLAYERS = 'Tagモードは最低2名のプレイヤーが必要です。';

const mockToDataURL = vi.fn().mockResolvedValue('data:image/png;base64,MOCKQR');
vi.mock('qrcode', () => ({
  default: {
    /**
     * QRコードDataURL生成モック
     * @param args 呼び出し引数
     * @returns モックDataURL
     */
    toDataURL: (...args: unknown[]) => mockToDataURL(...args),
  },
}));

const mockLoadMapCatalog = vi.fn().mockResolvedValue([...MAPS]);
vi.mock('../../../src/map/MapData', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/map/MapData')>();
  return {
    ...actual,
    /**
     * マップカタログ読み込みモック
     * @param args 呼び出し引数
     * @returns モックマップ一覧
     */
    loadMapCatalog: (...args: unknown[]) => mockLoadMapCatalog(...args),
  };
});

const mockListOpfsMaps = vi.fn().mockResolvedValue([]);
vi.mock('../../../src/map/storage/opfsMapStorage', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/map/storage/opfsMapStorage')>();
  return {
    ...actual,
    /**
     * OPFS保存マップ一覧取得モック
     * @param args 呼び出し引数
     * @returns モックOPFSマップ一覧
     */
    listOpfsMaps: (...args: unknown[]) => mockListOpfsMaps(...args),
  };
});

type HostRoomCallbacks = {
  onGuestJoin: (peerId: string, session: PeerChannelSession) => void;
  onGuestLeave: (peerId: string) => void;
};
type GuestRoomCallbacks = {
  onHostConnected: (stateCh: PeerMessageChannel<ArrayBuffer>, eventCh: PeerMessageChannel<string>) => void;
  onHostDisconnected: () => void;
};

const callbacks: { host: HostRoomCallbacks | null; guest: GuestRoomCallbacks | null } = { host: null, guest: null };

const mockRoomLeave = vi.fn().mockResolvedValue(undefined);
const mockKickPeer = vi.fn();
const mockCreateHostRoom = vi.fn((roomId: string, cbs: HostRoomCallbacks): ActiveRoomHandle => {
  callbacks.host = cbs;
  return { roomId, leave: mockRoomLeave, kickPeer: mockKickPeer };
});
const mockJoinGuestRoom = vi.fn((roomId: string, cbs: GuestRoomCallbacks): ActiveRoomHandle => {
  callbacks.guest = cbs;
  return { roomId, leave: mockRoomLeave };
});

vi.mock('../../../src/game-app/net/RoomSignaling', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/game-app/net/RoomSignaling')>();
  return {
    ...actual,
    /**
     * ホストルーム生成モック
     * @param roomId ルームID
     * @param cbs コールバック群
     * @returns モックルームハンドル
     */
    createHostRoom: (roomId: string, cbs: HostRoomCallbacks) => mockCreateHostRoom(roomId, cbs),
    /**
     * ゲストルーム参加モック
     * @param roomId ルームID
     * @param cbs コールバック群
     * @returns モックルームハンドル
     */
    joinGuestRoom: (roomId: string, cbs: GuestRoomCallbacks) => mockJoinGuestRoom(roomId, cbs),
  };
});

// vitest は isolate: false のため、同じワーカーで先に走った別ファイルが実モジュール版の
// LobbyScreens を読み込み済みだと上のモックが効かない。
// モジュールキャッシュを捨ててから読み込み、必ずモック版の依存に結びつける。
vi.resetModules();
const {
  buildLobbyOverlayHtml,
  readBaseSetupValues,
  readHostLobbySettings,
  renderGuestJoinScreen,
  renderLobbyInviteCard,
  renderLobbyScreen,
} = await import('../../../src/game-app/app/screens/LobbyScreens');
// このファイルで読み込んだモック版モジュールを共有キャッシュに残さず、後続ファイルへ漏らさない
afterAll(() => {
  vi.resetModules();
});

/**
 * モックデータチャネルを生成する
 * @param readyState 初期接続状態
 * @returns モックチャネル
 */
function createChannel<T>(readyState: 'open' | 'closed' = 'open'): PeerMessageChannel<T> & { sent: T[] } {
  const sent: T[] = [];
  return {
    readyState,
    binaryType: 'arraybuffer',
    onmessage: null,
    onopen: null,
    onclose: null,
    sent,
    send: vi.fn((data: T) => {
      sent.push(data);
    }),
    addEventListener: vi.fn(),
  };
}

/**
 * モックチャネルセッションを生成する
 * @param readyState 初期接続状態
 * @returns セッションとイベントチャネル
 */
function createSession(readyState: 'open' | 'closed' = 'open'): {
  session: PeerChannelSession;
  eventCh: PeerMessageChannel<string> & { sent: string[] };
} {
  const stateCh = createChannel<ArrayBuffer>(readyState);
  const eventCh = createChannel<string>(readyState);
  return { session: { stateChannel: stateCh, eventChannel: eventCh }, eventCh };
}

interface MockState {
  isMultiplayerHost: boolean;
  allowMidGameJoin: boolean;
  lobbyPanel: ReturnType<() => unknown> | null;
  onGuestLobbyConnected: (() => void) | null;
  onGuestSettingsReceived: ((s: LobbyMatchSettings) => void) | null;
  onGuestKicked: ((reason: string) => void) | null;
  hostSessions: HostSessionEntry[];
  activeRoom: ActiveRoomHandle | null;
  activeRoomId: string | null;
  activeInviteUrl: string | null;
  activeQrDataUrl: string | null;
  matchInProgress: boolean;
  isGuest: boolean;
  guestStateChannel: PeerMessageChannel<ArrayBuffer> | null;
  guestEventChannel: PeerMessageChannel<string> | null;
}

/**
 * テスト用 LobbyScreenContext を生成する
 * @param options 初期設定オプション
 * @param options.profile 初期プロフィール
 * @param options.hostSaved 保存済みホスト設定
 * @param options.hiddenMode 隠しモードフラグ
 * @param options.initialState 初期状態パッチ
 * @returns モックコンテキストと状態・スパイ群
 */
function createMockContext(options?: {
  profile?: Partial<PlayerProfile>;
  hostSaved?: HostLobbySettings | null;
  hiddenMode?: boolean;
  initialState?: Partial<MockState>;
}) {
  let profile: PlayerProfile = {
    name: 'HostUser',
    colorIndex: 2,
    lastMapId: 'shibuya',
    ...options?.profile,
  };
  let hostSaved: HostLobbySettings | null = options?.hostSaved ?? null;
  const state: MockState = {
    isMultiplayerHost: false,
    allowMidGameJoin: false,
    lobbyPanel: null,
    onGuestLobbyConnected: null,
    onGuestSettingsReceived: null,
    onGuestKicked: null,
    hostSessions: [],
    activeRoom: null,
    activeRoomId: null,
    activeInviteUrl: null,
    activeQrDataUrl: null,
    matchInProgress: false,
    isGuest: false,
    guestStateChannel: null,
    guestEventChannel: null,
    ...options?.initialState,
  };

  const storage = {
    loadProfile: vi.fn(() => ({ ...profile })),
    saveProfile: vi.fn((next: PlayerProfile) => {
      profile = { ...next };
    }),
    loadHostLobbySettings: vi.fn(() => (hostSaved ? { ...hostSaved } : null)),
    saveHostLobbySettings: vi.fn((next: HostLobbySettings) => {
      hostSaved = { ...next };
    }),
  } as unknown as StorageService;

  const showTitleScreen = vi.fn();
  const startMatchAsHost = vi.fn();
  const startReplayFromFile = vi.fn();
  const setupGuestReceivers = vi.fn();
  const handleHostGuestMessage = vi.fn();
  const handleGuestMatchDeparture = vi.fn();

  const ctx: LobbyScreenContext = {
    storage,
    hiddenMode: options?.hiddenMode,
    /**
     * オーバーレイ要素を生成してマウントする
     * @param html HTML文字列
     * @returns 生成したオーバーレイ要素
     */
    createOverlay: (html: string) => {
      const root = document.getElementById('app')!;
      root.innerHTML = '';
      const ov = document.createElement('div');
      ov.innerHTML = html;
      root.appendChild(ov);
      return ov;
    },
    /**
     * 操作説明HTMLのモックを返す
     * @returns モックHTML文字列
     */
    buildKeyControlsHelpHtml: () => '<div id="key-help">HELP</div>',
    showTitleScreen,
    startMatchAsHost,
    startReplayFromFile,
    setupGuestReceivers,
    handleHostGuestMessage,
    handleGuestMatchDeparture,
    /**
     * 現在の状態を取得する
     * @returns 状態スナップショット
     */
    getState: () => ({
      hostSessions: state.hostSessions,
      activeRoom: state.activeRoom,
      activeRoomId: state.activeRoomId,
      activeInviteUrl: state.activeInviteUrl,
      activeQrDataUrl: state.activeQrDataUrl,
      matchInProgress: state.matchInProgress,
      allowMidGameJoin: state.allowMidGameJoin,
    }),
    /**
     * 状態を部分更新する
     * @param patch 更新内容
     */
    setState: (patch) => {
      for (const [k, v] of Object.entries(patch)) {
        if (v !== undefined) {
          (state as unknown as Record<string, unknown>)[k] = v;
        }
      }
    },
  };

  return {
    ctx,
    state,
    storage,
    spies: {
      showTitleScreen,
      startMatchAsHost,
      startReplayFromFile,
      setupGuestReceivers,
      handleHostGuestMessage,
      handleGuestMatchDeparture,
    },
  };
}

/**
 * マイクロタスクを複数回進める
 */
const flushAsync = async () => {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
};

const BASE_SETTINGS: HostLobbySettings = {
  mapId: 'shibuya',
  mode: 'points',
  botCount: 2,
  timeLimitSec: 300,
  copsEnabled: true,
  targetValue: 50000,
  maxGuests: 5,
  hostSpectator: false,
  allowMidGameJoin: false,
  startTime: 'noon',
};

beforeEach(() => {
  document.body.innerHTML = '<div id="app"></div>';
  callbacks.host = null;
  callbacks.guest = null;
  vi.clearAllMocks();
  // 未消費の mockResolvedValueOnce を次のテストへ持ち越さない
  mockListOpfsMaps.mockReset().mockResolvedValue([]);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

export {
  SEL_HOST_NAME,
  SEL_REPLAY_PLAY,
  SEL_RECORD,
  SEL_HOST_MODE,
  SEL_START_MATCH,
  SEL_MID_JOIN,
  SEL_MAP,
  SEL_BOTS,
  SEL_COPS,
  SEL_CHAT_LOG,
  SEL_PARTICIPANTS,
  SEL_PARTICIPANTS_TITLE,
  TYPE_LOBBY_PLAYERS,
  STRYKER_MARKER,
  MSG_TAG_MIN_PLAYERS,
  mockToDataURL,
  mockLoadMapCatalog,
  type HostRoomCallbacks,
  callbacks,
  mockRoomLeave,
  mockKickPeer,
  mockCreateHostRoom,
  buildLobbyOverlayHtml,
  readBaseSetupValues,
  readHostLobbySettings,
  renderLobbyInviteCard,
  renderLobbyScreen,
  createSession,
  createMockContext,
  flushAsync,
  BASE_SETTINGS,
  SEL_ROOM_INPUT,
  SEL_JOIN_ROOM,
  SEL_JOIN_STATUS,
  SEL_TOGGLE_ROOM_ID,
  mockListOpfsMaps,
  type GuestRoomCallbacks,
  mockJoinGuestRoom,
  renderGuestJoinScreen,
  createChannel,
  type MockState,
};
