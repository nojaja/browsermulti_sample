import { describe, expect, it } from 'vitest';
import {
  type BusStopEdgeSlot,
  busStopCurbStrips,
  busStopMarkingPolygons,
  busStopMarkingShape,
  overlapsBusStopDiamond,
  planBusStops,
  planEdgeBusStopSlots,
} from '../../../src/domain/road/busStops';
import type { PlacedMarkingShape, Vec2 } from '../../../src/domain/road/roadMarkings';
import { srgbHexToLinear } from '../../../src/domain/road/roadMarkings';
import type { MapEdge, MapNode } from '../../../src/domain/schema/mapSchema';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';
import { createTestMapProject } from '../../helpers/world/testMapProject';

/**
 * 片側 2 車線（車道の半幅 6.5m）の道路のバス停
 * @param length 道路の長さ
 * @param extra 追加の指定
 * @param extra.oneway 一方通行の向き
 * @param extra.sidewalks 左右の歩道の幅
 * @param extra.line 中心線
 * @returns [進行方向, 区画の中心の弧長] の並び
 */
function stopsOn(
  length: number,
  extra: { oneway?: MapEdge['onewayDirection']; sidewalks?: [number, number]; line?: Vec2[] } = {},
): Array<[number, number]> {
  const { oneway, sidewalks = [2.5, 2.5], line } = extra;
  return planEdgeBusStopSlots('e', 'R2_4L', length, true, oneway, sidewalks, line).map((s) => [s.dir, s.zoneCenterS]);
}

/**
 * 東へ進み、途中で折れる中心線
 * @param bends 折れる位置の弧長と、向きの変化 [度]
 * @returns 全長 200m の折れ線
 */
function bentLine(...bends: Array<[number, number]>): Vec2[] {
  const out: Vec2[] = [[0, 0]];
  let [at, angle] = [0, 0];
  for (const [s, turn] of [...bends, [200, 0]]) {
    const [x, y] = out[out.length - 1];
    out.push([x + Math.cos(angle) * (s - at), y + Math.sin(angle) * (s - at)]);
    at = s;
    angle += (turn * Math.PI) / 180;
  }
  return out;
}

describe('バス停の位置', () => {
  // 端から 22m 空け、区画の本体 12m と、後ろに付くテーパー 3.5m が入る 59.5m が最短
  it.each<{ name: string; length: number; stops: Array<[number, number]> }>([
    { name: '最短に足りなければ置かない', length: 59.4, stops: [] },
    {
      name: '最短ちょうどなら両側に置く',
      length: 59.5,
      stops: [
        [1, 31.5],
        [-1, 28],
      ],
    },
    {
      name: '反対側を 60m ずらす余地が無ければ、ずらさない',
      length: 119.4,
      stops: [
        [1, 31.5],
        [-1, 28],
      ],
    },
    {
      name: '余地がちょうどあれば、反対側を 60m ずらす',
      length: 119.5,
      stops: [
        [1, 31.5],
        [-1, 88],
      ],
    },
    {
      name: '120m おきに置く',
      length: 179.5,
      stops: [
        [1, 31.5],
        [1, 151.5],
        [-1, 88],
      ],
    },
  ])('$name（$length m）', ({ length, stops }) => {
    expect(stopsOn(length)).toEqual(stops);
  });

  it('標識柱は区画の前端から 0.8m 手前、区画は縁石に沿わせる', () => {
    const [ahead, back] = planEdgeBusStopSlots('e', 'R2_4L', 60, true, undefined, [3, 2.5]);
    expect(ahead).toMatchObject({ edgeId: 'e', dir: 1, curbOffset: -6.5, sidewalkWidth: 2.5 });
    expect(back).toMatchObject({ edgeId: 'e', dir: -1, curbOffset: 6.5, sidewalkWidth: 3 });
    expect([ahead.poleS, ahead.bayCenterOffset]).toEqual([expect.closeTo(36.7, 9), expect.closeTo(-5.4, 9)]);
    expect([back.poleS, back.bayCenterOffset]).toEqual([expect.closeTo(22.8, 9), expect.closeTo(5.4, 9)]);
  });

  it('歩道が 1.5m に満たない側と、一方通行の逆の側には置かない', () => {
    expect(stopsOn(60, { sidewalks: [1.5, 1.4] })).toEqual([[-1, 28]]);
    expect(stopsOn(60, { sidewalks: [1.4, 1.5] })).toEqual([[1, 31.5]]);
    expect(stopsOn(60, { oneway: 'forward' })).toEqual([[1, 31.5]]);
    expect(stopsOn(60, { oneway: 'backward' })).toEqual([[-1, 28]]);
  });

  it('地上の 4 車線以上の道路だけに置く', () => {
    /**
     * 60m の道路に置くバス停の数
     * @param profile 道路の断面
     * @param ground 地上の道路か
     * @returns 数
     */
    const count = (profile: MapEdge['roadProfile'], ground = true) =>
      planEdgeBusStopSlots('e', profile, 60, ground, undefined, [2.5, 2.5]).length;
    expect([count('R1_1L'), count('R1_2L'), count('R2_4L'), count('R3_4L_MED'), count('R4_6L_MED')]).toEqual([
      0, 0, 2, 2, 2,
    ]);
    expect(count('R2_4L', false)).toBe(0);
  });
});

