import { describe, expect, it } from 'vitest';
import { placeMergedStationComplexes } from '../../../src/domain/placement/structures/StationComplex';
import type {
  ChunkGridContext,
  EnvOutputAccumulator,
  ProceduralBuildingDescriptor,
  RoadSegmentRef,
} from '../../../src/domain/placement/structures/StructureTypes';
import { type MapEdge, type MapNode, PLACEMENT_BLOCKS_PER_CHUNK as N } from '../../../src/domain/schema/mapSchema';
import type { TerrainSurface } from '../../../src/domain/terrain/terrainSurface';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../../helpers/world/testMapProject';

/** 駅の条件 */
interface StationCase {
  /** 駅のブロック（省略時は (8, 8) から 4×4。中心は (100, 100)） */
  cells?: Array<[number, number]>;
  chunk?: [number, number];
  nodes?: MapNode[];
  edges?: MapEdge[];
  roads?: RoadSegmentRef[];
  surface?: TerrainSurface;
  skipBuildings?: boolean;
  /** 格子の書き換え */
  edit?: (ctx: ChunkGridContext) => void;
}

/** (8, 8) から 4×4 のブロック */
const SQUARE = Array.from({ length: 16 }, (_, i): [number, number] => [8 + (i % 4), 8 + Math.floor(i / 4)]);

/**
 * 駅ビルを置く
 * @param c 条件
 * @returns 駅ビルと格子
 */
function place(c: StationCase): { buildings: ProceduralBuildingDescriptor[]; ctx: ChunkGridContext } {
  const { cells = SQUARE, chunk = [0, 0], nodes = [], edges = [], roads = [], surface, skipBuildings } = c;
  const roles = Array.from({ length: N * N }, () => 'park');
  for (const [bx, by] of cells) roles[by * N + bx] = 'station';
  const ctx = {
    roles,
    occupied: new Uint8Array(N * N),
    steepSlope: new Uint8Array(N * N),
    graphBlocked: new Uint8Array(N * N),
    surfaceKinds: [],
  } as unknown as ChunkGridContext;
  c.edit?.(ctx);
  const out = { includeVisualDetails: false, buildings: [], roadSegments: roads, skipBuildings };
  const project = { ...createTestMapProject({ chunksX: 1, chunksY: 1 }), nodes, edges };
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  placeMergedStationComplexes(project, nodeMap, surface, ctx, ...chunk, out as unknown as EnvOutputAccumulator);
  return { buildings: out.buildings, ctx };
}

/**
 * 東西に通る複線（道床の半幅 3.6m）
 * @param y 線路の位置
 * @param extra 追加の指定
 * @returns ノードとエッジ
 */
function railAlongX(y: number, extra: Partial<MapEdge> = {}): Pick<StationCase, 'nodes' | 'edges'> {
  return {
    nodes: [gnode('A', 0, y), gnode('B', 200, y)],
    edges: [gedge('r', 'A', 'B', { kind: 'rail', roadProfile: 'R1_2L', ...extra })],
  };
}

/**
 * 建物の平面が期待どおりか確かめる
 * @param b 建物
 * @param x 中心 X
 * @param y 中心 Y
 * @param w 幅
 * @param d 奥行
 */
function expectBox(b: ProceduralBuildingDescriptor, x: number, y: number, w: number, d: number): void {
  for (const [actual, expected] of [
    [b.x, x],
    [b.y, y],
    [b.w, w],
    [b.d, d],
  ]) {
    expect(actual).toBeCloseTo(expected, 9);
  }
}

/**
 * 線路の床（厚さ 0.8m）の上面から求めた、線路の高さ
 * @param b 駅ビル
 * @returns 高さ
 */
const railHeightOf = (b: ProceduralBuildingDescriptor): number =>
  (b.layers.find((l) => l.moduleId === 'base_stone')?.zBottom ?? Number.NaN) + 0.8;

