import { describe, expect, it } from 'vitest';
import type { RailStationSpan } from '../../../src/domain/rail/railStations';
import { buildStationStructure, type StationSolid } from '../../../src/domain/rail/stationStructure';
import type { RailStationForm } from '../../../src/domain/schema/mapSchema';

/** 線路の向き・始点・長さ・傾き（斜めに上る線路） */
const DIR = [0.6, 0.8] as const;
const START = [30, 40] as const;
const LENGTH = 100;
const SLOPE = 0.02;
const RAIL_Z = 10;

/** 駅の中の位置（線路に沿った距離・左への横の距離） */
interface Local {
  along: number;
  side: number;
}

/**
 * ワールド座標を、駅の中の位置にする
 * @param p 座標
 * @returns 駅の中の位置
 */
function toLocal(p: readonly [number, number]): Local {
  const [dx, dy] = [p[0] - START[0], p[1] - START[1]];
  return { along: dx * DIR[0] + dy * DIR[1], side: dy * DIR[0] - dx * DIR[1] };
}

/**
 * その位置の線路の標高
 * @param p 座標
 * @returns 標高 [m]
 */
function railZ(p: readonly [number, number]): number {
  return RAIL_Z + SLOPE * toLocal(p).along;
}

/**
 * 斜めの線路の駅を作る
 * @param form 駅の形
 * @returns 部材と看板
 */
function build(form: RailStationForm) {
  const pts: Array<[number, number]> = [0, LENGTH].map((d) => [START[0] + DIR[0] * d, START[1] + DIR[1] * d]);
  const span = { name: '試験', form, pts, halfWidth: 4 } as RailStationSpan;
  return buildStationStructure(span, railZ);
}

/**
 * 小数第 2 位までに丸める（-0 は 0 にする）
 * @param v 値
 * @returns 丸めた値
 */
function round(v: number): number {
  return Math.round(v * 100) / 100 + 0;
}

/**
 * 部材を「横の範囲 | 下面と上面の線路からの高さ」にする（始端と終端で同じ高さになることも確かめる）
 * @param s 部材
 * @returns 断面
 */
function sectionOf(s: StationSolid): string {
  const [a, b, c, d] = s.base.map(toLocal);
  expect([round(a.side), round(b.side)]).toEqual([round(d.side), round(c.side)]);
  const mid = RAIL_Z + (SLOPE * (a.along + d.along)) / 2;
  // 線路に沿った帯は線路の傾きに合わせ、柱・梁は水平にする
  const length = d.along - a.along;
  const rise = length > 1 ? SLOPE * length : 0;
  for (const [from, to] of [s.bottom, s.top]) expect(to - from).toBeCloseTo(rise, 9);
  const heights = [s.bottom, s.top].map(([from, to]) => round((from + to) / 2 - mid));
  return `${round(a.side)}..${round(b.side)} | ${heights.join('..')}`;
}

/**
 * 同じ断面の部材をまとめ、線路に沿った範囲を並べる（続いている部材は 1 つの範囲にする）
 * @param solids 部材
 * @param material 素材
 * @returns 断面ごとの範囲
 */
function layout(solids: StationSolid[], material: string): Record<string, string[]> {
  const out: Record<string, Array<[number, number]>> = {};
  for (const s of solids.filter((v) => v.material === material)) {
    const ranges = (out[sectionOf(s)] ??= []);
    const [from, to] = [round(toLocal(s.base[0]).along), round(toLocal(s.base[3]).along)];
    const last = ranges.at(-1);
    if (last?.[1] === from) last[1] = to;
    else ranges.push([from, to]);
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.map((r) => r.join('-'))]));
}

/**
 * 両側に同じ断面で置いた部材の配置
 * @param near 線路側の縁の横の距離
 * @param far 外側の縁の横の距離
 * @param heights 高さの範囲
 * @param ranges 線路に沿った範囲
 * @returns 断面ごとの範囲
 */
function bothSides(near: number, far: number, heights: string, ranges: string[]): Record<string, string[]> {
  return { [`${near}..${far} | ${heights}`]: ranges, [`${-near}..${-far} | ${heights}`]: ranges };
}

