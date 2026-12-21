import { getRelaySockets, joinRoom } from 'trystero';
import {
  type ConnectionDiagnostics,
  type ConnectionErrorInfo,
  type ConnectionRole,
  evaluateConnectionDiagnostics,
  type PeerIceSnapshot,
} from './ConnectionDiagnostics';

const ROOM_ID_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const DEFAULT_APP_ID = 'browsermulti01-tokyo-riot-v1';

export type ChannelReadyState = 'connecting' | 'open' | 'closed';

export interface PeerMessageChannel<T> {
  readonly readyState: ChannelReadyState;
  binaryType: string;
  onmessage: ((ev: { data: T }) => void) | null;
  onopen: (() => void) | null;
  onclose: (() => void) | null;
  send: (data: T) => void;
  addEventListener: (type: 'open' | 'close', listener: () => void, options?: { once?: boolean }) => void;
}

export interface PeerChannelSession {
  stateChannel: PeerMessageChannel<ArrayBuffer>;
  eventChannel: PeerMessageChannel<string>;
}

export interface RoomActionLike<T> {
  send: (data: T, options?: { target?: string }) => Promise<void>;
  onMessage: (handler: (data: T, context: { peerId: string }) => void) => () => void;
}

export interface RoomErrorLike {
  code: string;
  message: string;
  turnConfigured?: boolean;
}

export interface RoomPeerInfoLike {
  direct?: boolean;
  connection?: {
    iceConnectionState?: string;
    connectionState?: string;
  } | null;
}

export interface TrysteroRoomLike {
  makeAction: <T>(namespace: string) => RoomActionLike<T>;
  onPeerJoin: (handler: (context: { peerId: string }) => void) => () => void;
  onPeerLeave: (handler: (context: { peerId: string }) => void) => () => void;
  onError?: (handler: (error: RoomErrorLike) => unknown) => () => void;
  getPeers?: () => Record<string, RoomPeerInfoLike>;
  leave: () => Promise<void>;
}

export type RelaySocketsProvider = () => Record<string, { readyState: number }>;

export interface DiagnosticsMonitorOptions {
  relaySocketsProvider?: RelaySocketsProvider;
  pollIntervalMs?: number;
  now?: () => number;
  isOnline?: () => boolean;
}

export type RoomFactory = (config: { appId: string }, roomId: string) => TrysteroRoomLike;

/**
 * 処理名: デフォルトルームファクトリ
 * 処理概要: Trystero の joinRoom を呼び出してシグナリングルームを生成する。
 * 実装理由: テスト時にモックファクトリへ差し替え可能にしつつ本番の標準実装を提供するため。
 * @param config アプリケーションIDを含むルーム設定
 * @param roomId 参加または開設するルームID
 * @returns Trystero ルームハンドル
 */
const defaultRoomFactory: RoomFactory = (config, roomId) => joinRoom(config, roomId) as unknown as TrysteroRoomLike;

/**
 * 処理名: ArrayBuffer正規化
 * 処理概要: Uint8Array等のビューを含む受信データを独立した ArrayBuffer へ変換する。
 * 実装理由: Trystero が返す subarray の byteOffset ズレによるバイナリ解析バグを防ぐため。
 * @param data 受信したバイナリデータ
 * @returns 独立した ArrayBuffer、または変換不能時は null
 */
function toArrayBuffer(data: unknown): ArrayBuffer | null {
  if (data instanceof ArrayBuffer) return data;
  if (ArrayBuffer.isView(data)) {
    const out = new Uint8Array(data.byteLength);
    out.set(new Uint8Array(data.buffer, data.byteOffset, data.byteLength));
    return out.buffer;
  }
  return null;
}

/**
 * 処理名: Trysteroチャネルアダプタ
 * 処理概要: Trystero のアクション送受信を RTCDataChannel 互換の PeerMessageChannel インターフェースへ適合させる。
 * 実装理由: 既存のチャネルベース通信コードをサーバーレスシグナリング上でそのまま動作させるため。
 */
class TrysteroChannelAdapter<T> implements PeerMessageChannel<T> {
  private _readyState: ChannelReadyState = 'open';
  private openListeners: Array<{ fn: () => void; once: boolean }> = [];
  private closeListeners: Array<{ fn: () => void; once: boolean }> = [];

  binaryType = 'arraybuffer';
  onmessage: ((ev: { data: T }) => void) | null = null;
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;

