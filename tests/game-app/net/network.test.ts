import { describe, expect, it, vi } from 'vitest';
import {
  decodeInputPacket,
  decodeSnapshotPacket,
  encodeInputPacket,
  encodeSnapshotPacket,
  filterEntitiesByAOI,
  type SnapshotEntity,
} from '../../../src/game-app/net/BinaryProtocol';
import {
  bindRoomHashListener,
  buildInviteUrl,
  createHostRoom,
  extractRoomIdFromHash,
  generateRoomId,
  joinGuestRoom,
  normalizeRoomId,
  type PeerChannelSession,
  type PeerMessageChannel,
  type RoomFactory,
} from '../../../src/game-app/net/RoomSignaling';

describe('BinaryProtocol (バイナリ圧縮 & AOI カリング)', () => {
  it('PlayerInputState を固定長バイナリ (12 bytes) で往復変換できる', () => {
    const input = {
      seq: 42,
      moveX: 0.75,
      moveY: -0.5,
      aimAngle: Math.PI / 3,
      actions: 0b001011,
    };
    const buf = encodeInputPacket(input);
    expect(buf.byteLength).toBe(13);

    const decoded = decodeInputPacket(buf);
    expect(decoded.seq).toBe(42);
    expect(decoded.moveX).toBeCloseTo(0.75, 2);
    expect(decoded.moveY).toBeCloseTo(-0.5, 2);
    expect(decoded.aimAngle).toBeCloseTo(Math.PI / 3, 2);
    expect(decoded.actions).toBe(0b001011);
  });

  it('エンティティスナップショットを 1 エンティティあたり 12 bytes で圧縮・復元できる', () => {
    const entities: SnapshotEntity[] = [
      { numericId: 1, kind: 0, x: 120.4, y: 245.8, z: 0, angle: 1.57, vx: 12.0, vy: -4.0, flags: 3 },
      { numericId: 2, kind: 1, x: 300.0, y: 100.2, z: 2, angle: -2.1, vx: 0, vy: 0, flags: 0 },
    ];
    const buf = encodeSnapshotPacket(99, entities);
    // ヘッダ 6 bytes + 2 * 12 bytes = 30 bytes
    expect(buf.byteLength).toBe(30);

    const decoded = decodeSnapshotPacket(buf);
    expect(decoded.serverTick).toBe(99);
    expect(decoded.entities).toHaveLength(2);
    expect(decoded.entities[0].numericId).toBe(1);
    expect(decoded.entities[0].x).toBeCloseTo(120.4, 0);
    expect(decoded.entities[1].z).toBe(2);
  });

  it('AOI カリングは中心座標から半径 R 内のエンティティのみ抽出する', () => {
    const list: SnapshotEntity[] = [
      { numericId: 1, kind: 0, x: 100, y: 100, z: 0, angle: 0, vx: 0, vy: 0, flags: 0 },
      { numericId: 2, kind: 0, x: 115, y: 110, z: 0, angle: 0, vx: 0, vy: 0, flags: 0 },
      { numericId: 3, kind: 0, x: 250, y: 250, z: 0, angle: 0, vx: 0, vy: 0, flags: 0 },
    ];
    const filtered = filterEntitiesByAOI(list, 100, 100, 40);
    expect(filtered.map((e) => e.numericId)).toEqual([1, 2]);
  });
});

