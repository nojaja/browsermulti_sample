import { describe, expect, it } from 'vitest';
import {
  applyPlateauZoning,
  type PlateauBuilding,
  type PlateauRole,
  resolveUsageRole,
  solveHeightMultiplier,
} from '../../../src/domain/plateau/plateauZoning';
import type { MapProject, ZoningArea } from '../../../src/domain/schema/mapSchema';
import { GameRandom } from '../../../src/game-app/game/GameRandom';

type Role = PlateauRole | 'plaza';
const ROLES: PlateauRole[] = ['commercial', 'office', 'residential', 'industrial'];
const OPTIONS = { hillElevation: 8, hillBiome: 'hill', lowlandBiome: 'low' };
/** 10m ブロックの数（3 チャンク）と、プレイ可能な範囲 */
const COLS = 60;
const PLAY = [20, 39] as const;

/** 矩形の建物 */
interface Rect {
  x: number;
  y: number;
  w: number;
  d: number;
  height?: number;
  storeys?: number;
  usage?: string;
}

/**
 * 3×3 チャンクの空マップを作る
 * @param elevation セルの列・行から標高を決める関数
 * @returns マップ
 */
function project(elevation: (x: number, y: number) => number = () => 0): MapProject {
  return {
    spec: { chunksX: 3, chunksY: 3, seed: 5 },
    zoningAreas: [],
    terrainCells: Array.from({ length: 24 * 24 }, (_, i) => ({ z: elevation(i % 24, Math.floor(i / 24)) })),
  } as unknown as MapProject;
}

/**
 * 矩形を建物データへ変換する
 * @param r 矩形
 * @returns 建物
 */
function toBuilding(r: Rect): PlateauBuilding {
  const { x, y, w, d, ...rest } = r;
  return {
    footprint: [
      [x, y],
      [x + w, y],
      [x + w, y + d],
      [x, y + d],
    ],
    ...rest,
  };
}

/**
 * 集計を実行する
 * @param rects 建物
 * @param base 元のマップ
 * @returns 反映後のマップと報告
 */
function apply(rects: Rect[], base = project()) {
  return applyPlateauZoning(base, rects.map(toBuilding), OPTIONS);
}

/**
 * 矩形とマス目 1 つが重なる面積
 * @param r 矩形
 * @param col 列
 * @param row 行
 * @param size マス目の一辺 [m]
 * @returns 面積
 */
function overlap(r: Rect, col: number, row: number, size: number): number {
  const w = Math.min(r.x + r.w, (col + 1) * size) - Math.max(r.x, col * size);
  const d = Math.min(r.y + r.d, (row + 1) * size) - Math.max(r.y, row * size);
  return Math.max(0, w) * Math.max(0, d);
}

/**
 * 建物の高さ
 * @param r 建物
 * @returns 高さ（不明なら undefined）
 */
function heightOf(r: Rect): number | undefined {
  return r.height || (r.storeys ? r.storeys * 3.2 : undefined);
}

/**
 * ブロックの役割を、定義どおりに全建物から直接求める
 * @param rects 建物
 * @param col 列
 * @param row 行
 * @returns 役割と、周りに建物があるか
 */
function referenceRole(rects: Rect[], col: number, row: number): { role: Role; hasData: boolean } {
  let covered = 0;
  const volume = new Map<PlateauRole, number>();
  for (const r of rects) {
    let area = 0;
    for (let i = 0; i < 9; i++) {
      const [c, w] = [col - 1 + (i % 3), row - 1 + Math.floor(i / 3)];
      if (c >= 0 && c < COLS && w >= 0 && w < COLS) area += overlap(r, c, w, 10);
    }
    covered += area;
    const role = resolveUsageRole(r.usage, heightOf(r) ?? 0);
    if (role) volume.set(role, (volume.get(role) ?? 0) + area * (heightOf(r) ?? 3.2));
  }
  if (covered / 900 < 0.15) return { role: 'plaza', hasData: covered > 0 };
  const best = Math.max(0, ...volume.values());
  return { role: ROLES.find((r) => best > 0 && volume.get(r) === best) ?? 'commercial', hasData: true };
}