/**
 * 等間隔に並ぶ部材の範囲
 * @param first 最初の中心
 * @param step 間隔
 * @param count 数
 * @param thickness 厚さ
 * @returns 範囲
 */
function row(first: number, step: number, count: number, thickness: number): string[] {
  return Array.from({ length: count }, (_, i) => {
    const at = first + step * i;
    return `${round(at - thickness / 2)}-${round(at + thickness / 2)}`;
  });
}

const PLATFORM_WALL = bothSides(8.32, 8.5, '1.1..2.4', ['0-100']);

describe('駅の部材の寸法（斜めに上る 100m の線路・道床の半幅 4m）', () => {
  it.each(['elevated', 'overtrack'] as const)('%s: ホームは全長に、床・白線・点字ブロックを重ねる', (form) => {
    const { solids } = build(form);
    expect(layout(solids, 'platform')).toEqual(bothSides(3.65, 8.5, '-0.8..1.1', ['0-100']));
    expect(layout(solids, 'edge')).toEqual(bothSides(3.65, 3.85, '1.1..1.12', ['0-100']));
    expect(layout(solids, 'tactile')).toEqual(bothSides(4.45, 4.8, '1.1..1.13', ['0-100']));
  });

  it('高架駅: 中央の 7 割に上屋を架け、1 本おきの柱で線路をまたぐ梁を支える', () => {
    const { solids } = build('elevated');
    expect(layout(solids, 'roof')).toEqual(bothSides(4.9, 8.8, '4.3..4.6', ['15-85']));
    expect(layout(solids, 'skylight')).toEqual(bothSides(6.4, 7.2, '4.6..4.65', ['15-85']));
    expect(layout(solids, 'fascia')).toEqual(bothSides(4.78, 4.9, '4.05..4.65', ['15-85']));
    expect(layout(solids, 'rib')).toEqual(bothSides(4.9, 8.8, '4.6..4.72', row(15, 5, 15, 0.22)));
    // 上屋の範囲 14〜86m に 7 本
    const [first, step] = [14 + 72 / 14, 72 / 7];
    expect(layout(solids, 'steel')).toEqual({
      ...bothSides(6.55, 6.85, '1.1..4.3', row(first, step, 7, 0.3)),
      '-5.3..5.3 | 5.7..6.05': row(first, step * 2, 4, 0.3),
      ...bothSides(5, 5.3, '4.6..6.05', row(first, step * 2, 4, 0.3)),
    });
  });

  it('高架駅: 上屋の外の両端に、壁で囲んだ階段口を開ける', () => {
    const { solids } = build('elevated');
    expect(layout(solids, 'stairs')).toEqual(bothSides(5.7, 7.9, '1.1..1.14', ['5-10', '90-95']));
    expect(layout(solids, 'wall')).toEqual({
      ...PLATFORM_WALL,
      ...bothSides(5.58, 5.7, '1.1..2.1', ['5-10', '90-95']),
    });
  });

  it('人工地盤の駅: 両端 3 割に地盤を架け、2 階建てと平屋の駅舎を載せる', () => {
    const { solids } = build('overtrack');
    expect(layout(solids, 'deck')).toEqual({ '-9.1..9.1 | 6.6..7.4': ['0-30', '70-100'] });
    expect(layout(solids, 'house')).toEqual({
      '-7.3..7.3 | 7.4..14.6': ['5-25'],
      '-7.3..7.3 | 7.4..11': ['80-95'],
    });
    expect(layout(solids, 'glass')).toEqual({
      '-7.36..7.36 | 8.1..10.2': ['5-25', '80-95'],
      '-7.36..7.36 | 11.7..13.8': ['5-25'],
    });
    expect(layout(solids, 'wall')).toEqual({
      ...PLATFORM_WALL,
      ...bothSides(8.92, 9.1, '7.4..8.5', ['0-30', '70-100']),
    });
    expect(layout(solids, 'roof')).toEqual({
      ...bothSides(4.9, 8.8, '4.3..4.6', ['35-65']),
      '-7.9..7.9 | 14.6..14.9': ['5-25'],
      '-7.9..7.9 | 11..11.3': ['80-95'],
    });
    expect(layout(solids, 'skylight')).toEqual({
      ...bothSides(6.4, 7.2, '4.6..4.65', ['35-65']),
      '-2.92..2.92 | 14.9..15.5': ['10-20'],
      '-2.92..2.92 | 11.3..11.9': ['80-90'],
    });
    expect(layout(solids, 'steel')).toEqual({
      ...bothSides(6.55, 6.85, '1.1..4.3', row(36 + 28 / 6, 28 / 3, 3, 0.3)),
      ...bothSides(7.65, 8.15, '1.1..6.6', [...row(5, 10, 3, 0.5), ...row(75, 10, 3, 0.5)]),
    });
  });

  it('人工地盤の駅: 地盤の縁からホームの中央へ、両側の階段が下りる', () => {
    const stairs = build('overtrack').solids.filter((s) => s.material === 'stairs');
    const placed = stairs.map((s) => ({
      base: s.base.map(toLocal).map(({ along, side }) => [round(along), round(side)]),
      bottom: s.bottom.map(round),
      top: s.top.map(round),
    }));
    // 上端は地盤の厚さ（線路から 6.6〜7.4m）、下端はホームの上（1.1〜1.4m）
    const expected = [
      { from: 30, to: 36, bottom: [17.2, 11.82], top: [18, 12.12] },
      { from: 70, to: 64, bottom: [18, 12.38], top: [18.8, 12.68] },
    ].flatMap(({ from, to, bottom, top }) =>
      [1, -1].map((side) => ({
        base: [
          [from, 5.7 * side],
          [from, 8 * side],
          [to, 8 * side],
          [to, 5.7 * side],
        ],
        bottom,
        top,
      })),
    );
    expect(placed).toEqual(expected);
  });

  it('中心線の点が少ない短い駅でも、柱を 2 本は立てる', () => {
    const pts: Array<[number, number]> = [0, 15].map((d) => [START[0] + DIR[0] * d, START[1] + DIR[1] * d]);
    const span = { name: '短', form: 'elevated', pts, halfWidth: 4 } as unknown as RailStationSpan;
    const { solids } = buildStationStructure(span, railZ);
    const columns = layout(solids, 'steel')['6.55..6.85 | 1.1..4.3'];
    // 範囲 2.1〜12.9m の 1/4 と 3/4
    expect(columns).toEqual(row(2.1 + 2.7, 5.4, 2, 0.3));
  });
});