  /**
   * 処理名: コンストラクタ
   * 処理概要: 送信コールバックを保持して開通状態のチャネルアダプタを初期化する。
   * 実装理由: ピアごとの送信関数をカプセル化し DataChannel と同じ呼び出し規約を提供するため。
   * @param sender 実際のデータ送信を行う関数
   */
  constructor(private readonly sender: (data: T) => void) {}

  /**
   * 処理名: チャネル状態取得
   * 処理概要: 現在のチャネル接続状態（connecting / open / closed）を返す。
   * 実装理由: 送信元がチャネルの有効性を確認できるようにするため。
   * @returns 現在のチャネル状態
   */
  get readyState(): ChannelReadyState {
    return this._readyState;
  }

  /**
   * 処理名: データ送信
   * 処理概要: チャネルが open 状態の場合のみ送信コールバックを実行する。
   * 実装理由: クローズ済みチャネルへの誤送信を防止するため。
   * @param data 送信するペイロード
   */
  send(data: T): void {
    if (this._readyState !== 'open') return;
    this.sender(data);
  }

  /**
   * 処理名: イベントリスナー登録
   * 処理概要: open または close イベントのリスナーを登録する（既に open なら即時発火）。
   * 実装理由: RTCDataChannel.addEventListener と互換の振る舞いを再現するため。
   * @param type イベント種別（open または close）
   * @param listener 発火時に実行するコールバック
   * @param options 1回のみ実行するか等のオプション
   * @param options.once 1回のみ実行する場合は true
   */
  addEventListener(type: 'open' | 'close', listener: () => void, options?: { once?: boolean }): void {
    const entry = { fn: listener, once: Boolean(options?.once) };
    if (type === 'open') {
      if (this._readyState === 'open') {
        listener();
        if (!entry.once) this.openListeners.push(entry);
      } else {
        this.openListeners.push(entry);
      }
    } else {
      this.closeListeners.push(entry);
    }
  }

  /**
   * 処理名: メッセージ受信発火
   * 処理概要: チャネルが開通中であれば onmessage ハンドラへ受信データを渡す。
   * 実装理由: Trystero からの受信通知をチャネル利用側へ橋渡しするため。
   * @param data 受信データ
   */
  emitMessage(data: T): void {
    if (this._readyState !== 'open') return;
    this.onmessage?.({ data });
  }

  /**
   * 処理名: チャネルクローズ
   * 処理概要: チャネル状態を closed に遷移させ、登録された close リスナーを発火する。
   * 実装理由: ピア切断やルーム退出時に利用側へ終了を通知するため。
   */
  close(): void {
    if (this._readyState === 'closed') return;
    this._readyState = 'closed';
    this.onclose?.();
    const remaining: Array<{ fn: () => void; once: boolean }> = [];
    for (const l of this.closeListeners) {
      l.fn();
      if (!l.once) remaining.push(l);
    }
    this.closeListeners = remaining;
  }
}

/**
 * 処理名: ルームID生成
 * 処理概要: 紛らわしい文字を除外した文字セットから指定長のランダムなルームIDを生成する。
 * 実装理由: プレイヤー同士が口頭やチャットで共有しやすい識別子を発行するため。
 * @param length 生成するルームIDの文字数
 * @returns 生成されたルームID文字列
 */
export function generateRoomId(length = 6): string {
  const chars: string[] = [];
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    const bytes = new Uint8Array(length);
    globalThis.crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i++) {
      chars.push(ROOM_ID_ALPHABET[bytes[i] % ROOM_ID_ALPHABET.length]);
    }
  } else {
    let seed = (Date.now() ^ 0x5f3759df) >>> 0;
    for (let i = 0; i < length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      chars.push(ROOM_ID_ALPHABET[seed % ROOM_ID_ALPHABET.length]);
    }
  }
  return chars.join('');
}

/**
 * 処理名: ルームID正規化
 * 処理概要: 空白とハイフンを除去し大文字へ統一したルームID文字列を返す。
 * 実装理由: ユーザー入力の表記揺れを吸収して確実に同じルームへ接続するため。
 * @param raw 入力された生のルームID文字列
 * @returns 正規化されたルームID文字列
 */
export function normalizeRoomId(raw: string): string {
  return raw
    .replace(/[\s-]+/g, '')
    .trim()
    .toUpperCase();
}

/**
 * 処理名: 招待URL構築
 * 処理概要: ベースURLのハッシュを除去し、正規化済みルームIDを #room= として付与する。
 * 実装理由: ワンクリックで参加可能な招待リンクを生成するため。
 * @param baseUrl 現在のページURL
 * @param roomId 招待対象のルームID
 * @returns 招待用URL文字列
 */
