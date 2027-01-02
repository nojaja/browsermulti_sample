import { describe, expect, it } from 'vitest';
import { signedArea } from '../../../src/domain/math/bounds';
import type { TerrainCell } from '../../../src/domain/schema/mapSchema';
import { buildTerrainChunkMeshVertices, evaluateTerrainElevation } from '../../../src/domain/terrain/terrain';
import { clipHalfPlane, drapeTriangle, type Vec2 } from '../../../src/domain/terrain/terrainDrape';
import { buildTerrainSurface, type TerrainSurface } from '../../../src/domain/terrain/terrainSurface';
import { createTestMapProject } from '../../helpers/world/testMapProject';

/** 1 チャンク（25m のセルが 8 × 8）のセルの数 */
const CELLS = 64;

/**
 * 1 チャンクのマップ
 * @param cells 高さ・境界を変えるセル（'列,行' → 上書き）
 * @returns マップ
 */
const mapOf = (cells: Record<string, Partial<TerrainCell>>) =>
  createTestMapProject({
    chunksX: 1,
    chunksY: 1,
    /**
     * 既定は標高 0 で、東・南が坂
     * @param gx 列
     * @param gy 行
     * @returns セル
     */
    configureCell: (gx, gy) => ({ z: 0, slopeEast: true, slopeSouth: true, ...cells[`${gx},${gy}`] }),
  });

/**
 * 三角形ごとに 'x,高さ,y' を並べた文にする
 * @param v 頂点（x, 高さ, y）の並び
 * @returns 三角形の一覧
 */
function triangles(v: ArrayLike<number>): string[] {
  const points = Array.from({ length: v.length / 3 }, (_, i) =>
    [0, 1, 2].map((k) => Number(v[i * 3 + k].toFixed(3)) + 0).join(','),
  );
  return Array.from({ length: points.length / 3 }, (_, i) => points.slice(i * 3, i * 3 + 3).join(' '));
}

/**
 * 上から見た面積の合計
 * @param v 頂点（x, 高さ, y）の並び
 * @returns 面積
 */
function planArea(v: readonly number[]): number {
  let sum = 0;
  for (let i = 0; i < v.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map((k): Vec2 => [v[i + k], v[i + k + 2]]);
    sum += Math.abs(signedArea([a, b, c]));
  }
  return sum;
}

describe('地形のチャンクの形', () => {
  /** どの向きにも坂を作らない、周りと切り離したセル */
  const ALONE = { slopeEast: false, slopeSouth: false, slopeWest: false, slopeNorth: false };

  it('地形の指定が無ければ、標高 0 の平らな面を張る', () => {
    const bare = { ...mapOf({}), terrainCells: [] };
    const v = buildTerrainChunkMeshVertices(bare, 0, 0);
    expect(v).toHaveLength(CELLS * 2 * 9);
    expect(triangles(v).slice(0, 2)).toEqual(['0,0,0 25,0,0 25,0,25', '0,0,0 25,0,25 0,0,25']);
    expect(Math.max(...v)).toBe(200);
    // 2 列 3 行のマップの右下のチャンク
    const wide = { ...createTestMapProject({ chunksX: 2, chunksY: 3 }), terrainCells: [] };
    const corner = triangles(buildTerrainChunkMeshVertices(wide, 1, 2));
    expect([corner.length, corner[0], corner[corner.length - 1]]).toEqual([
      CELLS * 2,
      '200,0,400 225,0,400 225,0,425',
      '375,0,575 400,0,600 375,0,600',
    ]);
  });

  it('マップの外のチャンクは空になる', () => {
    expect(buildTerrainChunkMeshVertices(mapOf({}), 1, 0)).toHaveLength(0);
    expect(buildTerrainChunkMeshVertices(mapOf({}), 0, 1)).toHaveLength(0);
  });

  it.each([
    ['高い台', { '2,3': { z: 6, ...ALONE } }],
    ['低いくぼみ', { '2,3': { z: -6, ...ALONE } }],
    ['段差 5cm の台', { '2,3': { z: 0.05, ...ALONE } }],
    ['マップの右下の端の台', { '7,7': { z: 6, ...ALONE } }],
    ['東だけが崖の丘', { '2,3': { z: 4, slopeEast: false } }],
    ['坂の横に接する、西側だけ段差のある崖', { '2,3': { z: 0, ...ALONE }, '2,4': { z: 6 } }],
    ['坂の横に接する、北側だけ段差のある崖', { '3,2': { z: 0, ...ALONE }, '4,2': { z: 6 } }],
    ['南だけが崖の丘', { '2,3': { z: 4, slopeSouth: false } }],
  ] as Array<[string, Record<string, Partial<TerrainCell>>]>)('%s の面と崖の法面', (_name, cells) => {
    const all = triangles(buildTerrainChunkMeshVertices(mapOf(cells), 0, 0));
    const flat = new Set(triangles(buildTerrainChunkMeshVertices(mapOf({}), 0, 0)));
    expect(all.filter((t) => !flat.has(t))).toMatchSnapshot();
  });
});

