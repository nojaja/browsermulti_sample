import { describe, expect, it } from 'vitest';
import type { TerrainCell } from '../../../src/domain/schema/mapSchema';
import {
  buildTerrainSurface,
  type RoadCorridor,
  type TerrainSurface,
  type Vec2,
} from '../../../src/domain/terrain/terrainSurface';

/** サブ区画（1 辺 6.25m）の列数・行数 */
const SUB = 32;

/**
 * 1 チャンク（25m のセルが 8×8）の地形
 * @param cell 列・行 → 平らなセルとの違い
 * @param corridors 道路帯
 * @returns 地形表面
 */
function surfaceOf(cell: (rx: number, ry: number) => Partial<TerrainCell>, corridors?: RoadCorridor[]): TerrainSurface {
  const cells = Array.from({ length: 64 }, (_, i) => ({
    z: 0,
    slopeEast: true,
    slopeSouth: true,
    ...cell(i % 8, Math.floor(i / 8)),
  }));
  return buildTerrainSurface({ cells, chunksX: 1, corridors });
}

/**
 * 帯の道路
 * @param pts 中心線
 * @param halfWidth 半幅
 * @param sourceId ID
 * @returns 道路帯
 */
const band = (pts: Vec2[], halfWidth: number, sourceId = 'road'): RoadCorridor => ({
  kind: 'band',
  sourceId,
  pts,
  halfWidth,
});

/**
 * スロープ化したサブ区画
 * @param s 地形表面
 * @returns 「列,行」の一覧
 */
function ramps(s: TerrainSurface): string[] {
  const out: string[] = [];
  for (let sy = -2; sy < SUB + 2; sy++) {
    for (let sx = -2; sx < SUB + 2; sx++) if (s.isRamp(sx, sy)) out.push(`${sx},${sy}`);
  }
  return out;
}

/**
 * x = 100m（列 3 と 4 の間）に東の崖、y = 100m に南の崖がある地形のセル
 * @param rx 列
 * @param ry 行
 * @returns セル
 */
const crossCliffs = (rx: number, ry: number): Partial<TerrainCell> => ({
  z: (rx >= 4 ? 3 : 0) + (ry >= 4 ? 6 : 0),
  slopeEast: rx !== 3,
  slopeSouth: ry !== 3,
});

describe('道路帯と重なるサブ区画', () => {
  /** サブ区画の半対角線 */
  const HALF_DIAGONAL = (6.25 * Math.SQRT2) / 2;

  it('中心が、道路の半幅 + サブ区画の半対角線以内にある区画だけをスロープ化する', () => {
    // サブ区画 (16, 16) の中心
    const c = 16.5 * 6.25;
    const reach = 6.25 - HALF_DIAGONAL;
    expect(ramps(surfaceOf(() => ({}), [band([[c, c]], reach - 0.01)]))).toEqual(['16,16']);
    expect(ramps(surfaceOf(() => ({}), [band([[c, c]], reach + 0.01)]))).toEqual([
      '16,15',
      '15,16',
      '16,16',
      '17,16',
      '16,17',
    ]);
  });

  it('折れ線の帯は、どの区間からの距離でも調べ、終点から始点へは閉じない', () => {
    /**
     * サブ区画の中心の座標
     * @param i サブ区画の番号
     * @returns 座標
     */
    const at = (i: number): number => (i + 0.5) * 6.25;
    const bent = band(
      [
        [at(10), at(10)],
        [at(13), at(10)],
        [at(13), at(13)],
      ],
      0.1,
    );
    expect(ramps(surfaceOf(() => ({}), [bent]))).toEqual([
      '10,10',
      '11,10',
      '12,10',
      '13,10',
      '13,11',
      '13,12',
      '13,13',
    ]);
  });

  it('多角形の道路帯は、内側と、閉じた外周から余白の範囲を含む', () => {
    /**
     * サブ区画の中心の座標
     * @param i サブ区画の番号
     * @returns 座標
     */
    const at = (i: number): number => (i + 0.5) * 6.25;
    const polygon: Vec2[] = [
      [at(10), at(10)],
      [at(13), at(10)],
      [at(13), at(13)],
      [at(10), at(13)],
    ];
    const area: RoadCorridor = { kind: 'polygon', sourceId: 'node', polygon, margin: 0.1 };
    expect(ramps(surfaceOf(() => ({}), [area]))).toHaveLength(16);
    expect(ramps(surfaceOf(() => ({}), [{ ...area, margin: 6.25 - HALF_DIAGONAL + 0.01 }]))).toHaveLength(16 + 16);
    expect(ramps(surfaceOf(() => ({}), [{ ...area, polygon: [] }]))).toEqual([]);
  });

  it('マップの端をはみ出す道路帯は、マップの中だけをスロープ化する', () => {
    const all = surfaceOf(() => ({}), [band([[100, 100]], 1000)]);
    expect(ramps(all)).toHaveLength(SUB * SUB);
    const west = ramps(surfaceOf(() => ({}), [band([[-1, 100]], 1)]));
    expect(west).toEqual(['0,15', '0,16']);
    const south = ramps(surfaceOf(() => ({}), [band([[100, 201]], 1)]));
    expect(south).toEqual(['15,31', '16,31']);
  });

  it('南の端を越える道路帯でも、崖のスロープはマップの中の区間だけになる', () => {
    /**
     * x = 100m に東の崖がある地形のセル
     * @param rx 列
     * @returns セル
     */
    const cliff = (rx: number): Partial<TerrainCell> => ({ z: rx >= 4 ? 3 : 0, slopeEast: rx !== 3 });
    const road = band(
      [
        [100, 180],
        [100, 400],
      ],
      0,
    );
    // 道路の始まりを含むサブ区画（y = 175m）から、マップの端（200m）まで
    expect(surfaceOf(cliff, [road]).cliffRamps).toEqual([
      { side: 'east', cellX: 3, cellY: 7, x: 100, y: 187.5, dropMeters: 3, grade: 3 / 25, sourceIds: ['road'] },
    ]);
  });

  it('東の端を越える道路帯は、次の行の西の端の区画をスロープ化しない', () => {
    const y = 10.5 * 6.25;
    const road: Vec2[] = [
      [190, y],
      [230, y],
    ];
    const marked = ramps(surfaceOf(() => ({}), [band(road, 2)]));
    expect(marked).toContain('31,10');
    expect(marked.filter((k) => Number(k.split(',')[0]) < 29)).toEqual([]);
  });
});

