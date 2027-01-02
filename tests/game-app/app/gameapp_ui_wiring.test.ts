// @vitest-environment happy-dom
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameApp } from '../../../src/game-app/app/GameApp';
import { CameraController, computeShockStrength } from '../../../src/game-app/engine/camera/CameraController';
import type { WorldState } from '../../../src/game-app/game/WorldState';
import { InputAction } from '../../../src/game-app/input/InputManager';
import { gameAppParts } from '../../helpers/app/gameAppParts';
import { createMinimalTestWorld } from '../../helpers/world/testMapProject';

type Fn = ReturnType<typeof vi.fn>;

/** 画面・入力の配線の検証で触る GameApp の内部 */
interface UiAccess {
  world: WorldState | null;
  localPlayerId: string;
  container: HTMLElement;
  isGuest: boolean;
  isSpectator: boolean;
  isReplay: boolean;
  hiddenMode: boolean;
  paused: boolean;
  matchInProgress: boolean;
  matchSeed: number | null;
  rafId: number | null;
  touchAimPointerId: number | null;
  mouseNdc: { x: number; y: number } | null;
  resultAutoTimerId: number | null;
  overlayLayer: HTMLDivElement | null;
  pendingReplay: { bytes: Uint8Array; fileName: string } | null;
  pendingReplayOverlay: HTMLDivElement | null;
  lobbyPanel: unknown;
  hudLayer: HTMLDivElement | null;
  pointerOverlay: { dispose: () => void } | null;
  renderer: { setPixelRatio: Fn; dispose: Fn } | null;
  postFx: { setSize: Fn; triggerShock: Fn; setDayBlend: Fn; setNightTone: Fn; dispose: Fn } | null;
  cameraCtrl: InstanceType<typeof CameraController> | null;
  scene: THREE.Scene | null;
  spriteRenderer: { setTimeOfDay: Fn; dispose: Fn } | null;
  crowRenderer: unknown;
  pigeonRenderer: unknown;
  dayClockHours: number | null;
  graphicsFeatures: { crows: boolean; pigeons: boolean };
  freeCamera: {
    isActive: () => boolean;
    toggle: (x: number, y: number) => boolean;
    pointerMove: (x: number, y: number) => void;
    pointerUp: () => void;
    handleKey: (code: string, down: boolean) => boolean;
  };
  input: {
    setPreset: (p: string) => void;
    getPreset: () => string;
    handleKeyDown: (code: string) => void;
    setMouseAim: (a: number) => void;
    setTouchAction: (a: number, on: boolean) => void;
    requestWeaponSlot: (i: number, a: number, n: number) => void;
  };
  audio: { unlock: () => void; playUiClick: () => void; toggleRadioFilter: () => boolean };
  storage: { saveProfile: (p: unknown) => void };
  netBridge: { setupGuestReceivers: () => void };
  touchOverlay: { allowsCanvasDirectAim: () => boolean; setControlMode: (m: unknown) => void };
  hudUpdater: { resetHotbarSignature: () => void };
  bindMouseInput: (canvas: HTMLCanvasElement) => void;
  updatePointerNdc: (x: number, y: number, c: HTMLCanvasElement) => void;
  updateMouseAim: () => void;
  handleReplaySeekKey: (e: KeyboardEvent) => boolean;
  handleFreeCameraKey: (e: KeyboardEvent) => boolean;
  handleHiddenModeKey: (e: KeyboardEvent) => boolean;
  toggleFreeCamera: () => void;
  clearOverlay: () => void;
  createOverlay: (html: string) => HTMLDivElement;
  updateFullscreenButtons: () => void;
  onFullscreenToggleClick: () => void;
  stopGameLoop: () => void;
  showTitleScreen: () => void;
  showLobbyScreen: (host: boolean) => void;
  showGuestJoinScreen: (id: string, connected?: boolean) => void;
  showSettingsScreen: (onBack?: () => void) => void;
  showCreditsScreen: () => Promise<void>;
  buildLobbyScreenContext: () => { showTitleScreen: () => void; setupGuestReceivers: () => void };
  applyNightTuning: (t: Record<string, number>) => void;
  applyDayBlend: (force: boolean) => void;
  updateDayCycle: (dt: number) => void;
  updateHeightHaze: () => void;
  applyAviationLightLook: (p: unknown) => void;
  applyTouchLayout: () => void;
  mountCrows: (g: THREE.Group, seed: number) => void;
  triggerPostFxShock: (x: number, y: number, z: number, c: 'EXPLODE_SMALL', lx: number, ly: number) => void;
  mountGlobalFullscreenButton: () => void;
  mountHud: () => void;
  showPauseMenu: () => void;
}

const createdApps: GameApp[] = [];

