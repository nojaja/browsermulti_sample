import QRCode from 'qrcode';
import { DEFAULT_START_TIME, normalizeStartTime, type StartTimeSetting } from '../../../domain/vfx/dayCycle';
import { loadMapCatalog, MAPS } from '../../../map/MapData';
import { listOpfsMaps } from '../../../map/opfsMapStorage';
import { type MapId, PLAYER_COLORS } from '../../game/constants';
import type { GameMode, MatchConfig } from '../../game/rules/GameRules';
import { canAcceptGuestJoin, formatLobbySettingsRows, type LobbyMatchSettings } from '../../net/LobbyState';
import {
  type ActiveRoomHandle,
  buildInviteUrl,
  createHostRoom,
  generateRoomId,
  joinGuestRoom,
  normalizeRoomId,
  type PeerChannelSession,
  type PeerMessageChannel,
} from '../../net/RoomSignaling';
import { ConnectionStatusPanel } from '../../ui/ConnectionStatusPanel';
import { type LobbyChatMessage, type LobbyParticipant, LobbyRoomPanel } from '../../ui/LobbyRoomPanel';
import type { HostLobbySettings, StorageService } from '../StorageService';
import {
  buildMaxGuestOptionsHtml,
  buildStartTimeOptionsHtml,
  copyWithFeedback,
  selectedAttr,
} from './SettingsAndResultScreens';

const SEL_MAX_GUESTS = '#sel-max-guests';
const SEL_HOST_MODE = '#sel-host-mode';
const SEL_MID_JOIN = '#sel-mid-join';
const SEL_RECORD = '#sel-record';

/**
 * 処理名: ON/OFF セレクト判定
 * 処理概要: 値 '1' が選ばれている ON/OFF セレクトかを返す。要素が無い画面（ソロ設定画面のホスト専用項目など）では false。
 * @param ov ロビーオーバーレイ要素
 * @param selector 対象セレクトのセレクタ
 * @returns ON が選ばれていれば true
 */
function isSelectOn(ov: HTMLDivElement, selector: string): boolean {
  return (ov.querySelector(selector) as HTMLSelectElement | null)?.value === '1';
}

/**
 * ホストが保持するゲストセッション情報
 */
export interface HostSessionEntry {
  peerId: string;
  trysteroPeerId: string;
  session: PeerChannelSession;
  guestName?: string;
  guestColorIndex?: number;
  announcedJoin: boolean;
  isSpectator: boolean;
  /** 試合開始後に途中参加したゲストかどうか（P2Pマップ配布の開始前限定判定用） */
  joinedMidGame?: boolean;
}

/**
 * ロビー画面・ゲスト参加画面の描画に必要なアプリ側コンテキスト
 */
export interface LobbyScreenContext {
  storage: StorageService;
  /** 隠しモード（?hidden=1）か（replay_and_free_camera_spec §1） */
  hiddenMode?: boolean;
  createOverlay: (html: string) => HTMLDivElement;
  buildKeyControlsHelpHtml: () => string;
  showTitleScreen: () => void;
  startMatchAsHost: (config: MatchConfig, botCount: number, hostSpectator: boolean, recordReplay?: boolean) => void;
  /** 選んだリプレイファイルの再生を始める（隠しモードのみ。§3.1） */
  startReplayFromFile?: (file: File) => void;
  setupGuestReceivers: () => void;
  handleHostGuestMessage: (
    ov: HTMLDivElement,
    hostSession: HostSessionEntry,
    raw: unknown,
    syncParticipants: () => void,
    broadcastSystemMessage: (text: string) => void,
    broadcastLobbyChat: (msg: LobbyChatMessage) => void,
  ) => void;
  handleGuestMatchDeparture: (removed: HostSessionEntry) => void;
  getState: () => {
    hostSessions: HostSessionEntry[];
    activeRoom: ActiveRoomHandle | null;
    activeRoomId: string | null;
    activeInviteUrl: string | null;
    activeQrDataUrl: string | null;
    matchInProgress: boolean;
    allowMidGameJoin: boolean;
  };
  setState: (patch: {
    isMultiplayerHost?: boolean;
    allowMidGameJoin?: boolean;
    lobbyPanel?: LobbyRoomPanel | null;
    onGuestLobbyConnected?: (() => void) | null;
    onGuestSettingsReceived?: ((settings: LobbyMatchSettings) => void) | null;
    onGuestKicked?: ((reason: string) => void) | null;
    hostSessions?: HostSessionEntry[];
    activeRoom?: ActiveRoomHandle | null;
    activeRoomId?: string | null;
    activeInviteUrl?: string | null;
    activeQrDataUrl?: string | null;
    guestStateChannel?: PeerMessageChannel<ArrayBuffer> | null;
    guestEventChannel?: PeerMessageChannel<string> | null;
    isGuest?: boolean;
  }) => void;
}

