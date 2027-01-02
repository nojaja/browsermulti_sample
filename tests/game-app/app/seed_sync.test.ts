import { describe, expect, it } from 'vitest';
import { resolveMatchSeed } from '../../../src/game-app/app/DebugSeed';
import { buildMatchSeedMessage, MATCH_SEED_MESSAGE_TYPE, parseMatchSeedMessage } from '../../../src/game-app/net/SeedSync';

describe('シード配信パケット (ホスト → ゲスト)', () => {
  it('match_seed メッセージはシードを運び、受信側で同じ値に戻る', () => {
    const msg = buildMatchSeedMessage(1911916423);
    expect(msg).toEqual({ type: MATCH_SEED_MESSAGE_TYPE, seed: 1911916423 });
    expect(parseMatchSeedMessage(JSON.parse(JSON.stringify(msg)))).toBe(1911916423);
  });

  it.each([
    [{ type: 'match_seed', seed: -1 }],
    [{ type: 'match_seed', seed: 1.5 }],
    [{ type: 'match_seed', seed: '12' }],
    [{ type: 'match_seed', seed: 4294967296 }],
    [{ type: 'match_start', seed: 1 }],
    [null],
    [undefined],
    [0],
    ['match_seed'],
    [{}],
  ])('不正なメッセージ %j は null', (msg) => {
    expect(parseMatchSeedMessage(msg)).toBeNull();
  });
});

describe('試合シードの優先順位', () => {
  it('ホストから配信されたシードを URL の ?seed= より優先する (ゲストはホストと同じ乱数列で動く)', () => {
    expect(resolveMatchSeed('?seed=7', () => 0.5, 99)).toBe(99);
  });

  it('配信シードが無ければ従来どおり ?seed= → 乱数源の順', () => {
    expect(resolveMatchSeed('?seed=7', () => 0.5, null)).toBe(7);
    expect(resolveMatchSeed('', () => 0, null)).toBe(0);
  });
});