describe('崖のスロープ化の記録', () => {
  it('同じ崖を続けて横切る区画を 1 件にまとめ、原因の道路を名前順に並べる', () => {
    const corridors = [
      band(
        [
          [80, 40],
          [120, 40],
        ],
        5,
        'west',
      ),
      band(
        [
          [80, 46],
          [120, 46],
        ],
        5,
        'east',
      ),
      band(
        [
          [80, 46],
          [120, 46],
        ],
        5,
        'east',
      ),
    ];
    const { cliffRamps } = surfaceOf(crossCliffs, corridors);
    expect(cliffRamps).toHaveLength(1);
    expect(cliffRamps[0]).toMatchObject({
      side: 'east',
      cellX: 3,
      cellY: 1,
      x: 100,
      dropMeters: 3,
      grade: 0.12,
      sourceIds: ['east', 'west'],
    });
    // 中心が 40m か 46m から 9.4m 以内の行（34.375〜53.125m）の範囲の真ん中
    expect(cliffRamps[0].y).toBe(43.75);
  });

  it('離れた場所・別の向き・別の崖は、別々に記録する', () => {
    /**
     * 地形のセル
     * @param rx 列
     * @param ry 行
     * @returns セル
     */
    const stairs = (rx: number, ry: number): Partial<TerrainCell> => ({
      ...crossCliffs(rx, ry),
      z: (rx >= 4 ? 3 : 0) + (rx >= 6 ? 5 : 0) + (ry >= 4 ? 6 : 0),
      slopeEast: rx !== 3 && rx !== 5,
    });
    const corridors = [
      band(
        [
          [80, 160],
          [170, 160],
        ],
        1,
        'c',
      ),
      band(
        [
          [80, 40],
          [120, 40],
        ],
        1,
        'b',
      ),
      band(
        [
          [40, 80],
          [40, 120],
        ],
        1,
        'a',
      ),
    ];
    const rows = surfaceOf(stairs, corridors).cliffRamps.map((r) => [
      r.side,
      r.cellX,
      r.cellY,
      r.dropMeters,
      r.sourceIds[0],
    ]);
    expect(rows).toEqual([
      ['east', 3, 1, 3, 'b'],
      ['east', 3, 6, 3, 'c'],
      ['east', 5, 6, 5, 'c'],
      ['south', 1, 3, 6, 'a'],
    ]);
  });

  it('まとめた区間の段差は、いちばん大きい所にする', () => {
    /**
     * 地形のセル
     * @param rx 列
     * @param ry 行
     * @returns セル
     */
    const growing = (rx: number, ry: number): Partial<TerrainCell> => ({
      z: rx >= 4 ? 1 + ry : 0,
      slopeEast: rx !== 3,
    });
    const { cliffRamps } = surfaceOf(growing, [
      band(
        [
          [100, 30],
          [100, 120],
        ],
        0.1,
      ),
    ]);
    expect(cliffRamps.map((r) => [r.dropMeters, r.cellY])).toEqual([[5, 3]]);
  });

  it('段差が 5cm 以下の境界・坂の境界・マップの端の境界は、崖とみなさない', () => {
    const along = [
      band(
        [
          [10, 40],
          [190, 40],
        ],
        1,
      ),
    ];
    /**
     * 列 3 と 4 の間に段差がある地形で記録される件数
     * @param z 段差
     * @param extra 列 3 のセルの指定
     * @returns 件数
     */
    const count = (z: number, extra: Partial<TerrainCell>) =>
      surfaceOf((rx) => ({ z: rx >= 4 ? z : 0, ...(rx === 3 ? extra : {}) }), along).cliffRamps.length;
    expect([
      count(0.05, { slopeEast: false }),
      count(0.06, { slopeEast: false }),
      count(-3, { slopeEast: false }),
    ]).toEqual([0, 1, 1]);
    expect(count(3, {})).toBe(0);
    expect(surfaceOf((rx) => ({ z: rx, slopeEast: rx !== 7 }), along).cliffRamps).toEqual([]);
    const down = [
      band(
        [
          [40, 10],
          [40, 190],
        ],
        1,
      ),
    ];
    expect(surfaceOf((_rx, ry) => ({ z: ry, slopeSouth: ry !== 7 }), down).cliffRamps).toEqual([]);
  });
});