export function buildInviteUrl(baseUrl: string, roomId: string): string {
  const cleanBase = baseUrl.split('#')[0];
  return `${cleanBase}#room=${normalizeRoomId(roomId)}`;
}

/**
 * 処理名: ハッシュからのルームID抽出
 * 処理概要: URLハッシュ文字列の room パラメータを解析し正規化されたルームIDを返す。
 * 実装理由: 招待URLを開いた際に自動でゲスト参加画面へ遷移するため。
 * @param hash URLのハッシュ文字列
 * @returns 抽出されたルームID、または存在しない場合は null
 */
export function extractRoomIdFromHash(hash: string): string | null {
  if (!hash.startsWith('#')) return null;
  const params = new URLSearchParams(hash.slice(1));
  const raw = params.get('room');
  if (!raw) return null;
  const normalized = normalizeRoomId(raw);
  return normalized.length > 0 ? normalized : null;
}

export interface HashListenerTarget {
  location: { hash: string };
  addEventListener: (type: 'hashchange', listener: () => void) => void;
  removeEventListener: (type: 'hashchange', listener: () => void) => void;
}

/**
 * 処理名: ルームハッシュ監視登録
 * 処理概要: hashchange イベントを監視し、有効なルームIDが含まれていればコールバックを呼び出す。
 * 実装理由: 既にアプリを開いているタブで招待URLへ遷移した際も即座に参加処理を行えるようにするため。
 * @param onRoomId ルームID検出時に呼ばれるコールバック
 * @param target イベント監視対象のウィンドウ互換オブジェクト
 * @returns 監視を解除するクリーンアップ関数
 */
export function bindRoomHashListener(
  onRoomId: (roomId: string) => void,
  target: HashListenerTarget = window,
): () => void {
  /**
   * 処理名: ハッシュ変更イベントハンドラ
   * 処理概要: 現在のハッシュからルームIDを抽出し、有効であれば通知コールバックを実行する。
   * 実装理由: URL変更ごとにルームIDの有無を判定するため。
   */
  const onHashChange = () => {
    const roomId = extractRoomIdFromHash(target.location.hash);
    if (roomId) {
      onRoomId(roomId);
    }
  };
  target.addEventListener('hashchange', onHashChange);
  return () => {
    target.removeEventListener('hashchange', onHashChange);
  };
}

export interface HostRoomCallbacks {
  onGuestJoin: (peerId: string, session: PeerChannelSession) => void;
  onGuestLeave?: (peerId: string) => void;
  onDiagnostics?: (diag: ConnectionDiagnostics) => void;
}

export interface ActiveRoomHandle {
  roomId: string;
  leave: () => Promise<void>;
  kickPeer?: (peerId: string) => void;
  getDiagnostics?: () => ConnectionDiagnostics;
}

/**
 * 処理名: デフォルトリレーソケット取得
 * 処理概要: Trystero の getRelaySockets() を呼び出し、利用できない環境では空オブジェクトを返す。
 * 実装理由: テストやモック環境でも安全にリレー状態をポーリングするため。
 * @returns リレー URL をキーとする WebSocket 状態マップ
 */
function defaultRelaySocketsProvider(): Record<string, { readyState: number }> {
  try {
    return typeof getRelaySockets === 'function' ? getRelaySockets() : {};
  } catch {
    return {};
  }
}

/**
 * 処理名: オンライン状態判定
 * 処理概要: navigator.onLine が取得可能な場合はその値を、それ以外は true を返す。
 * 実装理由: Node 環境や一部ブラウザ互換環境でも安全にオフライン判定を行うため。
 * @returns オンラインなら true
 */
function defaultIsOnline(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean' ? navigator.onLine : true;
}

/**
 * 処理名: ピア ICE スナップショット抽出
 * 処理概要: room.getPeers() から各ピアの ICE/接続状態だけを軽量オブジェクトへ変換する。
 * 実装理由: ConnectionDiagnostics が RTCPeerConnection 型に依存しないよう疎結合に保つため。
 * @param room Trystero ルームハンドル
 * @returns ピアIDごとの ICE スナップショット
 */
function collectPeerIceSnapshots(room: TrysteroRoomLike): Record<string, PeerIceSnapshot> {
  const result: Record<string, PeerIceSnapshot> = {};
  if (typeof room.getPeers !== 'function') return result;
  try {
    const rawPeers = room.getPeers();
    for (const [peerId, info] of Object.entries(rawPeers)) {
      result[peerId] = {
        direct: info.direct,
        iceConnectionState: info.connection?.iceConnectionState,
        connectionState: info.connection?.connectionState,
      };
    }
  } catch {
    // ignore transient getPeers errors
  }
  return result;
}

