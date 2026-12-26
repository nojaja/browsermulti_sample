import { describe, expect, it } from 'vitest';
import type { Vec2 } from '../src/domain/road/centerline';
import { findMergePair } from '../src/domain/road/edgeMerge';
import { createDeckProfile } from '../src/domain/road/network/DeckProfile';
import { edgeSurfaceZ, junctionSurfaceZ } from '../src/domain/road/network/EdgeElevation';
import type { TerrainRef } from '../src/domain/road/network/NetworkTypes';
import { resolveRoadLayout } from '../src/domain/road/roadLayout';
import { buildRoadNetworkGeometry } from '../src/domain/road/roadNetwork';
import type { MapEdge, MapNode } from '../src/domain/schema/mapSchema';
import type { TerrainSurface } from '../src/domain/terrain/terrainSurface';
import { flatMeshPart } from './helpers/meshTerrain';
import { gedge, gnode } from './helpers/roadGraphWorld';

/**
 * 高さを式で決める地形
 * @param height 高さ
 * @returns 地形表面
 */
const surfaceOf = (height: (x: number, y: number) => number): TerrainSurface =>
  ({ heightAt: height, meshHeightAt: height, cliffRamps: [], ...flatMeshPart(-99) }) as unknown as TerrainSurface;

/**
 * 幅 80m の谷と尾根が並び、とがった峰もある地形
 * @param x X
 * @returns 高さ
 */
const hills = (x: number): number => 8 + 6 * Math.sin(x / 25) + Math.max(0, 5 - Math.abs(x - 300) / 4);

const SMOOTH = { elevationMode: 'viaduct', deckProfile: 'smooth' } as const;

/** 西の地上交差点から取付道路で上がり、高架の三叉路で東と南へ分かれる道 */
const NODES: MapNode[] = [
  gnode('ground', 40, 200),
  gnode('top', 200, 200),
  gnode('fork', 400, 200),
  gnode('east', 700, 200),
  gnode('south', 400, 500),
];
/**
 * 高架の縦断の設定だけを変えた道路
 * @param deck 高架の設定
 * @returns エッジ
 */
const edgesOf = (deck: Partial<MapEdge>): MapEdge[] => [
  gedge('ramp', 'ground', 'top', { elevationMode: 'ramp', roadProfile: 'R1_2L' }),
  gedge('west', 'top', 'fork', deck),
  gedge('east', 'fork', 'east', deck),
  gedge('south', 'fork', 'south', deck),
];

/**
 * 地形と道路から、縦断をならす高架の情報を持つ地形の参照を作る
 * @param edges エッジ
 * @param surface 地形表面
 * @returns 地形の参照
 */
const terrainWith = (edges: MapEdge[], surface = surfaceOf(hills)): TerrainRef => ({
  surface,
  deck: createDeckProfile(edges, resolveRoadLayout(NODES, edges), { surface }),
});

/**
 * 高架の中心線を 2m おきにたどった路面の高さ
 * @param terrain 地形
 * @param edge エッジ
 * @returns 位置と高さ
 */
const alongDeck = (terrain: TerrainRef, edge: MapEdge): Array<{ x: number; z: number }> =>
  Array.from({ length: 251 }, (_, i) => 200 + i * 2).map((x) => ({ x, z: edgeSurfaceZ(edge, terrain, [x, 200], 0) }));

/**
 * 隣り合う点の高さの差の最大
 * @param points 位置と高さ
 * @returns 差 [m]
 */
const steepest = (points: Array<{ z: number }>): number =>
  Math.max(...points.slice(1).map((p, i) => Math.abs(p.z - points[i].z)));

