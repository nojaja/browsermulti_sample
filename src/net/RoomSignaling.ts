import { joinRoom } from 'trystero';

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

export interface TrysteroRoomLike {
  makeAction: <T>(namespace: string) => RoomActionLike<T>;
  onPeerJoin: (handler: (context: { peerId: string }) => void) => () => void;
  onPeerLeave: (handler: (context: { peerId: string }) => void) => () => void;
  leave: () => Promise<void>;
}

export type RoomFactory = (config: { appId: string }, roomId: string) => TrysteroRoomLike;

const defaultRoomFactory: RoomFactory = (config, roomId) =>
  joinRoom(config, roomId) as unknown as TrysteroRoomLike;

/**
 * Trystero は受信バイナリを Uint8Array (subarray 含む) で渡すため、
 * byteOffset を考慮した独立の ArrayBuffer へ正規化する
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

class TrysteroChannelAdapter<T> implements PeerMessageChannel<T> {
  private _readyState: ChannelReadyState = 'open';
  private openListeners: Array<{ fn: () => void; once: boolean }> = [];
  private closeListeners: Array<{ fn: () => void; once: boolean }> = [];

  binaryType = 'arraybuffer';
  onmessage: ((ev: { data: T }) => void) | null = null;
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;

  constructor(private readonly sender: (data: T) => void) {}

  get readyState(): ChannelReadyState {
    return this._readyState;
  }

  send(data: T): void {
    if (this._readyState !== 'open') return;
    this.sender(data);
  }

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

  emitMessage(data: T): void {
    if (this._readyState !== 'open') return;
    this.onmessage?.({ data });
  }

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
 * 視認性の高い文字セットから短いルームIDを生成する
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
    for (let i = 0; i < length; i++) {
      chars.push(ROOM_ID_ALPHABET[Math.floor(Math.random() * ROOM_ID_ALPHABET.length)]);
    }
  }
  return chars.join('');
}

export function normalizeRoomId(raw: string): string {
  return raw.replace(/[\s-]+/g, '').trim().toUpperCase();
}

export function buildInviteUrl(baseUrl: string, roomId: string): string {
  const cleanBase = baseUrl.split('#')[0];
  return `${cleanBase}#room=${normalizeRoomId(roomId)}`;
}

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
 * 既に開いているページで URL ハッシュ (#room=...) が変更されたときに通知する
 */
export function bindRoomHashListener(
  onRoomId: (roomId: string) => void,
  target: HashListenerTarget = window
): () => void {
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
}

export interface ActiveRoomHandle {
  roomId: string;
  leave: () => Promise<void>;
  kickPeer?: (peerId: string) => void;
}

/**
 * ホスト側: 1つのルームIDで複数ゲストを待ち受ける Trystero ルームを開く
 */
export function createHostRoom(
  roomId: string,
  callbacks: HostRoomCallbacks,
  roomFactory: RoomFactory = defaultRoomFactory
): ActiveRoomHandle {
  const normalizedId = normalizeRoomId(roomId);
  const room = roomFactory({ appId: DEFAULT_APP_ID }, normalizedId);
  const stateAction = room.makeAction<ArrayBuffer>('state');
  const eventAction = room.makeAction<string>('event');

  const peers = new Map<
    string,
    {
      stateChannel: TrysteroChannelAdapter<ArrayBuffer>;
      eventChannel: TrysteroChannelAdapter<string>;
    }
  >();

  const sendSafe = <T>(action: RoomActionLike<T>, data: T, target: string) => {
    void action.send(data, { target }).catch(() => {
      // ignore transient send errors on disconnecting peers
    });
  };

  room.onPeerJoin(({ peerId }) => {
    if (peers.has(peerId)) return;
    const stateChannel = new TrysteroChannelAdapter<ArrayBuffer>((buf) =>
      sendSafe(stateAction, buf, peerId)
    );
    const eventChannel = new TrysteroChannelAdapter<string>((text) =>
      sendSafe(eventAction, text, peerId)
    );
    peers.set(peerId, { stateChannel, eventChannel });
    sendSafe(eventAction, JSON.stringify({ type: '__host_hello__' }), peerId);
    callbacks.onGuestJoin(peerId, { stateChannel, eventChannel });
  });

  room.onPeerLeave(({ peerId }) => {
    const entry = peers.get(peerId);
    if (!entry) return;
    peers.delete(peerId);
    entry.stateChannel.close();
    entry.eventChannel.close();
    callbacks.onGuestLeave?.(peerId);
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
    kickPeer: (peerId: string) => {
      const entry = peers.get(peerId);
      if (!entry) return;
      peers.delete(peerId);
      entry.stateChannel.close();
      entry.eventChannel.close();
    },
    leave: async () => {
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
  onHostConnected: (
    stateChannel: PeerMessageChannel<ArrayBuffer>,
    eventChannel: PeerMessageChannel<string>
  ) => void;
  onHostDisconnected?: () => void;
}

/**
 * ゲスト側: 短いルームIDで Trystero ルームへ参加し、ホストとのチャネルを自動確立する
 */
export function joinGuestRoom(
  roomId: string,
  callbacks: GuestRoomCallbacks,
  roomFactory: RoomFactory = defaultRoomFactory
): ActiveRoomHandle {
  const normalizedId = normalizeRoomId(roomId);
  const room = roomFactory({ appId: DEFAULT_APP_ID }, normalizedId);
  const stateAction = room.makeAction<ArrayBuffer>('state');
  const eventAction = room.makeAction<string>('event');

  let hostPeerId: string | null = null;
  let stateChannel: TrysteroChannelAdapter<ArrayBuffer> | null = null;
  let eventChannel: TrysteroChannelAdapter<string> | null = null;

  const sendSafe = <T>(action: RoomActionLike<T>, data: T, target: string) => {
    void action.send(data, { target }).catch(() => {
      // ignore transient send errors
    });
  };

  eventAction.onMessage((data, { peerId }) => {
    if (typeof data === 'string') {
      try {
        const parsed = JSON.parse(data) as { type?: string };
        if (parsed?.type === '__host_hello__') {
          if (hostPeerId === peerId && stateChannel && eventChannel) {
            return;
          }
          hostPeerId = peerId;
          stateChannel = new TrysteroChannelAdapter<ArrayBuffer>((buf) =>
            sendSafe(stateAction, buf, peerId)
          );
          eventChannel = new TrysteroChannelAdapter<string>((text) =>
            sendSafe(eventAction, text, peerId)
          );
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
    callbacks.onHostDisconnected?.();
  });

  return {
    roomId: normalizedId,
    leave: async () => {
      hostPeerId = null;
      stateChannel?.close();
      eventChannel?.close();
      await room.leave();
    },
  };
}
