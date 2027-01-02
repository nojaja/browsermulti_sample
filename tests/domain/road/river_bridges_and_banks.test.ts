import { describe, expect, it } from 'vitest';
import type { Vec2 } from '../../../src/domain/road/centerline';
import type { Sinks } from '../../../src/domain/road/network/NetworkTypes';
import { collectGroundDecks, emitRiverBridgesAndBanks } from '../../../src/domain/road/network/RiverBridges';
import type { RoadLayout } from '../../../src/domain/road/roadLayout';
import type { ViaductBarrierSegment, ViaductPillarBox } from '../../../src/domain/road/viaductStructure';
import type { MapEdge } from '../../../src/domain/schema/mapSchema';
import type { TerrainSurface } from '../../../src/domain/terrain/terrainSurface';
import type { RiverReach } from '../../../src/domain/water/riverNetwork';
import type { RiverLevels } from '../../../src/domain/water/riverSurface';
import { gedge } from '../../helpers/world/roadGraphWorld';

/** 道路・線路と、その中心線（路面の標高つき） */
interface Line {
  edge: MapEdge;
  pts: Vec2[];
  centerZs: number[];
}

/** 川と地形の条件 */
interface Water {
  reaches?: RiverReach[];
  contains?: (x: number, y: number) => boolean;
  surface?: TerrainSurface;
}

/** 4 車線（半幅 6.5m）で、歩道が左 2.5m・右 4.5m の道路 */
const ROAD = gedge('road', 'w', 'e', { sidewalkRight: 'S2_BOULEVARD' });

/**
 * x = 0〜200 を東へ通り、10m ごとに点を持つ線（1m あたり 0.01m 上る）
 * @param y Y 座標
 * @param edge 線
 * @returns 線
 */
function eastward(y: number, edge: MapEdge = ROAD): Line {
  const pts = Array.from({ length: 21 }, (_, i): Vec2 => [i * 10, y]);
  return { edge, pts, centerZs: pts.map(([x]) => x * 0.01) };
}

/**
 * 半幅 8m の川
 * @param line 中心線
 * @param deadEnds 始点・終点が行き止まりか
 * @returns 川
 */
function river(line: Vec2[], deadEnds: [boolean, boolean] = [false, false]): RiverReach {
  return { line, halfWidth: 8, group: 0, deadEnds, quads: [] };
}

/**
 * 線の配置
 * @param lines 線
 * @returns 道路レイアウト
 */
function layoutOf(lines: readonly Line[]): RoadLayout {
  return {
    edges: new Map(lines.map(({ edge, pts }) => [edge.id, { edgeId: edge.id, centerline: pts }])),
  } as unknown as RoadLayout;
}

/**
 * x = 92〜108 を南北に流れる川の中か
 * @param x X 座標
 * @returns 川の中なら true
 */
function isInSouthwardRiver(x: number): boolean {
  return Math.abs(x - 100) < 8;
}

/**
 * 高さの決まった川を作る
 * @param reaches 川
 * @param contains 点が川の中か
 * @returns 川の高さ（川底は -3m）
 */
function levelsOf(reaches: RiverReach[], contains: (x: number, y: number) => boolean): RiverLevels {
  /** @returns 水面の標高 */
  const waterZ = () => -2.4;
  /**
   * 川底の標高
   * @param x X 座標
   * @param y Y 座標
   * @returns 標高（川の外なら null）
   */
  const bedAt = (x: number, y: number) => (contains(x, y) ? -3 : null);
  return { network: { reaches, contains }, waterZ, bedAt };
}

/**
 * 橋と護岸を作る（川は、指定が無ければ x = 92〜108 を南北に流れる。川底は -3m）
 * @param lines 道路・線路
 * @param water 川と地形
 * @returns 壁高欄・橋脚・護岸・頂点
 */
function build(lines: Line[], water: Water = {}) {
  const { reaches = [], contains = isInSouthwardRiver, surface } = water;
  const levels = levelsOf(reaches, contains);
  const [barriers, pillars, verts]: [ViaductBarrierSegment[], ViaductPillarBox[], number[]] = [[], [], []];
  const sinks = { viaductVerts: verts, viaductBarriers: barriers, viaductPillars: pillars } as unknown as Sinks;
  const edges = lines.map(({ edge }) => edge);
  const profiles = new Map(lines.map(({ edge, pts, centerZs }) => [edge.id, { pts, centerZs }]));
  const walls = emitRiverBridgesAndBanks(edges, layoutOf(lines), profiles, levels, surface, sinks);
  return { barriers, pillars, walls, verts };
}

/**
 * 小数の誤差を丸める
 * @param values 値
 * @returns 丸めた値
 */
function round(...values: number[]): number[] {
  return values.map((v) => Math.round(v * 100) / 100);
}

/**
 * 壁高欄の位置と下端の標高
 * @param barriers 壁高欄
 * @returns 壁高欄ごとの [始点 X, 終点 X, Y, 下端]
 */
function barrierRows(barriers: readonly ViaductBarrierSegment[]): number[][] {
  return barriers.map((b) => round(b.x0, b.x1, b.y0, b.zBottom));
}

