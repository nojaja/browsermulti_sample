import { describe, expect, it } from 'vitest';
import { addExpressway, type ExpresswayPlan } from '../scripts/area/expressway';
import { lineDistance, type Vec } from '../scripts/area/roadGeneralize';
import type { MapEdge, MapNode } from '../src/domain/schema/mapSchema';
import { gedge, gnode } from './helpers/roadGraphWorld';

const PLAYABLE = { minX: 200, minY: 200, maxX: 1000, maxY: 1000 };

/** 走る向きの付いた線（東行き 2 本・西行き 1 本と、東行きから西行きへ折り返す連絡路） */
const WAYS = new Map<number, Vec[]>([
  [
    1,
    [
      [0, 500],
      [500, 500],
    ],
  ],
  [
    2,
    [
      [500, 500],
      [900, 500],
    ],
  ],
  [
    3,
    [
      [900, 512],
      [400, 512],
      [0, 512],
    ],
  ],
  [
    4,
    [
      [500, 500],
      [560, 450],
      [400, 512],
    ],
  ],
]);
const PLAN: ExpresswayPlan = {
  lines: [
    { id: 'east', heightMeters: 20, ways: [1, 2] },
    { id: 'west', heightMeters: 10, ways: [3] },
    { id: 'turn', ways: [4] },
  ],
  ramps: [
    {
      id: 'off',
      name: '試験',
      kind: 'exit',
      line: 'east',
      path: [
        [750, 505],
        [800, 430],
        [815, 330],
      ],
    },
    {
      id: 'on',
      name: '試験',
      kind: 'entrance',
      line: 'west',
      path: [
        [700, 700],
        [800, 600],
        [850, 515],
      ],
    },
  ],
};
const STREETS = {
  nodes: [
    gnode('s1', 820, 325),
    gnode('s2', 300, 320),
    gnode('river', 815, 331),
    gnode('s3', 500, 705),
    gnode('s4', 900, 705),
  ],
  edges: [
    gedge('street', 's1', 's2'),
    gedge('stream', 'river', 's2', { kind: 'river' }),
    gedge('avenue', 's3', 's4', { roadProfile: 'R2_4L' }),
  ],
};

/**
 * 設定の一部を変える
 * @param ramp 出口の変える項目
 * @returns 設定
 */
const withExit = (ramp: object): ExpresswayPlan => ({ ...PLAN, ramps: [{ ...PLAN.ramps[0], ...ramp }] });