describe('曲がる道路のバス停', () => {
  /**
   * 一方通行の 200m の道路の、最初のバス停が残るか
   * @param oneway 向き
   * @param bends 折れる位置と角度
   * @returns 残れば true
   */
  const kept = (oneway: 'forward' | 'backward', ...bends: Array<[number, number]>) => {
    const first = oneway === 'forward' ? 31.5 : 88;
    return stopsOn(200, { oneway, line: bentLine(...bends) }).some(([, s]) => s === first);
  };

  it('折れる角度の合計が 8° までなら置く（逆向きの折れも足す）', () => {
    expect([7.9, -7.9, 8.1, -8.1].map((deg) => kept('forward', [30, deg]))).toEqual([true, true, false, false]);
    expect(kept('forward', [26, 3.9], [34, -3.9])).toBe(true);
    expect(kept('forward', [26, 4.1], [34, -4.1])).toBe(false);
  });

  it('区画とテーパーの範囲の外で折れる分には置く', () => {
    // 順方向は 22〜37.5m、逆方向は 82〜97.5m に区画とテーパーが掛かる
    expect([21.9, 22.1, 37.4, 37.6].map((s) => kept('forward', [s, 20]))).toEqual([true, false, false, true]);
    expect([81.9, 82.1, 97.4, 97.6].map((s) => kept('backward', [s, 20]))).toEqual([true, false, false, true]);
  });

  it('中心線の指定が無ければ、曲がりを調べない', () => {
    expect(stopsOn(60, { line: undefined })).toHaveLength(2);
  });
});

describe('マップのバス停', () => {
  /** (10, 20) から向き (0.6, 0.8) へ 100m の道路 */
  const NODES: MapNode[] = [gnode('a', 10, 20), gnode('b', 70, 100)];
  /**
   * マップのバス停
   * @param edges エッジ
   * @returns バス停
   */
  const plan = (...edges: MapEdge[]) =>
    planBusStops({ ...createTestMapProject({ chunksX: 1, chunksY: 1 }), nodes: NODES, edges }, (x, y) => x + 2 * y);

  it('標識柱を縁石の 0.45m 外へ、車道を向けて立て、停車位置を区画の中心にする', () => {
    const stops = plan(gedge('e', 'a', 'b', { sidewalkLeft: 'S5_WATERFRONT' }));
    const rows = stops.map((s) => [s.poleX, s.poleY, s.poleZ, s.bayCenterX, s.bayCenterY, s.poleAngle, s.headingRad]);
    const expected = [
      [37.58, 45.19, 127.96, 33.22, 41.96, Math.atan2(0.6, -0.8), Math.atan2(0.8, 0.6)],
      [18.12, 42.41, 102.94, 22.48, 45.64, Math.atan2(-0.6, 0.8), Math.atan2(-0.8, -0.6)],
    ];
    expect(rows).toEqual(expected.map((row) => row.map((v) => expect.closeTo(v, 9))));
    expect(stops.map((s) => [s.edgeId, s.dir, s.sidewalkWidth])).toEqual([
      ['e', 1, 2.5],
      ['e', -1, 3],
    ]);
  });

  it('線路・高架・端のノードが無い道路には置かない', () => {
    expect(
      plan(
        gedge('rail', 'a', 'b', { kind: 'rail' }),
        gedge('high', 'a', 'b', { elevationMode: 'viaduct' }),
        gedge('lost', 'a', 'none'),
      ),
    ).toEqual([]);
    expect(plan(gedge('e', 'a', 'b', { onewayDirection: 'backward' })).map((s) => s.dir)).toEqual([-1]);
  });
});

