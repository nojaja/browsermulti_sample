// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameApp } from '../../../src/game-app/app/GameApp';
import { gameAppParts } from '../../helpers/app/gameAppParts';
import { disposeTrackedGameApps, trackGameApp } from '../../helpers/app/gameAppTracker';

/** テストで差し替える GameApp の内部 */
interface AppAccess {
  audio: { resumeIfStopped: () => void };
  input: { noteScreenTouch: () => void; releaseAll: () => void };
}

/**
 * GameApp を作り、内部を差し替えられる形で返す
 * @returns GameApp の内部
 */
function createApp(): AppAccess {
  const container = document.getElementById('app');
  if (!container) throw new Error('#app がない');
  return gameAppParts<AppAccess>(trackGameApp(new GameApp(container)));
}

beforeEach(() => {
  document.body.innerHTML = '<div id="app"></div>';
});

afterEach(() => {
  disposeTrackedGameApps();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('画面へ戻ったとき・触れたとき', () => {
  it('フォーカス・ページの再表示・表示の切り替えのたびに、止められた音を再開する', () => {
    const resume = vi.spyOn(createApp().audio, 'resumeIfStopped').mockImplementation(() => {});
    window.dispatchEvent(new Event('focus'));
    expect(resume).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new Event('pageshow'));
    expect(resume).toHaveBeenCalledTimes(2);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(resume).toHaveBeenCalledTimes(3);
  });

  it('子要素が伝播を止めても、画面に触れたことを入力へ伝える', () => {
    const app = createApp();
    const touch = vi.spyOn(app.input, 'noteScreenTouch').mockImplementation(() => {});
    const child = document.createElement('div');
    child.addEventListener('touchstart', (e) => e.stopPropagation());
    document.body.appendChild(child);
    child.dispatchEvent(new Event('touchstart', { bubbles: true }));
    expect(touch).toHaveBeenCalledTimes(1);
  });

  it('触れたことの通知は、スクロールを妨げない登録にする', () => {
    const add = vi.spyOn(window, 'addEventListener');
    createApp();
    const options = add.mock.calls.filter(([type]) => type === 'touchstart').map((call) => call[2]);
    expect(options).toHaveLength(2);
    for (const option of options) expect(option).toEqual({ capture: true, passive: true });
  });

  it('フォーカスを失ったら、押したままの操作をすべて離す', () => {
    const release = vi.spyOn(createApp().input, 'releaseAll').mockImplementation(() => {});
    window.dispatchEvent(new Event('blur'));
    expect(release).toHaveBeenCalledTimes(1);
  });
});
