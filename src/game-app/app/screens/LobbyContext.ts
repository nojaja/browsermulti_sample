import type { MatchConfig } from '../../game/rules/GameRules';
import { type LobbyMatchSettings } from '../../net/LobbyState';
import { type ActiveRoomHandle, type PeerChannelSession, type PeerMessageChannel } from '../../net/RoomSignaling';
import { type LobbyChatMessage, LobbyRoomPanel } from '../../ui/LobbyRoomPanel';
import type { StorageService } from '../StorageService';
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
  /** 隠しモード（?hidden=1）か（replay_and_free_camera.md §1） */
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
/**
 * ルームを退出してロビー関連の状態をクリアし、タイトル画面へ戻る。
 * @param ctx ロビー画面コンテキスト
 * @param clearHostSessions ホストセッション配列もクリアする場合は true
 */
export function leaveLobbyToTitle(ctx: LobbyScreenContext, clearHostSessions: boolean): void {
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
