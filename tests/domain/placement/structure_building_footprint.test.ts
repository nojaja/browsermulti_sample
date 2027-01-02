import { describe, expect, it } from 'vitest';
import { createBuildingsForSpan, tryMergeSpan } from '../../../src/domain/placement/structures/BuildingFootprint';
import { standardDesign } from '../../../src/domain/placement/structures/buildings/standardDesigns';
import { hashInt } from '../../../src/domain/placement/structures/StructureCatalog';
import type {
  BuildingKind,
  ChunkGridContext,
  GrassClumpPlacement,
  ProceduralBuildingDescriptor,
  RoadSegmentRef,
  ZoneRole,
} from '../../../src/domain/placement/structures/StructureTypes';
import { PLACEMENT_BLOCKS_PER_CHUNK as N } from '../../../src/domain/schema/mapSchema';
import type { TerrainSurface } from '../../../src/domain/terrain/terrainSurface';
import { createTestMapProject } from '../../helpers/world/testMapProject';

type Span = [number, number];

/**
 * 空いているブロックだけのチャンクで、隣のブロックとの結合を試す
 * @param role 用途
 * @param hash ハッシュ
 * @param room 使える大きさ（左上のブロックから。外側は別の用途にする）
 * @param edit 格子の書き換え
 * @returns 結合した大きさ
 */
function mergeIn(role: ZoneRole, hash: number, room: Span, edit?: (ctx: ChunkGridContext) => void): Span {
  const [bx, by] = [4, 6];
  /**
   * 使える範囲のブロックか
   * @param i ブロックの番号
   * @returns 範囲内なら true
   */
  const inside = (i: number): boolean => {
    const [dx, dy] = [(i % N) - bx, Math.floor(i / N) - by];
    return dx >= 0 && dy >= 0 && dx < room[0] && dy < room[1];
  };
  const ctx = {
    blocked: new Uint8Array(N * N),
    occupied: new Uint8Array(N * N),
    roles: Array.from({ length: N * N }, (_, i): ZoneRole => (inside(i) ? role : 'park')),
    zoneIds: Array.from({ length: N * N }, () => 'z'),
    mergeDensities: [],
  } as unknown as ChunkGridContext;
  edit?.(ctx);
  return tryMergeSpan(ctx, bx, by, role, hash);
}

describe('隣のブロックとの結合', () => {
  it.each<[ZoneRole, number, Span, Span]>([
    ['office', 4, [3, 3], [3, 3]],
    ['office', 4, [3, 2], [3, 2]],
    ['office', 4, [2, 3], [2, 3]],
    ['office', 4, [2, 2], [2, 2]],
    ['office', 4, [3, 1], [3, 1]],
    ['office', 4, [1, 3], [1, 3]],
    ['office', 4, [2, 1], [2, 1]],
    ['office', 4, [1, 2], [1, 2]],
    ['office', 4, [1, 1], [1, 1]],
    ['office', 2, [3, 3], [3, 2]],
    ['office', 2, [2, 3], [2, 3]],
    ['office', 2, [3, 1], [2, 1]],
    ['office', 3, [3, 3], [2, 2]],
    ['commercial', 3, [3, 3], [3, 2]],
    ['commercial', 4, [3, 3], [2, 2]],
    ['commercial', 5, [3, 3], [2, 1]],
    ['commercial', 5, [1, 3], [1, 2]],
    ['industrial', 5, [3, 3], [2, 1]],
    ['station', 5, [3, 3], [2, 1]],
    ['residential', 3, [3, 3], [1, 1]],
  ])('%s（ハッシュ %i）で空きが %j なら %j にする', (role, hash, room, expected) => {
    expect(mergeIn(role, hash, room)).toEqual(expected);
  });

  it.each<[string, (ctx: ChunkGridContext, i: number) => void]>([
    ['建てられない', (ctx, i) => (ctx.blocked[i] = 1)],
    ['使用済みの', (ctx, i) => (ctx.occupied[i] = 1)],
    ['別の区画の', (ctx, i) => (ctx.zoneIds[i] = 'other')],
  ])('%sブロックとは結合しない', (_label, mark) => {
    // 右下 (5, 7) が使えなければ 2×2 にできない
    expect(mergeIn('office', 3, [2, 2], (ctx) => mark(ctx, 7 * N + 5))).toEqual([2, 1]);
  });

  it('チャンクの端を越えて結合しない', () => {
    const cells = N * N;
    const ctx = {
      blocked: new Uint8Array(cells),
      occupied: new Uint8Array(cells),
      roles: Array.from({ length: cells }, () => 'office'),
      zoneIds: Array.from({ length: cells }, () => 'z'),
      mergeDensities: [],
    } as unknown as ChunkGridContext;
    expect(tryMergeSpan(ctx, N - 1, 0, 'office', 4)).toEqual([1, 3]);
    expect(tryMergeSpan(ctx, 0, N - 1, 'office', 4)).toEqual([3, 1]);
    expect(tryMergeSpan(ctx, N - 3, N - 3, 'office', 4)).toEqual([3, 3]);
  });
});

