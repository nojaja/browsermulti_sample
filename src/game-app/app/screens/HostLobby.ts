import QRCode from 'qrcode';
import { normalizeStartTime } from '../../../domain/vfx/dayCycle';
import { MAPS } from '../../../map/MapData';
import { PLAYER_COLORS } from '../../game/constants';
import { canAcceptGuestJoin, type LobbyMatchSettings } from '../../net/LobbyState';
import { buildInviteUrl, createHostRoom, generateRoomId } from '../../net/RoomSignaling';
import { ConnectionStatusPanel } from '../../ui/ConnectionStatusPanel';
import { type LobbyChatMessage, type LobbyParticipant, LobbyRoomPanel } from '../../ui/LobbyRoomPanel';
import type { LobbyScreenContext, HostSessionEntry } from './LobbyContext';
import { readBaseSetupValues } from './LobbyForm';
import { copyWithFeedback } from './SettingsAndResultScreens';
export const SEL_MAX_GUESTS = '#sel-max-guests';
export const SEL_HOST_MODE = '#sel-host-mode';
export const SEL_MID_JOIN = '#sel-mid-join';

/**
 * 処理名: ON/OFF セレクト判定
 * 処理概要: 値 '1' が選ばれている ON/OFF セレクトかを返す。要素が無い画面（ソロ設定画面のホスト専用項目など）では false。
 * @param ov ロビーオーバーレイ要素
 * @param selector 対象セレクトのセレクタ
 * @returns ON が選ばれていれば true
 */
export function isSelectOn(ov: HTMLDivElement, selector: string): boolean {
  return (ov.querySelector(selector) as HTMLSelectElement | null)?.value === '1';
}

/**
 * ホスト用ロビー設定の読み取り
 * オーバーレイからマルチプレイホスト用の全設定値を読み取る。
 * @param ov ロビーオーバーレイ要素
 * @param ctx ロビー画面コンテキスト
 * @returns ロビー設定オブジェクト
 */
export function readHostLobbySettings(
  ov: HTMLDivElement,
  ctx: Pick<LobbyScreenContext, 'setState'>,
): LobbyMatchSettings {
  const { mapId, mode, botCount, timeLimitSec, copsEnabled, targetValue, startTime } = readBaseSetupValues(ov);
  const mapName = MAPS.find((m) => m.id === mapId)?.name ?? mapId;
  const maxGuests = Number((ov.querySelector(SEL_MAX_GUESTS) as HTMLSelectElement).value);
  const hostSpectator = (ov.querySelector(SEL_HOST_MODE) as HTMLSelectElement).value === '1';
  const allowMidGameJoin = (ov.querySelector(SEL_MID_JOIN) as HTMLSelectElement).value === '1';
  ctx.setState({ allowMidGameJoin });
  return {
    mapId,
    mapName,
    mode,
    botCount,
    timeLimitSec,
    copsEnabled,
    targetValue,
    maxGuests,
    allowMidGameJoin,
    hostSpectator,
    startTime,
  };
}

/**
 * 招待カードHTMLの描画とコピーイベント紐付け
 * @param out 出力先コンテナ要素
 * @param roomId ルームID
 * @param url 招待URL
 * @param qrDataUrl QRコードDataURL
 */
