import { describe, expect, it } from 'vitest';
import {
  buildLaneNetwork,
  getProjectLaneNetwork,
  isInCrosswalk,
  type LaneNetwork,
  type LanePath,
  lanePointAt,
} from '../../../src/domain/road/laneNetwork';
import type { MapEdge, MapNode } from '../../../src/domain/schema/mapSchema';

/**
 * 地上の直線道路（R1_2L）
 * @param from 始点ノード
 * @param to 終点ノード
 * @param extra 上書きする項目
 * @returns エッジ（ID は「始点-終点」）
 */
function road(from: string, to: string, extra: Partial<MapEdge> = {}): MapEdge {
  return {
    id: `${from}-${to}`,
    kind: 'road',
    from,
    to,
    geometryType: 'line',
    controlPoints: [],
    elevationMode: 'ground',
    roadProfile: 'R1_2L',
    medianStyle: 'none',
    sidewalkLeft: 'S1_STANDARD',
    sidewalkRight: 'S1_STANDARD',
    ...extra,
  };
}

/**
 * 位置の表からノードを作る
 * @param at ノード ID → [x, y]
 * @param extra ノード ID → 上書きする項目
 * @returns ノード
 */
function nodesAt(at: Record<string, [number, number]>, extra: Record<string, Partial<MapNode>> = {}): MapNode[] {
  return Object.entries(at).map(([id, [x, y]]) => ({ id, x, y, z: 0, ...extra[id] }));
}

/**
 * 経路を ID で取り出す
 * @param net 車線ネットワーク
 * @param id 経路 ID
 * @returns 経路
 */
function pathOf(net: LaneNetwork, id: string): LanePath {
  const path = net.paths.get(id);
  if (!path) throw new Error(`経路がありません: ${id}`);
  return path;
}

const CROSS_AT: Record<string, [number, number]> = {
  J: [100, 100],
  E: [160, 100],
  W: [40, 100],
  S: [100, 160],
  N: [100, 40],
};
/** 一方通行の車線の ID */
const ONEWAY_LANE = 'a-b>b#0';
/** 西から来て北へ左折する接続路の ID */
const WEST_TO_NORTH = 'J-W>J#0@J>J-N>N#0';
const FOUR = { roadProfile: 'R2_4L' } as const;

/**
 * J (100, 100) を中心とする十字路（東の枝だけ片側 1 車線、ほかは片側 2 車線）
 * @param junction 交差点ノードの上書き項目
 * @returns 車線ネットワーク
 */
function crossNet(junction: Partial<MapNode> = {}): LaneNetwork {
  return buildLaneNetwork(nodesAt(CROSS_AT, { J: junction }), [
    road('J', 'E'),
    road('J', 'W', FOUR),
    road('J', 'S', FOUR),
    road('J', 'N', FOUR),
  ]);
}

describe('横断歩道の範囲', () => {
  const angle = Math.PI / 6;
  const cw = { x: 10, y: 20, angle, width: 6, depth: 2 };
  /**
   * 横断歩道の向きに沿った座標の点が範囲内か
   * @param along 車道に沿う方向の距離
   * @param across 車道を横切る方向の距離
   * @param margin 広げる量
   * @returns 範囲内なら true
   */
  const inside = (along: number, across: number, margin?: number): boolean =>
    isInCrosswalk(
      cw,
      10 + along * Math.cos(angle) - across * Math.sin(angle),
      20 + along * Math.sin(angle) + across * Math.cos(angle),
      margin,
    );

  it('傾いた横断歩道でも、縞の長さの半分・幅の半分までを範囲内とする', () => {
    for (const sign of [1, -1]) {
      expect(inside(sign * 0.99, 0)).toBe(true);
      expect(inside(sign * 1.01, 0)).toBe(false);
      expect(inside(0, sign * 2.99)).toBe(true);
      expect(inside(0, sign * 3.01)).toBe(false);
    }
  });

  it('margin の分だけ両方向に広がる', () => {
    expect(inside(1.49, 3.49, 0.5)).toBe(true);
    expect(inside(1.51, 0, 0.5)).toBe(false);
    expect(inside(0, 3.51, 0.5)).toBe(false);
  });

  it('縁ちょうどの点は範囲内', () => {
    const flat = { x: 0, y: 0, angle: 0, width: 6, depth: 2 };
    expect(isInCrosswalk(flat, 1, 3)).toBe(true);
  });
});

