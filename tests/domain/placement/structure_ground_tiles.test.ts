import { describe, expect, it } from 'vitest';
import { lerpHex } from '../../../src/domain/math/scalar';
import { isWorldPointBlockedByGraph } from '../../../src/domain/placement/placement';
import { buildGroundCarriagewayMask, overlapsCarriageway } from '../../../src/domain/placement/structures/CarriagewayMask';
import {
  markSpanOccupied,
  placeParkBlock,
  placePlazaSpan,
  placeWaterBlock,
} from '../../../src/domain/placement/structures/OpenBlocks';
import type {
  ChunkGridContext,
  EnvOutputAccumulator,
  GrassClumpPlacement,
  GroundCarriagewayMask,
  ParkPadDescriptor,
  SurfaceKind,
} from '../../../src/domain/placement/structures/StructureTypes';
import {
  pushAdaptiveSurfacePads,
  pushGrassClumpsInRect,
  sampleRectTerrainMinMax,
  smoothGreenColor,
  smoothPlazaColor,
} from '../../../src/domain/placement/structures/SurfacePads';
import { collectDualWaterCells } from '../../../src/domain/placement/structures/WaterCells';
import { type MapEdge, type MapProject, PLACEMENT_BLOCKS_PER_CHUNK as N } from '../../../src/domain/schema/mapSchema';
import type { TerrainSurface } from '../../../src/domain/terrain/terrainSurface';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../../helpers/world/testMapProject';

type Point = [number, number];

/**
 * 高さを式で決める地形
 * @param height 高さ
 * @returns 地形の表面
 */
function surfaceOf(height: (x: number, y: number) => number): TerrainSurface {
  return { heightAt: height, meshHeightAt: height } as unknown as TerrainSurface;
}

/**
 * 南北の道路（x = 50）が通る 1 チャンクのマップ
 * @param extra 道路の指定
 * @returns マップとノード辞書
 */
function roadMap(extra: Partial<MapEdge> = {}) {
  const nodes = [gnode('N', 50, -50), gnode('S', 50, 250)];
  const edges = [gedge('r', 'N', 'S', { roadProfile: 'R1_2L', ...extra })];
  const project = createTestMapProject({ chunksX: 1, chunksY: 1, nodes, edges });
  return { project, nodeMap: new Map(nodes.map((n) => [n.id, n])) };
}

/** 道路の無い 1 チャンクのマップ */
const EMPTY = createTestMapProject({ chunksX: 1, chunksY: 1 });

/**
 * 小数 6 桁に丸める
 * @param v 値
 * @returns 丸めた値
 */
const r6 = (v: number): number => Math.round(v * 1e6) / 1e6 + 0;

/**
 * 車道 1 本だけのマスク
 * @param points 中心線
 * @param halfWidth 半幅
 * @returns マスク
 */
function edgeMask(points: Point[], halfWidth: number): GroundCarriagewayMask {
  const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])];
  const bounds = {
    minX: Math.min(...xs) - halfWidth,
    maxX: Math.max(...xs) + halfWidth,
    minY: Math.min(...ys) - halfWidth,
    maxY: Math.max(...ys) + halfWidth,
  };
  return { edges: [{ points, halfWidth, ...bounds }], junctions: [] };
}

