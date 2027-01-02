import { describe, expect, it } from 'vitest';
import type { MapProject } from '../../../src/domain/schema/mapSchema';
import { buildAnchors, pushEdgeRoads } from '../../../src/map/runtime/RoadTopologyBuilder';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../../helpers/world/testMapProject';

/**
 * 高さを指定した斜めの道を、地上の道路の区間へ変換する
 * @param customHeightMeters 道の高さ [m]
 * @param patch 変える項目
 * @returns 道路の区間の ID
 */
function roadIds(customHeightMeters: number, patch: Partial<MapProject> = {}): string[] {
  const base = createTestMapProject({
    chunksX: 1,
    chunksY: 1,
    nodes: [gnode('a', 60, 60), gnode('b', 170, 170)],
    edges: [gedge('ab', 'a', 'b', { elevationMode: 'custom', customHeightMeters })],
    /**
     * 道の中ほど（115, 115）だけ高さ 10m の丘にする
     * @param gx セル X
     * @param gy セル Y
     * @returns 地形セル
     */
    configureCell: (gx, gy) => ({ z: gx === 4 && gy === 4 ? 10 : 0, slopeEast: false, slopeSouth: false }),
  });
  const project = { ...base, ...patch };
  const g = { ts: 4, width: 50, height: 50 };
  const build = { g, anchors: buildAnchors(base, g), roads: [] };
  pushEdgeRoads(project, build);
  return (build.roads as Array<{ id: string }>).map((r) => r.id);
}

describe('高さを指定した道路の、トンネルの見分け', () => {
  it('中ほどの地面より 2m 以上低い道は、地上の道路にしない', () => {
    expect([12, 8.5, 8, 5].map((height) => roadIds(height))).toEqual([['ab'], ['ab'], [], []]);
  });

  it('地形の無いマップでは、低い道も地上の道路にする', () => {
    expect(roadIds(-5, { terrainCells: [] })).toEqual(['ab']);
  });
});
