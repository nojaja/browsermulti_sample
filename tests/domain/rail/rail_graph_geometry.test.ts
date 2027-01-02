import { describe, expect, it } from 'vitest';
import { collectRailSharpAngleWarnings, minRailAngleAroundNode } from '../../../src/domain/rail/railAngle';
import { buildRailLineTracks, pairRailArms } from '../../../src/domain/rail/railLines';
import { collectStationSites, placeTrainStations, type RailPath } from '../../../src/domain/rail/trainStations';
import {
  buildRailArcLengths,
  findRailTrackById,
  isOutsideSafeArea,
  projectTrainArcDistance,
  type RailTrack,
  type RailTrackPoint,
  resolveRailSpawn,
  sampleRailTrackAtDistance,
} from '../../../src/domain/rail/trainTracks';
import type { MapEdge } from '../../../src/domain/schema/mapSchema';
import { gedge, gnode } from '../../helpers/world/roadGraphWorld';

/**
 * 線路のエッジ
 * @param id ID
 * @param from 始点
 * @param to 終点
 * @param controlPoints 途中の点
 * @returns エッジ
 */
const rail = (id: string, from: string, to: string, controlPoints: MapEdge['controlPoints'] = []): MapEdge =>
  gedge(id, from, to, { kind: 'rail', controlPoints });

describe('線路の曲がり角の検査', () => {
  /** 中心 C から、東・北東（45 度）・西へ 100m 離れたノード */
  const nodes = [gnode('C', 0, 0), gnode('E', 100, 0), gnode('NE', 100, 100), gnode('W', -100, 0)];

  it('120 度より鋭い組を、すべて報告する（道路は数えない）', () => {
    const edges = [rail('e', 'C', 'E'), rail('ne', 'NE', 'C'), rail('w', 'C', 'W'), gedge('road', 'C', 'NE')];
    const warnings = collectRailSharpAngleWarnings(nodes, edges);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatchObject({
      code: 'RAIL_SHARP_ANGLE',
      nodeId: 'C',
      edgeId: 'e',
      otherEdgeId: 'ne',
      x: 0,
      y: 0,
    });
    expect(warnings[0].angleDeg).toBeCloseTo(45, 9);
  });

  it('途中の点があれば、ノードにいちばん近い点の向きで測る', () => {
    const straight = rail('w', 'C', 'W');
    // 中心のすぐ隣の点は東にあるので、西の線路とまっすぐつながる（その先で西へ回り込んでも数えない）
    const viaEast = [
      [50, 0],
      [-60, 90],
      [-70, 90],
      [-80, 90],
    ] as MapEdge['controlPoints'];
    expect(collectRailSharpAngleWarnings(nodes, [straight, rail('out', 'C', 'NE', viaEast)])).toEqual([]);
    expect(collectRailSharpAngleWarnings(nodes, [straight, rail('in', 'NE', 'C', [...viaEast].reverse())])).toEqual([]);
    const backward = [[-50, 1]] as MapEdge['controlPoints'];
    expect(collectRailSharpAngleWarnings(nodes, [straight, rail('back', 'C', 'E', backward)])).toHaveLength(1);
  });

  it('相手のノードが無い線路や、長さの無い線路は数えない', () => {
    const edges = [rail('e', 'C', 'E'), rail('lost', 'C', 'none'), rail('zero', 'C', 'C0')];
    expect(collectRailSharpAngleWarnings([...nodes, gnode('C0', 0, 0)], edges)).toEqual([]);
  });

  describe('ノードの周りの最も鋭い角', () => {
    // A - B - C と進み、C で 45 度に折り返して D へ。D から先 E は 90 度に曲がる
    const line = [
      gnode('A', 0, 0),
      gnode('B', 100, 0),
      gnode('C', 200, 0),
      gnode('D', 100, 100),
      gnode('E', 0, 0),
      gnode('R', 150, 50),
    ];
    const edges = [rail('ab', 'A', 'B'), rail('bc', 'B', 'C'), rail('cd', 'C', 'D'), rail('de', 'D', 'E')];

    it.each([
      ['A', 180],
      ['B', 45],
      ['C', 45],
      ['D', 45],
      ['E', 90],
    ])('ノード %s は、自分と線路でつながる隣のノードだけを見る（%i 度）', (id, deg) => {
      expect(minRailAngleAroundNode(line, edges, id)).toBeCloseTo(deg, 9);
    });

    it('道路だけでつながる隣は見ない', () => {
      const roads = [gedge('r1', 'R', 'C'), gedge('r2', 'D', 'R')];
      expect(minRailAngleAroundNode(line, [...edges, ...roads], 'R')).toBe(180);
    });
  });
});

