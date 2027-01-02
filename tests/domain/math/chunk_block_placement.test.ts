import { describe, expect, it, vi } from 'vitest';
import { selectBlueprintRendezvous } from '../../../src/domain/math/prng';
import {
  type BlockPlacementResult,
  blockCenter,
  findTopPriorityArea,
  isWorldPointBlockedByGraph,
  placeChunkBlocks,
  snapAngleTo90Deg,
} from '../../../src/domain/placement/placement';
import { getProjectTerrainSurface } from '../../../src/domain/road/roadCorridor';
import type { BlueprintSlot, MapEdge, MapNode, MapProject, ZoningArea } from '../../../src/domain/schema/mapSchema';
import { createTestMapProject } from '../../helpers/world/testMapProject';

const UP = Math.PI / 2;
const SHOP: BlueprintSlot = { assetId: 'shop', weight: 1, span: [1, 1], alignToRoad: true };
const OFFICE: BlueprintSlot = { assetId: 'office', weight: 1, span: [1, 1], alignToRoad: false };
const HUT: BlueprintSlot = { assetId: 'hut', weight: 1, span: [1, 1], alignToRoad: true, isFallback: true };

/**
 * 2 点を結ぶ道路を作る
 * @param id 道路の ID
 * @param a 始点
 * @param b 終点
 * @param extra 上書きする項目
 * @returns ノードと道路
 */
function roadOf(
  id: string,
  a: [number, number],
  b: [number, number],
  extra: Partial<MapEdge> = {},
): { nodes: MapNode[]; edges: MapEdge[] } {
  return {
    nodes: [
      { id: `${id}-a`, x: a[0], y: a[1], z: 0 },
      { id: `${id}-b`, x: b[0], y: b[1], z: 0 },
    ],
    edges: [
      {
        id,
        kind: 'road',
        from: `${id}-a`,
        to: `${id}-b`,
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: 'R1_2L',
        medianStyle: 'planted_trees',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
        ...extra,
      },
    ],
  };
}

/**
 * ある地点の道路による占有を調べる
 * @param project マップ
 * @param x 位置 X
 * @param y 位置 Y
 * @returns 占有の有無、距離、占有半幅、法線
 */
function blockedAt(project: MapProject, x: number, y: number): ReturnType<typeof isWorldPointBlockedByGraph> {
  return isWorldPointBlockedByGraph(project, new Map(project.nodes.map((n) => [n.id, n])), x, y);
}

/**
 * 配置結果のマスを「列,行」の文字列にする
 * @param placed 配置結果
 * @returns マス
 */
function cellsOf(placed: BlockPlacementResult[]): string[] {
  return placed.map((p) => `${p.bx},${p.by}`);
}

/**
 * 四角い範囲のゾーニング領域を作る
 * @param id 領域の ID
 * @param priority 優先度
 * @param range [左, 上, 右, 下]
 * @param extra 上書きする項目
 * @returns ゾーニング領域
 */
