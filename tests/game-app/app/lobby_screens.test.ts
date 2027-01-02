// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { PLAYER_COLORS } from '../../../src/game-app/game/constants';
import type { ActiveRoomHandle } from '../../../src/game-app/net/RoomSignaling';
import { MAPS } from '../../../src/map/MapData';
import {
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
} from '../../helpers/app/lobbyFixture';
describe('LobbyScreens', () => {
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
        callbacks.host = cbs;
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
      callbacks.host!.onGuestJoin('tr-1', g1.session);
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
      callbacks.host!.onGuestJoin('tr-2', g2.session);
      expect(state.hostSessions).toHaveLength(2);
      expect(g2.eventCh.sent.some((m) => JSON.parse(m).type === 'room_full')).toBe(true);
      expect(mockKickPeer).toHaveBeenCalledWith('tr-2');

      const g2Closed = createSession('closed');
      callbacks.host!.onGuestJoin('tr-2c', g2Closed.session);
      expect(g2Closed.eventCh.sent).toHaveLength(0);
      expect(mockKickPeer).toHaveBeenCalledWith('tr-2c');

      // 途中参加モードでゲスト3参加（観戦扱い）
      state.matchInProgress = true;
      state.allowMidGameJoin = false;
      const g3 = createSession('open');
      callbacks.host!.onGuestJoin('tr-3', g3.session);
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
      callbacks.host!.onGuestJoin('tr-4', g4.session);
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
      callbacks.host!.onGuestLeave('non-existent');
      const logBeforeLeave = document.querySelector(SEL_CHAT_LOG)?.textContent;
      callbacks.host!.onGuestLeave('tr-c');
      expect(document.querySelector(SEL_CHAT_LOG)?.textContent).toBe(logBeforeLeave);

      state.hostSessions[0].announcedJoin = true;
      state.hostSessions[0].guestName = 'GuestThree';
      callbacks.host!.onGuestLeave('tr-3');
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
});