describe('RoomSignaling (Trystero ルームID共有 & 複数人マルチプレイ)', () => {
  it('短いルームIDを生成・正規化できる', () => {
    const id = generateRoomId();
    expect(id).toMatch(/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/);
    expect(normalizeRoomId('  ab-cd 12  ')).toBe('ABCD12');
  });

  it('招待URLを生成し、ハッシュ文字列からルームIDを抽出できる', () => {
    const url = buildInviteUrl('https://example.github.io/game/', 'K7M2P9');
    expect(url).toBe('https://example.github.io/game/#room=K7M2P9');
    expect(extractRoomIdFromHash('#room=k7m2p9')).toBe('K7M2P9');
    expect(extractRoomIdFromHash('#other=1')).toBeNull();
  });

  it('1つのルームIDで複数のゲスト参加・離脱と個別メッセージ送受信ができる', async () => {
    const peerJoinHandlers: Array<(ctx: { peerId: string }) => void> = [];
    const peerLeaveHandlers: Array<(ctx: { peerId: string }) => void> = [];
    const stateSent: Array<{ data: ArrayBuffer; target?: unknown }> = [];
    const eventSent: Array<{ data: string; target?: unknown }> = [];
    const eventReceivers: Array<(data: string, ctx: { peerId: string }) => void> = [];
    const leaveMock = vi.fn(async () => {});

    /**
     * テスト用 Trystero ルームファクトリモック
     *
     * 状態・イベントアクションおよびピア参加・離脱ハンドラを備えたモックルームを生成する。
     * ホストルームのマルチゲスト送受信・キック・離脱処理を検証するために定義。
     * @returns モックルームオブジェクト
     */
    const mockFactory: RoomFactory = () => ({
      /**
       * アクションチャネル生成モック
       *
       * 名前空間に応じた送信・受信ハンドラを持つモックアクションを返す。
       * state と event の通信チャネル挙動を分離して検証するために定義。
       * @param ns - アクション名前空間（'state' または 'event'）
       * @returns send / onMessage を備えたアクションオブジェクト
       */
      makeAction: <T>(ns: string) => {
        if (ns === 'state') {
          return {
            /**
             * 状態データ送信モック
             *
             * 送信データと宛先を stateSent 配列に記録する。
             * ホストからのスナップショット送信先を検証するために定義。
             * @param data - 送信する状態データ
             * @param opts - 送信オプション
             * @param opts.target - 送信先ピア ID
             */
            send: async (data: T, opts?: { target?: unknown }) => {
              stateSent.push({ data: data as unknown as ArrayBuffer, target: opts?.target });
            },
            /**
             * 状態受信リスナー登録モック
             *
             * テスト用のダミー解除関数を返す。
             * RoomAction インターフェース互換のために定義。
             * @returns 解除用ダミー関数
             */
            onMessage: () => {
              /**
               * リスナー解除ダミー関数
               *
               * テスト用の空実装。
               * 購読解除関数型を満たすために定義。
               */
              return () => {};
            },
          };
        }
        return {
          /**
           * イベントデータ送信モック
           *
           * 送信データと宛先を eventSent 配列に記録する。
           * ホストからの hello やイベント配信を検証するために定義。
           * @param data - 送信するイベント文字列
           * @param opts - 送信オプション
           * @param opts.target - 送信先ピア ID
           */
          send: async (data: T, opts?: { target?: unknown }) => {
            eventSent.push({ data: data as unknown as string, target: opts?.target });
          },
          /**
           * イベント受信リスナー登録モック
           *
           * 登録されたコールバックを eventReceivers に保存し解除関数を返す。
           * テストから擬似イベント発火をトリガーするために定義。
           * @param cb - メッセージ受信コールバック
           * @returns 解除用ダミー関数
           */
          onMessage: (cb: (data: T, ctx: { peerId: string }) => void) => {
            eventReceivers.push(cb as unknown as (data: string, ctx: { peerId: string }) => void);
            /**
             * リスナー解除ダミー関数
             *
             * テスト用の空実装。
             * 購読解除関数型を満たすために定義。
             */
            return () => {};
          },
        };
      },
      /**
       * ピア参加ハンドラ登録モック
       *
       * 参加ハンドラを配列に記録し解除用ダミー関数を返す。
       * 複数ゲストの参加イベントをテストから発火するために定義。
       * @param cb - ピア参加時のコールバック
       * @returns 解除用ダミー関数
       */
      onPeerJoin: (cb) => {
        peerJoinHandlers.push(cb);
        /**
         * ハンドラ解除ダミー関数
         *
         * テスト用の空実装。
         * 購読解除関数型を満たすために定義。
         */
        return () => {};
      },
      /**
       * ピア離脱ハンドラ登録モック
       *
       * 離脱ハンドラを配列に記録し解除用ダミー関数を返す。
       * ゲスト離脱イベントをテストから発火するために定義。
       * @param cb - ピア離脱時のコールバック
       * @returns 解除用ダミー関数
       */
      onPeerLeave: (cb) => {
        peerLeaveHandlers.push(cb);
        /**
         * ハンドラ解除ダミー関数
         *
         * テスト用の空実装。
         * 購読解除関数型を満たすために定義。
         */
        return () => {};
      },
      leave: leaveMock,
    });

    const GUEST1_ID = 'trystero-g1';
    const GUEST2_ID = 'trystero-g2';
    const GUEST_PROFILE_MSG = '{"type":"guest_profile"}';
    const joinedPeers: string[] = [];
    const leftPeers: string[] = [];
    const sessions = new Map<string, PeerChannelSession>();

    const hostRoom = createHostRoom(
      'K7M2P9',
      {
        /**
         * ゲスト参加時コールバック
         *
         * 参加したピア ID とセッションチャネルをテスト検証用コレクションへ保存する。
         * ホストのゲスト受け入れ処理を検証するために定義。
         * @param peerId - 参加したゲストのピア ID
         * @param session - 確立されたピアチャネルセッション
         */
        onGuestJoin: (peerId, session) => {
          joinedPeers.push(peerId);
          sessions.set(peerId, session);
        },
        /**
         * ゲスト離脱時コールバック
         *
         * 離脱したピア ID を leftPeers 配列へ記録する。
         * ホストのゲスト離脱通知処理を検証するために定義。
         * @param peerId - 離脱したゲストのピア ID
         */
        onGuestLeave: (peerId) => {
          leftPeers.push(peerId);
        },
      },
      mockFactory,
    );

    // 1つのルームに2人のゲストが参加
    peerJoinHandlers.forEach((h) => h({ peerId: GUEST1_ID }));
    peerJoinHandlers.forEach((h) => h({ peerId: GUEST2_ID }));

    expect(joinedPeers).toEqual([GUEST1_ID, GUEST2_ID]);
    expect(sessions.get(GUEST1_ID)?.eventChannel.readyState).toBe('open');
    expect(sessions.get(GUEST2_ID)?.eventChannel.readyState).toBe('open');

    // ホストから host_hello が各ゲスト宛に送信される（onGuestJoin 内の送信より先に出ること）
    const g1HelloIdx = eventSent.findIndex((m) => m.target === GUEST1_ID && m.data.includes('__host_hello__'));
    expect(g1HelloIdx).toBeGreaterThanOrEqual(0);
    expect(eventSent.some((m) => m.target === GUEST2_ID && m.data.includes('__host_hello__'))).toBe(true);

    // ゲスト1宛にスナップショット送信
    const buf = new ArrayBuffer(8);
    sessions.get(GUEST1_ID)?.stateChannel.send(buf);
    expect(stateSent).toHaveLength(1);
    expect(stateSent[0].target).toBe(GUEST1_ID);

    // ゲスト2からのイベント受信がゲスト2のチャネルに届く
    const g2Messages: string[] = [];
    /**
     * ゲスト2チャネルメッセージ受信ハンドラ
     *
     * 受信した文字列データを g2Messages 配列に記録する。
     * 宛先ごとのイベント振り分けを検証するために定義。
     * @param ev - メッセージイベント
     * @param ev.data - 受信したイベント文字列
     */
    sessions.get(GUEST2_ID)!.eventChannel.onmessage = (ev: { data: string }) => {
      g2Messages.push(ev.data);
    };
    eventReceivers.forEach((r) => r(GUEST_PROFILE_MSG, { peerId: GUEST2_ID }));
    expect(g2Messages).toEqual([GUEST_PROFILE_MSG]);

    // ゲスト1が離脱
    peerLeaveHandlers.forEach((h) => h({ peerId: GUEST1_ID }));
    expect(leftPeers).toEqual([GUEST1_ID]);
    expect(sessions.get(GUEST1_ID)?.eventChannel.readyState).toBe('closed');

    // ホストがゲスト2をキック
    hostRoom.kickPeer?.(GUEST2_ID);
    expect(sessions.get(GUEST2_ID)?.eventChannel.readyState).toBe('closed');

    await hostRoom.leave();
    expect(leaveMock).toHaveBeenCalledTimes(1);
  });

  it('ゲストはホストからの __host_hello__ を受けてホストとだけ通信チャネルを確立する', async () => {
    const GUEST_PROFILE_MSG = '{"type":"guest_profile"}';
    const eventSent: Array<{ data: string; target?: unknown }> = [];
    const eventReceivers: Array<(data: string, ctx: { peerId: string }) => void> = [];
    const stateReceivers: Array<(data: ArrayBuffer, ctx: { peerId: string }) => void> = [];

    /**
     * ゲスト用 Trystero ルームファクトリモック
     *
     * state / event の送受信コールバックを記録できるモックルームを生成する。
     * ゲスト側のホスト接続確立と偽装メッセージ除外を検証するために定義。
     * @returns モックルームオブジェクト
     */
    const mockFactory: RoomFactory = () => ({
      /**
       * アクションチャネル生成モック
       *
       * 名前空間に応じた送信・受信ハンドラを持つモックアクションを返す。
       * state と event の受信コールバックをそれぞれ保持するために定義。
       * @param ns - アクション名前空間
       * @returns send / onMessage を備えたアクションオブジェクト
       */
      makeAction: <T>(ns: string) => {
        if (ns === 'state') {
          return {
            /**
             * 状態データ送信ダミー関数
             *
             * テスト用の空実装。
             * RoomAction インターフェース互換のために定義。
             */
            send: async () => {},
            /**
             * 状態受信リスナー登録モック
             *
             * コールバックを stateReceivers へ追加し解除関数を返す。
             * テストからホスト発のバイナリ状態を注入するために定義。
             * @param cb - 状態データ受信コールバック
             * @returns 解除用ダミー関数
             */
            onMessage: (cb: (data: T, ctx: { peerId: string }) => void) => {
              stateReceivers.push(cb as unknown as (data: ArrayBuffer, ctx: { peerId: string }) => void);
              /**
               * リスナー解除ダミー関数
               *
               * テスト用の空実装。
               * 購読解除関数型を満たすために定義。
               */
              return () => {};
            },
          };
        }
        return {
          /**
           * イベントデータ送信モック
           *
           * 送信データと宛先を eventSent 配列に記録する。
           * ゲストからホスト宛へのイベント送信を検証するために定義。
           * @param data - 送信するイベント文字列
           * @param opts - 送信オプション
           * @param opts.target - 送信先ピア ID
           */
          send: async (data: T, opts?: { target?: unknown }) => {
            eventSent.push({ data: data as unknown as string, target: opts?.target });
          },
          /**
           * イベント受信リスナー登録モック
           *
           * コールバックを eventReceivers へ追加し解除関数を返す。
           * テストからホストおよび他ゲスト発のイベントを注入するために定義。
           * @param cb - イベント受信コールバック
           * @returns 解除用ダミー関数
           */
          onMessage: (cb: (data: T, ctx: { peerId: string }) => void) => {
            eventReceivers.push(cb as unknown as (data: string, ctx: { peerId: string }) => void);
            /**
             * リスナー解除ダミー関数
             *
             * テスト用の空実装。
             * 購読解除関数型を満たすために定義。
             */
            return () => {};
          },
        };
      },
      /**
       * ピア参加ハンドラ登録モック
       *
       * 解除用ダミー関数を返す。
       * Room インターフェース互換のために定義。
       * @returns 解除用ダミー関数
       */
      onPeerJoin: () => {
        /**
         * ハンドラ解除ダミー関数
         *
         * テスト用の空実装。
         * 購読解除関数型を満たすために定義。
         */
        return () => {};
      },
      /**
       * ピア離脱ハンドラ登録モック
       *
       * 解除用ダミー関数を返す。
       * Room インターフェース互換のために定義。
       * @returns 解除用ダミー関数
       */
      onPeerLeave: () => {
        /**
         * ハンドラ解除ダミー関数
         *
         * テスト用の空実装。
         * 購読解除関数型を満たすために定義。
         */
        return () => {};
      },
      /**
       * ルーム退出モック
       *
       * 即時解決する Promise を返す。
       * テスト終了時の leave 呼び出しを通すために定義。
       */
      leave: async () => {},
    });

    let connectedChannels: PeerChannelSession | null = null;
    const receivedEvents: string[] = [];
    const receivedStates: ArrayBuffer[] = [];

    const guestRoom = joinGuestRoom(
      'K7M2P9',
      {
        /**
         * ホスト接続確立コールバック
         *
         * 確立された状態・イベントチャネルを保持し受信ハンドラを接続する。
         * ホストからの受信内容と送信先ターゲットをテストで検証するために定義。
         * @param stateChannel - 状態送信用チャネル
         * @param eventChannel - イベント送信用チャネル
         */
        onHostConnected: (stateChannel, eventChannel) => {
          connectedChannels = { stateChannel, eventChannel };
          /**
           * イベントチャネル受信ハンドラ
           *
           * 受信イベント文字列を receivedEvents へ記録する。
           * ホスト発のイベントのみ受信されることを検証するために定義。
           * @param ev - メッセージイベント
           * @param ev.data - 受信したイベント文字列
           * @returns 記録後の配列長
           */
          eventChannel.onmessage = (ev: { data: string }) => receivedEvents.push(ev.data);
          /**
           * 状態チャネル受信ハンドラ
           *
           * 受信バイナリデータを receivedStates へ記録する。
           * ホストからのスナップショット受信を検証するために定義。
           * @param ev - メッセージイベント
           * @param ev.data - 受信した ArrayBuffer
           * @returns 記録後の配列長
           */
          stateChannel.onmessage = (ev: { data: ArrayBuffer }) => receivedStates.push(ev.data);
        },
      },
      mockFactory,
    );

    // 他のゲストからのメッセージは無視され、ホストからの __host_hello__ で接続確立
    eventReceivers.forEach((r) => r('{"type":"other_guest_noise"}', { peerId: 'other-guest' }));
    expect(connectedChannels).toBeNull();

    eventReceivers.forEach((r) => r(JSON.stringify({ type: '__host_hello__' }), { peerId: 'host-peer' }));
    expect(connectedChannels).not.toBeNull();
    expect(connectedChannels!.eventChannel.readyState).toBe('open');

    // ホストからのみ受信できる
    eventReceivers.forEach((r) => r('{"type":"match_start"}', { peerId: 'host-peer' }));
    eventReceivers.forEach((r) => r('{"type":"spoof"}', { peerId: 'other-guest' }));
    expect(receivedEvents).toEqual(['{"type":"match_start"}']);

    const snap = new ArrayBuffer(6);
    stateReceivers.forEach((r) => r(snap, { peerId: 'host-peer' }));
    expect(receivedStates).toHaveLength(1);

    // ゲストからの送信はホスト宛 (target: 'host-peer') になる
    connectedChannels!.eventChannel.send(GUEST_PROFILE_MSG);
    expect(eventSent).toEqual([{ data: GUEST_PROFILE_MSG, target: 'host-peer' }]);

    await guestRoom.leave();
  });

  it('Trystero が byteOffset > 0 の Uint8Array (subarray) でバイナリを返しても正確な ArrayBuffer として受信・デコードできる', async () => {
    const GUEST_PEER_ID = 'guest-peer';
    const peerJoinHandlers: Array<(ctx: { peerId: string }) => void> = [];
    const hostStateReceivers: Array<(data: ArrayBuffer, ctx: { peerId: string }) => void> = [];
    const guestStateReceivers: Array<(data: ArrayBuffer, ctx: { peerId: string }) => void> = [];
    const guestEventReceivers: Array<(data: string, ctx: { peerId: string }) => void> = [];

    /**
     * サブ配列バイナリ検証用ファクトリ生成関数
     *
     * 状態およびイベントの受信コールバック収集配列を紐づけた RoomFactory を返す。
     * ホスト側・ゲスト側で共通のモック生成ロジックを再利用するために定義。
     * @param stateReceivers - 状態データ受信コールバック配列
     * @param eventReceivers - イベント受信コールバック配列（省略可）
     * @returns モック RoomFactory 関数
     */
    const makeMockFactory = (
      stateReceivers: Array<(data: ArrayBuffer, ctx: { peerId: string }) => void>,
      eventReceivers?: Array<(data: string, ctx: { peerId: string }) => void>,
    ): RoomFactory => {
      /**
       * モックルーム生成関数
       *
       * 紐づけられたコールバック配列を利用するモックルームを返す。
       * RoomFactory 型を満たすために定義。
       * @returns モックルームオブジェクト
       */
      return () => ({
        /**
         * アクションチャネル生成モック
         *
         * 名前空間に応じた送信・受信ハンドラを持つモックアクションを返す。
         * state / event コールバックをテスト側配列に登録するために定義。
         * @param ns - アクション名前空間
         * @returns send / onMessage を備えたアクションオブジェクト
         */
        makeAction: <T>(ns: string) => ({
          /**
           * データ送信ダミー関数
           *
           * テスト用の空実装。
           * RoomAction インターフェース互換のために定義。
           */
          send: async () => {},
          /**
           * メッセージ受信リスナー登録モック
           *
           * 名前空間に対応する受信配列へコールバックを登録する。
           * テストから Uint8Array subarray を擬似注入するために定義。
           * @param cb - メッセージ受信コールバック
           * @returns 解除用ダミー関数
           */
          onMessage: (cb: (data: T, ctx: { peerId: string }) => void) => {
            if (ns === 'state') {
              stateReceivers.push(cb as unknown as (data: ArrayBuffer, ctx: { peerId: string }) => void);
            } else if (eventReceivers) {
              eventReceivers.push(cb as unknown as (data: string, ctx: { peerId: string }) => void);
            }
            /**
             * リスナー解除ダミー関数
             *
             * テスト用の空実装。
             * 購読解除関数型を満たすために定義。
             */
            return () => {};
          },
        }),
        /**
         * ピア参加ハンドラ登録モック
         *
         * 参加ハンドラを配列へ記録し解除用ダミー関数を返す。
         * ゲスト参加イベントをテストから発火するために定義。
         * @param cb - ピア参加時のコールバック
         * @returns 解除用ダミー関数
         */
        onPeerJoin: (cb) => {
          peerJoinHandlers.push(cb);
          /**
           * ハンドラ解除ダミー関数
           *
           * テスト用の空実装。
           * 購読解除関数型を満たすために定義。
           */
          return () => {};
        },
        /**
         * ピア離脱ハンドラ登録モック
         *
         * 解除用ダミー関数を返す。
         * Room インターフェース互換のために定義。
         * @returns 解除用ダミー関数
         */
        onPeerLeave: () => {
          /**
           * ハンドラ解除ダミー関数
           *
           * テスト用の空実装。
           * 購読解除関数型を満たすために定義。
           */
          return () => {};
        },
        /**
         * ルーム退出モック
         *
         * 即時解決する Promise を返す。
         * テスト終了時の leave 呼び出しを通すために定義。
         */
        leave: async () => {},
      });
    };

    // ホスト側: Uint8Array (subarray) で入力パケットを受信
    let hostGuestStateCh: PeerMessageChannel<ArrayBuffer> | null = null;
    const hostRoom = createHostRoom(
      'K7M2P9',
      {
        /**
         * ゲスト参加時コールバック
         *
         * ゲストの状態チャネル参照を保存する。
         * テスト側で受信ハンドラを登録するために定義。
         * @param _peerId - 参加したゲストのピア ID（未使用）
         * @param session - 確立されたピアチャネルセッション
         */
        onGuestJoin: (_peerId, session) => {
          hostGuestStateCh = session.stateChannel;
        },
      },
      makeMockFactory(hostStateReceivers),
    );
    peerJoinHandlers.forEach((h) => h({ peerId: GUEST_PEER_ID }));

    const receivedHostInputs: ArrayBuffer[] = [];
    /**
     * ホスト側入力データ受信ハンドラ
     *
     * ArrayBuffer として受け取った入力パケットを receivedHostInputs に記録する。
     * byteOffset > 0 の subarray が正しい ArrayBuffer へ変換されるか検証するために定義。
     * @param ev - メッセージイベント
     * @param ev.data - 受信したバイナリデータ
     */
    hostGuestStateCh!.onmessage = (ev: { data: ArrayBuffer }) => {
      if (ev.data instanceof ArrayBuffer) {
        receivedHostInputs.push(ev.data);
      }
    };

    const rawInputBuf = new Uint8Array(
      encodeInputPacket({ seq: 77, moveX: 0.5, moveY: -0.25, aimAngle: 1.0, actions: 5 }),
    );
    const framedInput = new Uint8Array(4 + rawInputBuf.byteLength);
    framedInput.set([0xff, 0xaa, 0xbb, 0xcc], 0);
    framedInput.set(rawInputBuf, 4);
    const inputSubarray = framedInput.subarray(4);

    hostStateReceivers.forEach((r) => r(inputSubarray as unknown as ArrayBuffer, { peerId: GUEST_PEER_ID }));
    expect(receivedHostInputs).toHaveLength(1);
    const decodedInput = decodeInputPacket(receivedHostInputs[0]);
    expect(decodedInput.seq).toBe(77);
    expect(decodedInput.actions).toBe(5);
    expect(decodedInput.moveX).toBeCloseTo(0.5, 2);

    // ゲスト側: Uint8Array (subarray) でスナップショットを受信
    let guestStateCh: PeerMessageChannel<ArrayBuffer> | null = null;
    const guestRoom = joinGuestRoom(
      'K7M2P9',
      {
        /**
         * ホスト接続確立コールバック
         *
         * ゲストの状態チャネル参照を保存する。
         * スナップショット受信ハンドラを登録するために定義。
         * @param stateChannel - 状態送信用チャネル
         */
        onHostConnected: (stateChannel) => {
          guestStateCh = stateChannel;
        },
      },
      makeMockFactory(guestStateReceivers, guestEventReceivers),
    );
    guestEventReceivers.forEach((r) => r(JSON.stringify({ type: '__host_hello__' }), { peerId: 'host-peer' }));

    const receivedGuestSnaps: ArrayBuffer[] = [];
    /**
     * ゲスト側スナップショット受信ハンドラ
     *
     * ArrayBuffer として受け取ったスナップショットを receivedGuestSnaps に記録する。
     * subarray 由来のバイナリが正しくデコードできるか検証するために定義。
     * @param ev - メッセージイベント
     * @param ev.data - 受信したバイナリデータ
     */
    guestStateCh!.onmessage = (ev: { data: ArrayBuffer }) => {
      if (ev.data instanceof ArrayBuffer) {
        receivedGuestSnaps.push(ev.data);
      }
    };

    const rawSnapBuf = new Uint8Array(
      encodeSnapshotPacket(123, [{ numericId: 1, kind: 0, x: 50, y: 60, z: 0, angle: 0, vx: 0, vy: 0, flags: 1 }]),
    );
    const framedSnap = new Uint8Array(3 + rawSnapBuf.byteLength);
    framedSnap.set([0x11, 0x22, 0x33], 0);
    framedSnap.set(rawSnapBuf, 3);
    const snapSubarray = framedSnap.subarray(3);

    guestStateReceivers.forEach((r) => r(snapSubarray as unknown as ArrayBuffer, { peerId: 'host-peer' }));
    expect(receivedGuestSnaps).toHaveLength(1);
    const decodedSnap = decodeSnapshotPacket(receivedGuestSnaps[0]);
    expect(decodedSnap.serverTick).toBe(123);
    expect(decodedSnap.entities).toHaveLength(1);

    await hostRoom.leave();
    await guestRoom.leave();
  });

  it('onGuestJoin 内でホストが即座に lobby_settings を送信してもゲストが取りこぼさず受信できる', async () => {
    const peerJoinHandlers: Array<(ctx: { peerId: string }) => void> = [];
    const guestEventReceivers: Array<(data: string, ctx: { peerId: string }) => void> = [];

    /**
     * ホスト側 Trystero ルームファクトリモック
     *
     * event 名前空間での送信内容を即座にゲスト受信側へ配送するモックルームを生成する。
     * onGuestJoin 内の即時送信がゲスト側で取りこぼされないか検証するために定義。
     * @returns モックルームオブジェクト
     */
    const hostFactory: RoomFactory = () => ({
      /**
       * アクションチャネル生成モック
       *
       * 名前空間に応じた送信・受信ハンドラを持つモックアクションを返す。
       * event 送信時に即時ゲスト側リスナーへ配送するために定義。
       * @param ns - アクション名前空間
       * @returns send / onMessage を備えたアクションオブジェクト
       */
      makeAction: <T>(ns: string) => ({
        /**
         * データ送信モック
         *
         * event 名前空間の文字列メッセージを即座にゲスト側リスナーへ配送する。
         * 同期的な連続送信時の順序・取りこぼし有無を検証するために定義。
         * @param data - 送信データ
         */
        send: async (data: T) => {
          if (ns === 'event' && typeof data === 'string') {
            guestEventReceivers.forEach((r) => r(data, { peerId: 'host-peer' }));
          }
        },
        /**
         * メッセージ受信リスナー登録モック
         *
         * 解除用ダミー関数を返す。
         * RoomAction インターフェース互換のために定義。
         * @returns 解除用ダミー関数
         */
        onMessage: () => {
          /**
           * リスナー解除ダミー関数
           *
           * テスト用の空実装。
           * 購読解除関数型を満たすために定義。
           */
          return () => {};
        },
      }),
      /**
       * ピア参加ハンドラ登録モック
       *
       * 参加ハンドラを配列へ記録し解除用ダミー関数を返す。
       * テストからゲスト参加イベントを発火するために定義。
       * @param cb - ピア参加時のコールバック
       * @returns 解除用ダミー関数
       */
      onPeerJoin: (cb) => {
        peerJoinHandlers.push(cb);
        /**
         * ハンドラ解除ダミー関数
         *
         * テスト用の空実装。
         * 購読解除関数型を満たすために定義。
         */
        return () => {};
      },
      /**
       * ピア離脱ハンドラ登録モック
       *
       * 解除用ダミー関数を返す。
       * Room インターフェース互換のために定義。
       * @returns 解除用ダミー関数
       */
      onPeerLeave: () => {
        /**
         * ハンドラ解除ダミー関数
         *
         * テスト用の空実装。
         * 購読解除関数型を満たすために定義。
         */
        return () => {};
      },
      /**
       * ルーム退出モック
       *
       * 即時解決する Promise を返す。
       * テスト終了時の leave 呼び出しを通すために定義。
       */
      leave: async () => {},
    });

    /**
     * ゲスト側 Trystero ルームファクトリモック
     *
     * event 名前空間の受信コールバックを登録できるモックルームを生成する。
     * ホストからの即時 lobby_settings 送信を受信できるか検証するために定義。
     * @returns モックルームオブジェクト
     */
    const guestFactory: RoomFactory = () => ({
      /**
       * アクションチャネル生成モック
       *
       * event 受信コールバックを guestEventReceivers へ登録するモックアクションを返す。
       * ホスト側からの配送を受け取るために定義。
       * @param ns - アクション名前空間
       * @returns send / onMessage を備えたアクションオブジェクト
       */
      makeAction: <T>(ns: string) => ({
        /**
         * データ送信ダミー関数
         *
         * テスト用の空実装。
         * RoomAction インターフェース互換のために定義。
         */
        send: async () => {},
        /**
         * メッセージ受信リスナー登録モック
         *
         * event 名前空間のコールバックを guestEventReceivers へ追加する。
         * ホスト発のメッセージを受信できるようにするために定義。
         * @param cb - メッセージ受信コールバック
         * @returns 解除用ダミー関数
         */
        onMessage: (cb: (data: T, ctx: { peerId: string }) => void) => {
          if (ns === 'event') {
            guestEventReceivers.push(cb as unknown as (data: string, ctx: { peerId: string }) => void);
          }
          /**
           * リスナー解除ダミー関数
           *
           * テスト用の空実装。
           * 購読解除関数型を満たすために定義。
           */
          return () => {};
        },
      }),
      /**
       * ピア参加ハンドラ登録モック
       *
       * 解除用ダミー関数を返す。
       * Room インターフェース互換のために定義。
       * @returns 解除用ダミー関数
       */
      onPeerJoin: () => {
        /**
         * ハンドラ解除ダミー関数
         *
         * テスト用の空実装。
         * 購読解除関数型を満たすために定義。
         */
        return () => {};
      },
      /**
       * ピア離脱ハンドラ登録モック
       *
       * 解除用ダミー関数を返す。
       * Room インターフェース互換のために定義。
       * @returns 解除用ダミー関数
       */
      onPeerLeave: () => {
        /**
         * ハンドラ解除ダミー関数
         *
         * テスト用の空実装。
         * 購読解除関数型を満たすために定義。
         */
        return () => {};
      },
      /**
       * ルーム退出モック
       *
       * 即時解決する Promise を返す。
       * テスト終了時の leave 呼び出しを通すために定義。
       */
      leave: async () => {},
    });

    const receivedByGuest: string[] = [];
    const guestRoom = joinGuestRoom(
      'K7M2P9',
      {
        /**
         * ホスト接続確立コールバック
         *
         * イベントチャネルに受信ハンドラを登録し受信データを配列に保存する。
         * 即時送信された lobby_settings が受信できたか検証するために定義。
         * @param _stateCh - 状態送信用チャネル（未使用）
         * @param eventCh - イベント送信用チャネル
         */
        onHostConnected: (_stateCh, eventCh) => {
          /**
           * イベント受信ハンドラ
           *
           * 受信文字列を receivedByGuest 配列へ記録する。
           * lobby_settings の到達をアサートするために定義。
           * @param ev - メッセージイベント
           * @param ev.data - 受信したイベント文字列
           */
          eventCh.onmessage = (ev) => {
            receivedByGuest.push(ev.data);
          };
        },
      },
      guestFactory,
    );

    const hostRoom = createHostRoom(
      'K7M2P9',
      {
        /**
         * ゲスト参加時コールバック
         *
         * ゲスト参加直後に lobby_settings イベントを即座に送信する。
         * 接続確立直後のメッセージ配送保証をテストするために定義。
         * @param _peerId - 参加したゲストのピア ID（未使用）
         * @param session - 確立されたピアチャネルセッション
         */
        onGuestJoin: (_peerId, session) => {
          session.eventChannel.send(JSON.stringify({ type: 'lobby_settings', settings: { mapId: 'shibuya' } }));
        },
      },
      hostFactory,
    );

    peerJoinHandlers.forEach((h) => h({ peerId: 'guest-peer' }));
    expect(receivedByGuest).toHaveLength(1);
    expect(JSON.parse(receivedByGuest[0]).type).toBe('lobby_settings');

    await hostRoom.leave();
    await guestRoom.leave();
  });

  it('既にページを開いている状態で hashchange により #room= が入力・変更されたらルームIDを通知する', () => {
    const listeners = new Map<string, Array<() => void>>();
    const mockTarget = {
      location: { hash: '' },
      /**
       * イベントリスナー登録モック
       *
       * 指定イベント種別のリスナー配列へ関数を追加する。
       * hashchange イベントの発火をテストからシミュレートするために定義。
       * @param type - イベント種別名
       * @param fn - 登録するリスナー関数
       */
      addEventListener: (type: string, fn: () => void) => {
        const list = listeners.get(type) ?? [];
        list.push(fn);
        listeners.set(type, list);
      },
      /**
       * イベントリスナー解除モック
       *
       * 指定イベント種別のリスナー配列から該当関数を除外する。
       * アンサブスクライブ時のリスナー解除をテストするために定義。
       * @param type - イベント種別名
       * @param fn - 解除するリスナー関数
       */
      removeEventListener: (type: string, fn: () => void) => {
        const list = listeners.get(type) ?? [];
        listeners.set(
          type,
          list.filter((x) => x !== fn),
        );
      },
    };

    const detected: string[] = [];
    const unsub = bindRoomHashListener((roomId) => detected.push(roomId), mockTarget);

    mockTarget.location.hash = '#other=123';
    listeners.get('hashchange')?.forEach((fn) => fn());
    expect(detected).toEqual([]);

    mockTarget.location.hash = '#room=ab12cd';
    listeners.get('hashchange')?.forEach((fn) => fn());
    expect(detected).toEqual(['AB12CD']);

    unsub();
    mockTarget.location.hash = '#room=xy99zz';
    listeners.get('hashchange')?.forEach((fn) => fn());
    expect(detected).toEqual(['AB12CD']);
  });
});
