// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BackgroundFrames } from '../../../src/game-app/app/BackgroundFrames';
import { AudioEngine } from '../../../src/game-app/engine/audio/AudioEngine';
import { InputManager } from '../../../src/game-app/input/InputManager';
import { installFakeAudio } from '../../helpers/audio/fakeAudio';

/**
 * 画面が隠れたか見えているかを切り替える
 * @param hidden 隠れているか
 */
function setHidden(hidden: boolean): void {
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(hidden);
  document.dispatchEvent(new Event('visibilitychange'));
}

describe('画面が隠れている間のフレーム', () => {
  let frames: BackgroundFrames | null = null;
  const onFrame = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('Worker', undefined);
    onFrame.mockClear();
    frames = new BackgroundFrames(onFrame);
  });

  afterEach(() => {
    frames?.dispose();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('見えている間は何もせず、隠れると約 60 回/秒で進め、戻るとやめる', () => {
    vi.advanceTimersByTime(1000);
    expect(onFrame).not.toHaveBeenCalled();
    setHidden(true);
    vi.advanceTimersByTime(1000);
    expect(onFrame.mock.calls.length).toBeGreaterThan(50);
    expect(onFrame).toHaveBeenLastCalledWith(expect.closeTo(performance.now(), -2));
    onFrame.mockClear();
    setHidden(false);
    vi.advanceTimersByTime(1000);
    expect(onFrame).not.toHaveBeenCalled();
  });

  it('見えたまま操作の対象から外れたときは、画面の更新が止まった場合だけ進める', () => {
    window.dispatchEvent(new Event('blur'));
    for (let i = 0; i < 60; i++) {
      frames?.noteFrame();
      vi.advanceTimersByTime(16);
    }
    expect(onFrame).not.toHaveBeenCalled();
    vi.advanceTimersByTime(500);
    expect(onFrame.mock.calls.length).toBeGreaterThan(20);
    onFrame.mockClear();
    window.dispatchEvent(new Event('focus'));
    vi.advanceTimersByTime(500);
    expect(onFrame).not.toHaveBeenCalled();
  });

  it('片付けた後は、隠れても進めない', () => {
    setHidden(true);
    frames?.dispose();
    window.dispatchEvent(new Event('blur'));
    vi.advanceTimersByTime(1000);
    expect(onFrame).not.toHaveBeenCalled();
  });

  it('作られたときに画面が隠れていれば、すぐに進め始める', () => {
    frames?.dispose();
    setHidden(true);
    frames = new BackgroundFrames(onFrame);
    vi.advanceTimersByTime(500);
    expect(onFrame.mock.calls.length).toBeGreaterThan(20);
  });

  it('片付けると、ウィンドウと文書の見張りをすべて外す', () => {
    const removed = [vi.spyOn(window, 'removeEventListener'), vi.spyOn(document, 'removeEventListener')];
    frames?.dispose();
    expect(removed.map((spy) => spy.mock.calls.map(([type]) => type))).toEqual([
      ['blur', 'focus'],
      ['visibilitychange'],
    ]);
  });

  it('Worker を使える環境では Worker の合図で進め、戻ると Worker を終わらせる', () => {
    const terminate = vi.fn();
    const workers: Array<{ onmessage?: () => void; terminate: () => void }> = [];
    vi.stubGlobal(
      'Worker',
      vi.fn(function WorkerMock() {
        const worker = { terminate };
        workers.push(worker);
        return worker;
      }),
    );
    setHidden(true);
    window.dispatchEvent(new Event('blur'));
    expect(workers).toHaveLength(1);
    const [url, options] = vi.mocked(Worker).mock.calls[0];
    expect(String(url)).toMatch(/\/frameTicker\.worker\.ts(\?|$)/);
    expect(options).toEqual({ type: 'module' });
    frames?.noteFrame();
    vi.advanceTimersByTime(99);
    workers[0].onmessage?.();
    expect(onFrame).not.toHaveBeenCalled();
    // ちょうど 100ms 止まったら進める
    vi.advanceTimersByTime(1);
    workers[0].onmessage?.();
    expect(onFrame).toHaveBeenCalledTimes(1);
    setHidden(false);
    expect(terminate).toHaveBeenCalledTimes(1);
  });
});

describe('操作の対象から外れたとき・戻ったとき', () => {
  afterEach(() => vi.restoreAllMocks());

  it('押したままのキーを離した状態にする', () => {
    const input = new InputManager();
    input.handleKeyDown('KeyW');
    input.handleKeyDown('ArrowUp');
    expect(input.sampleState().moveY).not.toBe(0);
    input.releaseAll();
    expect(input.sampleState().moveY).toBeCloseTo(0);
  });

  it('止められた AudioContext だけを、画面が見えているときに再開する', () => {
    const fake = installFakeAudio();
    const audio = new AudioEngine();
    audio.resumeIfStopped();
    audio.unlock();
    const { ctx } = audio as unknown as { ctx: { state: string; resume: () => Promise<void> } };
    const resume = vi.spyOn(ctx, 'resume').mockRejectedValue(new Error('操作が必要'));
    audio.resumeIfStopped();
    expect(resume).not.toHaveBeenCalled();
    ctx.state = 'interrupted';
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    audio.resumeIfStopped();
    expect(resume).not.toHaveBeenCalled();
    hidden.mockReturnValue(false);
    audio.resumeIfStopped();
    expect(resume).toHaveBeenCalledTimes(1);
    fake.restore();
  });
});
