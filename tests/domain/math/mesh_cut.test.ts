import { describe, expect, it } from 'vitest';
import { type MeshVertex, cutByConvex } from '../../../src/domain/math/meshCut';

/** 左の辺が x = 0 に乗る四角形 */
const RIGHT_HALF: Array<[number, number]> = [
  [0, -10],
  [10, -10],
  [10, 10],
  [0, 10],
];

describe('凸多角形での切り分け', () => {
  it('頂点がちょうど切断線に乗るときは、その頂点を両側で共有し、余分な頂点を足さない', () => {
    const left: MeshVertex = [-1, 5, 0];
    const bottom: MeshVertex = [0, 6, -1];
    const right: MeshVertex = [1, 7, 0];
    const top: MeshVertex = [0, 8, 1];

    const { outside, inside } = cutByConvex([left, bottom, right, top], RIGHT_HALF);

    expect(inside).toEqual([bottom, right, top]);
    expect(outside).toEqual([[left, bottom, top]]);
  });

  it('辺が切断線をまたぐときは、交点の高さを辺に沿って補間する', () => {
    const { outside, inside } = cutByConvex(
      [
        [-1, 0, 0],
        [3, 4, 0],
        [3, 8, 4],
      ],
      RIGHT_HALF,
    );

    expect(inside).toEqual([
      [0, 1, 0],
      [3, 4, 0],
      [3, 8, 4],
      [0, 2, 1],
    ]);
    expect(outside).toEqual([
      [
        [-1, 0, 0],
        [0, 1, 0],
        [0, 2, 1],
      ],
    ]);
  });
});
