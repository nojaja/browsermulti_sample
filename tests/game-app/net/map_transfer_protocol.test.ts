import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  encodeMapTransferMessages,
  MAP_TRANSFER_CHUNK_BYTES,
  MapTransferReceiver,
  type MapTransferResult,
} from '../../../src/game-app/net/MapTransferProtocol';

const MAP_ID = 'custom_map_1';

/**
 * 決まった模様のバイト列を作る
 * @param length バイト数
 * @returns テスト用ペイロード
 */
function makePayload(length: number): Uint8Array {
  return Uint8Array.from({ length }, (_, i) => (i * 31) & 0xff);
}

/**
 * 2 つのバイト列が最初に食い違う位置を返す（一致なら -1）。
 * 大きな配列の toEqual 差分生成は遅いため、位置だけで比較する。
 * @param actual 実際のバイト列
 * @param expected 期待するバイト列
 * @returns 最初の不一致位置
 */
function firstMismatch(actual: Uint8Array, expected: Uint8Array): number {
  if (actual.byteLength !== expected.byteLength) return Math.min(actual.byteLength, expected.byteLength);
  return expected.findIndex((byte, i) => actual[i] !== byte);
}

/**
 * JSON 文字列のメッセージ群を受信側へ流し、各戻り値を返す
 * @param receiver 受信側
 * @param messages 受信させる JSON 文字列またはオブジェクト
 * @returns handleMessage の戻り値一覧
 */
function feed(receiver: MapTransferReceiver, messages: Array<string | Record<string, unknown>>): boolean[] {
  return messages.map((m) =>
    receiver.handleMessage(typeof m === 'string' ? (JSON.parse(m) as Record<string, unknown>) : m),
  );
}

/**
 * Promise の決着状態を観測できるよう記録する
 * @param promise 対象 Promise
 * @returns 決着内容（未決着なら status: 'pending'）
 */
function track(promise: Promise<MapTransferResult>): { status: string; value?: MapTransferResult; error?: Error } {
  const record: { status: string; value?: MapTransferResult; error?: Error } = { status: 'pending' };
  promise.then(
    (value) => Object.assign(record, { status: 'resolved', value }),
    (error: Error) => Object.assign(record, { status: 'rejected', error }),
  );
  return record;
}

/**
 * 保留中のタイマーをすべて進めてから Promise の決着状態を返す。
 * 変異で応答が来なくても受信側のタイムアウトで必ず決着するため、テストが止まらない。
 * @param promise 対象 Promise
 * @returns 決着内容
 */
async function settle(
  promise: Promise<MapTransferResult>,
): Promise<{ status: string; value?: MapTransferResult; error?: Error }> {
  const record = track(promise);
  await vi.runAllTimersAsync();
  return record;
}

/**
 * 2 バイトのデータを持つチャンクメッセージを作る
 * @param index チャンク番号（省略時は index を持たない）
 * @returns チャンクメッセージ
 */
function chunk(index?: number): Record<string, unknown> {
  return {
    type: 'map_transfer_chunk',
    mapId: MAP_ID,
    ...(index === undefined ? {} : { index }),
    dataBase64: btoa('ab'),
  };
}