describe('経路上の弧長から位置と向きを求める', () => {
  const path = {
    points: [
      [0, 0],
      [3, 4],
      [3, 10],
    ] as Array<[number, number]>,
    cum: [0, 5, 11],
    length: 11,
  };
  const slope = Math.atan2(4, 3);

  it('区間の途中は比例配分し、曲がり角では手前の区間の向きを使う', () => {
    expect(lanePointAt(path, 2.5)).toEqual({ x: 1.5, y: 2, heading: slope });
    expect(lanePointAt(path, 5)).toEqual({ x: 3, y: 4, heading: slope });
    expect(lanePointAt(path, 8)).toEqual({ x: 3, y: 7, heading: Math.PI / 2 });
  });

  it('範囲外の弧長は端に留める', () => {
    expect(lanePointAt(path, -4)).toEqual({ x: 0, y: 0, heading: slope });
    expect(lanePointAt(path, 99)).toEqual({ x: 3, y: 10, heading: Math.PI / 2 });
  });

  it('1 点だけの経路はその点を返し、同じ点が続く経路でも有限の値を返す', () => {
    expect(lanePointAt({ points: [[7, 8]], cum: [0], length: 0 }, 3)).toEqual({ x: 7, y: 8, heading: 0 });
    const still: Array<[number, number]> = [
      [7, 8],
      [7, 8],
    ];
    expect(lanePointAt({ points: still, cum: [0, 0], length: 0 }, 3)).toEqual({ x: 7, y: 8, heading: 0 });
  });
});

