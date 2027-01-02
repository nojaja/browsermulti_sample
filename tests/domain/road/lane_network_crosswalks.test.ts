import { describe, expect, it } from 'vitest';
import { buildLaneNetwork } from '../../../src/domain/road/laneNetwork';
import { buildRoadNetworkGeometry } from '../../../src/domain/road/roadNetwork';
import type { MapEdge, MapNode } from '../../../src/domain/schema/mapSchema';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { LANES_TEST_MAP, RAMP_TEST_MAP, readTestMapProject } from '../../helpers/map/testMaps';

/**
 * 地上の道路だけを描いたときの横断歩道
 * @param nodes ノード
 * @param edges エッジ
 * @returns 位置・向き・幅・スクランブルか
 */
function drawnCrosswalks(nodes: MapNode[], edges: MapEdge[]) {
  const ground = edges.filter((e) => e.kind === 'road' && e.elevationMode === 'ground');
  return buildRoadNetworkGeometry(nodes, ground)
    .layer3DecalPlacements.filter((d) => d.kind !== 'stop_line')
    .map(({ x, y, angle, width, kind }) => ({ x, y, angle, width, depth: 2.4, isScramble: kind !== 'crosswalk' }));
}

describe('車線網の横断歩道', () => {
  it.each(['shibuya', LANES_TEST_MAP, RAMP_TEST_MAP])('%s で、描画と同じ位置・向き・幅になる', (mapId) => {
    const { nodes, edges } = readTestMapProject(mapId);
    const drawn = drawnCrosswalks(nodes, edges);
    expect(drawn.length).toBeGreaterThan(0);
    expect(buildLaneNetwork(nodes, edges).crosswalks).toEqual(drawn);
  });

  it('スクランブル交差点には、枝ごとの横断歩道に加えて対角線の 2 本を置く', () => {
    const nodes = [
      gnode('c', 200, 200, { override: 'scramble' }),
      gnode('n', 200, 60),
      gnode('e', 340, 200),
      gnode('s', 200, 340),
      gnode('w', 60, 200),
    ];
    const edges = ['n', 'e', 's', 'w'].map((id) => gedge(id, 'c', id));
    const { crosswalks } = buildLaneNetwork(nodes, edges);
    expect(crosswalks.filter((c) => c.isScramble)).toHaveLength(2);
    expect(crosswalks.filter((c) => !c.isScramble)).toHaveLength(4);
    expect(crosswalks).toEqual(drawnCrosswalks(nodes, edges));
  });

  it('高架と線路だけの交差点には置かない', () => {
    const nodes = [gnode('c', 200, 200), gnode('n', 200, 60), gnode('e', 340, 200), gnode('s', 200, 340)];
    for (const extra of [{ elevationMode: 'viaduct' }, { kind: 'rail' }] as Partial<MapEdge>[]) {
      const edges = ['n', 'e', 's'].map((id) => gedge(id, 'c', id, extra));
      expect(buildLaneNetwork(nodes, edges).crosswalks).toEqual([]);
    }
  });
});
