// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { GameApp } from '../../../src/game-app/app/GameApp';
import { TouchOverlay } from '../../../src/game-app/input/TouchOverlay';
import { gameAppParts } from '../../helpers/app/gameAppParts';
import { disposeTrackedGameApps, trackGameApp } from '../../helpers/app/gameAppTracker';

/** ビューポートと破棄処理のテストで使う GameApp の境界。 */
interface ViewportApp {
  touchOverlay: TouchOverlay;
  mountHud: () => void;
  mountGlobalFullscreenButton: () => void;
  showSettingsScreen: () => void;
  resizeRendererAndCamera: () => void;
  audio: { unlock: () => void };
  rafId: number | null;
  fpsKeyHandler: (() => void) | null;
  fpsOverlay: { dispose: () => void } | null;
}

/**
 * コンテナと後片付け付きのアプリを生成する。
 * @returns アプリ・コンテナ・テスト用アクセス
 */
function createApp() {
  const container = document.createElement('main');
  document.body.append(container);
  const app = trackGameApp(new GameApp(container));
  return { app, container, viewport: gameAppParts<ViewportApp>(app)};
}

afterEach(() => {
  disposeTrackedGameApps();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
  window.history.replaceState(null, '', '/');
});

it('生成時に保存済みの案Fと縦画面回転を適用し、横画面に戻すと回転を解除する', () => {
  const key = 'urban25d_v1_settings';
  const saved = localStorage.getItem(key);
  localStorage.setItem(key, JSON.stringify({ touchControlMode: 'plan_f' }));
  vi.spyOn(navigator, 'maxTouchPoints', 'get').mockReturnValue(1);
  vi.stubGlobal('innerWidth', 390);
  vi.stubGlobal('innerHeight', 844);
  const setRotated = vi.spyOn(TouchOverlay.prototype, 'setRotated');

  try {
    const { container, viewport } = createApp();
    expect(viewport.touchOverlay.getControlMode()).toBe('plan_f');
    expect(container.classList.contains('is-portrait-rotated')).toBe(true);
    expect(setRotated).toHaveBeenLastCalledWith(true);

    vi.stubGlobal('innerWidth', 844);
    vi.stubGlobal('innerHeight', 390);
    window.dispatchEvent(new Event('orientationchange'));
    expect(container.classList.contains('is-portrait-rotated')).toBe(false);
    expect(setRotated).toHaveBeenLastCalledWith(false);
  } finally {
    if (saved === null) localStorage.removeItem(key);
    else localStorage.setItem(key, saved);
  }
});

it('案FのHUD初期配置とリサイズでホットバーをタッチ面の実寸に合わせる', () => {
  const { container, viewport } = createApp();
  const overlay = viewport.touchOverlay;
  overlay.setControlMode('plan_f');
  const width = vi.spyOn(overlay.root, 'clientWidth', 'get').mockReturnValue(800);
  vi.spyOn(overlay.root, 'clientHeight', 'get').mockReturnValue(360);
  viewport.mountHud();
  const hotbar = container.querySelector<HTMLElement>('#hud-hotbar')!;
  const initialWidth = hotbar.style.width;
  expect(hotbar.style.position).toBe('fixed');
  expect(Number.parseFloat(initialWidth)).toBeGreaterThan(0);

  width.mockReturnValue(400);
  window.dispatchEvent(new Event('resize'));
  expect(Number.parseFloat(hotbar.style.width)).toBeLessThan(Number.parseFloat(initialWidth));
  expect(Number.parseFloat(hotbar.style.width)).toBeCloseTo(overlay.getInventoryPlacement()!.width);
});

it('hidden=1 のタッチ端末では基礎ズーム設定を表示する', () => {
  vi.spyOn(navigator, 'maxTouchPoints', 'get').mockReturnValue(1);
  window.history.replaceState(null, '', '/?hidden=1');
  const { container, viewport } = createApp();
  viewport.showSettingsScreen();
  expect(container.querySelector('#inp-base-zoom')).not.toBeNull();
});