describe('線路のつなぎ方の細部', () => {
  it('ちょうど直角の組は作らない', () => {
    expect(
      pairRailArms([
        { edgeId: 'e', trackCount: 2, dir: [1, 0] },
        { edgeId: 's', trackCount: 2, dir: [0, 1] },
        { edgeId: 'e2', trackCount: 2, dir: [1, 0] },
      ]),
    ).toEqual([]);
  });

  it('候補が多くても、まっすぐな組から順に選ぶ', () => {
    /**
     * 線路の端
     * @param deg 向き [度]
     * @returns 端
     */
    const at = (deg: number) => {
      const rad = (deg * Math.PI) / 180;
      return { edgeId: `a${deg}`, trackCount: 2, dir: [Math.cos(rad), Math.sin(rad)] as [number, number] };
    };
    expect(pairRailArms([at(0), at(100), at(130), at(178), at(290)])).toEqual([
      ['a0', 'a178'],
      ['a100', 'a290'],
    ]);
  });

  it.each<[string, number[], number[][]]>([
    [
      '最後の区間だけ 1 本',
      [2, 2, 2, 1],
      [
        [0, 0],
        [15, -1.6],
        [101.6, -1.6],
        [101.6, 101.6],
        [15, 101.6],
        [0, 100],
      ],
    ],
    [
      '最初の区間だけ 1 本',
      [1, 2, 2, 2],
      [
        [0, 0],
        [100, 0],
        [101.6, 15],
        [101.6, 101.6],
        [-1.6, 101.6],
        [-1.6, 15],
      ],
    ],
  ])('環状線は、継ぎ目をまたいで隣の区間へ寄せる（%s）', (_label, counts, expected) => {
    const corners = [
      [0, 0],
      [100, 0],
      [100, 100],
      [0, 100],
    ].map(([x, y]) => ({ x, y }));
    const sections = counts.map((trackCount, i) => ({ points: [corners[i], corners[(i + 1) % 4]], trackCount }));
    const tracks = buildRailLineTracks('r', sections, true);
    expect(tracks).toHaveLength(1);
    const points = tracks[0].points.map((p) => [p.x, p.y]);
    expect(points).toHaveLength(expected.length);
    for (const [i, [x, y]] of expected.entries()) {
      expect(points[i][0]).toBeCloseTo(x, 9);
      expect(points[i][1]).toBeCloseTo(y, 9);
    }
  });
});

describe('駅の場所', () => {
  it('隣り合う区画を塊にまとめ、斜めに接するだけの区画は分ける', () => {
    // 十字形（中心 4,4）・斜めに接する区画・両端が先に並ぶ横長（中央で 1 つにつながる）
    const keys = ['3,4', '4,4', '5,4', '4,3', '4,5', '6,5', '20,1', '22,1', '21,1'];
    const roles = Object.fromEntries([...keys.map((k) => [k, 'station']), ['6,4', 'plaza']]);
    expect(collectStationSites(roles)).toEqual([
      { x: 45, y: 45 },
      { x: 65, y: 55 },
      { x: 215, y: 15 },
    ]);
    expect(collectStationSites(undefined)).toEqual([]);
  });

  it('区画の無い環状線では、外接する長方形の上下の辺の中央に近い所へ置く', () => {
    // X は 100〜300（中央 200）、Y は 50〜850
    const points = [
      [100, 50],
      [300, 50],
      [300, 850],
      [100, 850],
    ].map(([x, y]) => ({ x, y }));
    const stations = placeTrainStations([{ points, closed: true }], []);
    const centers = stations.map((s) => [s.stop.x + s.stop.w / 2, s.stop.y + s.stop.h / 2]);
    expect(centers).toEqual([
      [200, 50],
      [200, 850],
    ]);
  });

  it('環状線は 3 点以上のときだけ駅を置く', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 0, y: 900 },
      { x: 900, y: 900 },
    ];
    /**
     * 駅の数
     * @param n 点の数
     * @returns 駅の数
     */
    const count = (n: number) =>
      placeTrainStations([{ points: points.slice(0, n), closed: true } as RailPath], []).length;
    expect(count(2)).toBe(0);
    expect(count(3)).toBeGreaterThan(0);
  });
});