export function renderLobbyInviteCard(out: HTMLDivElement, roomId: string, url: string, qrDataUrl: string): void {
  const maskedRoomId = '*'.repeat(roomId.length);
  out.innerHTML = `
    <div class="invite-card" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border)">
      <div class="field" style="margin-bottom:8px">
        <label>ルームID</label>
        <div style="display:flex;gap:6px;align-items:center">
          <input id="inp-room-id-out" style="flex:1;min-width:120px;font-family:monospace;font-size:1.1rem;font-weight:700;letter-spacing:0.15em;text-align:center" readonly value="${maskedRoomId}" />
          <button id="btn-toggle-room-id" class="btn" type="button" style="white-space:nowrap">👁️ 表示</button>
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
        <button id="btn-copy-room-id" class="btn" type="button" style="flex:1;white-space:nowrap">📋 IDコピー</button>
        <button id="btn-copy-invite" class="btn btn-copy-invite" type="button" style="flex:1;white-space:nowrap">📋 URLコピー</button>
        <button id="btn-toggle-qr" class="btn" type="button" style="flex:1;white-space:nowrap">📱 QRコード</button>
      </div>
      <div id="invite-qr-box" class="qr-box" hidden>
        <img src="${qrDataUrl}" alt="Invite QR" />
        <div style="font-size:0.75rem">
          このルームIDまたはURLを共有すると、複数人がそのまま参加できます（アンサーコード不要）
        </div>
      </div>
    </div>
  `;

  let roomIdVisible = false;
  const roomIdInput = out.querySelector('#inp-room-id-out') as HTMLInputElement;
  const toggleRoomBtn = out.querySelector('#btn-toggle-room-id') as HTMLButtonElement;
  toggleRoomBtn.addEventListener('click', () => {
    roomIdVisible = !roomIdVisible;
    roomIdInput.value = roomIdVisible ? roomId : maskedRoomId;
    toggleRoomBtn.textContent = roomIdVisible ? '🙈 非表示' : '👁️ 表示';
  });

  const copyRoomBtn = out.querySelector('#btn-copy-room-id') as HTMLButtonElement;
  copyRoomBtn.addEventListener('click', () => {
    void copyWithFeedback(roomId, copyRoomBtn, roomIdInput);
  });

  const copyInviteBtn = out.querySelector('#btn-copy-invite') as HTMLButtonElement;
  copyInviteBtn.addEventListener('click', () => {
    void copyWithFeedback(url, copyInviteBtn);
  });

  const qrBox = out.querySelector('#invite-qr-box') as HTMLDivElement;
  const toggleQrBtn = out.querySelector('#btn-toggle-qr') as HTMLButtonElement;
  toggleQrBtn.addEventListener('click', () => {
    qrBox.hidden = !qrBox.hidden;
    toggleQrBtn.textContent = qrBox.hidden ? '📱 QRコード' : '🙈 QRを隠す';
  });
}

/**
 * 処理名: ホストロビー操作初期化
 * 処理概要: ホストロビー画面のチャット・参加者管理・設定同期・招待ルーム開設のイベントを構築する。
 * @param ctx ロビー画面コンテキスト
 * @param ov ロビーオーバーレイ要素
 * @param initialHostName 初期ホスト名
 * @param profileColorIndex ホストのプレイヤーカラー番号
 */
export function setupHostLobbyControls(
  ctx: LobbyScreenContext,
  ov: HTMLDivElement,
  initialHostName: string,
  profileColorIndex: number,
): void {
  let hostName = initialHostName;
  const hostConnPanelEl = ov.querySelector('#host-connection-panel') as HTMLDivElement | null;
  const hostConnPanel = new ConnectionStatusPanel();
  if (hostConnPanelEl) {
    hostConnPanel.mount(hostConnPanelEl);
  }
  const lobbyPanelEl = ov.querySelector('#host-lobby-panel') as HTMLDivElement;
  const lobbyPanel = new LobbyRoomPanel();
  ctx.setState({ lobbyPanel });

  /**
   * 処理名: ロビー設定同期
   */
  const syncLobbySettings = () => {
    const settings = readHostLobbySettings(ov, ctx);
    ctx.storage.saveHostLobbySettings({
      mapId: settings.mapId,
      mode: settings.mode,
      botCount: settings.botCount,
      timeLimitSec: settings.timeLimitSec,
      copsEnabled: settings.copsEnabled,
      targetValue: settings.targetValue,
      maxGuests: settings.maxGuests,
      hostSpectator: Boolean(settings.hostSpectator),
      allowMidGameJoin: Boolean(settings.allowMidGameJoin),
      startTime: normalizeStartTime(settings.startTime),
    });
    for (const hs of ctx.getState().hostSessions) {
      if (hs.session.eventChannel.readyState === 'open') {
        hs.session.eventChannel.send(JSON.stringify({ type: 'lobby_settings', settings }));
      }
    }
  };

  const { syncParticipants, broadcastLobbyChat, broadcastSystemMessage } = bindHostParticipants(
    ctx,
    ov,
    profileColorIndex,
    lobbyPanel,
    lobbyPanelEl,
    () => hostName,
  );
  const hostNameInput = ov.querySelector('#inp-host-name') as HTMLInputElement;
  /**
   * 処理名: ホスト名変更適用
   */
  const applyHostRename = () => {
    const nextName = hostNameInput.value.trim().slice(0, 16);
    if (!nextName || nextName === hostName) {
      hostNameInput.value = hostName;
      return;
    }
    const prevName = hostName;
    hostName = nextName;
    const latestProfile = ctx.storage.loadProfile();
    ctx.storage.saveProfile({ ...latestProfile, name: nextName });
    syncParticipants();
    broadcastSystemMessage(`${prevName} が名前を ${nextName} に変更しました。`);
  };
  hostNameInput.addEventListener('blur', applyHostRename);
  hostNameInput.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      hostNameInput.blur();
    }
  });

  [
    '#sel-map',
    '#sel-mode',
    '#sel-bots',
    '#sel-time',
    '#sel-cops',
    '#inp-target',
    SEL_MAX_GUESTS,
    SEL_HOST_MODE,
    SEL_MID_JOIN,
  ].forEach((selector) => {
    ov.querySelector(selector)?.addEventListener('change', () => {
      syncLobbySettings();
      if (selector === SEL_HOST_MODE) syncParticipants();
    });
  });

  bindHostRoom(ctx, ov, {
    syncParticipants,
    broadcastLobbyChat,
    broadcastSystemMessage,
    hostConnPanel,
    syncLobbySettings,
  });
}
/**
 * 参加者の更新・チャット配信・退出操作を用意する。
 * @param ctx ロビー操作
 * @param ov ロビー画面
 * @param profileColorIndex ホストの色
 * @param lobbyPanel 参加者一覧
 * @param lobbyPanelEl 一覧の表示先
 * @param currentName 変更後の名前の取得
 * @returns ルームと名前変更から呼び出す通知処理
 */
