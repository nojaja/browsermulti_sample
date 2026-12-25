import { describe, expect, it } from 'vitest';
import type { Vec2 } from '../src/domain/road/centerline';
import {
  buildEdgeCenterlineEntry,
  buildGroundEdgeZAt,
  cumulativeLengths,
  edgeParamAt,
  projectCenterlineZ,
  sliceByDistance,
} from '../src/domain/road/network/CenterlineProfile';
import type { GroundNodeLevel, TerrainRef } from '../src/domain/road/network/NetworkTypes';
import type { LayoutEdge } from '../src/domain/road/roadLayout';
import type { MapEdge } from '../src/domain/schema/mapSchema';
import type { TerrainSurface } from '../src/domain/terrain/terrainSurface';
import { gedge, gnode } from './helpers/roadGraphWorld';

/** 道路の中心から外縁までの距離 [m]（車道 3.25 + 歩道 2.5 / 4.5、複線の道床 3.2 + 0.4） */
const LEFT = 5.75;
const RIGHT = 7.75;
const RAIL = 3.6;

type Height = (x: number, y: number) => number;

/**
 * 地形の高さを式で決める
 * @param heightAt 位置 → 高さ
 * @returns 地形
 */
function terrainOf(heightAt: Height): TerrainRef {
  return { surface: { heightAt, meshHeightAt: heightAt } as unknown as TerrainSurface };
}

/**
 * 平らな地面
 * @returns 0
 */
const flat: Height = () => 0;

/**
 * 交差点の路面
 * @param zAt 位置 → 高さ
 * @returns 標高モデル
 */
const level = (zAt: (p: Vec2) => number): GroundNodeLevel => ({ zAt });

/** 道路の条件 */
interface ProfileCase {
  height?: Height;
  terrain?: TerrainRef;
  /** 始点のノードの高さ */
  fromZ?: number;
  /** 口元から口元までの長さ */
  len?: number;
  edge?: Partial<MapEdge>;
  from?: GroundNodeLevel;
  to?: GroundNodeLevel;
}

/**
 * X 軸に沿った道路（ノードは 0m と 10m の高さ。両端を 20m ずつ交差点に譲る）の中心線を作る
 * @param c 条件
 * @returns 中心線
 */
function profileOf(c: ProfileCase) {
  const len = c.len ?? 60;
  const base: Vec2[] = [
    [0, 0],
    [len, 0],
  ];
  const centerline: Vec2[] = [
    [-20, 0],
    [len + 20, 0],
  ];
  const le: LayoutEdge = { edgeId: 'e', centerline, trimStart: 20, trimEnd: 20, base };
  const levels = new Map<string, GroundNodeLevel>();
  if (c.from) levels.set('A', c.from);
  if (c.to) levels.set('B', c.to);
  return buildEdgeCenterlineEntry(
    gedge('e', 'A', 'B', { roadProfile: 'R1_2L', ...c.edge }),
    [gnode('A', -20, 0, { z: c.fromZ ?? 0 }), gnode('B', len + 20, 0, { z: 10 })],
    le,
    c.terrain ?? terrainOf(c.height ?? flat),
    new Map(),
    levels,
  );
}

/**
 * 高さの並びが期待どおりか確かめる
 * @param actual 実際の高さ
 * @param expected 期待する高さ
 */
function expectHeights(actual: number[], expected: number[]): void {
  expect(actual).toHaveLength(expected.length);
  for (const [i, z] of expected.entries()) expect(actual[i]).toBeCloseTo(z, 9);
}

/**
 * 0 で埋めた 11 点（60m の道路を 6m ごとに分けた数）の高さに、一部だけ値を入れる
 * @param values 番号ごとの高さ
 * @returns 高さの並び
 */
function heights(values: Record<number, number>): number[] {
  return Array.from({ length: 11 }, (_, i) => values[i] ?? 0);
}