describe('駅名の看板の位置', () => {
  /**
   * 看板を駅の中の位置にする
   * @param form 駅の形
   * @param style 看板の種類
   * @returns 位置・線路からの高さ・向き・大きさ
   */
  function signsOf(form: RailStationForm, style: 'board' | 'gate') {
    return build(form)
      .signs.filter((s) => s.style === style)
      .map((s) => {
        const { along, side } = toLocal([s.x, s.y]);
        // 線路から見て左（+1）・右（-1）のどちらを向くか
        const facing = Math.cos(s.facing) * -DIR[1] + Math.sin(s.facing) * DIR[0];
        return [along, side, s.z - railZ([s.x, s.y]), facing, s.width, s.height].map(round);
      });
  }

  it.each(['elevated', 'overtrack'] as const)('%s: ホームの外側の壁に、線路を向く駅名標を 4 枚ずつ掛ける', (form) => {
    const boards = [1, -1].flatMap((side) => [8, 35, 65, 92].map((at) => [at, 8.27 * side, 2.85, -side, 3.2, 1.05]));
    expect(signsOf(form, 'board')).toEqual(boards);
  });

  it('駅舎の壁の上端に、外を向く駅名の看板を掛ける', () => {
    expect(signsOf('elevated', 'gate')).toEqual([]);
    expect(signsOf('overtrack', 'gate')).toEqual([
      [14, 8.05, 14.25, 1, 9, 1.5],
      [14, -8.05, 14.25, -1, 9, 1.5],
      [87, 8.05, 10.65, 1, 9, 1.5],
      [87, -8.05, 10.65, -1, 9, 1.5],
    ]);
  });
});