/**
 * テスト用 GameApp を生成する。
 * @returns 内部へアクセスできる GameApp
 */
function createApp(): UiAccess {
  const app = new GameApp(document.getElementById('app')!);
  createdApps.push(app);
  return gameAppParts<UiAccess>(app);
}

/**
 * ポインタイベントを作る（happy-dom の PointerEvent は座標・ID を持たないため上書きする）。
 * @param type 種別
 * @param props 上書きする項目
 * @returns イベント
 */
function pointer(type: string, props: Record<string, unknown>): PointerEvent {
  const ev = new Event(type, { bubbles: true, cancelable: true }) as unknown as PointerEvent;
  for (const [k, v] of Object.entries(props)) Object.defineProperty(ev, k, { value: v });
  return ev;
}

/**
 * キーボードイベントを作る。
 * @param code キーコード
 * @param init 追加の項目
 * @returns イベント
 */
function key(code: string, init: KeyboardEventInit = {}): KeyboardEvent {
  return new KeyboardEvent('keydown', { code, cancelable: true, ...init });
}

/**
 * タッチ端末かどうかを切り替える。
 * @param touch タッチ端末なら true
 */
function setTouch(touch: boolean): void {
  vi.spyOn(navigator, 'maxTouchPoints', 'get').mockReturnValue(touch ? 5 : 0);
}

beforeEach(() => {
  document.body.innerHTML = '<div id="app"></div>';
});

afterEach(() => {
  for (const app of createdApps.splice(0)) app.dispose();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  window.history.replaceState(null, '', '/');
  document.body.innerHTML = '';
});

describe('GameApp のキャンバス上のポインタ入力', () => {
  /**
   * キャンバスへ入力を結び付ける。
   * @param app 対象アプリ
   * @returns キャンバス
   */
  function bindCanvas(app: UiAccess): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    app.container.appendChild(canvas);
    app.bindMouseInput(canvas);
    return canvas;
  }

  it('移動はフリーカメラと照準座標へ渡し、追従中のタッチ・カジュアル操作のときだけ照準を更新する', () => {
    const app = createApp();
    const canvas = bindCanvas(app);
    const fcMove = vi.spyOn(app.freeCamera, 'pointerMove');
    const ndc = vi.spyOn(app, 'updatePointerNdc');
    const aim = vi.spyOn(app, 'updateMouseAim');
    app.input.setPreset('casual');
    app.touchAimPointerId = 4;
    canvas.dispatchEvent(pointer('pointermove', { pointerId: 9, clientX: 5, clientY: 6 }));
    expect(fcMove).toHaveBeenCalledWith(5, 6);
    expect(ndc).toHaveBeenCalledWith(5, 6, canvas);
    expect(aim).not.toHaveBeenCalled();
    canvas.dispatchEvent(pointer('pointermove', { pointerId: 4, clientX: 1, clientY: 1 }));
    expect(aim).toHaveBeenCalledTimes(1);
    app.input.setPreset('classic');
    canvas.dispatchEvent(pointer('pointermove', { pointerId: 4, clientX: 1, clientY: 1 }));
    expect(aim).toHaveBeenCalledTimes(1);
  });

  it('タッチの押下はカジュアル操作かつ直接照準できるときだけ射撃を始める', () => {
    const app = createApp();
    const canvas = bindCanvas(app);
    const fire = vi.spyOn(app.input, 'setTouchAction');
    const direct = vi.spyOn(app.touchOverlay, 'allowsCanvasDirectAim').mockReturnValue(true);
    app.input.setPreset('classic');
    canvas.dispatchEvent(pointer('pointerdown', { pointerId: 2, pointerType: 'touch', button: 0 }));
    expect(app.touchAimPointerId).toBeNull();
    app.input.setPreset('casual');
    direct.mockReturnValue(false);
    canvas.dispatchEvent(pointer('pointerdown', { pointerId: 2, pointerType: 'touch', button: 0 }));
    expect(app.touchAimPointerId).toBeNull();
    expect(fire).not.toHaveBeenCalled();
    direct.mockReturnValue(true);
    canvas.dispatchEvent(pointer('pointerdown', { pointerId: 2, pointerType: 'touch', button: 0 }));
    expect(app.touchAimPointerId).toBe(2);
    expect(fire).toHaveBeenCalledWith(InputAction.FIRE, true);
  });

  it('指を離すとフリーカメラの操作を終え、追従中の指のときだけ射撃をやめる', () => {
    const app = createApp();
    bindCanvas(app);
    const up = vi.spyOn(app.freeCamera, 'pointerUp');
    const fire = vi.spyOn(app.input, 'setTouchAction');
    app.touchAimPointerId = 3;
    window.dispatchEvent(pointer('pointerup', { pointerId: 8, pointerType: 'touch', button: 0 }));
    expect(up).toHaveBeenCalledTimes(1);
    expect(app.touchAimPointerId).toBe(3);
    expect(fire).not.toHaveBeenCalled();
    window.dispatchEvent(pointer('pointerup', { pointerId: 3, pointerType: 'touch', button: 0 }));
    expect(app.touchAimPointerId).toBeNull();
    expect(fire).toHaveBeenCalledWith(InputAction.FIRE, false);
  });

  it('ホイールは既定動作を止められるよう passive:false で登録する', () => {
    const app = createApp();
    const canvas = document.createElement('canvas');
    const add = vi.spyOn(canvas, 'addEventListener');
    app.bindMouseInput(canvas);
    const wheel = add.mock.calls.find((c) => c[0] === 'wheel');
    expect(wheel?.[2]).toEqual({ passive: false });
  });

  it('マウス照準はカジュアル操作のときだけ更新する', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    world.addPlayer('p1', 'P', false);
    app.world = world;
    app.cameraCtrl = new CameraController(1, 'classic');
    app.cameraCtrl.update(0, 0, 0, 0, false, 1);
    app.cameraCtrl.camera.updateMatrixWorld(true);
    app.mouseNdc = { x: 0.1, y: -0.2 };
    const setAim = vi.spyOn(app.input, 'setMouseAim');
    app.input.setPreset('classic');
    app.updateMouseAim();
    expect(setAim).not.toHaveBeenCalled();
    app.input.setPreset('casual');
    app.updateMouseAim();
    expect(setAim).toHaveBeenCalled();
  });
});

