import { describe, expect, it } from 'vitest';
import type { MapEdge, MapNode, MapProject } from '../../src/domain/schema/mapSchema';
import { buildElevatedNetworks, buildRailEdgePaths, buildRailEdgeTracks } from '../../src/map/V3RuntimeBridge';

const TILE_METERS = 4;

/**
 * 経由点ノード生成
 * @param id ノード ID
 * @param x X (m)
 * @param y Y (m)
 * @param z 高さ (m)
 * @returns ノード
 */
function wp(id: string, x: number, y: number, z = 3): MapNode {
  return { id, x, y, z };
}

/**
 * 高架エッジ生成
 * @param from 始点 ID
 * @param to 終点 ID
 * @param kind エッジ種別
 * @returns viaduct エッジ
 */
function viaduct(from: string, to: string, kind: MapEdge['kind']): MapEdge {
  return {
    id: `${from}__${to}`,
    kind,
    from,
    to,
    geometryType: 'line',
    controlPoints: [],
    elevationMode: 'viaduct',
    roadProfile: 'R1_2L',
    medianStyle: 'none',
    sidewalkLeft: 'S1_STANDARD',
    sidewalkRight: 'S1_STANDARD',
  };
}

/**
 * ノード・エッジだけを持つテストプロジェクト
 * @param nodes ノード
 * @param edges エッジ
 * @returns MapProject
 */
function project(nodes: MapNode[], edges: MapEdge[]): MapProject {
  return {
    version: '3.0',
    spec: {
      id: 'elev',
      name: 'elev',
      description: '',
      chunksX: 1,
      chunksY: 1,
      seed: 1,
      hasCircularTrain: false,
      biomes: [{ id: 'shibuya_neon', name: 'shibuya_neon' }],
    },
    nodes,
    edges,
    zoningAreas: [],
    terrainCells: [],
  };
}

/**
 * 路線 ID で高架ネットワークを引く
 * @param p プロジェクト
 * @returns 路線 ID からネットワークへの対応
 */
function networksById(p: MapProject) {
  return new Map(buildElevatedNetworks(p, TILE_METERS).map((n) => [n.id, n]));
}

describe('V3RuntimeBridge.buildElevatedNetworks: 旧 v2 形式から変換した経由点ノードから高架ネットワークを路線単位で復元する', () => {
  it('経由点は連番の数値順（文字列順ではない）に並び、座標はタイル単位へ変換される', () => {
    const p = project(
      [
        wp('jr_a_loop_wp_10', 400, 40),
        wp('jr_a_loop_wp_2', 80, 40),
        wp('jr_a_loop_wp_0', 0, 40),
        wp('jr_a_loop_wp_1', 40, 40),
      ],
      [viaduct('jr_a_loop_wp_0', 'jr_a_loop_wp_1', 'rail')],
    );
    expect(networksById(p).get('jr_a_loop')?.waypoints).toEqual([
      [0, 10],
      [10, 10],
      [20, 10],
      [100, 10],
    ]);
  });

  it('rail で ID が _loop で終わる路線は外周環状線、それ以外の rail は路線、road は首都高になる', () => {
    const p = project(
      [
        wp('jr_a_loop_wp_0', 0, 0),
        wp('jr_a_loop_wp_1', 40, 0),
        // 中央線: rail エッジは wp_0-wp_1 だけで、wp_2 は孤立していても鉄道として扱う
        wp('chuo_line_wp_0', 0, 80),
        wp('chuo_line_wp_1', 40, 80),
        wp('chuo_line_wp_2', 80, 80),
        // 首都高: ID が _loop で終わっても road なら首都高
        wp('shuto_c1_loop_wp_0', 0, 160),
        wp('shuto_c1_loop_wp_1', 40, 160),
      ],
      [
        viaduct('jr_a_loop_wp_0', 'jr_a_loop_wp_1', 'rail'),
        viaduct('chuo_line_wp_0', 'chuo_line_wp_1', 'rail'),
        viaduct('shuto_c1_loop_wp_0', 'shuto_c1_loop_wp_1', 'road'),
      ],
    );
    const nets = networksById(p);
    expect(nets.get('jr_a_loop')).toMatchObject({ type: 'railway_loop', isOuterBoundary: true });
    expect(nets.get('chuo_line')).toMatchObject({ type: 'railway_line', isOuterBoundary: false });
    expect(nets.get('shuto_c1_loop')).toMatchObject({ type: 'expressway_2l', isOuterBoundary: false });
  });

  it('2 点以上の路線だけを復元し、1 点の路線・路線 ID が空の経由点・通常ノードは対象外にする', () => {
    const p = project(
      [
        wp('short_wp_0', 0, 0),
        wp('short_wp_1', 40, 0),
        wp('lonely_wp_0', 0, 40),
        wp('_wp_0', 0, 80),
        wp('_wp_1', 40, 80),
        wp('ab', 0, 120),
        wp('ac', 40, 120),
      ],
      [],
    );
    expect([...networksById(p).keys()]).toEqual(['short']);
  });

  it('高架オフセットは先頭経由点の高さを 0.5m 段で丸め、最低 1 段とする', () => {
    const p = project(
      [wp('high_wp_0', 0, 0, 6), wp('high_wp_1', 40, 0, 0), wp('low_wp_0', 0, 40, 0), wp('low_wp_1', 40, 40, 6)],
      [],
    );
    const nets = networksById(p);
    expect(nets.get('high')?.elevationOffset).toBe(12);
    expect(nets.get('low')?.elevationOffset).toBe(1);
  });
});

