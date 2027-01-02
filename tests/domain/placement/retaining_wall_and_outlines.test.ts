import { describe, expect, it, vi } from 'vitest';
import {
  buildProceduralEnvironment,
  buildSurfaceKindGrid,
  collectRetainingWalls,
  type ProceduralBuildingDescriptor,
  roundAcutePolygonCorners,
} from '../../../src/domain/placement/proceduralStructures';
import type { MapEdge, MapProject } from '../../../src/domain/schema/mapSchema';
import type { TerrainSurface } from '../../../src/domain/terrain/terrainSurface';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { buildParkTileRoles, createTestMapProject } from '../../helpers/world/testMapProject';

type Point = [number, number];

describe('地形の段差の擁壁', () => {
  /**
   * 1 マスだけ高い、傾きの無い 1 チャンクのマップ
   * @param rx 高いマスの列
   * @param ry 高いマスの行
   * @param z 高さ
   * @param slope 周りのマスとの間を坂にするか
   * @returns マップ
   */
  function stepProject(rx: number, ry: number, z: number, slope = false): MapProject {
    /**
     * 1 マス分の標高
     * @param gx 列
     * @param gy 行
     * @returns セル
     */
    const configureCell = (gx: number, gy: number) => ({
      z: gx === rx && gy === ry ? z : 0,
      slopeEast: slope,
      slopeSouth: slope,
    });
    return createTestMapProject({ chunksX: 1, chunksY: 1, configureCell });
  }

  /**
   * 擁壁を集める
   * @param project マップ
   * @param ramps 坂にした区画（サブ区画の "列,行"）
   * @returns 擁壁
   */
  function wallsOf(project: MapProject, ramps: string[] = []) {
    /**
     * 坂にした区画か
     * @param sx サブ区画の列
     * @param sy サブ区画の行
     * @returns 坂なら true
     */
    const isRamp = (sx: number, sy: number) => ramps.includes(`${sx},${sy}`);
    return collectRetainingWalls(project, { isRamp } as unknown as TerrainSurface);
  }

  it('高いマスの四方に 4 分割の壁を立て、低い側へ傾ける', () => {
    const walls = wallsOf(stepProject(2, 3, 5));
    expect(walls).toHaveLength(16);
    const z = { zBottom: 0, zTop: 5 };
    const steps = [0, 1, 2, 3].map((i) => [i * 6.25, (i + 1) * 6.25]);
    const sides = [
      ...steps.map(([a, b]) => ({ ...z, x0: 50 + a, y0: 75, x1: 50 + b, y1: 75, batterX: 0, batterY: -25 })),
      ...steps.map(([a, b]) => ({ ...z, x0: 50, y0: 75 + a, x1: 50, y1: 75 + b, batterX: -25, batterY: 0 })),
      ...steps.map(([a, b]) => ({ ...z, x0: 75, y0: 75 + a, x1: 75, y1: 75 + b, batterX: 25, batterY: 0 })),
      ...steps.map(([a, b]) => ({ ...z, x0: 50 + a, y0: 100, x1: 50 + b, y1: 100, batterX: 0, batterY: 25 })),
    ];
    expect(walls).toEqual(sides);
  });

  it.each([
    ['段差がちょうど 0.5m', stepProject(2, 3, 0.5), 16],
    ['段差が 0.5m 未満', stepProject(2, 3, 0.49), 0],
    ['坂でつなぐ', stepProject(2, 3, 5, true), 0],
    ['マップの右下の角（外側には立てない）', stepProject(7, 7, 5), 8],
    ['マップの左上の角', stepProject(0, 0, 5), 8],
  ])('%s のときの壁の数', (_label, project, count) => {
    expect(wallsOf(project)).toHaveLength(count);
  });

  it('崖を坂にした区画には、境界のどちら側が坂でも壁を立てない', () => {
    const project = stepProject(2, 3, 5);
    // 東の境界は列 11|12、南の境界は行 15|16
    const walls = wallsOf(project, ['11,12', '12,14', '8,15', '10,16']);
    const east = walls.filter((w) => w.x0 === 75 && w.x1 === 75);
    const south = walls.filter((w) => w.y0 === 100 && w.y1 === 100);
    expect(east.map((w) => w.y0)).toEqual([81.25, 93.75]);
    expect(south.map((w) => w.x0)).toEqual([56.25, 68.75]);
    // 角の区画 (11,12) は北、(8,15) は西の境界にも接するので、そちらも 1 枚ずつ減る
    expect(walls).toHaveLength(16 - 4 - 2);
  });

  it('同じ高さの高台が続く所には、壁を立てない', () => {
    const configureCell = vi.fn(() => ({ z: 5, slopeEast: false, slopeSouth: false }));
    expect(wallsOf(createTestMapProject({ chunksX: 1, chunksY: 1, configureCell }))).toEqual([]);
  });

  it('地形表面か標高データが無ければ、壁を立てない', () => {
    expect(collectRetainingWalls(stepProject(2, 3, 5), undefined)).toEqual([]);
    expect(wallsOf({ ...stepProject(2, 3, 5), terrainCells: [] })).toEqual([]);
  });
});

