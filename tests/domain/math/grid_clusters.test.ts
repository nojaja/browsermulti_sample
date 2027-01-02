import { describe, expect, it } from 'vitest';
import { type GridCell, groupAdjacentCells } from '../../../src/domain/math/gridClusters';

describe('格子の区画の塊', () => {
  it('上下左右に隣り合う区画をまとめ、斜めに接するだけの区画は分ける', () => {
    const cells: GridCell[] = [
      [0, 0],
      [5, 5],
      [1, 1],
      [0, 1],
      [2, 2],
    ];
    expect(groupAdjacentCells(cells)).toEqual([
      [
        [0, 0],
        [0, 1],
        [1, 1],
      ],
      [[5, 5]],
      [[2, 2]],
    ]);
    expect(groupAdjacentCells([])).toEqual([]);
  });

  it('枝分かれでは北・南・西・東の順にたどり、行き止まりなら残りの枝へ戻る', () => {
    const cells: GridCell[] = [
      [4, 4],
      [5, 4],
      [3, 4],
      [4, 5],
      [4, 3],
      [4, 2],
    ];
    expect(groupAdjacentCells(cells)).toEqual([
      [
        [4, 4],
        [4, 3],
        [4, 2],
        [4, 5],
        [3, 4],
        [5, 4],
      ],
    ]);
  });
});
