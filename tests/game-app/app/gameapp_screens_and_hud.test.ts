// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameApp } from '../../../src/game-app/app/GameApp';
import type { MatchHudUpdater } from '../../../src/game-app/app/MatchHudUpdater';
import type { AudioEngine } from '../../../src/game-app/engine/audio/AudioEngine';
import type { MatchTimerHud } from '../../../src/game-app/ui/MatchTimerHud';
import type { NotificationStack } from '../../../src/game-app/ui/NotificationStack';
import type { ScoreHudManager } from '../../../src/game-app/ui/ScoreHudController';
import { gameAppParts } from '../../helpers/app/gameAppParts';
import { createMinimalTestWorld } from '../../helpers/world/testMapProject';

interface ScreenHudTestAccess {
  world: ReturnType<typeof createMinimalTestWorld> | null;
  localPlayerId: string;
  paused: boolean;
  isMultiplayerHost: boolean;
  isGuest: boolean;
  matchInProgress: boolean;
  activeRoom: { leave: () => Promise<void> } | null;
  activeRoomId: string | null;
  activeInviteUrl: string | null;
  activeQrDataUrl: string | null;
  guestEventChannel: { readyState: string; send: (data: string) => void } | null;
  hudLayer: HTMLDivElement | null;
  overlayLayer: HTMLDivElement | null;
  globalFullscreenBtn: HTMLButtonElement | null;
  input: {
    requestWeaponSlot: (idx: number, activeIdx: number, len: number) => void;
    setPreset: (preset: 'casual' | 'classic') => void;
    getPreset: () => 'casual' | 'classic';
  };
  touchOverlay: {
    root: HTMLElement;
    reset: () => void;
    setControlMode: (mode: string) => void;
    getControlMode: () => string;
  };
  hudUpdater: {
    resetHotbarSignature: () => void;
    updateHud: MatchHudUpdater['updateHud'];
  };
  audio: {
    unlock: () => void;
    playUiClick: () => void;
    startMenuBgm: () => void;
    setVolume: (v: number) => void;
    setBgmVolume: (v: number) => void;
    setSeVolume: (v: number) => void;
  };
  storage: {
    loadProfile: () => { name: string };
    saveProfile: (p: { name: string }) => void;
    loadSettings: () => {
      controlPreset: string;
      touchControlMode: string;
      masterVolume: number;
      bgmVolume: number;
      seVolume: number;
    };
    saveSettings: (s: Record<string, unknown>) => void;
  };
  start: () => void;
  handleRoomHashChange: (roomId: string) => void;
  showTitleScreen: () => void;
  mountHud: () => void;
  showPauseMenu: () => void;
  mountGlobalFullscreenButton: () => void;
  updateFullscreenButtons: () => void;
}

const MASKED_ROOM_ID = '******';
const ROOM_ID_INPUT_SELECTOR = '#inp-room-id';

const createdApps: GameApp[] = [];

/**
 * テスト用 GameApp インスタンスを生成する。
 * @returns テストアクセス用 GameApp
 */
function createApp(): ScreenHudTestAccess {
  const app = new GameApp(document.getElementById('app')!);
  createdApps.push(app);
  return gameAppParts<ScreenHudTestAccess>(app);
}