interface DiagnosticsMonitorHandle {
  getDiagnostics: () => ConnectionDiagnostics;
  emit: () => void;
  setHostHelloReceived: (received: boolean) => void;
  setDisconnected: (disconnected: boolean) => void;
  setLastError: (error: ConnectionErrorInfo | null) => void;
  stop: () => void;
}

/**
 * 処理名: 通信診断モニター生成
 * 処理概要: リレー状態とピア ICE 状態を定期監視し、変化や経過秒数に応じて診断コールバックへ通知する。
 * 実装理由: ホスト・ゲスト双方で同一の監視・クリーンアップ処理を一元化して重複を排除するため。
 * @param role 監視対象のロール（host / guest）
 * @param roomId 正規化済みルームID
 * @param room Trystero ルームハンドル
 * @param onDiagnostics 診断スナップショット更新コールバック
 * @param options ポーリング間隔やソケット取得プロバイダのオプション
 * @returns 診断モニター操作ハンドル
 */
function createDiagnosticsMonitor(
  role: ConnectionRole,
  roomId: string,
  room: TrysteroRoomLike,
  onDiagnostics?: (diag: ConnectionDiagnostics) => void,
  options?: DiagnosticsMonitorOptions,
): DiagnosticsMonitorHandle {
  const getSockets = options?.relaySocketsProvider ?? defaultRelaySocketsProvider;
  const now = options?.now ?? Date.now;
  const isOnline = options?.isOnline ?? defaultIsOnline;
  const pollIntervalMs = options?.pollIntervalMs ?? 1000;
  const startedAt = now();

  let hostHelloReceived = false;
  let disconnected = false;
  let lastError: ConnectionErrorInfo | null = null;
  let stopped = false;

  /**
   * 処理名: 診断スナップショット算出
   * 処理概要: 現在の経過時間・リレー状態・ICE 状態から診断スナップショットを生成する。
   * 実装理由: 定期通知と画面再マウント時の即時取得の双方で利用するため。
   * @returns 通信診断スナップショット
   */
  const getDiagnostics = (): ConnectionDiagnostics =>
    evaluateConnectionDiagnostics({
      role,
      roomId,
      elapsedSec: Math.max(0, (now() - startedAt) / 1000),
      relaySockets: getSockets(),
      peers: collectPeerIceSnapshots(room),
      hostHelloReceived,
      disconnected,
      lastError,
      online: isOnline(),
    });

  /**
   * 処理名: 診断通知発火
   * 処理概要: 監視が有効であれば最新の診断スナップショットをコールバックへ渡す。
   * 実装理由: 状態遷移および定期ポーリング時に UI を同期更新するため。
   */
  const emit = () => {
    if (stopped || !onDiagnostics) return;
    onDiagnostics(getDiagnostics());
  };

  const unsubscribeError = room.onError?.((err) => {
    lastError = {
      code: err.code,
      message: err.message,
      turnConfigured: err.turnConfigured,
    };
    emit();
  });

  const timer = onDiagnostics
    ? globalThis.setInterval(() => {
        emit();
      }, pollIntervalMs)
    : null;

  emit();

  return {
    getDiagnostics,
    emit,
    /**
     * 処理名: ホスト応答受信状態更新
     * 処理概要: __host_hello__ 受信状態を更新し、受信時は直前エラーをクリアして通知する。
     * 実装理由: ゲスト接続完了時の診断パネル表示を即座に更新するため。
     * @param received 受信済みかどうか
     */
    setHostHelloReceived: (received: boolean) => {
      hostHelloReceived = received;
      if (received) lastError = null;
      emit();
    },
    /**
     * 処理名: 切断状態更新
     * 処理概要: ホスト切断状態を記録して診断通知を発火する。
     * 実装理由: 切断時に画面の診断パネルへ原因と対処方法を即反映するため。
     * @param value 切断されたかどうか
     */
    setDisconnected: (value: boolean) => {
      disconnected = value;
      emit();
    },
    /**
     * 処理名: エラー情報更新
     * 処理概要: 直近エラーを記録して診断通知を発火する。
     * 実装理由: エラー種別に応じた対処案内をリアルタイム表示するため。
     * @param error エラー情報または null
     */
    setLastError: (error: ConnectionErrorInfo | null) => {
      lastError = error;
      emit();
    },
    /**
     * 処理名: 診断監視停止
     * 処理概要: ポーリングタイマーとエラー購読を解除する。
     * 実装理由: ルーム退出後のメモリリークおよび不要な更新を防止するため。
     */
    stop: () => {
      stopped = true;
      if (timer !== null) {
        globalThis.clearInterval(timer);
      }
      unsubscribeError?.();
    },
  };
}