describe('車線と接続路の内容', () => {
  const net = crossNet();

  it('車線は両端のノード・車線番号・隣の車線・停止位置を持つ', () => {
    const { points, cum, length, stopS, next, ...rest } = pathOf(net, 'J-W>J#1');
    expect(rest).toEqual({
      id: 'J-W>J#1',
      kind: 'lane',
      edgeId: 'J-W',
      nodeId: null,
      fromNodeId: 'W',
      toNodeId: 'J',
      laneIndex: 1,
      laneCount: 2,
      turn: 'straight',
      leftId: 'J-W>J#0',
      rightId: null,
    });
    // 交差点の口元はノードから 11.5m
    expect(points[0][0]).toBeCloseTo(40, 9);
    expect(points[1][0]).toBeCloseTo(88.5, 9);
    expect(length).toBeCloseTo(48.5, 9);
    expect(cum).toEqual([0, length]);
    expect(stopS).toBeCloseTo(43.3, 9);
    expect(next).toHaveLength(2);
  });

  it('接続路は交差点のノードと、出ていく先の車線番号・車線数を持つ', () => {
    const { points, cum, length, ...rest } = pathOf(net, 'J-E>J#0@J>J-N>N#1');
    expect(rest).toEqual({
      id: 'J-E>J#0@J>J-N>N#1',
      kind: 'connector',
      edgeId: null,
      nodeId: 'J',
      fromNodeId: 'J',
      toNodeId: 'J',
      laneIndex: 1,
      laneCount: 2,
      next: ['J-N>N#1'],
      stopS: null,
      turn: 'right',
      leftId: null,
      rightId: null,
    });
    expect(points).toHaveLength(17);
    expect(cum).toHaveLength(17);
    expect(cum[1]).toBeCloseTo(Math.hypot(points[1][0] - points[0][0], points[1][1] - points[0][1]), 12);
    expect(cum[16]).toBe(length);
  });

  it('直進は同じ番号（足りなければ右端）、左折は左端どうし、右折は右端どうしをつなぐ', () => {
    /**
     * 次に進める車線（接続路の先）
     * @param id 車線 ID
     * @returns 車線 ID と曲がり方
     */
    const targets = (id: string): string[] =>
      pathOf(net, id).next.map((c) => `${pathOf(net, c).turn} ${pathOf(net, c).next[0]}`);
    expect(targets('J-E>J#0')).toEqual(['straight J-W>W#0', 'left J-S>S#0', 'right J-N>N#1']);
    expect(targets('J-W>J#0')).toEqual(['straight J-E>E#0', 'left J-N>N#0']);
    expect(targets('J-W>J#1')).toEqual(['straight J-E>E#0', 'right J-S>S#1']);
    expect(targets('J-S>J#0')).toEqual(['left J-W>W#0', 'straight J-N>N#0']);
    expect(targets('J-S>J#1')).toEqual(['right J-E>E#0', 'straight J-N>N#1']);
    // 行き止まりは、どの車線からも反対向きの左端へ
    expect(targets('J-W>W#0')).toEqual(['uturn J-W>J#0']);
    expect(targets('J-W>W#1')).toEqual(['uturn J-W>J#0']);
  });

  it('接続路は両端の向きに、端どうしの距離の 0.4 倍の制御点を置いた 3 次ベジェになる', () => {
    // U ターン: (160, 98.55) 東向き → (160, 101.45) 西向き。制御点は東へ 2.9 × 0.4 = 1.16m
    const uturn = pathOf(net, 'J-E>E#0@E>J-E>J#0').points;
    expect(uturn[4][0]).toBeCloseTo(160 + 1.16 * 0.5625, 9);
    expect(uturn[4][1]).toBeCloseTo(98.55 + 2.9 * 0.15625, 9);
    expect(uturn[8][0]).toBeCloseTo(160 + 1.16 * 0.75, 9);
    expect(uturn[8][1]).toBeCloseTo(100, 9);
    // 左折: (88.5, 95.3) 東向き → (95.3, 88.5) 北向き
    const left = pathOf(net, WEST_TO_NORTH).points;
    const k = 6.8 * Math.SQRT2 * 0.4;
    expect(left[4][0]).toBeCloseTo(88.5 + 6.8 * 0.15625 + k * 0.421875, 9);
    expect(left[4][1]).toBeCloseTo(95.3 - 6.8 * 0.15625 + k * 0.140625, 9);
  });

  it('すき間なくつながる車線は、接続路を挟まず直接つなぐ', () => {
    const at = nodesAt({ a: [0, 0], m: [50, 0], b: [100, 0] }, { m: { override: 'none' } });
    const straight = buildLaneNetwork(at, [road('a', 'm'), road('m', 'b')]);
    expect(pathOf(straight, 'a-m>m#0').next).toEqual(['m-b>b#0']);
    expect(pathOf(straight, 'm-b>m#0').next).toEqual(['a-m>a#0']);
  });
});

