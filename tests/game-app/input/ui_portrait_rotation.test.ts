// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GameApp } from '../../../src/game-app/app/GameApp';
import { InputManager } from '../../../src/game-app/input/InputManager';
import { TouchOverlay } from '../../../src/game-app/input/TouchOverlay';

const PORTRAIT_ROTATED_CLASS = 'is-portrait-rotated';

describe('スマホ縦画面90度回転表示と座標変換', () => {
  it('TouchOverlay は90度回転モード時にドラッグ方向を回転後のスティック入力へ変換する', () => {
    const input = new InputManager();
    const overlay = new TouchOverlay(input);
    overlay.setControlMode('plan_a');
    document.body.appendChild(overlay.root);
    overlay.setRotated(true);

    const leftZone = overlay.root.querySelector('.touch-left-zone') as HTMLElement;
    const stickBase = overlay.root.querySelector('.touch-stick-base') as HTMLElement;
    /**
     * 処理名: テスト用矩形取得モック
     * @returns スティックベースのダミー矩形
     */
    stickBase.getBoundingClientRect = () =>
      ({
        left: 100,
        top: 100,
        width: 100,
        height: 100,
        right: 200,
        bottom: 200,
        x: 100,
        y: 100,
        /**
         * 処理名: JSONシリアライズモック
         * @returns 空オブジェクト
         */
        toJSON: () => ({}),
      }) as DOMRect;
    /**
     * 処理名: ポインタキャプチャモック
     */
    leftZone.setPointerCapture = () => {};

    // 中心(150, 150)から物理下方向(150, 202)へドラッグ -> 論理右(moveX ≈ 1, moveY ≈ 0)
    const downEvt = new Event('pointerdown', { bubbles: true }) as PointerEvent;
    Object.defineProperties(downEvt, {
      pointerId: { value: 1 },
      clientX: { value: 150 },
      clientY: { value: 202 },
    });
    leftZone.dispatchEvent(downEvt);

    const stateRight = input.sampleState();
    expect(stateRight.moveX).toBeGreaterThan(0.9);
    expect(Math.abs(stateRight.moveY)).toBeLessThan(0.05);

    // 中心(150, 150)から物理右方向(202, 150)へドラッグ -> 論理上(moveX ≈ 0, moveY ≈ -1)
    const moveEvt = new Event('pointermove', { bubbles: true }) as PointerEvent;
    Object.defineProperties(moveEvt, {
      pointerId: { value: 1 },
      clientX: { value: 202 },
      clientY: { value: 150 },
    });
    leftZone.dispatchEvent(moveEvt);

    const stateUp = input.sampleState();
    expect(Math.abs(stateUp.moveX)).toBeLessThan(0.05);
    expect(stateUp.moveY).toBeLessThan(-0.9);

    overlay.root.remove();
  });

  describe('GameApp の縦画面自動90度回転制御', () => {
    const origInnerWidth = window.innerWidth;
    const origInnerHeight = window.innerHeight;
    const origMaxTouchPoints = navigator.maxTouchPoints;
    let activeApp: GameApp | null = null;

    beforeEach(() => {
      document.body.innerHTML = '<div id="app"></div>';
    });

    afterEach(() => {
      activeApp?.dispose();
      activeApp = null;
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: origInnerWidth });
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: origInnerHeight });
      Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, value: origMaxTouchPoints });
      document.body.innerHTML = '';
    });

    it('スマホ縦画面時は強制オーバーレイを出さずコンテナに is-portrait-rotated を付与し、横画面で解除する', () => {
      Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, value: 5 });
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: 844 });

      const container = document.getElementById('app')!;
      activeApp = new GameApp(container);

      expect(document.getElementById('orientation-lock-overlay')).toBeNull();
      expect(container.classList.contains(PORTRAIT_ROTATED_CLASS)).toBe(true);

      // 横画面にリサイズすると回転クラスが外れる
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: 844 });
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: 390 });
      window.dispatchEvent(new Event('resize'));

      expect(container.classList.contains(PORTRAIT_ROTATED_CLASS)).toBe(false);

      // dispose 後は resize イベントで回転状態が更新されない
      activeApp.dispose();
      activeApp = null;
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: 844 });
      window.dispatchEvent(new Event('resize'));
      expect(container.classList.contains(PORTRAIT_ROTATED_CLASS)).toBe(false);
    });
  });
});