describe('路線の解決と、線路上の位置', () => {
  const [p0, p1, p2, p3] = [
    [0, 0],
    [100, 0],
    [100, 100],
    [0, 100],
  ].map(([x, y]): RailTrackPoint => ({ x, y }));

  it('路線の一覧が無ければ、環状線の点から路線を作る（4 点以上なら閉じる）', () => {
    const loop = [p0, p1, p2, p3];
    expect(findRailTrackById(undefined, loop, null)).toEqual({ id: 'loop_main', points: loop, closed: true });
    expect(findRailTrackById([], loop.slice(1), 'x')).toEqual({
      id: 'loop_main',
      points: loop.slice(1),
      closed: false,
    });
    expect(findRailTrackById([], [p0], null)).toBeNull();
  });

  it('ID の無い指定や、点の足りない路線では、先頭の路線を使う', () => {
    const tracks: RailTrack[] = [
      { id: 'a', points: [p0, p1], closed: false },
      { id: 'b', points: [p1, p2], closed: false },
      { id: 'short', points: [p1], closed: false },
    ];
    const found = ['b', 'short', 'none', null].map((id) => findRailTrackById(tracks, [], id)?.id);
    expect(found).toEqual(['b', 'a', 'a', 'a']);
  });

  it('環状線は、境界の外にある最初の点から走り始める', () => {
    const track: RailTrack = { id: 'r', points: [p0, p1, p2, p3], closed: true };
    const bounds = { minX: -10, maxX: 200, minY: -10, maxY: 50 };
    const spawn = [true, false].map((hasBorder) => resolveRailSpawn(track, { ...bounds, hasBorder }).startIndex);
    expect(spawn).toEqual([2, 0]);
    expect(resolveRailSpawn(track, undefined)).toEqual({ startIndex: 0, nextWaypointIndex: 1, direction: 1 });
  });

  it.each<[number | undefined, number | undefined, number | undefined]>([
    [4, 8, 5],
    [0, 8, 2],
    [4, undefined, 4],
    [undefined, 8, 8],
    [0, undefined, 0],
    [undefined, undefined, undefined],
  ])('高さは両端の間を割合で結び、片方しか無ければそれを使う（%s と %s）', (za, zb, expected) => {
    const track: RailTrack = {
      id: 'r',
      points: [
        { ...p0, z: za },
        { ...p1, z: zb },
      ],
      closed: false,
    };
    const { cumulative, totalLength } = buildRailArcLengths(track.points, false);
    expect(sampleRailTrackAtDistance(track, cumulative, totalLength, 25, 1)).toEqual({
      x: 25,
      y: 0,
      z: expected,
      angle: 0,
      inBounds: true,
    });
  });
});