describe('中心線の弧長と切り出し', () => {
  const pts: Vec2[] = [
    [0, 0],
    [10, 0],
    [10, 10],
    [10, 40],
  ];
  const cum = cumulativeLengths(pts);

  it('各点までの長さを足し上げる', () => {
    expect(cum).toEqual([0, 10, 20, 50]);
  });

  it.each<[number, number, Vec2[]]>([
    [
      5,
      30,
      [
        [5, 0],
        [10, 0],
        [10, 10],
        [10, 20],
      ],
    ],
    [
      9.9,
      20.1,
      [
        [9.9, 0],
        [10, 0],
        [10, 10],
        [10, 10.1],
      ],
    ],
    [
      9.96,
      20.04,
      [
        [9.96, 0],
        [10, 10.04],
      ],
    ],
  ])('%f〜%f m の間を切り出し、端から 5cm 以内の点は省く', (s0, s1, expected) => {
    const out = sliceByDistance(pts, cum, s0, s1);
    expectHeights(out.flat(), expected.flat());
  });

  it.each<[Vec2, number]>([
    [[4, 3], 4],
    [[12, 5], 20],
    [[-5, 1], 0],
    [[11, 60], 60],
  ])('点 %j の高さは、中心線の最も近い所から求める', (p, z) => {
    expect(projectCenterlineZ(pts, [0, 10, 30, 60], p)).toBeCloseTo(z, 9);
  });
});

describe('地形に沿わない道路の高さ', () => {
  it('地形が無ければ、両端のノードの高さを全長の割合で結ぶ', () => {
    const { centerZs, surfaceAt, cum } = profileOf({ terrain: {}, from: level(() => 50), to: level(() => 50) });
    expectHeights(
      centerZs,
      cum.map((c) => (c + 20) / 10),
    );
    expect(surfaceAt?.([30, 4])).toBeCloseTo(5, 9);
    // 4m から 10m へ、全長 100m で上る
    expectHeights(
      profileOf({ terrain: {}, fromZ: 4 }).centerZs,
      cum.map((c) => 4 + (c + 20) * 0.06),
    );
  });

  it('取付道路は、口元から口元までで高架の高さまで上る', () => {
    const { centerZs, surfaceAt } = profileOf({ edge: { elevationMode: 'ramp' } });
    expect(centerZs[0]).toBe(0);
    expect(centerZs[5]).toBeCloseTo(centerZs[10] / 2, 9);
    expect(centerZs[10]).toBeGreaterThan(3);
    expect(surfaceAt).toBeUndefined();
  });

  it('割合は、取付道路では口元から、ほかでは交差点の中心から測る', () => {
    const le = { trimStart: 20 } as LayoutEdge;
    const ramp = gedge('r', 'A', 'B', { elevationMode: 'ramp' });
    expect(edgeParamAt(ramp, le, 15, 100, 60)).toBe(0.25);
    expect(edgeParamAt(ramp, le, 0, 100, 0)).toBe(0);
    expect(edgeParamAt(gedge('g', 'A', 'B'), le, 15, 100, 60)).toBe(0.35);
    expect(edgeParamAt(gedge('g', 'A', 'B'), le, 90, 100, 60)).toBe(1);
  });
});