describe('線路の通らない駅ビル', () => {
  it('隣り合うブロックを 1 棟にまとめ、両端に 60cm ずつ空ける', () => {
    const cells: Array<[number, number]> = [
      [8, 8],
      [9, 8],
      [3, 5],
    ];
    const { buildings, ctx } = place({ cells, chunk: [1, 2] });
    expect(buildings).toHaveLength(2);
    expect(buildings.map((b) => [b.cx, b.cy, b.bx, b.by])).toEqual([
      [1, 2, 3, 5],
      [1, 2, 8, 8],
    ]);
    expectBox(buildings[0], 235, 455, 8.8, 8.8);
    expectBox(buildings[1], 290, 485, 18.8, 8.8);
    const { x, y, w, d } = buildings[1];
    expect(buildings[1].collisionParts).toEqual([{ x, y, w, d }]);
    expect(buildings[1].layers.some((l) => l.customBox)).toBe(false);
    expect([...ctx.occupied].flatMap((v, i) => (v ? [i] : []))).toEqual([5 * N + 3, 8 * N + 8, 8 * N + 9]);
    expect(ctx.surfaceKinds[8 * N + 9]).toBe('plaza');
  });

  it.each<[string, (ctx: ChunkGridContext) => void]>([
    ['使用済み', (ctx) => ctx.occupied.fill(1)],
    ['急な坂', (ctx) => ctx.steepSlope.fill(1)],
    ['道路の上', (ctx) => ctx.graphBlocked.fill(1)],
  ])('%sのブロックには建てない', (_label, edit) => {
    expect(place({ edit }).buildings).toEqual([]);
  });

  it('建物を作らない指定でも、ブロックは使用済みにする', () => {
    const { buildings, ctx } = place({ skipBuildings: true });
    expect(buildings).toEqual([]);
    expect(ctx.occupied.reduce((a, b) => a + b, 0)).toBe(16);
  });

  it('床は、中心の地面の高さに合わせる', () => {
    /**
     * 東へ 1 割で上る坂
     * @param x X
     * @returns 高さ
     */
    const meshHeightAt = (x: number): number => x * 0.1;
    const [b] = place({ surface: { meshHeightAt } as unknown as TerrainSurface }).buildings;
    expect(b.baseZ).toBeCloseTo(10, 9);
    expect(b.layers[1].zBottom).toBeCloseTo(10, 9);
  });
});