describe('車道と矩形の重なり', () => {
  const straight = edgeMask(
    [
      [0, 5],
      [10, 5],
    ],
    1,
  );
  const square: GroundCarriagewayMask = {
    edges: [],
    junctions: [
      {
        polygon: [
          [0, 0],
          [10, 0],
          [10, 10],
          [0, 10],
        ],
        minX: 0,
        maxX: 10,
        minY: 0,
        maxY: 10,
      },
    ],
  };

  it('車道の外接矩形に触れれば重なり、離れれば重ならない（2m 四方の矩形）', () => {
    const touching: Point[] = [
      [12, 5],
      [-2, 5],
      [5, 7],
      [5, 3],
    ];
    const apart: Point[] = [
      [12.1, 5],
      [-2.1, 5],
      [5, 7.1],
      [5, 2.9],
    ];
    expect(touching.map(([x, y]) => overlapsCarriageway(straight, x, y, 1, 1))).toEqual([true, true, true, true]);
    expect(apart.map(([x, y]) => overlapsCarriageway(straight, x, y, 1, 1))).toEqual([false, false, false, false]);
  });

  it('斜めの車道では、中心線からの距離でも判定する（折れ線はすべての区間を見る）', () => {
    const bent = edgeMask(
      [
        [0, 0],
        [10, 10],
        [20, 10],
      ],
      1,
    );
    const at: Point[] = [
      [6, 4],
      [8, 2],
      [18, 10.5],
      [3, 8],
    ];
    expect(at.map(([x, y]) => overlapsCarriageway(bent, x, y, 0.5, 0.5))).toEqual([true, false, true, false]);
  });

  it('交差点の舗装では、中に収まる・辺に触れる矩形が重なる', () => {
    const inside: Point[] = [
      [5, 5],
      [11, 5],
      [-1, 5],
      [5, 11],
      [5, -1],
    ];
    const outside: Point[] = [
      [11.1, 5],
      [-1.1, 5],
      [5, 11.1],
      [5, -1.1],
    ];
    expect(inside.map(([x, y]) => overlapsCarriageway(square, x, y, 1, 1))).toEqual(inside.map(() => true));
    expect(outside.map(([x, y]) => overlapsCarriageway(square, x, y, 1, 1))).toEqual(outside.map(() => false));
  });

  it('くぼんだ舗装の外側では、角だけが掛かる矩形も重なり、離れた矩形は重ならない', () => {
    const polygon: Point[] = [
      [0, 0],
      [10, 0],
      [10, 2],
      [2, 2],
      [2, 10],
      [0, 10],
    ];
    const mask: GroundCarriagewayMask = {
      edges: [],
      junctions: [{ polygon, minX: 0, maxX: 10, minY: 0, maxY: 10 }],
    };
    expect(overlapsCarriageway(mask, 8, 8, 1, 1)).toBe(false);
    expect(overlapsCarriageway(mask, 2.9, 6, 1, 1)).toBe(true);
    expect(overlapsCarriageway(undefined, 1, 1, 1, 1)).toBe(false);
  });

  it('マスクには地上の道路だけを入れ、線路・高架・地面から離れた道路は除く', () => {
    /**
     * マスクに入る車道の数と範囲
     * @param extra 道路の指定
     * @param ground 地面の高さ（省略時は地形なし）
     * @returns 車道
     */
    const edgesOf = (extra: Partial<MapEdge>, ground?: number) =>
      buildGroundCarriagewayMask(roadMap(extra).project, ground === undefined ? undefined : surfaceOf(() => ground))
        .edges;
    expect(edgesOf({})).toMatchObject([{ halfWidth: 3.25, minX: 46.75, maxX: 53.25, minY: -53.25, maxY: 253.25 }]);
    expect(edgesOf({ kind: 'rail' })).toEqual([]);
    expect(edgesOf({ elevationMode: 'viaduct' })).toEqual([]);
    const custom: Partial<MapEdge> = { elevationMode: 'custom', customHeightMeters: 5 };
    expect([edgesOf(custom, 5).length, edgesOf(custom).length]).toEqual([1, 0]);
  });

  it('交差点は、地上の枝が 1 本でもあれば入れ、高架だけなら除く', () => {
    const nodes = [gnode('C', 100, 100), gnode('E', 200, 100), gnode('S', 100, 200), gnode('W', 0, 100)];
    /**
     * 三差路のマスクの交差点
     * @param modes 枝ごとの標高モード
     * @returns 交差点
     */
    const junctionsOf = (modes: Array<MapEdge['elevationMode']>) => {
      const edges = modes.map((elevationMode, i) => gedge(`e${i}`, 'C', nodes[i + 1].id, { elevationMode }));
      return buildGroundCarriagewayMask({ ...EMPTY, nodes, edges }, undefined).junctions;
    };
    expect(junctionsOf(['viaduct', 'viaduct', 'viaduct'])).toEqual([]);
    const [junction] = junctionsOf(['ground', 'viaduct', 'viaduct']);
    const xs = junction.polygon.map((p) => p[0]);
    expect([junction.minX, junction.maxX]).toEqual([Math.min(...xs), Math.max(...xs)]);
  });
});