/** ホストロビーの「記録」（隠しモードのみ・ホストだけが持ちゲストへ送らない。replay_and_free_camera_spec §2.1） */
const RECORD_FIELD_HTML = `
       <div class="field">
         <label>記録</label>
         <select id="sel-record">
           <option value="0" selected>OFF</option>
           <option value="1">ON（リザルトでリプレイを保存）</option>
         </select>
       </div>`;

/**
 * ロビー画面HTMLの構築
 * ソロ／ホストロビー設定画面のマークアップ文字列を生成する。
 * @param isMultiplayerHost マルチプレイホストかどうか
 * @param initial 初期設定値（保存済みまたはデフォルト）
 * @param hostName ホストのプレイヤー名
 * @param keyControlsHelpHtml 操作説明HTML
 * @param hiddenMode 隠しモードか（ホストロビーの「記録」・マッチ設定の「リプレイ再生」を表示する）
 * @returns ロビー画面のHTML文字列
 */
export function buildLobbyOverlayHtml(
  isMultiplayerHost: boolean,
  initial: HostLobbySettings,
  hostName: string,
  keyControlsHelpHtml: string,
  hiddenMode = false,
): string {
  const mapOptions = MAPS.map(
    (m) => `<option value="${m.id}" ${selectedAttr(m.id === initial.mapId)}>${m.name}</option>`,
  ).join('');
  const title = isMultiplayerHost ? '📡 ホストロビー設定' : '🚗 マッチ設定（1人 / Bot戦）';
  const hostNameField = isMultiplayerHost
    ? `<div class="field" style="margin-bottom:10px">
         <label>自分のプレイヤー名（フォーカスアウトで反映）</label>
         <input id="inp-host-name" type="text" maxlength="16" value="${hostName}" style="width:100%" />
       </div>`
    : '';
  const recordField = hiddenMode ? RECORD_FIELD_HTML : '';
  const hostFields = isMultiplayerHost
    ? `<div class="field">
         <label>最大ゲスト数</label>
         <select id="sel-max-guests">${buildMaxGuestOptionsHtml(initial.maxGuests)}</select>
       </div>
       <div class="field">
         <label>ホスト参加形態</label>
         <select id="sel-host-mode">
           <option value="0" ${selectedAttr(!initial.hostSpectator)}>プレイヤーとして参加</option>
           <option value="1" ${selectedAttr(Boolean(initial.hostSpectator))}>参照モード（観戦のみ）</option>
         </select>
       </div>
       <div class="field">
         <label>途中参加</label>
         <select id="sel-mid-join">
           <option value="0" ${selectedAttr(!initial.allowMidGameJoin)}>OFF（開始後は参照モード）</option>
           <option value="1" ${selectedAttr(Boolean(initial.allowMidGameJoin))}>ON（途中から即時参加）</option>
         </select>
       </div>${recordField}`
    : '';
  // 隠しモードのマッチ設定（1人 / Bot戦）だけにリプレイ再生を置く（replay_and_free_camera_spec §3.1）
  const replayButton =
    hiddenMode && !isMultiplayerHost ? '<button id="btn-replay-play" class="btn">🎞 リプレイ再生</button>' : '';
  const inviteSection = isMultiplayerHost
    ? `<div id="host-connection-panel"></div>
       <div id="host-lobby-panel"></div>
       <div id="invite-area" style="margin-bottom:12px">
         <div id="invite-output"></div>
       </div>`
    : '';

  return `
    <h2 style="margin-bottom:12px">${title}</h2>
    ${hostNameField}
    <div class="form-grid">
      <div class="field">
        <label>マップ</label>
        <select id="sel-map">${mapOptions}</select>
      </div>
      <div class="field">
        <label>ゲームモード</label>
        <select id="sel-mode">
          <option value="points" ${selectedAttr(initial.mode === 'points')}>Points（スコア戦）</option>
          <option value="frag" ${selectedAttr(initial.mode === 'frag')}>Frag（キル数戦）</option>
          <option value="tag" ${selectedAttr(initial.mode === 'tag')}>Tag（鬼ごっこ）</option>
        </select>
      </div>
      <div class="field">
        <label>AI Bot 数</label>
        <select id="sel-bots">
          <option value="0" ${selectedAttr(initial.botCount === 0)}>0体（完全ソロ）</option>
          <option value="2" ${selectedAttr(initial.botCount === 2)}>2体</option>
          <option value="3" ${selectedAttr(initial.botCount === 3)}>3体</option>
          <option value="5" ${selectedAttr(initial.botCount === 5)}>5体（フル6人）</option>
        </select>
      </div>
      <div class="field">
        <label>制限時間</label>
        <select id="sel-time">
          <option value="180" ${selectedAttr(initial.timeLimitSec === 180)}>3分</option>
          <option value="300" ${selectedAttr(initial.timeLimitSec === 300)}>5分</option>
          <option value="600" ${selectedAttr(initial.timeLimitSec === 600)}>10分</option>
          <option value="0" ${selectedAttr(initial.timeLimitSec === 0)}>無制限</option>
        </select>
      </div>
      <div class="field">
        <label>警察（手配度）</label>
        <select id="sel-cops">
          <option value="1" ${selectedAttr(initial.copsEnabled)}>ON</option>
          <option value="0" ${selectedAttr(!initial.copsEnabled)}>OFF</option>
        </select>
      </div>
      <div class="field">
        <label>開始時間</label>
        <select id="sel-start-time">${buildStartTimeOptionsHtml(normalizeStartTime(initial.startTime))}</select>
      </div>
      <div class="field">
        <label>勝利規定値</label>
        <input id="inp-target" type="number" value="${initial.targetValue}" min="0" step="1000" />
      </div>
      ${hostFields}
    </div>
    ${inviteSection}
    ${keyControlsHelpHtml}
    <div class="btn-stack">
      <button id="btn-start-match" class="btn btn-primary">▶ ゲーム開始</button>
      ${replayButton}
      <button id="btn-back" class="btn">${isMultiplayerHost ? '🚪 ルームを解散' : '← 戻る'}</button>
    </div>
  `;
}

