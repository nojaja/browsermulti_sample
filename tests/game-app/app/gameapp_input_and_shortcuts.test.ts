// @vitest-environment happy-dom
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameApp } from '../../../src/game-app/app/GameApp';
import { InputAction } from '../../../src/game-app/input/InputManager';
import { gameAppParts } from '../../helpers/app/gameAppParts';
import { createMinimalTestWorld } from '../../helpers/world/testMapProject';

interface InputTestAccess {
  world: ReturnType<typeof createMinimalTestWorld> | null;
  localPlayerId: string;
  matchInProgress: boolean;
  isGuest: boolean;
  isSpectator: boolean;
  spectateTargetId: string | null;
  isReplay: boolean;
  hiddenMode: boolean;
  paused: boolean;
  rafId: number | null;
  matchSeed: number | null;
  mouseNdc: { x: number; y: number } | null;
  touchAimPointerId: number | null;
  overlayLayer: HTMLDivElement | null;
  hudLayer: HTMLDivElement | null;
  renderer: { setSize: (w: number, h: number) => void } | null;
  postFx: { setSize: () => void } | null;
  cameraCtrl: {
    camera: THREE.PerspectiveCamera;
    resize: (w: number, h: number) => void;
    getCenterX: () => number;
    getCenterY: () => number;
    restoreProjection: () => void;
  } | null;
  input: {
    setPreset: (preset: 'casual' | 'classic') => void;
    getPreset: () => 'casual' | 'classic';
    handleKeyDown: (code: string) => void;
    handleKeyUp: (code: string) => void;
    handleMouseButton: (btn: number, down: boolean) => void;
    handleWheel: (deltaY: number) => void;
    setTouchAction: (action: InputAction, active: boolean) => void;
    setMouseAim: (angle: number) => void;
  };
  audio: {
    unlock: () => void;
    toggleRadioFilter: () => boolean;
  };
  touchOverlay: {
    reset: () => void;
    allowsCanvasDirectAim: () => boolean;
  };
  freeCamera: {
    isActive: () => boolean;
    toggle: (x: number, y: number) => boolean;
    handleKey: (code: string, down: boolean) => boolean;
    pointerMove: (x: number, y: number) => void;
    pointerDown: (btn: number, x: number, y: number) => void;
    pointerUp: () => void;
    handleWheel: (deltaY: number) => void;
  };
  noticeStack: {
    pushCenterNotice: (text: string, kind: string, duration: number) => void;
  };
  bindMouseInput: (canvas: HTMLCanvasElement) => void;
  mountHud: () => void;
  showPauseMenu: () => void;
}

const createdApps: GameApp[] = [];

/**
 * テスト用 GameApp インスタンスを生成する。
 * @returns テストアクセス用 GameApp
 */
function createApp(): InputTestAccess {
  const container = document.getElementById('app')!;
  const app = new GameApp(container);
  createdApps.push(app);
  return gameAppParts<InputTestAccess>(app);
}