describe('地面のタイル', () => {
  /**
   * 中心 (5, 5) の 10m 四方のタイルを敷く
   * @param surface 地形
   * @param mask 車道
   * @returns タイル
   */
  function padsOf(surface?: TerrainSurface, mask?: GroundCarriagewayMask): ParkPadDescriptor[] {
    const out: ParkPadDescriptor[] = [];
    pushAdaptiveSurfacePads(surface, out, 5, 5, 10, 10, 0.12, 0xabcdef, mask);
    return out;
  }

  it('矩形の中心と四隅から、最も低い所と高い所を求める', () => {
    const slope = surfaceOf((x, y) => x + y * 10);
    expect(sampleRectTerrainMinMax(slope, 10, 20, 4, 2)).toEqual({ minZ: 198, maxZ: 222, centerZ: 210 });
    const peak = surfaceOf((x) => (x === 10 ? 9 : 0));
    expect(sampleRectTerrainMinMax(peak, 10, 20, 4, 2)).toEqual({ minZ: 0, maxZ: 9, centerZ: 9 });
    expect(sampleRectTerrainMinMax(undefined, 10, 20, 4, 2)).toEqual({ minZ: 0, maxZ: 0, centerZ: 0 });
  });

  it('地形が無いか、四隅の差が 5cm 以下なら 1 枚で敷く', () => {
    const flat = { x: 5, y: 5, w: 10, d: 10, colorHex: 0xabcdef };
    expect(padsOf()).toEqual([{ ...flat, z: 0.12, zNW: 0.12, zNE: 0.12, zSW: 0.12, zSE: 0.12 }]);
    expect(padsOf(surfaceOf((x) => x * 0.0049))).toHaveLength(1);
    expect(padsOf(surfaceOf((x) => x * 0.0051))).toHaveLength(16);
  });

  it('坂では 2.5m 四方に分け、1 枚ごとに四隅の高さを地形へ合わせる', () => {
    const pads = padsOf(surfaceOf((x, y) => x + y * 10));
    expect(pads).toHaveLength(16);
    expect(pads.map((p) => [p.x, p.y]).slice(0, 5)).toEqual([
      [1.25, 1.25],
      [3.75, 1.25],
      [6.25, 1.25],
      [8.75, 1.25],
      [1.25, 3.75],
    ]);
    const { z, zNW, zNE, zSW, zSE, ...rest } = pads[5];
    expect(rest).toEqual({ x: 3.75, y: 3.75, w: 2.5, d: 2.5, colorHex: 0xabcdef });
    expect([z, zNW, zNE, zSW, zSE].map((v) => r6(v ?? Number.NaN))).toEqual([41.37, 27.62, 30.12, 52.62, 55.12]);
  });

  it('車道に掛かるタイルは 2m 四方に分け、車道と重なる分を除く', () => {
    const road = edgeMask(
      [
        [0, -20],
        [0, 20],
      ],
      1,
    );
    const pads = padsOf(undefined, road);
    expect(pads).toHaveLength(20);
    expect(new Set(pads.map((p) => p.x))).toEqual(new Set([3, 5, 7, 9]));
    expect(pads[0]).toMatchObject({ y: 1, w: 2, d: 2, z: 0.12 });
  });

  it('色は、2 色の間を位置と種で滑らかに行き来する', () => {
    const quarter = Math.PI / 2;
    expect(smoothGreenColor(quarter / 0.03, 0, 0)).toBe(0x4d7c0f);
    expect(smoothGreenColor(-quarter / 0.03, 0, 0)).toBe(0x3f6212);
    expect(smoothGreenColor(quarter / 0.03, Math.PI / 0.03, 0)).toBe(0x3f6212);
    expect(smoothPlazaColor(quarter / 0.04, 0, 0)).toBe(0xe2e8f0);
    expect(smoothPlazaColor(quarter / 0.04, Math.PI / 0.04, 0)).toBe(0xcbd5e1);
    // 種 1 と、それぞれの周期（17・13、11・7）だけ進めた種は、位置を 1 ラジアンずらした色になる
    for (const seed of [1, 1 + 17 * 13]) {
      expect(smoothGreenColor((quarter - 1) / 0.03, 1 / 0.03, seed)).toBe(0x4d7c0f);
    }
    for (const seed of [1, 1 + 11 * 7]) {
      expect(smoothPlazaColor((quarter - 1) / 0.04, -1 / 0.04, seed)).toBe(0xe2e8f0);
    }
  });
});

