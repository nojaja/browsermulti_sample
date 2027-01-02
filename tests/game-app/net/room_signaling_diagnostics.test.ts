import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ConnectionDiagnostics } from '../../../src/game-app/net/ConnectionDiagnostics';
import {
  createHostRoom,
  extractRoomIdFromHash,
  joinGuestRoom,
  type RoomErrorLike,
  type RoomFactory,
  type RoomPeerInfoLike,
  type TrysteroRoomLike,
} from '../../../src/game-app/net/RoomSignaling';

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
  const getPeers = vi.fn((): Record<string, RoomPeerInfoLike> => ({}));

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
    getPeers,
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
    getPeers,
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

/** リレー接続失敗のエラーコード */
const RELAY_FAILED = 'relay-failed';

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

    fake.emitError({ code: RELAY_FAILED, message: 'connection refused' });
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

/**
 * 時刻とオンライン状態を固定した監視オプション
 * @param clock 現在時刻を保持するオブジェクト
 * @param clock.ms 現在時刻 [ms]
 * @returns 監視オプション（ポーリング間隔は既定値）
 */
function fixedMonitorOptions(clock: { ms: number }) {
  return {
    /**
     * 接続済みリレー
     * @returns リレー状態
     */
    relaySocketsProvider: () => ({ 'wss://relay.example': { readyState: 1 } }),
    /**
     * 固定時刻
     * @returns 現在時刻
     */
    now: () => clock.ms,
  };
}

/**
 * 診断を記録するホストルームを開く
 * @param fake フェイクルーム
 * @param clock 現在時刻
 * @param clock.ms 現在時刻 [ms]
 * @returns ルームハンドルと記録
 */
function openRecordedHost(fake: ReturnType<typeof createFakeRoom>, clock = { ms: 0 }) {
  const snapshots: ConnectionDiagnostics[] = [];
  const onGuestJoin = vi.fn();
  const onGuestLeave = vi.fn();
  const handle = createHostRoom(
    'ABC234',
    {
      onGuestJoin,
      onGuestLeave,
      /**
       * 診断スナップショットを記録する
       * @param diag 診断スナップショット
       */
      onDiagnostics: (diag) => {
        snapshots.push(diag);
      },
    },
    fake.factory,
    fixedMonitorOptions(clock),
  );
  return { handle, snapshots, onGuestJoin, onGuestLeave };
}

/**
 * 解決を手動で行う Promise
 * @returns Promise と解決関数
 */
function deferred() {
  const resolvers: Array<() => void> = [];
  const promise = new Promise<void>((r) => {
    resolvers.push(r);
  });
  return { promise, resolve: resolvers[0] };
}

/**
 * leave が room.leave の完了まで待つことを確かめる
 * @param fake フェイクルーム
 * @param leave ルームハンドルの leave
 */
async function expectLeaveAwaitsRoom(fake: ReturnType<typeof createFakeRoom>, leave: () => Promise<void>) {
  const pending = deferred();
  fake.leave.mockReturnValueOnce(pending.promise);
  let settled = false;
  const done = leave().then(() => {
    settled = true;
  });
  await Promise.resolve();
  await Promise.resolve();
  expect(settled).toBe(false);
  pending.resolve();
  await done;
  expect(settled).toBe(true);
}

