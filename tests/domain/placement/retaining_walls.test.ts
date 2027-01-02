import { describe, expect, it } from 'vitest';
import { collectRetainingWalls } from '../../../src/domain/placement/structures/RetainingWalls';
import type { TerrainCell } from '../../../src/domain/schema/mapSchema';
import type { TerrainSurface } from '../../../src/domain/terrain/terrainSurface';
import { createTestMapProject } from '../../helpers/world/testMapProject';

/** 段差のある境界（どちらへも坂にしない） */
const CLIFF = { slopeEast: false, slopeSouth: false };

/**
 * 1 チャンク（8 × 8 セル）のマップの擁壁
 * @param cellAt セルの地形
 * @param isRamp 細分割がスロープか
 * @returns 擁壁
 */
function wallsOf(
  cellAt: (gx: number, gy: number) => TerrainCell,
  isRamp: (sx: number, sy: number) => boolean = () => false,
) {
  const project = createTestMapProject({ chunksX: 1, chunksY: 1, configureCell: cellAt });
  return collectRetainingWalls(project, { isRamp } as unknown as TerrainSurface);
}

/**
 * 1 つのセルだけ標高が違う地形
 * @param x セルの列
 * @param y セルの行
 * @param z 標高
 * @param around 周りの標高
 * @returns セルの地形
 */
function bump(x: number, y: number, z: number, around = 0): (gx: number, gy: number) => TerrainCell {
  return (gx, gy) => ({ z: gx === x && gy === y ? z : around, ...CLIFF });
}

/** 境界 1 本を 4 つに分けた、始点からの距離 [m] */
const PARTS = [0, 1, 2, 3].map((i) => [i * 6.25, (i + 1) * 6.25]);

describe('地形の段差に立てる擁壁', () => {
  it('高いセルの四方に、低い側へ裾を広げた壁を 4 枚ずつ立てる', () => {
    // セル (2, 3) は x = 50〜75、y = 75〜100
    const heights = { zBottom: 1, zTop: 4 };
    const walls = wallsOf(bump(2, 3, 4, 1));
    /**
     * 南北に伸びる壁
     * @param x X 座標
     * @param batterX 裾の広がり
     * @returns 壁
     */
    const vertical = (x: number, batterX: number) =>
      PARTS.map(([a, b]) => ({ x0: x, y0: 75 + a, x1: x, y1: 75 + b, ...heights, batterX, batterY: 0 }));
    /**
     * 東西に伸びる壁
     * @param y Y 座標
     * @param batterY 裾の広がり
     * @returns 壁
     */
    const horizontal = (y: number, batterY: number) =>
      PARTS.map(([a, b]) => ({ x0: 50 + a, y0: y, x1: 50 + b, y1: y, ...heights, batterX: 0, batterY }));
    expect(walls).toHaveLength(16);
    expect(walls).toEqual(
      expect.arrayContaining([
        ...vertical(50, -25),
        ...vertical(75, 25),
        ...horizontal(75, -25),
        ...horizontal(100, 25),
      ]),
    );
  });

  it('段差が 0.5m 以上の所だけに立てる', () => {
    expect(wallsOf(bump(2, 3, 0.5))).toHaveLength(16);
    expect(wallsOf(bump(2, 3, 0.49))).toEqual([]);
  });

  it('坂でつなぐ境界には立てない', () => {
    expect(wallsOf((gx) => ({ z: gx < 4 ? 3 : 0, slopeEast: true, slopeSouth: false }))).toEqual([]);
    expect(wallsOf((_gx, gy) => ({ z: gy < 4 ? 3 : 0, slopeEast: false, slopeSouth: true }))).toEqual([]);
    // 東西の段差は南への坂と関係なく立てる
    expect(wallsOf((gx) => ({ z: gx < 4 ? 3 : 0, slopeEast: false, slopeSouth: true }))).toHaveLength(32);
  });

  it('マップの端では、次の行のセルや外とは比べない', () => {
    // 列ごとに標高を変えても、行の終わりのセルと次の行の始めのセルの間には立てない
    const walls = wallsOf((gx) => ({ z: gx * 2, ...CLIFF }));
    expect(walls).toHaveLength(7 * 8 * 4);
    expect(Math.max(...walls.map((w) => w.x0))).toBe(175);
  });

  it.each([
    ['境界の手前', 7],
    ['境界の先', 8],
  ])('%sの細分割がスロープなら、その 1 枚だけを省く', (_label, near) => {
    // 南北の境界 x = 50（細分割 8 の始まり）と、東西の境界 y = 50
    const vertical = wallsOf(
      (gx) => ({ z: gx < 2 ? 3 : 0, ...CLIFF }),
      (sx, sy) => sx === near && sy === 5,
    );
    expect(vertical).toHaveLength(31);
    expect(vertical.some((w) => w.y0 === 5 * 6.25)).toBe(false);
    const horizontal = wallsOf(
      (_gx, gy) => ({ z: gy < 2 ? 3 : 0, ...CLIFF }),
      (sx, sy) => sy === near && sx === 5,
    );
    expect(horizontal).toHaveLength(31);
    expect(horizontal.some((w) => w.x0 === 5 * 6.25)).toBe(false);
  });

  it('地形表面が無ければ立てない', () => {
    const project = createTestMapProject({ chunksX: 1, chunksY: 1, configureCell: bump(2, 3, 4) });
    expect(collectRetainingWalls(project, undefined)).toEqual([]);
  });
});