/**
 * プレイ可能な範囲へ寄せる
 * @param v 番号
 * @param range 範囲
 * @returns 寄せた番号
 */
function clamp(v: number, range: readonly [number, number]): number {
  return Math.min(range[1], Math.max(range[0], v));
}

/**
 * 100m 区画の属性を、定義どおりに全建物から直接求める
 * @param rects 建物
 * @param zx 区画の列
 * @param zy 区画の行
 * @returns 役割・倍率・建ぺい率
 */
function referenceZone(rects: Rect[], zx: number, zy: number): { role: Role; multiplier: number; density: number } {
  const known = rects.filter((r) => heightOf(r) !== undefined && overlap(r, zx, zy, 100) > 0);
  const inPlay = zx >= 2 && zx <= 3 && zy >= 2 && zy <= 3;
  if (known.length === 0 && !inPlay) return referenceZone(rects, clamp(zx, [2, 3]), clamp(zy, [2, 3]));
  const counts = new Map<Role, number>();
  for (let i = 0; i < 100; i++) {
    const { role } = referenceRole(rects, zx * 10 + (i % 10), zy * 10 + Math.floor(i / 10));
    counts.set(role, (counts.get(role) ?? 0) + 1);
  }
  const most = Math.max(...ROLES.map((r) => counts.get(r) ?? 0));
  const role = most > 0 ? (ROLES.find((r) => counts.get(r) === most) ?? 'plaza') : 'plaza';
  const sorted = known
    .map((r) => ({ height: heightOf(r) ?? 0, area: overlap(r, zx, zy, 100) }))
    .sort((a, b) => a.height - b.height);
  const half = sorted.reduce((s, v) => s + v.area, 0) / 2;
  let sum = 0;
  const median = sorted.find((v) => (sum += v.area) >= half)?.height;
  const density = rects.reduce((s, r) => s + overlap(r, zx, zy, 100), 0) / 10000;
  return { role, multiplier: solveHeightMultiplier(role, median), density: Math.min(1, density) };
}

/**
 * 重なりのない建物を、マップの端をまたぐものも含めてばらまく
 * @param seed 乱数シード
 * @returns 建物
 */
function scatter(seed: number): Rect[] {
  const rng = new GameRandom(seed);
  const usages = ['401', '402', '411', '412', '431', '461', undefined];
  return Array.from({ length: 200 }, (_, i): Rect => {
    const kind = Math.floor(rng.next() * 8);
    return {
      x: (i % 20) * 31 - 12 + rng.next() * 4,
      y: Math.floor(i / 20) * 47 + 100 + rng.next() * 9,
      w: 6 + rng.next() * 20,
      d: 6 + rng.next() * 30,
      usage: usages[Math.floor(rng.next() * usages.length)],
      height: kind > 1 ? 4 + Math.round(rng.next() * 50) : undefined,
      storeys: kind === 1 ? 1 + Math.floor(rng.next() * 9) : undefined,
    };
  }).filter(() => rng.next() < 0.6);
}

/**
 * 点を含むゾーン
 * @param zones ゾーン
 * @param x X 座標
 * @param y Y 座標
 * @returns ゾーン
 */
function zonesAt(zones: ZoningArea[], x: number, y: number): ZoningArea[] {
  return zones.filter(({ polygon: p }) => x > p[0][0] && x < p[2][0] && y > p[0][1] && y < p[2][1]);
}