describe('曲がり方の判定', () => {
  /**
   * 西から来た車両が、指定した向きの枝へ進むときの曲がり方
   * @param degrees 枝の向き（0 = 直進、正 = 右）
   * @returns 曲がり方（接続路が無ければ undefined）
   */
  const turnTo = (degrees: number): string | undefined => {
    const a = (degrees * Math.PI) / 180;
    const side = degrees > 0 ? -200 : 200;
    const at = nodesAt({ J: [0, 0], W: [-200, 0], S: [0, side], A: [200 * Math.cos(a), 200 * Math.sin(a)] });
    const net = buildLaneNetwork(at, [road('W', 'J'), road('J', 'S'), road('J', 'A')]);
    return net.paths.get('W-J>J#0@J>J-A>A#0')?.turn;
  };

  it('20° までは直進、それを超えると左折・右折', () => {
    expect([19, 21, -19, -21].map(turnTo)).toEqual(['straight', 'right', 'straight', 'left']);
  });

  it('150° を超えて折り返す枝へは進めない', () => {
    expect([149, 151, -149, -151].map(turnTo)).toEqual(['right', undefined, 'left', undefined]);
  });

  it('直進先の無い T 字路では、中央の車線も隣の車線と同じ枝へ曲がれる', () => {
    const at = nodesAt({ J: [0, 0], W: [-200, 0], N: [0, -200], S: [0, 200] });
    const SIX = { roadProfile: 'R4_6L_MED' } as const;
    const net = buildLaneNetwork(at, [road('W', 'J', SIX), road('J', 'N', SIX), road('J', 'S', SIX)]);
    expect(pathOf(net, 'W-J>J#0').next).toEqual(['W-J>J#0@J>J-N>N#0']);
    expect(pathOf(net, 'W-J>J#1').next).toEqual(['W-J>J#1@J>J-S>S#1']);
    expect(pathOf(net, 'W-J>J#2').next).toEqual(['W-J>J#2@J>J-S>S#2']);
    expect(pathOf(net, 'W-J>J#1@J>J-S>S#1').turn).toBe('right');
  });

  it('曲がった先の車線が 1 本なら、中央の車線も同じ車線へ合流する', () => {
    const at = nodesAt({ J: [0, 0], W: [-200, 0], N: [0, -200], S: [0, 200] });
    const net = buildLaneNetwork(at, [road('W', 'J', { roadProfile: 'R4_6L_MED' }), road('J', 'N'), road('J', 'S')]);
    expect(pathOf(net, 'W-J>J#1').next).toEqual(['W-J>J#1@J>J-S>S#0']);
  });

  it('右に曲がれる枝が無ければ、左隣の車線に合わせる', () => {
    const at = nodesAt({ J: [0, 0], W: [-200, 0], N: [0, -200], A: [-200, -30] });
    const net = buildLaneNetwork(at, [road('W', 'J', FOUR), road('J', 'N', FOUR), road('J', 'A', FOUR)]);
    expect(pathOf(net, 'W-J>J#1').next).toEqual(['W-J>J#1@J>J-N>N#1']);
  });

  it('鋭角の枝しか無いときは、その枝へ同じ番号の車線でつなぐ', () => {
    const at = nodesAt({ J: [0, 0], W: [-200, 0], A: [-190, 60] });
    const net = buildLaneNetwork(at, [road('W', 'J', FOUR), road('J', 'A', FOUR)]);
    expect(pathOf(net, 'W-J>J#0').next).toEqual(['W-J>J#0@J>J-A>A#0']);
    expect(pathOf(net, 'W-J>J#1').next).toEqual(['W-J>J#1@J>J-A>A#1']);
    expect(pathOf(net, 'J-A>J#1').next).toEqual(['J-A>J#1@J>W-J>W#1']);
  });

  it('枝が 2 本だけのノードでは、曲がっていても全車線をそのままつなぐ', () => {
    const at = nodesAt({ a: [0, 0], m: [50, 0], b: [50, 50] });
    const net = buildLaneNetwork(at, [road('a', 'm', FOUR), road('m', 'b', FOUR)]);
    expect(pathOf(net, 'a-m>m#0').next).toEqual(['a-m>m#0@m>m-b>b#0']);
    expect(pathOf(net, 'a-m>m#1').next).toEqual(['a-m>m#1@m>m-b>b#1']);
    expect(pathOf(net, 'a-m>m#1@m>m-b>b#1').turn).toBe('right');
  });
});