it.each([
  ['/', 0],
  ['/?hidden=0', 0],
  ['/?hidden=1', 5],
])('%s の設定画面では夜の見え方のスライダーを %i 個表示する', (url, count) => {
  window.history.replaceState(null, '', url);
  const { container, viewport } = createApp();
  viewport.showSettingsScreen();
  expect(container.querySelectorAll('[id^="inp-night-"]')).toHaveLength(count);
});

it.each(['fullscreenchange', 'webkitfullscreenchange'])('%s で描画領域を更新し、破棄後は購読を解除する', (type) => {
  const { app, viewport } = createApp();
  const resize = vi.spyOn(viewport, 'resizeRendererAndCamera').mockImplementation(() => {});
  const setRotated = vi.spyOn(viewport.touchOverlay, 'setRotated');
  const lock = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('screen', { orientation: { lock } });

  document.dispatchEvent(new Event(type));
  expect(resize).toHaveBeenCalledOnce();
  expect(setRotated).toHaveBeenCalledOnce();
  expect(lock).not.toHaveBeenCalled();

  app.dispose();
  document.dispatchEvent(new Event(type));
  expect(resize).toHaveBeenCalledOnce();
});

it('ボタンから全画面化したら通知イベントがなくても表示を同期し、横向きロックを試す', async () => {
  const { container, viewport } = createApp();
  const lock = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('screen', { orientation: { lock } });
  const root = document.documentElement;
  const enabled = Object.getOwnPropertyDescriptor(document, 'fullscreenEnabled');
  const element = Object.getOwnPropertyDescriptor(document, 'fullscreenElement');
  const request = Object.getOwnPropertyDescriptor(root, 'requestFullscreen');
  Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: true });
  Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: null });
  const enter = vi.fn<() => Promise<void>>().mockImplementation(async () => {
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: root });
  });
  Object.defineProperty(root, 'requestFullscreen', { configurable: true, value: enter });

  try {
    viewport.mountGlobalFullscreenButton();
    const button = container.querySelector<HTMLButtonElement>('#app-fullscreen-btn')!;
    expect(button.style.display).toBe('inline-flex');
    expect(button.textContent).toContain('全画面');
    button.click();
    expect(enter).toHaveBeenCalledOnce();
    await vi.waitFor(
      () => {
        expect(button.textContent).toContain('全画面解除');
        expect(lock).toHaveBeenCalledExactlyOnceWith('landscape');
      },
      { timeout: 100, interval: 5 },
    );
  } finally {
    if (enabled) Object.defineProperty(document, 'fullscreenEnabled', enabled);
    else Reflect.deleteProperty(document, 'fullscreenEnabled');
    if (element) Object.defineProperty(document, 'fullscreenElement', element);
    else Reflect.deleteProperty(document, 'fullscreenElement');
    if (request) Object.defineProperty(root, 'requestFullscreen', request);
    else Reflect.deleteProperty(root, 'requestFullscreen');
  }
});

it.each(['touchstart', 'pointerdown'])('%s をキャプチャして音声を解放し横向きロックを試す', (type) => {
  const { container, viewport } = createApp();
  const unlock = vi.spyOn(viewport.audio, 'unlock').mockImplementation(() => {});
  const lock = vi.fn().mockRejectedValue(new Error('orientation lock unavailable'));
  vi.stubGlobal('screen', { orientation: { lock } });

  container.dispatchEvent(new Event(type));
  expect(unlock).toHaveBeenCalledOnce();
  expect(lock).toHaveBeenCalledWith('landscape');
});

it('破棄時に予約フレームとFPS表示を解除し、FPSキーへの反応を停止する', () => {
  const { app, viewport } = createApp();
  const cancel = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
  const handler = vi.fn();
  const dispose = vi.fn();
  viewport.rafId = 27;
  viewport.fpsKeyHandler = handler;
  viewport.fpsOverlay = { dispose };
  window.addEventListener('keydown', handler);

  try {
    app.dispose();
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'F3' }));
    expect(cancel).toHaveBeenCalledExactlyOnceWith(27);
    expect(dispose).toHaveBeenCalledOnce();
    expect(handler).not.toHaveBeenCalled();
    expect(viewport.rafId).toBeNull();
    expect(viewport.fpsOverlay).toBeNull();
    expect(viewport.fpsKeyHandler).toBeNull();
  } finally {
    window.removeEventListener('keydown', handler);
  }
});
