import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ConnectionDiagnostics } from '../src/game-app/net/ConnectionDiagnostics';
import {
  createHostRoom,
  joinGuestRoom,
  type RoomErrorLike,
  type RoomFactory,
  type TrysteroRoomLike,
} from '../src/game-app/net/RoomSignaling';

/**
 * テスト用のフェイク Trystero ルームを生成する
 * @returns ファクトリとイベント発火ヘルパー群
 */
function createFakeRoom() {
  let peerJoinHandler: ((ctx: { peerId: string }) => void) | null = null;
  let peerLeaveHandler: ((ctx: { peerId: string }) => void) | null = null;
  let errorHandler: ((err: RoomErrorLike) => void) | null = null;
  const actionHandlers = new Map<string, (data: unknown, ctx: { peerId: string }) => void>();
  const leave = vi.fn().mockResolvedValue(undefined);
  const unsubError = vi.fn();

  const room: TrysteroRoomLike = {
    /**
     * アクションを生成するモック
     * @param ns アクション名前空間
     * @returns モックアクション
     */
    makeAction: (ns) => ({
      send: vi.fn().mockResolvedValue(undefined),
      /**
       * メッセージハンドラを登録するモック
       * @param handler 受信ハンドラ
       * @returns 解除関数
       */
      onMessage: (handler) => {
        actionHandlers.set(ns, handler as (data: unknown, ctx: { peerId: string }) => void);
        return () => {};
      },
    }),
    /**
     * ピア参加ハンドラを登録するモック
     * @param handler 参加ハンドラ
     * @returns 解除関数
     */
    onPeerJoin: (handler) => {
      peerJoinHandler = handler;
      return () => {};
    },
    /**
     * ピア離脱ハンドラを登録するモック
     * @param handler 離脱ハンドラ
     * @returns 解除関数
     */
    onPeerLeave: (handler) => {
      peerLeaveHandler = handler;
      return () => {};
    },
    /**
     * エラーハンドラを登録するモック
     * @param handler エラーハンドラ
     * @returns 解除関数
     */
    onError: (handler) => {
      errorHandler = handler;
      return unsubError;
    },
    /**
     * ピア一覧を返すモック
     * @returns 空のピアマップ
     */
    getPeers: () => ({}),
    leave,
  };

  /**
   * モックルームを返すファクトリ
   * @returns モックルーム
   */
  const factory: RoomFactory = () => room;
  return {
    factory,
    leave,
    unsubError,
    /**
     * ピア参加イベントを発火する
     * @param peerId ピアID
     */
    emitPeerJoin: (peerId: string) => {
      peerJoinHandler?.({ peerId });
    },
    /**
     * ピア離脱イベントを発火する
     * @param peerId ピアID
     */
    emitPeerLeave: (peerId: string) => {
      peerLeaveHandler?.({ peerId });
    },
    /**
     * エラーイベントを発火する
     * @param err ルームエラー
     */
    emitError: (err: RoomErrorLike) => {
      errorHandler?.(err);
    },
    /**
     * アクション受信イベントを発火する
     * @param ns 名前空間
     * @param data ペイロード
     * @param peerId 送信元ピアID
     */
    emitAction: (ns: string, data: unknown, peerId: string) => {
      actionHandlers.get(ns)?.(data, { peerId });
    },
  };
}

describe('RoomSignaling diagnostics integration', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('ホスト: リレー未接続の停滞とエラーを onDiagnostics へ通知し、leave で監視を解除する', async () => {
    const fake = createFakeRoom();
    let nowMs = 1000;
    const snapshots: ConnectionDiagnostics[] = [];
    const handle = createHostRoom(
      'ABC234',
      {
        onGuestJoin: vi.fn(),
        /**
         * 診断スナップショットを記録する
         * @param diag 診断スナップショット
         */
        onDiagnostics: (diag) => {
          snapshots.push(diag);
        },
      },
      fake.factory,
      {
        /**
         * リレーソケット一覧を返すモック
         * @returns 接続中ソケットマップ
         */
        relaySocketsProvider: () => ({ 'wss://relay.example': { readyState: 0 } }),
        pollIntervalMs: 1000,
        /**
         * 現在時刻を返すモック
         * @returns ミリ秒時刻
         */
        now: () => nowMs,
        /**
         * オンライン判定モック
         * @returns true
         */
        isOnline: () => true,
      },
    );

    expect(snapshots).toHaveLength(1);
    expect(snapshots[0].stage).toBe('relay_connecting');
    expect(snapshots[0].stalledStage).toBeNull();

    nowMs = 7000;
    vi.advanceTimersByTime(1000);
    expect(snapshots[snapshots.length - 1].stalledStage).toContain('リレー');

    fake.emitError({ code: 'relay-failed', message: 'connection refused' });
    expect(snapshots[snapshots.length - 1].stage).toBe('error');

    await handle.leave();
    expect(fake.unsubError).toHaveBeenCalledTimes(1);
    const countAfterLeave = snapshots.length;
    nowMs = 15000;
    vi.advanceTimersByTime(5000);
    expect(snapshots).toHaveLength(countAfterLeave);
  });

  it('ゲスト: __host_hello__ 受信で connected、ホスト離脱で disconnected を通知する', async () => {
    const fake = createFakeRoom();
    const snapshots: ConnectionDiagnostics[] = [];
    const onHostConnected = vi.fn();
    const onHostDisconnected = vi.fn();

    const handle = joinGuestRoom(
      'ABC234',
      {
        onHostConnected,
        onHostDisconnected,
        /**
         * 診断スナップショットを記録する
         * @param diag 診断スナップショット
         */
        onDiagnostics: (diag) => {
          snapshots.push(diag);
        },
      },
      fake.factory,
      {
        /**
         * リレーソケット一覧を返すモック
         * @returns 接続済みソケットマップ
         */
        relaySocketsProvider: () => ({ 'wss://relay.example': { readyState: 1 } }),
        pollIntervalMs: 1000,
        /**
         * 現在時刻を返すモック
         * @returns 0
         */
        now: () => 0,
        /**
         * オンライン判定モック
         * @returns true
         */
        isOnline: () => true,
      },
    );

    expect(snapshots[snapshots.length - 1].stage).toBe('waiting_peer');

    fake.emitAction('event', JSON.stringify({ type: '__host_hello__' }), 'host-1');
    expect(onHostConnected).toHaveBeenCalledTimes(1);
    expect(snapshots[snapshots.length - 1].stage).toBe('connected');

    fake.emitPeerLeave('host-1');
    expect(onHostDisconnected).toHaveBeenCalledTimes(1);
    expect(snapshots[snapshots.length - 1].stage).toBe('disconnected');

    await handle.leave();
  });
});