describe('一方通行と対象の道路', () => {
  const at = nodesAt({ a: [0, 0], b: [50, 0] });

  it('一方通行は指定した向きの車線だけを作り、行き止まりでも折り返さない', () => {
    const forward = buildLaneNetwork(at, [road('a', 'b', { roadProfile: 'R1_1L', onewayDirection: 'forward' })]);
    expect([...forward.paths.keys()]).toEqual([ONEWAY_LANE]);
    expect(pathOf(forward, ONEWAY_LANE).points[0][0]).toBe(0);
    expect(pathOf(forward, ONEWAY_LANE).next).toEqual([]);
    const backward = buildLaneNetwork(at, [road('a', 'b', { roadProfile: 'R1_1L', onewayDirection: 'backward' })]);
    expect([...backward.paths.keys()]).toEqual(['a-b>a#0']);
    expect(pathOf(backward, 'a-b>a#0').points[0][0]).toBe(50);
    expect(pathOf(backward, 'a-b>a#0').fromNodeId).toBe('b');
  });

  it('双方向の道路では onewayDirection を無視する', () => {
    const net = buildLaneNetwork(at, [road('a', 'b', { onewayDirection: 'backward' })]);
    expect([...net.paths.values()].filter((p) => p.kind === 'lane').map((p) => p.id)).toEqual([ONEWAY_LANE, 'a-b>a#0']);
  });

  it('線路・歩道・高架、1m 未満の道路には車線を作らない', () => {
    for (const extra of [{ kind: 'rail' }, { kind: 'sidewalk' }, { elevationMode: 'viaduct' }] as const)
      expect(buildLaneNetwork(at, [road('a', 'b', extra)]).paths.size).toBe(0);
    expect(buildLaneNetwork(nodesAt({ a: [0, 0], b: [0.9, 0] }), [road('a', 'b')]).paths.size).toBe(0);
    expect(buildLaneNetwork(nodesAt({ a: [0, 0], b: [1, 0] }), [road('a', 'b')]).paths.size).toBeGreaterThan(0);
  });
});

describe('停止位置', () => {
  it('横断歩道なしの交差点には停止位置を作らない', () => {
    expect(pathOf(crossNet({ override: 'no_crosswalk' }), 'J-W>J#0').stopS).toBeNull();
  });

  it('横断歩道 1 本のまっすぐなノードでは、ノードの 3.2m 手前に止まる', () => {
    const net = buildLaneNetwork(nodesAt({ a: [0, 0], m: [50, 0], b: [100, 0] }), [road('a', 'm'), road('m', 'b')]);
    expect(pathOf(net, 'a-m>m#0').stopS).toBeCloseTo(46.8, 9);
    expect(pathOf(net, 'm-b>m#0').stopS).toBeCloseTo(46.8, 9);
    expect(pathOf(net, 'a-m>a#0').stopS).toBeNull();
  });

  it('直角に曲がるノードでは、口元の 5.2m 手前に止まる', () => {
    const net = buildLaneNetwork(nodesAt({ a: [0, 0], m: [50, 0], b: [50, 50] }), [road('a', 'm'), road('m', 'b')]);
    const lane = pathOf(net, 'a-m>m#0');
    expect(lane.stopS).toBeCloseTo(lane.length - 5.2, 9);
  });

  it('交差点までの残りが 8m に満たない枝には停止位置を作らない', () => {
    /**
     * 西の枝の長さを変えた T 字路の停止位置
     * @param west 西の枝の長さ
     * @returns 口元までの長さと停止位置
     */
    const west = (west: number): { length: number; stopS: number | null } => {
      const at = nodesAt({ J: [0, 0], W: [-west, 0], E: [100, 0], S: [0, 100] });
      return pathOf(buildLaneNetwork(at, [road('W', 'J'), road('J', 'E'), road('J', 'S')]), 'W-J>J#0');
    };
    // 短い枝の口元は、枝の長さの 45% までに抑えられる（残りは 55%）
    expect(west(14.5)).toMatchObject({ stopS: null });
    const enough = west(14.6);
    expect(enough.length).toBeCloseTo(8.03, 6);
    expect(enough.stopS).toBeCloseTo(2.83, 6);
  });
});

