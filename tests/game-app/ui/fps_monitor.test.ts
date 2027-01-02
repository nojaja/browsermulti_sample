// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { FpsGraphOverlay, FpsTracker } from '../../../src/game-app/ui/FpsMonitor';

const OVERLAY_SELECTOR = '[data-fps-overlay]';

describe('FpsTracker & FpsGraphOverlay', () => {
  it('フレーム時間から瞬時FPS・平均・最小・最大・1%Lowを正確に算出する', () => {
    const tracker = new FpsTracker(10);
    // 60fps = 16.666...ms を 9回、30fps = 33.333...ms を 1回
    for (let i = 0; i < 9; i++) {
      tracker.recordFrame(1000 / 60);
    }
    tracker.recordFrame(1000 / 30);

    const stats = tracker.getStats();
    expect(stats.samples).toHaveLength(10);
    expect(stats.currentFps).toBeCloseTo(30, 1);
    expect(stats.minFps).toBeCloseTo(30, 1);
    expect(stats.maxFps).toBeCloseTo(60, 1);
    expect(stats.avgFps).toBeCloseTo(57, 1);
    expect(stats.onePercentLowFps).toBeCloseTo(30, 1);
    expect(stats.frameTimeMs).toBeCloseTo(33.33, 1);
  });

  it('履歴上限を超えると古いサンプルから破棄される', () => {
    const tracker = new FpsTracker(3);
    tracker.recordFrame(100); // 10fps
    tracker.recordFrame(20); // 50fps
    tracker.recordFrame(20); // 50fps
    tracker.recordFrame(20); // 50fps -> 10fps が押し出される

    const stats = tracker.getStats();
    expect(stats.samples).toHaveLength(3);
    expect(stats.minFps).toBeCloseTo(50, 1);
    expect(stats.avgFps).toBeCloseTo(50, 1);
  });

  it('0ms以下の異常なフレーム時間は下限クランプされ Infinity にならない', () => {
    const tracker = new FpsTracker(5);
    tracker.recordFrame(0);
    tracker.recordFrame(-10);

    const stats = tracker.getStats();
    expect(Number.isFinite(stats.currentFps)).toBe(true);
    expect(stats.currentFps).toBeGreaterThan(0);
  });

  it('FpsGraphOverlay は DOM にマウントし、更新・表示切替・破棄ができる', () => {
    const root = document.createElement('div');
    const overlay = new FpsGraphOverlay(root, { initiallyVisible: true, maxSamples: 60 });

    expect(overlay.isVisible()).toBe(true);
    expect(root.querySelector(OVERLAY_SELECTOR)).not.toBeNull();
    expect(root.querySelector('canvas')).not.toBeNull();

    overlay.update(1000 / 60);
    overlay.update(1000 / 30);
    const label = root.querySelector('[data-fps-label]')?.textContent ?? '';
    expect(label).toContain('FPS:');
    expect(label).toContain('Avg:');
    expect(label).toContain('Min:');
    expect(label).toContain('ms');

    overlay.toggle();
    expect(overlay.isVisible()).toBe(false);
    expect((root.querySelector(OVERLAY_SELECTOR) as HTMLElement).style.display).toBe('none');

    overlay.setVisible(true);
    expect(overlay.isVisible()).toBe(true);

    overlay.dispose();
    expect(root.querySelector(OVERLAY_SELECTOR)).toBeNull();
  });

  it('デフォルトでは非表示で、toggle() で表示に切り替えられる', () => {
    const root = document.createElement('div');
    const overlay = new FpsGraphOverlay(root);
    expect(overlay.isVisible()).toBe(false);
    expect((root.querySelector(OVERLAY_SELECTOR) as HTMLElement).style.display).toBe('none');
    overlay.toggle();
    expect(overlay.isVisible()).toBe(true);
    expect((root.querySelector(OVERLAY_SELECTOR) as HTMLElement).style.display).toBe('block');
    overlay.dispose();
  });
});