describe('GameApp の試合中ショートカット', () => {
  it('Escape と KeyB は消費して操作へ流さず、それ以外のキーは操作へ流す', () => {
    const app = createApp();
    app.matchInProgress = true;
    const down = vi.spyOn(app.input, 'handleKeyDown');
    const radio = vi.spyOn(app.audio, 'toggleRadioFilter').mockReturnValue(true);
    window.dispatchEvent(key('KeyW'));
    expect(down).toHaveBeenCalledWith('KeyW');
    expect(radio).not.toHaveBeenCalled();
    window.dispatchEvent(key('KeyB'));
    expect(radio).toHaveBeenCalledTimes(1);
    expect(down).not.toHaveBeenCalledWith('KeyB');
    window.dispatchEvent(key('Escape'));
    expect(down).not.toHaveBeenCalledWith('Escape');
    expect(app.paused).toBe(true);
  });

  it('F8 はクリップボードが使えない環境でもシードを表示する', () => {
    vi.stubGlobal('navigator', { ...navigator, clipboard: undefined, maxTouchPoints: 0 });
    const app = createApp();
    app.matchInProgress = true;
    app.matchSeed = 1234;
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    expect(() => window.dispatchEvent(key('F8'))).not.toThrow();
    expect(info).toHaveBeenCalledWith(expect.stringContaining('match seed=1234'));
  });
});

describe('GameApp のフリーカメラのキー', () => {
  /**
   * 隠しモードの観戦中で、フリーカメラを使える状態のアプリを作る。
   * @returns アプリ
   */
  function spectatingApp(): UiAccess {
    window.history.replaceState(null, '', '/?hidden=1');
    const app = createApp();
    app.world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    app.rafId = 1;
    app.isSpectator = true;
    app.cameraCtrl = new CameraController(1, 'classic');
    return app;
  }

  it('リプレイのシークで消費したキーはそのまま消費済みとする', () => {
    const app = spectatingApp();
    vi.spyOn(app, 'handleReplaySeekKey').mockReturnValue(true);
    expect(app.handleFreeCameraKey(key('ArrowLeft'))).toBe(true);
  });

  it.each([
    ['ワールドなし', (a: UiAccess) => (a.world = null)],
    ['ループ停止中', (a: UiAccess) => (a.rafId = null)],
    ['ポーズ中', (a: UiAccess) => (a.paused = true)],
  ])('%s は P を扱わない', (_label, setup) => {
    const app = spectatingApp();
    setup(app);
    expect(app.handleFreeCameraKey(key('KeyP'))).toBe(false);
    expect(app.freeCamera.isActive()).toBe(false);
  });

  it('P の押しっぱなし・隠しモード外では切り替えず、移動キーは押下としてフリーカメラへ渡す', () => {
    const app = spectatingApp();
    expect(app.handleFreeCameraKey(key('KeyP', { repeat: true }))).toBe(false);
    expect(app.freeCamera.isActive()).toBe(false);
    expect(app.handleFreeCameraKey(key('KeyP'))).toBe(true);
    expect(app.freeCamera.isActive()).toBe(true);
    const handle = vi.spyOn(app.freeCamera, 'handleKey');
    app.handleFreeCameraKey(key('KeyW'));
    expect(handle).toHaveBeenCalledWith('KeyW', true);

    window.history.replaceState(null, '', '/');
    const plain = createApp();
    plain.world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    plain.rafId = 1;
    plain.isSpectator = true;
    plain.cameraCtrl = new CameraController(1, 'classic');
    expect(plain.handleFreeCameraKey(key('KeyP'))).toBe(false);
    expect(plain.freeCamera.isActive()).toBe(false);
  });

  it('切り替えで OFF にしたときだけゲームの投影へ戻す', () => {
    const app = spectatingApp();
    const restore = vi.spyOn(app.cameraCtrl!, 'restoreProjection');
    app.toggleFreeCamera();
    expect(restore).not.toHaveBeenCalled();
    app.toggleFreeCamera();
    expect(restore).toHaveBeenCalledTimes(1);
  });
});