/** 建物の条件 */
interface BuildCase {
  span?: Span;
  kind?: BuildingKind;
  hash?: number;
  roads?: RoadSegmentRef[];
  facing?: number;
  surface?: TerrainSurface;
  grass?: GrassClumpPlacement[];
}

/**
 * チャンク (1, 2) のブロック (3, 4) から建物を作る（1×1 の中心は (235, 445)、2×2 の中心は (240, 450)）
 * @param c 条件
 * @returns 建物
 */
function build(c: BuildCase): ProceduralBuildingDescriptor | null {
  const { span = [1, 1], kind = 'office_building', hash = 0, roads = [], facing = 0, surface, grass } = c;
  const project = { ...createTestMapProject({ chunksX: 1, chunksY: 1 }), nodes: [], edges: [] };
  const at = { cx: 1, cy: 2, bx: 3, by: 4, span, heightMultiplier: 1, facingRad: facing };
  const site = { project, nodeMap: new Map(), surface, ...at, hash, roadSegments: roads, grassOut: grass };
  return createBuildingsForSpan(site, standardDesign(kind))[0] ?? null;
}

/**
 * 南東から北西へ伸びる、x + y が一定の道路
 * @param sum x + y
 * @param clearanceHalf 道路の中心から建物までの離れ
 * @returns 道路
 */
function diagonal(sum: number, clearanceHalf?: number): RoadSegmentRef {
  return { x0: 340, y0: sum - 340, x1: 140, y1: sum - 140, clearanceHalf };
}

/** 平面の形を決めるハッシュの 1 段（6 ビット目から） */
const SHAPE = 64;

