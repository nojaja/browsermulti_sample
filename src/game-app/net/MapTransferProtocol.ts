/** P2P マップ配布時の1チャンクあたりの最大生バイト数 (WebRTC DataChannel 安全サイズ) */
export const MAP_TRANSFER_CHUNK_BYTES = 16384;

/** マップ転送結果 */
export type MapTransferResult = { waitLobby: false; data: Uint8Array } | { waitLobby: true; reason: string };

/**
 * バイト配列を Base64 文字列へ変換する
 * @param bytes バイト配列
 * @returns Base64 文字列
 */
function bytesToBase64(bytes: Uint8Array): string {
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
}

/**
 * Base64 文字列をバイト配列へ変換する
 * @param b64 Base64 文字列
 * @returns バイト配列
 */
function base64ToBytes(b64: string): Uint8Array {
  return Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
}

/**
 * 総バイト数を送信チャンクの [開始, 終了) 範囲へ分割する（空データでも空チャンクを1件返す）
 * @param totalBytes 総バイト数
 * @returns 送信順のバイト範囲配列
 */
function splitChunkRanges(totalBytes: number): Array<[number, number]> {
  const ranges: Array<[number, number]> = [];
  for (let start = 0; start < totalBytes; start += MAP_TRANSFER_CHUNK_BYTES) {
    ranges.push([start, Math.min(totalBytes, start + MAP_TRANSFER_CHUNK_BYTES)]);
  }
  return ranges.length > 0 ? ranges : [[0, 0]];
}

/**
 * tar.gz バイナリを P2P 送信用 JSON メッセージ群（start / chunk[] / end）へエンコードする
 * @param mapId マップ ID
 * @param tarGzBytes tar.gz バイト列
 * @returns 送信順の JSON 文字列配列
 */
export function encodeMapTransferMessages(mapId: string, tarGzBytes: Uint8Array): string[] {
  const totalBytes = tarGzBytes.byteLength;
  const ranges = splitChunkRanges(totalBytes);
  const totalChunks = ranges.length;
  const messages: string[] = [
    JSON.stringify({
      type: 'map_transfer_start',
      mapId,
      totalBytes,
      totalChunks,
    }),
  ];

  ranges.forEach(([start, end], index) => {
    messages.push(
      JSON.stringify({
        type: 'map_transfer_chunk',
        mapId,
        index,
        dataBase64: bytesToBase64(tarGzBytes.subarray(start, end)),
      }),
    );
  });

  messages.push(
    JSON.stringify({
      type: 'map_transfer_end',
      mapId,
    }),
  );
  return messages;
}