describe('PLATEAU の集計を、定義どおりの直接計算と突き合わせる', () => {
  it.each([11, 12, 13])('ブロックの役割が全 3,600 か所で一致する（%i）', (seed) => {
    const rects = scatter(seed);
    const { tileRoles = {} } = apply(rects).project;
    const expected: Record<string, Role> = {};
    for (let i = 0; i < COLS * COLS; i++) {
      const [col, row] = [i % COLS, Math.floor(i / COLS)];
      const own = referenceRole(rects, col, row);
      expected[`${col},${row}`] = own.hasData
        ? own.role
        : referenceRole(rects, clamp(col, PLAY), clamp(row, PLAY)).role;
    }
    expect(tileRoles).toEqual(expected);
    expect(new Set(Object.values(tileRoles)).size).toBeGreaterThan(3);
  });

  it.each([21, 22, 23])('区画の役割・高さ倍率・建ぺい率が一致し、同じ属性の区画だけをまとめる（%i）', (seed) => {
    const rects = scatter(seed);
    const { zoningAreas } = apply(rects).project;
    const densities = new Map<ZoningArea, number[]>();
    for (let i = 0; i < 36; i++) {
      const [zx, zy] = [i % 6, Math.floor(i / 6)];
      const [zone, ...others] = zonesAt(zoningAreas, zx * 100 + 50, zy * 100 + 50);
      const { role, multiplier, density } = referenceZone(rects, zx, zy);
      expect(others).toEqual([]);
      expect([zone.archetype, zone.heightMultiplier]).toEqual([role, multiplier]);
      densities.set(zone, [...(densities.get(zone) ?? []), density]);
    }
    for (const [zone, values] of densities) {
      expect(zone.density).toBeCloseTo(values.reduce((s, v) => s + v, 0) / values.length, 1.99);
      const [x, y] = zone.polygon[0];
      expect(zone).toMatchObject({ id: `plateau_${x / 100}_${y / 100}`, priority: 10, seed: 5, biome: 'low' });
    }
  });
});