describe('建物の大きさと平面の形', () => {
  it.each<[BuildingKind, Span, number, object]>([
    ['office_building', [1, 1], 2 * SHAPE, { x: 235, y: 445, w: 8, d: 8, footprintShape: 'box' }],
    ['commercial_building', [3, 2], 0, { x: 245, y: 450, w: 28, d: 18, footprintShape: 'tetromino_l' }],
    ['office_building', [2, 1], SHAPE, { x: 240, y: 445, w: 18, d: 8, footprintShape: 'rounded_barrel' }],
    ['warehouse', [2, 2], 0, { x: 240, y: 450, w: 18, d: 18, footprintShape: 'box' }],
    ['apartment_building', [1, 1], 0, { x: 235, y: 445, w: 8, d: 5.8, footprintShape: 'box' }],
  ])('%s（%j、ハッシュ %i）', (kind, span, hash, expected) => {
    const b = build({ kind, span, hash });
    expect(b).toMatchObject({ ...expected, kind, cx: 1, cy: 2, bx: 3, by: 4, facingRad: 0, baseZ: 0 });
    expect(b).not.toHaveProperty('footprintPolygon');
    expect(b).not.toHaveProperty('projectingSigns');
  });

  it('2×2 以上のビルは、ハッシュで L・T・Z・樽形・箱形に分ける', () => {
    const shapes = Array.from({ length: 10 }, (_, i) => build({ span: [2, 2], hash: i * SHAPE })?.footprintShape);
    const [l, t, z, barrel] = ['tetromino_l', 'tetromino_t', 'tetromino_z', 'rounded_barrel'];
    expect(shapes).toEqual([l, l, t, t, z, barrel, barrel, 'box', 'box', 'box']);
  });

  it('当たり判定は、平面の形に合わせた長方形に分ける', () => {
    /**
     * 当たり判定の長方形
     * @param pick 形の番号
     * @returns [x, y, 幅, 奥行]
     */
    const parts = (pick: number) =>
      build({ span: [2, 2], hash: pick * SHAPE })?.collisionParts?.map((p) => [p.x, p.y, p.w, p.d]);
    expect(parts(0)).toEqual([
      [235.5, 450, 9, 18],
      [244.5, 454.5, 9, 9],
    ]);
    expect(parts(2)).toEqual([
      [240, 445.5, 18, 9],
      [240, 454.5, 9, 9],
    ]);
    expect(parts(4)).toEqual([
      [235.5, 445.5, 9, 9],
      [244.5, 454.5, 9, 9],
      [240, 450, 9, 9],
    ]);
    expect(parts(5)).toEqual([[240, 450, 18, 18]]);
  });

  it('戸建ては、位置と大きさをハッシュで少しずつ変える', () => {
    const kind = 'detached_house';
    const [a, b] = [512, 2391].map((hash) => build({ kind, hash }));
    for (const [house, x, y, w, d] of [
      [a, 235.6, 444.4, 5.6, 5.6],
      [b, 234.4, 445.6, 6, 6.8],
    ] as const) {
      expect(house?.x).toBeCloseTo(x, 9);
      expect(house?.y).toBeCloseTo(y, 9);
      expect(house?.w).toBeCloseTo(w, 9);
      expect(house?.d).toBeCloseTo(d, 9);
    }
  });

  it('戸建ての敷地だけに、ブロックの内側へ草を植える', () => {
    const grass: GrassClumpPlacement[] = [];
    build({ kind: 'detached_house', hash: 512, grass });
    expect(grass).toHaveLength(8 + (512 % 7));
    const seed = createTestMapProject({ chunksX: 1, chunksY: 1 }).spec.seed + 3 * 13 + 4 * 37;
    const [hx, hy] = [hashInt(0, 235, 445, seed + 11), hashInt(0, 445, 235, seed + 29)];
    expect(grass[0].x).toBeCloseTo(235 + ((hx % 1000) / 1000 - 0.5) * 8.6, 9);
    expect(grass[0].y).toBeCloseTo(445 + ((hy % 1000) / 1000 - 0.5) * 8.6, 9);
    const none: GrassClumpPlacement[] = [];
    build({ kind: 'warehouse', hash: 512, grass: none });
    expect(none).toEqual([]);
  });
});