describe('GameApp のオーバーレイ', () => {
  it('消すと自動再戦タイマーを止め、オーバーレイを DOM から外し、全画面ボタンを更新する', () => {
    const app = createApp();
    const clear = vi.spyOn(window, 'clearInterval');
    const ov = app.createOverlay('<p>x</p>');
    expect(ov.className).toBe('screen-overlay');
    app.resultAutoTimerId = 42;
    const fs = vi.spyOn(app, 'updateFullscreenButtons');
    app.clearOverlay();
    expect(clear).toHaveBeenCalledWith(42);
    expect(app.resultAutoTimerId).toBeNull();
    expect(ov.isConnected).toBe(false);
    expect(app.overlayLayer).toBeNull();
    expect(fs).toHaveBeenCalledTimes(1);
  });

  it('作ると全画面ボタンを消去時と表示後の 2 回更新する', () => {
    const app = createApp();
    const fs = vi.spyOn(app, 'updateFullscreenButtons');
    app.createOverlay('<p>y</p>');
    expect(fs).toHaveBeenCalledTimes(2);
  });

  it('別のオーバーレイを消してもリプレイを表示した画面でなければリプレイを残す', () => {
    const app = createApp();
    app.pendingReplayOverlay = document.createElement('div');
    app.pendingReplay = { bytes: new Uint8Array(1), fileName: 'a.gz' };
    app.createOverlay('<p>other</p>');
    app.clearOverlay();
    expect(app.pendingReplay).not.toBeNull();
  });
});

describe('GameApp のタイトル画面', () => {
  it('ループを止めてゲスト状態を解き、各ボタンで音を鳴らして遷移先へ正しい引数で進む', () => {
    const app = createApp();
    const stop = vi.spyOn(app, 'stopGameLoop');
    const unlock = vi.spyOn(app.audio, 'unlock');
    const click = vi.spyOn(app.audio, 'playUiClick');
    const lobby = vi.spyOn(app, 'showLobbyScreen').mockImplementation(() => undefined);
    const join = vi.spyOn(app, 'showGuestJoinScreen').mockImplementation(() => undefined);
    const settings = vi.spyOn(app, 'showSettingsScreen').mockImplementation(() => undefined);
    const credits = vi.spyOn(app, 'showCreditsScreen').mockResolvedValue(undefined);
    const save = vi.spyOn(app.storage, 'saveProfile');
    app.isGuest = true;

    const steps: Array<[string, () => void]> = [
      ['#btn-solo', () => expect(lobby).toHaveBeenLastCalledWith(false)],
      ['#btn-host', () => expect(lobby).toHaveBeenLastCalledWith(true)],
      ['#btn-join', () => expect(join).toHaveBeenLastCalledWith('')],
      ['#btn-settings', () => expect(settings).toHaveBeenCalledTimes(1)],
      ['#btn-credits', () => expect(credits).toHaveBeenCalledTimes(1)],
    ];
    for (const [i, [sel, check]] of steps.entries()) {
      app.showTitleScreen();
      expect(app.isGuest).toBe(false);
      expect(stop).toHaveBeenCalledTimes(i + 1);
      (document.querySelector('#inp-name') as HTMLInputElement).value = `Name${i}`;
      unlock.mockClear();
      click.mockClear();
      (document.querySelector(sel) as HTMLButtonElement).click();
      expect(unlock).toHaveBeenCalledTimes(1);
      expect(click).toHaveBeenCalledTimes(1);
      check();
    }
    // 参加ボタンでも名前を保存する（設定・クレジットは保存しない）
    expect(save.mock.calls.map((c) => (c[0] as { name: string }).name)).toEqual(['Name0', 'Name1', 'Name2']);
  });

  it('クレジット画面は読み込みを待ち、戻るでロビーの状態を捨ててタイトルへ戻る', async () => {
    const app = createApp();
    let release!: (v: unknown) => void;
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise((r) => (release = r))),
    );
    let done = false;
    const p = app.showCreditsScreen().then(() => {
      done = true;
    });
    await new Promise((r) => setTimeout(r, 0));
    expect(done).toBe(false);
    release({
      ok: true,
      json: vi.fn().mockResolvedValue([]),
    });
    await p;
    expect(done).toBe(true);
    app.lobbyPanel = { addSystemMessage: vi.fn() };
    (document.querySelector('#btn-back') as HTMLButtonElement).click();
    expect(app.lobbyPanel).toBeNull();
    expect(document.querySelector('.title-logo')).not.toBeNull();
  });

  it('ロビー画面のコンテキストはタイトル復帰とゲスト受信の初期化を本体へつなぐ', () => {
    const app = createApp();
    const ctx = app.buildLobbyScreenContext();
    const setup = vi.spyOn(app.netBridge, 'setupGuestReceivers').mockImplementation(() => undefined);
    ctx.setupGuestReceivers();
    expect(setup).toHaveBeenCalledTimes(1);
    ctx.showTitleScreen();
    expect(document.querySelector('.title-logo')).not.toBeNull();
  });

  it('ゲスト参加画面は既定で未接続として参加ボタンを出す', () => {
    const app = createApp();
    app.showGuestJoinScreen('ROOM9');
    expect(document.querySelector<HTMLButtonElement>('#btn-join-room')?.hidden).toBe(false);
  });
});

