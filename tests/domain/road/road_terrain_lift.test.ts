import { describe, expect, it } from 'vitest';
import type { Vec2 } from '../../../src/domain/road/centerline';
import { type LiftedLine, liftLineOverTerrain } from '../../../src/domain/road/network/TerrainClearance';
import { SUB_CELL_METERS, type TerrainSurface } from '../../../src/domain/terrain/terrainSurface';

type Height = (x: number, y: number) => number;

/**
 * サブ区画の角の高さを式で決めた地形メッシュ
 * @param height 位置 → 高さ
 * @returns 地形
 */
function meshOf(height: Height): TerrainSurface {
  const s = SUB_CELL_METERS;
  /**
   * サブ区画の四隅の高さ
   * @param i 列
   * @param j 行
   * @returns [北西, 北東, 南西, 南東]
   */
  const subQuadCorners = (i: number, j: number): number[] => [
    height(i * s, j * s),
    height(i * s + s, j * s),
    height(i * s, j * s + s),
    height(i * s + s, j * s + s),
  ];
  /**
   * 1 枚の平面とはみなさない
   * @returns なし
   */
  const planeOver = (): null => null;
  return { subQuadCorners, planeOver } as unknown as TerrainSurface;
}

/**
 * x = 6.25m の線だけが 3m 高い尾根（左右 6.25m で裾が 0m になる）
 * @param x X
 * @returns 高さ
 */
const ridge: Height = (x) => (x === SUB_CELL_METERS ? 3 : 0);

/**
 * 横に傾かない路面
 * @returns 0
 */
const level: LiftedLine['tiltAt'] = () => 0;

/**
 * X 軸に沿った高さ 0m の中心線を、幅 6m の帯で地形の上まで上げる
 * @param xs 中心線の点の X
 * @param height 地形の高さ
 * @param extra 中心線の条件
 * @returns 上げた後の高さ
 */
function lifted(xs: number[], height: Height, extra: Partial<LiftedLine> = {}): number[] {
  const line: LiftedLine = {
    pts: xs.map((x): Vec2 => [x, 0]),
    zs: xs.map(() => 0),
    tiltAt: level,
    fixed: [false, false],
    ...extra,
  };
  liftLineOverTerrain(meshOf(height), line, [[-3, 3]]);
  return line.zs;
}

/**
 * 高さの並びが期待どおりか確かめる
 * @param actual 実際の高さ
 * @param expected 期待する高さ
 */
function expectHeights(actual: number[], expected: number[]): void {
  expect(actual).toHaveLength(expected.length);
  for (const [i, z] of expected.entries()) expect(actual[i]).toBeCloseTo(z, 6);
}

describe('中心線の点と点の間にある尾根', () => {
  it.each<[string, number[], [boolean, boolean], number[]]>([
    ['両端を同じだけ上げる', [0, 12.5], [false, false], [3, 3]],
    ['始点の口元は動かさず、終点だけで尾根に届かせる', [0, 12.5], [true, false], [0, 6]],
    ['終点の口元は動かさず、始点だけで尾根に届かせる', [0, 12.5], [false, true], [6, 0]],
    ['両端とも口元なら動かさない', [0, 12.5], [true, true], [0, 0]],
    ['途中の区間は、両端が口元でも上げる', [-12.5, 0, 12.5, 25], [true, true], [0, 3, 3, 0]],
  ])('%s', (_label, xs, fixed, expected) => {
    expectHeights(lifted(xs, ridge, { fixed }), expected);
  });

  it('地形より高い路面は動かさない', () => {
    expectHeights(lifted([0, 12.5], ridge, { zs: [3, 3] }), [3, 3]);
  });
});

describe('横に傾いた路面', () => {
  /**
   * 道路を横切る向きに上る斜面
   * @param _x X
   * @param y Y
   * @returns 高さ
   */
  const slope: Height = (_x, y) => y * 0.5;

  /**
   * 斜面と同じ傾き
   * @param p 位置
   * @returns 中心線からの高さの差
   */
  const sameTilt: LiftedLine['tiltAt'] = (p) => slope(...p);

  it('水平な路面は、高い側の縁が斜面に潜らない所まで上げる（縁の高さの 2 倍は超えない）', () => {
    const zs = lifted([0, 12.5], slope);
    expect(Math.min(...zs)).toBeGreaterThanOrEqual(1.5 - 0.001);
    expect(Math.max(...zs)).toBeLessThan(3);
  });

  it('斜面と同じ傾きの路面は、縁の高さとの差があっても上げない', () => {
    expectHeights(lifted([0, 12.5], slope, { tiltAt: sameTilt }), [0, 0]);
  });
});

describe('斜めに走る路面', () => {
  /** 向き (0.8, 0.6) に進む中心線 */
  const PTS: Vec2[] = [
    [3, 5],
    [19, 17],
    [35, 29],
  ];

  /**
   * 両方向に傾いた 1 枚の平面
   * @param x X
   * @param y Y
   * @returns 高さ
   */
  const plane: Height = (x, y) => 2 + x * 0.3 - y * 0.2;

  it('路面と同じ平面の地形なら、点と点の間のどこでも突き抜けとみなさない', () => {
    const zs = PTS.map(([x, y]) => plane(x, y));
    const line: LiftedLine = {
      pts: PTS,
      zs: [...zs],
      /**
       * 平面と中心線の高さの差
       * @param p 位置
       * @param i 中心線の点の番号
       * @returns 高さの差
       */
      tiltAt: (p, i) => plane(...p) - zs[i],
      fixed: [false, false],
    };
    liftLineOverTerrain(meshOf(plane), line, [[-3, 4]]);
    expectHeights(line.zs, zs);
  });

  it.each([
    ['始点の左', 0, -1],
    ['始点の右', 0, 1],
    ['終点の左', 1, -1],
    ['終点の右', 1, 1],
  ])('%s の角だけが地面より低い路面を、その角が地面に届くまで上げる', (_label, end, side) => {
    const pts: Vec2[] = [
      [1, 3],
      [5, 3],
    ];
    const line: LiftedLine = {
      pts,
      zs: [1, 1],
      /**
       * 1 つの角だけを 2m 下げる傾き
       * @param p 位置
       * @param i 中心線の点の番号
       * @returns 高さの差
       */
      tiltAt: (p, i) => (i === end && Math.sign(p[1] - 3) === side ? -2 : 0),
      fixed: [false, false],
    };
    liftLineOverTerrain(
      meshOf(() => 0),
      line,
      [[-1, 1]],
    );
    expect(line.zs[end]).toBeGreaterThanOrEqual(2 - 0.001);
    expect(line.zs[end]).toBeLessThan(2.5);
    expect(line.zs[1 - end]).toBeLessThan(2);
  });
});
