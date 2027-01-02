import { describe, expect, it, vi } from 'vitest';
import { GatedLink } from '../../../../src/game-app/engine/audio/GatedLink';

/**
 * つなぐ・切る操作だけを記録する接続
 * @returns 接続と、操作の記録（操作の名前と相手）
 */
function setup() {
  const calls: unknown[][] = [];
  const source = {
    connect: vi.fn((to: unknown) => calls.push(['connect', to])),
    disconnect: vi.fn((to: unknown) => calls.push(['disconnect', to])),
  };
  const link = new GatedLink(source as unknown as AudioNode, 'out' as unknown as AudioNode);
  return { link, calls };
}

describe('鳴らす必要があるときだけつなぐ接続', () => {
  it('音が出るまでつながず、出ている間は 1 度だけつなぐ', () => {
    const { link, calls } = setup();
    link.update(false, 5);
    expect(calls).toEqual([]);
    link.update(true, 6);
    link.update(true, 7);
    expect(calls).toEqual([['connect', 'out']]);
  });

  it('最後に鳴ってから 0.8 秒を超えて無音が続いたら 1 度だけ切り、また鳴ればつなぎ直す', () => {
    const { link, calls } = setup();
    link.update(true, 0);
    link.update(true, 0.2);
    link.update(false, 0.8);
    link.update(false, 1);
    expect(calls).toHaveLength(1);
    link.update(false, 1.01);
    link.update(false, 3);
    expect(calls).toEqual([
      ['connect', 'out'],
      ['disconnect', 'out'],
    ]);
    link.update(true, 4);
    expect(calls).toHaveLength(3);
  });

  it('ちょうど 0.8 秒ではまだ切らない', () => {
    const { link, calls } = setup();
    link.update(true, 0);
    link.update(false, 0.8);
    expect(calls).toEqual([['connect', 'out']]);
  });
});
