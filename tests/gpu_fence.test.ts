import { describe, expect, it, vi } from 'vitest';
import { waitForGpu } from '../src/game-app/engine/gpuFence';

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
    clientWaitSync: vi.fn(() => (polls++ < pendingPolls ? 2 : 3)),
    deleteSync: vi.fn(),
  };
}

describe('GPU の完了待ち', () => {
  it('命令を送り出し、終わるまで確かめ続けてから戻る', async () => {
    const gl = fakeGl(3);
    await waitForGpu(gl as unknown as WebGL2RenderingContext);
    expect(gl.flush).toHaveBeenCalledTimes(1);
    expect(gl.clientWaitSync).toHaveBeenCalledTimes(4);
    expect(gl.deleteSync).toHaveBeenCalledTimes(1);
  });

  it('終わらない場合は上限で打ち切る', async () => {
    vi.useFakeTimers();
    const gl = fakeGl(Infinity);
    const done = waitForGpu(gl as unknown as WebGL2RenderingContext);
    await vi.advanceTimersByTimeAsync(8100);
    await done;
    expect(gl.deleteSync).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('WebGL2 でない・同期の仕組みを作れない場合は待たない', async () => {
    await expect(waitForGpu({} as WebGLRenderingContext)).resolves.toBeUndefined();
    const gl = { ...fakeGl(0), fenceSync: vi.fn(() => null) };
    await waitForGpu(gl as unknown as WebGL2RenderingContext);
    expect(gl.clientWaitSync).not.toHaveBeenCalled();
  });
});