/**
 * 基本ロビー設定の読み取り
 * オーバーレイ内の共通セレクト・入力要素からマッチ基本設定を取得する。
 * @param ov ロビーオーバーレイ要素
 * @returns マップ・モード・Bot数・制限時間・警察有無・目標値・開始時間
 */
export function readBaseSetupValues(ov: HTMLDivElement): {
  mapId: MapId;
  mode: GameMode;
  botCount: number;
  timeLimitSec: number;
  copsEnabled: boolean;
  targetValue: number;
  startTime: StartTimeSetting;
} {
  const mapId = (ov.querySelector('#sel-map') as HTMLSelectElement).value as MapId;
  const mode = (ov.querySelector('#sel-mode') as HTMLSelectElement).value as GameMode;
  const botCount = Number((ov.querySelector('#sel-bots') as HTMLSelectElement).value);
  const timeLimitSec = Number((ov.querySelector('#sel-time') as HTMLSelectElement).value);
  const copsEnabled = (ov.querySelector('#sel-cops') as HTMLSelectElement).value === '1';
  const targetValue = Number((ov.querySelector('#inp-target') as HTMLInputElement).value);
  const startTime = normalizeStartTime((ov.querySelector('#sel-start-time') as HTMLSelectElement | null)?.value);
  return { mapId, mode, botCount, timeLimitSec, copsEnabled, targetValue, startTime };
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

  /**
   * 処理名: 参加者一覧同期
   */
  const syncParticipants = () => {
    const hostSpectator = isSelectOn(ov, SEL_HOST_MODE);
    const participants: LobbyParticipant[] = [
      {
        id: 'p1',
        name: hostSpectator ? `${hostName} (参照)` : hostName,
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
      broadcastLobbyChat({ senderId: 'p1', senderName: hostName, colorHex: hostColor, text });
    },
    { onKick: kickGuestById },
  );
  syncParticipants();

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

/**
 * 処理名: ロビー画面表示
 * 処理概要: ソロ対戦またはマルチホスト用のルール設定・招待・参加者管理画面を描画する。
 * @param ctx ロビー画面コンテキスト
 * @param isMultiplayerHost マルチプレイホストモードか否か
 */
export function renderLobbyScreen(ctx: LobbyScreenContext, isMultiplayerHost: boolean): void {
  ctx.setState({ isMultiplayerHost });
  const profile = ctx.storage.loadProfile();
  const hostSaved = isMultiplayerHost ? ctx.storage.loadHostLobbySettings() : null;
  const initial: HostLobbySettings = hostSaved ?? {
    mapId: profile.lastMapId,
    mode: 'points',
    botCount: 2,
    timeLimitSec: 300,
    copsEnabled: true,
    targetValue: 50000,
    maxGuests: 5,
    hostSpectator: false,
    allowMidGameJoin: false,
    startTime: DEFAULT_START_TIME,
  };

  const ov = ctx.createOverlay(
    buildLobbyOverlayHtml(
      isMultiplayerHost,
      initial,
      profile.name,
      ctx.buildKeyControlsHelpHtml(),
      Boolean(ctx.hiddenMode),
    ),
  );
  bindReplayPlayButton(ctx, ov);
  void Promise.all([
    loadMapCatalog(),
    isMultiplayerHost ? listOpfsMaps('custom').catch(() => []) : Promise.resolve([]),
  ]).then(([catalog, opfsMaps]) => {
    const sel = ov.querySelector('#sel-map') as HTMLSelectElement | null;
    if (!sel) return;
    const prev = sel.value || initial.mapId;
    const stdOptions = catalog
      .map((m) => `<option value="${m.id}" ${selectedAttr(m.id === prev)}>${m.name}</option>`)
      .join('');
    if (opfsMaps.length === 0) {
      sel.innerHTML = stdOptions;
      return;
    }
    const opfsOptions = opfsMaps
      .map((m) => `<option value="${m.id}" ${selectedAttr(m.id === prev)}>[OPFS] ${m.name} (${m.id})</option>`)
      .join('');
    sel.innerHTML = `<optgroup label="標準マップ">${stdOptions}</optgroup><optgroup label="OPFS保存マップ">${opfsOptions}</optgroup>`;
  });

  if (isMultiplayerHost) {
    setupHostLobbyControls(ctx, ov, profile.name, profile.colorIndex);
  }

  ov.querySelector('#btn-start-match')?.addEventListener('click', () => {
    const { mapId, mode, botCount, timeLimitSec, copsEnabled, targetValue, startTime } = readBaseSetupValues(ov);
    // ホスト専用項目はソロ設定画面に描画されないため、要素が無ければ OFF 扱いになる
    const hostSpectator = isSelectOn(ov, SEL_HOST_MODE);
    const allowMidGameJoin = isSelectOn(ov, SEL_MID_JOIN);
    ctx.setState({ allowMidGameJoin });

    const activeGuestsCount = ctx.getState().hostSessions.filter((hs) => !hs.isSpectator).length;
    if (hostSpectator && botCount === 0 && activeGuestsCount === 0) {
      alert('参照モードでは、ゲスト1名以上または AI Bot 1体以上が必要です。');
      return;
    }
    if (mode === 'tag' && botCount + activeGuestsCount + (hostSpectator ? 0 : 1) < 2) {
      alert('Tagモードは最低2名のプレイヤーが必要です。');
      return;
    }

    ctx.storage.saveProfile({ ...profile, lastMapId: mapId });
    if (isMultiplayerHost) {
      const maxGuests = Number((ov.querySelector(SEL_MAX_GUESTS) as HTMLSelectElement).value);
      ctx.storage.saveHostLobbySettings({
        mapId,
        mode,
        botCount,
        timeLimitSec,
        copsEnabled,
        targetValue,
        maxGuests,
        hostSpectator,
        allowMidGameJoin,
        startTime,
      });
    }
    const recordReplay = isSelectOn(ov, SEL_RECORD);
    ctx.startMatchAsHost(
      { mode, mapId, targetValue, timeLimitSec, copsEnabled, maxWantedLevel: 4, startTime },
      botCount,
      hostSpectator,
      recordReplay,
    );
  });

  ov.querySelector('#btn-back')?.addEventListener('click', () => {
    leaveLobbyToTitle(ctx, true);
  });
}

/**
 * 「リプレイ再生」ボタンの紐付け（押すとファイル選択を開き、選んだファイルの再生を始める。§3.1）
 * @param ctx ロビー画面コンテキスト
 * @param ov ロビーオーバーレイ要素
 */
function bindReplayPlayButton(ctx: LobbyScreenContext, ov: HTMLDivElement): void {
  ov.querySelector('#btn-replay-play')?.addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.tctreplay';
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      if (file) ctx.startReplayFromFile?.(file);
    });
    input.click();
  });
}