describe('バス停の路面標示', () => {
  /** 100m の所を中心とする順方向のバス停 */
  const AHEAD: BusStopEdgeSlot = {
    edgeId: 'e',
    dir: 1,
    zoneCenterS: 100,
    poleS: 105.2,
    bayCenterOffset: -5.4,
    curbOffset: -6.5,
    sidewalkWidth: 2.5,
  };
  const BACK: BusStopEdgeSlot = { ...AHEAD, dir: -1, bayCenterOffset: 5.4, curbOffset: 6.5 };

  it('枠・斜線・文字の形', () => {
    const polys = busStopMarkingPolygons();
    expect(polys.map((p) => p.map((q) => q.map((v) => Math.round(v * 1000) / 1000 + 0)))).toMatchSnapshot();
    expect(busStopMarkingShape(BACK)).toEqual({ kind: 'bus_stop', s: 100, offset: 5.4, dir: -1, polys });
  });

  it('縁石側の帯は、黄色から始めて 2m ごとに灰色と交互にする', () => {
    const [yellow, gray] = [0xf2c94c, 0xb8bcc0].map(srgbHexToLinear);
    const strips = busStopCurbStrips(AHEAD);
    expect(strips.map((s) => [s.kind, s.s0, s.s1])).toEqual(
      [94, 96, 98, 100, 102, 104].map((s) => ['bus_stop_curb', s, s + 2]),
    );
    expect(strips.map((s) => s.color0)).toEqual([yellow, gray, yellow, gray, yellow, gray]);
    expect(strips.map((s) => s.color1)).toEqual(strips.map((s) => s.color0));
    for (const s of strips) expect([s.o0, s.o1]).toEqual([-6.5, expect.closeTo(-6.32, 9)]);
    for (const s of busStopCurbStrips(BACK)) expect([s.o0, s.o1]).toEqual([expect.closeTo(6.32, 9), 6.5]);
  });

  /**
   * ひし形の標示を、バス停と重なるために除くか
   * @param slot バス停
   * @param s ひし形の弧長
   * @param extra 上書きする項目
   * @returns 除くなら true
   */
  const removed = (slot: BusStopEdgeSlot, s: number, extra: Partial<PlacedMarkingShape> = {}) => {
    const shape: PlacedMarkingShape = { kind: 'diamond', s, offset: slot.bayCenterOffset, dir: slot.dir, polys: [] };
    return overlapsBusStopDiamond({ ...shape, ...extra }, [{ ...slot, dir: slot.dir === 1 ? -1 : 1 }, slot]);
  };

  it('ひし形（前後 2.5m と余白 1m）が、区画とテーパーの範囲に触れれば除く', () => {
    expect([86.9, 87, 109.5, 109.6].map((s) => removed(AHEAD, s))).toEqual([false, true, true, false]);
    expect([90.4, 90.5, 113, 113.1].map((s) => removed(BACK, s))).toEqual([false, true, true, false]);
  });

  it('横に 3.7m を超えて離れたひし形と、ひし形以外の標示は残す', () => {
    expect([-9, -1.75, -1.65, 1].map((offset) => removed(AHEAD, 100, { offset }))).toEqual([true, true, false, false]);
    expect(removed(AHEAD, 100, { kind: 'bus_stop' })).toBe(false);
    const wrongWay: PlacedMarkingShape = { kind: 'diamond', s: 100, offset: -5.4, dir: -1, polys: [] };
    expect([overlapsBusStopDiamond(wrongWay, [AHEAD]), overlapsBusStopDiamond(wrongWay, [])]).toEqual([false, false]);
  });
});