function bindHostParticipants(
  ctx: LobbyScreenContext,
  ov: HTMLDivElement,
  profileColorIndex: number,
  lobbyPanel: LobbyRoomPanel,
  lobbyPanelEl: HTMLDivElement,
  currentName: () => string,
) {
  /**
   * 処理名: 参加者一覧同期
   */
  const syncParticipants = () => {
    const hostSpectator = isSelectOn(ov, SEL_HOST_MODE);
    const participants: LobbyParticipant[] = [
      {
        id: 'p1',
        name: hostSpectator ? `${currentName()} (参照)` : currentName(),
        colorIndex: profileColorIndex,
        role: 'host',
      },
    ];
    const sessions = ctx.getState().hostSessions;
    for (const hs of sessions) {
      if (hs.session.eventChannel.readyState === 'open') {
        participants.push({
          id: hs.peerId,
          name: hs.guestName ?? `Guest-${hs.peerId}`,
          colorIndex: hs.guestColorIndex ?? 1,
          role: 'guest',
        });
      }
    }
    lobbyPanel.setParticipants(participants);
    for (const hs of sessions) {
      if (hs.session.eventChannel.readyState === 'open') {
        hs.session.eventChannel.send(JSON.stringify({ type: 'lobby_players', players: participants }));
      }
    }
  };

  /**
   * 処理名: ロビーチャット配信
   * @param chatMsg 配信するチャットメッセージ
   */
  const broadcastLobbyChat = (chatMsg: LobbyChatMessage) => {
    lobbyPanel.addChatMessage(chatMsg);
    for (const hs of ctx.getState().hostSessions) {
      if (hs.session.eventChannel.readyState === 'open') {
        hs.session.eventChannel.send(JSON.stringify({ type: 'lobby_chat', ...chatMsg }));
      }
    }
  };

  /**
   * 処理名: システムメッセージ配信
   * @param text 通知メッセージ本文
   */
  const broadcastSystemMessage = (text: string) => {
    broadcastLobbyChat({
      senderId: 'system',
      senderName: 'システム',
      colorHex: '#22c55e',
      text,
      isSystem: true,
    });
  };

  /**
   * 処理名: ゲストキック処理
   * @param targetPeerId キック対象のピアID
   */
  const kickGuestById = (targetPeerId: string) => {
    const { hostSessions, activeRoom } = ctx.getState();
    const idx = hostSessions.findIndex((hs) => hs.peerId === targetPeerId);
    if (idx < 0) return;
    const target = hostSessions[idx];
    const targetName = target.guestName ?? target.peerId;
    if (target.session.eventChannel.readyState === 'open') {
      target.session.eventChannel.send(JSON.stringify({ type: 'kicked', reason: 'ホストによりキックされました。' }));
    }
    hostSessions.splice(idx, 1);
    activeRoom?.kickPeer?.(target.trysteroPeerId);
    syncParticipants();
    broadcastSystemMessage(`${targetName} がホストによりキックされました。`);
  };

  lobbyPanel.mount(
    lobbyPanelEl,
    (text) => {
      const hostColor = PLAYER_COLORS[profileColorIndex % PLAYER_COLORS.length];
      broadcastLobbyChat({ senderId: 'p1', senderName: currentName(), colorHex: hostColor, text });
    },
    { onKick: kickGuestById },
  );
  syncParticipants();

  return { syncParticipants, broadcastLobbyChat, broadcastSystemMessage };
}
/**
 * 開設済みルームを復元し、無ければ開設して参加・退出を監視する。
 * @param ctx ロビー操作
 * @param ov ロビー画面
 * @param actions 参加者・チャット・接続状態の同期
 */