/**
 * 床版の下面（路面の 0.8m 下）にある三角形の、X と Y の範囲
 * @param verts 頂点
 * @returns 三角形の数と [最小 X, 最大 X, 最小 Y, 最大 Y]
 */
function underside(verts: readonly number[]) {
  const corners = Array.from({ length: verts.length / 3 }, (_, i) => verts.slice(i * 3, i * 3 + 3));
  const triangles = Array.from({ length: corners.length / 3 }, (_, i) => corners.slice(i * 3, i * 3 + 3)).filter((t) =>
    t.every(([x, height]) => Math.abs(height - (x * 0.01 - 0.8)) < 1e-9),
  );
  const [xs, ys] = [0, 2].map((axis) => triangles.flat().map((p) => p[axis]));
  return {
    count: triangles.length,
    range: round(Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)),
  };
}

describe('地上の道路・線路の路面の範囲', () => {
  /**
   * 線 1 本の路面の範囲
   * @param edge 線
   * @returns 中心の Y 座標と半幅（対象外なら undefined）
   */
  const deckOf = (edge: MapEdge): number[] | undefined => {
    const line = eastward(100, edge);
    const deck = collectGroundDecks([edge], layoutOf([line])).get(edge.id);
    return deck && round(deck.pts[0][1], deck.halfWidth);
  };

  it('道路は左右の歩道の外、線路は道床の端までとし、壁高欄の厚さ 0.35m を足す', () => {
    expect(deckOf(ROAD)).toEqual([99, 10.35]);
    expect(deckOf({ ...ROAD, kind: 'rail', roadProfile: 'R1_2L' })).toEqual([100, 3.95]);
  });

  it('高架と川、中心線の無い線は対象にしない', () => {
    expect(deckOf({ ...ROAD, elevationMode: 'viaduct' })).toBeUndefined();
    expect(deckOf({ ...ROAD, kind: 'river' })).toBeUndefined();
    expect(collectGroundDecks([ROAD], layoutOf([])).size).toBe(0);
  });
});

describe('川を渡る橋', () => {
  it('川に掛かる点の 1 つ外まで、壁高欄・床版・橋脚を作る', () => {
    const { barriers, pillars, verts } = build([eastward(100)]);
    expect(barrierRows(barriers)).toEqual([
      [90, 100, 109, 0.95],
      [100, 110, 109, 1.05],
      [90, 100, 89, 0.95],
      [100, 110, 89, 1.05],
    ]);
    expect(underside(verts)).toEqual({ count: 4, range: [90, 110, 88.65, 109.35] });
    expect(pillars).toHaveLength(1);
    expect(round(pillars[0].x, pillars[0].y, pillars[0].zBottom, pillars[0].zTop)).toEqual([100, 99, -3, 0.2]);
  });

  it('壁高欄の外側の面は、路面の端から 0.35m 外に、歩道の側と反対を向けて作る', () => {
    const { verts } = build([eastward(100)]);
    const ys = verts.filter((_, i) => i % 3 === 2);
    expect(round(Math.min(...ys), Math.max(...ys))).toEqual([88.65, 109.35]);
    // 左右の外側の面は、どちらも最初の三角形の始点が違う端になる（表が外を向く）
    const starts = [0, 2].map((k) => round(verts[k * 54], verts[k * 54 + 2]));
    expect(starts).toEqual([
      [90, 109.35],
      [100, 88.65],
    ]);
  });

  it.each<[string, (x: number, y: number) => boolean, number]>([
    ['左の端', (x, y) => x === 100 && y > 105, 109],
    ['右の端', (x, y) => x === 100 && y < 95, 89],
  ])('%sだけが川に掛かる所では、その側の壁高欄と床版を作る', (_label, contains, y) => {
    const { barriers, verts } = build([eastward(100)], { contains });
    expect(barriers.map((b) => b.y0)).toEqual([y, y]);
    expect(underside(verts).count).toBe(4);
  });

  it('道路の端の点だけが川に掛かっても、隣の点までの橋を作る', () => {
    /**
     * 道路の始点の近くだけの川
     * @param x X 座標
     * @returns 川の中なら true
     */
    const isNearStart = (x: number) => x < 5;
    const { barriers } = build([eastward(100)], { contains: isNearStart });
    expect(barriers.map((b) => round(b.x0, b.x1))).toEqual([
      [0, 10],
      [0, 10],
    ]);
  });

  it('離れた 2 本の川には、別々の橋を作る', () => {
    /**
     * 2 本の川の中か
     * @param x X 座標
     * @returns 川の中なら true
     */
    const contains = (x: number) => x === 50 || x === 150;
    const { barriers, verts } = build([eastward(100)], { contains });
    expect(barriers.map((b) => b.x0)).toEqual([40, 50, 140, 150, 40, 50, 140, 150]);
    expect(underside(verts)).toEqual({ count: 8, range: [40, 160, 88.65, 109.35] });
  });

  it('ほかの道路の路面に入る壁高欄だけを省く', () => {
    // 2 本目の路面は y = 104.65〜125.35 で、1 本目の左の壁高欄（109）を覆う。1 本目は 2 本目の右の端（104）を覆う
    const { barriers } = build([eastward(100), eastward(115, { ...ROAD, id: 'road2' })]);
    expect(barriers.map((b) => b.y0)).toEqual([89, 89, 124, 124]);
  });

  it('高架の道路と、路面の標高が無い線には橋を作らない', () => {
    expect(build([eastward(100, { ...ROAD, elevationMode: 'viaduct' })]).verts).toEqual([]);
  });
});