describe('RoomSignaling 診断モニターとチャネルの契約', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('ホスト: 経過秒数・ピアの ICE 状態を診断に載せ、既定 1 秒間隔でポーリングする', () => {
    const fake = createFakeRoom();
    fake.getPeers.mockReturnValue({
      g1: { direct: false, connection: { iceConnectionState: 'checking', connectionState: 'connecting' } },
    });
    const clock = { ms: 1000 };
    const { handle, snapshots } = openRecordedHost(fake, clock);
    clock.ms = 4500;
    expect(handle.getDiagnostics?.().elapsedSec).toBe(3);
    expect(handle.getDiagnostics?.().peerSummary.iceStates).toEqual([
      { peerId: 'g1', iceConnectionState: 'checking', connectionState: 'connecting', direct: false },
    ]);
    vi.advanceTimersByTime(999);
    expect(snapshots).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(snapshots).toHaveLength(2);

    fake.getPeers.mockImplementation(() => {
      throw new Error('transient');
    });
    expect(handle.getDiagnostics?.().peerSummary.peerCount).toBe(0);
  });

  it('ホスト: 参加・キック・離脱のたびに診断を通知し、離脱したピアは再参加できる', () => {
    const fake = createFakeRoom();
    const { handle, snapshots, onGuestJoin, onGuestLeave } = openRecordedHost(fake);
    fake.emitPeerJoin('g1');
    expect(snapshots).toHaveLength(2);
    const session = onGuestJoin.mock.calls[0][1];
    fake.emitPeerLeave('g1');
    expect(snapshots).toHaveLength(3);
    expect(onGuestLeave).toHaveBeenCalledExactlyOnceWith('g1');
    expect([session.stateChannel.readyState, session.eventChannel.readyState]).toEqual(['closed', 'closed']);
    fake.emitPeerJoin('g1');
    expect(onGuestJoin).toHaveBeenCalledTimes(2);
    handle.kickPeer?.('g1');
    expect(snapshots).toHaveLength(5);
  });

  it('ホスト: ゲストから届いた __host_hello__ は転送せず、通常イベントだけ転送する', () => {
    const fake = createFakeRoom();
    const { onGuestJoin } = openRecordedHost(fake);
    fake.emitPeerJoin('g1');
    const received = vi.fn();
    onGuestJoin.mock.calls[0][1].eventChannel.onmessage = received;
    fake.emitAction('event', JSON.stringify({ type: '__host_hello__' }), 'g1');
    fake.emitAction('event', 'ready', 'g1');
    expect(received).toHaveBeenCalledExactlyOnceWith({ data: 'ready' });
  });

  it('ホスト: leave で全チャネルを閉じ、監視タイマーとエラー通知を止め、room.leave の完了を待つ', async () => {
    const fake = createFakeRoom();
    const { handle, snapshots, onGuestJoin, onGuestLeave } = openRecordedHost(fake);
    fake.emitPeerJoin('g1');
    const session = onGuestJoin.mock.calls[0][1];
    expect(vi.getTimerCount()).toBe(1);
    await expectLeaveAwaitsRoom(fake, handle.leave);
    expect([session.stateChannel.readyState, session.eventChannel.readyState]).toEqual(['closed', 'closed']);
    expect(vi.getTimerCount()).toBe(0);
    const count = snapshots.length;
    fake.emitError({ code: RELAY_FAILED, message: 'late' });
    fake.emitPeerLeave('g1');
    expect(snapshots).toHaveLength(count);
    expect(onGuestLeave).not.toHaveBeenCalled();
  });

  it('診断コールバックが無ければポーリングタイマーを作らない', () => {
    const fake = createFakeRoom();
    createHostRoom('ABC234', { onGuestJoin: vi.fn() }, fake.factory, fixedMonitorOptions({ ms: 0 }));
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([
    [{ onLine: false }, 'error'],
    [{ onLine: 'unknown' }, 'waiting_peer'],
    [undefined, 'waiting_peer'],
  ])('オンライン判定の既定値: navigator=%o なら %s', (nav, stage) => {
    vi.stubGlobal('navigator', nav);
    const fake = createFakeRoom();
    const handle = createHostRoom('ABC234', { onGuestJoin: vi.fn() }, fake.factory, fixedMonitorOptions({ ms: 0 }));
    expect(handle.getDiagnostics?.().stage).toBe(stage);
  });

  it('ゲスト: ホスト応答で直前エラーを消し、切断後の leave でチャネルを二重に閉じない', async () => {
    const fake = createFakeRoom();
    const onHostConnected = vi.fn();
    const handle = joinGuestRoom('ABC234', { onHostConnected }, fake.factory, fixedMonitorOptions({ ms: 0 }));
    fake.emitError({ code: RELAY_FAILED, message: 'once' });
    expect(handle.getDiagnostics?.().lastError).not.toBeNull();
    fake.emitAction('event', JSON.stringify({ type: '__host_hello__' }), 'host');
    expect(handle.getDiagnostics?.().lastError).toBeNull();

    const [state] = onHostConnected.mock.calls[0];
    const opened = vi.fn();
    const closed = vi.fn();
    const closedProperty = vi.fn();
    state.addEventListener('open', opened);
    state.addEventListener('close', closed);
    state.onclose = closedProperty;
    expect(opened).toHaveBeenCalledTimes(1);
    expect(closed).not.toHaveBeenCalled();
    fake.emitPeerLeave('host');
    await handle.leave();
    expect(closed).toHaveBeenCalledTimes(1);
    expect(closedProperty).toHaveBeenCalledTimes(1);
    const lateOpen = vi.fn();
    state.addEventListener('open', lateOpen);
    expect(lateOpen).not.toHaveBeenCalled();
  });

  it('ゲスト: leave で監視タイマーを止め、room.leave の完了を待つ', async () => {
    const fake = createFakeRoom();
    const handle = joinGuestRoom(
      'ABC234',
      { onHostConnected: vi.fn(), onDiagnostics: vi.fn() },
      fake.factory,
      fixedMonitorOptions({ ms: 0 }),
    );
    expect(vi.getTimerCount()).toBe(1);
    await expectLeaveAwaitsRoom(fake, handle.leave);
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each(['?room=ABCD', 'xroom=ABCD'])('# で始まらない %s から招待IDを取り出さない', (hash) => {
    expect(extractRoomIdFromHash(hash)).toBeNull();
  });
});