function bindHostRoom(
  ctx: LobbyScreenContext,
  ov: HTMLDivElement,
  actions: ReturnType<typeof bindHostParticipants> & {
    hostConnPanel: ConnectionStatusPanel;
    syncLobbySettings: () => void;
  },
) {
  const { syncParticipants, broadcastLobbyChat, broadcastSystemMessage, hostConnPanel, syncLobbySettings } = actions;
  const out = ov.querySelector('#invite-output') as HTMLDivElement;
  let guestSeq = ctx.getState().hostSessions.length;

  /**
   * 処理名: ホストルーム開設
   */
  const openHostRoom = async () => {
    const st = ctx.getState();
    if (st.activeRoom) {
      await st.activeRoom.leave();
      ctx.setState({ activeRoom: null });
    }
    ctx.setState({ hostSessions: [] });
    syncParticipants();

    const roomId = generateRoomId(6);
    const url = buildInviteUrl(window.location.href, roomId);
    const qrDataUrl = await QRCode.toDataURL(url, { width: 140, margin: 1 });
    ctx.setState({ activeRoomId: roomId, activeInviteUrl: url, activeQrDataUrl: qrDataUrl });

    renderLobbyInviteCard(out, roomId, url, qrDataUrl);

    const newRoom = createHostRoom(roomId, {
      /**
       * 処理名: ゲスト参加時ハンドラ
       * @param trysteroPeerId P2P接続元ピアID
       * @param session 確立されたデータチャネルセッション
       */
      onGuestJoin: (trysteroPeerId, session) => {
        const curState = ctx.getState();
        const currentSettings = readHostLobbySettings(ov, ctx);
        const activePlayerGuests = curState.hostSessions.filter((hs) => !hs.isSpectator).length;
        const joinCheck = canAcceptGuestJoin(
          activePlayerGuests,
          currentSettings.maxGuests,
          curState.matchInProgress,
          curState.allowMidGameJoin,
        );
        if (!joinCheck.allowed) {
          if (session.eventChannel.readyState === 'open') {
            session.eventChannel.send(JSON.stringify({ type: 'room_full', reason: joinCheck.reason }));
          }
          curState.activeRoom?.kickPeer?.(trysteroPeerId);
          return;
        }

        const peerId = `guest_${++guestSeq}`;
        const hostSession: HostSessionEntry = {
          peerId,
          trysteroPeerId,
          session,
          announcedJoin: false,
          isSpectator: joinCheck.asSpectator,
          joinedMidGame: curState.matchInProgress,
        };
        /**
         * 処理名: ゲストイベント受信処理
         * @param ev メッセージイベント
         */
        session.eventChannel.onmessage = (ev) => {
          ctx.handleHostGuestMessage(
            ov,
            hostSession,
            ev.data,
            syncParticipants,
            broadcastSystemMessage,
            broadcastLobbyChat,
          );
        };

        curState.hostSessions.push(hostSession);
        if (!joinCheck.asSpectator) {
          session.eventChannel.send(JSON.stringify({ type: 'lobby_settings', settings: currentSettings }));
        }
        syncParticipants();
      },
      /**
       * 処理名: ゲスト退出時ハンドラ
       * @param trysteroPeerId 退出したゲストのP2PピアID
       */
      onGuestLeave: (trysteroPeerId) => {
        const { hostSessions } = ctx.getState();
        const idx = hostSessions.findIndex((hs) => hs.trysteroPeerId === trysteroPeerId);
        if (idx >= 0) {
          const removed = hostSessions[idx];
          hostSessions.splice(idx, 1);
          ctx.handleGuestMatchDeparture(removed);
          syncParticipants();
          if (removed.announcedJoin) {
            broadcastSystemMessage(`${removed.guestName ?? removed.peerId} が退出しました。`);
          }
        }
      },
      /**
       * 処理名: ホスト通信診断更新ハンドラ
       * @param diag 最新の通信診断スナップショット
       */
      onDiagnostics: (diag) => {
        hostConnPanel.update(diag);
      },
    });
    ctx.setState({ activeRoom: newRoom });
  };

  const latest = ctx.getState();
  if (latest.activeRoom && latest.activeRoomId && latest.activeInviteUrl && latest.activeQrDataUrl) {
    renderLobbyInviteCard(out, latest.activeRoomId, latest.activeInviteUrl, latest.activeQrDataUrl);
    const currentDiag = latest.activeRoom.getDiagnostics?.();
    if (currentDiag) {
      hostConnPanel.update(currentDiag);
    }
    syncLobbySettings();
    syncParticipants();
  } else {
    void openHostRoom();
  }
}
