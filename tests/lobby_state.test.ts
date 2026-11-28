import { describe, it, expect } from 'vitest';
import {
  applyGuestProfileUpdate,
  canAcceptGuestJoin,
  formatLobbySettingsRows,
  nextSpectateTargetId,
  type LobbyMatchSettings,
} from '../src/net/LobbyState';

describe('LobbyState (ロビー設定同期・名前変更通知・定員・観戦切替)', () => {
  it('初回ゲストプロフィール受信時は guest_1 ではなくプレイヤー名で参加メッセージを生成する', () => {
    const first = applyGuestProfileUpdate(
      { peerId: 'guest_1', guestName: undefined, announcedJoin: false },
      { name: 'Taro', colorIndex: 2 }
    );
    expect(first.guestName).toBe('Taro');
    expect(first.announcedJoin).toBe(true);
    expect(first.systemMessage).toBe('Taro がルームに参加しました。');
  });

  it('既に接続済みのゲストが名前を変更した場合は名前変更メッセージを生成する', () => {
    const renamed = applyGuestProfileUpdate(
      { peerId: 'guest_1', guestName: 'Taro', announcedJoin: true },
      { name: 'Jiro', colorIndex: 2 }
    );
    expect(renamed.guestName).toBe('Jiro');
    expect(renamed.systemMessage).toBe('Taro が名前を Jiro に変更しました。');

    // 同じ名前ならメッセージなし
    const same = applyGuestProfileUpdate(
      { peerId: 'guest_1', guestName: 'Jiro', announcedJoin: true },
      { name: 'Jiro', colorIndex: 3 }
    );
    expect(same.systemMessage).toBeNull();
  });

  it('最大ゲスト数の上限判定ができ、ゲーム開始後は観戦モードとして受け入れ可能', () => {
    // 待機中: 定員2名で現在1名 -> OK
    expect(canAcceptGuestJoin(1, 2, false)).toEqual({ allowed: true, asSpectator: false });
    // 待機中: 定員2名で現在2名 -> 拒否
    expect(canAcceptGuestJoin(2, 2, false)).toEqual({
      allowed: false,
      asSpectator: false,
      reason: 'ルームが満員です（最大ゲスト数: 2名）',
    });
    // ゲーム進行中 -> 観戦モードで受け入れ
    expect(canAcceptGuestJoin(2, 2, true)).toEqual({ allowed: true, asSpectator: true });
  });

  it('ロビー設定をゲスト画面表示用のラベル一覧に整形できる', () => {
    const settings: LobbyMatchSettings = {
      mapId: 'shibuya',
      mapName: '渋谷エリア',
      mode: 'points',
      botCount: 2,
      timeLimitSec: 300,
      copsEnabled: true,
      targetValue: 50000,
      maxGuests: 4,
    };
    const rows = formatLobbySettingsRows(settings);
    expect(rows).toContainEqual({ label: 'マップ', value: '渋谷エリア' });
    expect(rows).toContainEqual({ label: 'ゲームモード', value: 'Points（スコア戦）' });
    expect(rows).toContainEqual({ label: '最大ゲスト数', value: '4名' });
    expect(rows).toContainEqual({ label: '制限時間', value: '5分' });
  });

  it('観戦モードで十字キー方向に応じて参加者を循環切り替えできる', () => {
    const ids = ['p1', 'guest_1', 'bot_1'];
    expect(nextSpectateTargetId(ids, 'p1', 1)).toBe('guest_1');
    expect(nextSpectateTargetId(ids, 'guest_1', 1)).toBe('bot_1');
    expect(nextSpectateTargetId(ids, 'bot_1', 1)).toBe('p1');
    expect(nextSpectateTargetId(ids, 'p1', -1)).toBe('bot_1');
    expect(nextSpectateTargetId([], 'p1', 1)).toBeNull();
  });
});
