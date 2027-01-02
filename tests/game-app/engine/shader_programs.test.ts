import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureShaderErrorCheck, waitForShaderPrograms } from '../../../src/game-app/engine/shaderPrograms';

/**
 * 指定した回数だけ確かめた後に準備が終わる偽のプログラムを作る
 * @param pendingPolls 終わるまでに確かめる回数
 * @returns 偽のプログラム
 */
function fakeProgram(pendingPolls: number) {
  let polls = 0;
  return { isReady: vi.fn(() => polls++ >= pendingPolls) };
}

/**
 * 待ちが終わったかを記録しながらシェーダの準備を待つ
 * @param programs 描画器が持つプログラム
 * @param isCurrent まだ待つ必要があるか
 * @returns 終わったかを持つ記録
 */
function startWait(programs: object[] | null, isCurrent = () => true) {
  const state = { done: false };
  void waitForShaderPrograms({ info: { programs } }, isCurrent).then(() => {
    state.done = true;
  });
  return state;
}

describe('シェーダの準備待ち', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('全てのプログラムの準備が終わるまで、間隔を空けて確かめる', async () => {
    const state = startWait([fakeProgram(0), fakeProgram(3)]);
    await vi.advanceTimersByTimeAsync(29);
    expect(state.done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(state.done).toBe(true);
  });

  it('終わらない場合は 8 秒で打ち切る', async () => {
    const state = startWait([fakeProgram(Infinity)]);
    await vi.advanceTimersByTimeAsync(7990);
    expect(state.done).toBe(false);
    await vi.advanceTimersByTimeAsync(10);
    expect(state.done).toBe(true);
  });

  it('途中で画面が破棄されたら待つのをやめ、以後はプログラムを確かめない', async () => {
    let current = true;
    const program = fakeProgram(Infinity);
    const state = startWait([program], () => current);
    await vi.advanceTimersByTimeAsync(20);
    current = false;
    const polls = program.isReady.mock.calls.length;
    await vi.advanceTimersByTimeAsync(10);
    expect(state.done).toBe(true);
    expect(program.isReady).toHaveBeenCalledTimes(polls);
  });

  it.each([
    ['プログラムが未作成', null],
    ['準備を確かめる仕組みが無い', [{}]],
  ])('%s なら待たない', async (_name, programs) => {
    const state = startWait(programs);
    await vi.advanceTimersByTimeAsync(0);
    expect(state.done).toBe(true);
  });
});

describe('シェーダのエラー確認', () => {
  it.each([true, false])('開発時か（%s）に合わせて切り替える', (isDev) => {
    const renderer = { debug: { checkShaderErrors: !isDev } };
    configureShaderErrorCheck(renderer, isDev);
    expect(renderer.debug.checkShaderErrors).toBe(isDev);
  });
});