describe('GameApp の時間帯の反映', () => {
  /**
   * 時間帯の反映で触る部品の代役を入れる。
   * @param app 対象アプリ
   * @returns 代役
   */
  function installLookParts(app: UiAccess) {
    const postFx = {
      setSize: vi.fn(),
      triggerShock: vi.fn(),
      setDayBlend: vi.fn(),
      setNightTone: vi.fn(),
      dispose: vi.fn(),
    };
    const sprite = { setTimeOfDay: vi.fn(), dispose: vi.fn() };
    app.postFx = postFx;
    app.spriteRenderer = sprite;
    return { postFx, sprite };
  }

  it('夜の調整はシーンがあるときだけ強制的に反映し直す', () => {
    const app = createApp();
    const blend = vi.spyOn(app, 'applyDayBlend');
    app.applyNightTuning({ fog: 1.5 });
    expect(blend).not.toHaveBeenCalled();
    app.scene = new THREE.Scene();
    app.applyNightTuning({ fog: 1.5 });
    expect(blend).toHaveBeenCalledWith(true);
  });

  it('時計を進めたら強制せずに反映する', () => {
    const app = createApp();
    const blend = vi.spyOn(app, 'applyDayBlend').mockImplementation(() => undefined);
    app.dayClockHours = 10;
    app.updateDayCycle(1);
    expect(blend).toHaveBeenCalledWith(false);
  });

  it('見た目が変わらず強制もしなければ太陽だけ動かし、強制なら全部反映して時間帯を配り直す', () => {
    const app = createApp();
    const { postFx, sprite } = installLookParts(app);
    const haze = vi.spyOn(app, 'updateHeightHaze');
    const aviation = vi.spyOn(app, 'applyAviationLightLook');
    app.dayClockHours = 12;
    app.applyDayBlend(true);
    expect(postFx.setDayBlend).toHaveBeenCalledTimes(1);
    expect(aviation).toHaveBeenCalledTimes(1);
    // シーンが無ければ空気遠近は更新しない
    expect(haze).not.toHaveBeenCalled();
    expect(sprite.setTimeOfDay).toHaveBeenCalledTimes(1);
    app.applyDayBlend(false);
    expect(postFx.setDayBlend).toHaveBeenCalledTimes(1);
    app.scene = new THREE.Scene();
    app.applyDayBlend(true);
    expect(postFx.setDayBlend).toHaveBeenCalledTimes(2);
    expect(haze).toHaveBeenCalledTimes(1);
    // 強制なら時間帯が同じでも配り直す
    expect(sprite.setTimeOfDay).toHaveBeenCalledTimes(2);
  });

  it('時計が進んで強い方の時間帯が変わったら、強制しなくても時間帯を配り直す', () => {
    const app = createApp();
    const { sprite } = installLookParts(app);
    app.dayClockHours = 12;
    app.applyDayBlend(true);
    sprite.setTimeOfDay.mockClear();
    app.dayClockHours = 22;
    app.applyDayBlend(false);
    expect(sprite.setTimeOfDay).toHaveBeenCalledTimes(1);
    expect(sprite.setTimeOfDay).not.toHaveBeenCalledWith('noon');
  });
});

