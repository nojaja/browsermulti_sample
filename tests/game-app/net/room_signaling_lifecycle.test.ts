import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import type {
  PeerChannelSession,
  RoomActionLike,
  RoomFactory,
  TrysteroRoomLike,
} from '../../../src/game-app/net/RoomSignaling';

const trystero = vi.hoisted(() => ({ joinRoom: vi.fn<typeof import('trystero').joinRoom>() }));
vi.mock('trystero', () => trystero);
const { joinRoom } = trystero;

// vitest は isolate: false のため、同じワーカーで先に走った別ファイルが実モジュール版の
// RoomSignaling を読み込み済みだと上のモックが効かない。
// モジュールキャッシュを捨ててから読み込み、必ずモック版の依存に結びつける。
vi.resetModules();
const { buildInviteUrl, createHostRoom, extractRoomIdFromHash, generateRoomId, joinGuestRoom } =
  await import('../../../src/game-app/net/RoomSignaling');
// このファイルで読み込んだモック版モジュールを共有キャッシュに残さず、後続ファイルへ漏らさない
afterAll(() => {
  vi.resetModules();
});

/** モックチャネルで受信を通知する関数 */
type MessageHandler = (data: unknown, context: { peerId: string }) => void;

/**
 * 参加・離脱・受信をテスト内で発行できるインメモリのルーム。
 * @returns ルーム生成モックとイベントの発行手段
 */
function makeRoom() {
  const messages = new Map<string, MessageHandler>();
  const send = vi.fn().mockResolvedValue(undefined);
  const leave = vi.fn().mockResolvedValue(undefined);
  const onPeerJoin = vi.fn<TrysteroRoomLike['onPeerJoin']>().mockReturnValue(vi.fn());
  const onPeerLeave = vi.fn<TrysteroRoomLike['onPeerLeave']>().mockReturnValue(vi.fn());
  /**
   * @param topic チャネルの名前
   * @returns 送受信を記録するチャネル
   */
  function makeAction<T>(topic: string): RoomActionLike<T> {
    return {
      /**
       * @param data チャネルに送るデータ
       * @param options 送信先の指定
       * @returns 送信処理の結果
       */
      send: (data, options) => send(topic, data, options),
      onMessage: vi.fn((handler: (data: T, context: { peerId: string }) => void) => {
        messages.set(topic, handler as MessageHandler);
        return vi.fn();
      }),
    };
  }
  const room = { makeAction, onPeerJoin, onPeerLeave, leave } satisfies TrysteroRoomLike;
  const factory = vi.fn<RoomFactory>().mockReturnValue(room);
  return { factory, room, send, leave, messages, onPeerJoin, onPeerLeave };
}

const hello = JSON.stringify({ type: '__host_hello__' });

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.mocked(joinRoom).mockReset();
});

describe('招待IDの生成と表示', () => {
  it('ブラウザーの乱数を優先し、指定桁数と共有用文字集合を守る', () => {
    const getRandomValues = vi.fn((buffer: Uint8Array) => buffer.set([0, 31, 32, 255, 16]));
    vi.stubGlobal('crypto', { getRandomValues });
    expect(generateRoomId(5)).toBe('2Z2ZJ');
    expect(getRandomValues).toHaveBeenCalledExactlyOnceWith(Uint8Array.from([0, 31, 32, 255, 16]));
  });

  it('ブラウザー乱数を使えないときも指定長の共有用IDを生成する', () => {
    vi.stubGlobal('crypto', undefined);
    vi.spyOn(Date, 'now').mockReturnValue(1000);
    expect(generateRoomId(8)).toBe('C3EVY72Z');
    expect(generateRoomId(0)).toBe('');
  });

  it.each([
    ['#foo=1&room=%20ab-c%09de%20', 'ABCDE'],
    ['#room=-+--', null],
    ['#room=', null],
    ['room=ABCD', null],
    ['#r=ABCD', null],
  ])('ハッシュ %s の招待IDは %s', (hash, expected) => {
    expect(extractRoomIdFromHash(hash)).toBe(expected);
  });

  it('招待リンクはクエリを保持し、既存のハッシュを置き換える', () => {
    expect(buildInviteUrl('https://example.test/match?view=1#old=1', ' ab-56 ')).toBe(
      'https://example.test/match?view=1#room=AB56',
    );
  });
});