/**
 * 処理名: シグナリングルーム開設
 * 処理概要: ルームIDを正規化してTrysteroルームに参加し、state/event用のアクションを生成する。
 * 実装理由: ホストとゲストで共通のルーム初期化処理を一元化するため。
 * @param roomId 参加または開設するルームID
 * @param roomFactory ルーム生成ファクトリ関数
 * @returns 正規化済みID・ルーム・送信用アクション群
 */
function openSignalingRoom(roomId: string, roomFactory: RoomFactory) {
  const normalizedId = normalizeRoomId(roomId);
  const room = roomFactory({ appId: DEFAULT_APP_ID }, normalizedId);
  const stateAction = room.makeAction<ArrayBuffer>('state');
  const eventAction = room.makeAction<string>('event');
  return { normalizedId, room, stateAction, eventAction };
}

/**
 * 処理名: 安全なアクション送信ヘルパー
 * 処理概要: 切断中のピアに対する一時的な送信エラーを握りつぶして安全に送信する。
 * 実装理由: ホスト・ゲスト双方で同一の送信処理が重複していたため共通化。
 * @param action Trystero アクションオブジェクト
 * @param data 送信データ
 * @param target 宛先ピアID
 */
function sendActionSafely<T>(action: RoomActionLike<T>, data: T, target: string): void {
  void action.send(data, { target }).catch(() => {
    // ignore transient send errors on disconnecting peers
  });
}

/**
 * 処理名: ホストルーム生成
 * 処理概要: 1つのルームIDで複数ゲストを待ち受け、ピアごとの状態・イベントチャネルを管理する。
 * 実装理由: ホスト権威型マルチプレイのスター型P2P接続を構築するため。
 * @param roomId 開設するルームID
 * @param callbacks ゲスト入退出時のコールバック群
 * @param roomFactory ルーム生成ファクトリ関数
 * @param monitorOptions 診断モニターのオプション設定
 * @returns 退出・キック操作が可能なアクティブルームハンドル
 */
export function createHostRoom(
  roomId: string,
  callbacks: HostRoomCallbacks,
  roomFactory: RoomFactory = defaultRoomFactory,
  monitorOptions?: DiagnosticsMonitorOptions,
): ActiveRoomHandle {
  const { normalizedId, room, stateAction, eventAction } = openSignalingRoom(roomId, roomFactory);
  const monitor = createDiagnosticsMonitor('host', normalizedId, room, callbacks.onDiagnostics, monitorOptions);

  const peers = new Map<
    string,
    {
      stateChannel: TrysteroChannelAdapter<ArrayBuffer>;
      eventChannel: TrysteroChannelAdapter<string>;
    }
  >();

  room.onPeerJoin(({ peerId }) => {
    if (peers.has(peerId)) return;
    const stateChannel = new TrysteroChannelAdapter<ArrayBuffer>((buf) => sendActionSafely(stateAction, buf, peerId));
    const eventChannel = new TrysteroChannelAdapter<string>((text) => sendActionSafely(eventAction, text, peerId));
    peers.set(peerId, { stateChannel, eventChannel });
    sendActionSafely(eventAction, JSON.stringify({ type: '__host_hello__' }), peerId);
    callbacks.onGuestJoin(peerId, { stateChannel, eventChannel });
    monitor.emit();
  });

  room.onPeerLeave(({ peerId }) => {
    const entry = peers.get(peerId);
    if (!entry) return;
    peers.delete(peerId);
    entry.stateChannel.close();
    entry.eventChannel.close();
    callbacks.onGuestLeave?.(peerId);
    monitor.emit();
  });

  stateAction.onMessage((data, { peerId }) => {
    const buf = toArrayBuffer(data);
    if (buf) {
      peers.get(peerId)?.stateChannel.emitMessage(buf);
    }
  });

  eventAction.onMessage((data, { peerId }) => {
    if (typeof data === 'string' && data.includes('"__host_hello__"')) return;
    peers.get(peerId)?.eventChannel.emitMessage(data);
  });

  return {
    roomId: normalizedId,
    getDiagnostics: monitor.getDiagnostics,
    /**
     * 処理名: ピア強制切断
     * 処理概要: 指定ピアIDのチャネルを閉じて管理マップから削除する。
     * 実装理由: 定員超過やホスト操作によるキック時に通信チャネルを即時遮断するため。
     * @param peerId 切断対象のピアID
     */
    kickPeer: (peerId: string) => {
      const entry = peers.get(peerId);
      if (!entry) return;
      peers.delete(peerId);
      entry.stateChannel.close();
      entry.eventChannel.close();
      monitor.emit();
    },
    /**
     * 処理名: ルーム退出
     * 処理概要: 全ゲストのチャネルを閉じてTrysteroルームから離脱する。
     * 実装理由: タイトル画面への戻りやルーム再作成時にリソースを確実に解放するため。
     */
    leave: async () => {
      monitor.stop();
      for (const entry of peers.values()) {
        entry.stateChannel.close();
        entry.eventChannel.close();
      }
      peers.clear();
      await room.leave();
    },
  };
}