describe('鋭い角の丸め', () => {
  /**
   * 小数 3 桁に丸める
   * @param poly 多角形
   * @returns 丸めた頂点
   */
  function rounded(poly: ReadonlyArray<Point>): Point[] {
    return poly.map(([x, y]) => [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000]);
  }

  it('とがった先端を、手前 2m から 4 分割の曲線で丸める', () => {
    // 先端 (10, 0) の内角は約 5.7°。残りの 2 つの角は約 87° なのでそのまま
    const out = rounded(
      roundAcutePolygonCorners([
        [10, 0],
        [50, 2],
        [50, -2],
      ]),
    );
    const mid = [Math.round((10 + 1.9975 * 0.625) * 1000) / 1000, 0.05];
    expect(out).toEqual([
      [11.998, -0.1],
      [mid[0], -mid[1]],
      [10.999, 0],
      [mid[0], mid[1]],
      [11.998, 0.1],
      [50, 2],
      [50, -2],
    ]);
  });

  it('丸めた形は、置いた場所によらず同じになる', () => {
    const at = vi.fn((dx: number, dy: number) =>
      rounded(
        roundAcutePolygonCorners([
          [10 + dx, dy],
          [50 + dx, 2 + dy],
          [50 + dx, -2 + dy],
        ]).map(([x, y]) => [x - dx, y - dy]),
      ),
    );
    expect(at(30, 40)).toEqual(at(0, 0));
  });

  it('短い辺では、辺の長さの 35% までしか削らない', () => {
    const out = rounded(
      roundAcutePolygonCorners([
        [10, 0],
        [14, 0.2],
        [14, -0.2],
      ]),
    );
    expect(out[0]).toEqual([11.4, -0.07]);
    expect(out[4]).toEqual([11.4, 0.07]);
  });

  it('指定した角度ちょうどまで丸め、それより広い角・重なった頂点・線分は変えない', () => {
    const square: Point[] = [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
    ];
    expect(roundAcutePolygonCorners(square)).toEqual(square);
    expect(roundAcutePolygonCorners(square, Math.PI / 2)).toHaveLength(20);
    const repeated: Point[] = [
      [0, 0],
      [0, 0],
      [10, 0],
      [10, 10],
    ];
    expect(roundAcutePolygonCorners(repeated)).toEqual(repeated);
    const line: Point[] = [
      [1, 2],
      [3, 4],
    ];
    expect(roundAcutePolygonCorners(line)).toEqual(line);
  });
});

describe('線路が通る駅ビル', () => {
  /** 道床の半幅 3.6m + 余白 1.2m */
  const TUNNEL_HALF = 4.8;
  /** 4×4 区画（40m）から余白 1.2m を引いた幅 */
  const SIZE = 38.8;

  /**
   * 中央の 4×4 区画が駅で、中心 (100, 100) を線路が通るマップの駅ビル
   * @param extra 線路の指定
   * @param vertical 南北に通すか
   * @returns 駅ビル
   */
  function station(extra: Partial<MapEdge>, vertical = false): ProceduralBuildingDescriptor {
    const tileRoles = buildParkTileRoles(1, 1);
    for (let i = 0; i < 16; i++) tileRoles[`${8 + (i % 4)},${8 + Math.floor(i / 4)}`] = 'station';
    const nodes = vertical ? [gnode('A', 100, 0), gnode('B', 100, 200)] : [gnode('A', 0, 100), gnode('B', 200, 100)];
    const edges = [gedge('r', 'A', 'B', { kind: 'rail', roadProfile: 'R1_2L', ...extra })];
    const { buildings } = buildProceduralEnvironment(
      createTestMapProject({ chunksX: 1, chunksY: 1, tileRoles, nodes, edges }),
    );
    expect(buildings).toHaveLength(1);
    return buildings[0];
  }

  it.each([
    ['高さの指定なし（8m とみなす）', {}],
    ['3.9m', { customHeightMeters: 3.9 }],
  ])('線路の床が 1 階の上なら、建物全体を当たり判定にする: %s', (_label, extra) => {
    const b = station({ elevationMode: 'custom', ...extra });
    expect(b).toMatchObject({ kind: 'station_complex', x: 100, y: 100, bx: 8, by: 8 });
    expect(b.collisionParts).toEqual([{ x: 100, y: 100, w: b.w, d: b.d }]);
    expect(b.w).toBeCloseTo(SIZE);
  });

  it.each([false, true])('線路が低ければ、線路の両脇の壁だけを当たり判定にする（南北: %s）', (vertical) => {
    const { collisionParts } = station({ elevationMode: 'custom', customHeightMeters: 3.5 }, vertical);
    const thick = SIZE / 2 - TUNNEL_HALF;
    const offset = TUNNEL_HALF + thick / 2;
    expect(collisionParts).toHaveLength(2);
    collisionParts.forEach((part, i) => {
      const side = 100 + (i === 0 ? -offset : offset);
      const [along, across, length, depth] = vertical
        ? [part.y, part.x, part.d, part.w]
        : [part.x, part.y, part.w, part.d];
      expect(along).toBeCloseTo(100);
      expect(across).toBeCloseTo(side);
      expect(length).toBeCloseTo(SIZE);
      expect(depth).toBeCloseTo(thick);
    });
  });
});

describe('地面の種別の格子', () => {
  it('マップが同じ間は使い回し、道路・地形・区画のどれかが替われば作り直す', () => {
    const project = createTestMapProject({ chunksX: 1, chunksY: 1, tileRoles: { '3,5': 'water', '4,5': 'park' } });
    const grid = buildSurfaceKindGrid(project);
    expect([grid[5][3], grid[5][4], grid[0][0]]).toEqual(['water', 'park', 'plaza']);
    expect(buildSurfaceKindGrid(project)).toBe(grid);
    for (const key of ['nodes', 'edges', 'terrainCells'] as const) {
      const before = buildSurfaceKindGrid(project);
      Object.assign(project, { [key]: [...project[key]] });
      const after = buildSurfaceKindGrid(project);
      expect(after).not.toBe(before);
      expect(after).toEqual(before);
    }
    project.tileRoles = { '3,5': 'park' };
    expect(buildSurfaceKindGrid(project)[5][3]).toBe('park');
  });
});