describe('MapTransferProtocol (tar.gz チャンク分割配布 & 試合中ロビー待機)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('tar.gz バイナリをチャンク分割送信し、受信側で完全に復元できること', async () => {
    const payload = makePayload(40000);
    const receiver = new MapTransferReceiver();
    const sentMessages: string[] = [];
    const promise = receiver.waitForMap(MAP_ID, (json) => sentMessages.push(json), 5000);

    expect(sentMessages).toHaveLength(1);
    expect(receiver.pendingCount).toBe(1);
    expect(JSON.parse(sentMessages[0])).toEqual({ type: 'map_request', mapId: MAP_ID });

    const transferMsgs = encodeMapTransferMessages(MAP_ID, payload);
    expect(transferMsgs).toHaveLength(5); // start + 3 chunks + end
    expect(feed(receiver, transferMsgs)).toEqual([true, true, true, true, true]);

    expect(vi.getTimerCount()).toBe(0);
    expect(receiver.pendingCount).toBe(0);
    const { status, value } = await settle(promise);
    expect(status).toBe('resolved');
    expect(value?.waitLobby).toBe(false);
    if (value && !value.waitLobby) {
      expect(firstMismatch(value.data, payload)).toBe(-1);
    }
  });

  it('チャンク境界ちょうどのデータは余分な空チャンクを作らず、各メッセージの内容が仕様どおりであること', () => {
    const payload = makePayload(MAP_TRANSFER_CHUNK_BYTES * 2);
    const msgs = encodeMapTransferMessages(MAP_ID, payload).map((m) => JSON.parse(m) as Record<string, unknown>);

    expect(msgs).toHaveLength(4);
    expect(msgs[0]).toEqual({
      type: 'map_transfer_start',
      mapId: MAP_ID,
      totalBytes: MAP_TRANSFER_CHUNK_BYTES * 2,
      totalChunks: 2,
    });
    expect(msgs.slice(1, 3).map((m) => [m.type, m.mapId, m.index, atob(String(m.dataBase64)).length])).toEqual([
      ['map_transfer_chunk', MAP_ID, 0, MAP_TRANSFER_CHUNK_BYTES],
      ['map_transfer_chunk', MAP_ID, 1, MAP_TRANSFER_CHUNK_BYTES],
    ]);
    expect(atob(String(msgs[2].dataBase64)).charCodeAt(0)).toBe(payload[MAP_TRANSFER_CHUNK_BYTES]);
    expect(msgs[3]).toEqual({ type: 'map_transfer_end', mapId: MAP_ID });
  });

  it('空データでも空チャンクを1件送り、受信側で長さ 0 として復元できること', async () => {
    const msgs = encodeMapTransferMessages(MAP_ID, new Uint8Array(0));
    expect(msgs.map((m) => JSON.parse(m) as Record<string, unknown>)).toEqual([
      { type: 'map_transfer_start', mapId: MAP_ID, totalBytes: 0, totalChunks: 1 },
      { type: 'map_transfer_chunk', mapId: MAP_ID, index: 0, dataBase64: '' },
      { type: 'map_transfer_end', mapId: MAP_ID },
    ]);

    const receiver = new MapTransferReceiver();
    const promise = receiver.waitForMap(MAP_ID, () => {}, 5000);
    feed(receiver, msgs);
    expect(await settle(promise)).toEqual({ status: 'resolved', value: { waitLobby: false, data: new Uint8Array(0) } });
  });

  it('dataBase64 が無いチャンクは空データとして受理すること', async () => {
    const receiver = new MapTransferReceiver();
    const promise = receiver.waitForMap(MAP_ID, () => {}, 5000);
    feed(receiver, [
      { type: 'map_transfer_start', mapId: MAP_ID, totalBytes: 0, totalChunks: 1 },
      { type: 'map_transfer_chunk', mapId: MAP_ID, index: 0 },
      { type: 'map_transfer_end', mapId: MAP_ID },
    ]);
    expect(await settle(promise)).toEqual({ status: 'resolved', value: { waitLobby: false, data: new Uint8Array(0) } });
  });

  it('ホストから map_wait_lobby を受信した場合はロビー待機レスポンスを返し、タイマーを止めること', async () => {
    const receiver = new MapTransferReceiver();
    const promise = receiver.waitForMap(MAP_ID, () => {}, 5000);

    expect(receiver.handleMessage({ type: 'map_wait_lobby', mapId: MAP_ID, reason: 'host_busy' })).toBe(true);

    expect(vi.getTimerCount()).toBe(0);
    expect(receiver.pendingCount).toBe(0);
    expect(await settle(promise)).toEqual({ status: 'resolved', value: { waitLobby: true, reason: 'host_busy' } });
  });

  it('map_wait_lobby に reason が無ければ match_in_progress を理由とすること', async () => {
    const receiver = new MapTransferReceiver();
    const promise = receiver.waitForMap(MAP_ID, () => {}, 5000);
    receiver.handleMessage({ type: 'map_wait_lobby', mapId: MAP_ID });
    expect(await settle(promise)).toEqual({
      status: 'resolved',
      value: { waitLobby: true, reason: 'match_in_progress' },
    });
  });

  it('mapId が文字列でないメッセージは空文字の mapId として扱うこと', async () => {
    const receiver = new MapTransferReceiver();
    const promise = receiver.waitForMap('', () => {}, 5000);
    receiver.handleMessage({ type: 'map_wait_lobby', mapId: 42, reason: 'r' });
    expect(await settle(promise)).toEqual({ status: 'resolved', value: { waitLobby: true, reason: 'r' } });
  });

  it('期限までに応答が無ければタイムアウトで reject すること', async () => {
    const receiver = new MapTransferReceiver();
    const record = track(receiver.waitForMap(MAP_ID, () => {}, 5000));

    await vi.advanceTimersByTimeAsync(4999);
    expect(record.status).toBe('pending');
    await vi.advanceTimersByTimeAsync(1);
    expect(record.status).toBe('rejected');
    expect(record.error?.message).toBe(`Map transfer timed out for "${MAP_ID}"`);
    expect(receiver.pendingCount).toBe(0);
  });

  it('同じ mapId を再要求すると前回のタイマーを止め、新しい要求だけが待機対象になること', async () => {
    const receiver = new MapTransferReceiver();
    const first = track(receiver.waitForMap(MAP_ID, () => {}, 1000));
    const second = track(receiver.waitForMap(MAP_ID, () => {}, 5000));
    expect(vi.getTimerCount()).toBe(1);
    expect(receiver.pendingCount).toBe(1);

    receiver.handleMessage({ type: 'map_wait_lobby', mapId: MAP_ID });
    await vi.advanceTimersByTimeAsync(6000);
    expect(first.status).toBe('pending');
    expect(second.status).toBe('resolved');
  });

  it('転送以外のメッセージは false、待機していない mapId の転送メッセージは true を返して何もしないこと', async () => {
    const receiver = new MapTransferReceiver();
    const record = track(receiver.waitForMap(MAP_ID, () => {}, 5000));

    expect(receiver.handleMessage({ type: 'chat', mapId: MAP_ID })).toBe(false);
    expect(feed(receiver, encodeMapTransferMessages('other_map', makePayload(10)))).toEqual([true, true, true]);
    expect(receiver.handleMessage({ type: 'map_wait_lobby', mapId: 'other_map' })).toBe(true);
    await vi.advanceTimersByTimeAsync(0);
    expect(record.status).toBe('pending');
  });

  it('重複・範囲外・index 欠落のチャンクは数えず、不足したまま end を受けたら reject すること', async () => {
    const receiver = new MapTransferReceiver();
    const promise = receiver.waitForMap(MAP_ID, () => {}, 5000);
    feed(receiver, [
      { type: 'map_transfer_start', mapId: MAP_ID, totalBytes: 4, totalChunks: 2 },
      chunk(0),
      chunk(0),
      chunk(-1),
      chunk(2),
      chunk(),
      { type: 'map_transfer_end', mapId: MAP_ID },
    ]);

    expect(vi.getTimerCount()).toBe(0);
    expect(receiver.pendingCount).toBe(0);
    const { status, error } = await settle(promise);
    expect([status, error?.message]).toEqual(['rejected', `Incomplete map transfer for "${MAP_ID}"`]);
  });

  it('clear で待機中の要求をすべて cancelled として reject し、タイマーを止めること', async () => {
    const receiver = new MapTransferReceiver();
    const a = track(receiver.waitForMap('a', () => {}, 5000));
    const b = track(receiver.waitForMap('b', () => {}, 5000));

    receiver.clear();
    await vi.advanceTimersByTimeAsync(0);
    expect([a.status, a.error?.message, b.status, b.error?.message]).toEqual([
      'rejected',
      'Map transfer cancelled',
      'rejected',
      'Map transfer cancelled',
    ]);
    expect(vi.getTimerCount()).toBe(0);
    expect(receiver.pendingCount).toBe(0);

    const c = track(receiver.waitForMap('a', () => {}, 5000));
    receiver.handleMessage({ type: 'map_wait_lobby', mapId: 'a' });
    await vi.advanceTimersByTimeAsync(0);
    expect(c.status).toBe('resolved');
  });
});