describe('崖をまたぐ箇所のまとめ方', () => {
  /**
   * マップ全体を覆う道路帯での、崖のスロープ化の記録
   * @param cells 高さ・境界を変えるセル
   * @returns [向き, 列, 行, 中点の X, 中点の Y]
   */
  function ramps(cells: Record<string, Partial<TerrainCell>>): Array<[string, number, number, number, number]> {
    const polygon: Vec2[] = [
      [0, 0],
      [200, 0],
      [200, 200],
      [0, 200],
    ];
    const surface = buildTerrainSurface({
      cells: mapOf(cells).terrainCells,
      chunksX: 1,
      corridors: [{ kind: 'polygon', sourceId: 'all', polygon, margin: 0 }],
    });
    return surface.cliffRamps.map((r) => [r.side, r.cellX, r.cellY, r.x, r.y]);
  }

  it('同じ区画に重なる道路帯は、名前の重複なく全部を原因に挙げる', () => {
    const cells = mapOf({ '1,0': { z: 6, slopeEast: false } }).terrainCells;
    /**
     * 崖をまたぐ所だけの道路帯
     * @param sourceId 名前
     * @returns 道路帯
     */
    const band = (sourceId: string) => ({ kind: 'band' as const, sourceId, halfWidth: 1, pts: [[50, 10]] as Vec2[] });
    const corridors = [...['b', 'a', 'b'].map(band), { ...band('empty'), pts: [] }];
    const { cliffRamps } = buildTerrainSurface({ cells, chunksX: 1, corridors });
    expect(cliffRamps.map((r) => r.sourceIds)).toEqual([['a', 'b']]);
  });

  it('別の崖線は、一方の終わりともう一方の始まりの座標が同じでもまとめない', () => {
    const east = { z: 6, slopeEast: false };
    expect(ramps({ '3,1': east, '1,0': east })).toEqual([
      ['east', 1, 0, 50, 12.5],
      ['east', 3, 1, 100, 37.5],
    ]);
  });

  it('平行に並ぶ 2 本の崖は、それぞれ端から端までを 1 件にまとめる', () => {
    const cells = Object.fromEntries(
      ['1,0', '1,1', '3,0', '3,1'].map((key) => [key, { z: 6, slopeEast: false }] as const),
    );
    expect(ramps(cells)).toEqual([
      ['east', 1, 1, 50, 25],
      ['east', 3, 1, 100, 25],
    ]);
  });

  it('北にある南の崖より、東の崖を先に並べる', () => {
    expect(ramps({ '5,0': { z: 6, slopeSouth: false }, '1,3': { z: 6, slopeEast: false } })).toEqual([
      ['east', 1, 3, 50, 87.5],
      ['south', 5, 0, 137.5, 25],
    ]);
  });

  it('東の崖と南の崖は、線の座標と区間がつながっていてもまとめず、東を先に並べる', () => {
    const cells = {
      '2,1': { z: 6, slopeSouth: false },
      '1,0': { z: 6, slopeEast: false },
      '1,1': { z: 3, slopeEast: false },
    };
    expect(ramps(cells)).toEqual([
      ['east', 1, 1, 50, 25],
      ['south', 2, 1, 62.5, 50],
    ]);
  });

  it('地形の標高は、セルが無い、または横幅が 0 なら求められない', () => {
    const { terrainCells } = mapOf({});
    expect(() => evaluateTerrainElevation([], 1, 0, 0)).toThrow('invalid terrain grid');
    expect(() => evaluateTerrainElevation(terrainCells, 0, 0, 0)).toThrow('invalid terrain grid');
  });
});

