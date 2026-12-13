import { describe, expect, it } from 'vitest';
import {
  encodeMapTransferMessages,
  MapTransferReceiver,
} from '../../src/game-app/net/MapTransferProtocol';

describe('MapTransferProtocol (tar.gz チャンク分割配布 & 試合中ロビー待機)', () => {
  it('tar.gz バイナリをチャンク分割送信し、受信側で完全に復元できること', async () => {
    const payload = new Uint8Array(40000);
    for (let i = 0; i < payload.length; i++) {
      payload[i] = (i * 31) & 0xff;
    }

    const receiver = new MapTransferReceiver();
    const sentMessages: string[] = [];
    const promise = receiver.waitForMap(
      'custom_map_1',
      (json) => sentMessages.push(json),
      5000,
    );

    expect(sentMessages).toHaveLength(1);
    expect(JSON.parse(sentMessages[0])).toEqual({ type: 'map_request', mapId: 'custom_map_1' });

    const transferMsgs = encodeMapTransferMessages('custom_map_1', payload);
    expect(transferMsgs.length).toBeGreaterThanOrEqual(4); // start + 3 chunks + end

    for (const raw of transferMsgs) {
      receiver.handleMessage(JSON.parse(raw) as Record<string, unknown>);
    }

    const result = await promise;
    expect(result.waitLobby).toBe(false);
    if (!result.waitLobby) {
      expect(result.data).toEqual(payload);
    }
  });

  it('ホストから map_wait_lobby を受信した場合はロビー待機レスポンスを返すこと', async () => {
    const receiver = new MapTransferReceiver();
    const promise = receiver.waitForMap('custom_map_1', () => {}, 5000);

    receiver.handleMessage({
      type: 'map_wait_lobby',
      mapId: 'custom_map_1',
      reason: 'match_in_progress',
    });

    const result = await promise;
    expect(result.waitLobby).toBe(true);
    if (result.waitLobby) {
      expect(result.reason).toBe('match_in_progress');
    }
  });
});