describe('高架の縦断をならす', () => {
  const edges = edgesOf(SMOOTH);
  const terrain = terrainWith(edges);

  it('尾根でも地面との間隔を 8m 以上に保ち、坂を緩くする', () => {
    const smooth = alongDeck(terrain, edges[1]);
    const follow = alongDeck(terrain, { ...edges[1], deckProfile: undefined });
    expect(Math.min(...smooth.map(({ x, z }) => z - hills(x)))).toBeGreaterThanOrEqual(8);
    expect(steepest(smooth)).toBeLessThan(steepest(follow) * 0.4);
  });

  it('平らな地面では、指定した高さのまま', () => {
    const flat = terrainWith(
      edges,
      surfaceOf(() => 5),
    );
    expect(edgeSurfaceZ(edges[1], flat, [300, 200], 0)).toBeCloseTo(15, 6);
    expect(edgeSurfaceZ({ ...edges[1], viaductHeightMeters: 20 }, flat, [300, 200], 0)).toBeCloseTo(25, 6);
  });

  it('三叉路の舗装は、つながる高架と同じ高さにする', () => {
    const arms = edges.slice(1);
    for (const p of [
      [400, 200],
      [385, 206],
      [400, 215],
    ] as Vec2[]) {
      for (const arm of arms) {
        expect(junctionSurfaceZ(arms, terrain, p, 0)).toBeCloseTo(edgeSurfaceZ(arm, terrain, p, 0), 6);
      }
    }
  });

  it('取付道路は、地上の端では地面に、高架の端では高架に合わせる', () => {
    const [ramp, deck] = edges;
    expect(edgeSurfaceZ(ramp, terrain, [40, 200], 0, 0, [0, 10])).toBeCloseTo(hills(40), 6);
    expect(edgeSurfaceZ(ramp, terrain, [200, 200], 0, 1, [0, 10])).toBeCloseTo(
      edgeSurfaceZ(deck, terrain, [200, 200], 0),
      6,
    );
  });

  it('指定のない高架・線路・地上の道路には作らない', () => {
    const others = [
      ...edgesOf({ elevationMode: 'viaduct' }),
      gedge('rail', 'east', 'south', { ...SMOOTH, kind: 'rail' }),
      gedge('street', 'ground', 'south', { deckProfile: 'smooth' }),
    ];
    expect(terrainWith(others).deck).toBeUndefined();
    expect(createDeckProfile(edges, resolveRoadLayout(NODES, edges), {})).toBeUndefined();
  });

  it('指定のない高架は、ならす高架が近くにあっても地形に沿う', () => {
    const plain = { ...edges[2], deckProfile: undefined };
    expect(edgeSurfaceZ(plain, terrain, [500, 200], 0)).toBeCloseTo(hills(500) + 10, 6);
  });

  it('路面のメッシュは、坂の交差点から取付道路、三叉路の先まで段差なくつながる', () => {
    const nodes = [...NODES, gnode('up', 40, 60), gnode('down', 40, 340)];
    const all = [...edges, gedge('street1', 'up', 'ground'), gedge('street2', 'ground', 'down')];
    const { layer1RoadVertices: v } = buildRoadNetworkGeometry(nodes, all, undefined, undefined, surfaceOf(hills));
    /** 同じ位置にある頂点の高さの範囲 */
    const range = new Map<string, [number, number]>();
    for (let i = 0; i < v.length; i += 3) {
      const key = `${v[i].toFixed(1)},${v[i + 2].toFixed(1)}`;
      const [lo, hi] = range.get(key) ?? [Infinity, -Infinity];
      range.set(key, [Math.min(lo, v[i + 1]), Math.max(hi, v[i + 1])]);
    }
    expect(range.size).toBeGreaterThan(200);
    expect(Math.max(...[...range.values()].map(([lo, hi]) => hi - lo))).toBeLessThan(0.1);
  });
});

describe('縦断の設定の引き継ぎ', () => {
  it('縦断の設定だけが違う 2 本は、設定が違う線として扱う', () => {
    const line = [gedge('a', 'top', 'fork', SMOOTH), gedge('b', 'fork', 'east', SMOOTH)];
    expect(findMergePair(line, 'fork')?.differs).toBe(false);
    expect(findMergePair([line[0], { ...line[1], deckProfile: undefined }], 'fork')?.differs).toBe(true);
  });
});
