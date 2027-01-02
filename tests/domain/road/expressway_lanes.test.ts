/**
 * 高速道路の車線網: 道路の向き・左右・車線数・高さが変わっても、つなぎ方が同じ規則に従うこと（npc_vehicle_ai.md §7.7）
 */
import { describe, expect, it } from 'vitest';
import { buildExpresswayLanes, type ExpresswayLanes } from '../../../src/domain/road/expresswayLanes';
import { buildLaneNetwork, type LanePath } from '../../../src/domain/road/laneNetwork';
import type { MapEdge, MapNode } from '../../../src/domain/schema/mapSchema';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';

type Place = (x: number, y: number) => [number, number];

/**
 * 高速道路の線（片道 2 車線の一方通行）
 * @param id ID
 * @param from 始点
 * @param to 終点
 * @param extra 追加項目
 * @returns エッジ
 */
const deck = (id: string, from: string, to: string, extra: Partial<MapEdge> = {}): MapEdge =>
  gedge(id, from, to, {
    roadClass: 'expressway',
    roadProfile: 'R1_2L',
    onewayDirection: 'forward',
    elevationMode: 'viaduct',
    viaductHeightMeters: 10,
    ...extra,
  });

/**
 * 車線網を作る（無ければ失敗）
 * @param nodes ノード
 * @param edges エッジ
 * @returns 車線網
 */
function lanesOf(nodes: MapNode[], edges: MapEdge[]): ExpresswayLanes {
  const lanes = buildExpresswayLanes(nodes, edges, buildLaneNetwork(nodes, edges));
  if (!lanes) throw new Error('高速道路の車線網がありません');
  return lanes;
}

/**
 * 車線から接続路を通って進める先の車線
 * @param paths 経路
 * @param id 車線
 * @returns 先の車線の ID（並べ替え済み）
 */
function outs(paths: Map<string, LanePath>, id: string): string[] {
  const next = paths.get(id)?.next ?? [];
  return next
    .map((n) => {
      const path = paths.get(n);
      return path?.kind === 'connector' ? path.next[0] : n;
    })
    .sort();
}

/**
 * 接続路の一覧
 * @param paths 経路
 * @returns 接続路
 */
const connectorsOf = (paths: Map<string, LanePath>): LanePath[] =>
  [...paths.values()].filter((p) => p.kind === 'connector');

/** 東行きの本線を基準にした、道路の置き方（回しても左右は変わらない） */
const TURNS: Array<[string, Place]> = [
  ['東', (x, y) => [x, y]],
  ['南', (x, y) => [600 - y, x]],
  ['西', (x, y) => [800 - x, 600 - y]],
  ['北', (x, y) => [y, 800 - x]],
  ['南東', (x, y) => [600 + x * 0.8 - y * 0.6, x * 0.6 + y * 0.8]],
  ['北東', (x, y) => [x * 0.6 + y * 0.8, 800 - x * 0.8 + y * 0.6]],
];

/**
 * 本線の片側に、出口か入口の枝が付いた道路
 * @param place 点の置き方
 * @param side 枝の側（-1 = 左、1 = 右）
 * @param isExit 出口か（違えば入口）
 * @returns 車線網
 */
function forkLanes(place: Place, side: number, isExit: boolean): ExpresswayLanes {
  const nodes = [
    gnode('A', ...place(100, 300)),
    gnode('J', ...place(400, 300)),
    gnode('B', ...place(700, 300)),
    gnode('R', ...place(isExit ? 650 : 150, 300 + side * 110)),
  ];
  const branch = isExit ? deck('ramp', 'J', 'R') : deck('ramp', 'R', 'J');
  return lanesOf(nodes, [deck('in', 'A', 'J'), deck('out', 'J', 'B'), branch]);
}

describe('合流と分岐の車線のつなぎ方', () => {
  const cases = TURNS.flatMap(([name, place]) =>
    ([-1, 1] as const).map((side) => ({ name, place, side, label: side < 0 ? '左' : '右', near: side < 0 ? 0 : 1 })),
  );

  it.each(cases)('$name 向きの本線の$label への分岐は、寄った側の車線だけから入る', ({ place, side, near }) => {
    const { paths } = forkLanes(place, side, true).deck;
    expect(outs(paths, `in>J#${near}`)).toEqual([`out>B#${near}`, `ramp>R#${near}`]);
    expect(outs(paths, `in>J#${1 - near}`)).toEqual([`out>B#${1 - near}`]);
  });

  it.each(cases)('$name 向きの本線へ$label から合流する線は、寄った側の車線へ入る', ({ place, side, near }) => {
    const { paths } = forkLanes(place, side, false).deck;
    expect([0, 1].map((i) => outs(paths, `ramp>J#${i}`))).toEqual([[`out>B#${near}`], [`out>B#${near}`]]);
    expect([0, 1].map((i) => outs(paths, `in>J#${i}`))).toEqual([['out>B#0'], ['out>B#1']]);
  });
});