describe('多角形の切り取り', () => {
  const square: Vec2[] = [
    [0, 0],
    [4, 0],
    [4, 4],
    [0, 4],
  ];

  it('有向辺の左側（向きを逆にすれば右側）を残す', () => {
    // 上向きの x = 1 の線
    const [a, b]: Vec2[] = [
      [1, 0],
      [1, 5],
    ];
    expect(clipHalfPlane(square, a, b)).toEqual([
      [0, 0],
      [1, 0],
      [1, 4],
      [0, 4],
    ]);
    expect(clipHalfPlane(square, a, b, -1)).toEqual([
      [1, 0],
      [4, 0],
      [4, 4],
      [1, 4],
    ]);
  });

  it('斜めの線では、辺との交点を足す。線の上の点は内側とみなす', () => {
    // 線の上にある頂点は、交点と合わせて 2 回続くことがある（面積は変わらない）
    const half = clipHalfPlane(square, [0, 0], [4, 4]).map(String);
    expect([...new Set(half)]).toEqual(['0,0', '4,4', '0,4']);
    expect(clipHalfPlane(square, [0, 1], [4, 3])).toEqual([
      [4, 3],
      [4, 4],
      [0, 4],
      [0, 1],
    ]);
    expect(clipHalfPlane(square, [9, 0], [9, 1], -1)).toEqual([]);
  });
});

describe('三角形を地形に密着させる', () => {
  /** (50, 75)〜(75, 100) だけが高い丘（四方の坂がねじれる） */
  const hill = buildTerrainSurface({ cells: mapOf({ '2,3': { z: 8 } }).terrainCells, chunksX: 1 });

  /**
   * 密着させた三角形
   * @param surface 地形
   * @param tri 三角形
   * @returns 頂点（x, 高さ, y）の並び
   */
  function drape(surface: TerrainSurface, tri: [Vec2, Vec2, Vec2]): number[] {
    const out: number[] = [];
    drapeTriangle(surface, ...tri, 0.1, out);
    return out;
  }

  it('平らな範囲では、切り分けずに 1 枚のまま載せる', () => {
    expect(
      triangles(
        drape(hill, [
          [110, 10],
          [160, 10],
          [110, 60],
        ]),
      ),
    ).toEqual(['110,0.1,10 160,0.1,10 110,0.1,60']);
  });

  it('一様に傾いた範囲でも、傾きに沿わせて 1 枚のまま載せる', () => {
    // 東へ 25m で 2m、南へ 25m で 3m 上がる
    const cells = Array.from({ length: CELLS }, (_, k) => ({
      z: (k % 8) * 2 + Math.floor(k / 8) * 3,
      slopeEast: true,
      slopeSouth: true,
    }));
    const slope = buildTerrainSurface({ cells, chunksX: 1 });
    const v = drape(slope, [
      [25, 50],
      [100, 50],
      [25, 125],
    ]);
    expect(triangles(v)).toEqual(['25,8.1,50 100,14.1,50 25,17.1,125']);
  });

  it.each([
    ['1 区画の中', [51, 76, 55, 77, 52, 80]],
    ['区画の境目をまたぐ', [47, 70, 66, 74, 55, 88]],
    ['右回り', [47, 70, 55, 88, 66, 74]],
    ['細長い', [40, 80, 90, 81, 90, 82]],
  ] as Array<[string, number[]]>)('坂の上で %s 三角形は、面積を保ったまま、どこも地形の 10cm 上に載る', (_name, p) => {
    const v = drape(hill, [
      [p[0], p[1]],
      [p[2], p[3]],
      [p[4], p[5]],
    ]);
    const tri: Vec2[] = [0, 2, 4].map((i) => [p[i], p[i + 1]]);
    expect(planArea(v)).toBeCloseTo(Math.abs(signedArea(tri)), 6);
    for (let i = 0; i < v.length; i += 9) {
      const [x, z, y] = [0, 1, 2].map((k) => (v[i + k] + v[i + k + 3] + v[i + k + 6]) / 3);
      expect(z).toBeCloseTo(hill.meshHeightAt(x, y) + 0.1, 6);
    }
    expect(triangles(v)).toMatchSnapshot();
  });

  it('つぶれた三角形は出さない', () => {
    expect(
      drape(hill, [
        [50, 75],
        [60, 85],
        [70, 95],
      ]),
    ).toEqual([]);
    expect(
      drape(hill, [
        [110, 10],
        [120, 20],
        [130, 30],
      ]),
    ).toEqual([]);
  });
});