function areaOf(
  id: string,
  priority: number,
  range: [number, number, number, number],
  extra: Partial<ZoningArea> = {},
): ZoningArea {
  const [x0, y0, x1, y1] = range;
  return {
    id,
    priority,
    biome: 'test_biome',
    archetype: 'commercial',
    heightMultiplier: 1,
    density: 1,
    seed: 0,
    polygon: [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    ...extra,
  };
}

describe('道路による占有', () => {
  it('道路の種類ごとの半幅より近い地点を占有とし、最寄りの道路の向きを返す', () => {
    const halves: Array<[MapEdge['roadProfile'], number]> = [
      ['R1_1L', 7],
      ['R1_2L', 8.5],
      ['R2_4L', 12],
      ['R3_4L_MED', 14],
      ['R4_6L_MED', 17.5],
    ];
    for (const [roadProfile, half] of halves) {
      const project = createTestMapProject(roadOf('r', [0, 100], [200, 100], { roadProfile }));
      expect(blockedAt(project, 50, 100 - half)).toMatchObject({
        blocked: false,
        minRoadDist: half,
        minClearance: half,
        bestNormal: { nx: 0, ny: -1 },
      });
      expect(blockedAt(project, 50, 100 + half - 0.1).blocked).toBe(true);
    }
  });

  it('道路が無い、または端のノードが無いときは占有しない', () => {
    const none = { blocked: false, minRoadDist: Infinity, minClearance: 0, bestNormal: { nx: 0, ny: 1 } };
    expect(blockedAt(createTestMapProject(), 50, 50)).toEqual(none);
    const road = roadOf('r', [0, 100], [200, 100]);
    const project = createTestMapProject(road);
    for (const keep of road.nodes) {
      expect(isWorldPointBlockedByGraph(project, new Map([[keep.id, keep]]), 50, 100)).toEqual(none);
    }
  });

  it('道路の上では、向きを +Y とする', () => {
    const project = createTestMapProject(roadOf('r', [0, 100], [200, 100]));
    expect(blockedAt(project, 50, 100)).toMatchObject({ blocked: true, minRoadDist: 0, bestNormal: { nx: 0, ny: 1 } });
  });

  it('複数の道路では最も近いものを返し、遠くても幅の広い道路の占有は残す', () => {
    const wide = roadOf('wide', [0, 100], [200, 100], { roadProfile: 'R4_6L_MED' });
    const thin = roadOf('thin', [0, 127], [200, 127], { roadProfile: 'R1_1L' });
    const sources = [
      [wide, thin],
      [thin, wide],
    ];
    for (const [first, second] of sources) {
      const project = createTestMapProject({
        nodes: [...first.nodes, ...second.nodes],
        edges: [...first.edges, ...second.edges],
      });
      const hit = blockedAt(project, 50, 117);
      expect(hit).toMatchObject({ blocked: true, minRoadDist: 10, minClearance: 7, bestNormal: { nx: 0, ny: -1 } });
    }
  });

  it('地面より 2m 以上低い道路は、上に建物を置けるので占有しない', () => {
    const at = vi.fn((customHeightMeters: number | undefined, groundZ: number): boolean => {
      const extra = { elevationMode: 'custom' as const, customHeightMeters };
      const configureCell = vi.fn(() => ({ z: groundZ, slopeEast: true, slopeSouth: true }));
      return blockedAt(createTestMapProject({ ...roadOf('r', [0, 100], [200, 100], extra), configureCell }), 50, 100)
        .blocked;
    });
    expect(at(-2, 0)).toBe(false);
    expect(at(-1.9, 0)).toBe(true);
    expect(at(3, 5)).toBe(false);
    expect(at(undefined, 0)).toBe(true);
    expect(at(undefined, 5)).toBe(false);
    const flat = createTestMapProject(roadOf('r', [0, 100], [200, 100], { customHeightMeters: -9 }));
    expect(blockedAt(flat, 50, 100).blocked).toBe(true);
    const noTerrain = createTestMapProject(
      roadOf('r', [0, 100], [200, 100], { elevationMode: 'custom', customHeightMeters: -2 }),
    );
    expect(blockedAt({ ...noTerrain, terrainCells: [] }, 50, 100).blocked).toBe(false);
  });
});

describe('向き・位置・領域の決め方', () => {
  it('建物の正面は、道路のある側へ 90 度単位で向ける', () => {
    expect(snapAngleTo90Deg(0, -1)).toBeCloseTo(UP, 9);
    expect(snapAngleTo90Deg(0, 1)).toBeCloseTo(-UP, 9);
    expect(snapAngleTo90Deg(-1, 0)).toBeCloseTo(0, 9);
    expect(Math.abs(snapAngleTo90Deg(1, 0))).toBeCloseTo(Math.PI, 9);
    expect(snapAngleTo90Deg(-0.9, -0.4)).toBeCloseTo(0, 9);
  });

  it('マスの中心は、200m のチャンクの中を 10m ごとに進む', () => {
    expect(blockCenter(0, 0, 0, 0)).toEqual([5, 5]);
    expect(blockCenter(1, 2, 3, 4)).toEqual([235, 445]);
  });

  it('重なった領域では優先度の高い方、同じなら ID の小さい方を選ぶ', () => {
    const a = areaOf('a', 1, [0, 0, 100, 100]);
    const b = areaOf('b', 1, [0, 0, 100, 100]);
    const top = areaOf('z', 2, [50, 0, 100, 100]);
    expect(findTopPriorityArea([a, b, top], 20, 20)).toBe(a);
    expect(findTopPriorityArea([b, a], 20, 20)).toBe(a);
    expect(findTopPriorityArea([a, b, top], 70, 20)).toBe(top);
    expect(findTopPriorityArea([top, a], 70, 20)).toBe(top);
    expect(findTopPriorityArea([a], 150, 20)).toBeUndefined();
  });
});

describe('チャンクへの建物の割り付け', () => {
  it('道路の上を避け、道路沿いの行から順に、道路へ向けて置く', () => {
    const project = createTestMapProject(roadOf('r', [0, 100], [200, 100]));
    const placed = placeChunkBlocks(project, 0, 0, [SHOP]);
    // 道路の中心は y=100。9・10 行目は占有、8・11 行目だけが道路沿い（23.5m 未満）
    const rows = [...new Set(placed.map((p) => p.by))];
    expect(rows).toEqual([8, 11, 0, 1, 2, 3, 4, 5, 6, 7, 12, 13, 14, 15, 16, 17, 18, 19]);
    expect(placed).toHaveLength(360);
    expect(placed.slice(0, 3)).toEqual(
      [0, 1, 2].map((bx) => ({ bx, by: 8, assetId: 'shop', rotationRad: expect.closeTo(UP, 9), isFallback: false })),
    );
    expect(placed.find((p) => p.by === 11)?.rotationRad).toBeCloseTo(-UP, 9);
    expect(placeChunkBlocks(project, 0, 0, [OFFICE]).every((p) => p.rotationRad === 0)).toBe(true);
  });

  it('大きい建物は空いている範囲だけに置き、残りを 1 マスの予備の建物で埋める', () => {
    const big: BlueprintSlot = { ...SHOP, assetId: 'big', span: [3, 2] };
    const wideHut: BlueprintSlot = { ...HUT, assetId: 'wide-hut', span: [2, 1] };
    const tallHut: BlueprintSlot = { ...HUT, assetId: 'tall-hut', span: [1, 2] };
    const placed = placeChunkBlocks(createTestMapProject(), 0, 0, [big, HUT, wideHut, tallHut]);
    const bigs = placed.filter((p) => !p.isFallback);
    const huts = placed.filter((p) => p.isFallback);
    // 幅 3 は 6 列、残る 18・19 列目が予備
    expect([...new Set(bigs.map((p) => p.bx))]).toEqual([0, 3, 6, 9, 12, 15]);
    expect([...new Set(bigs.map((p) => p.by))]).toEqual([0, 2, 4, 6, 8, 10, 12, 14, 16, 18]);
    expect(bigs).toHaveLength(60);
    expect(huts).toHaveLength(40);
    expect(huts.every((p) => p.bx >= 18 && p.assetId === 'hut' && p.rotationRad === 0)).toBe(true);
    const tall = placeChunkBlocks(createTestMapProject(), 0, 0, [{ ...big, span: [2, 3] }]);
    expect(Math.max(...tall.map((p) => p.by))).toBe(15);
    expect(tall).toHaveLength(60);
  });

  it('公園・広場・水面と、役割の無いマスには置かない（役割はマップ全体の番号で引く）', () => {
    const tileRoles = {
      '20,40': 'commercial',
      '21,40': 'park',
      '22,40': 'plaza',
      '23,40': 'water',
      '24,40': 'commercial',
      '25,40': 'commercial',
      '24,41': 'residential',
    };
    const project = createTestMapProject({ tileRoles });
    expect(cellsOf(placeChunkBlocks(project, 1, 2, [SHOP]))).toEqual(['0,0', '4,0', '5,0', '4,1']);
    expect(placeChunkBlocks(project, 0, 0, [SHOP])).toEqual([]);
    const pair: BlueprintSlot = { ...SHOP, assetId: 'pair', span: [2, 1] };
    const placed = placeChunkBlocks(project, 1, 2, [pair, HUT]);
    expect(placed.map((p) => `${p.assetId}:${p.bx},${p.by}`)).toEqual(['pair:4,0', 'hut:0,0', 'hut:4,1']);
  });

  it('急な斜面には予備の建物だけを置く', () => {
    const configureCell = vi.fn((gx: number) => ({ z: gx >= 4 ? 20 : 0, slopeEast: true, slopeSouth: true }));
    const project = createTestMapProject({ configureCell });
    const surface = getProjectTerrainSurface(project);
    const placed = placeChunkBlocks(project, 0, 0, [SHOP, HUT]);
    expect(placed).toHaveLength(400);
    const steep = placed.filter((p) => surface.evaluate(...blockCenter(0, 0, p.bx, p.by)).slopeRadians > 0.45);
    expect(steep.length).toBeGreaterThan(0);
    expect(steep.every((p) => p.isFallback)).toBe(true);
    expect(placed.filter((p) => p.isFallback)).toHaveLength(steep.length);
  });

  it('領域で固定した建物を優先し、候補に無い名前なら通常どおり選ぶ', () => {
    const project = createTestMapProject({ seed: 42 });
    const pool = [SHOP, OFFICE];
    const fixed = areaOf('f', 1, [0, 0, 100, 200], { fixedBlueprintId: 'office', seed: 7 });
    const placed = placeChunkBlocks({ ...project, zoningAreas: [fixed] }, 0, 0, pool);
    expect(placed.filter((p) => p.bx < 10).every((p) => p.assetId === 'office')).toBe(true);
    const expected = vi.fn(
      (seed: number, p: BlockPlacementResult): string =>
        selectBlueprintRendezvous(pool, ...blockCenter(0, 0, p.bx, p.by), seed).assetId,
    );
    const outside = placed.filter((p) => p.bx >= 10);
    expect(outside.map((p) => p.assetId)).toEqual(outside.map((p) => expected(42, p)));
    expect(new Set(outside.map((p) => p.assetId)).size).toBe(2);
    // 領域の中では、マップと領域のシードを組み合わせて選ぶ
    const unknown = { ...fixed, fixedBlueprintId: 'missing' };
    const inside = placeChunkBlocks({ ...project, zoningAreas: [unknown] }, 0, 0, pool).filter((p) => p.bx < 10);
    expect(inside.map((p) => p.assetId)).toEqual(inside.map((p) => expected(42 ^ 7, p)));
  });

  it('主な建物の候補が無ければ予備だけで埋め、候補が空ならエラーにする', () => {
    const placed = placeChunkBlocks(createTestMapProject(), 0, 0, [HUT]);
    expect(placed).toHaveLength(400);
    expect(placed.every((p) => p.isFallback)).toBe(true);
    expect(() => placeChunkBlocks(createTestMapProject(), 0, 0, [])).toThrow('blueprintPool must not be empty');
  });
});