describe('GameApp のグローバル入力・ショートカット・マウス入力', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
  });

  afterEach(() => {
    for (const app of createdApps.splice(0)) {
      app.dispose();
    }
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('keydown はテキスト入力中の要素を無視し、通常キーと矢印/Space等の preventDefault を処理する', () => {
    const app = createApp();
    expect((app as unknown as { isPortraitRotated: boolean }).isPortraitRotated).toBe(false);
    const downSpy = vi.spyOn(app.input, 'handleKeyDown');
    const upSpy = vi.spyOn(app.input, 'handleKeyUp');
    const unlockSpy = vi.spyOn(app.audio, 'unlock');

    // input 要素上では早期リターン
    const textInput = document.createElement('input');
    document.body.appendChild(textInput);
    const inputEvt = new KeyboardEvent('keydown', { code: 'KeyW', bubbles: true });
    Object.defineProperty(inputEvt, 'target', { value: textInput });
    window.dispatchEvent(inputEvt);
    expect(unlockSpy).toHaveBeenCalledTimes(1);
    expect(downSpy).not.toHaveBeenCalled();

    // pointerdown / touchstart で audio.unlock() が capture フェーズで呼ばれる（子要素で stopPropagation されても届く）
    const blocker = document.createElement('div');
    blocker.addEventListener('pointerdown', (e) => e.stopPropagation());
    blocker.addEventListener('touchstart', (e) => e.stopPropagation());
    document.body.appendChild(blocker);
    blocker.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(unlockSpy).toHaveBeenCalledTimes(2);
    blocker.dispatchEvent(new Event('touchstart', { bubbles: true }));
    expect(unlockSpy).toHaveBeenCalledTimes(3);

    // ArrowUp / ArrowDown / ArrowLeft / ArrowRight / Tab / AltLeft / AltRight は preventDefault される
    for (const code of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab', 'AltLeft', 'AltRight']) {
      const evt = new KeyboardEvent('keydown', { code, cancelable: true });
      window.dispatchEvent(evt);
      expect(evt.defaultPrevented).toBe(true);
    }
    expect(downSpy).toHaveBeenCalledWith('Space');

    // keyup で freeCamera.handleKey(code, false) と input.handleKeyUp(code) が呼ばれる
    const freeUpSpy = vi.spyOn(app.freeCamera, 'handleKey');
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }));
    expect(freeUpSpy).toHaveBeenCalledWith('Space', false);
    expect(upSpy).toHaveBeenCalledWith('Space');
  });

  it('試合中ショートカット (Escape / F8 / KeyB) を処理し、試合外では無視する', () => {
    const app = createApp();
    const noticeSpy = vi.spyOn(app.noticeStack, 'pushCenterNotice');
    const radioSpy = vi.spyOn(app.audio, 'toggleRadioFilter').mockReturnValueOnce(true).mockReturnValueOnce(false);
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: writeTextMock } });

    // 試合外は消費されない
    const outsideEsc = new KeyboardEvent('keydown', { code: 'Escape', cancelable: true });
    window.dispatchEvent(outsideEsc);
    expect(outsideEsc.defaultPrevented).toBe(false);

    // 試合中
    app.matchInProgress = true;
    app.matchSeed = 4242;

    // F8 でシード通知・クリップボード書き込み (repeat は無視)
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'F8', repeat: true }));
    expect(noticeSpy).not.toHaveBeenCalled();
    const downSpy = vi.spyOn(app.input, 'handleKeyDown');
    const f8Evt = new KeyboardEvent('keydown', { code: 'F8', cancelable: true });
    window.dispatchEvent(f8Evt);
    expect(f8Evt.defaultPrevented).toBe(true);
    expect(downSpy).not.toHaveBeenCalled();
    expect(noticeSpy).toHaveBeenCalledWith(expect.stringContaining('4242'), 'pickup', 3);
    expect(writeTextMock).toHaveBeenCalledWith(expect.stringContaining('seed=4242'));

    // KeyB でラジオフィルタ ON / OFF (repeat は無視)
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyB', repeat: true }));
    expect(radioSpy).not.toHaveBeenCalled();
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyB' }));
    expect(noticeSpy).toHaveBeenCalledWith('RADIO FILTER: ON', 'pickup', 1.5);
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyB' }));
    expect(noticeSpy).toHaveBeenCalledWith('RADIO FILTER: OFF', 'pickup', 1.5);
    expect(radioSpy).toHaveBeenCalledTimes(2);

    // Escape でポーズメニュー開閉
    const escOpen = new KeyboardEvent('keydown', { code: 'Escape', cancelable: true });
    window.dispatchEvent(escOpen);
    expect(escOpen.defaultPrevented).toBe(true);
    expect(app.paused).toBe(true);
    expect(app.overlayLayer).not.toBeNull();

    // ポーズ中は KeyB を無視
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyB' }));
    expect(radioSpy).toHaveBeenCalledTimes(2);

    // Escape 再押下でポーズ解除
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', cancelable: true }));
    expect(app.paused).toBe(false);
    expect(app.overlayLayer).toBeNull();
  });

  it('フリーカメラキー (P) と観戦モードのターゲット切替 (ArrowLeft/Right) を処理する', () => {
    const app = createApp();
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    world.addPlayer('p1', 'Player1', false);
    world.addPlayer('p2', 'Player2', false);
    world.addPlayer('p3', 'Player3', false);
    app.world = world;
    app.rafId = 1;
    app.hiddenMode = true;
    app.isSpectator = true;
    app.spectateTargetId = 'p1';

    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
    app.cameraCtrl = {
      camera,
      resize: vi.fn(),
      getCenterX: vi.fn(() => 10),
      getCenterY: vi.fn(() => 20),
      restoreProjection: vi.fn(),
    };
    const noticeSpy = vi.spyOn(app.noticeStack, 'pushCenterNotice');
    const toggleSpy = vi.spyOn(app.freeCamera, 'toggle').mockReturnValueOnce(true).mockReturnValueOnce(false);

    // P でフリーカメラ ON -> OFF (repeat は無視)
    const downSpy = vi.spyOn(app.input, 'handleKeyDown');
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP', repeat: true }));
    expect(toggleSpy).not.toHaveBeenCalled();
    downSpy.mockClear();
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP' }));
    expect(toggleSpy).toHaveBeenCalledWith(10, 20);
    expect(downSpy).not.toHaveBeenCalled();
    expect(noticeSpy).toHaveBeenCalledWith('FREE CAMERA: ON', 'pickup', 1.5);

    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP' }));
    expect(app.cameraCtrl.restoreProjection).toHaveBeenCalledTimes(1);
    expect(noticeSpy).toHaveBeenCalledWith('FREE CAMERA: OFF', 'pickup', 1.5);

    // 観戦ターゲット切替 (ArrowRight/ArrowDown で +1、ArrowLeft/ArrowUp で -1、paused 中は無視)
    app.paused = true;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight' }));
    expect(app.spectateTargetId).toBe('p1');
    app.paused = false;
    downSpy.mockClear();

    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight' }));
    expect(app.spectateTargetId).toBe('p2');
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowDown' }));
    expect(app.spectateTargetId).toBe('p3');
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowLeft' }));
    expect(app.spectateTargetId).toBe('p2');
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowUp' }));
    expect(app.spectateTargetId).toBe('p1');
    expect(downSpy).not.toHaveBeenCalled();
  });

  it('blur / resize / contextmenu / wheel / pointer 系イベントを正しく処理する', () => {
    const app = createApp();
    const resetSpy = vi.spyOn(app.touchOverlay, 'reset');
    window.dispatchEvent(new Event('blur'));
    expect(resetSpy).toHaveBeenCalledTimes(1);

    const resizeFn = vi.fn();
    const setSizeFn = vi.fn();
    const postFxSetSizeFn = vi.fn();
    app.renderer = { setSize: setSizeFn };
    app.postFx = { setSize: postFxSetSizeFn };
    const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
    cam.position.set(0, 30, 0);
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld(true);
    app.cameraCtrl = {
      camera: cam,
      resize: resizeFn,
      getCenterX: vi.fn(() => 0),
      getCenterY: vi.fn(() => 0),
      restoreProjection: vi.fn(),
    };
    window.dispatchEvent(new Event('resize'));
    expect(setSizeFn).toHaveBeenCalled();
    expect(postFxSetSizeFn).toHaveBeenCalledTimes(1);
    expect(resizeFn).toHaveBeenCalled();
    window.dispatchEvent(new Event('orientationchange'));
    expect(postFxSetSizeFn).toHaveBeenCalledTimes(2);

    const canvas = document.createElement('canvas');
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 200,
      height: 100,
      right: 200,
      bottom: 100,
      x: 0,
      y: 0,
      toJSON: vi.fn(() => ({})),
    } as DOMRect);
    app.bindMouseInput(canvas);

    // contextmenu 抑止
    const ctxEvt = new MouseEvent('contextmenu', { cancelable: true });
    canvas.dispatchEvent(ctxEvt);
    expect(ctxEvt.defaultPrevented).toBe(true);

    // wheel: 試合外は無視、試合中は input.handleWheel
    const wheelSpy = vi.spyOn(app.input, 'handleWheel');
    const wheelOut = new WheelEvent('wheel', { deltaY: 120, cancelable: true });
    canvas.dispatchEvent(wheelOut);
    expect(wheelOut.defaultPrevented).toBe(false);
    expect(wheelSpy).not.toHaveBeenCalled();

    app.matchInProgress = true;
    const wheelIn = new WheelEvent('wheel', { deltaY: 120, cancelable: true });
    canvas.dispatchEvent(wheelIn);
    expect(wheelIn.defaultPrevented).toBe(true);
    expect(wheelSpy).toHaveBeenCalledWith(120);

    // pointerdown / pointerup (mouse)
    const mouseBtnSpy = vi.spyOn(app.input, 'handleMouseButton');
    const downMouse = new Event('pointerdown') as unknown as PointerEvent;
    Object.defineProperties(downMouse, { pointerType: { value: 'mouse' }, button: { value: 0 } });
    canvas.dispatchEvent(downMouse);
    expect(mouseBtnSpy).toHaveBeenCalledWith(0, true);

    const upMouse = new Event('pointerup') as unknown as PointerEvent;
    Object.defineProperties(upMouse, { pointerType: { value: 'mouse' }, button: { value: 0 } });
    window.dispatchEvent(upMouse);
    expect(mouseBtnSpy).toHaveBeenCalledWith(0, false);

    // pointerdown / pointermove / pointercancel (touch + casual)
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    world.addPlayer('p1', 'Player1', false);
    app.world = world;
    app.localPlayerId = 'p1';
    const setMouseAimSpy = vi.spyOn(app.input, 'setMouseAim');
    app.input.setPreset('casual');
    vi.spyOn(app.touchOverlay, 'allowsCanvasDirectAim').mockReturnValue(true);
    const touchActionSpy = vi.spyOn(app.input, 'setTouchAction');
    const downTouch = new Event('pointerdown') as unknown as PointerEvent;
    Object.defineProperties(downTouch, {
      pointerType: { value: 'touch' },
      pointerId: { value: 7 },
      clientX: { value: 100 },
      clientY: { value: 50 },
    });
    canvas.dispatchEvent(downTouch);
    expect(app.touchAimPointerId).toBe(7);
    expect(touchActionSpy).toHaveBeenCalledWith(InputAction.FIRE, true);
    expect(setMouseAimSpy).toHaveBeenCalled();

    const moveTouch = new Event('pointermove') as unknown as PointerEvent;
    Object.defineProperties(moveTouch, { pointerId: { value: 7 }, clientX: { value: 150 }, clientY: { value: 50 } });
    canvas.dispatchEvent(moveTouch);
    expect(app.mouseNdc).not.toBeNull();
    expect(setMouseAimSpy).toHaveBeenCalledTimes(2);

    const cancelTouch = new Event('pointercancel') as unknown as PointerEvent;
    Object.defineProperties(cancelTouch, { pointerType: { value: 'touch' }, pointerId: { value: 7 } });
    window.dispatchEvent(cancelTouch);
    expect(app.touchAimPointerId).toBeNull();
    expect(touchActionSpy).toHaveBeenCalledWith(InputAction.FIRE, false);

    // フリーカメラ有効時の pointerdown と wheel
    vi.spyOn(app.freeCamera, 'isActive').mockReturnValue(true);
    const freeDownSpy = vi.spyOn(app.freeCamera, 'pointerDown');
    const freeWheelSpy = vi.spyOn(app.freeCamera, 'handleWheel');
    const freeDownEvt = new Event('pointerdown') as unknown as PointerEvent;
    Object.defineProperties(freeDownEvt, { button: { value: 2 }, clientX: { value: 10 }, clientY: { value: 20 } });
    canvas.dispatchEvent(freeDownEvt);
    expect(freeDownSpy).toHaveBeenCalledWith(2, 10, 20);
    const freeWheelEvt = new WheelEvent('wheel', { deltaY: -60, cancelable: true });
    canvas.dispatchEvent(freeWheelEvt);
    expect(freeWheelEvt.defaultPrevented).toBe(true);
    expect(freeWheelSpy).toHaveBeenCalledWith(-60);
  });
});