/**
 * ルームを退出してロビー関連の状態をクリアし、タイトル画面へ戻る。
 * @param ctx ロビー画面コンテキスト
 * @param clearHostSessions ホストセッション配列もクリアする場合は true
 */
function leaveLobbyToTitle(ctx: LobbyScreenContext, clearHostSessions: boolean): void {
  const st = ctx.getState();
  if (st.activeRoom) {
    void st.activeRoom.leave();
  }
  ctx.setState({
    lobbyPanel: null,
    onGuestLobbyConnected: null,
    onGuestSettingsReceived: null,
    onGuestKicked: null,
    activeRoom: null,
    ...(clearHostSessions ? { hostSessions: [] } : {}),
  });
  ctx.showTitleScreen();
}

/**
 * ゲスト参加画面のホスト切断時処理
 * @param ctx ロビー画面コンテキスト
 * @param lobbyPanel ロビーパネル参照取得関数
 * @param statusEl ステータス表示要素
 * @param joinBtn ルームに参加ボタン
 * @param roomInput ルームID入力欄
 */
export function handleGuestHostDisconnected(
  ctx: LobbyScreenContext,
  lobbyPanel: LobbyRoomPanel,
  statusEl: HTMLDivElement,
  joinBtn: HTMLButtonElement,
  roomInput: HTMLInputElement,
): void {
  statusEl.innerHTML = '<p style="font-size:0.8rem;color:#f87171">ホストから切断されました。</p>';
  lobbyPanel.addSystemMessage('ホストから切断されました。');
  joinBtn.hidden = false;
  roomInput.readOnly = false;
  ctx.setState({
    guestStateChannel: null,
    guestEventChannel: null,
    isGuest: false,
  });
}