describe('GameApp のカラス・ハト・衝撃', () => {
  /**
   * 止まり場の候補を持つワールドグループを作る。
   * @param n 候補数
   * @returns グループ
   */
  function roostGroup(n: number): THREE.Group {
    const g = new THREE.Group();
    g.userData.crowRoostCandidates = Array.from({ length: n }, (_, i) => ({ x: i * 10, y: 0, z: 20 }));
    return g;
  }

  it('候補が空なら置かず、機能が無効な種類は置かない', () => {
    const app = createApp();
    app.scene = new THREE.Scene();
    app.mountCrows(roostGroup(0), 1);
    expect(app.crowRenderer).toBeNull();
    expect(app.pigeonRenderer).toBeNull();
    app.graphicsFeatures = { ...app.graphicsFeatures, crows: false, pigeons: false };
    app.mountCrows(roostGroup(3), 1);
    expect(app.crowRenderer).toBeNull();
    expect(app.pigeonRenderer).toBeNull();
  });

  it('置いた群れはシーンへ加える', () => {
    const app = createApp();
    const scene = new THREE.Scene();
    app.scene = scene;
    app.mountCrows(roostGroup(3), 1);
    const crow = app.crowRenderer as { group: THREE.Group };
    const pigeon = app.pigeonRenderer as { group: THREE.Group };
    expect(scene.children).toContain(crow.group);
    expect(scene.children).toContain(pigeon.group);
  });

  it('爆発の衝撃は自機からの距離で強さを決める', () => {
    const app = createApp();
    const shock = vi.fn();
    app.postFx = {
      setSize: vi.fn(),
      triggerShock: shock,
      setDayBlend: vi.fn(),
      setNightTone: vi.fn(),
      dispose: vi.fn(),
    };
    app.triggerPostFxShock(10, 20, 1, 'EXPLODE_SMALL', 7, 16);
    expect(shock).toHaveBeenCalledWith(10, 20, 1, computeShockStrength('EXPLODE_SMALL', 5));
  });
});

describe('GameApp の設定の反映', () => {
  /**
   * 設定画面を開き、保存を押す。
   * @param app 対象アプリ
   * @param quality 選ぶ画質（選択肢に無ければ足す）
   */
  function saveSettingsWith(app: UiAccess, quality: string): void {
    app.showSettingsScreen(() => undefined);
    const sel = document.querySelector<HTMLSelectElement>('#sel-qual')!;
    if (![...sel.options].some((o) => o.value === quality)) {
      const opt = document.createElement('option');
      opt.value = quality;
      sel.appendChild(opt);
    }
    sel.value = quality;
    (document.querySelector('#btn-save') as HTMLButtonElement).click();
  }

  it.each([
    ['low', 3, 1],
    ['medium', 3, 1.5],
    ['ultra', 3, 2],
    ['high', 0, 1],
    ['high', 1.25, 1.25],
  ])('画質 %s・DPR %s なら画素比 %s にし、ポストエフェクトの大きさも合わせる', (quality, dpr, expected) => {
    vi.stubGlobal('devicePixelRatio', dpr);
    const app = createApp();
    const renderer = { setPixelRatio: vi.fn(), dispose: vi.fn() };
    const postFx = {
      setSize: vi.fn(),
      triggerShock: vi.fn(),
      setDayBlend: vi.fn(),
      setNightTone: vi.fn(),
      dispose: vi.fn(),
    };
    app.renderer = renderer;
    app.postFx = postFx;
    saveSettingsWith(app, quality as string);
    expect(renderer.setPixelRatio).toHaveBeenLastCalledWith(expected);
    expect(postFx.setSize).toHaveBeenCalled();
  });

  it('隠しモードの設定画面で夜の見え方を動かすと、保存を待たずに時刻の見た目へ反映する', () => {
    const app = createApp();
    app.hiddenMode = true;
    const tune = vi.spyOn(app, 'applyNightTuning');
    app.showSettingsScreen(() => undefined);
    const fog = document.querySelector<HTMLInputElement>('#inp-night-fog')!;
    fog.value = '1.5';
    fog.dispatchEvent(new Event('input'));
    expect(tune).toHaveBeenCalledWith(expect.objectContaining({ fog: 1.5 }));
  });

  it('タッチ操作の方式・配置・ホットバーの署名を更新する', () => {
    const app = createApp();
    const mode = vi.spyOn(app.touchOverlay, 'setControlMode');
    const layout = vi.spyOn(app, 'applyTouchLayout');
    const sig = vi.spyOn(app.hudUpdater, 'resetHotbarSignature');
    saveSettingsWith(app, 'medium');
    expect(mode).toHaveBeenCalled();
    expect(layout).toHaveBeenCalled();
    expect(sig).toHaveBeenCalled();
  });
});