describe('線路に沿った距離と位置', () => {
  /** 東へ 100m、南へ 50m の線路 */
  const BENT: RailTrack = {
    id: 'bent',
    points: [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 50 },
    ],
    closed: false,
  };
  /** 一辺 100m の環状線 */
  const SQUARE: RailTrack = {
    id: 'square',
    points: [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
      { x: 0, y: 100 },
    ],
    closed: true,
  };

  it.each<[string, RailTrack, [number, number], number, 1 | -1, number]>([
    ['始点から 1 区間目', BENT, [30, 5], 1, 1, 30],
    ['2 区間目', BENT, [100, 20], 2, 1, 120],
    ['始点を目指す指定でも 1 区間目', BENT, [30, 0], 0, 1, 30],
    ['逆向きで 2 区間目', BENT, [100, 20], 1, -1, 120],
    ['逆向きで 1 区間目', BENT, [30, 0], 0, -1, 30],
    ['逆向きで終点を目指す指定でも 2 区間目', BENT, [100, 20], 2, -1, 120],
    ['始点より手前', BENT, [-50, 0], 1, 1, 0],
    ['終点より先', BENT, [100, 90], 2, 1, 150],
    ['環状線の 3 区間目', SQUARE, [60, 100], 3, 1, 240],
    ['環状線の継ぎ目の区間', SQUARE, [0, 40], 0, 1, 360],
    ['環状線を逆向きに、継ぎ目の区間', SQUARE, [0, 40], 3, -1, 360],
    ['環状線を逆向きに、1 区間目', SQUARE, [30, 0], 0, -1, 30],
  ])('目指す点と向きから、いまの区間での距離を求める（%s）', (_label, track, [x, y], next, direction, expected) => {
    const { cumulative } = buildRailArcLengths(track.points, track.closed);
    expect(projectTrainArcDistance(track, cumulative, x, y, next, direction)).toBeCloseTo(expected, 9);
  });

  it('点が重なった区間では区間の始まり、1 点だけの線路では 0 にする', () => {
    const points = [0, 50, 50, 90].map((x) => ({ x, y: 0 }));
    const { cumulative } = buildRailArcLengths(points, false);
    expect(projectTrainArcDistance({ id: 'r', points, closed: false }, cumulative, 70, 0, 2, 1)).toBe(50);
    expect(projectTrainArcDistance({ id: 'r', points: [{ x: 5, y: 5 }], closed: false }, [0], 9, 9, 0, 1)).toBe(0);
  });

  it.each<[string, RailTrack, number, 1 | -1, [number, number, number, boolean]]>([
    ['始点', BENT, 0, 1, [0, 0, 0, true]],
    ['曲がり角ちょうどは手前の区間', BENT, 100, 1, [100, 0, 0, true]],
    ['2 区間目', BENT, 120, 1, [100, 20, Math.PI / 2, true]],
    ['逆向き', BENT, 120, -1, [100, 20, (Math.PI * 3) / 2, true]],
    ['終点', BENT, 150, 1, [100, 50, Math.PI / 2, true]],
    ['始点より手前は線路の外', BENT, -1, 1, [0, 0, 0, false]],
    ['終点より先は線路の外', BENT, 151, 1, [100, 50, Math.PI / 2, false]],
    ['環状線の継ぎ目の区間', SQUARE, 350, 1, [0, 50, -Math.PI / 2, true]],
    ['環状線は 1 周を超えても続く', SQUARE, 450, 1, [50, 0, 0, true]],
    ['環状線は始点より手前へも続く', SQUARE, -50, 1, [0, 50, -Math.PI / 2, true]],
  ])('距離から位置と向きを求める（%s）', (_label, track, dist, direction, [x, y, angle, inBounds]) => {
    const { cumulative, totalLength } = buildRailArcLengths(track.points, track.closed);
    const pose = sampleRailTrackAtDistance(track, cumulative, totalLength, dist, direction);
    expect(pose.inBounds).toBe(inBounds);
    expect(pose.x).toBeCloseTo(x, 9);
    expect(pose.y).toBeCloseTo(y, 9);
    expect(pose.angle).toBeCloseTo(angle, 9);
  });

  it('点の無い線路は線路の外、長さの無い線路はその点にする', () => {
    /**
     * 5m の所の位置
     * @param points 線路の点
     * @returns 位置
     */
    const at = (points: RailTrackPoint[]) =>
      sampleRailTrackAtDistance({ id: 'r', points, closed: false }, [0, 0], 0, 5, 1);
    const p = { x: 3, y: 4, z: 5 };
    expect(at([])).toEqual({ x: 0, y: 0, angle: 0, inBounds: false });
    expect(at([p])).toEqual({ ...p, angle: 0, inBounds: true });
    expect(at([p, { ...p, z: 9 }])).toEqual({ ...p, angle: 0, inBounds: true });
    // 先頭の 2 点が重なっていても、始点の位置を返す
    const doubled = { id: 'r', points: [p, p, { x: 13, y: 4, z: 5 }], closed: false };
    expect(sampleRailTrackAtDistance(doubled, [0, 0, 10], 10, 0, 1)).toMatchObject(p);
  });

  it('境界ちょうどは内側とみなし、点の足りない線路は動かさない', () => {
    const bounds = { hasBorder: true, minX: -10, maxX: 20, minY: -30, maxY: 40 };
    const inside = [
      [-10, 0],
      [20, 0],
      [0, -30],
      [0, 40],
    ];
    const outside = [
      [-10.1, 0],
      [20.1, 0],
      [0, -30.1],
      [0, 40.1],
    ];
    expect(inside.map(([x, y]) => isOutsideSafeArea(x, y, bounds))).toEqual([false, false, false, false]);
    expect(outside.map(([x, y]) => isOutsideSafeArea(x, y, bounds))).toEqual([true, true, true, true]);
    const single = { id: 'r', points: [{ x: 99, y: 0 }], closed: true };
    expect(resolveRailSpawn(single, bounds)).toEqual({ startIndex: 0, nextWaypointIndex: 0, direction: 1 });
  });
});

