// @vitest-environment jsdom
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { HostSessionEntry, LobbyScreenContext } from '../../../src/game-app/app/screens/LobbyScreens';
import type { HostLobbySettings, PlayerProfile, StorageService } from '../../../src/game-app/app/StorageService';
import { PLAYER_COLORS } from '../../../src/game-app/game/constants';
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

let lastHostCallbacks: HostRoomCallbacks | null = null;
let lastGuestCallbacks: GuestRoomCallbacks | null = null;
const mockRoomLeave = vi.fn().mockResolvedValue(undefined);
const mockKickPeer = vi.fn();
const mockCreateHostRoom = vi.fn((roomId: string, cbs: HostRoomCallbacks): ActiveRoomHandle => {
  lastHostCallbacks = cbs;
  return { roomId, leave: mockRoomLeave, kickPeer: mockKickPeer };
});
const mockJoinGuestRoom = vi.fn((roomId: string, cbs: GuestRoomCallbacks): ActiveRoomHandle => {
  lastGuestCallbacks = cbs;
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

describe('LobbyScreens', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
    lastHostCallbacks = null;
    lastGuestCallbacks = null;
    vi.clearAllMocks();
    // 未消費の mockResolvedValueOnce を次のテストへ持ち越さない
    mockListOpfsMaps.mockReset().mockResolvedValue([]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  describe('buildLobbyOverlayHtml と設定読み取り', () => {
    it('ソロ画面とホスト画面でタイトル・専用フィールド・戻るボタン文言・隠しモードUIを切り替える', () => {
      const soloOv = document.createElement('div');
      soloOv.innerHTML = buildLobbyOverlayHtml(false, BASE_SETTINGS, 'SoloPlayer', '<div id="h"></div>');
      expect(soloOv.querySelector('h2')?.textContent).toBe('🚗 マッチ設定（1人 / Bot戦）');
      expect(soloOv.querySelector(SEL_HOST_NAME)).toBeNull();
      expect(soloOv.querySelector('#sel-max-guests')).toBeNull();
      expect(soloOv.querySelector('#host-lobby-panel')).toBeNull();
      expect(soloOv.querySelector('#invite-area')).toBeNull();
      expect(soloOv.querySelector(SEL_REPLAY_PLAY)).toBeNull();
      expect(soloOv.querySelector('#btn-back')?.textContent).toBe('← 戻る');
      expect(soloOv.innerHTML).not.toContain(STRYKER_MARKER);

      const soloHiddenOv = document.createElement('div');
      soloHiddenOv.innerHTML = buildLobbyOverlayHtml(false, BASE_SETTINGS, 'SoloPlayer', '', true);
      expect(soloHiddenOv.querySelector(SEL_REPLAY_PLAY)?.textContent).toBe('🎞 リプレイ再生');
      expect(soloHiddenOv.querySelector(SEL_RECORD)).toBeNull();

      const hostPlainHtml = buildLobbyOverlayHtml(true, BASE_SETTINGS, 'HostName', '', false);
      expect(hostPlainHtml).not.toContain(STRYKER_MARKER);

      const hostOv = document.createElement('div');
      hostOv.innerHTML = buildLobbyOverlayHtml(true, BASE_SETTINGS, 'HostName', '', true);
      expect(hostOv.querySelector('h2')?.textContent).toBe('📡 ホストロビー設定');
      expect((hostOv.querySelector(SEL_HOST_NAME) as HTMLInputElement).value).toBe('HostName');
      expect(hostOv.querySelector('#sel-max-guests')).not.toBeNull();
      expect(hostOv.querySelector(SEL_HOST_MODE)).not.toBeNull();
      expect(hostOv.querySelector(SEL_MID_JOIN)).not.toBeNull();
      expect(hostOv.querySelector(SEL_RECORD)).not.toBeNull();
      expect(hostOv.querySelector('#host-lobby-panel')).not.toBeNull();
      expect(hostOv.querySelector('#invite-output')).not.toBeNull();
      expect(hostOv.querySelector(SEL_REPLAY_PLAY)).toBeNull();
      expect(hostOv.querySelector('#btn-back')?.textContent).toBe('🚪 ルームを解散');
    });

    it.each([
      {
        patch: {
          mapId: MAPS[1].id,
          mode: 'frag' as const,
          botCount: 0,
          timeLimitSec: 180,
          copsEnabled: false,
          hostSpectator: true,
          allowMidGameJoin: true,
        },
        expected: { mapId: MAPS[1].id, mode: 'frag', bots: '0', time: '180', cops: '0', hostMode: '1', midJoin: '1' },
      },
      {
        patch: {
          mapId: MAPS[0].id,
          mode: 'tag' as const,
          botCount: 3,
          timeLimitSec: 600,
          copsEnabled: true,
          hostSpectator: false,
          allowMidGameJoin: false,
        },
        expected: { mapId: MAPS[0].id, mode: 'tag', bots: '3', time: '600', cops: '1', hostMode: '0', midJoin: '0' },
      },
      {
        patch: {
          mapId: MAPS[0].id,
          mode: 'points' as const,
          botCount: 5,
          timeLimitSec: 0,
          copsEnabled: true,
          hostSpectator: false,
          allowMidGameJoin: false,
        },
        expected: { mapId: MAPS[0].id, mode: 'points', bots: '5', time: '0', cops: '1', hostMode: '0', midJoin: '0' },
      },
      {
        patch: {
          mapId: MAPS[0].id,
          mode: 'points' as const,
          botCount: 2,
          timeLimitSec: 300,
          copsEnabled: true,
          hostSpectator: false,
          allowMidGameJoin: false,
        },
        expected: { mapId: MAPS[0].id, mode: 'points', bots: '2', time: '300', cops: '1', hostMode: '0', midJoin: '0' },
      },
    ])('初期設定値 $expected が select 要素に反映される', ({ patch, expected }) => {
      const ov = document.createElement('div');
      ov.innerHTML = buildLobbyOverlayHtml(true, { ...BASE_SETTINGS, ...patch }, 'Host', '');
      expect((ov.querySelector(SEL_MAP) as HTMLSelectElement).value).toBe(expected.mapId);
      expect((ov.querySelector('#sel-mode') as HTMLSelectElement).value).toBe(expected.mode);
      expect((ov.querySelector(SEL_BOTS) as HTMLSelectElement).value).toBe(expected.bots);
      expect((ov.querySelector('#sel-time') as HTMLSelectElement).value).toBe(expected.time);
      expect((ov.querySelector(SEL_COPS) as HTMLSelectElement).value).toBe(expected.cops);
      expect((ov.querySelector(SEL_HOST_MODE) as HTMLSelectElement).value).toBe(expected.hostMode);
      expect((ov.querySelector(SEL_MID_JOIN) as HTMLSelectElement).value).toBe(expected.midJoin);
      expect(ov.querySelectorAll('#sel-mode option[selected]')).toHaveLength(1);
      expect(ov.querySelectorAll('#sel-bots option[selected]')).toHaveLength(1);
      expect(ov.querySelectorAll('#sel-time option[selected]')).toHaveLength(1);
      expect(ov.querySelectorAll('#sel-host-mode option[selected]')).toHaveLength(1);
      expect(ov.querySelectorAll('#sel-mid-join option[selected]')).toHaveLength(1);
    });

    it('readBaseSetupValues と readHostLobbySettings が全設定値と mapName を読み取り allowMidGameJoin を反映する', () => {
      const ov = document.createElement('div');
      ov.innerHTML = buildLobbyOverlayHtml(
        true,
        { ...BASE_SETTINGS, mapId: MAPS[1].id, hostSpectator: true, allowMidGameJoin: true, maxGuests: 3 },
        'Host',
        '',
      );
      const setState = vi.fn();
      const base = readBaseSetupValues(ov);
      expect(base.mapId).toBe(MAPS[1].id);
      expect(base.copsEnabled).toBe(true);

      const hostSettings = readHostLobbySettings(ov, { setState });
      expect(hostSettings.mapName).toBe(MAPS[1].name);
      expect(hostSettings.maxGuests).toBe(3);
      expect(hostSettings.hostSpectator).toBe(true);
      expect(hostSettings.allowMidGameJoin).toBe(true);
      expect(setState).toHaveBeenCalledWith({ allowMidGameJoin: true });

      (ov.querySelector(SEL_COPS) as HTMLSelectElement).value = '0';
      (ov.querySelector(SEL_HOST_MODE) as HTMLSelectElement).value = '0';
      (ov.querySelector(SEL_MID_JOIN) as HTMLSelectElement).value = '0';
      const falseSettings = readHostLobbySettings(ov, { setState });
      expect(falseSettings.copsEnabled).toBe(false);
      expect(falseSettings.hostSpectator).toBe(false);
      expect(falseSettings.allowMidGameJoin).toBe(false);
      expect(setState).toHaveBeenLastCalledWith({ allowMidGameJoin: false });

      const selMap = ov.querySelector(SEL_MAP) as HTMLSelectElement;
      const opt = document.createElement('option');
      opt.value = 'unknown_map';
      opt.textContent = 'Unknown';
      selMap.appendChild(opt);
      selMap.value = 'unknown_map';
      expect(readHostLobbySettings(ov, { setState }).mapName).toBe('unknown_map');
    });

    it('renderLobbyInviteCard のトグルボタン文言が切り替わる', () => {
      const out = document.createElement('div');
      renderLobbyInviteCard(out, 'ABC123', 'https://example.com/#room=ABC123', 'data:image/png;base64,X');
      const toggleRoomBtn = out.querySelector('#btn-toggle-room-id') as HTMLButtonElement;
      const toggleQrBtn = out.querySelector('#btn-toggle-qr') as HTMLButtonElement;

      expect(toggleRoomBtn.textContent).toBe('👁️ 表示');
      toggleRoomBtn.click();
      expect(toggleRoomBtn.textContent).toBe('🙈 非表示');
      toggleRoomBtn.click();
      expect(toggleRoomBtn.textContent).toBe('👁️ 表示');

      expect(toggleQrBtn.textContent).toBe('📱 QRコード');
      toggleQrBtn.click();
      expect(toggleQrBtn.textContent).toBe('🙈 QRを隠す');
      toggleQrBtn.click();
      expect(toggleQrBtn.textContent).toBe('📱 QRコード');
    });
  });

  describe('renderLobbyScreen (ソロ & ホスト)', () => {
    it('ソロ設定画面でマップカタログ更新・リプレイ選択・Tag人数不足アラート・正常開始・戻るを処理する', async () => {
      const alertSpy = vi.fn();
      vi.stubGlobal('alert', alertSpy);
      const { ctx, state, storage, spies } = createMockContext({
        hiddenMode: true,
        initialState: { activeRoom: { roomId: 'PREV01', leave: mockRoomLeave } },
      });

      renderLobbyScreen(ctx, false);
      expect(state.isMultiplayerHost).toBe(false);
      expect(storage.loadHostLobbySettings).not.toHaveBeenCalled();
      expect(document.querySelector('#key-help')).not.toBeNull();
      await flushAsync();
      expect(mockLoadMapCatalog).toHaveBeenCalled();
      expect((document.querySelector(SEL_MAP) as HTMLSelectElement).innerHTML).not.toContain(STRYKER_MARKER);

      // リプレイ再生ボタン
      const clickSpy = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {});
      const origCreateElement = document.createElement.bind(document);
      let fileInput: HTMLInputElement | null = null;
      vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
        const el = origCreateElement(tag);
        if (tag === 'input') fileInput = el as HTMLInputElement;
        return el;
      });
      (document.querySelector(SEL_REPLAY_PLAY) as HTMLButtonElement).click();
      expect(clickSpy).toHaveBeenCalled();
      expect(fileInput!.type).toBe('file');
      expect(fileInput!.accept).toBe('.tctreplay');
      const file = new File(['data'], 'test.tctreplay');
      Object.defineProperty(fileInput!, 'files', { value: [file] });
      fileInput!.dispatchEvent(new Event('change'));
      expect(spies.startReplayFromFile).toHaveBeenCalledWith(file);

      // 戻るボタン（ホスト時は hostSessions をクリア、ソロ時も同様）
      expect(document.getElementById('app')!.innerHTML.toLowerCase()).not.toContain('stryker');

      // Tag モードで 0体ソロだとアラート
      (document.querySelector('#sel-mode') as HTMLSelectElement).value = 'tag';
      (document.querySelector(SEL_BOTS) as HTMLSelectElement).value = '0';
      (document.querySelector(SEL_START_MATCH) as HTMLButtonElement).click();
      expect(alertSpy).toHaveBeenCalledWith(MSG_TAG_MIN_PLAYERS);
      expect(spies.startMatchAsHost).not.toHaveBeenCalled();

      // Points モードで 0体ソロなら開始できる
      (document.querySelector('#sel-mode') as HTMLSelectElement).value = 'points';
      (document.querySelector(SEL_START_MATCH) as HTMLButtonElement).click();
      expect(spies.startMatchAsHost).toHaveBeenCalledTimes(1);

      // 正常開始（Tag 2体）
      (document.querySelector('#sel-mode') as HTMLSelectElement).value = 'tag';
      (document.querySelector(SEL_BOTS) as HTMLSelectElement).value = '2';
      (document.querySelector('#sel-start-time') as HTMLSelectElement).value = 'morning';
      (document.querySelector(SEL_START_MATCH) as HTMLButtonElement).click();
      expect(storage.saveProfile).toHaveBeenCalled();
      expect(storage.saveHostLobbySettings).not.toHaveBeenCalled();
      expect(spies.startMatchAsHost).toHaveBeenLastCalledWith(
        expect.objectContaining({
          mode: 'tag',
          mapId: 'shibuya',
          copsEnabled: true,
          maxWantedLevel: 4,
          startTime: 'morning',
        }),
        2,
        false,
        false,
      );

      // 戻るボタン
      (document.querySelector('#btn-back') as HTMLButtonElement).click();
      expect(mockRoomLeave).toHaveBeenCalled();
      expect(state.activeRoom).toBeNull();
      expect(spies.showTitleScreen).toHaveBeenCalled();
    });

    it('ホスト設定画面で新規ルーム開設・ゲスト参加/離脱/満員拒否/キック/チャット/名前変更/設定同期/開始を処理する', async () => {
      const alertSpy = vi.fn();
      vi.stubGlobal('alert', alertSpy);
      let resolvePrevLeave!: () => void;
      const prevLeave = vi.fn(
        () =>
          new Promise<void>((r) => {
            resolvePrevLeave = r;
          }),
      );
      const staleSession = createSession('open');
      const { ctx, state, storage, spies } = createMockContext({
        hiddenMode: true,
        hostSaved: { ...BASE_SETTINGS, maxGuests: 1 },
        initialState: {
          activeRoom: { roomId: 'PREV02', leave: prevLeave },
          hostSessions: [
            {
              peerId: 'stale',
              trysteroPeerId: 'ts',
              session: staleSession.session,
              announcedJoin: false,
              isSpectator: false,
            },
          ],
        },
      });

      renderLobbyScreen(ctx, true);
      expect(state.isMultiplayerHost).toBe(true);
      expect(state.lobbyPanel).not.toBeNull();
      expect(document.querySelector(SEL_PARTICIPANTS_TITLE)?.textContent).toContain('2名');
      // prevLeave 解決前は activeRoom クリア・createHostRoom 呼び出しを待機する
      await Promise.resolve();
      expect(prevLeave).toHaveBeenCalled();
      expect(state.activeRoom).not.toBeNull();
      expect(mockCreateHostRoom).not.toHaveBeenCalled();
      let activeRoomWhenCreateCalled: unknown = 'UNSET';
      mockCreateHostRoom.mockImplementationOnce((roomId: string, cbs: HostRoomCallbacks): ActiveRoomHandle => {
        activeRoomWhenCreateCalled = state.activeRoom;
        lastHostCallbacks = cbs;
        return { roomId, leave: mockRoomLeave, kickPeer: mockKickPeer };
      });
      resolvePrevLeave();
      await flushAsync();

      expect(activeRoomWhenCreateCalled).toBeNull();
      expect(state.hostSessions).toHaveLength(0);
      expect(mockToDataURL).toHaveBeenCalledWith(expect.stringContaining('#room='), { width: 140, margin: 1 });
      expect(mockCreateHostRoom).toHaveBeenCalled();
      expect(state.activeRoomId).toHaveLength(6);
      expect(document.querySelector('#inp-room-id-out')).not.toBeNull();
      expect(document.querySelector(SEL_PARTICIPANTS_TITLE)?.textContent).toContain('1名');
      expect(document.querySelector(SEL_PARTICIPANTS)?.textContent).toContain('HostUser');
      expect(document.querySelector(SEL_PARTICIPANTS)?.textContent).not.toContain('(参照)');

      // ゲスト1参加（通常）
      const g1 = createSession('open');
      lastHostCallbacks!.onGuestJoin('tr-1', g1.session);
      expect(state.hostSessions).toHaveLength(1);
      expect(state.hostSessions[0].announcedJoin).toBe(false);
      expect(g1.eventCh.sent.some((m) => JSON.parse(m).type === 'lobby_settings')).toBe(true);
      const playersMsg = g1.eventCh.sent.map((m) => JSON.parse(m)).find((m) => m.type === TYPE_LOBBY_PLAYERS);
      expect(playersMsg.players).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id: 'p1', role: 'host' }),
          expect.objectContaining({ id: 'guest_2', name: 'Guest-guest_2', role: 'guest' }),
        ]),
      );
      expect(document.querySelector(SEL_PARTICIPANTS_TITLE)?.textContent).toContain('2名');

      // closed セッションが混ざっていても送信・一覧に含まれない
      const gClosed = createSession('closed');
      state.hostSessions.push({
        peerId: 'guest_closed',
        trysteroPeerId: 'tr-c',
        session: gClosed.session,
        announcedJoin: false,
        isSpectator: true,
      });

      // ゲストメッセージ受信
      g1.eventCh.onmessage?.({ data: '{"type":"guest_profile","name":"G1"}' });
      expect(spies.handleHostGuestMessage).toHaveBeenCalled();

      // ゲスト2参加（満員で拒否：open / closed 両方）
      const g2 = createSession('open');
      lastHostCallbacks!.onGuestJoin('tr-2', g2.session);
      expect(state.hostSessions).toHaveLength(2);
      expect(g2.eventCh.sent.some((m) => JSON.parse(m).type === 'room_full')).toBe(true);
      expect(mockKickPeer).toHaveBeenCalledWith('tr-2');

      const g2Closed = createSession('closed');
      lastHostCallbacks!.onGuestJoin('tr-2c', g2Closed.session);
      expect(g2Closed.eventCh.sent).toHaveLength(0);
      expect(mockKickPeer).toHaveBeenCalledWith('tr-2c');

      // 途中参加モードでゲスト3参加（観戦扱い）
      state.matchInProgress = true;
      state.allowMidGameJoin = false;
      const g3 = createSession('open');
      lastHostCallbacks!.onGuestJoin('tr-3', g3.session);
      expect(state.hostSessions).toHaveLength(3);
      expect(state.hostSessions[2].isSpectator).toBe(true);
      expect(g3.eventCh.sent.some((m) => JSON.parse(m).type === 'lobby_settings')).toBe(false);
      expect(document.querySelector(SEL_PARTICIPANTS)?.textContent).not.toContain('Guest-guest_closed');

      // チャット送信
      const chatInput = document.querySelector('#lobby-chat-input') as HTMLInputElement;
      chatInput.value = 'Hello';
      (document.querySelector('#lobby-chat-send') as HTMLButtonElement).click();
      expect(
        g1.eventCh.sent.some((m) => {
          const parsed = JSON.parse(m);
          return (
            parsed.type === 'lobby_chat' &&
            parsed.senderId === 'p1' &&
            parsed.text === 'Hello' &&
            parsed.colorHex === PLAYER_COLORS[2 % PLAYER_COLORS.length]
          );
        }),
      ).toBe(true);
      expect(gClosed.eventCh.sent).toHaveLength(0);

      // ホスト名変更（空文字→戻す、同名→無視、17文字以上→16文字切り詰め、新名→保存とシステムメッセージ＆参加者同期配信）
      const hostNameInp = document.querySelector(SEL_HOST_NAME) as HTMLInputElement;
      hostNameInp.value = '   ';
      hostNameInp.dispatchEvent(new Event('blur'));
      expect(hostNameInp.value).toBe('HostUser');
      hostNameInp.dispatchEvent(new Event('blur'));
      expect(storage.saveProfile).not.toHaveBeenCalled();

      hostNameInp.value = '  ABCDEFGHIJKLMNOPQ  ';
      hostNameInp.dispatchEvent(new Event('blur'));
      expect(storage.saveProfile).toHaveBeenCalledWith(expect.objectContaining({ name: 'ABCDEFGHIJKLMNOP' }));

      hostNameInp.value = '  NewHost  ';
      const hostBlurSpy = vi.spyOn(hostNameInp, 'blur');
      hostNameInp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
      expect(hostBlurSpy).not.toHaveBeenCalled();
      const enterEv = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
      hostNameInp.dispatchEvent(enterEv);
      expect(enterEv.defaultPrevented).toBe(true);
      expect(hostBlurSpy).toHaveBeenCalled();
      const playersBeforeRename = g1.eventCh.sent.filter((m) => JSON.parse(m).type === TYPE_LOBBY_PLAYERS).length;
      hostNameInp.dispatchEvent(new Event('blur'));
      expect(storage.saveProfile).toHaveBeenCalledWith(expect.objectContaining({ name: 'NewHost' }));
      expect(g1.eventCh.sent.filter((m) => JSON.parse(m).type === TYPE_LOBBY_PLAYERS).length).toBeGreaterThan(
        playersBeforeRename,
      );
      expect(document.querySelector(SEL_CHAT_LOG)?.textContent).toContain('NewHost');
      const renameSys = g1.eventCh.sent.map((m) => JSON.parse(m)).find((m) => m.type === 'lobby_chat' && m.isSystem);
      expect(renameSys).toMatchObject({
        senderId: 'system',
        senderName: 'システム',
        colorHex: '#22c55e',
        isSystem: true,
      });

      // #sel-map 変更では lobby_players は送らず lobby_settings のみ送る
      const beforePlayersCount = g1.eventCh.sent.filter((m) => JSON.parse(m).type === TYPE_LOBBY_PLAYERS).length;
      const beforeSettingsCount = g1.eventCh.sent.filter((m) => JSON.parse(m).type === 'lobby_settings').length;
      (document.querySelector(SEL_MAP) as HTMLSelectElement).dispatchEvent(new Event('change'));
      expect(g1.eventCh.sent.filter((m) => JSON.parse(m).type === TYPE_LOBBY_PLAYERS)).toHaveLength(beforePlayersCount);
      expect(g1.eventCh.sent.filter((m) => JSON.parse(m).type === 'lobby_settings').length).toBeGreaterThan(
        beforeSettingsCount,
      );
      expect(gClosed.eventCh.sent).toHaveLength(0);

      // ホスト観戦モード変更で参加者一覧と設定を同期
      const hostModeSel = document.querySelector(SEL_HOST_MODE) as HTMLSelectElement;
      hostModeSel.value = '1';
      hostModeSel.dispatchEvent(new Event('change'));
      expect(document.querySelector(SEL_PARTICIPANTS)?.textContent).toContain('NewHost (参照)');
      expect(storage.saveHostLobbySettings).toHaveBeenCalled();
      const latestSettings = g1.eventCh.sent
        .map((m) => JSON.parse(m))
        .filter((m) => m.type === 'lobby_settings')
        .pop();
      expect(latestSettings.settings.hostSpectator).toBe(true);

      // ゲスト1をキック（オープン＆closed 両方）
      const kickBtn = document.querySelector('[data-kick-id="guest_2"]') as HTMLButtonElement;
      const beforeKickPlayers = g3.eventCh.sent.filter((m) => JSON.parse(m).type === TYPE_LOBBY_PLAYERS).length;
      kickBtn.click();
      const kickedMsg = g1.eventCh.sent.map((m) => JSON.parse(m)).find((m) => m.type === 'kicked');
      expect(kickedMsg.reason).toBe('ホストによりキックされました。');
      expect(mockKickPeer).toHaveBeenCalledWith('tr-1');
      expect(g3.eventCh.sent.filter((m) => JSON.parse(m).type === TYPE_LOBBY_PLAYERS).length).toBeGreaterThan(
        beforeKickPlayers,
      );

      // 観戦ゲストのみ残っている状態なら通常ゲストが1名参加できる（!hs.isSpectator フィルタ確認）
      state.matchInProgress = false;
      const g4 = createSession('open');
      lastHostCallbacks!.onGuestJoin('tr-4', g4.session);
      expect(g4.eventCh.sent.some((m) => JSON.parse(m).type === 'lobby_settings')).toBe(true);

      // ゲスト4の readyState が closed でもキック時に send されない・guestName があれば名前が使われる
      const g4Entry = state.hostSessions.find((hs) => hs.trysteroPeerId === 'tr-4')!;
      g4Entry.guestName = 'NamedGuest';
      Object.defineProperty(g4Entry.session.eventChannel, 'readyState', { value: 'closed', configurable: true });
      const kickG4Btn = document.querySelector(`[data-kick-id="${g4Entry.peerId}"]`) as HTMLButtonElement;
      kickG4Btn.click();
      expect(document.querySelector(SEL_CHAT_LOG)?.textContent).toContain(
        'NamedGuest がホストによりキックされました。',
      );
      expect(g4.eventCh.sent.some((m) => JSON.parse(m).type === 'kicked')).toBe(false);

      // 存在しないピア退出は無視、announcedJoin=false の退出はメッセージなし、announcedJoin=true は退出メッセージあり＆参加者一覧更新
      lastHostCallbacks!.onGuestLeave('non-existent');
      const logBeforeLeave = document.querySelector(SEL_CHAT_LOG)?.textContent;
      lastHostCallbacks!.onGuestLeave('tr-c');
      expect(document.querySelector(SEL_CHAT_LOG)?.textContent).toBe(logBeforeLeave);

      state.hostSessions[0].announcedJoin = true;
      state.hostSessions[0].guestName = 'GuestThree';
      lastHostCallbacks!.onGuestLeave('tr-3');
      expect(spies.handleGuestMatchDeparture).toHaveBeenCalled();
      expect(document.querySelector(SEL_CHAT_LOG)?.textContent).toContain('GuestThree が退出しました。');
      expect(document.querySelector(SEL_PARTICIPANTS_TITLE)?.textContent).toContain('1名');

      // 参照モードで観戦ゲストのみ・Bot0なら開始不可アラート
      state.hostSessions.push({
        peerId: 'spec_only',
        trysteroPeerId: 'tr-s',
        session: createSession('open').session,
        announcedJoin: false,
        isSpectator: true,
      });
      (document.querySelector(SEL_BOTS) as HTMLSelectElement).value = '0';
      (document.querySelector(SEL_START_MATCH) as HTMLButtonElement).click();
      expect(alertSpy).toHaveBeenCalledWith('参照モードでは、ゲスト1名以上または AI Bot 1体以上が必要です。');

      // 参照モードでも通常ゲスト1名がいれば開始できる
      const activeGuest = {
        peerId: 'active_g',
        trysteroPeerId: 'tr-ag',
        session: createSession('open').session,
        announcedJoin: false,
        isSpectator: false,
      };
      state.hostSessions.push(activeGuest);
      const callsBeforeValidSpec = spies.startMatchAsHost.mock.calls.length;
      (document.querySelector(SEL_START_MATCH) as HTMLButtonElement).click();
      expect(spies.startMatchAsHost.mock.calls).toHaveLength(callsBeforeValidSpec + 1);

      // Tagモードで通常ゲスト1名 + ホスト通常 + Bot0 なら合計2名で開始できる（<= 2 や - を検出）
      hostModeSel.value = '0';
      (document.querySelector('#sel-mode') as HTMLSelectElement).value = 'tag';
      (document.querySelector(SEL_START_MATCH) as HTMLButtonElement).click();
      expect(spies.startMatchAsHost.mock.calls).toHaveLength(callsBeforeValidSpec + 2);

      // Tagモードで通常ゲストを消し観戦ゲストのみ + ホスト通常 + Bot0 だと2名未満でアラート
      state.hostSessions.pop();
      (document.querySelector(SEL_START_MATCH) as HTMLButtonElement).click();
      expect(alertSpy).toHaveBeenCalledWith(MSG_TAG_MIN_PLAYERS);

      // 録画ON・途中参加ON・通常ホストで開始（saveHostLobbySettings も検証）
      (document.querySelector(SEL_BOTS) as HTMLSelectElement).value = '2';
      (document.querySelector(SEL_MID_JOIN) as HTMLSelectElement).value = '1';
      (document.querySelector(SEL_RECORD) as HTMLSelectElement).value = '1';
      const saveHostCountBefore = (storage.saveHostLobbySettings as ReturnType<typeof vi.fn>).mock.calls.length;
      (document.querySelector(SEL_START_MATCH) as HTMLButtonElement).click();
      expect(state.allowMidGameJoin).toBe(true);
      expect((storage.saveHostLobbySettings as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThan(
        saveHostCountBefore,
      );
      expect(spies.startMatchAsHost).toHaveBeenLastCalledWith(expect.anything(), 2, false, true);

      // ホスト画面の戻るボタンで hostSessions がクリアされる
      (document.querySelector('#btn-back') as HTMLButtonElement).click();
      expect(state.hostSessions).toHaveLength(0);
    });

    it('既存ルーム情報がある場合は createHostRoom を呼ばず招待カードと参加者一覧を再描画する（保存設定なし時デフォルトfalse）', () => {
      const { ctx, storage } = createMockContext({
        hostSaved: null,
        initialState: {
          activeRoom: { roomId: 'EXIST1', leave: mockRoomLeave },
          activeRoomId: 'EXIST1',
          activeInviteUrl: 'https://example.com/#room=EXIST1',
          activeQrDataUrl: 'data:image/png;base64,EXIST',
        },
      });
      renderLobbyScreen(ctx, true);
      expect((document.querySelector(SEL_HOST_MODE) as HTMLSelectElement).value).toBe('0');
      expect((document.querySelector(SEL_MID_JOIN) as HTMLSelectElement).value).toBe('0');
      expect(mockCreateHostRoom).not.toHaveBeenCalled();
      expect(document.querySelector('#inp-room-id-out')).not.toBeNull();
      expect(document.querySelector(SEL_PARTICIPANTS_TITLE)?.textContent).toContain('1名');
      expect(storage.saveHostLobbySettings).toHaveBeenCalled();
    });
  });

  describe('renderGuestJoinScreen', () => {
    it('未接続初期状態・マスク入力・表示切替・名前変更・チャット・各種コールバック・ルーム接続を処理する', async () => {
      const eventCh = createChannel<string>('open');
      const stateCh = createChannel<ArrayBuffer>('open');
      const { ctx, state, storage, spies } = createMockContext({
        profile: { name: 'GuestInit', colorIndex: 1 },
        initialState: {
          hostSessions: [
            {
              peerId: 'keep',
              trysteroPeerId: 't',
              session: createSession().session,
              announcedJoin: false,
              isSpectator: false,
            },
          ],
        },
      });

      renderGuestJoinScreen(ctx, '', false, () => state.guestEventChannel);

      const roomInp = document.querySelector(SEL_ROOM_INPUT) as HTMLInputElement;
      const toggleBtn = document.querySelector(SEL_TOGGLE_ROOM_ID) as HTMLButtonElement;
      const joinBtn = document.querySelector(SEL_JOIN_ROOM) as HTMLButtonElement;
      const statusEl = document.querySelector(SEL_JOIN_STATUS) as HTMLDivElement;
      const guestPanelEl = document.querySelector('#guest-lobby-panel') as HTMLDivElement;
      const settingsEl = document.querySelector('#guest-room-settings') as HTMLDivElement;

      expect(document.querySelector('#key-help')).not.toBeNull();
      expect(roomInp.readOnly).toBe(false);
      expect(joinBtn.hidden).toBe(false);
      expect(statusEl.innerHTML).toBe('');
      expect(guestPanelEl.style.display).toBe('none');
      expect(document.getElementById('app')!.innerHTML.toLowerCase()).not.toContain('stryker');

      // 空ルームIDで参加押下
      joinBtn.click();
      expect(statusEl.textContent).toContain('ルームIDを入力してください');
      expect(mockJoinGuestRoom).not.toHaveBeenCalled();

      // マスク入力・削除・表示切替（長さ維持の * 入力で縮まないことも検証）
      roomInp.value = 'AB12CD';
      roomInp.dispatchEvent(new Event('input'));
      expect(roomInp.value).toBe('******');
      roomInp.value = '******';
      roomInp.dispatchEvent(new Event('input'));
      expect(roomInp.value).toBe('******');
      roomInp.value = '*****';
      roomInp.dispatchEvent(new Event('input'));
      expect(roomInp.value).toBe('*****');
      toggleBtn.click();
      expect(toggleBtn.textContent).toBe('🙈 非表示');
      expect(roomInp.value).toBe('AB12C');
      roomInp.value = 'VISIBLE1';
      roomInp.dispatchEvent(new Event('input'));
      toggleBtn.click();
      expect(toggleBtn.textContent).toBe('👁️ 表示');
      expect(roomInp.value).toBe('********');
      toggleBtn.click();
      expect(roomInp.value).toBe('VISIBLE1');
      roomInp.value = '  https://host/#room=XYZ789  ';
      roomInp.dispatchEvent(new Event('input'));
      toggleBtn.click();
      expect(toggleBtn.textContent).toBe('👁️ 表示');

      // ルーム接続
      joinBtn.click();
      await flushAsync();
      expect(state.activeRoomId).toBe('XYZ789');
      expect(statusEl.textContent).toContain('XYZ789');
      expect(mockJoinGuestRoom).toHaveBeenCalledWith('XYZ789', expect.any(Object));

      // onHostConnected
      lastGuestCallbacks!.onHostConnected(stateCh, eventCh);
      expect(state.isGuest).toBe(true);
      expect(spies.setupGuestReceivers).toHaveBeenCalled();

      // onGuestLobbyConnected / onGuestSettingsReceived
      state.onGuestLobbyConnected!();
      expect(joinBtn.hidden).toBe(true);
      expect(roomInp.readOnly).toBe(true);
      expect(guestPanelEl.style.display).toBe('block');
      expect(statusEl.textContent).toContain('ホストに接続しました！');
      expect(guestPanelEl.textContent).toContain('ホストとの接続に成功しました！ロビーチャットが利用できます。');

      state.onGuestSettingsReceived!({
        ...BASE_SETTINGS,
        mapName: '渋谷',
      });
      expect(settingsEl.style.display).toBe('block');
      expect(settingsEl.textContent).toContain('渋谷');
      expect(settingsEl.innerHTML).not.toContain(STRYKER_MARKER);

      // ゲスト名変更（空文字→戻し、新名前後空白トリム→保存+送信、同名→保存しない）
      const guestNameInp = document.querySelector('#inp-guest-name') as HTMLInputElement;
      guestNameInp.value = '  ';
      guestNameInp.dispatchEvent(new Event('blur'));
      expect(guestNameInp.value).toBe('GuestInit');

      guestNameInp.value = '  12345678901234567  ';
      guestNameInp.dispatchEvent(new Event('blur'));
      expect(storage.saveProfile).toHaveBeenCalledWith(expect.objectContaining({ name: '1234567890123456' }));

      guestNameInp.value = '  GuestRenamed  ';
      const guestBlurSpy = vi.spyOn(guestNameInp, 'blur');
      guestNameInp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
      expect(guestBlurSpy).not.toHaveBeenCalled();
      const guestEnterEv = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
      guestNameInp.dispatchEvent(guestEnterEv);
      expect(guestEnterEv.defaultPrevented).toBe(true);
      expect(guestBlurSpy).toHaveBeenCalled();
      guestNameInp.dispatchEvent(new Event('blur'));
      expect(storage.saveProfile).toHaveBeenCalledWith(expect.objectContaining({ name: 'GuestRenamed' }));
      expect(
        eventCh.sent.some((m) => JSON.parse(m).type === 'guest_profile' && JSON.parse(m).name === 'GuestRenamed'),
      ).toBe(true);

      const saveCountAfterRename = (storage.saveProfile as ReturnType<typeof vi.fn>).mock.calls.length;
      guestNameInp.value = 'GuestRenamed';
      guestNameInp.dispatchEvent(new Event('blur'));
      expect((storage.saveProfile as ReturnType<typeof vi.fn>).mock.calls).toHaveLength(saveCountAfterRename);

      // チャット送信
      const chatInput = document.querySelector('#lobby-chat-input') as HTMLInputElement;
      chatInput.value = 'HiHost';
      (document.querySelector('#lobby-chat-send') as HTMLButtonElement).click();
      expect(eventCh.sent.some((m) => JSON.parse(m).type === 'lobby_chat' && JSON.parse(m).text === 'HiHost')).toBe(
        true,
      );

      // onGuestKicked
      state.onGuestKicked!('荒らし行為');
      expect(statusEl.textContent).toContain('荒らし行為');
      expect(guestPanelEl.style.display).toBe('none');
      expect(settingsEl.style.display).toBe('none');
      expect(joinBtn.hidden).toBe(false);
      expect(roomInp.readOnly).toBe(false);
      expect(mockRoomLeave).toHaveBeenCalled();
      expect(state.activeRoom).toBeNull();

      // 戻るボタン（ゲスト時は hostSessions を消さない）
      (document.querySelector('#btn-back') as HTMLButtonElement).click();
      expect(state.hostSessions).toHaveLength(1);
      expect(spies.showTitleScreen).toHaveBeenCalled();
    });

    it('alreadyConnected=true と onHostDisconnected、既存activeRoom離脱後の再接続を処理する', async () => {
      let resolvePrevLeave!: () => void;
      const prevLeave = vi.fn(
        () =>
          new Promise<void>((r) => {
            resolvePrevLeave = r;
          }),
      );
      const { ctx, state } = createMockContext({
        initialState: {
          activeRoom: { roomId: 'PREV02', leave: prevLeave },
          guestStateChannel: createChannel<ArrayBuffer>('open'),
          guestEventChannel: createChannel<string>('open'),
          isGuest: true,
        },
      });

      renderGuestJoinScreen(ctx, 'ROOM88', true, () => state.guestEventChannel);
      const roomInp = document.querySelector(SEL_ROOM_INPUT) as HTMLInputElement;
      const joinBtn = document.querySelector(SEL_JOIN_ROOM) as HTMLButtonElement;
      const statusEl = document.querySelector(SEL_JOIN_STATUS) as HTMLDivElement;
      const guestPanelEl = document.querySelector('#guest-lobby-panel') as HTMLDivElement;

      expect(roomInp.readOnly).toBe(true);
      expect(roomInp.value).toBe('******');
      expect(joinBtn.hidden).toBe(true);
      expect(statusEl.textContent).toContain('ホストに接続中');
      expect(guestPanelEl.style.display).toBe('block');

      // 再接続クリック（既存ルームの leave 完了を待ってから activeRoom クリア＆joinGuestRoom）
      joinBtn.click();
      await Promise.resolve();
      expect(prevLeave).toHaveBeenCalled();
      expect(state.activeRoom).not.toBeNull();
      expect(mockJoinGuestRoom).not.toHaveBeenCalled();
      let activeRoomWhenJoinCalled: unknown = 'UNSET';
      mockJoinGuestRoom.mockImplementationOnce((roomId: string, cbs: GuestRoomCallbacks): ActiveRoomHandle => {
        activeRoomWhenJoinCalled = state.activeRoom;
        lastGuestCallbacks = cbs;
        return { roomId, leave: mockRoomLeave };
      });
      resolvePrevLeave();
      await flushAsync();
      expect(activeRoomWhenJoinCalled).toBeNull();
      expect(mockJoinGuestRoom).toHaveBeenCalledWith('ROOM88', expect.any(Object));

      // onHostDisconnected
      lastGuestCallbacks!.onHostDisconnected();
      expect(statusEl.textContent).toContain('ホストから切断されました');
      expect(joinBtn.hidden).toBe(false);
      expect(roomInp.readOnly).toBe(false);
      expect(state.guestStateChannel).toBeNull();
      expect(state.guestEventChannel).toBeNull();
      expect(state.isGuest).toBe(false);
    });

    it('表示モード中の入力はマスクせずそのまま表示し、前後に空白のあるIDでも接続できる', async () => {
      const { ctx, state } = createMockContext();
      renderGuestJoinScreen(ctx, '', false, () => state.guestEventChannel);
      const roomInp = document.querySelector(SEL_ROOM_INPUT) as HTMLInputElement;
      (document.querySelector(SEL_TOGGLE_ROOM_ID) as HTMLButtonElement).click();

      roomInp.value = '  ab12cd  ';
      roomInp.dispatchEvent(new Event('input'));
      expect(roomInp.value).toBe('  ab12cd  ');

      (document.querySelector(SEL_JOIN_ROOM) as HTMLButtonElement).click();
      await flushAsync();
      expect(mockJoinGuestRoom).toHaveBeenCalledWith('AB12CD', expect.any(Object));
    });
  });

  describe('接続状態パネル', () => {
    /**
     * 接続済みルームの通信診断
     * @param roomId ルームID
     * @returns 診断つきのルーム
     */
    const roomWithDiagnostics = (roomId: string): ActiveRoomHandle =>
      ({
        roomId,
        leave: mockRoomLeave,
        getDiagnostics: vi.fn(() => ({
          role: 'host',
          roomId,
          stage: 'connected',
          statusLabel: `${roomId} に接続済み`,
          elapsedSec: 7,
          relaySummary: { open: 2, total: 3, urls: [] },
          peerSummary: { iceStates: [] },
          lastError: null,
          stalledStage: null,
          stalledReason: null,
          advice: [],
          steps: [],
        })),
      }) as unknown as ActiveRoomHandle;

    it('ホストが開いたままのルームへ戻ると、今の接続状態と設定をすぐに表示する', () => {
      const roomId = 'KEEP01';
      const { ctx, state } = createMockContext({
        initialState: {
          activeRoom: roomWithDiagnostics(roomId),
          activeRoomId: roomId,
          activeInviteUrl: 'https://example.com/#room=KEEP01',
          activeQrDataUrl: 'data:image/png;base64,KEEP',
        },
      });
      renderLobbyScreen(ctx, true);
      expect(document.querySelector('#host-connection-panel')?.textContent).toContain(`${roomId} に接続済み`);
      expect(state.lobbyPanel).not.toBeNull();
    });

    it('接続済みのゲストには今の接続状態を表示し、空のルームIDで参加しようとしたら消す', async () => {
      const { ctx } = createMockContext({ initialState: { isGuest: true, activeRoom: roomWithDiagnostics('KEEP02') } });
      renderGuestJoinScreen(ctx, '', true, () => null);
      const panel = document.querySelector('#guest-connection-panel') as HTMLDivElement;
      expect(panel.textContent).toContain('KEEP02 に接続済み');
      (document.querySelector(SEL_JOIN_ROOM) as HTMLButtonElement).click();
      await flushAsync();
      expect(document.querySelector(SEL_JOIN_STATUS)?.textContent).toContain('ルームIDを入力してください');
      expect(panel.textContent).toBe('');
    });
  });

  describe('マップ選択肢の再構築（標準 / OPFS 保存マップ）', () => {
    const OPFS_MAPS = [
      { id: 'opfs_a', name: 'MyMapA' },
      { id: 'opfs_b', name: 'MyMapB' },
    ];

    it('ソロ画面は OPFS 一覧を読まず、選択中のマップを維持したまま標準マップだけを並べる', async () => {
      mockListOpfsMaps.mockResolvedValueOnce(OPFS_MAPS);
      const { ctx } = createMockContext({ profile: { lastMapId: MAPS[1].id } });
      renderLobbyScreen(ctx, false);
      const sel = document.querySelector(SEL_MAP) as HTMLSelectElement;
      expect(sel.value).toBe(MAPS[1].id);
      // カタログ読み込み前にユーザーが選び直したマップが維持される
      sel.value = MAPS[2].id;
      await flushAsync();

      expect(mockListOpfsMaps).not.toHaveBeenCalled();
      expect(sel.querySelector('optgroup')).toBeNull();
      expect(sel.options).toHaveLength(MAPS.length);
      expect(sel.value).toBe(MAPS[2].id);
    });

    it('ホスト画面は OPFS 一覧が空なら標準マップだけ、保存マップがあれば optgroup で分けて保存済みIDを選択する', async () => {
      const existingRoom: Partial<MockState> = {
        activeRoom: { roomId: 'EXIST1', leave: mockRoomLeave },
        activeRoomId: 'EXIST1',
        activeInviteUrl: 'u',
        activeQrDataUrl: 'q',
      };
      mockListOpfsMaps.mockResolvedValueOnce([]);
      const empty = createMockContext({
        hostSaved: { ...BASE_SETTINGS, mapId: MAPS[1].id },
        initialState: existingRoom,
      });
      renderLobbyScreen(empty.ctx, true);
      await flushAsync();
      expect(mockListOpfsMaps).toHaveBeenCalledWith('custom');
      const emptySel = document.querySelector(SEL_MAP) as HTMLSelectElement;
      expect(emptySel.querySelector('optgroup')).toBeNull();
      expect(emptySel.value).toBe(MAPS[1].id);

      mockListOpfsMaps.mockResolvedValueOnce(OPFS_MAPS);
      const withOpfs = createMockContext({
        hostSaved: { ...BASE_SETTINGS, mapId: 'opfs_a' as HostLobbySettings['mapId'] },
        initialState: existingRoom,
      });
      renderLobbyScreen(withOpfs.ctx, true);
      const sel = document.querySelector(SEL_MAP) as HTMLSelectElement;
      // 選択が空なら保存済み設定のマップIDで選び直す
      sel.innerHTML = '';
      await flushAsync();

      const groups = [...sel.querySelectorAll('optgroup')].map((g) => g.label);
      expect(groups).toEqual(['標準マップ', 'OPFS保存マップ']);
      expect(sel.value).toBe('opfs_a');
      expect(sel.options[sel.selectedIndex].textContent).toBe('[OPFS] MyMapA (opfs_a)');
      expect(sel.innerHTML).not.toContain(STRYKER_MARKER);
    });
  });

  describe('ホストロビーの開始条件・参加者同期', () => {
    /**
     * 既存ルームありのホストロビーを描画する
     * @param initialState 初期状態パッチ
     * @returns モックコンテキスト一式
     */
    const renderExistingHostLobby = (initialState?: Partial<MockState>) => {
      const mock = createMockContext({
        hiddenMode: true,
        hostSaved: { ...BASE_SETTINGS },
        initialState: {
          activeRoom: { roomId: 'EXIST1', leave: mockRoomLeave },
          activeRoomId: 'EXIST1',
          activeInviteUrl: 'https://example.com/#room=EXIST1',
          activeQrDataUrl: 'data:image/png;base64,EXIST',
          ...initialState,
        },
      });
      renderLobbyScreen(mock.ctx, true);
      return mock;
    };
    /**
     * セレクトの値を設定する
     * @param selector 対象セレクタ
     * @param value 設定値
     */
    const setSelect = (selector: string, value: string) => {
      (document.querySelector(selector) as HTMLSelectElement).value = value;
    };
    /** 試合開始ボタンを押す */
    const clickStart = () => {
      (document.querySelector(SEL_START_MATCH) as HTMLButtonElement).click();
    };

    it('途中参加・記録が OFF なら OFF のまま開始し、参照モードは Bot がいればゲスト0名でも開始できる', () => {
      const { state, storage, spies } = renderExistingHostLobby({ allowMidGameJoin: true });
      setSelect(SEL_MID_JOIN, '0');
      setSelect(SEL_RECORD, '0');
      clickStart();
      expect(state.allowMidGameJoin).toBe(false);
      expect(storage.saveHostLobbySettings).toHaveBeenLastCalledWith(
        expect.objectContaining({ allowMidGameJoin: false, hostSpectator: false }),
      );
      expect(spies.startMatchAsHost).toHaveBeenLastCalledWith(expect.anything(), 2, false, false);

      setSelect(SEL_HOST_MODE, '1');
      clickStart();
      expect(spies.startMatchAsHost).toHaveBeenCalledTimes(2);
      expect(spies.startMatchAsHost).toHaveBeenLastCalledWith(expect.anything(), 2, true, false);
    });

    it('参照モードのホストは Tag の人数に数えない（Bot0 + 通常ゲスト1名では不足）', () => {
      const alertSpy = vi.fn();
      vi.stubGlobal('alert', alertSpy);
      const guest = createSession('open');
      const { spies } = renderExistingHostLobby({
        hostSessions: [
          { peerId: 'g', trysteroPeerId: 'tr-g', session: guest.session, announcedJoin: false, isSpectator: false },
        ],
      });
      setSelect(SEL_HOST_MODE, '1');
      setSelect(SEL_BOTS, '0');
      setSelect('#sel-mode', 'tag');
      clickStart();
      expect(alertSpy).toHaveBeenCalledWith(MSG_TAG_MIN_PLAYERS);
      expect(spies.startMatchAsHost).not.toHaveBeenCalled();
    });

    it('満員拒否で理由を送り、退出で参加者一覧を同期し、一覧に残った古いキックボタンは無視する', async () => {
      const mock = createMockContext({ hostSaved: { ...BASE_SETTINGS, maxGuests: 1 } });
      renderLobbyScreen(mock.ctx, true);
      await flushAsync();
      /**
       * 参加者数タイトルの文言を返す
       * @returns タイトル文字列
       */
      const title = () => document.querySelector(SEL_PARTICIPANTS_TITLE)?.textContent;

      const g1 = createSession('open');
      lastHostCallbacks!.onGuestJoin('tr-1', g1.session);
      const g2 = createSession('open');
      lastHostCallbacks!.onGuestJoin('tr-2', g2.session);
      const fullMsg = g2.eventCh.sent.map((m) => JSON.parse(m)).find((m) => m.type === 'room_full');
      expect(fullMsg.reason).toBe('ルームが満員です（最大ゲスト数: 1名）');
      expect(title()).toBe('参加プレイヤー (2名)');

      lastHostCallbacks!.onGuestLeave('tr-1');
      expect(mock.state.hostSessions).toHaveLength(0);
      expect(title()).toBe('参加プレイヤー (1名)');

      // 一覧描画後にセッションだけが消えた古いキックボタンを押しても何も起きない
      const g3 = createSession('open');
      lastHostCallbacks!.onGuestJoin('tr-3', g3.session);
      const staleKick = document.querySelector('.lobby-kick-btn') as HTMLButtonElement;
      mock.state.hostSessions.length = 0;
      const errors: unknown[] = [];
      /**
       * リスナー内の未捕捉例外を記録する
       * @param ev エラーイベント
       */
      const onError = (ev: ErrorEvent) => {
        errors.push(ev.error);
        ev.preventDefault();
      };
      window.addEventListener('error', onError);
      const logBefore = document.querySelector(SEL_CHAT_LOG)?.textContent;
      staleKick.click();
      window.removeEventListener('error', onError);
      expect(errors).toEqual([]);
      expect(mockKickPeer).not.toHaveBeenCalledWith('tr-3');
      expect(document.querySelector(SEL_CHAT_LOG)?.textContent).toBe(logBefore);
    });
  });
});