describe('シグナリングチャネルのライフサイクル', () => {
  it('ホストは重複参加をまとめ、キック後の送受信と再通知を止める', async () => {
    const fake = makeRoom();
    vi.mocked(joinRoom).mockReturnValue(fake.room as unknown as ReturnType<typeof joinRoom>);
    const join = vi.fn<(id: string, session: PeerChannelSession) => void>();
    const onGuestLeave = vi.fn();
    const handle = createHostRoom(' ab-23 ', { onGuestJoin: join, onGuestLeave });
    expect(joinRoom).toHaveBeenCalledExactlyOnceWith({ appId: 'browsermulti01-tokyo-riot-v1' }, 'AB23');
    expect(handle.roomId).toBe('AB23');
    const arrived = fake.onPeerJoin.mock.calls[0][0];
    const left = fake.onPeerLeave.mock.calls[0][0];
    arrived({ peerId: 'guest' });
    arrived({ peerId: 'guest' });
    expect(join).toHaveBeenCalledTimes(1);
    expect(fake.send).toHaveBeenCalledExactlyOnceWith('event', hello, { target: 'guest' });
    const { stateChannel, eventChannel } = join.mock.calls[0][1];
    expect(stateChannel.readyState).toBe('open');
    expect(stateChannel.binaryType).toBe('arraybuffer');
    const open = vi.fn();
    const close = vi.fn();
    const closedProperty = vi.fn();
    stateChannel.addEventListener('open', open, { once: true });
    stateChannel.addEventListener('close', close);
    stateChannel.onclose = closedProperty;
    expect(open).toHaveBeenCalledTimes(1);
    const received = vi.fn();
    eventChannel.onmessage = received;
    fake.messages.get('event')?.('ready', { peerId: 'guest' });
    expect(received).toHaveBeenCalledExactlyOnceWith({ data: 'ready' });
    handle.kickPeer?.('none');
    expect(stateChannel.readyState).toBe('open');
    handle.kickPeer?.('guest');
    expect(stateChannel.readyState).toBe('closed');
    expect(eventChannel.readyState).toBe('closed');
    expect(close).toHaveBeenCalledTimes(1);
    expect(closedProperty).toHaveBeenCalledTimes(1);
    fake.messages.get('event')?.('late', { peerId: 'guest' });
    eventChannel.send('late');
    left({ peerId: 'guest' });
    expect(received).toHaveBeenCalledTimes(1);
    expect(fake.send).toHaveBeenCalledTimes(1);
    expect(onGuestLeave).not.toHaveBeenCalled();
    await handle.leave();
    expect(fake.leave).toHaveBeenCalledTimes(1);
  });

  it('ゲストはホストの離脱を一度通知し、同じホストと再接続できる', async () => {
    const fake = makeRoom();
    const connected =
      vi.fn<(...channels: [PeerChannelSession['stateChannel'], PeerChannelSession['eventChannel']]) => void>();
    const disconnected = vi.fn();
    const handle = joinGuestRoom(
      ' ab-23 ',
      { onHostConnected: connected, onHostDisconnected: disconnected },
      fake.factory,
    );
    expect(handle.roomId).toBe('AB23');
    const receiveEvent = fake.messages.get('event')!;
    const receiveState = fake.messages.get('state')!;
    const left = fake.onPeerLeave.mock.calls[0][0];
    const host = { peerId: 'host' };
    const other = { peerId: 'other' };
    receiveEvent('loading', other);
    receiveEvent(hello, host);
    receiveEvent(hello, host);
    expect(connected).toHaveBeenCalledTimes(1);
    const [state, events] = connected.mock.calls[0];
    const stateReceived = vi.fn();
    const eventReceived = vi.fn();
    state.onmessage = stateReceived;
    events.onmessage = eventReceived;
    const close = vi.fn();
    state.addEventListener('close', close, { once: true });
    receiveState('not-binary', host);
    receiveState(Uint8Array.of(9), other);
    const byteView = Uint8Array.of(9, 4, 2, 8).subarray(1, 3);
    receiveState(byteView, host);
    expect(stateReceived).toHaveBeenCalledExactlyOnceWith({ data: Uint8Array.of(4, 2).buffer });
    receiveEvent('not json', host);
    receiveEvent('ignored', other);
    expect(eventReceived).toHaveBeenCalledExactlyOnceWith({ data: 'not json' });
    left(other);
    expect(state.readyState).toBe('open');
    left(host);
    left(host);
    expect(disconnected).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(1);
    expect(events.readyState).toBe('closed');
    receiveEvent(hello, host);
    expect(connected).toHaveBeenCalledTimes(2);
    const [newState, newEvents] = connected.mock.calls[1];
    expect(newState).not.toBe(state);
    await handle.leave();
    expect(newState.readyState).toBe('closed');
    expect(newEvents.readyState).toBe('closed');
    expect(disconnected).toHaveBeenCalledTimes(1);
    expect(fake.leave).toHaveBeenCalledTimes(1);
  });
});
