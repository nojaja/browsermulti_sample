import { describe, it, expect, vi } from 'vitest';
import {
  encodeInputPacket,
  decodeInputPacket,
  encodeSnapshotPacket,
  decodeSnapshotPacket,
  filterEntitiesByAOI,
  SnapshotEntity,
} from '../src/net/BinaryProtocol';
import {
  generateRoomId,
  normalizeRoomId,
  buildInviteUrl,
  extractRoomIdFromHash,
  bindRoomHashListener,
  createHostRoom,
  joinGuestRoom,
  type RoomFactory,
} from '../src/net/RoomSignaling';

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
    expect(buf.byteLength).toBe(12);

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

    const mockFactory: RoomFactory = () => ({
      makeAction: <T>(ns: string) => {
        if (ns === 'state') {
          return {
            send: async (data: T, opts?: { target?: unknown }) => {
              stateSent.push({ data: data as unknown as ArrayBuffer, target: opts?.target });
            },
            onMessage: () => () => {},
          };
        }
        return {
          send: async (data: T, opts?: { target?: unknown }) => {
            eventSent.push({ data: data as unknown as string, target: opts?.target });
          },
          onMessage: (cb: (data: T, ctx: { peerId: string }) => void) => {
            eventReceivers.push(cb as unknown as (data: string, ctx: { peerId: string }) => void);
            return () => {};
          },
        };
      },
      onPeerJoin: (cb) => {
        peerJoinHandlers.push(cb);
        return () => {};
      },
      onPeerLeave: (cb) => {
        peerLeaveHandlers.push(cb);
        return () => {};
      },
      leave: leaveMock,
    });

    const joinedPeers: string[] = [];
    const leftPeers: string[] = [];
    const sessions = new Map<string, { stateChannel: any; eventChannel: any }>();

    const hostRoom = createHostRoom(
      'K7M2P9',
      {
        onGuestJoin: (peerId, session) => {
          joinedPeers.push(peerId);
          sessions.set(peerId, session);
        },
        onGuestLeave: (peerId) => {
          leftPeers.push(peerId);
        },
      },
      mockFactory
    );

    // 1つのルームに2人のゲストが参加
    peerJoinHandlers.forEach((h) => h({ peerId: 'trystero-g1' }));
    peerJoinHandlers.forEach((h) => h({ peerId: 'trystero-g2' }));

    expect(joinedPeers).toEqual(['trystero-g1', 'trystero-g2']);
    expect(sessions.get('trystero-g1')?.eventChannel.readyState).toBe('open');
    expect(sessions.get('trystero-g2')?.eventChannel.readyState).toBe('open');

    // ホストから host_hello が各ゲスト宛に送信される（onGuestJoin 内の送信より先に出ること）
    const g1HelloIdx = eventSent.findIndex((m) => m.target === 'trystero-g1' && m.data.includes('__host_hello__'));
    expect(g1HelloIdx).toBeGreaterThanOrEqual(0);
    expect(eventSent.some((m) => m.target === 'trystero-g2' && m.data.includes('__host_hello__'))).toBe(true);

    // ゲスト1宛にスナップショット送信
    const buf = new ArrayBuffer(8);
    sessions.get('trystero-g1')?.stateChannel.send(buf);
    expect(stateSent).toHaveLength(1);
    expect(stateSent[0].target).toBe('trystero-g1');

    // ゲスト2からのイベント受信がゲスト2のチャネルに届く
    const g2Messages: string[] = [];
    sessions.get('trystero-g2')!.eventChannel.onmessage = (ev: { data: string }) => {
      g2Messages.push(ev.data);
    };
    eventReceivers.forEach((r) => r('{"type":"guest_profile"}', { peerId: 'trystero-g2' }));
    expect(g2Messages).toEqual(['{"type":"guest_profile"}']);

    // ゲスト1が離脱
    peerLeaveHandlers.forEach((h) => h({ peerId: 'trystero-g1' }));
    expect(leftPeers).toEqual(['trystero-g1']);
    expect(sessions.get('trystero-g1')?.eventChannel.readyState).toBe('closed');

    // ホストがゲスト2をキック
    hostRoom.kickPeer?.('trystero-g2');
    expect(sessions.get('trystero-g2')?.eventChannel.readyState).toBe('closed');

    await hostRoom.leave();
    expect(leaveMock).toHaveBeenCalledTimes(1);
  });

  it('ゲストはホストからの __host_hello__ を受けてホストとだけ通信チャネルを確立する', async () => {
    const peerLeaveHandlers: Array<(ctx: { peerId: string }) => void> = [];
    const eventSent: Array<{ data: string; target?: unknown }> = [];
    const eventReceivers: Array<(data: string, ctx: { peerId: string }) => void> = [];
    const stateReceivers: Array<(data: ArrayBuffer, ctx: { peerId: string }) => void> = [];

    const mockFactory: RoomFactory = () => ({
      makeAction: <T>(ns: string) => {
        if (ns === 'state') {
          return {
            send: async () => {},
            onMessage: (cb: (data: T, ctx: { peerId: string }) => void) => {
              stateReceivers.push(cb as unknown as (data: ArrayBuffer, ctx: { peerId: string }) => void);
              return () => {};
            },
          };
        }
        return {
          send: async (data: T, opts?: { target?: unknown }) => {
            eventSent.push({ data: data as unknown as string, target: opts?.target });
          },
          onMessage: (cb: (data: T, ctx: { peerId: string }) => void) => {
            eventReceivers.push(cb as unknown as (data: string, ctx: { peerId: string }) => void);
            return () => {};
          },
        };
      },
      onPeerJoin: () => () => {},
      onPeerLeave: (cb) => {
        peerLeaveHandlers.push(cb);
        return () => {};
      },
      leave: async () => {},
    });

    let connectedChannels: { stateChannel: any; eventChannel: any } | null = null;
    const receivedEvents: string[] = [];
    const receivedStates: ArrayBuffer[] = [];

    const guestRoom = joinGuestRoom(
      'K7M2P9',
      {
        onHostConnected: (stateChannel, eventChannel) => {
          connectedChannels = { stateChannel, eventChannel };
          eventChannel.onmessage = (ev: { data: string }) => receivedEvents.push(ev.data);
          stateChannel.onmessage = (ev: { data: ArrayBuffer }) => receivedStates.push(ev.data);
        },
      },
      mockFactory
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
    connectedChannels!.eventChannel.send('{"type":"guest_profile"}');
    expect(eventSent).toEqual([{ data: '{"type":"guest_profile"}', target: 'host-peer' }]);

    await guestRoom.leave();
  });

  it('Trystero が byteOffset > 0 の Uint8Array (subarray) でバイナリを返しても正確な ArrayBuffer として受信・デコードできる', async () => {
    const peerJoinHandlers: Array<(ctx: { peerId: string }) => void> = [];
    const hostStateReceivers: Array<(data: ArrayBuffer, ctx: { peerId: string }) => void> = [];
    const guestStateReceivers: Array<(data: ArrayBuffer, ctx: { peerId: string }) => void> = [];
    const guestEventReceivers: Array<(data: string, ctx: { peerId: string }) => void> = [];

    const makeMockFactory = (
      stateReceivers: Array<(data: ArrayBuffer, ctx: { peerId: string }) => void>,
      eventReceivers?: Array<(data: string, ctx: { peerId: string }) => void>
    ): RoomFactory => {
      return () => ({
        makeAction: <T>(ns: string) => ({
          send: async () => {},
          onMessage: (cb: (data: T, ctx: { peerId: string }) => void) => {
            if (ns === 'state') {
              stateReceivers.push(cb as unknown as (data: ArrayBuffer, ctx: { peerId: string }) => void);
            } else if (eventReceivers) {
              eventReceivers.push(cb as unknown as (data: string, ctx: { peerId: string }) => void);
            }
            return () => {};
          },
        }),
        onPeerJoin: (cb) => {
          peerJoinHandlers.push(cb);
          return () => {};
        },
        onPeerLeave: () => () => {},
        leave: async () => {},
      });
    };

    // ホスト側: Uint8Array (subarray) で入力パケットを受信
    let hostGuestStateCh: any = null;
    const hostRoom = createHostRoom(
      'K7M2P9',
      {
        onGuestJoin: (_peerId, session) => {
          hostGuestStateCh = session.stateChannel;
        },
      },
      makeMockFactory(hostStateReceivers)
    );
    peerJoinHandlers.forEach((h) => h({ peerId: 'guest-peer' }));

    const receivedHostInputs: ArrayBuffer[] = [];
    hostGuestStateCh.onmessage = (ev: { data: unknown }) => {
      if (ev.data instanceof ArrayBuffer) {
        receivedHostInputs.push(ev.data);
      }
    };

    const rawInputBuf = new Uint8Array(
      encodeInputPacket({ seq: 77, moveX: 0.5, moveY: -0.25, aimAngle: 1.0, actions: 5 })
    );
    const framedInput = new Uint8Array(4 + rawInputBuf.byteLength);
    framedInput.set([0xff, 0xaa, 0xbb, 0xcc], 0);
    framedInput.set(rawInputBuf, 4);
    const inputSubarray = framedInput.subarray(4);

    hostStateReceivers.forEach((r) => r(inputSubarray as unknown as ArrayBuffer, { peerId: 'guest-peer' }));
    expect(receivedHostInputs).toHaveLength(1);
    const decodedInput = decodeInputPacket(receivedHostInputs[0]);
    expect(decodedInput.seq).toBe(77);
    expect(decodedInput.actions).toBe(5);
    expect(decodedInput.moveX).toBeCloseTo(0.5, 2);

    // ゲスト側: Uint8Array (subarray) でスナップショットを受信
    let guestStateCh: any = null;
    const guestRoom = joinGuestRoom(
      'K7M2P9',
      {
        onHostConnected: (stateChannel) => {
          guestStateCh = stateChannel;
        },
      },
      makeMockFactory(guestStateReceivers, guestEventReceivers)
    );
    guestEventReceivers.forEach((r) => r(JSON.stringify({ type: '__host_hello__' }), { peerId: 'host-peer' }));

    const receivedGuestSnaps: ArrayBuffer[] = [];
    guestStateCh.onmessage = (ev: { data: unknown }) => {
      if (ev.data instanceof ArrayBuffer) {
        receivedGuestSnaps.push(ev.data);
      }
    };

    const rawSnapBuf = new Uint8Array(
      encodeSnapshotPacket(123, [
        { numericId: 1, kind: 0, x: 50, y: 60, z: 0, angle: 0, vx: 0, vy: 0, flags: 1 },
      ])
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

    const hostFactory: RoomFactory = () => ({
      makeAction: <T>(ns: string) => ({
        send: async (data: T) => {
          if (ns === 'event' && typeof data === 'string') {
            guestEventReceivers.forEach((r) => r(data, { peerId: 'host-peer' }));
          }
        },
        onMessage: () => () => {},
      }),
      onPeerJoin: (cb) => {
        peerJoinHandlers.push(cb);
        return () => {};
      },
      onPeerLeave: () => () => {},
      leave: async () => {},
    });

    const guestFactory: RoomFactory = () => ({
      makeAction: <T>(ns: string) => ({
        send: async () => {},
        onMessage: (cb: (data: T, ctx: { peerId: string }) => void) => {
          if (ns === 'event') {
            guestEventReceivers.push(cb as unknown as (data: string, ctx: { peerId: string }) => void);
          }
          return () => {};
        },
      }),
      onPeerJoin: () => () => {},
      onPeerLeave: () => () => {},
      leave: async () => {},
    });

    const receivedByGuest: string[] = [];
    const guestRoom = joinGuestRoom(
      'K7M2P9',
      {
        onHostConnected: (_stateCh, eventCh) => {
          eventCh.onmessage = (ev) => {
            receivedByGuest.push(ev.data);
          };
        },
      },
      guestFactory
    );

    const hostRoom = createHostRoom(
      'K7M2P9',
      {
        onGuestJoin: (_peerId, session) => {
          session.eventChannel.send(JSON.stringify({ type: 'lobby_settings', settings: { mapId: 'shibuya' } }));
        },
      },
      hostFactory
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
      addEventListener: (type: string, fn: () => void) => {
        const list = listeners.get(type) ?? [];
        list.push(fn);
        listeners.set(type, list);
      },
      removeEventListener: (type: string, fn: () => void) => {
        const list = listeners.get(type) ?? [];
        listeners.set(
          type,
          list.filter((x) => x !== fn)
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
