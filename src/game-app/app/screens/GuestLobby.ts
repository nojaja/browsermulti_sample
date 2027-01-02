import { formatLobbySettingsRows } from '../../net/LobbyState';
import { joinGuestRoom, normalizeRoomId, type PeerMessageChannel } from '../../net/RoomSignaling';
import { ConnectionStatusPanel } from '../../ui/ConnectionStatusPanel';
import { LobbyRoomPanel } from '../../ui/LobbyRoomPanel';
import { type LobbyScreenContext, leaveLobbyToTitle } from './LobbyContext';

/**
 * 入力欄・表示切替・名前変更を登録して現在のルーム ID を保持する。
 * @param ctx ロビー操作
 * @param prefillRoomId 初期ルーム ID
 * @param alreadyConnected 接続済みか
 * @param getEventChannel 名前変更の通知先
 * @returns 接続の操作対象とルーム ID の読み取り
 */
function mountGuestForm(
  ctx: LobbyScreenContext,
  prefillRoomId: string,
  alreadyConnected: boolean,
  getEventChannel: () => PeerMessageChannel<string> | null,
) {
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

  return {
    ov,
    guestPanelEl,
    settingsPanelEl,
    statusEl,
    guestConnPanel,
    roomInput,
    joinBtn,
    /** @returns マスク前のルーム ID */
    readRoomId: () => rawRoomId,
  };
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
  const { ov, guestPanelEl, settingsPanelEl, statusEl, guestConnPanel, roomInput, joinBtn, readRoomId } =
    mountGuestForm(ctx, prefillRoomId, alreadyConnected, getEventChannel);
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
    let raw = readRoomId();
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