describe('線路をまたぐ駅ビル', () => {
  it('1 階の上から順に、線路の床・側壁・天井・商業階・屋上を積む', () => {
    const [b] = place(railAlongX(100, { elevationMode: 'custom', customHeightMeters: 10 })).buildings;
    expectBox(b, 100, 100, 38.8, 38.8);
    const layers = b.layers.slice(1).map((l) => [l.role, l.moduleId, l.zBottom, l.height, l.insetMeters]);
    const mall = b.layers[7];
    const expected = [
      ['ground', 'ground_shop', 0, 4, 0],
      ['lower', 'lower_sign', 4, 5.2, 0.12],
      ['lower', 'base_stone', 9.2, 0.8, 0.05],
      ['mid', 'mid_office', 10, 5.2, 0],
      ['mid', 'mid_office', 10, 5.2, 0],
      ['lower', 'lower_sign', 15.2, 1.4, 0.05],
      ['mid', 'mid_office', 16.6, mall.repeatY * 3.2, 0.3],
      ['crown', 'crown_parapet', 16.6 + mall.repeatY * 3.2, 1.2, 0.35],
    ];
    expect(layers).toHaveLength(expected.length);
    for (const [i, row] of expected.entries()) {
      expect(layers[i].slice(0, 2)).toEqual(row.slice(0, 2));
      for (const k of [2, 3, 4]) expect(layers[i][k]).toBeCloseTo(row[k] as number, 9);
    }
    expect(b.layers.map((l) => l.repeatY)).toEqual([1, 1, 1, 1, 1, 1, 1, mall.repeatY, 1]);
    // 側壁は、線路の中心から 4.8m（道床 3.6 + 余白 1.2）の所から建物の端 19.4m まで
    for (const [layer, y] of [
      [b.layers[4], 87.9],
      [b.layers[5], 112.1],
    ] as const) {
      expect(layer.customBox).toMatchObject({ x: 100, w: b.w });
      expect(layer.customBox?.y).toBeCloseTo(y, 9);
      expect(layer.customBox?.d).toBeCloseTo(14.6, 9);
    }
  });

  it('商業階は、場所によって 2〜5 階になる', () => {
    const floors = Array.from({ length: 30 }, (_, i) => {
      const cells: Array<[number, number]> = [[i % N, 8 + Math.floor(i / N)]];
      return place({ cells, ...railAlongX(90) }).buildings[0].layers.at(-2)?.repeatY;
    });
    expect([...new Set(floors)].sort()).toEqual([2, 3, 4, 5]);
  });

  it.each<[string, Partial<MapEdge>, number]>([
    ['地上', {}, 8],
    ['高架', { elevationMode: 'viaduct', viaductHeightMeters: 20 }, 20],
    ['高さの指定', { elevationMode: 'custom', customHeightMeters: 5 }, 5],
    ['高さの指定が無い', { elevationMode: 'custom' }, 8],
  ])('線路の高さに合わせて床を置く（%s）', (_label, extra, height) => {
    expect(railHeightOf(place(railAlongX(100, extra)).buildings[0])).toBeCloseTo(height, 9);
  });

  it('1 階と線路の床の間に 10cm を超えるすき間があるときだけ、間の階を足す', () => {
    const counts = [4.8, 5].map(
      (customHeightMeters) =>
        place(railAlongX(100, { elevationMode: 'custom', customHeightMeters })).buildings[0].layers.length,
    );
    expect(counts).toEqual([8, 9]);
  });

  it('建物を線路の中心へ寄せ、狭ければ線路と側壁が入る幅まで広げる', () => {
    expectBox(place(railAlongX(103)).buildings[0], 100, 103, 38.8, 38.8);
    const cells: Array<[number, number]> = [[8, 8]];
    const [narrow] = place({ cells, ...railAlongX(87) }).buildings;
    expectBox(narrow, 85, 87, 8.8, 13.2);
    const nodes = [gnode('A', 83, 0), gnode('B', 83, 200)];
    const [vertical] = place({ cells, ...railAlongX(0), nodes }).buildings;
    expectBox(vertical, 83, 85, 13.2, 8.8);
    expect(vertical.layers[4].customBox?.w).toBeCloseTo(1.8, 9);
  });

  it('道路の歩道にかかるときは、寄せた後の位置で下げる', () => {
    const roads = [{ x0: 0, y0: 75, x1: 200, y1: 75, clearanceHalf: 10 }];
    const [b] = place({ roads, ...railAlongX(100) }).buildings;
    expectBox(b, 100, 101.1, 38.8, 32.2);
  });

  it('ブロックの中心から 9m までの線路だけを見る', () => {
    const cells: Array<[number, number]> = [[8, 8]];
    const [near, far] = [94, 94.1].map((y) => place({ cells, ...railAlongX(y) }).buildings[0]);
    expect(near.y).toBeCloseTo(94, 9);
    expect(far.y).toBeCloseTo(85, 9);
  });

  it('道路や、ノードの無い線路は数えない', () => {
    const { nodes = [], edges = [] } = railAlongX(103);
    const lost = gedge('lost', 'A', 'none', { kind: 'rail' });
    const lost2 = gedge('lost2', 'none', 'B', { kind: 'rail' });
    const road = gedge('road', 'A', 'B');
    expect(place({ nodes, edges: [lost, lost2, road] }).buildings[0].y).toBeCloseTo(100, 9);
    expect(place({ nodes, edges: [lost, lost2, road, ...edges] }).buildings[0].y).toBeCloseTo(103, 9);
  });

  it('線路の通るブロックは、道路などでふさがっていても駅ビルに含める', () => {
    /**
     * すべてのブロックをふさぐ
     * @param ctx 格子
     * @returns ふさいだ格子
     */
    const edit = (ctx: ChunkGridContext): Uint8Array => ctx.graphBlocked.fill(1);
    // 線路 (y = 95) から 9m 以内のブロックは、中心が 95 の 1 列だけ
    const [b, ...rest] = place({ edit, ...railAlongX(95) }).buildings;
    expect(rest).toEqual([]);
    expect([b.bx, b.by]).toEqual([8, 9]);
    expectBox(b, 100, 95, 38.8, 13.2);
  });
});