export interface GuestRoomCallbacks {
  onHostConnected: (stateChannel: PeerMessageChannel<ArrayBuffer>, eventChannel: PeerMessageChannel<string>) => void;
  onHostDisconnected?: () => void;
  onDiagnostics?: (diag: ConnectionDiagnostics) => void;
}

/**
 * 処理名: ゲストルーム参加
 * 処理概要: 指定ルームIDのTrysteroルームへ参加し、ホストからのhello受信を契機にチャネルを確立する。
 * 実装理由: アンサーコード交換なしでホストとのP2P通信を自動確立するため。
 * @param roomId 参加先のルームID
 * @param callbacks ホスト接続・切断時のコールバック群
 * @param roomFactory ルーム生成ファクトリ関数
 * @param monitorOptions 診断モニターのオプション設定
 * @returns 退出操作が可能なアクティブルームハンドル
 */
export function joinGuestRoom(
  roomId: string,
  callbacks: GuestRoomCallbacks,
  roomFactory: RoomFactory = defaultRoomFactory,
  monitorOptions?: DiagnosticsMonitorOptions,
): ActiveRoomHandle {
  const { normalizedId, room, stateAction, eventAction } = openSignalingRoom(roomId, roomFactory);
  const monitor = createDiagnosticsMonitor('guest', normalizedId, room, callbacks.onDiagnostics, monitorOptions);

  let hostPeerId: string | null = null;
  let stateChannel: TrysteroChannelAdapter<ArrayBuffer> | null = null;
  let eventChannel: TrysteroChannelAdapter<string> | null = null;

  eventAction.onMessage((data, { peerId }) => {
    if (typeof data === 'string') {
      try {
        const parsed = JSON.parse(data) as { type?: string };
        if (parsed?.type === '__host_hello__') {
          if (hostPeerId === peerId && stateChannel && eventChannel) {
            return;
          }
          hostPeerId = peerId;
          stateChannel = new TrysteroChannelAdapter<ArrayBuffer>((buf) => sendActionSafely(stateAction, buf, peerId));
          eventChannel = new TrysteroChannelAdapter<string>((text) => sendActionSafely(eventAction, text, peerId));
          monitor.setHostHelloReceived(true);
          callbacks.onHostConnected(stateChannel, eventChannel);
          return;
        }
      } catch {
        // non-JSON payload, fall through
      }
    }
    if (peerId === hostPeerId) {
      eventChannel?.emitMessage(data);
    }
  });

  stateAction.onMessage((data, { peerId }) => {
    if (peerId === hostPeerId) {
      const buf = toArrayBuffer(data);
      if (buf) {
        stateChannel?.emitMessage(buf);
      }
    }
  });

  room.onPeerLeave(({ peerId }) => {
    if (peerId !== hostPeerId) return;
    hostPeerId = null;
    stateChannel?.close();
    eventChannel?.close();
    monitor.setDisconnected(true);
    callbacks.onHostDisconnected?.();
  });

  return {
    roomId: normalizedId,
    getDiagnostics: monitor.getDiagnostics,
    /**
     * 処理名: ルーム退出
     * 処理概要: ホストとのチャネルを閉じてTrysteroルームから離脱する。
     * 実装理由: 参加キャンセルや試合終了後の画面遷移時に接続をクリーンアップするため。
     */
    leave: async () => {
      monitor.stop();
      hostPeerId = null;
      stateChannel?.close();
      eventChannel?.close();
      await room.leave();
    },
  };
}