describe('高速道路どうしの継ぎ目', () => {
  /** まっすぐ並んだ 3 つの点 */
  const LINE = [gnode('A', 100, 300), gnode('J', 400, 300), gnode('B', 700, 340)];

  it('1 車線に減る所では、2 車線とも残る車線へ入り、2 本の経路が譲り合う', () => {
    const { paths } = lanesOf(LINE, [deck('in', 'A', 'J'), deck('out', 'J', 'B', { roadProfile: 'R1_1L' })]).deck;
    expect([0, 1].map((i) => outs(paths, `in>J#${i}`))).toEqual([['out>B#0'], ['out>B#0']]);
    const [a, b] = connectorsOf(paths);
    expect([a.mergeIds, b.mergeIds]).toEqual([[b.id], [a.id]]);
  });

  it('高さの違う床版の間は、進んだ割合に比例して高さをつなぐ', () => {
    const { paths } = lanesOf(LINE, [deck('in', 'A', 'J'), deck('out', 'J', 'B', { viaductHeightMeters: 20 })]).deck;
    const connectors = connectorsOf(paths);
    expect(connectors).toHaveLength(2);
    for (const c of connectors) {
      expect(c.lifts).toHaveLength(c.cum.length);
      for (const [i, s] of c.cum.entries()) expect(c.lifts?.[i]).toBeCloseTo(10 + (10 * s) / c.length, 6);
    }
  });

  it('高速道路でない高架だけの道路では作らない', () => {
    const edges = [deck('in', 'A', 'J', { roadClass: undefined }), deck('out', 'J', 'B', { roadClass: undefined })];
    expect(buildExpresswayLanes(LINE, edges, buildLaneNetwork(LINE, edges))).toBeNull();
  });
});

describe('街との出入口', () => {
  /** 出口 off と入口 on が、街の交差点 X・S に付く道路 */
  const nodes = [
    gnode('D', 100, 300),
    gnode('X', 300, 300),
    gnode('E', 420, 300),
    gnode('N', 300, 180),
    gnode('P', 300, 420),
    gnode('S', 500, 500),
    gnode('W', 380, 500),
    gnode('U', 700, 500),
    gnode('V', 500, 380),
  ];
  const ramp = { elevationMode: 'ramp' } as const;
  const edges = [
    deck('off', 'D', 'X', ramp),
    gedge('xE', 'X', 'E', { roadProfile: 'R1_2L' }),
    gedge('xN', 'X', 'N'),
    gedge('xP', 'X', 'P'),
    deck('on', 'S', 'U', ramp),
    gedge('sW', 'W', 'S'),
    gedge('sV', 'V', 'S'),
  ];
  const { deck: net } = lanesOf(nodes, edges);
  const connectors = connectorsOf(net.paths);

  it('出口と入口の接続路は、曲がり方に合った向きを持ち、折り返しにしない', () => {
    /**
     * 線から線への曲がり方
     * @param from 入る線
     * @param to 出る線
     * @returns 曲がり方（重複なし）
     */
    const turns = (from: string, to: string) => [
      ...new Set(
        connectors.filter((c) => c.id.startsWith(`${from}>`) && c.next[0].startsWith(`${to}>`)).map((c) => c.turn),
      ),
    ];
    expect(turns('off', 'xE')).toEqual(['straight']);
    expect(turns('off', 'xN')).toEqual(['left']);
    expect(turns('off', 'xP')).toEqual(['right']);
    expect(turns('sW', 'on')).toEqual(['straight']);
    expect(turns('sV', 'on')).toEqual(['left']);
  });

  it('左へ曲がる車は、左の車線からだけ出入りする', () => {
    const left = connectors.filter((c) => c.turn === 'left').map((c) => [c.id.split('@')[0], c.next[0]]);
    expect(left).toEqual([
      ['off>X#0', 'xN>N#0'],
      ['sV>S#0', 'on>U#0'],
    ]);
  });

  it('街の車線へ入る接続路は、高速道路の合流としては扱わない', () => {
    const toStreet = connectors.filter((c) => !net.paths.has(c.next[0]));
    expect(toStreet.length).toBeGreaterThan(2);
    expect(toStreet.every((c) => c.mergeIds === undefined)).toBe(true);
  });
});
