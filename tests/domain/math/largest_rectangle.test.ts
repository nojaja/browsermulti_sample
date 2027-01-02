import { describe, expect, it } from 'vitest';
import { type FreeGrid, findLargestRectangle } from '../../../src/domain/math/largestRectangle';
import { mulberry32 } from '../../../src/domain/math/prng';

/**
 * 文字の図から格子を作る
 * @param lines 行ごとの文字列（# = 空き）
 * @returns 格子
 */
function gridOf(...lines: string[]): FreeGrid {
  const cells = lines.join('').split('');
  return { free: Uint8Array.from(cells, (c) => (c === '#' ? 1 : 0)), cols: lines[0].length, rows: lines.length };
}

/**
 * すべての長方形を総当たりで調べた、最大の面積
 * @param grid 格子
 * @param minSide 短い辺の下限
 * @returns 面積（無ければ 0）
 */
function bruteForceArea(grid: FreeGrid, minSide: number): number {
  const { free, cols, rows } = grid;
  let best = 0;
  for (let cell = 0; cell < cols * rows; cell++) {
    const col = cell % cols;
    const row = Math.floor(cell / cols);
    let width = cols - col;
    for (let h = 1; row + h <= rows; h++) {
      const line = free.subarray((row + h - 1) * cols + col, (row + h - 1) * cols + col + width);
      const wall = line.indexOf(0);
      if (wall >= 0) width = wall;
      if (Math.min(width, h) >= minSide) best = Math.max(best, width * h);
    }
  }
  return best;
}

describe('格子の中の最大の長方形', () => {
  it('細長いものより面積の広いものを選び、位置と大きさを返す', () => {
    expect(findLargestRectangle(gridOf('#####.', '......', '.###..', '.###..'), 1)).toEqual({
      col: 1,
      row: 2,
      w: 3,
      h: 2,
    });
    expect(findLargestRectangle(gridOf('######', '......', '.##...', '.##...'), 1)).toEqual({
      col: 0,
      row: 0,
      w: 6,
      h: 1,
    });
    expect(findLargestRectangle(gridOf('#..', '#..', '#..', '..#'), 1)).toEqual({ col: 0, row: 0, w: 1, h: 3 });
  });

  it('同じ面積なら、上のもの、左のものを先に選ぶ', () => {
    expect(findLargestRectangle(gridOf('##...', '##...', '.....', '...##', '...##'), 1)).toMatchObject({
      col: 0,
      row: 0,
    });
    expect(findLargestRectangle(gridOf('##.##', '##.##'), 1)).toMatchObject({ col: 0, row: 0 });
  });

  it('短い辺が下限ちょうどなら選び、足りなければ選ばない', () => {
    const grid = gridOf('#####', '.....', '##...', '##...');
    expect(findLargestRectangle(grid, 2)).toEqual({ col: 0, row: 2, w: 2, h: 2 });
    expect(findLargestRectangle(grid, 3)).toBeUndefined();
  });

  it('空きが無ければ何も返さない', () => {
    expect(findLargestRectangle(gridOf('...', '...'), 1)).toBeUndefined();
    expect(findLargestRectangle(gridOf('...', '...'), 0)).toBeUndefined();
  });

  it('ばらばらに埋まった格子でも、総当たりと同じ面積になり、中はすべて空いている', () => {
    const next = mulberry32(20261229);
    for (let n = 0; n < 60; n++) {
      const cols = 1 + Math.floor(next() * 9);
      const rows = 1 + Math.floor(next() * 9);
      const grid = { free: Uint8Array.from({ length: cols * rows }, () => (next() < 0.75 ? 1 : 0)), cols, rows };
      const r = findLargestRectangle(grid, 2);
      expect((r?.w ?? 0) * (r?.h ?? 0)).toBe(bruteForceArea(grid, 2));
      for (let i = 0; r && i < r.w * r.h; i++) {
        const cell = (r.row + Math.floor(i / r.w)) * cols + r.col + (i % r.w);
        expect(grid.free[cell]).toBe(1);
      }
    }
  });
});
