import { describe, expect, it } from 'vitest';
import { blockCenter, isWorldPointBlockedByGraph, snapAngleTo90Deg } from '../../../src/domain/placement/placement';
import { buildProceduralEnvironment } from '../../../src/domain/placement/proceduralStructures';
import { getChunkRoadBlocks } from '../../../src/domain/placement/structures/ChunkRoadBlocks';
import type { MapNode, MapProject } from '../../../src/domain/schema/mapSchema';
import { PLACEMENT_BLOCKS_PER_CHUNK } from '../../../src/domain/schema/mapSchema';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../../helpers/world/testMapProject';

/**
 * 斜めの道路と縦の道路がある 2×2 チャンクのマップ
 * @returns マップ
 */
function crossing(): MapProject {
  return {
    ...createTestMapProject({ chunksX: 2, chunksY: 2 }),
    nodes: [gnode('a', 20, 40), gnode('b', 360, 150), gnode('c', 260, 380)],
    edges: [gedge('ab', 'a', 'b', { roadProfile: 'R1_2L' }), gedge('bc', 'b', 'c', { roadProfile: 'R1_1L' })],
  };
}

/**
 * ノード辞書を作る
 * @param p マップ
 * @returns ノード辞書
 */
const nodesOf = (p: MapProject): Map<string, MapNode> => new Map(p.nodes.map((n) => [n.id, n]));

describe('getChunkRoadBlocks: ブロックと道路の位置関係', () => {
  it.each([
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ])('チャンク (%i, %i) の全ブロックが、中心点を 1 つずつ調べた結果と一致する', (cx, cy) => {
    const p = crossing();
    const nodeMap = nodesOf(p);
    const N = PLACEMENT_BLOCKS_PER_CHUNK;
    const { blocked, facings } = getChunkRoadBlocks(p, nodeMap, cx, cy);
    expect(blocked).toHaveLength(N * N);
    expect(facings).toHaveLength(N * N);
    for (let by = 0; by < N; by++) {
      for (let bx = 0; bx < N; bx++) {
        const hit = isWorldPointBlockedByGraph(p, nodeMap, ...blockCenter(cx, cy, bx, by));
        expect(blocked[by * N + bx], `${bx},${by}`).toBe(hit.blocked ? 1 : 0);
        expect(facings[by * N + bx], `${bx},${by}`).toBeCloseTo(
          snapAngleTo90Deg(hit.bestNormal.nx, hit.bestNormal.ny),
          5,
        );
      }
    }
  });

  it('道路に塞がれたブロックと空いたブロックの両方がある', () => {
    const p = crossing();
    const { blocked } = getChunkRoadBlocks(p, nodesOf(p), 0, 0);
    expect(blocked).toContain(1);
    expect(blocked).toContain(0);
  });

  it('同じ道路なら同じ結果を使い回し、チャンクが違えば別の結果を返す', () => {
    const p = crossing();
    const first = getChunkRoadBlocks(p, nodesOf(p), 0, 0);
    // ゾーニングなど道路以外の編集では作り直さない
    expect(getChunkRoadBlocks({ ...p, zoningAreas: [] }, nodesOf(p), 0, 0)).toBe(first);
    expect(getChunkRoadBlocks(p, nodesOf(p), 1, 0)).not.toBe(first);
    expect(getChunkRoadBlocks(p, nodesOf(p), 0, 1)).not.toBe(first);
  });

  it('道路かノードを編集すると作り直す', () => {
    const p = crossing();
    const before = getChunkRoadBlocks(p, nodesOf(p), 0, 0);
    expect(before.blocked).toContain(1);
    const removed = { ...p, edges: p.edges.slice(1) };
    expect(getChunkRoadBlocks(removed, nodesOf(p), 0, 0).blocked).not.toContain(1);
    const moved = { ...p, nodes: p.nodes.map((n) => (n.id === 'a' ? { ...n, y: 180 } : n)) };
    expect(getChunkRoadBlocks(moved, nodesOf(moved), 0, 0).blocked).not.toEqual(before.blocked);
  });
});

describe('使い回す位置関係は、街並みの生成で書き換わらない', () => {
  it('乗り入れ施設の周囲を建物不可にしても、施設を消した後の生成に残らない', () => {
    // 役割の指定が無いブロックは商業地になり、建物が建つ
    const plain: MapProject = { ...crossing(), tileRoles: undefined };
    const expected = JSON.stringify(buildProceduralEnvironment({ ...crossing(), tileRoles: undefined }));
    const nodeMap = nodesOf(plain);
    const before = getChunkRoadBlocks(plain, nodeMap, 0, 1).blocked.slice();
    const shop = { id: 's', kind: 'paint_shop', x: 100, y: 300, z: 0, rotation: 0 };
    const withShop = { ...plain, objects: [shop] } as unknown as MapProject;
    expect(JSON.stringify(buildProceduralEnvironment(withShop))).not.toBe(expected);
    expect(getChunkRoadBlocks(plain, nodeMap, 0, 1).blocked).toEqual(before);
    expect(JSON.stringify(buildProceduralEnvironment(plain))).toBe(expected);
  });
});
