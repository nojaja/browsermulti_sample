import { describe, expect, it } from 'vitest';
import { closestPointOnSegment, isWithinSegment } from '../../../src/domain/math/scalar';
import { isClearOfRoads, isWorldPointBlockedByGraph } from '../../../src/domain/placement/placement';
import { overlapsCarriageway } from '../../../src/domain/placement/structures/CarriagewayMask';
import type { GroundCarriagewayMask, SurfaceKind } from '../../../src/domain/placement/structures/StructureTypes';
import { collectDualWaterCells } from '../../../src/domain/placement/structures/WaterCells';
import { GameRandom } from '../../../src/game-app/game/GameRandom';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../../helpers/world/testMapProject';

describe('isWithinSegment', () => {
  it.each([
    [5, 3, 3, true],
    [5, 3.001, 3, false],
    [-3, 4, 5, true],
    [-3, 4, 4.999, false],
    [-3.5, 0, 3, false],
    [14, 0, 4, true],
  ])('点 (%f, %f) は線分 (0,0)-(10,0) から %f m 以内か → %s', (x, y, limit, expected) => {
    expect(isWithinSegment(x, y, 0, 0, 10, 0, limit)).toBe(expected);
  });

  it('最も近い点までの距離との比較と、いつも同じ結果になる', () => {
    const rng = new GameRandom(7);
    for (let i = 0; i < 500; i++) {
      const [px, py, ax, ay, bx, by] = Array.from({ length: 6 }, () => rng.next() * 20);
      const { dist } = closestPointOnSegment(px, py, ax, ay, bx, by);
      for (const limit of [dist, dist * 0.99, dist * 1.01]) {
        expect(isWithinSegment(px, py, ax, ay, bx, by, limit)).toBe(dist <= limit);
      }
    }
  });
});

describe('車道との重なり（格子から引く）', () => {
  const mask: GroundCarriagewayMask = {
    edges: [
      {
        points: [
          [-50, 5],
          [35, 5],
          [35, 90],
        ],
        halfWidth: 4,
        minX: -54,
        maxX: 39,
        minY: 1,
        maxY: 94,
      },
    ],
    junctions: [
      {
        polygon: [
          [100, 100],
          [160, 100],
          [160, 160],
          [100, 160],
        ],
        minX: 100,
        maxX: 160,
        minY: 100,
        maxY: 160,
      },
    ],
  };

  it.each([
    ['1 つ目の区間の上（負の座標）', -45, 5, true],
    ['2 つ目の区間の縁に角が掛かる', 40, 60, true],
    ['2 つ目の区間からちょうど離れる', 40.5, 60, false],
    ['曲がり角の内側の空き地', 10, 40, false],
    ['線の終わりの先', 35, 95.5, false],
    ['交差点の中央（辺から遠い）', 130, 130, true],
    ['交差点の縁に掛かる', 99.5, 130, true],
    ['交差点の外', 98, 130, false],
    ['格子の外', 5000, -5000, false],
  ])('%s', (_label, x, y, expected) => {
    expect(overlapsCarriageway(mask, x, y, 1, 1)).toBe(expected);
  });

  it('マスクが無い・空なら重ならない', () => {
    expect(overlapsCarriageway(undefined, 0, 0, 1, 1)).toBe(false);
    expect(overlapsCarriageway({ edges: [], junctions: [] }, 0, 0, 1, 1)).toBe(false);
  });
});

describe('水面のセルの絞り込み', () => {
  it('対象のチャンクのセルだけを、全体から選んだときと同じ順で返す', () => {
    const project = createTestMapProject({ chunksX: 3, chunksY: 2 });
    const grid = Array.from({ length: 40 }, (_, y) =>
      Array.from({ length: 60 }, (__, x): SurfaceKind => ((x * 7 + y * 3) % 5 < 2 ? 'water' : 'park')),
    );
    const all = collectDualWaterCells(project, undefined, grid);
    expect(all.length).toBeGreaterThan(1000);
    for (const keys of [['0,0'], ['1,1'], ['0,1', '2,0'], ['0,0', '1,0', '2,1']]) {
      const filter = new Set(keys);
      const expected = all.filter((c) => filter.has(`${Math.floor(c.cx / 200)},${Math.floor(c.cy / 200)}`));
      expect(expected.length).toBeGreaterThan(0);
      expect(collectDualWaterCells(project, undefined, grid, filter)).toEqual(expected);
    }
    expect(collectDualWaterCells(project, undefined, null)).toEqual([]);
  });
});

describe('近くの道路だけを引く占有判定', () => {
  const project = createTestMapProject({
    nodes: [gnode('A', 20, 100), gnode('B', 380, 100), gnode('C', 200, 380), gnode('D', 200, 100)],
    edges: [gedge('w', 'A', 'D'), gedge('e', 'D', 'B'), gedge('s', 'D', 'C')],
  });
  const nodeMap = new Map(project.nodes.map((n) => [n.id, n]));

  it('探す距離を絞っても、その距離までの最寄り道路と占有の有無は変わらない', () => {
    const steps = Array.from({ length: 33 }, (_, i) => i * 13 - 10);
    const cases = steps.flatMap((x) => steps.flatMap((y) => [20, 24, 30].map((reach) => ({ x, y, reach }))));
    let near = 0;
    for (const { x, y, reach } of cases) {
      const full = isWorldPointBlockedByGraph(project, nodeMap, x, y);
      const hit = isWorldPointBlockedByGraph(project, nodeMap, x, y, reach);
      const isNear = full.minRoadDist < reach;
      if (isNear) near++;
      expect(hit.blocked).toBe(full.blocked);
      expect(hit).toEqual(isNear ? full : { ...hit, minRoadDist: Infinity });
    }
    expect(near).toBeGreaterThan(50);
  });

  it('草木は、道路の占有範囲から余白の分だけ離れた所に置ける', () => {
    const { minClearance } = isWorldPointBlockedByGraph(project, nodeMap, 100, 101);
    expect(isClearOfRoads(project, nodeMap, 100, 100 + minClearance + 1.9, 2)).toBe(false);
    expect(isClearOfRoads(project, nodeMap, 100, 100 + minClearance + 2.1, 2)).toBe(true);
  });
});