describe('GameApp の全画面ボタン・HUD', () => {
  it('全画面に対応していなければ常設の全画面ボタンも HUD の全画面ボタンも置かない', () => {
    setTouch(true);
    const app = createApp();
    app.mountGlobalFullscreenButton();
    expect(document.querySelector('#app-fullscreen-btn')).toBeNull();
    app.mountHud();
    expect(app.hudLayer!.querySelector('#hud-fullscreen')).toBeNull();
    expect(app.hudLayer!.querySelector('.hud-top-right-actions')!.textContent!.trim()).toBe('⏸ メニュー');
  });

  it('全画面に対応した端末の HUD の全画面ボタンは押すと全画面を切り替え、作り直すと前の指示表示を捨てる', () => {
    Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: true });
    Object.defineProperty(document.documentElement, 'requestFullscreen', { configurable: true, value: vi.fn() });
    const app = createApp();
    const toggle = vi.spyOn(app, 'onFullscreenToggleClick').mockImplementation(() => undefined);
    app.mountHud();
    const first = app.pointerOverlay!;
    const dispose = vi.spyOn(first, 'dispose');
    (app.hudLayer!.querySelector('#hud-fullscreen') as HTMLButtonElement).click();
    expect(toggle).toHaveBeenCalledTimes(1);
    app.mountHud();
    expect(dispose).toHaveBeenCalledTimes(1);
    expect(app.pointerOverlay).not.toBe(first);
    Reflect.deleteProperty(document, 'fullscreenEnabled');
    Reflect.deleteProperty(document.documentElement, 'requestFullscreen');
  });

  describe('ホットバー', () => {
    /**
     * 武器を 2 つ持つ自機と HUD を用意する。
     * @param touch タッチ端末なら true
     * @returns アプリ・ホットバー・スロット要素・選択のスパイ
     */
    function hotbarApp(touch: boolean) {
      setTouch(touch);
      const app = createApp();
      const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
      const p = world.addPlayer('p1', 'P', false);
      p.weapons.push({ id: 'pistol', ammo: 10, maxAmmo: 10 } as never);
      app.world = world;
      app.mountHud();
      const hotbar = app.hudLayer!.querySelector<HTMLDivElement>('#hud-hotbar')!;
      /**
       * スロット要素を作って置く
       * @param idx data-slot-index の値
       * @returns 要素
       */
      const slot = (idx: string) => {
        const b = document.createElement('button');
        b.dataset.slotIndex = idx;
        hotbar.appendChild(b);
        return b;
      };
      const select = vi.spyOn(app.input, 'requestWeaponSlot');
      return { app, p, slot, select };
    }

    it('整数でない番号・持っている武器の数以上の番号は選ばない', () => {
      const { p, slot, select } = hotbarApp(false);
      slot('0.5').dispatchEvent(pointer('pointerdown', {}));
      slot(String(p.weapons.length)).dispatchEvent(pointer('pointerdown', {}));
      expect(select).not.toHaveBeenCalled();
      slot(String(p.weapons.length - 1)).dispatchEvent(pointer('pointerdown', {}));
      expect(select).toHaveBeenCalledTimes(1);
    });

    it('PC はクリックだけでは選ばない', () => {
      const { slot, select } = hotbarApp(false);
      slot('0').click();
      expect(select).not.toHaveBeenCalled();
    });

    it('タッチ端末は最初のクリックで選び、指を離したあとの取り消しでタップを無効にする', () => {
      const { slot, select } = hotbarApp(true);
      const b = slot('0');
      b.click();
      expect(select).toHaveBeenCalledTimes(1);
      b.dispatchEvent(pointer('pointerdown', { pointerId: 6, clientX: 0, clientY: 0 }));
      b.dispatchEvent(pointer('pointercancel', { pointerId: 6 }));
      b.dispatchEvent(pointer('pointerup', { pointerId: 6, clientX: 0, clientY: 0 }));
      expect(select).toHaveBeenCalledTimes(1);
    });
  });

  it('ポーズメニューの設定から戻るとポーズメニューへ戻る', () => {
    const app = createApp();
    app.showPauseMenu();
    (document.querySelector('#btn-pause-settings') as HTMLButtonElement).click();
    (document.querySelector('#btn-save') as HTMLButtonElement).click();
    expect(document.querySelector('#btn-resume')).not.toBeNull();
  });
});

