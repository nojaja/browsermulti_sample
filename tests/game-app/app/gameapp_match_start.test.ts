// @vitest-environment happy-dom
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { gameAppParts } from '../../helpers/app/gameAppParts';
import { createMinimalTestWorld } from '../../helpers/world/testMapProject';

/**
 * 入力パケットのコーデックの差し替え。
 * このテストは受信パケットを applyInput へ渡す配線だけを検証し、コーデック自体は tests/game-app/input/binary_protocol.test.ts で検証する
 * （コーデックの変異の判定で GameApp 全体を読み込まないようにするため）。
 */
const inputCodec = vi.hoisted(() => ({ decodeInputPacket: vi.fn() }));
vi.mock('../../../src/game-app/net/BinaryProtocol', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...inputCodec,
}));

// vitest は isolate: false のため、同じワーカーで先に走った別ファイルが実モジュール版の
// GameApp を読み込み済みだと上のモックが効かない。
// モジュールキャッシュを捨ててから読み込み、必ずモック版の依存に結びつける。
vi.resetModules();
const { GameApp } = await import('../../../src/game-app/app/GameApp');
const { CameraController } = await import('../../../src/game-app/engine/camera/CameraController');
// GameApp と同じ（読み直した）MapData を差し替え対象にする
const MapData = await import('../../../src/map/MapData');
// このファイルで読み込んだモック版モジュールを共有キャッシュに残さず、後続ファイルへ漏らさない
afterAll(() => {
  vi.resetModules();
});

interface MatchStartAccess {
  world: ReturnType<typeof createMinimalTestWorld> | null;
  localPlayerId: string;
  isGuest: boolean;
  isSpectator: boolean;
  spectateTargetId: string | null;
  isReplay: boolean;
  matchInProgress: boolean;
  paused: boolean;
  matchEndedSent: boolean;
  matchSeed: number | null;
  matchStartTime: string;
  lastMatchConfig: { mapId: string } | null;
  activeMatchConfig: { mapId: string } | null;
  lastBotCount: number;
  lastHostSpectator: boolean;
  lastRecordReplay: boolean;
  hudLayer: HTMLDivElement | null;
  cameraCtrl: {
    snapTo: (x: number, y: number) => void;
    startSpawnZoom: (origin: { x: number; y: number; z: number }) => void;
  } | null;
  guestEventChannel: { readyState: string; send: (data: string) => void } | null;
  hostSessions: Array<{
    peerId: string;
    guestName?: string;
    guestColorIndex?: number;
    isSpectator?: boolean;
    session: {
      eventChannel: { readyState: string; send: (data: string) => void };
      stateChannel: { onmessage: ((ev: { data: unknown }) => void) | null };
    };
  }>;
  audio: {
    stopMenuBgm: () => void;
    setVolume: (v: number) => void;
    setBgmVolume: (v: number) => void;
    setSeVolume: (v: number) => void;
  };
  hudUpdater: {
    syncHotbarModeClass: (...args: unknown[]) => void;
    resetHotbarSignature: () => void;
  };
  createMatchWorld: (cfg: unknown) => ReturnType<typeof createMinimalTestWorld>;
  initThreeScene: (w: unknown) => void;
  waitForSpriteAssetsReady: () => Promise<void>;
  startGameLoop: () => void;
  startMatchAsGuest: (
    cfg: { mapId: string; mode: 'ffa'; durationSec: number; botCount: number; startTime: 'night' },
    assignedId: string,
    guestCount: number,
    players?: Array<{ id: string; name: string; isBot: boolean; colorIndex: number }>,
    isSpectator?: boolean,
  ) => Promise<void>;
  startMatchAsHost: (
    cfg: { mapId: string; mode: 'ffa'; durationSec: number; botCount: number; startTime: 'night' },
    botCount: number,
    hostSpectator?: boolean,
    recordReplay?: boolean,
  ) => Promise<void>;
  showSettingsScreen: (onBack?: () => void) => void;
}

const createdApps: InstanceType<typeof GameApp>[] = [];

/**
 * テスト用 GameApp インスタンスを生成する。
 * @returns テストアクセス用 GameApp
 */
function createApp(): MatchStartAccess {
  const app = new GameApp(document.getElementById('app')!);
  createdApps.push(app);
  return gameAppParts<MatchStartAccess>(app);
}