interface PendingTransfer {
  mapId: string;
  totalBytes: number;
  totalChunks: number;
  chunks: Array<Uint8Array | null>;
  receivedCount: number;
  resolve: (result: MapTransferResult) => void;
  reject: (err: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

/**
 * ゲスト側でホストからの tar.gz マップチャンク受信とロビー待機通知を管理するレシーバー
 */
export class MapTransferReceiver {
  private readonly pending = new Map<string, PendingTransfer>();

  /**
   * 応答待ちの転送要求数（完了・タイムアウト・キャンセルした要求は含まない）
   * @returns 待機中の要求数
   */
  get pendingCount(): number {
    return this.pending.size;
  }

  /**
   * ホストへ `map_request` を送信し、tar.gz 配布完了またはロビー待機通知まで待機する
   * @param mapId 要求するマップ ID
   * @param sendFn JSON メッセージ送信関数
   * @param timeoutMs タイムアウト (ms)
   * @returns 転送結果（バイナリまたはロビー待機通知）
   */
  waitForMap(mapId: string, sendFn: (json: string) => void, timeoutMs = 30000): Promise<MapTransferResult> {
    this.release(mapId);

    return new Promise<MapTransferResult>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(mapId);
        reject(new Error(`Map transfer timed out for "${mapId}"`));
      }, timeoutMs);

      this.pending.set(mapId, {
        mapId,
        totalBytes: 0,
        totalChunks: 0,
        chunks: [],
        receivedCount: 0,
        resolve,
        reject,
        timer,
      });

      sendFn(JSON.stringify({ type: 'map_request', mapId }));
    });
  }

  /**
   * 受信した JSON イベントメッセージを処理する
   * @param msg パース済み JSON オブジェクト
   * @returns マップ転送関連メッセージだった場合は true
   */
  handleMessage(msg: Record<string, unknown>): boolean {
    const type = msg.type;
    if (
      type !== 'map_transfer_start' &&
      type !== 'map_transfer_chunk' &&
      type !== 'map_transfer_end' &&
      type !== 'map_wait_lobby'
    ) {
      return false;
    }

    const mapId = typeof msg.mapId === 'string' ? msg.mapId : '';
    const state = this.pending.get(mapId);
    if (!state) return true;

    if (type === 'map_wait_lobby') {
      this.finishWithWaitLobby(mapId, state, msg);
    } else if (type === 'map_transfer_start') {
      this.handleTransferStart(state, msg);
    } else if (type === 'map_transfer_chunk') {
      this.handleTransferChunk(state, msg);
    } else {
      this.finishTransfer(mapId, state);
    }
    return true;
  }

  /**
   * ロビー待機通知で転送待機を終了する
   * @param mapId マップ ID
   * @param state 進行中転送状態
   * @param msg 受信メッセージ
   */
  private finishWithWaitLobby(mapId: string, state: PendingTransfer, msg: Record<string, unknown>): void {
    this.release(mapId);
    state.resolve({
      waitLobby: true,
      reason: typeof msg.reason === 'string' ? msg.reason : 'match_in_progress',
    });
  }

  /**
   * 転送開始メタ情報を初期化する
   * @param state 進行中転送状態
   * @param msg 受信メッセージ
   */
  private handleTransferStart(state: PendingTransfer, msg: Record<string, unknown>): void {
    state.totalBytes = Number(msg.totalBytes ?? 0);
    state.totalChunks = Math.max(1, Number(msg.totalChunks ?? 1));
    state.chunks = new Array<Uint8Array | null>(state.totalChunks).fill(null);
    state.receivedCount = 0;
  }

  /**
   * 受信チャンク1件を格納する
   * @param state 進行中転送状態
   * @param msg 受信メッセージ
   */
  private handleTransferChunk(state: PendingTransfer, msg: Record<string, unknown>): void {
    const idx = Number(msg.index ?? -1);
    const b64 = typeof msg.dataBase64 === 'string' ? msg.dataBase64 : '';
    // chunks は totalChunks 長の null 埋め配列なので、範囲外・非整数・受信済みの index はここで除外される
    if (state.chunks[idx] === null) {
      state.chunks[idx] = base64ToBytes(b64);
      state.receivedCount++;
    }
  }

  /**
   * 受信済みチャンクを結合して完了通知する
   * @param mapId マップ ID
   * @param state 進行中転送状態
   */
  private finishTransfer(mapId: string, state: PendingTransfer): void {
    this.release(mapId);
    if (state.receivedCount < state.totalChunks) {
      state.reject(new Error(`Incomplete map transfer for "${mapId}"`));
      return;
    }
    const assembled = new Uint8Array(state.totalBytes);
    let offset = 0;
    for (const chunk of state.chunks) {
      if (!chunk) continue;
      assembled.set(chunk, offset);
      offset += chunk.byteLength;
    }
    state.resolve({ waitLobby: false, data: assembled });
  }

  /**
   * 進行中転送のタイマーを止めて待機一覧から外す（未登録なら何もしない）
   * @param mapId マップ ID
   */
  private release(mapId: string): void {
    const state = this.pending.get(mapId);
    if (!state) return;
    clearTimeout(state.timer);
    this.pending.delete(mapId);
  }

  /**
   * 待機中のリクエストをすべてキャンセルする
   */
  clear(): void {
    for (const state of this.pending.values()) {
      clearTimeout(state.timer);
      state.reject(new Error('Map transfer cancelled'));
    }
    this.pending.clear();
  }
}
