import { describe, expect, it, vi } from 'vitest';
import { MapWaitLobbyError, MatchMapTransfer } from '../../../src/game-app/app/MatchMapTransfer';
import { encodeMapTransferMessages } from '../../../src/game-app/net/MapTransferProtocol';

/**
 * 開いているゲスト側チャネルと転送処理を組み合わせる。
 * @returns 転送処理と送信記録
 */
function createTransfer() {
  const send = vi.fn();
  const transfer = new MatchMapTransfer({
    /**
     * 送信内容を記録するゲスト側チャネルを返す。
     * @returns 接続済みのチャネル
     */
    getGuestEventChannel: () => ({ readyState: 'open', send }),
    /**
     * ロビーで試合開始を待っている状態を返す。
     * @returns 試合開始前のため false
     */
    getMatchInProgress: () => false,
  });
  return { transfer, send };
}

describe('ゲスト側のマップ取得', () => {
  it('別のマップの待機通知や試合イベントが届いても要求中の転送を完了できる', async () => {
    const { transfer, send } = createTransfer();
    const requested = transfer.requestMapFromHost('city');
    const missing = transfer.requestMapFromHost('port');
    expect(send.mock.calls.map(([data]) => JSON.parse(data))).toEqual([
      { type: 'map_request', mapId: 'city' },
      { type: 'map_request', mapId: 'port' },
    ]);
    expect(transfer.handleGuestMessage({ type: 'world_sync' })).toBe(false);
    expect(transfer.handleGuestMessage({ type: 'map_wait_lobby', mapId: 'port', reason: 'not_found' })).toBe(true);
    await expect(missing).rejects.toBeInstanceOf(MapWaitLobbyError);
    const bytes = new Uint8Array([1, 2, 3]);
    for (const message of encodeMapTransferMessages('city', bytes)) {
      expect(transfer.handleGuestMessage(JSON.parse(message))).toBe(true);
    }
    await expect(requested).resolves.toEqual(bytes);
  });

  it('同じマップでも別の接続の応答は混ざらない', async () => {
    const first = createTransfer().transfer;
    const second = createTransfer().transfer;
    const a = first.requestMapFromHost('city');
    const b = second.requestMapFromHost('city');
    second.handleGuestMessage({ type: 'map_wait_lobby', mapId: 'city', reason: 'match_in_progress' });
    first.handleGuestMessage({ type: 'map_wait_lobby', mapId: 'city', reason: 'not_found' });
    await expect(a).rejects.toMatchObject({ mapId: 'city', reason: 'not_found' });
    await expect(b).rejects.toMatchObject({ mapId: 'city', reason: 'match_in_progress' });
  });
});
