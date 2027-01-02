import { describe, expect, it } from 'vitest';
import { buildProjectTerrainSurface } from '../../../src/domain/road/roadCorridor';
import { buildRoadNetworkGeometry } from '../../../src/domain/road/roadNetwork';
import { getProjectWalkSurface } from '../../../src/domain/road/walkSurface';
import type { MapEdge } from '../../../src/domain/schema/mapSchema';
import { splitRoadTrianglesByElevation } from '../../../src/map/scene/ChunkMeshes';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { STEEP_HILL, STEEP_ROADS } from '../../helpers/map/steepRoads';

/** 描画で高架とみなす地面からの高さ [m] */
const ELEVATED_MIN = 2;

/**
 * 急斜面の道路の路面と接地面を作る
 * @param nodes ノード
 * @param edges エッジ
 * @returns 地形・路面・接地面
 */
function steepRoad(nodes: (typeof STEEP_ROADS)[number][1], edges: MapEdge[]) {
  const project = { terrainCells: STEEP_HILL, nodes, edges, spec: { chunksX: 2 } };
  const terrain = buildProjectTerrainSurface(project);
  const mesh = buildRoadNetworkGeometry(nodes, edges, STEEP_HILL, 2, terrain);
  return { terrain, mesh, walk: getProjectWalkSurface(project) };
}

/**
 * 三角形ごとの中心
 * @param v 頂点列
 * @returns 中心の [x, 高さ, y]
 */
function centersOf(v: Float32Array): Array<[number, number, number]> {
  return Array.from({ length: v.length / 9 }, (_, i) => {
    const at = v.subarray(i * 9, i * 9 + 9);
    return [(at[0] + at[3] + at[6]) / 3, (at[1] + at[4] + at[7]) / 3, (at[2] + at[5] + at[8]) / 3];
  });
}

describe('急斜面で地形から高く離れた地上の道路', () => {
  it.each(STEEP_ROADS)('%s: 路面のどこでも、今の高さを渡さなくても路面に立つ', (_name, nodes, edges) => {
    const { mesh, walk } = steepRoad(nodes, edges);
    for (const [x, z, y] of centersOf(mesh.layer1RoadVertices)) {
      expect(walk.heightAt(x, y)).toBeGreaterThanOrEqual(z - 0.01);
      // 坂の下側にいる車体の、上り側の角を調べるとき
      expect(walk.heightAtForZ?.(x, y, z - 4)).toBeGreaterThanOrEqual(z - 0.01);
    }
  });

  it('試した道路には、地形から高架とみなす高さより離れた路面がある', () => {
    const lifts = STEEP_ROADS.flatMap(([, nodes, edges]) => {
      const { terrain, mesh } = steepRoad(nodes, edges);
      const v = mesh.layer1SidewalkVertices;
      return Array.from({ length: v.length / 3 }, (_, i) => {
        const [x, z, y] = v.subarray(i * 3, i * 3 + 3);
        return z - terrain.meshHeightAt(x, y);
      });
    });
    expect(Math.max(...lifts)).toBeGreaterThan(ELEVATED_MIN);
  });

  it.each(STEEP_ROADS)('%s: 透かしと高架の影の対象にしない', (_name, nodes, edges) => {
    const { terrain, mesh } = steepRoad(nodes, edges);
    for (const [verts, onGround] of [
      [mesh.layer1RoadVertices, mesh.layer1RoadOnGround],
      [mesh.layer1SidewalkVertices, mesh.layer1SidewalkOnGround],
    ] as const) {
      const split = splitRoadTrianglesByElevation(verts, terrain.meshHeightAt.bind(terrain), ELEVATED_MIN, onGround);
      expect(split.elevated).toHaveLength(0);
      expect(split.ground).toEqual(verts);
    }
  });

  it('高架は、これまでどおり高さで見分けて下を通れる', () => {
    const nodes = [gnode('W', 60, 180), gnode('E', 340, 190)];
    const { terrain, mesh, walk } = steepRoad(nodes, [gedge('v', 'W', 'E', { elevationMode: 'viaduct' })]);
    const split = splitRoadTrianglesByElevation(
      mesh.layer1RoadVertices,
      terrain.meshHeightAt.bind(terrain),
      ELEVATED_MIN,
      mesh.layer1RoadOnGround,
    );
    expect(split.ground).toHaveLength(0);
    const [x, , y] = centersOf(mesh.layer1RoadVertices)[10];
    expect(walk.heightAt(x, y)).toBeNull();
  });
});
