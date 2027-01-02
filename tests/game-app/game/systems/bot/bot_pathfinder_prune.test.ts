import { describe, expect, it } from 'vitest';
import { type PathPoint, pruneCollinearPoints } from '../../../../../src/game-app/game/systems/bot/BotPathfinder';

/**
 * 座標の組からウェイポイント列を作る。
 * @param coords [x, y] の列
 * @returns ウェイポイント列
 */
function points(...coords: ReadonlyArray<readonly [number, number]>): PathPoint[] {
  return coords.map(([x, y]) => ({ x, y }));
}

describe('A* 経路の共線間引き', () => {
  it('2 点以下の経路は、開始点と共線でもそのまま返す', () => {
    const raw = points([3, 1], [5, 1]);
    expect(pruneCollinearPoints(1, 1, raw)).toBe(raw);
  });

  it.each([
    {
      scenario: '水平・垂直に続く中間点を除き、曲がり角と最終点を残す',
      start: [0, 0],
      raw: [
        [2, 0],
        [4, 0],
        [4, 2],
        [4, 4],
      ],
      expected: [
        [4, 0],
        [4, 4],
      ],
    },
    {
      scenario: '開始点から離れた水平線上の中間点も除く',
      start: [0, 2],
      raw: [
        [2, 2],
        [4, 2],
        [4, 4],
      ],
      expected: [
        [4, 2],
        [4, 4],
      ],
    },
    {
      scenario: '斜めに続く中間点を除き、向きの変わる点を残す',
      start: [1, 1],
      raw: [
        [3, 3],
        [5, 5],
        [7, 5],
      ],
      expected: [
        [5, 5],
        [7, 5],
      ],
    },
    {
      scenario: '外積がちょうど 0.001 の曲がりは直進とみなして除く',
      start: [0, 0],
      raw: [
        [1, 0],
        [2, 0.001],
        [3, 0.001],
      ],
      expected: [[3, 0.001]],
    },
    {
      scenario: '外積が 0.001 を超える曲がりは残す',
      start: [0, 0],
      raw: [
        [1, 0],
        [2, 0.002],
        [3, 0.002],
      ],
      expected: [
        [1, 0],
        [2, 0.002],
        [3, 0.002],
      ],
    },
  ] as const)('$scenario', ({ start, raw, expected }) => {
    expect(pruneCollinearPoints(start[0], start[1], points(...raw))).toEqual(points(...expected));
  });
});
