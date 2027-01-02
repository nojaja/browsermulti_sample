// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import type { HostLobbySettings } from '../../../src/game-app/app/StorageService';
import type { ActiveRoomHandle } from '../../../src/game-app/net/RoomSignaling';
import { MAPS } from '../../../src/map/MapData';
import {
  SEL_RECORD,
  SEL_HOST_MODE,
  SEL_START_MATCH,
  SEL_MID_JOIN,
  SEL_MAP,
  SEL_BOTS,
  SEL_CHAT_LOG,
  SEL_PARTICIPANTS_TITLE,
  STRYKER_MARKER,
  SEL_ROOM_INPUT,
  SEL_JOIN_ROOM,
  SEL_JOIN_STATUS,
  SEL_TOGGLE_ROOM_ID,
  MSG_TAG_MIN_PLAYERS,
  mockListOpfsMaps,
  type GuestRoomCallbacks,
  callbacks,
  mockRoomLeave,
  mockKickPeer,
  mockJoinGuestRoom,
  renderGuestJoinScreen,
  renderLobbyScreen,
  createChannel,
  createSession,
  type MockState,
  createMockContext,
  flushAsync,
  BASE_SETTINGS,
} from '../../helpers/app/lobbyFixture';
describe('LobbyScreens', () => {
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
      callbacks.guest!.onHostConnected(stateCh, eventCh);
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
        callbacks.guest = cbs;
        return { roomId, leave: mockRoomLeave };
      });
      resolvePrevLeave();
      await flushAsync();
      expect(activeRoomWhenJoinCalled).toBeNull();
      expect(mockJoinGuestRoom).toHaveBeenCalledWith('ROOM88', expect.any(Object));

      // onHostDisconnected
      callbacks.guest!.onHostDisconnected();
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
      callbacks.host!.onGuestJoin('tr-1', g1.session);
      const g2 = createSession('open');
      callbacks.host!.onGuestJoin('tr-2', g2.session);
      const fullMsg = g2.eventCh.sent.map((m) => JSON.parse(m)).find((m) => m.type === 'room_full');
      expect(fullMsg.reason).toBe('ルームが満員です（最大ゲスト数: 1名）');
      expect(title()).toBe('参加プレイヤー (2名)');

      callbacks.host!.onGuestLeave('tr-1');
      expect(mock.state.hostSessions).toHaveLength(0);
      expect(title()).toBe('参加プレイヤー (1名)');

      // 一覧描画後にセッションだけが消えた古いキックボタンを押しても何も起きない
      const g3 = createSession('open');
      callbacks.host!.onGuestJoin('tr-3', g3.session);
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
