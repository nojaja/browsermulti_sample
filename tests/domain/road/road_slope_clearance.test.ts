import { describe, expect, it } from 'vitest';
import { type GroundFootprint, getRoadFootprint } from '../../../src/domain/road/groundFootprint';
import { buildProjectTerrainSurface } from '../../../src/domain/road/roadCorridor';
import { buildRoadNetworkGeometry } from '../../../src/domain/road/roadNetwork';
import type { MapProject } from '../../../src/domain/schema/mapSchema';
import { buildTerrainChunkMeshVertices } from '../../../src/domain/terrain/terrain';
import { STEEP_HILL, STEEP_ROADS } from '../../helpers/map/steepRoads';

/** 三角形の中で調べる点の、3 頂点の重み */
const WEIGHTS = [
  [1 / 3, 1 / 3, 1 / 3],
  [0.8, 0.1, 0.1],
  [0.1, 0.8, 0.1],
  [0.1, 0.1, 0.8],
];

/**
 * 切り下げた地形メッシュが、道路・歩道・斜面の面より上に出ている高さの最大を、三角形の中ほどの点で調べる
 * @param land 地形メッシュ
 * @param footprint 道路が覆う範囲
 * @returns 突き抜けた高さ [m]
 */
function pokeThrough(land: Float32Array, footprint: GroundFootprint): number {
  let worst = 0;
  for (let i = 0; i < land.length; i += 9) {
    const t = land.subarray(i, i + 9);
    // 切り分けでできる、面積の無い三角形は描かれない
    if (Math.abs((t[3] - t[0]) * (t[8] - t[2]) - (t[6] - t[0]) * (t[5] - t[2])) < 0.002) continue;
    for (const [a, b, c] of WEIGHTS) {
      const [x, z, y] = [0, 1, 2].map((k) => t[k] * a + t[k + 3] * b + t[k + 6] * c);
      worst = Math.max(worst, z - (footprint.heightAt(x, y) ?? Infinity));
    }
  }
  return worst;
}

/**
 * 同じ位置（10cm 単位）にある頂点どうしの、高さの差の最大
 * @param v 頂点列
 * @returns 段差 [m]
 */
function seamStep(v: Float32Array): number {
  const ranges = new Map<string, [number, number]>();
  for (let i = 0; i < v.length; i += 3) {
    const key = `${v[i].toFixed(1)},${v[i + 2].toFixed(1)}`;
    const [lo, hi] = ranges.get(key) ?? [Infinity, -Infinity];
    ranges.set(key, [Math.min(lo, v[i + 1]), Math.max(hi, v[i + 1])]);
  }
  return Math.max(...[...ranges.values()].map(([lo, hi]) => hi - lo));
}

describe('斜面の道路の破綻', () => {
  it.each(STEEP_ROADS)('%s: 車道・歩道を地形が突き抜けず、交差点との継ぎ目に段差が無い', (_name, nodes, edges) => {
    const surface = buildProjectTerrainSurface({ terrainCells: STEEP_HILL, nodes, edges, spec: { chunksX: 2 } });
    const mesh = buildRoadNetworkGeometry(nodes, edges, STEEP_HILL, 2, surface);
    const project = { terrainCells: STEEP_HILL, nodes, edges, spec: { chunksX: 2 } } as unknown as MapProject;
    const footprint = getRoadFootprint(mesh);
    /**
     * 全チャンクの地形メッシュを調べる
     * @param cover 地形を切り下げる範囲（省略時は切り下げない）
     * @returns 突き抜けた高さの最大 [m]
     */
    const worstPoke = (cover?: GroundFootprint): number =>
      Math.max(
        ...[0, 1, 2, 3].map((k) =>
          pokeThrough(buildTerrainChunkMeshVertices(project, k % 2, k >> 1, surface, cover), footprint),
        ),
      );
    expect(worstPoke()).toBeGreaterThan(1);
    expect(worstPoke(footprint)).toBeLessThan(0.005);
    expect(seamStep(mesh.layer1RoadVertices)).toBeLessThan(0.02);
    expect(seamStep(mesh.layer1SidewalkVertices)).toBeLessThan(0.02);
  });
});