describe('横断歩道と信号', () => {
  it('枝ごとの横断歩道は、枝の向き・道路の幅・縞の長さ 2.4m を持つ', () => {
    const cws = crossNet().crosswalks;
    expect(cws).toHaveLength(4);
    const east = cws.find((c) => c.x > 100.1);
    expect(east).toMatchObject({ x: 113.5, y: 100, angle: 0, depth: 2.4, isScramble: false });
    // 横断歩道の幅 = 車道の片側幅 3.25m × 1.9
    expect(east?.width).toBeCloseTo(6.175, 9);
  });

  it('スクランブル交差点では、斜めの横断歩道 2 本に印を付ける', () => {
    const cws = crossNet({ override: 'scramble' }).crosswalks;
    expect(cws.map((c) => c.isScramble)).toEqual([true, true, false, false, false, false]);
  });

  it('高架の道路や線路には横断歩道を作らない', () => {
    const at = nodesAt({ a: [0, 0], m: [50, 0], b: [100, 0] });
    const lifted = { elevationMode: 'viaduct' } as const;
    expect(buildLaneNetwork(at, [road('a', 'm', lifted), road('m', 'b', lifted)]).crosswalks).toEqual([]);
  });

  it('ノードは位置・信号の有無・交差点の種類を持つ', () => {
    const { nodes } = crossNet({ override: 'scramble' });
    expect(nodes.get('J')).toEqual({ x: 100, y: 100, hasTrafficLight: true, override: 'scramble' });
    expect(nodes.get('E')).toEqual({ x: 160, y: 100, hasTrafficLight: false, override: undefined });
  });
});

describe('最寄りの車線', () => {
  const oneway = { roadProfile: 'R1_1L', onewayDirection: 'forward' } as const;
  const net = buildLaneNetwork(nodesAt({ a: [0, 0], b: [50, 0] }), [road('a', 'b', oneway)]);

  it('経路・弧長・距離を返す', () => {
    const hit = net.nearestLane(25, 5);
    expect(hit?.path.id).toBe(ONEWAY_LANE);
    expect(hit?.s).toBeCloseTo(25, 9);
    expect(hit?.dist).toBeCloseTo(5, 9);
  });

  it('20m のマスで上下左右 3 マス先までを探し、それより遠ければ null を返す', () => {
    // 車線は x: 0〜2 番、y: 0 番のマスを通る
    expect([79, 80, -60, -61].map((y) => net.nearestLane(25, y)?.dist)).toEqual([79, undefined, 60, undefined]);
    expect([119, 120, -60, -61].map((x) => net.nearestLane(x, 0)?.dist)).toEqual([69, undefined, 60, undefined]);
  });

  it('負の座標を斜めに通る長い車線も、通り道の全体で見つかる', () => {
    const slant = buildLaneNetwork(nodesAt({ a: [-10, -50], b: [-130, -170] }), [road('a', 'b', oneway)]);
    for (const t of [0.05, 0.35, 0.65, 0.95]) {
      const hit = slant.nearestLane(-10 - 120 * t, -50 - 120 * t);
      expect(hit?.dist).toBeCloseTo(0, 9);
      expect(hit?.s).toBeCloseTo(120 * Math.SQRT2 * t, 9);
    }
  });

  it('進行方向との差が 90° を超える車線は選ばない', () => {
    const deg = Math.PI / 180;
    expect([89, 91, -89, -91].map((d) => net.nearestLane(25, 0, d * deg) !== null)).toEqual([true, false, true, false]);
  });

  it('交差点の中の接続路は、含めるよう指定したときだけ選ぶ', () => {
    const cross = crossNet();
    const [x, y] = pathOf(cross, WEST_TO_NORTH).points[8];
    expect(cross.nearestLane(x, y, undefined, true)?.path.id).toBe(WEST_TO_NORTH);
    expect(cross.nearestLane(x, y)?.path.kind).toBe('lane');
  });
});

describe('プロジェクトごとの使い回し', () => {
  it('ノードとエッジの配列が同じ間は同じものを返し、差し替わったら作り直す', () => {
    const project = { nodes: nodesAt({ a: [0, 0], b: [50, 0] }), edges: [road('a', 'b')] };
    const first = getProjectLaneNetwork(project);
    expect(getProjectLaneNetwork(project)).toBe(first);
    project.nodes = nodesAt({ a: [0, 0], b: [70, 0] });
    const second = getProjectLaneNetwork(project);
    expect(pathOf(second, ONEWAY_LANE).length).toBeCloseTo(70, 9);
    project.edges = [];
    expect(getProjectLaneNetwork(project).paths.size).toBe(0);
  });
});