describe('地面のタイルの中間の値', () => {
  it('色は 2 色の間を波の高さに応じて混ぜる', () => {
    // sin 30° = 0.5 → 割合 0.75、cos 60° を掛けると 0.625
    const [x, y] = [Math.PI / 6, Math.PI / 3];
    expect(smoothGreenColor(x / 0.03, 0, 0)).toBe(lerpHex(0x3f6212, 0x4d7c0f, 0.75));
    expect(smoothPlazaColor(x / 0.04, y / 0.04, 0)).toBe(lerpHex(0xcbd5e1, 0xe2e8f0, 0.625));
  });

  it('横に離れた車道のせいで、掛かっていないタイルを分けない', () => {
    const [minX, maxX, minY, maxY] = [14, 20, -20, 30];
    const polygon: Point[] = [
      [minX, minY],
      [maxX, minY],
      [maxX, maxY],
      [minX, maxY],
    ];
    const mask: GroundCarriagewayMask = { edges: [], junctions: [{ polygon, minX, maxX, minY, maxY }] };
    const out: ParkPadDescriptor[] = [];
    pushAdaptiveSurfacePads(undefined, out, 5, 5, 10, 10, 0.12, 0xabcdef, mask);
    expect(out.map((p) => [p.w, p.d])).toEqual([[10, 10]]);
  });
});

describe('公園の草', () => {
  /**
   * 中心 (50, 100) の 40m × 20m に草を 200 か所試す
   * @param project マップ
   * @param surface 地形
   * @returns 草
   */
  function grassOf(project: MapProject, surface?: TerrainSurface): GrassClumpPlacement[] {
    const out: GrassClumpPlacement[] = [];
    const nodeMap = new Map(project.nodes.map((n) => [n.id, n]));
    pushGrassClumpsInRect(project, nodeMap, out, surface, 50, 100, 40, 20, 200, 7);
    return out;
  }

  it('範囲の縁から 40cm 内側までに、向きと大きさを散らして置く', () => {
    const grass = grassOf(EMPTY);
    expect(grass).toHaveLength(200);
    /**
     * 値の最小と最大
     * @param f 値
     * @returns [最小, 最大]
     */
    const range = (f: (g: GrassClumpPlacement) => number): Point => [
      Math.min(...grass.map(f)),
      Math.max(...grass.map(f)),
    ];
    const ranges: Array<[Point, number, number]> = [
      [range((g) => g.x), 30.4, 69.6],
      [range((g) => g.y), 90.4, 109.6],
      [range((g) => g.scale), 0.8, 1.6],
      [range((g) => g.scaleY), 0.4, 2.4],
      [range((g) => g.rotationRad), 0, Math.PI * 2],
    ];
    for (const [[min, max], low, high] of ranges) {
      const slack = (high - low) * 0.05;
      expect(min).toBeGreaterThanOrEqual(low);
      expect(min).toBeLessThan(low + slack);
      expect(max).toBeLessThanOrEqual(high);
      expect(max).toBeGreaterThan(high - slack);
    }
    expect(new Set(grass.map((g) => g.z))).toEqual(new Set([0]));
  });

  it('道路・歩道の外縁から 90cm 以内のものだけを除き、地形の高さに置く', () => {
    const { project, nodeMap } = roadMap();
    const expected = grassOf(EMPTY).filter((g) => {
      const hit = isWorldPointBlockedByGraph(project, nodeMap, g.x, g.y);
      return !hit.blocked && hit.minRoadDist >= hit.minClearance + 0.9;
    });
    expect(expected.length).toBeGreaterThan(20);
    expect(expected.length).toBeLessThan(180);
    expect(grassOf(project)).toEqual(expected);
    for (const g of grassOf(
      EMPTY,
      surfaceOf((x, y) => x + y),
    ))
      expect(g.z).toBe(g.x + g.y);
  });
});