describe('PLATEAU の集計の細かな決まり', () => {
  it('同じ属性の区画は、横へ伸ばしてから縦へ伸ばした 1 つの矩形にまとめる', () => {
    const { zoningAreas } = apply([]).project;
    expect(zoningAreas).toEqual([
      expect.objectContaining({
        id: 'plateau_0_0',
        archetype: 'plaza',
        heightMultiplier: 1,
        density: 0,
        polygon: [
          [0, 0],
          [600, 0],
          [600, 600],
          [0, 600],
        ],
      }),
    ]);
  });

  it('属性の違う区画を避けて、残りを左上から順に矩形で埋める', () => {
    // (3,2) の区画だけが事務所になる（周りの境界チャンクは、それぞれ最も近いプレイ可能な区画に合わせる）
    const { zoningAreas } = apply([{ x: 310, y: 210, w: 80, d: 80, usage: '401', height: 28.6 }]).project;
    const shapes = zoningAreas.map((z) => [z.id, z.archetype, z.polygon[2]]);
    expect(shapes).toEqual([
      ['plateau_0_0', 'plaza', [300, 600]],
      ['plateau_3_0', 'office', [600, 300]],
      ['plateau_3_3', 'plaza', [600, 600]],
    ]);
    expect(zoningAreas[1]).toMatchObject({ heightMultiplier: 1, density: 0.64 });
  });

  it('高さ・階数の 0 は不明として扱い、報告に数える', () => {
    // 中央値の 12m は、商業ビルで再現できる高さ（16.15m 以上）より低い
    const rects: Rect[] = [
      { x: 210, y: 210, w: 20, d: 20, height: 0, storeys: 0 },
      { x: 240, y: 210, w: 20, d: 20, height: 0, storeys: 4, usage: '999' },
      { x: 270, y: 210, w: 20, d: 20, height: 12, usage: '999' },
      { x: 270, y: 240, w: 20, d: 20, height: 12, usage: '451' },
    ];
    expect(apply(rects).report).toEqual({
      buildings: 4,
      withoutHeight: 1,
      unknownUsages: { '999': 2 },
      clampedZones: 1,
    });
  });

  it('マップに少しでも重なる建物だけを数え、縁に接するだけの建物は除く', () => {
    const size = { w: 20, d: 20, height: 10 };
    const outside = [
      { x: -20, y: 300, ...size },
      { x: 600, y: 300, ...size },
      { x: 300, y: -20, ...size },
      { x: 300, y: 600, ...size },
    ];
    expect(apply(outside).report.buildings).toBe(0);
    const touching = outside.map((r) => ({ ...r, x: clamp(r.x, [-19, 599]), y: clamp(r.y, [-19, 599]) }));
    expect(apply(touching).report.buildings).toBe(4);
  });

  it('再現できる高さから外れた区画を数え、同じ区画を写した境界は重ねて数えない', () => {
    /**
     * 1 区画に商業ビルを建てたときの、外れた区画数
     * @param height 高さ
     * @returns 区画数
     */
    const clampedAt = (height: number) =>
      apply([{ x: 210, y: 210, w: 80, d: 80, usage: '402', height }]).report.clampedZones;
    // 9.7 + 12.9 × (0.5〜2.5) = 16.15〜41.95
    expect([16, 16.2, 41.9, 42].map(clampedAt)).toEqual([1, 0, 0, 1]);
  });

  it('境界チャンクの標高は、最も近いプレイ可能なチャンクに合わせる', () => {
    const base = project((x, y) => (x >= 8 && x < 16 && y >= 8 && y < 16 ? 8 : 0));
    const { chunkBiomes } = apply([], base).project;
    expect(Object.keys(chunkBiomes ?? {})).toHaveLength(9);
    expect(new Set(Object.values(chunkBiomes ?? {}))).toEqual(new Set(['hill']));
    const outer = project((x, y) => (x >= 8 && x < 16 && y >= 8 && y < 16 ? 0 : 99));
    expect(new Set(Object.values(apply([], outer).project.chunkBiomes ?? {}))).toEqual(new Set(['low']));
  });

  it('チャンクの標高は、セルの平均で決める', () => {
    // 64 セル中 32 セルが 16m なら平均 8m
    const half = project((x) => (x % 8 < 4 ? 16 : 0));
    expect(apply([], half).project.chunkBiomes?.['1,1']).toBe('hill');
    const less = project((x, y) => (x % 8 < 4 && !(x === 8 && y === 8) ? 16 : 0));
    expect(apply([], less).project.chunkBiomes?.['1,1']).toBe('low');
  });

  it('プレイ可能な範囲が無い小さなマップでは、建物の無い所を他の場所へ寄せない', () => {
    const small = {
      ...project(),
      spec: { chunksX: 2, chunksY: 2, seed: 5 },
      terrainCells: Array.from({ length: 16 * 16 }, () => ({ z: 0 })),
    } as unknown as MapProject;
    const { tileRoles } = apply([{ x: 200, y: 200, w: 30, d: 30, height: 20, usage: '402' }], small).project;
    expect(tileRoles?.['20,20']).toBe('commercial');
    expect([tileRoles?.['0,0'], tileRoles?.['20,0'], tileRoles?.['0,20']]).toEqual(['plaza', 'plaza', 'plaza']);
  });

  it('区画の役割は、その区画のブロックだけで決める（すぐ下の区画の左上は数えない）', () => {
    // 下の区画の左端 2 ブロック（縦に並ぶ）だけに建てる。上の区画からは建ぺい率 11% で空き地に見える
    const { zoningAreas } = apply([{ x: 200, y: 300, w: 10, d: 20, height: 20, usage: '402' }]).project;
    /**
     * 点を含む区域の役割
     * @param x X 座標
     * @param y Y 座標
     * @returns 役割
     */
    const roleAt = (x: number, y: number) =>
      zoningAreas.find(({ polygon: p }) => x > p[0][0] && x < p[2][0] && y > p[0][1] && y < p[2][1])?.archetype;
    expect(roleAt(250, 350)).toBe('commercial');
    expect(roleAt(250, 250)).toBe('plaza');
  });

  it('マップの右端まで伸びた区画が、次の行の左端の区画とつながらない', () => {
    // 右上と左下の角の区画だけに同じ建物を建てる
    const areas = apply(
      [
        { x: 500, y: 0, w: 100, d: 100, height: 20, usage: '402' },
        { x: 0, y: 100, w: 100, d: 100, height: 20, usage: '402' },
      ],
      project(),
    ).project.zoningAreas;
    for (const { polygon } of areas) {
      for (const [x] of polygon) expect(x).toBeLessThanOrEqual(600);
    }
  });
});