describe('GameApp の試合開始 (ホスト/ゲスト) と設定画面反映', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
    vi.spyOn(MapData, 'loadV3MapProject').mockResolvedValue({} as never);
  });

  afterEach(() => {
    for (const app of createdApps.splice(0)) {
      app.dispose();
    }
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('startMatchAsGuest はゲスト用ワールド・プレイヤー・観戦状態・player_ready 送信を初期化する', async () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    vi.spyOn(app, 'createMatchWorld').mockReturnValue(world);
    const snapMock = vi.fn();
    vi.spyOn(app, 'initThreeScene').mockImplementation(() => {
      app.cameraCtrl = { snapTo: snapMock, startSpawnZoom: vi.fn() };
    });
    vi.spyOn(app, 'waitForSpriteAssetsReady').mockResolvedValue(undefined);
    const loopSpy = vi.spyOn(app, 'startGameLoop').mockImplementation(() => undefined);
    const sendMock = vi.fn();
    app.guestEventChannel = { readyState: 'open', send: sendMock };
    app.isReplay = true;

    const cfg = { mapId: 'shibuya', mode: 'ffa' as const, durationSec: 120, botCount: 0, startTime: 'night' as const };
    await app.startMatchAsGuest(
      cfg,
      'guest_1',
      1,
      [
        { id: 'p1', name: 'Host', isBot: false, colorIndex: 0 },
        { id: 'guest_1', name: 'Guest1', isBot: false, colorIndex: 1 },
      ],
      false,
    );

    expect(app.matchInProgress).toBe(true);
    expect(app.localPlayerId).toBe('guest_1');
    expect(app.matchStartTime).toBe('night');
    expect(world.players.get('guest_1')?.loading).toBe(false);
    expect(snapMock).toHaveBeenCalledTimes(1);
    expect(sendMock).toHaveBeenCalledWith(JSON.stringify({ type: 'player_ready', peerId: 'guest_1' }));
    expect(loopSpy).toHaveBeenCalledTimes(1);

    // players 省略時のフォールバック + 観戦モード
    const world2 = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    vi.spyOn(app, 'createMatchWorld').mockReturnValue(world2);
    await app.startMatchAsGuest(cfg, 'spec_1', 2, undefined, true);
    expect(app.isSpectator).toBe(true);
    expect(app.spectateTargetId).toBe('p1');
    expect(world2.players.has('guest_1')).toBe(true);
    expect(world2.players.get('guest_1')?.name).toBe('Guest-1');
    expect(world2.players.get('guest_1')?.isBot).toBe(false);
    expect(world2.players.get('guest_1')?.colorIndex).toBe(1);
    expect(world2.players.has('guest_2')).toBe(true);
    expect(world2.players.get('guest_2')?.colorIndex).toBe(2);
  });

  it('startMatchAsHost はソロ・マルチ・観戦の各パターンで参加者追加・match_start配信・入力受信を行う', async () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    vi.spyOn(app, 'createMatchWorld').mockReturnValue(world);
    const snapMock = vi.fn();
    vi.spyOn(app, 'initThreeScene').mockImplementation(() => {
      app.cameraCtrl = { snapTo: snapMock, startSpawnZoom: vi.fn() };
    });
    vi.spyOn(app, 'waitForSpriteAssetsReady').mockResolvedValue(undefined);
    const loopSpy = vi.spyOn(app, 'startGameLoop').mockImplementation(() => undefined);

    const guestSend = vi.fn();
    const stateChannel: { onmessage: ((ev: { data: unknown }) => void) | null } = { onmessage: null };
    const closedSend = vi.fn();
    const specSend = vi.fn();
    app.hostSessions = [
      {
        peerId: 'g1',
        guestName: 'GuestOne',
        guestColorIndex: 2,
        isSpectator: false,
        session: { eventChannel: { readyState: 'open', send: guestSend }, stateChannel },
      },
      {
        peerId: 'g_closed',
        guestName: 'ClosedGuest',
        isSpectator: false,
        session: { eventChannel: { readyState: 'closed', send: closedSend }, stateChannel: { onmessage: null } },
      },
      {
        peerId: 'g_spec',
        guestName: 'SpecGuest',
        isSpectator: true,
        session: { eventChannel: { readyState: 'open', send: specSend }, stateChannel: { onmessage: null } },
      },
    ];
    app.matchSeed = 9876;
    app.paused = true;
    app.isGuest = true;
    app.matchEndedSent = true;

    const cfg = { mapId: 'shibuya', mode: 'ffa' as const, durationSec: 120, botCount: 1, startTime: 'night' as const };
    await app.startMatchAsHost(cfg, 1, false, false);

    expect(app.matchInProgress).toBe(true);
    expect(app.paused).toBe(false);
    expect(app.isGuest).toBe(false);
    expect(app.matchEndedSent).toBe(false);
    expect(app.lastMatchConfig).toEqual(cfg);
    expect(app.matchStartTime).toBe('night');
    expect(app.activeMatchConfig).toEqual(cfg);
    expect(app.lastBotCount).toBe(1);
    expect(app.lastHostSpectator).toBe(false);
    expect(app.lastRecordReplay).toBe(false);
    expect(world.players.has('p1')).toBe(true);
    expect(world.players.get('p1')?.loading).toBe(false);
    expect(world.players.get('bot_1')?.isBot).toBe(true);
    expect(world.players.get('bot_1')?.name).toBe('Bot-1');
    expect(world.players.has('g1')).toBe(true);
    expect(world.players.has('g_closed')).toBe(false);
    expect(world.players.has('g_spec')).toBe(false);
    expect(closedSend).not.toHaveBeenCalled();
    expect(specSend).not.toHaveBeenCalled();
    expect(guestSend).toHaveBeenCalledWith(expect.stringContaining('"type":"match_seed"'));
    expect(guestSend).toHaveBeenCalledWith(expect.stringContaining('"type":"match_start"'));
    expect(loopSpy).toHaveBeenCalledTimes(1);

    // ゲストからの入力パケット受信
    const applySpy = vi.spyOn(world, 'applyInput');
    const decodedInput = { seq: 5, moveX: 1, moveY: 0, aimAngle: 0.5, actions: 0, weaponSlot: 0 };
    inputCodec.decodeInputPacket.mockReturnValue(decodedInput);
    const pkt = new ArrayBuffer(13);
    stateChannel.onmessage!({ data: pkt });
    expect(inputCodec.decodeInputPacket).toHaveBeenCalledWith(pkt);
    expect(applySpy).toHaveBeenCalledWith('g1', decodedInput);

    // ホスト観戦モード
    const worldSpec = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    vi.spyOn(app, 'createMatchWorld').mockReturnValue(worldSpec);
    app.hostSessions = [];
    await app.startMatchAsHost(cfg, 1, true, false);
    expect(app.isSpectator).toBe(true);
    expect(app.localPlayerId).toBe('');
    expect(app.spectateTargetId).toBe('bot_1');
  });

  it('showSettingsScreen は設定適用コールバックと戻る遷移を正しく繋ぐ', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    world.addPlayer('p1', 'Player1', false);
    app.world = world;
    app.localPlayerId = 'p1';
    app.hudLayer = document.createElement('div');

    const volSpy = vi.spyOn(app.audio, 'setVolume');
    const bgmSpy = vi.spyOn(app.audio, 'setBgmVolume');
    const seSpy = vi.spyOn(app.audio, 'setSeVolume');
    const syncSpy = vi.spyOn(app.hudUpdater, 'syncHotbarModeClass');

    app.showSettingsScreen();
    (document.querySelector('#btn-save') as HTMLButtonElement).click();
    expect(volSpy).toHaveBeenCalled();
    expect(bgmSpy).toHaveBeenCalled();
    expect(seSpy).toHaveBeenCalled();
    expect(syncSpy).toHaveBeenCalled();
    expect(document.querySelector('.title-logo')).not.toBeNull();
  });

  describe('基礎ズーム設定', () => {
    const sliderSelector = '#inp-base-zoom';

    afterEach(() => {
      window.history.replaceState(null, '', '/');
      vi.unstubAllGlobals();
      localStorage.removeItem('urban25d_v1_settings');
    });

    it.each([
      [false, '?hidden=1'],
      [true, ''],
      [true, '?hidden=true'],
    ])('タッチ端末=%s、クエリ=%s では項目を表示しない', (touch, search) => {
      vi.stubGlobal('navigator', { ...navigator, maxTouchPoints: touch ? 5 : 0 });
      window.history.replaceState(null, '', `/${search}`);
      createApp().showSettingsScreen();
      expect(document.querySelector(sliderSelector)).toBeNull();
    });

    it('hidden=1 のタッチ端末では中央の倍率から調整でき、カメラと保存値に反映する', () => {
      vi.stubGlobal('navigator', { ...navigator, maxTouchPoints: 5 });
      window.history.replaceState(null, '', '/?hidden=1');
      localStorage.removeItem('urban25d_v1_settings');
      const app = createApp();
      const camera = new CameraController(16 / 9, 'classic');
      app.cameraCtrl = camera;

      app.showSettingsScreen();
      const slider = document.querySelector<HTMLInputElement>(sliderSelector)!;
      expect(slider.valueAsNumber).toBe((Number(slider.min) + Number(slider.max)) / 2);
      expect(slider.getAttribute('aria-valuetext')).toBe('100%');

      for (const [position, zoom] of [
        [slider.value, 1],
        [slider.min, 0.3],
        [slider.max, 3],
      ] as const) {
        slider.value = position;
        slider.dispatchEvent(new Event('input'));
        camera.update(0, 0, 0, 0, false, 10);
        expect(camera.getHeight()).toBeCloseTo(20.8 / (1.5 * zoom));
        camera.update(0, 0, 10, 0, true, 10);
        expect(camera.getHeight()).toBeCloseTo(36 / (1.5 * zoom) + 9);
        expect(document.querySelector('#lbl-base-zoom')?.textContent).toContain(`${zoom * 100}%`);
      }

      createApp().showSettingsScreen();
      expect(document.querySelector<HTMLInputElement>(sliderSelector)?.value).toBe(slider.max);
    });
  });
});