describe('駅の区画', () => {
  /**
   * 矩形の中心と大きさ
   * @param r 矩形
   * @param r.x 左
   * @param r.y 上
   * @param r.w 幅
   * @param r.h 高さ
   * @returns [中心 X, 中心 Y, 幅, 高さ]
   */
  const box = (r: { x: number; y: number; w: number; h: number }): number[] => [r.x + r.w / 2, r.y + r.h / 2, r.w, r.h];

  it('斜めの線路では、向きに沿った長方形を含む大きさにする', () => {
    // 向きは (0.6, 0.8)
    const points = [
      { x: 100, y: 50 },
      { x: 400, y: 450 },
    ];
    const [s] = placeTrainStations([{ points, closed: false }], [{ x: 250, y: 250 }]);
    const expected = {
      entry: [250 - 15.6, 250 - 20.8, 21.6, 23.2],
      stop: [250, 250, 14.4, 13.6],
      platform: [250, 250, 27.2, 28.8],
      exit: [250 + 15.6, 250 + 20.8, 21.6, 23.2],
    };
    for (const zone of ['entry', 'stop', 'platform', 'exit'] as const) {
      for (const [i, v] of box(s[zone]).entries()) expect(v).toBeCloseTo(expected[zone][i], 9);
    }
  });

  it('環状線だけ、最後の点から最初の点への区間にも置く', () => {
    const points = [
      [0, 0],
      [200, 0],
      [200, 200],
      [0, 200],
    ].map(([x, y]) => ({ x, y }));
    const site = [{ x: 5, y: 100 }];
    expect(placeTrainStations([{ points, closed: true }], site).map((s) => box(s.stop).slice(0, 2))).toEqual([
      [0, 100],
    ]);
    expect(placeTrainStations([{ points, closed: false }], site)).toEqual([]);
  });

  it('同じ近さなら先の線路に置き、点の重なった区間や 1 点だけの線路は飛ばす', () => {
    /**
     * 縦の線路
     * @param x X
     * @returns 線路
     */
    const vertical = (x: number): RailPath => ({
      points: [
        { x, y: 0 },
        { x, y: 0 },
        { x, y: 300 },
      ],
      closed: false,
    });
    const single: RailPath = { points: [{ x: 0, y: 0 }], closed: true };
    const sites = [
      { x: 0, y: 0 },
      { x: 0, y: 150 },
    ];
    const stations = placeTrainStations([single, vertical(-10), vertical(10)], sites);
    expect(stations.map((s) => [s.id, s.name, ...box(s.stop).slice(0, 2)])).toEqual([
      ['station_1', '駅1', -10, 0],
      ['station_2', '駅2', -10, 150],
    ]);
    expect(placeTrainStations([single], sites)).toEqual([]);
    expect(placeTrainStations([single], [])).toEqual([]);
  });
});