describe('公園・広場・水域のブロック', () => {
  /**
   * 空の格子と出力先
   * @param includeVisualDetails 見た目の要素を作るか
   * @returns 格子と出力先
   */
  function world(includeVisualDetails = true): { ctx: ChunkGridContext; out: EnvOutputAccumulator } {
    const ctx = { occupied: new Uint8Array(N * N), surfaceKinds: [] } as unknown as ChunkGridContext;
    const lists = { parkPads: [], plazaPads: [], waterPads: [], grassClumps: [], parkTrees: [] };
    return { ctx, out: { includeVisualDetails, ...lists } as unknown as EnvOutputAccumulator };
  }

  /**
   * 使用済みのブロック
   * @param ctx 格子
   * @returns [列, 行, 種別]
   */
  const used = (ctx: ChunkGridContext) =>
    [...ctx.occupied.entries()]
      .filter(([, v]) => v === 1)
      .map(([i]) => [i % N, Math.floor(i / N), ctx.surfaceKinds[i]]);

  it('広場は、またがるブロックをまとめて 1 枚で敷く', () => {
    const { ctx, out } = world();
    placePlazaSpan(EMPTY, undefined, 1, 2, 3, 4, [2, 3], out);
    expect(out.plazaPads).toMatchObject([{ x: 240, y: 455, w: 20, d: 30, z: 0.12 }]);
    expect(out.plazaPads[0].colorHex).toBe(smoothPlazaColor(240, 455, 42));
    markSpanOccupied(ctx, 3, 4, [2, 3], 'plaza');
    expect(used(ctx)).toEqual([4, 5, 6].flatMap((y) => [3, 4].map((x) => [x, y, 'plaza'])));
    const hidden = world(false);
    placePlazaSpan(EMPTY, undefined, 1, 2, 3, 4, [2, 3], hidden.out);
    expect(hidden.out.plazaPads).toEqual([]);
  });

  it('水域は、地形の 2cm 上に水面を張る', () => {
    const { ctx, out } = world();
    placeWaterBlock(
      surfaceOf(() => 3),
      ctx,
      1,
      2,
      3,
      4,
      out,
    );
    expect(out.waterPads).toMatchObject([{ x: 235, y: 445, w: 10, d: 10, z: 3.02, colorHex: 0x0284c7 }]);
    expect(used(ctx)).toEqual([[3, 4, 'water']]);
  });

  it('公園は地面・草・木を置き、見た目が不要なら種別だけを記録する', () => {
    const { ctx, out } = world();
    const surface = surfaceOf(() => 3);
    placeParkBlock(EMPTY, new Map(), surface, ctx, 1, 2, 3, 4, 14, out);
    expect(out.parkPads).toMatchObject([{ x: 235, y: 445, w: 10, d: 10, z: 3.12 }]);
    expect(out.parkPads[0].colorHex).toBe(smoothGreenColor(235, 445, 42));
    expect(out.grassClumps).toHaveLength(19);
    for (const g of out.grassClumps) {
      expect(Math.max(Math.abs(g.x - 235), Math.abs(g.y - 445))).toBeLessThanOrEqual(4.4);
      expect(g.z).toBe(3);
    }
    const hidden = world(false);
    placeParkBlock(EMPTY, new Map(), surface, hidden.ctx, 1, 2, 3, 4, 14, hidden.out);
    expect([used(ctx), used(hidden.ctx)]).toEqual([[[3, 4, 'park']], [[3, 4, 'park']]]);
    expect([hidden.out.parkPads, hidden.out.grassClumps, hidden.out.parkTrees]).toEqual([[], [], []]);
  });

  it('森にする公園では、マップ全体のタイルで森かを判定し、草の代わりに樹冠を置く', () => {
    // マップ全体で (23, 44) のタイルと、その四方だけを公園にする
    const parks = ['23,44', '22,44', '24,44', '23,43', '23,45'];
    const base = createTestMapProject({ chunksX: 3, chunksY: 3 });
    const forest: MapProject = {
      ...base,
      spec: { ...base.spec, forestParks: true },
      tileRoles: Object.fromEntries(parks.map((key) => [key, 'park'])),
    };
    const [inside, outside] = [world(), world()];
    placeParkBlock(forest, new Map(), undefined, inside.ctx, 1, 2, 3, 4, 14, inside.out);
    expect(inside.out.forestCrowns?.length).toBeGreaterThan(0);
    expect(inside.out.grassClumps).toEqual([]);
    placeParkBlock(forest, new Map(), undefined, outside.ctx, 0, 0, 3, 4, 14, outside.out);
    expect(outside.out.forestCrowns).toBeUndefined();
    expect(outside.out.grassClumps).toHaveLength(19);
  });

  it('公園の草は、ブロックの列と行から決めたシードで散らす', () => {
    const { ctx, out } = world();
    placeParkBlock(EMPTY, new Map(), undefined, ctx, 0, 0, 3, 4, 14, out);
    const expected: GrassClumpPlacement[] = [];
    // マップのシード 42 + 3 列目 × 17 + 4 行目 × 31
    pushGrassClumpsInRect(EMPTY, new Map(), expected, undefined, 35, 45, 9.6, 9.6, 19, 42 + 51 + 124);
    expect(out.grassClumps).toEqual(expected);
  });

  it('隣り合う公園の草は、同じ並びにならない', () => {
    const { ctx, out } = world();
    for (const [bx, by] of [
      [3, 4],
      [4, 4],
      [3, 5],
    ]) {
      placeParkBlock(EMPTY, new Map(), undefined, ctx, 0, 0, bx, by, 0, out);
    }
    const local = out.grassClumps.map((g) => `${r6(g.x % 10)},${r6(g.y % 10)}`);
    expect([local.length, new Set(local).size]).toEqual([54, 54]);
  });

  it('木は公園の地面の上に立て、幹を道路・歩道の外縁から 1.5m 以上離す', () => {
    const { project, nodeMap } = roadMap();
    const [free, near] = [world(), world()];
    const surface = surfaceOf(() => 3);
    for (let i = 0; i < N * N; i++) {
      const at = [0, 0, i % N, Math.floor(i / N), 0] as const;
      placeParkBlock(EMPTY, new Map(), surface, free.ctx, ...at, free.out);
      placeParkBlock(project, nodeMap, surface, near.ctx, ...at, near.out);
    }
    for (const t of free.out.parkTrees) expect(t.z).toBe(3.12);
    /**
     * 幹を置いてよい点か
     * @param t 木
     * @param t.x X
     * @param t.y Y
     * @returns 置いてよければ true
     */
    const isClear = (t: { x: number; y: number }): boolean => {
      const hit = isWorldPointBlockedByGraph(project, nodeMap, t.x, t.y);
      return !hit.blocked && hit.minRoadDist >= hit.minClearance + 1.5;
    };
    expect(near.out.parkTrees.filter((t) => !isClear(t))).toEqual([]);
    const kept = free.out.parkTrees.filter(isClear);
    expect(kept.length).toBeLessThan(free.out.parkTrees.length);
    expect(near.out.parkTrees).toEqual(expect.arrayContaining(kept));
  });
});