describe('鉄道エッジから線路を作る', () => {
  const [a, b, c] = [wp('a', 0, 0, 2), wp('b', 100, 0, 6), wp('c', 200, 0, 10)];

  /**
   * a から b への地上の線路
   * @param patch 上書きする値
   * @returns エッジ
   */
  function rail(patch: Partial<MapEdge> = {}): MapEdge {
    return { ...viaduct('a', 'b', 'rail'), id: 'ab', elevationMode: 'ground', ...patch };
  }

  it('駅の配置に使う線路は、制御点を通り、両端とも経由点のエッジと端の無いエッジを除く', () => {
    const nodes = [a, b, c, wp('jr_wp_0', 0, 50), wp('jr_wp_1', 50, 50)];
    const edges = [
      rail({ controlPoints: [[50, 9]] }),
      rail({ id: 'plain', controlPoints: undefined as unknown as MapEdge['controlPoints'], roadProfile: 'R1_1L' }),
      rail({ id: 'joins', from: 'jr_wp_1', to: 'c' }),
      rail({ id: 'restored', from: 'jr_wp_0', to: 'jr_wp_1' }),
      rail({ id: 'noStart', from: 'missing' }),
      rail({ id: 'noEnd', to: 'missing' }),
      rail({ id: 'road', kind: 'road' }),
    ];
    expect(buildRailEdgePaths(project(nodes, edges))).toEqual([
      {
        edgeId: 'ab',
        points: [
          { x: 0, y: 0 },
          { x: 50, y: 9 },
          { x: 100, y: 0 },
        ],
        closed: false,
        trackCount: 2,
      },
      {
        edgeId: 'plain',
        points: [
          { x: 0, y: 0 },
          { x: 100, y: 0 },
        ],
        closed: false,
        trackCount: 1,
      },
      {
        edgeId: 'joins',
        points: [
          { x: 50, y: 50 },
          { x: 200, y: 0 },
        ],
        closed: false,
        trackCount: 2,
      },
    ]);
  });

  it('地形の無いマップでは、両端のノードの高さを結んだ高さに線路を置く', () => {
    const [track] = buildRailEdgeTracks(project([a, b], [rail({ roadProfile: 'R1_1L' })]));
    expect(track.points.length).toBeGreaterThanOrEqual(2);
    for (const p of track.points) expect(p.z).toBeCloseTo(2 + p.x * 0.04, 6);
  });

  it('トンネルかどうかは、線路の中央の地面の高さと比べて決める', () => {
    // 中央の地面は 4m。2m 以上低ければトンネル
    /**
     * 指定した高さに敷いた線路がトンネルになるか
     * @param customHeightMeters 線路の高さ [m]
     * @returns トンネルか
     */
    const depth = (customHeightMeters: number) =>
      buildRailEdgeTracks(project([a, b], [rail({ elevationMode: 'custom', customHeightMeters })]))[0]
        .segmentStructures?.[0].tunnel ?? false;
    expect([depth(1.9), depth(2.1), depth(3.9)]).toEqual([true, false, false]);
  });

  it('人工地盤の下の駅だけをトンネルとして扱う', () => {
    /**
     * 上書きした種類のエッジがトンネルになるか
     * @param patch 上書きする値
     * @returns トンネルか
     */
    const structureOf = (patch: Partial<MapEdge>) =>
      buildRailEdgeTracks(project([a, b], [rail(patch)]))[0].segmentStructures?.[0]?.tunnel ?? false;
    expect(structureOf({ kind: 'station', stationForm: 'overtrack' })).toBe(true);
    expect(structureOf({ kind: 'station', stationForm: 'elevated' })).toBe(false);
    expect(structureOf({ kind: 'rail', stationForm: 'overtrack' })).toBe(false);
  });

  it('引いた向きが逆のエッジも 1 本の路線につなぎ、線路の無いマップでは何も作らない', () => {
    const edges = [rail(), rail({ id: 'cb', from: 'c', to: 'b' })];
    const tracks = buildRailEdgeTracks(project([a, b, c], edges));
    expect(tracks).toHaveLength(2);
    const xs = tracks[0].points.map((p) => p.x);
    expect([Math.min(...xs), Math.max(...xs)]).toEqual([expect.closeTo(0, 3), expect.closeTo(200, 3)]);
    for (const p of tracks[0].points) expect(p.z).toBeCloseTo(2 + p.x * 0.04, 1);
    expect(buildRailEdgeTracks(project([a, b], [rail({ kind: 'road' })]))).toEqual([]);
  });

  /**
   * 単線の路線の ID・環状線か・通る点（ノードと制御点だけ）
   * @param nodes ノード
   * @param edges [ID, 始点, 終点] の列
   * @returns 路線ごとの「ID: 点 → 点」
   */
  function lines(nodes: MapNode[], edges: Array<[string, string, string]>): string[] {
    const single = edges.map(([id, from, to]) => rail({ id, from, to, roadProfile: 'R1_1L' }));
    const names = new Map(nodes.map((n) => [`${n.x},${n.y}`, n.id]));
    return buildRailEdgeTracks(project(nodes, single)).map(({ id, closed, points }) => {
      const passed = points.map((q) => names.get(`${Math.round(q.x)},${Math.round(q.y)}`)).filter(Boolean);
      return `${id}${closed ? ' 環状' : ''}: ${passed.join(' ')}`;
    });
  }

  it('高架は地面からの高さ、高さの指定がある線路はその高さに置く', () => {
    /**
     * a から b への単線の、両端の高さ
     * @param patch 上書きする値
     * @returns [a の高さ, b の高さ, 高架か]
     */
    const heights = (patch: Partial<MapEdge>) => {
      const [track] = buildRailEdgeTracks(project([a, b], [rail({ roadProfile: 'R1_1L', ...patch })]));
      const z = track.points.map((q) => Number(q.z?.toFixed(6)));
      return [z[0], z[z.length - 1], track.segmentStructures?.[0].viaduct ?? false];
    };
    expect(heights({ elevationMode: 'viaduct', viaductHeightMeters: 10 })).toEqual([12, 16, true]);
    expect(heights({ elevationMode: 'custom', customHeightMeters: 3.5 })).toEqual([3.5, 3.5, false]);
    expect(heights({ elevationMode: 'custom' })).toEqual([2, 6, false]);
    // 高架でなければ、残っている高架の高さは使わない
    expect(heights({ viaductHeightMeters: 10 })).toEqual([2, 6, false]);
  });

  it('曲がった線路の高さは、始点から終点へ点の順に変わる', () => {
    const edge = rail({ roadProfile: 'R1_1L', geometryType: 'line', controlPoints: [[50, 60]] });
    const [track] = buildRailEdgeTracks(project([a, b], [edge]));
    const last = track.points.length - 1;
    expect(last).toBeGreaterThanOrEqual(2);
    track.points.forEach((q, i) => expect(q.z).toBeCloseTo(2 + (4 * i) / last, 6));
  });

  it('行き止まりの線路から、引いた向きで路線をたどる', () => {
    const nodes = [a, b, c, wp('d', 300, 0)];
    // 真ん中の線路が先に並んでいても、端の線路から始める
    expect(
      lines(nodes, [
        ['bc', 'b', 'c'],
        ['ab', 'a', 'b'],
        ['cd', 'c', 'd'],
      ]),
    ).toEqual(['ab: a b c d']);
    // 端の線路が外向きなら、残りの線路はその手前に、向きをそろえて並べる
    expect(
      lines(nodes, [
        ['bc', 'b', 'c'],
        ['ba', 'b', 'a'],
        ['dc', 'd', 'c'],
      ]),
    ).toEqual(['ba: d c b a']);
  });

  it('輪になった線路は環状線にし、行き止まりのある路線と分ける', () => {
    const nodes = [a, b, wp('t', 50, 80), wp('p', 500, 0), wp('q', 600, 0)];
    expect(
      lines(nodes, [
        ['ab', 'a', 'b'],
        ['tb', 't', 'b'],
        ['ta', 't', 'a'],
        ['pq', 'p', 'q'],
      ]).sort(),
    ).toEqual(['ab 環状: a b t', 'pq: p q']);
    // 1 本で輪になる線路
    const loop = rail({
      id: 'loop',
      to: 'a',
      roadProfile: 'R1_1L',
      controlPoints: [
        [60, 0],
        [60, 60],
      ],
    });
    const [track] = buildRailEdgeTracks(project([a], [loop]));
    expect([track.id, track.closed, track.points.length >= 3]).toEqual(['loop', true, true]);
  });

  it('交わる線路は、長さに関係なく、まっすぐ続くものどうしをつなぐ', () => {
    const nodes = [wp('o', 0, 0), wp('w', -400, 0), wp('e', 30, 5), wp('n', -20, -30), wp('s', 10, 500)];
    const expected = ['ow: w o e', 'on: n o s'];
    /**
     * 路線の向きによらない書き方
     * @param line 「ID: 点 → 点」
     * @returns 両端の名前を並べたもの
     */
    const ends = (line: string) => line.replace(/.*: /, '').split(' ').sort().join('');
    const patterns: Array<Array<[string, string, string]>> = [
      [
        ['ow', 'o', 'w'],
        ['oe', 'o', 'e'],
        ['on', 'o', 'n'],
        ['os', 'o', 's'],
      ],
      [
        ['os', 's', 'o'],
        ['oe', 'e', 'o'],
        ['ow', 'o', 'w'],
        ['on', 'n', 'o'],
      ],
    ];
    for (const edges of patterns) expect(lines(nodes, edges).map(ends).sort()).toEqual(expected.map(ends).sort());
  });
});