describe('護岸', () => {
  /** x = 100 を南北に、y = 0〜20 だけ流れる川 */
  const SHORT: Vec2[] = [
    [100, 0],
    [100, 20],
  ];

  /**
   * 護岸の壁の両端
   * @param walls 護岸
   * @returns 壁ごとの [始点 X, 始点 Y, 終点 X, 終点 Y]
   */
  const rows = (walls: ReturnType<typeof build>['walls']) => walls.map((w) => round(w.x0, w.y0, w.x1, w.y1));
  /**
   * 岸に沿った、5m ごとの壁
   * @param x X 座標
   * @returns 壁ごとの両端
   */
  const bank = (x: number) => [0, 5, 10, 15].map((y) => [x, y, x, y + 5]);

  it('川の帯の 0.25m 外に、5m ごとに分けた壁を両岸へ立てる', () => {
    const { walls, verts } = build([], { reaches: [river(SHORT)] });
    expect(rows(walls)).toEqual([...bank(91.75), ...bank(108.25)]);
    expect(walls[0]).toMatchObject({ zBottom: -3, zTop: 1, zTop1: 1, batterX: 0, batterY: 0, noRail: true });
    // 壁 1 枚は 4 面 × 三角形 2 枚
    expect(verts).toHaveLength(walls.length * 4 * 6 * 3);
  });

  it('壁の上端は、両端それぞれの地面の 1m 上にする', () => {
    /**
     * 東と南へ上る地面
     * @param x X 座標
     * @param y Y 座標
     * @returns 標高
     */
    const meshHeightAt = (x: number, y: number) => x + y / 10;
    const surface = { meshHeightAt } as unknown as TerrainSurface;
    const [first] = build([], { reaches: [river(SHORT)], surface }).walls;
    expect(round(first.zTop, first.zTop1 ?? NaN)).toEqual([92.75, 93.25]);
  });

  it.each<[string, [boolean, boolean], number[]]>([
    ['始点', [true, false], [0]],
    ['終点', [false, true], [20]],
    ['両方', [true, true], [0, 20]],
  ])('行き止まりの端（%s）を壁でふさぐ', (_label, deadEnds, ends) => {
    const { walls } = build([], { reaches: [river(SHORT, deadEnds)] });
    const caps = rows(walls).filter(([, y0, , y1]) => y0 === y1);
    // 幅 16.5m を 4 等分する
    expect(caps).toEqual(
      ends.flatMap((y) => [91.75, 95.88, 100, 104.13].map((x, i) => [x, y, [95.88, 100, 104.13, 108.25][i], y])),
    );
  });

  it('道路の橋の所には、護岸の壁を立てない', () => {
    const long: Vec2[] = [
      [100, 0],
      [100, 200],
    ];
    const { walls } = build([eastward(100)], { reaches: [river(long)] });
    const west = walls.filter((w) => w.x0 < 100);
    const [before, after] = [west.filter((w) => w.y0 < 100), west.filter((w) => w.y0 >= 100)];
    expect(before[before.length - 1].y1).toBeCloseTo(88.65, 1);
    expect(after[0].y0).toBeCloseTo(109.35, 1);
  });

  it('合流する川の中には壁を立てず、自分の川の壁は残す', () => {
    const main = river([
      [100, 0],
      [100, 100],
    ]);
    const branch = river([
      [100, 50],
      [200, 50],
    ]);
    const { walls } = build([], { reaches: [main, branch] });
    const east = walls.filter((w) => w.x0 === 108.25 && w.x1 === 108.25);
    for (const w of east) expect(Math.min(w.y0, w.y1) >= 57.9 || Math.max(w.y0, w.y1) <= 42.1).toBe(true);
    expect(walls.filter((w) => w.x0 === 91.75)).toHaveLength(20);
    // 支流の壁は、本流の帯（x = 92〜108）の外から始まる
    const branchWalls = walls.filter((w) => w.y0 === w.y1);
    expect(Math.min(...branchWalls.map((w) => w.x0))).toBeCloseTo(108, 1);
  });

  it('川の無いマップでは何も作らない', () => {
    const sinks = { viaductVerts: [], viaductBarriers: [], viaductPillars: [] } as unknown as Sinks;
    const line = eastward(100);
    const profiles = new Map([[ROAD.id, line]]);
    expect(emitRiverBridgesAndBanks([ROAD], layoutOf([line]), profiles, null, undefined, sinks)).toEqual([]);
    expect(sinks.viaductVerts).toEqual([]);
  });
});