describe('GameApp の生成時の配線', () => {
  it('音の解除はキャプチャ・passive で登録する', () => {
    const add = vi.spyOn(window, 'addEventListener');
    createApp();
    for (const type of ['touchstart', 'pointerdown']) {
      const call = add.mock.calls.find((c) => c[0] === type);
      expect(call?.[2]).toEqual({ capture: true, passive: true });
    }
  });

  it('通信側からのループ停止・タイトル・リザルトの要求を本体へつなぐ', () => {
    const app = createApp() as UiAccess & {
      netBridge: { ctx: { stopGameLoop: () => void; showTitleScreen: () => void; showResultScreen: () => void } };
      showResultScreen: () => void;
    };
    const stop = vi.spyOn(app, 'stopGameLoop');
    const title = vi.spyOn(app, 'showTitleScreen').mockImplementation(() => undefined);
    const result = vi.spyOn(app, 'showResultScreen').mockImplementation(() => undefined);
    app.netBridge.ctx.stopGameLoop();
    expect(stop).toHaveBeenCalledTimes(1);
    app.netBridge.ctx.showTitleScreen();
    expect(title).toHaveBeenCalledTimes(1);
    app.netBridge.ctx.showResultScreen();
    expect(result).toHaveBeenCalledTimes(1);
  });

  it('ワールドが無ければ吹き飛んだ配置物は誰からも見えていない扱いにする', () => {
    const app = createApp() as UiAccess & { knockableHidden: (x: number, y: number) => boolean };
    app.world = null;
    expect(app.knockableHidden(1, 2)).toBe(true);
  });
});

describe('GameApp のシェーダの事前コンパイル・照準十字', () => {
  it('ポストエフェクトがあればその設定でコンパイルし、もともと見えているものは見えたままにする', () => {
    const app = createApp() as UiAccess & { warmUpSceneShaders: () => void };
    const scene = new THREE.Scene();
    const shown = new THREE.Object3D();
    const hidden = new THREE.Object3D();
    hidden.visible = false;
    scene.add(shown, hidden);
    const compile = vi.fn();
    const warmUp = vi.fn((cb: () => void) => cb());
    app.scene = scene;
    app.cameraCtrl = new CameraController(1, 'classic');
    app.spriteRenderer = null;
    Object.assign(app, { renderer: { compile, dispose: vi.fn() }, postFx: { warmUp, dispose: vi.fn() } });
    app.warmUpSceneShaders();
    expect(warmUp).toHaveBeenCalledTimes(1);
    expect(compile).toHaveBeenCalledWith(scene, app.cameraCtrl.camera);
    expect(shown.visible).toBe(true);
    expect(hidden.visible).toBe(false);
  });

  it('照準十字は自機の前方 4m に置く', () => {
    const app = createApp() as UiAccess & {
      input: { getAimPreview: () => { active: boolean; angleRad: number | null } };
      buildAimCrosshair: (p: unknown) => { worldX: number; worldY: number } | null;
    };
    vi.spyOn(app.input, 'getAimPreview').mockReturnValue({ active: true, angleRad: 0 });
    const ch = app.buildAimCrosshair({ x: 10, y: 20, z: 0, angle: 1, alive: true, vehicleId: null });
    expect(ch!.worldX).toBeCloseTo(14);
    expect(ch!.worldY).toBeCloseTo(20);
  });
});

describe('GameApp.createMatchWorld', () => {
  it('ホストから配られたシードでワールドの乱数を始め、配られたシードは使い切る', () => {
    const app = createApp() as UiAccess & {
      hostDistributedSeed: number | null;
      createMatchWorld: (cfg: unknown) => WorldState;
    };
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    app.hostDistributedSeed = 4242;
    const cfg = { mode: 'points', mapId: 'shibuya', targetValue: 50000, timeLimitSec: 300, copsEnabled: false };
    const a = app.createMatchWorld(cfg);
    expect(app.matchSeed).toBe(4242);
    expect(app.hostDistributedSeed).toBeNull();
    app.hostDistributedSeed = 4242;
    const b = app.createMatchWorld(cfg);
    app.hostDistributedSeed = 7;
    const c = app.createMatchWorld(cfg);
    const firstA = a.random.next();
    expect(b.random.next()).toBe(firstA);
    expect(c.random.next()).not.toBe(firstA);
  });

  it('前の試合のワールドを手放してから、次のワールドを作る', () => {
    const app = createApp() as unknown as { world: WorldState | null; createMatchWorld: (cfg: unknown) => WorldState };
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const cfg = { mode: 'points', mapId: 'shibuya', targetValue: 50000, timeLimitSec: 300, copsEnabled: false };
    app.world = app.createMatchWorld(cfg);
    const next = app.createMatchWorld(cfg);
    expect(next.map.id).toBe('shibuya');
    expect(app.world).toBeNull();
  });
});