describe('地上の道路の高さ', () => {
  it.each<[string, Partial<MapEdge>, number]>([
    ['左の歩道の外縁', {}, LEFT],
    ['左の半分', {}, LEFT / 2],
    ['中央', {}, 0],
    ['右の半分', {}, -RIGHT / 2],
    ['右の歩道の外縁', {}, -RIGHT],
    ['線路の道床の左端', { kind: 'rail' }, RAIL],
    ['線路の道床の右端', { kind: 'rail' }, -RAIL],
  ])('横断面の最も高い所に合わせる（%s）', (_label, extra, at) => {
    /**
     * 道路に沿った高さ 5m の細い盛り上がり
     * @param _x X
     * @param y Y
     * @returns 地形の高さ
     */
    const bump: Height = (_x, y) => (Math.abs(y - at) < 0.01 ? 5 : 0);
    const edge = { sidewalkLeft: 'S1_STANDARD', sidewalkRight: 'S2_BOULEVARD', ...extra } as const;
    const { centerZs } = profileOf({ edge, height: bump });
    expectHeights(
      centerZs,
      Array.from({ length: 11 }, () => 5),
    );
  });

  it('交差点の口元から 16m で、交差点の高さから地形の高さへなめらかに移る', () => {
    const high = level(() => 8);
    expectHeights(profileOf({ from: high }).centerZs, heights({ 0: 8, 1: 5.46875, 2: 1.25 }));
    expectHeights(profileOf({ to: high }).centerZs, heights({ 10: 8, 9: 5.46875, 8: 1.25 }));
    expectHeights(profileOf({ from: high, to: high, len: 12 }).centerZs, [8, 0, 8]);
  });

  it('交差点が地形より低くても、地形には潜らせない', () => {
    expectHeights(profileOf({ from: level(() => -3) }).centerZs, heights({}));
  });

  describe('6m ごとの点の間にある尾根', () => {
    const J = level(() => 0);
    /**
     * 高さ 3m の細い尾根
     * @param at 尾根の X
     * @returns 地形の高さ
     */
    const ridge =
      (at: number): Height =>
      (x) =>
        Math.abs(x - at) < 0.1 ? 3 : 0;

    it.each<[string, number, Omit<ProfileCase, 'height'>, Record<number, number>]>([
      ['両端を同じだけ上げる', 2, {}, { 0: 3, 1: 3 }],
      ['交差点の口元は動かさず、反対の端を 2 倍まで上げる', 2, { from: J }, { 1: 6 }],
      ['口元から遠い尾根なら、届く分だけ上げる', 4, { from: J }, { 1: 4.5 }],
      ['終点の口元も動かさない', 58, { to: J }, { 9: 6 }],
      ['終点の口元から遠い尾根', 56, { to: J }, { 9: 4.5 }],
      ['途中の区間は、交差点があっても両端を上げる', 32, { from: J, to: J }, { 5: 3, 6: 3 }],
    ])('%s', (_label, at, c, expected) => {
      expectHeights(profileOf({ ...c, height: ridge(at) }).centerZs, heights(expected));
    });

    it('尾根は 2m ごとに調べ、その間だけの細い尾根では上げない', () => {
      expectHeights(profileOf({ height: ridge(33) }).centerZs, heights({}));
    });

    it('両端とも口元なら、どちらも動かさない', () => {
      expectHeights(profileOf({ from: J, to: J, len: 6, height: ridge(2) }).centerZs, [0, 0]);
    });
  });
});

describe('道路の横方向の傾き', () => {
  const tilted = level((p) => p[1] * 0.1);

  it.each<[Vec2, number]>([
    [[0, 2], 0.2],
    [[-5, 2], 0.2],
    [[6, 2], 0.2 * 0.68359375],
    [[9, -2], -0.2 * (1 - (9 / 16) ** 2 * (3 - 18 / 16))],
    [[20, 2], 0],
  ])('交差点の傾きへ、口元から 16m の間でなめらかに合わせる（%j）', (p, z) => {
    expect(profileOf({ from: tilted }).surfaceAt?.(p)).toBeCloseTo(z, 9);
    expect(profileOf({ to: tilted }).surfaceAt?.([60 - p[0], p[1]])).toBeCloseTo(z, 9);
  });

  it('交差点につながらない道路や、地形の無い道路は傾けない', () => {
    expect(profileOf({}).surfaceAt?.([0, 2])).toBe(0);
    expect(profileOf({ terrain: {}, from: tilted }).surfaceAt?.([0, 2])).toBeCloseTo(2, 9);
  });

  it('中心線の点ごとの高さにも、同じ傾きを足す', () => {
    const { pts, cum } = profileOf({});
    const zAt = buildGroundEdgeZAt(
      pts,
      cum,
      pts.map((_, i) => i),
      tilted,
      undefined,
    );
    expect(zAt([6, 2], 1)).toBeCloseTo(1 + 0.2 * 0.68359375, 9);
    expect(zAt([60, 2], 10)).toBe(10);
  });
});
