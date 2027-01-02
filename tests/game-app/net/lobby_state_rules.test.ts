import { describe, expect, it } from 'vitest';
import {
  applyGuestProfileUpdate,
  canAcceptGuestJoin,
  formatLobbySettingsRows,
  type LobbyMatchSettings,
  nextSpectateTargetId,
  START_TIME_LABELS,
} from '../../../src/game-app/net/LobbyState';

describe('ロビー', () => {
  it('名前は前後の空白を除いて 16 文字まで。空なら今の名前、それも無ければ ID から作る', () => {
    const current = { peerId: 'p1', announcedJoin: true };
    expect(applyGuestProfileUpdate(current, { name: `  ${'あ'.repeat(20)} ` }).guestName).toBe('あ'.repeat(16));
    expect(applyGuestProfileUpdate({ ...current, guestName: 'A' }, { name: '   ' }).guestName).toBe('A');
    expect(applyGuestProfileUpdate(current, { name: 5 as never })).toEqual({
      guestName: 'Guest-p1',
      announcedJoin: true,
      systemMessage: null,
    });
  });

  it('参加と改名は 1 回だけ知らせ、名前が同じなら知らせない', () => {
    expect(applyGuestProfileUpdate({ peerId: 'p', guestName: 'A', announcedJoin: false }, { name: 'B' })).toEqual({
      guestName: 'B',
      announcedJoin: true,
      systemMessage: 'B がルームに参加しました。',
    });
    const joined = { peerId: 'p', guestName: 'A', announcedJoin: true };
    expect(applyGuestProfileUpdate(joined, { name: 'B' })).toEqual({
      guestName: 'B',
      announcedJoin: true,
      systemMessage: 'A が名前を B に変更しました。',
    });
    expect(applyGuestProfileUpdate(joined, { name: 'A' }).systemMessage).toBeNull();
  });

  it.each([
    // 人数, 上限, 試合中, 途中参加 → 参加可, 観戦
    [4, 5, false, false, true, false],
    [5, 5, false, true, false, false],
    [4, 5, true, true, true, false],
    [5, 5, true, true, true, true],
    [0, 5, true, undefined, true, true],
  ])('%s/%s 人・試合中 %s・途中参加 %s なら参加 %s・観戦 %s', (n, max, playing, midGame, allowed, asSpectator) => {
    const check = canAcceptGuestJoin(n, max, playing, midGame);
    expect(check).toMatchObject({ allowed, asSpectator });
    expect(check.reason).toBe(allowed ? undefined : 'ルームが満員です（最大ゲスト数: 5名）');
  });

  it('設定の一覧を決まった文言で出す', () => {
    const settings: LobbyMatchSettings = {
      mapId: 'shibuya',
      mapName: '渋谷',
      mode: 'points',
      botCount: 3,
      timeLimitSec: 90,
      copsEnabled: true,
      targetValue: 500,
      maxGuests: 4,
      allowMidGameJoin: true,
      hostSpectator: true,
      startTime: 'noon',
    };
    /**
     * 値だけの一覧
     * @param patch 上書き
     * @returns 値
     */
    const values = (patch: Partial<LobbyMatchSettings> = {}) =>
      formatLobbySettingsRows({ ...settings, ...patch }).map((r) => r.value);
    expect(formatLobbySettingsRows(settings).map((r) => r.label)).toEqual([
      'マップ',
      'ゲームモード',
      'AI Bot 数',
      '制限時間',
      '警察（手配度）',
      '開始時間',
      '勝利規定値',
      '最大ゲスト数',
      '途中参加',
      'ホスト参加',
    ]);
    expect(values()).toEqual([
      '渋谷',
      'Points（スコア戦）',
      '3体',
      '2分',
      'ON',
      '昼（12:00）',
      '500',
      '4名',
      'ON',
      '参照モード',
    ]);
    const off = { copsEnabled: false, allowMidGameJoin: false, hostSpectator: false, timeLimitSec: 0 };
    expect(values({ ...off, mode: 'frag', startTime: undefined })).toEqual([
      '渋谷',
      'Frag（キル数戦）',
      '3体',
      '無制限',
      'OFF',
      'なし（昼固定）',
      '500',
      '4名',
      'OFF',
      'プレイヤー',
    ]);
    expect(values({ mode: 'tag' })[1]).toBe('Tag（鬼ごっこ）');
    expect(values({ mode: 'new' as never, startTime: 'dawn' as never }).slice(1, 6)).toEqual([
      'new',
      '3体',
      '2分',
      'ON',
      START_TIME_LABELS.none,
    ]);
    expect(START_TIME_LABELS).toEqual({
      none: 'なし（昼固定）',
      morning: '朝（6:30）',
      noon: '昼（12:00）',
      night: '夜（21:00）',
    });
  });

  it('観戦の対象は前後に循環し、対象がいなければ先頭にする', () => {
    const ids = ['a', 'b', 'c'];
    expect(nextSpectateTargetId(ids, 'c', 1)).toBe('a');
    expect(nextSpectateTargetId(ids, 'a', -1)).toBe('c');
    expect(nextSpectateTargetId(ids, 'b', 1)).toBe('c');
    for (const current of [null, 'x']) {
      expect(nextSpectateTargetId(ids, current, 1)).toBe('a');
      expect(nextSpectateTargetId(ids, current, -1)).toBe('a');
    }
    expect(nextSpectateTargetId([], 'a', 1)).toBeNull();
  });
});