/**
 * 処理名: ゲスト参加画面表示
 * @param ctx ロビー画面コンテキスト
 * @param prefillRoomId 初期入力するルームID（URLハッシュ等から取得）
 * @param alreadyConnected 既にホストへ接続済みかどうか
 * @param getEventChannel ゲストイベントチャネル取得関数
 */
export function renderGuestJoinScreen(
  ctx: LobbyScreenContext,
  prefillRoomId: string,
  alreadyConnected: boolean,
  getEventChannel: () => PeerMessageChannel<string> | null,
): void {
  const profile = ctx.storage.loadProfile();
  let rawRoomId = prefillRoomId;
  let roomIdVisible = false;
  /**
   * ルームID文字列のマスク変換
   * @param val 元のルームID文字列
   * @returns 文字数分の `*` 文字列
   */
  const maskRoomValue = (val: string) => '*'.repeat(val.length);

  const ov = ctx.createOverlay(`
    <h2 style="margin-bottom:12px">🔗 ルームに参加（P2P）</h2>
    <div class="field" style="margin-bottom:10px">
      <label>自分のプレイヤー名（フォーカスアウトで反映）</label>
      <input id="inp-guest-name" type="text" maxlength="16" value="${profile.name}" style="width:100%" />
    </div>
    <div class="field" style="margin-bottom:10px">
      <label>ホストからのルームID（または招待URL）</label>
      <div style="display:flex;gap:6px;align-items:center">
        <input id="inp-room-id" type="text" placeholder="例: K7M2P9 または #room=K7M2P9 URL" value="${maskRoomValue(prefillRoomId)}" ${alreadyConnected ? 'readonly' : ''} style="flex:1;min-width:120px;font-family:monospace;font-size:1rem;letter-spacing:0.08em" />
        <button id="btn-toggle-join-room-id" class="btn" type="button" style="white-space:nowrap">👁️ 表示</button>
      </div>
    </div>
    <button id="btn-join-room" class="btn btn-primary" style="width:100%;margin-bottom:10px" ${alreadyConnected ? 'hidden' : ''}>🚪 ルームに参加</button>
    <div id="join-status"></div>
    <div id="guest-connection-panel"></div>
    <div id="guest-room-settings" style="display:none;margin-top:8px"></div>
    <div id="guest-lobby-panel" style="display:none;margin-top:10px"></div>
    ${ctx.buildKeyControlsHelpHtml()}
    <button id="btn-back" class="btn" style="width:100%;margin-top:8px">🏠 タイトルへ戻る</button>
  `);

  const guestPanelEl = ov.querySelector('#guest-lobby-panel') as HTMLDivElement;
  const settingsPanelEl = ov.querySelector('#guest-room-settings') as HTMLDivElement;
  const statusEl = ov.querySelector('#join-status') as HTMLDivElement;
  const guestConnPanelEl = ov.querySelector('#guest-connection-panel') as HTMLDivElement | null;
  const guestConnPanel = new ConnectionStatusPanel();
  if (guestConnPanelEl) {
    guestConnPanel.mount(guestConnPanelEl);
  }
  const roomInput = ov.querySelector('#inp-room-id') as HTMLInputElement;
  const toggleRoomBtn = ov.querySelector('#btn-toggle-join-room-id') as HTMLButtonElement;
  const joinBtn = ov.querySelector('#btn-join-room') as HTMLButtonElement;
  const guestNameInput = ov.querySelector('#inp-guest-name') as HTMLInputElement;

  roomInput.addEventListener('input', () => {
    if (roomIdVisible) {
      rawRoomId = roomInput.value;
      return;
    }
    const cur = roomInput.value;
    const unmasked = cur.replace(/\*/g, '');
    if (unmasked.length > 0) {
      rawRoomId = unmasked;
    } else {
      // マスク文字だけが残った場合は削除された分だけ末尾を切り詰める（長さが同じなら変化なし）
      rawRoomId = rawRoomId.slice(0, cur.length);
    }
    roomInput.value = maskRoomValue(rawRoomId);
  });

  toggleRoomBtn.addEventListener('click', () => {
    roomIdVisible = !roomIdVisible;
    roomInput.value = roomIdVisible ? rawRoomId : maskRoomValue(rawRoomId);
    toggleRoomBtn.textContent = roomIdVisible ? '🙈 非表示' : '👁️ 表示';
  });

  /**
   * 処理名: ゲスト名変更適用
   */
  const applyGuestRename = () => {
    const nextName = guestNameInput.value.trim().slice(0, 16);
    const latest = ctx.storage.loadProfile();
    if (!nextName) {
      guestNameInput.value = latest.name;
      return;
    }
    if (nextName !== latest.name) {
      ctx.storage.saveProfile({ ...latest, name: nextName });
    }
    const ch = getEventChannel();
    if (ch?.readyState === 'open') {
      ch.send(
        JSON.stringify({
          type: 'guest_profile',
          name: nextName,
          colorIndex: latest.colorIndex,
        }),
      );
    }
  };
  guestNameInput.addEventListener('blur', applyGuestRename);
  guestNameInput.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      guestNameInput.blur();
    }
  });

  const lobbyPanel = new LobbyRoomPanel();
  ctx.setState({ lobbyPanel });
  lobbyPanel.mount(guestPanelEl, (text) => {
    const ch = getEventChannel();
    if (ch?.readyState === 'open') {
      ch.send(JSON.stringify({ type: 'lobby_chat', text }));
    }
  });
  if (alreadyConnected) {
    statusEl.innerHTML = '<p style="font-size:0.82rem;color:#4ade80">✅ ホストに接続中！次のゲーム開始を待機中...</p>';
    guestPanelEl.style.display = 'block';
    const currentDiag = ctx.getState().activeRoom?.getDiagnostics?.();
    if (currentDiag) {
      guestConnPanel.update(currentDiag);
    }
  }

  ctx.setState({
    /**
     * 接続完了時の画面更新を行う。
     */
    onGuestLobbyConnected: () => {
      statusEl.innerHTML =
        '<p style="font-size:0.82rem;color:#4ade80">✅ ホストに接続しました！ゲーム開始を待機中...</p>';
      joinBtn.hidden = true;
      roomInput.readOnly = true;
      guestPanelEl.style.display = 'block';
      lobbyPanel.addSystemMessage('ホストとの接続に成功しました！ロビーチャットが利用できます。');
    },
    /**
     * 受信したロビー設定を画面へ表示する。
     * @param settings ロビー設定
     */
    onGuestSettingsReceived: (settings) => {
      const rows = formatLobbySettingsRows(settings);
      settingsPanelEl.style.display = 'block';
      settingsPanelEl.innerHTML = `
        <div class="lobby-section-title">現在のゲーム設定</div>
        <div class="lobby-settings-summary">
          ${rows.map((r) => `<div><span style="color:#94a3b8">${r.label}:</span> <strong>${r.value}</strong></div>`).join('')}
        </div>
      `;
    },
    /**
     * キック通知受信時に理由を表示して切断する。
     * @param reason キック理由
     */
    onGuestKicked: (reason) => {
      statusEl.innerHTML = `<p style="font-size:0.85rem;color:#f87171">⛔ ${reason}</p>`;
      guestPanelEl.style.display = 'none';
      settingsPanelEl.style.display = 'none';
      joinBtn.hidden = false;
      roomInput.readOnly = false;
      const st = ctx.getState();
      if (st.activeRoom) {
        void st.activeRoom.leave();
        ctx.setState({ activeRoom: null });
      }
    },
  });

  /**
   * 処理名: ルーム接続処理
   */
  const connectToRoom = async () => {
    // 前後の空白は normalizeRoomId が除去する
    let raw = rawRoomId;
    if (raw.includes('#room=')) {
      raw = raw.split('#room=')[1];
    }
    const roomId = normalizeRoomId(raw);
    if (!roomId) {
      statusEl.innerHTML = '<p style="font-size:0.8rem;color:#f87171">ルームIDを入力してください。</p>';
      guestConnPanel.clear();
      return;
    }
    ctx.setState({ activeRoomId: roomId });
    const curRoom = ctx.getState().activeRoom;
    if (curRoom) {
      await curRoom.leave();
      ctx.setState({ activeRoom: null });
    }
    statusEl.innerHTML = `<p style="font-size:0.8rem">ルーム <b>${roomId}</b> に接続中...（アンサーコード不要）</p>`;
    const joinedRoom = joinGuestRoom(roomId, {
      /**
       * 処理名: ホスト接続完了ハンドラ
       * @param stateCh 状態同期用データチャネル
       * @param eventCh イベント送受信用データチャネル
       */
      onHostConnected: (stateCh, eventCh) => {
        ctx.setState({
          guestStateChannel: stateCh,
          guestEventChannel: eventCh,
          isGuest: true,
        });
        ctx.setupGuestReceivers();
      },
      /**
       * 処理名: ホスト切断時ハンドラ
       */
      onHostDisconnected: () => {
        handleGuestHostDisconnected(ctx, lobbyPanel, statusEl, joinBtn, roomInput);
      },
      /**
       * 処理名: ゲスト通信診断更新ハンドラ
       * @param diag 最新の通信診断スナップショット
       */
      onDiagnostics: (diag) => {
        guestConnPanel.update(diag);
      },
    });
    ctx.setState({ activeRoom: joinedRoom });
  };

  ov.querySelector('#btn-join-room')?.addEventListener('click', () => {
    void connectToRoom();
  });

  ov.querySelector('#btn-back')?.addEventListener('click', () => {
    leaveLobbyToTitle(ctx, false);
  });
}