describe('首都高の取り込み', () => {
  const graph = addExpressway(STREETS, WAYS, PLAN, PLAYABLE);
  const byId = new Map(graph.edges.map((e) => [e.id, e]));
  const nodeOf = new Map(graph.nodes.map((n) => [n.id, n]));
  /**
   * 線を取り出す
   * @param id 線の ID
   * @returns 線
   */
  const edge = (id: string): MapEdge => byId.get(id) as MapEdge;
  /**
   * 接続点を取り出す
   * @param id 接続点の ID
   * @returns 接続点
   */
  const at = (id: string): MapNode => nodeOf.get(id) as MapNode;

  it('上りと下りを、高さの違う片道 2 車線の一方通行に分ける', () => {
    const decks = graph.edges.filter((e) => e.roadClass === 'expressway' && e.elevationMode === 'viaduct');
    expect(new Set(decks.map((e) => `${e.id.split('_')[1]}:${e.viaductHeightMeters}`))).toEqual(
      new Set(['east:20', 'west:10']),
    );
    for (const e of decks) {
      expect(e).toMatchObject({
        roadProfile: 'R1_2L',
        onewayDirection: 'forward',
        deckProfile: 'smooth',
        kind: 'road',
      });
      // 線の向き = 走る向き
      expect(Math.sign(at(e.to).x - at(e.from).x)).toBe(e.id.includes('east') ? 1 : -1);
    }
  });

  it('連絡路の端で本線を分け、上段から下段へ渡る取付道路にする', () => {
    const turn = edge('expwy_turn_0');
    expect(turn.elevationMode).toBe('ramp');
    expect(turn.viaductHeightMeters).toBeUndefined();
    const heights = [turn.from, turn.to].map((id) =>
      graph.edges.filter((e) => e !== turn && (e.from === id || e.to === id)).map((e) => e.viaductHeightMeters),
    );
    expect(heights).toEqual([
      [20, 20],
      [10, 10],
    ]);
    expect(at(turn.from)).toMatchObject({ x: 500, y: 500, override: 'none' });
  });

  it('防音壁は指定した高架の本線だけ、照明柱は取付道路を含む全部に付ける', () => {
    const [east, ...others] = PLAN.lines;
    const plan: ExpresswayPlan = { ...PLAN, lines: [{ ...east, soundWall: true }, ...others], deckLights: true };
    const decks = addExpressway(STREETS, WAYS, plan, PLAYABLE).edges.filter((e) => e.roadClass === 'expressway');
    expect(decks.filter((e) => e.soundWall).map((e) => e.id.split('_')[1])).toEqual(
      decks.filter((e) => e.id.startsWith('expwy_east')).map(() => 'east'),
    );
    expect(decks.some((e) => e.elevationMode === 'ramp') && decks.every((e) => e.deckLights)).toBe(true);
    expect(graph.edges.some((e) => e.soundWall || e.deckLights)).toBe(false);
  });

  it('出口は本線から交差点へ、入口は道路から本線へ向ける', () => {
    const off = edge('expwy_ramp_off');
    expect(off).toMatchObject({
      elevationMode: 'ramp',
      interchangeName: '試験',
      to: 's1',
      controlPoints: [[800, 430]],
    });
    expect(at(off.from)).toMatchObject({ x: 750, y: 500 });
    const on = edge('expwy_ramp_on');
    expect(at(on.to)).toMatchObject({ x: 850, y: 512 });
    // 近くに交差点が無いので、道路を分けて交差点を作る
    expect(on.from).toBe('expwy_street_on');
    expect(at(on.from)).toMatchObject({ x: 700, y: 705 });
    const avenue = graph.edges.filter((e) => e.from === 's3' || e.to === 's4');
    expect(avenue.map((e) => [e.from, e.to])).toEqual([
      ['s3', 'expwy_street_on'],
      ['expwy_street_on', 's4'],
    ]);
  });

  it('範囲の中の行き止まりを捨て、範囲の少し外で切る', () => {
    const xs = graph.nodes.filter((n) => n.id.startsWith('expwy_n')).map((n) => n.x);
    expect(Math.max(...xs)).toBe(850);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(155);
    expect(Math.min(...xs)).toBeLessThan(161);
  });

  it('元の線からほとんど離れず、出入口がつながらない道路は変えない', () => {
    const lines = [...WAYS.values()];
    for (const e of graph.edges.filter((x) => /^expwy_(east|west|turn)/.test(x.id))) {
      for (const p of e.controlPoints) expect(Math.min(...lines.map((l) => lineDistance(p, l)))).toBeLessThan(0.3);
    }
    expect(graph.nodes.slice(0, 5)).toEqual(STREETS.nodes);
    expect(graph.edges.slice(0, 2)).toEqual(STREETS.edges.slice(0, 2));
  });

  it('設定の誤りを、どの線かが分かる形で知らせる', () => {
    /**
     * 線の設定だけを変えて取り込む
     * @param ways OSM の線の番号
     * @returns 取り込む処理
     */
    const lines = (ways: number[]) => () =>
      addExpressway(STREETS, WAYS, { lines: [{ id: 'east', ways }], ramps: [] }, PLAYABLE);
    expect(lines([1, 99])).toThrow('見つかりません: east（99）');
    expect(lines([2, 1])).toThrow('つながっていません: east（1）');
    expect(() =>
      addExpressway(
        STREETS,
        WAYS,
        withExit({
          path: [
            [750, 700],
            [815, 330],
          ],
        }),
        PLAYABLE,
      ),
    ).toThrow('高架がありません: off');
    expect(() =>
      addExpressway(
        STREETS,
        WAYS,
        withExit({
          path: [
            [750, 505],
            [600, 600],
          ],
        }),
        PLAYABLE,
      ),
    ).toThrow('道路がありません: off');
  });
});