describe('地形メッシュの高さ', () => {
  it('崖・坂・スロープ化・ねじれのどこでも、サブ区画の四隅を対角線で分けた 2 枚の面になる', () => {
    /**
     * 地形のセル
     * @param rx 列
     * @param ry 行
     * @returns セル
     */
    const bumpy = (rx: number, ry: number): Partial<TerrainCell> => ({
      z: ((rx * 7 + ry * 13) % 5) - 1,
      slopeEast: (rx + ry) % 3 !== 0,
      slopeSouth: (rx * 2 + ry) % 4 !== 0,
      slopeWest: rx % 4 !== 2,
      slopeNorth: ry % 5 !== 3,
    });
    const s = surfaceOf(bumpy, [
      band(
        [
          [10, 30],
          [150, 170],
        ],
        6,
      ),
    ]);
    for (let sy = -1; sy <= SUB; sy++) {
      for (let sx = -1; sx <= SUB; sx++) {
        const [nw, ne, sw, se] = s.subQuadCorners(sx, sy);
        // 北東側の三角形の (0.7, 0.2) と、南西側の三角形の (0.2, 0.7)
        expect(s.meshHeightAt((sx + 0.7) * 6.25, (sy + 0.2) * 6.25)).toBeCloseTo(nw * 0.3 + ne * 0.5 + se * 0.2, 9);
        expect(s.meshHeightAt((sx + 0.2) * 6.25, (sy + 0.7) * 6.25)).toBeCloseTo(nw * 0.3 + sw * 0.5 + se * 0.2, 9);
      }
    }
  });

  it('四隅の高さは、セルの中の双線形補間と同じになる', () => {
    const s = surfaceOf((rx, ry) => ({ z: rx === 2 && ry === 2 ? 16 : 0 }));
    // セル (2, 2) の北西が 16m、ほかの角は 0m。サブ区画は 4 分の 1 ずつ下がる
    expect(s.subQuadCorners(8, 8)).toEqual([16, 12, 12, 9]);
    expect(s.subQuadCorners(11, 8)).toEqual([4, 0, 3, 0]);
    expect(s.subQuadCorners(8, 11)).toEqual([4, 3, 0, 0]);
    expect(s.subQuadCorners(7, 7)).toEqual([9, 12, 12, 16]);
  });

  it('マップの外は、端の高さをそのまま延ばす', () => {
    const s = surfaceOf((rx, ry) => ({ z: rx + ry * 10 }));
    expect([s.heightAt(-50, -50), s.heightAt(-50, 75), s.heightAt(75, -50)]).toEqual([0, 30, 3]);
    expect(s.heightAt(500, 500)).toBeCloseTo(77, 4);
    expect([s.meshHeightAt(-50, 75), s.meshHeightAt(75, -50)]).toEqual([30, 3]);
    expect(s.meshHeightAt(500, 500)).toBeCloseTo(77, 4);
    expect([s.cols, s.rows]).toEqual([8, 8]);
  });
});

