import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { waitForGpu } from '../../../src/game-app/engine/gpuFence';

/** 上限の 8 秒を 10ms 間隔で待つ回数より多い、確かめる回数の限度（待たずに確かめ続ける場合に、止まらず失敗させる） */
const MAX_POLLS = 1000;

/**
 * GPU の処理が、指定した回数だけ確かめた後に終わる偽のコンテキストを作る
 * @param pendingPolls 終わるまでに確かめる回数
 * @returns 偽のコンテキスト
 */
function fakeGl(pendingPolls: number) {
  let polls = 0;
  return {
    SYNC_GPU_COMMANDS_COMPLETE: 1,
    TIMEOUT_EXPIRED: 2,
    fenceSync: vi.fn(() => ({})),
    flush: vi.fn(),
    clientWaitSync: vi.fn(() => {
      if (polls >= MAX_POLLS) throw new Error('待たずに確かめ続けている');
      return polls++ < pendingPolls ? 2 : 3;
    }),
    deleteSync: vi.fn(),
  };
}

describe('GPU の完了待ち', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('命令を送り出し、終わるまで確かめ続けてから戻る', async () => {
    const gl = fakeGl(3);
    const done = waitForGpu(gl as unknown as WebGL2RenderingContext);
    expect(gl.flush).toHaveBeenCalledTimes(1);
    expect(gl.clientWaitSync).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(29);
    expect(gl.deleteSync).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(gl.clientWaitSync).toHaveBeenCalledTimes(4);
    expect(gl.deleteSync).toHaveBeenCalledTimes(1);
    await done;
  });

  it('終わらない場合は上限で打ち切る', async () => {
    const gl = fakeGl(Infinity);
    const done = waitForGpu(gl as unknown as WebGL2RenderingContext);
    await vi.advanceTimersByTimeAsync(7990);
    expect(gl.deleteSync).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(10);
    expect(gl.deleteSync).toHaveBeenCalledTimes(1);
    await done;
  });

  it('WebGL2 でない・同期の仕組みを作れない場合は待たない', async () => {
    await expect(waitForGpu({} as WebGLRenderingContext)).resolves.toBeUndefined();
    const gl = { ...fakeGl(0), fenceSync: vi.fn(() => null) };
    await waitForGpu(gl as unknown as WebGL2RenderingContext);
    expect(gl.clientWaitSync).not.toHaveBeenCalled();
  });
});