describe('建物の屋根・色・階', () => {
  it('壁と屋根の色、屋根の形と高さをハッシュで選ぶ', () => {
    const flat = { roofShape: 'flat_parapet', roofHeight: 0.4 };
    expect(build({ hash: 128 })).toMatchObject({ ...flat, colorHex: 0xa8b0ba, roofColorHex: 0x64748b });
    expect(build({ hash: 600 })).toMatchObject({
      roofShape: 'stepped_crown',
      roofHeight: 2.2,
      colorHex: 0xe6e8eb,
      roofColorHex: 0x475569,
    });
    // 樽形のビル（63 % 5 = 3、屋根の抽選は 7 だが、箱形でなければ必ず平らにする）
    expect(build({ hash: 63 + 10 * SHAPE })).toMatchObject({ ...flat, footprintShape: 'rounded_barrel' });
  });

  it('高さの無い階は作らず、基礎は敷地の最も低い所の 2m 下から立てる', () => {
    /**
     * 東へ 1 割で上る坂
     * @param x X
     * @returns 高さ
     */
    const meshHeightAt = (x: number) => x * 0.1;
    const surface = { meshHeightAt } as unknown as TerrainSurface;
    const b = build({ hash: 128, surface });
    expect(b?.baseZ).toBeCloseTo(23.5, 9);
    expect(b?.layers[0].zBottom).toBeCloseTo(21.1, 9);
    expect(build({ kind: 'detached_house', hash: 1 })?.layers.map((l) => l.role)).toEqual(['base', 'ground']);
    expect(build({ kind: 'detached_house', hash: 2 })?.layers.map((l) => l.role)).toEqual(['base', 'ground', 'mid']);
  });
});

describe('道路のそばの建物', () => {
  it('箱形のビルは斜めの道路に面した角を落とし、屋根を平らにする', () => {
    const roads = [diagonal(700)];
    const box = build({ hash: 600, roads });
    expect(box).toMatchObject({ x: 235, y: 445, w: 8, d: 8, footprintShape: 'box', roofShape: 'flat_parapet' });
    expect(box?.footprintPolygon).toHaveLength(5);
    for (const other of [build({ hash: 0, roads }), build({ kind: 'detached_house', roads })]) {
      expect(other).not.toBeNull();
      expect(other).not.toHaveProperty('footprintPolygon');
    }
  });

  it('下げても道路に近い角は切り取り、残った形を箱形の建物として扱う', () => {
    const b = build({ span: [2, 2], hash: 0, roads: [diagonal(714, 10)] });
    expect(b).toMatchObject({ x: 236.5, y: 450, w: 11, d: 18, footprintShape: 'box' });
    expect(b?.footprintPolygon).toHaveLength(5);
    expect(b?.collisionParts).toEqual([{ x: 236.5, y: 450, w: 11, d: 18 }]);
  });

  it.each<[string, BuildCase, boolean]>([
    ['元の 35% 以上残る', { span: [2, 2], roads: [diagonal(714, 23.5)] }, true],
    ['元の 35% も残らない', { span: [2, 2], roads: [diagonal(714, 24)] }, false],
    ['24 平方メートル以上残る', { roads: [diagonal(692, 8)] }, true],
    ['24 平方メートルも残らない', { roads: [diagonal(692, 10)] }, false],
    ['幅が 4m も残らない', { span: [1, 2], roads: [{ x0: 240, y0: 0, x1: 240, y1: 900, clearanceHalf: 6 }] }, false],
    ['奥行が 4m も残らない', { span: [2, 1], roads: [{ x0: 0, y0: 450, x1: 900, y1: 450, clearanceHalf: 6 }] }, false],
    ['道路の真上', { roads: [{ x0: 235, y0: 0, x1: 235, y1: 900, clearanceHalf: 6 }] }, false],
  ])('切り取った敷地が狭すぎれば建てない（%s）', (_label, c, built) => {
    expect(build(c) !== null).toBe(built);
  });

  it('袖看板は、入り組んだ形のビルでは道路に近い壁に、箱形では正面に付ける', () => {
    const c: BuildCase = { span: [2, 2], facing: Math.PI, roads: [{ x0: 260, y0: 0, x1: 260, y1: 900 }] };
    const [l, box] = [0, 7 * SHAPE].map((hash) => build({ ...c, hash })?.projectingSigns?.[0]);
    expect(l?.x).toBeCloseTo(249 - 0.12 + 0.32, 9);
    expect(l?.y).toBeCloseTo(453, 9);
    expect(box?.x).toBeCloseTo(231 + 0.12 - 0.32, 9);
  });
});