describe('平面の判定', () => {
  it('傾いた端の外でも、端に沿った傾きのまま延ばす', () => {
    // 東へ 1 セル 2m、南へ 1 セル 5m ずつ上がる
    const s = surfaceOf((rx, ry) => ({ z: rx * 2 + ry * 5 }));
    for (const along of [101, 104, 118.75]) {
      const cells = along / 25;
      expect(s.meshHeightAt(along, -9)).toBeCloseTo(cells * 2, 5);
      expect(s.meshHeightAt(-9, along)).toBeCloseTo(cells * 5, 5);
      // 南・東の端では、最後のセルの高さ（7 セル分）まで
      expect(s.meshHeightAt(along, 209)).toBeCloseTo(cells * 2 + 35, 5);
      expect(s.meshHeightAt(209, along)).toBeCloseTo(cells * 5 + 14, 5);
    }
  });

  it('ねじれが無く、スロープ化した区画を含まないセルを平面とみなす', () => {
    /**
     * 地形のセル
     * @param rx 列
     * @param ry 行
     * @returns セル
     */
    const slope = (rx: number, ry: number): Partial<TerrainCell> => ({
      z: rx * 2 + ry + (rx === 5 && ry === 5 ? 1 : 0),
    });
    const s = surfaceOf(slope, [band([[3 * 6.25, 3 * 6.25]], 0.1)]);
    expect([s.isPlanarCell(1, 1), s.isPlanarCell(5, 5), s.isPlanarCell(4, 4), s.isPlanarCell(5, 4)]).toEqual([
      true,
      false,
      false,
      false,
    ]);
    // 道路帯の掛かるセルは、端の 1 区画だけでも平面とみなさない
    expect([s.isPlanarCell(0, 0), s.isPlanarCell(1, 0), s.isPlanarCell(0, 1)]).toEqual([false, true, true]);
  });

  it('範囲の全体が 1 枚の平面なら、その式を返す', () => {
    /**
     * 地形のセル
     * @param rx 列
     * @param ry 行
     * @returns セル
     */
    const slope = (rx: number, ry: number): Partial<TerrainCell> => ({ z: 5 + rx * 2.5 - ry * 5 });
    const plane = surfaceOf(slope).planeOver(4, 4, 11, 9);
    expect(plane?.c).toBeCloseTo(5, 9);
    expect(plane?.gx).toBeCloseTo(0.1, 9);
    expect(plane?.gy).toBeCloseTo(-0.2, 9);
  });

  it('傾きの変わる所・段差・ねじれを含む範囲は null', () => {
    const roof = surfaceOf((rx) => ({ z: Math.min(rx, 4) }));
    expect(roof.planeOver(8, 0, 15, 3)).not.toBeNull();
    expect(roof.planeOver(8, 0, 16, 3)).toBeNull();
    const roofY = surfaceOf((_rx, ry) => ({ z: Math.min(ry, 4) }));
    expect(roofY.planeOver(0, 8, 3, 15)).not.toBeNull();
    expect(roofY.planeOver(0, 8, 3, 16)).toBeNull();
    const step = surfaceOf((rx) => ({ z: rx >= 4 ? 3 : 0, slopeEast: rx !== 3 }));
    expect(step.planeOver(12, 0, 15, 0)).not.toBeNull();
    expect(step.planeOver(12, 0, 16, 0)).toBeNull();
    const twisted = surfaceOf((rx, ry) => ({ z: rx === 2 && ry === 2 ? 16 : 0 }));
    expect(twisted.planeOver(8, 8, 8, 8)).toBeNull();
    expect(twisted.planeOver(0, 0, 8, 8)).toBeNull();
  });
});

describe('地形の指定', () => {
  it('隣のセルの西・北の指定でも崖にできる', () => {
    const west = surfaceOf((rx) => ({ z: rx >= 4 ? 8 : 0, slopeWest: rx !== 4 }));
    expect([west.heightAt(99, 10), west.heightAt(101, 10)]).toEqual([0, 8]);
    expect([west.evaluate(99, 10).isCliffEdge, west.evaluate(60, 10).isCliffEdge]).toEqual([true, false]);
    const north = surfaceOf((_rx, ry) => ({ z: ry >= 4 ? 8 : 0, slopeNorth: ry !== 4 }));
    expect([north.heightAt(10, 99), north.heightAt(10, 101)]).toEqual([0, 8]);
  });

  it('セルが無い、または横幅が 0 なら作れない', () => {
    const cell: TerrainCell = { z: 0, slopeEast: true, slopeSouth: true };
    expect(() => buildTerrainSurface({ cells: [], chunksX: 1 })).toThrow('invalid terrain grid');
    expect(() => buildTerrainSurface({ cells: [cell], chunksX: 0 })).toThrow('invalid terrain grid');
  });
});
