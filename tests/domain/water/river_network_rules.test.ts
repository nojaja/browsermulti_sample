import { describe, expect, it } from 'vitest';
import type { MapEdge, MapNode } from '../../../src/domain/schema/mapSchema';
import { getRiverNetwork, type RiverNetwork } from '../../../src/domain/water/riverNetwork';

/** 試験用のノードの位置 */
const POSITIONS = {
  a: [0, 0],
  b: [100, 0],
  c: [200, 0],
  d: [300, 0],
  up: [200, 100],
  far: [0, 500],
  far2: [100, 500],
  // b のすぐ隣（0.5m と 0.4m）
  half: [100.5, 0],
  tiny: [100.4, 0],
} as const;
type NodeId = keyof typeof POSITIONS;

/**
 * 端のノードの組から川を作る
 * @param rivers 川ごとの始点・終点・川幅
 * @returns 川の帯
 */
function riversOf(rivers: ReadonlyArray<readonly [string, string, number?]>): RiverNetwork | null {
  const nodes = (Object.keys(POSITIONS) as NodeId[]).map((id): MapNode => ({
    id,
    x: POSITIONS[id][0],
    y: POSITIONS[id][1],
    z: 0,
  }));
  const edges = rivers.map(
    ([from, to, riverWidthMeters], i) =>
      ({
        id: `e${i}`,
        kind: 'river',
        from,
        to,
        geometryType: 'line',
        controlPoints: [],
        riverWidthMeters,
      }) as unknown as MapEdge,
  );
  return getRiverNetwork(nodes, edges);
}

/**
 * 川ごとの始点と終点の X
 * @param net 川の帯
 * @returns 始点と終点の X
 */
function endsOf(net: RiverNetwork | null): Array<[number, number]> {
  return (net?.reaches ?? []).map(({ line }) => [line[0][0], line[line.length - 1][0]]);
}

describe('河川エッジをつなぐ規則', () => {
  it.each<[string, Array<[string, string]>]>([
    [
      'すべて同じ向き',
      [
        ['a', 'b'],
        ['b', 'c'],
        ['c', 'd'],
      ],
    ],
    [
      '真ん中から並ぶ',
      [
        ['b', 'c'],
        ['a', 'b'],
        ['c', 'd'],
      ],
    ],
    [
      '真ん中だけ逆向き',
      [
        ['c', 'b'],
        ['a', 'b'],
        ['c', 'd'],
      ],
    ],
    [
      '端が逆向き',
      [
        ['b', 'a'],
        ['b', 'c'],
        ['d', 'c'],
      ],
    ],
  ])('%sでも、端から端まで重なりなく 1 本になる', (_label, rivers) => {
    const net = riversOf(rivers);
    expect(net?.reaches).toHaveLength(1);
    const [{ line, deadEnds }] = net?.reaches ?? [];
    const xs = line.map((p) => p[0]);
    const step = Math.sign(xs[1] - xs[0]);
    expect(xs.every((x, i) => i === 0 || Math.sign(x - xs[i - 1]) === step)).toBe(true);
    expect([Math.min(...xs), Math.max(...xs)]).toEqual([0, 300]);
    expect(line.every((p) => p[1] === 0)).toBe(true);
    expect(deadEnds).toEqual([true, true]);
  });

  it('できた線の向きは、最初のエッジの向きになる', () => {
    expect(
      endsOf(
        riversOf([
          ['a', 'b'],
          ['b', 'c'],
        ]),
      ),
    ).toEqual([[0, 200]]);
    expect(
      endsOf(
        riversOf([
          ['b', 'a'],
          ['b', 'c'],
        ]),
      ),
    ).toEqual([[200, 0]]);
  });

  it('川幅が変わるノードでは分ける（続いているので、行き止まりにはしない）', () => {
    const net = riversOf([
      ['a', 'b', 20],
      ['b', 'c', 30],
    ]);
    expect(net?.reaches.map((r) => [r.halfWidth, r.deadEnds])).toEqual([
      [10, [true, false]],
      [15, [false, true]],
    ]);
  });

  it('3 本が集まるノードではつながない', () => {
    const net = riversOf([
      ['a', 'c'],
      ['c', 'd'],
      ['c', 'up'],
    ]);
    expect(net?.reaches.map((r) => r.deadEnds)).toEqual([
      [true, false],
      [false, true],
      [false, true],
    ]);
  });

  it('輪になった川は、行き止まりの無い 1 本になる', () => {
    const net = riversOf([
      ['a', 'c'],
      ['c', 'up'],
      ['up', 'a'],
    ]);
    expect(net?.reaches).toHaveLength(1);
    expect(net?.reaches[0].deadEnds).toEqual([false, false]);
  });

  it('長さが 0.5m 以下のエッジと、端のノードが無いエッジは川にしない', () => {
    expect(riversOf([['b', 'half']])).toBeNull();
    expect(riversOf([['a', 'missing']])).toBeNull();
    expect(riversOf([['missing', 'a']])).toBeNull();
    // 短いエッジは、隣の川の行き止まりの判定にも数えない
    expect(
      riversOf([
        ['a', 'b'],
        ['b', 'tiny'],
      ])?.reaches.map((r) => r.deadEnds),
    ).toEqual([[true, true]]);
  });
});

describe('水面の高さをそろえる川のまとまり', () => {
  /**
   * 同じ番号の川を同じ文字で表す
   * @param net 川の帯
   * @returns 川ごとの文字
   */
  function groupsOf(net: RiverNetwork | null): string {
    const ids = (net?.reaches ?? []).map((r) => r.group);
    return ids.map((g) => 'ABCDE'[[...new Set(ids)].indexOf(g)]).join('');
  }

  it('ノードを共有する川は同じ番号、離れた川は別の番号になる', () => {
    expect(
      groupsOf(
        riversOf([
          ['a', 'c'],
          ['c', 'd'],
          ['c', 'up'],
          ['far', 'far2'],
        ]),
      ),
    ).toBe('AAAB');
    expect(
      groupsOf(
        riversOf([
          ['far', 'far2'],
          ['a', 'b', 20],
          ['b', 'c', 30],
        ]),
      ),
    ).toBe('ABB');
  });

  it('後から来た川が、離れていた 2 本をつなぐと、すべて同じ番号になる', () => {
    expect(
      groupsOf(
        riversOf([
          ['a', 'b', 10],
          ['c', 'd', 10],
          ['b', 'c', 40],
        ]),
      ),
    ).toBe('AAA');
    expect(
      groupsOf(
        riversOf([
          ['a', 'b', 10],
          ['far', 'far2', 10],
          ['c', 'd', 10],
          ['b', 'c', 40],
        ]),
      ),
    ).toBe('ABAA');
  });
});