describe('水域の表示格子', () => {
  /**
   * 種別の格子から表示格子を作る
   * @param rows 行ごとの種別（w = 水、p = 公園、ほかは広場）
   * @param surface 地形
   * @returns セル
   */
  function cellsOf(rows: string[], surface?: TerrainSurface) {
    const kinds: Record<string, SurfaceKind> = { w: 'water', p: 'park' };
    const grid = rows.map((row) => [...row].map((c) => kinds[c] ?? 'plaza'));
    return collectDualWaterCells(EMPTY, surface, grid);
  }

  it('水のブロック 1 つを、四隅の 4 セルに分ける', () => {
    const cells = cellsOf(
      ['...', '.w.', '...'],
      surfaceOf((x) => x),
    );
    expect(cells.map((c) => [c.cx, c.cy, c.mask])).toEqual([
      [10, 10, 8],
      [20, 10, 4],
      [10, 20, 2],
      [20, 20, 1],
    ]);
    expect(cells[0]).toEqual({
      cx: 10,
      cy: 10,
      size: 10,
      mask: 8,
      mode: 'plaza_wall',
      zLand: 10.12,
      zWater: 10.02,
      zCorners: [5, 15, 5, 15],
      landColorHex: smoothPlazaColor(5, 5, 42),
    });
    // 南東のセルは北西の隅が水なので、北東の隅の色で塗る
    expect(cells[3].landColorHex).toBe(smoothPlazaColor(25, 15, 42));
  });

  it('四隅の高さは、北西・北東・南西・南東の順に地形から取る', () => {
    const cells = cellsOf(
      ['...', '.w.', '...'],
      surfaceOf((x, y) => x + y * 10),
    );
    expect(cells[0].zCorners).toEqual([55, 65, 155, 165]);
  });

  it('公園に接する岸は曲線にし、最初の陸の隅の色で塗る', () => {
    const [cell] = cellsOf(['wp', '..']).filter((c) => c.cx === 10 && c.cy === 10);
    expect(cell).toMatchObject({ mask: 1, mode: 'park_curve', landColorHex: smoothGreenColor(15, 5, 42) });
  });

  it('マップの外は端のブロックが続くとみなし、全面の水は緑地の色を持つ', () => {
    const cells = cellsOf(['ww', 'ww']);
    expect(cells.map((c) => [c.cx, c.cy, c.mask])).toEqual(
      [0, 10, 20].flatMap((cy) => [0, 10, 20].map((cx) => [cx, cy, 15])),
    );
    expect(cells[5]).toMatchObject({
      landColorHex: smoothGreenColor(20, 10, 42),
      zWater: 0.02,
      zCorners: [0, 0, 0, 0],
    });
    expect(collectDualWaterCells(EMPTY, undefined, null)).toEqual([]);
    expect(cellsOf(['p.', '..'])).toEqual([]);
  });
});
