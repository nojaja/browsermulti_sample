import { describe, expect, it } from 'vitest';
import type { Vec2 } from '../../../src/domain/road/centerline';
import { findMergePair } from '../../../src/domain/road/edgeMerge';
import { createDeckProfile } from '../../../src/domain/road/network/DeckProfile';
import { edgeSurfaceZ, junctionSurfaceZ } from '../../../src/domain/road/network/EdgeElevation';
import type { TerrainRef } from '../../../src/domain/road/network/NetworkTypes';
import { ROAD_WIDTH_METERS } from '../../../src/domain/road/profiles';
import { resolveRoadLayout } from '../../../src/domain/road/roadLayout';
import { buildRoadNetworkGeometry } from '../../../src/domain/road/roadNetwork';
import type { MapEdge, MapNode } from '../../../src/domain/schema/mapSchema';
import type { TerrainSurface } from '../../../src/domain/terrain/terrainSurface';
import { flatMeshPart } from '../../helpers/rendering/meshTerrain';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';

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

describe('ならした地面の高さ', () => {
  /**
   * 東西の高架の地面（中心線から離れるほど高い）を作る
   * @param relief X 方向の谷と尾根の大きさ（0 なら無い）
   * @returns 位置 → 高さ
   */
  const valleyOf =
    (relief: number) =>
    (x: number, y: number): number =>
      relief * hills(x) + 0.2 * Math.abs(y - 200);

  /**
   * 仕様どおりに、点をすべて調べて求めた高さ（6m 以下で等分した点、片側 60m の範囲、周り 15m の混ぜ合わせ）
   * @param points 点の X と横断面の最も高い地面
   * @returns 位置 → 高さ
   */
  function reference(points: Array<{ x: number; ground: number }>): (p: Vec2) => number {
    /**
     * 重みつきの平均
     * @param x 起点の X
     * @param values 点ごとの値
     * @returns 平均
     */
    const average = (x: number, values: number[]): number => {
      const weights = points.map((q) => (Math.abs(q.x - x) <= 60 ? 1 - Math.abs(q.x - x) / 66 : 0));
      return weights.reduce((s, w, i) => s + w * values[i], 0) / weights.reduce((s, w) => s + w, 0);
    };
    const grounds = points.map((q) => q.ground);
    const crests = points.map((q) => Math.max(...points.filter((r) => Math.abs(r.x - q.x) <= 60).map((r) => r.ground)));
    const heights = points.map((q) => Math.max(average(q.x, grounds), average(q.x, crests) - 1.5));
    return (p) => {
      const distances = points.map((q) => Math.hypot(q.x - p[0], 200 - p[1]));
      const radius = Math.min(...distances) + 15;
      const weights = distances.map((d) => (d < radius ? (1 - (d / radius) ** 2) ** 2 : 0));
      return weights.reduce((s, w, i) => s + w * heights[i], 0) / weights.reduce((s, w) => s + w, 0);
    };
  }

  it.each([
    ['R1_2L', 'R4_6L_MED', 1],
    ['R4_6L_MED', 'R1_2L', 1],
    ['R1_2L', 'R4_6L_MED', 0],
    ['R4_6L_MED', 'R1_2L', 0],
  ] as const)(
    '幅の違う高架 %s と %s がつながる所も含め、素朴に求めた高さと一致する（起伏 %s）',
    (first, second, relief) => {
      const valley = valleyOf(relief);
      const nodes = [gnode('a', 0, 200), gnode('b', 290, 200), gnode('c', 580, 200)];
      const edges = [
        gedge('ab', 'a', 'b', { ...SMOOTH, roadProfile: first }),
        gedge('bc', 'b', 'c', { ...SMOOTH, roadProfile: second }),
      ];
      const layout = resolveRoadLayout(nodes, edges);
      const deck = createDeckProfile(edges, layout, { surface: surfaceOf(valley) })!;
      const halves = [first, second].map((profile) => ROAD_WIDTH_METERS[profile] / 2);
      const points = Array.from({ length: 99 }, (_, i) => {
        // 290m を 6m 以下に等分する（49 等分）
        const x = (i * 290) / 49;
        // つなぎ目の点は、広い方の横断面で決まる
        const half = i === 49 ? Math.max(...halves) : halves[i < 49 ? 0 : 1];
        return { x, ground: valley(x, 200 + half) };
      });
      const expected = reference(points);
      for (const y of [200, 203, 176, 230, 250, 275, 120, 700]) {
        for (let x = -30; x <= 640; x += 13) {
          expect(deck.groundAt([x, y])).toBeCloseTo(expected([x, y]), 6);
        }
      }
    },
  );

  it.each([1, -1])('斜めの高架は、進む向きに直角の両端で最も高い地面に合わせる（高い側 %s）', (side) => {
    // 向き (0.6, 0.8) の高架。片側だけが、中心線からの距離に応じて高くなる
    const edges = [gedge('d', 'p', 'q', { ...SMOOTH, roadProfile: 'R2_4L' })];
    const layout = resolveRoadLayout([gnode('p', 100, 100), gnode('q', 280, 340)], edges);
    /**
     * 高架の片側だけが高い地面
     * @param x X
     * @param y Y
     * @returns 高さ
     */
    const bank = (x: number, y: number): number => Math.max(0, side * (0.6 * (y - 100) - 0.8 * (x - 100))) * 0.1;
    const deck = createDeckProfile(edges, layout, { surface: surfaceOf(bank) })!;
    for (const t of [0, 50, 150, 300]) {
      expect(deck.groundAt([100 + 0.6 * t, 100 + 0.8 * t])).toBeCloseTo(ROAD_WIDTH_METERS.R2_4L * 0.05, 6);
    }
  });

  it('座標の原点をまたぐ高架でも、離れた場所へ平行移動した高架と同じ高さになる', () => {
    /**
     * 原点を通る斜めの高架を、ずらして作る
     * @param shift ずらす量 [m]
     * @returns ずらす前の位置 → 高さ
     */
    const heightsOf = (shift: number): ((x: number, y: number) => number) => {
      const edges = [gedge('d', 'p', 'q', SMOOTH)];
      const at = shift + 0.01;
      const layout = resolveRoadLayout([gnode('p', at - 150, at - 200), gnode('q', at + 150, at + 200)], edges);
      const deck = createDeckProfile(edges, layout, { surface: surfaceOf((x) => hills(x - shift)) })!;
      return (x, y) => deck.groundAt([x + shift, y + shift]);
    };
    const [here, there] = [heightsOf(0), heightsOf(1020)];
    for (const [x, y] of [
      [0.02, 0.03],
      [0.03, -0.02],
      [-0.02, 0.03],
      [-6, -8],
      [6, 8],
      [39, 41],
    ]) {
      expect(here(x, y)).toBeCloseTo(there(x, y), 6);
    }
  });
});

describe('縦断の設定の引き継ぎ', () => {
  it('縦断の設定だけが違う 2 本は、設定が違う線として扱う', () => {
    const line = [gedge('a', 'top', 'fork', SMOOTH), gedge('b', 'fork', 'east', SMOOTH)];
    expect(findMergePair(line, 'fork')?.differs).toBe(false);
    expect(findMergePair([line[0], { ...line[1], deckProfile: undefined }], 'fork')?.differs).toBe(true);
  });
});