describe('GameApp の画面遷移・HUD・ポーズ・フルスクリーン制御', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
    window.location.hash = '';
  });

  afterEach(() => {
    for (const app of createdApps.splice(0)) {
      app.dispose();
    }
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    window.location.hash = '';
    document.body.innerHTML = '';
  });

  it('start は URL ハッシュの有無でタイトル画面とゲスト参加画面を切り替え、ハッシュ変更で再接続画面へ移る', () => {
    window.location.hash = '#room=HASH11';
    const appWithHash = createApp();
    appWithHash.start();
    expect((document.querySelector(ROOM_ID_INPUT_SELECTOR) as HTMLInputElement).value).toBe(MASKED_ROOM_ID);

    document.body.innerHTML = '<div id="app"></div>';
    window.location.hash = '';
    const app = createApp();
    const s = app.storage.loadSettings();
    app.storage.saveSettings({ ...s, masterVolume: 0.4, bgmVolume: 0.3, seVolume: 0.2, touchControlMode: 'plan_b' });
    const setVolSpy = vi.spyOn(app.audio, 'setVolume');
    const setBgmSpy = vi.spyOn(app.audio, 'setBgmVolume');
    const setSeSpy = vi.spyOn(app.audio, 'setSeVolume');
    const setModeSpy = vi.spyOn(app.touchOverlay, 'setControlMode');
    const setPresetSpy = vi.spyOn(app.input, 'setPreset');
    app.start();
    expect(setVolSpy).toHaveBeenCalledWith(0.4);
    expect(setBgmSpy).toHaveBeenCalledWith(0.3);
    expect(setSeSpy).toHaveBeenCalledWith(0.2);
    expect(setModeSpy).toHaveBeenCalledWith('plan_b');
    expect(setPresetSpy).toHaveBeenCalled();
    expect(document.querySelector('.title-logo')?.textContent).toContain('Tokyo Car Thief');

    const leaveMock = vi.fn().mockResolvedValue(undefined);
    app.activeRoom = { leave: leaveMock };
    app.matchInProgress = true;
    app.hudLayer = document.createElement('div');
    app.handleRoomHashChange('NEW999');
    expect(app.hudLayer).toBeNull();
    expect(leaveMock).toHaveBeenCalledTimes(1);
    expect(app.matchInProgress).toBe(false);
    expect(app.activeRoom).toBeNull();
    expect((document.querySelector(ROOM_ID_INPUT_SELECTOR) as HTMLInputElement).value).toBe(MASKED_ROOM_ID);
    (document.querySelector('#btn-toggle-join-room-id') as HTMLButtonElement).click();
    expect((document.querySelector(ROOM_ID_INPUT_SELECTOR) as HTMLInputElement).value).toBe('NEW999');
  });

  it('showTitleScreen はプロフィール保存と各モードボタン遷移を処理し、既存ルームを離脱する', async () => {
    const app = createApp();
    const leaveMock = vi.fn().mockResolvedValue(undefined);
    app.activeRoom = { leave: leaveMock };
    app.activeRoomId = 'R1';
    app.isMultiplayerHost = true;
    const bgmSpy = vi.spyOn(app.audio, 'startMenuBgm');
    const saveSpy = vi.spyOn(app.storage, 'saveProfile');

    app.showTitleScreen();
    expect(leaveMock).toHaveBeenCalledTimes(1);
    expect(app.activeRoomId).toBeNull();
    expect(app.isMultiplayerHost).toBe(false);
    expect(bgmSpy).toHaveBeenCalled();

    const nameInput = document.querySelector('#inp-name') as HTMLInputElement;
    nameInput.value = '  Alice  ';
    (document.querySelector('#btn-solo') as HTMLButtonElement).click();
    expect(saveSpy).toHaveBeenCalledWith(expect.objectContaining({ name: 'Alice' }));
    expect(document.querySelector('#btn-start-match')).not.toBeNull();

    // 空文字のときは Player1 にフォールバックしホスト画面へ
    app.showTitleScreen();
    (document.querySelector('#inp-name') as HTMLInputElement).value = '   ';
    (document.querySelector('#btn-host') as HTMLButtonElement).click();
    expect(saveSpy).toHaveBeenCalledWith(expect.objectContaining({ name: 'Player1' }));

    // ゲスト参加・設定・クレジット
    app.showTitleScreen();
    (document.querySelector('#btn-join') as HTMLButtonElement).click();
    expect(document.querySelector(ROOM_ID_INPUT_SELECTOR)).not.toBeNull();

    app.showTitleScreen();
    (document.querySelector('#btn-settings') as HTMLButtonElement).click();
    expect(document.querySelector('#btn-save')).not.toBeNull();

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue([]),
      }),
    );
    app.showTitleScreen();
    (document.querySelector('#btn-credits') as HTMLButtonElement).click();
    await vi.waitFor(() => {
      expect(document.querySelector('#btn-back')).not.toBeNull();
    });
  });

  it('続けて次の試合を始めても、前の試合と同じ内容の得点一覧・時計・自機の状態を表示する', () => {
    const app = createApp();
    app.localPlayerId = 'p1';
    const shown = [1, 2].map(() => {
      const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
      const p = world.addPlayer('p1', 'Player1', false);
      app.world = world;
      app.mountHud();
      const hud = app.hudLayer as HTMLDivElement;
      const { scoreHud, timerHud, noticeStack, audio } = app as unknown as {
        scoreHud: ScoreHudManager;
        timerHud: MatchTimerHud;
        noticeStack: NotificationStack;
        audio: AudioEngine;
      };
      app.hudUpdater.updateHud(hud, world, p, false, 'plan_a', scoreHud, timerHud, noticeStack, audio);
      return ['#hud-ranks', '#hud-timer', '#hud-self'].map((id) => hud.querySelector(id)?.innerHTML);
    });
    expect(shown[0][0]).toContain('Player1');
    expect(shown[0][2]).not.toBe('');
    expect(shown[1]).toEqual(shown[0]);
  });

  it('mountHud は HUD 要素を構築し、ホットバースロット選択とポーズボタンを処理する', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const p = world.addPlayer('p1', 'Player1', false);
    p.weapons.push({ id: 'pistol', ammo: 10, maxAmmo: 10 } as never);
    app.world = world;
    app.localPlayerId = 'p1';

    const slotSpy = vi.spyOn(app.input, 'requestWeaponSlot');
    const resetSigSpy = vi.spyOn(app.hudUpdater, 'resetHotbarSignature');
    const updateFsSpy = vi.spyOn(app, 'updateFullscreenButtons');
    Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: true });
    Object.defineProperty(document.documentElement, 'requestFullscreen', {
      configurable: true,
      value: vi.fn().mockResolvedValue(undefined),
    });

    app.mountHud();
    const firstHud = app.hudLayer!;
    expect(firstHud).not.toBeNull();
    expect(firstHud.className).toBe('hud-layer');
    expect(firstHud.isConnected).toBe(true);
    expect(app.touchOverlay.root.isConnected).toBe(true);
    expect(resetSigSpy).toHaveBeenCalledTimes(1);
    expect(updateFsSpy).toHaveBeenCalledTimes(1);
    // 再マウント時に古い hudLayer は削除される
    app.mountHud();
    expect(firstHud.isConnected).toBe(false);
    expect(app.hudLayer!.querySelector('#hud-ranks')).not.toBeNull();
    expect(app.hudLayer!.querySelector('#hud-timer')).not.toBeNull();
    expect(app.hudLayer!.querySelector('#hud-self')).not.toBeNull();
    const hudFsBtn = app.hudLayer!.querySelector('#hud-fullscreen') as HTMLButtonElement | null;
    expect(hudFsBtn?.textContent).toBe('⛶ 全画面');
    hudFsBtn?.click();

    const hotbar = app.hudLayer!.querySelector('#hud-hotbar') as HTMLDivElement;
    expect(hotbar).not.toBeNull();

    const slotBtn0 = document.createElement('button');
    slotBtn0.dataset.slotIndex = '0';
    const slotBtn = document.createElement('button');
    slotBtn.dataset.slotIndex = '1';
    const badBtn = document.createElement('button');
    badBtn.dataset.slotIndex = '-1';
    const nanBtn = document.createElement('button');
    nanBtn.dataset.slotIndex = 'abc';
    hotbar.append(slotBtn0, slotBtn, badBtn, nanBtn);

    // PC (非タッチ) での pointerdown (親へ伝播しない、0番スロットも有効、-1/NaNは無効)
    const parentDown = vi.fn();
    const parentUp = vi.fn();
    const parentClick = vi.fn();
    app.hudLayer!.addEventListener('pointerdown', parentDown);
    app.hudLayer!.addEventListener('pointerup', parentUp);
    app.hudLayer!.addEventListener('click', parentClick);
    Object.defineProperty(window, 'ontouchstart', { configurable: true, value: undefined });
    vi.spyOn(navigator, 'maxTouchPoints', 'get').mockReturnValue(0);
    const pcDownEvt = new Event('pointerdown', { bubbles: true, cancelable: true });
    slotBtn0.dispatchEvent(pcDownEvt);
    expect(pcDownEvt.defaultPrevented).toBe(true);
    expect(parentDown).not.toHaveBeenCalled();
    expect(slotSpy).toHaveBeenCalledWith(0, p.activeWeaponIndex, p.weapons.length);
    badBtn.dispatchEvent(new Event('pointerdown', { bubbles: true, cancelable: true }));
    nanBtn.dispatchEvent(new Event('pointerdown', { bubbles: true, cancelable: true }));
    expect(slotSpy).toHaveBeenCalledTimes(1);

    // タッチ環境での pointerdown -> pointerup タップ (ちょうど 12px は許容)
    vi.spyOn(navigator, 'maxTouchPoints', 'get').mockReturnValue(5);
    const td = new Event('pointerdown', { bubbles: true, cancelable: true }) as unknown as PointerEvent;
    Object.defineProperties(td, { pointerId: { value: 3 }, clientX: { value: 10 }, clientY: { value: 10 } });
    slotBtn.dispatchEvent(td);

    const tu = new Event('pointerup', { bubbles: true, cancelable: true }) as unknown as PointerEvent;
    Object.defineProperties(tu, { pointerId: { value: 3 }, clientX: { value: 22 }, clientY: { value: 10 } });
    slotBtn.dispatchEvent(tu);
    expect(parentUp).not.toHaveBeenCalled();
    expect(slotSpy).toHaveBeenCalledTimes(2);

    // 大きくスワイプ (> 12px) した pointerup と pointercancel はスロット選択しない
    const td2 = new Event('pointerdown', { bubbles: true, cancelable: true }) as unknown as PointerEvent;
    Object.defineProperties(td2, { pointerId: { value: 4 }, clientX: { value: 10 }, clientY: { value: 10 } });
    slotBtn.dispatchEvent(td2);
    const tuFar = new Event('pointerup', { bubbles: true, cancelable: true }) as unknown as PointerEvent;
    Object.defineProperties(tuFar, { pointerId: { value: 4 }, clientX: { value: 40 }, clientY: { value: 10 } });
    slotBtn.dispatchEvent(tuFar);
    expect(slotSpy).toHaveBeenCalledTimes(2);

    slotBtn.dispatchEvent(td2);
    slotBtn.dispatchEvent(new Event('pointercancel', { bubbles: true }));
    const tuCancelled = new Event('pointerup', { bubbles: true, cancelable: true }) as unknown as PointerEvent;
    Object.defineProperties(tuCancelled, { pointerId: { value: 4 }, clientX: { value: 10 }, clientY: { value: 10 } });
    slotBtn.dispatchEvent(tuCancelled);
    expect(slotSpy).toHaveBeenCalledTimes(2);

    // クリックフォールバック（pointerup 処理済みなら二重実行しない）
    slotBtn.click();
    expect(parentClick).not.toHaveBeenCalled();
    expect(slotSpy).toHaveBeenCalledTimes(2);
    slotBtn.click();
    expect(slotSpy).toHaveBeenCalledTimes(3);

    // ポーズボタンクリック
    (app.hudLayer!.querySelector('#hud-pause') as HTMLButtonElement).click();
    expect(app.paused).toBe(true);
    expect(document.querySelector('#btn-resume')).not.toBeNull();
  });

  it('showPauseMenu の各ボタン (再開・設定・強制終了・タイトル戻り) が正しく動作する', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    world.addPlayer('p1', 'Player1', false);
    app.world = world;
    const forceFinishSpy = vi.spyOn(world.rules, 'forceFinish');

    const touchResetSpy = vi.spyOn(app.touchOverlay, 'reset');
    app.paused = true;
    app.showPauseMenu();
    expect(touchResetSpy).toHaveBeenCalledTimes(1);
    (document.querySelector('#btn-resume') as HTMLButtonElement).click();
    expect(app.paused).toBe(false);
    expect(app.overlayLayer).toBeNull();

    app.showPauseMenu();
    (document.querySelector('#btn-pause-settings') as HTMLButtonElement).click();
    expect(document.querySelector('#btn-save')).not.toBeNull();

    app.paused = true;
    app.showPauseMenu();
    (document.querySelector('#btn-finish') as HTMLButtonElement).click();
    expect(forceFinishSpy).toHaveBeenCalledTimes(1);
    expect(app.overlayLayer).toBeNull();
    expect(app.paused).toBe(false);

    const closedSend = vi.fn();
    app.guestEventChannel = { readyState: 'closed', send: closedSend };
    app.showPauseMenu();
    (document.querySelector('#btn-quit') as HTMLButtonElement).click();
    expect(closedSend).not.toHaveBeenCalled();

    const sendMock = vi.fn();
    app.guestEventChannel = { readyState: 'open', send: sendMock };
    app.showPauseMenu();
    (document.querySelector('#btn-quit') as HTMLButtonElement).click();
    expect(sendMock).toHaveBeenCalledWith(JSON.stringify({ type: 'guest_left_game' }));
    expect(document.querySelector('.title-logo')).not.toBeNull();
  });

  it('タッチ環境では常設フルスクリーンボタンを表示し、fullscreenchange 等で状態同期する', async () => {
    vi.spyOn(navigator, 'maxTouchPoints', 'get').mockReturnValue(5);
    Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: true });
    Object.defineProperty(document.documentElement, 'requestFullscreen', {
      configurable: true,
      value: vi.fn().mockResolvedValue(undefined),
    });
    const app = createApp();
    app.mountGlobalFullscreenButton();
    const fsBtn = document.querySelector('#app-fullscreen-btn') as HTMLButtonElement | null;
    expect(fsBtn).not.toBeNull();

    app.updateFullscreenButtons();
    expect(fsBtn!.style.display).toBe('inline-flex');

    fsBtn!.click();
    await Promise.resolve();
    document.dispatchEvent(new Event('fullscreenchange'));
    document.dispatchEvent(new Event('webkitfullscreenchange'));
    expect(fsBtn!.className).toContain('app-fullscreen-btn');
    expect(fsBtn!.dataset.fullscreenToggle).toBe('1');
    expect(fsBtn!.textContent).toBeTruthy();

    // hudLayer があるときはグローバルボタンが非表示になる
    app.hudLayer = document.createElement('div');
    app.updateFullscreenButtons();
    expect(fsBtn!.style.display).toBe('none');
  });
});
