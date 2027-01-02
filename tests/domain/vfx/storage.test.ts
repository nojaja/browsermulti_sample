// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_NIGHT_TUNING } from '../../../src/domain/vfx/nightTuning';
import { StorageService } from '../../../src/game-app/app/StorageService';

describe('StorageService (localStorage 永続化)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('初回読み込み時はデフォルトのプロファイル・設定・戦績を返す', () => {
    const storage = new StorageService();
    const profile = storage.loadProfile();
    const settings = storage.loadSettings();
    const stats = storage.loadStats();

    expect(profile.name).toBe('Player1');
    expect(settings.quality).toBe('medium');
    // カメラの既定は標準（真上）
    expect(settings.cameraMode).toBe('classic');
    expect(settings.masterVolume).toBeGreaterThan(0);
    expect(stats.totalMatches).toBe(0);
    expect(stats.highScores).toEqual({});
  });

  it('プロファイルと設定を保存・再読み込みできる', () => {
    const storage = new StorageService();
    storage.saveProfile({ name: 'ShibuyaKing', colorIndex: 2, lastMapId: 'shinjuku' });
    storage.saveSettings({
      masterVolume: 0.5,
      seVolume: 0.8,
      bgmVolume: 0.4,
      quality: 'high',
      joystickSensitivity: 1.2,
      cameraMode: 'classic',
    });

    const storage2 = new StorageService();
    expect(storage2.loadProfile().name).toBe('ShibuyaKing');
    expect(storage2.loadProfile().lastMapId).toBe('shinjuku');
    expect(storage2.loadSettings().quality).toBe('high');
    expect(storage2.loadSettings().cameraMode).toBe('classic');
  });

  it('夜の見え方の調整（visual_update_daytime_tokyo_spec §10.11）: 既定は全部 1、保存した値は範囲へ切り詰めて読む', () => {
    const storage = new StorageService();
    expect(storage.loadSettings().nightTuning).toEqual(DEFAULT_NIGHT_TUNING);
    storage.saveSettings({
      ...storage.loadSettings(),
      nightTuning: { windowSpill: 0.5, shopFront: 3, ambient: 1, exposure: 1.2, fog: 0 },
    });
    expect(new StorageService().loadSettings().nightTuning).toEqual({
      windowSpill: 0.5,
      shopFront: 2,
      ambient: 1,
      exposure: 1.2,
      fog: 0,
    });
  });

  it('マップ別ハイスコアを最大値で更新する', () => {
    const storage = new StorageService();
    storage.recordMatchResult('shibuya', 12000, 4);
    storage.recordMatchResult('shibuya', 8000, 2);
    storage.recordMatchResult('shibuya', 25000, 7);

    const stats = storage.loadStats();
    expect(stats.totalMatches).toBe(3);
    expect(stats.totalKills).toBe(13);
    expect(stats.highScores['shibuya']).toBe(25000);
  });

  it('保存キーに urban25d_v1_ 接頭辞が使われている', () => {
    const storage = new StorageService();
    storage.saveProfile({ name: 'Test', colorIndex: 0, lastMapId: 'shibuya' });
    expect(localStorage.getItem('urban25d_v1_profile')).not.toBeNull();
  });

  it('ホスト時のロビー設定をデフォルト値で読み込み、保存・再読み込みできる', () => {
    const storage = new StorageService();
    const initial = storage.loadHostLobbySettings();
    expect(initial.mapId).toBe('shibuya');
    expect(initial.mode).toBe('points');
    expect(initial.botCount).toBe(2);
    expect(initial.timeLimitSec).toBe(300);
    expect(initial.copsEnabled).toBe(true);
    expect(initial.targetValue).toBe(50000);
    expect(initial.maxGuests).toBe(5);
    expect(initial.hostSpectator).toBe(false);
    expect(initial.allowMidGameJoin).toBe(false);
    expect(initial.startTime).toBe('none');

    storage.saveHostLobbySettings({
      mapId: 'tokyo',
      mode: 'frag',
      botCount: 5,
      timeLimitSec: 600,
      copsEnabled: false,
      targetValue: 20,
      maxGuests: 7,
      hostSpectator: true,
      allowMidGameJoin: true,
      startTime: 'night',
    });

    const reloaded = new StorageService().loadHostLobbySettings();
    expect(reloaded).toEqual({
      mapId: 'tokyo',
      mode: 'frag',
      botCount: 5,
      timeLimitSec: 600,
      copsEnabled: false,
      targetValue: 20,
      maxGuests: 7,
      hostSpectator: true,
      allowMidGameJoin: true,
      startTime: 'night',
    });
    expect(localStorage.getItem('urban25d_v1_host_lobby')).not.toBeNull();
  });
});
