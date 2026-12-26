import { describe, expect, it } from 'vitest';
import { buildProjectTerrainSurface } from '../src/domain/road/roadCorridor';
import { buildRoadNetworkGeometry } from '../src/domain/road/roadNetwork';
import type { TerrainSurface } from '../src/domain/terrain/terrainSurface';
import { STEEP_HILL, STEEP_ROADS } from './helpers/steepRoads';

/** 三角形の頂点 [x, 高さ, y] × 3 */
type Tri = number[];

/**
 * 頂点列を三角形ごとに分ける
 * @param v 頂点列
 * @returns 三角形
 */
function trianglesOf(v: Float32Array): Tri[] {
  return Array.from({ length: v.length / 9 }, (_, i) => [...v.subarray(i * 9, i * 9 + 9)]);
}

/**
 * 三角形を 0.5m 格子で調べ、下地（面の高さ − 層の厚み）より地形が高い量の最大を返す
 * @param t 三角形
 * @param offset 層の厚み [m]
 * @param surface 地形
 * @returns 突き抜けた高さ [m]
 */
function pokeThrough(t: Tri, offset: number, surface: TerrainSurface): number {
  const [ax, az, ay, bx, bz, by, cx, cz, cy] = t;
  const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
  if (Math.abs(area) < 1e-6) return 0;
  let worst = 0;
  for (let x = Math.ceil(Math.min(ax, bx, cx) * 2) / 2; x <= Math.max(ax, bx, cx); x += 0.5) {
    for (let y = Math.ceil(Math.min(ay, by, cy) * 2) / 2; y <= Math.max(ay, by, cy); y += 0.5) {
      const u = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / area;
      const w = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / area;
      if (u < 0 || w < 0 || u + w > 1) continue;
      worst = Math.max(worst, surface.meshHeightAt(x, y) + offset - (az + u * (bz - az) + w * (cz - az)));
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
    const pokes = [
      ...trianglesOf(mesh.layer1RoadVertices).map((t) => pokeThrough(t, 0.05, surface)),
      ...trianglesOf(mesh.layer1SidewalkVertices).map((t) => pokeThrough(t, 0.12, surface)),
    ];
    expect(Math.max(...pokes)).toBeLessThan(0.02);
    expect(seamStep(mesh.layer1RoadVertices)).toBeLessThan(0.02);
    expect(seamStep(mesh.layer1SidewalkVertices)).toBeLessThan(0.02);
  });
});
