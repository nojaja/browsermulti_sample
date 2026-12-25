import { describe, expect, it } from 'vitest';
import { type LaneHit, type LaneNetwork, type LanePath, projectOnLane } from '../src/domain/road/laneNetwork';
import { findLaneGraphPath, type LaneBounds } from '../src/game-app/game/systems/BotLaneRouter';

type Point = [number, number];

/**
 * 折れ線の車線を作る
 * @param id 経路 ID
 * @param points 中心線の点
 * @param next 次に進める経路 ID
 * @param extra 上書きする項目
 * @returns 車線
 */
function lane(id: string, points: Point[], next: string[] = [], extra: Partial<LanePath> = {}): LanePath {
  const cum = [0];
  for (let i = 1; i < points.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  return {
    id,
    kind: 'lane',
    edgeId: id,
    nodeId: null,
    fromNodeId: null,
    toNodeId: null,
    laneIndex: 0,
    laneCount: 1,
    points,
    cum,
    length: cum[cum.length - 1],
    next,
    stopS: null,
    turn: 'straight',
    leftId: null,
    rightId: null,
    ...extra,
  };
}

/** nearestLane の呼び出し引数 */
type NearestCall = [number, number, number | undefined, boolean | undefined];

/**
 * 車線の配列から、最寄り検索だけを持つ車線ネットワークを作る
 * @param lanes 車線
 * @param calls 最寄り検索の引数の記録先
 * @returns 車線ネットワーク
 */
function network(lanes: LanePath[], calls: NearestCall[] = []): LaneNetwork {
  /**
   * 向きが 90 度以内の車線から最寄りを選ぶ
   * @param x X 座標
   * @param y Y 座標
   * @param heading 向き
   * @param connectors 接続路も含めるか
   * @returns 最寄り点
   */
  const nearestLane = (x: number, y: number, heading?: number, connectors?: boolean): LaneHit | null => {
    calls.push([x, y, heading, connectors]);
    const hits = lanes
      .filter(({ points: [a, b] }) => {
        return heading === undefined || Math.cos(Math.atan2(b[1] - a[1], b[0] - a[0]) - heading) > 1e-9;
      })
      .map((path) => ({ path, ...projectOnLane(path, x, y) }));
    return hits.sort((a, b) => a.dist - b.dist)[0] ?? null;
  };
  const paths = new Map(lanes.map((l) => [l.id, l]));
  return { paths, nearestLane, crosswalks: [], nodes: new Map() } as unknown as LaneNetwork;
}

/** 経路探索の条件 */
interface Trip {
  from: Point;
  heading?: number;
  to: Point;
  bounds?: LaneBounds;
  freeTurns?: boolean;
}

/**
 * 経路を探し、点の組の配列で返す
 * @param net 車線ネットワーク
 * @param trip 探索の条件
 * @returns 通過点（経路が無ければ null）
 */
function route(net: LaneNetwork, trip: Trip): Point[] | null {
  const { from, to, heading = 0, bounds, freeTurns } = trip;
  const found = findLaneGraphPath(net, from[0], from[1], heading, to[0], to[1], bounds, { freeTurns });
  return found && found.map((p) => [Math.round(p.x * 1e6) / 1e6, Math.round(p.y * 1e6) / 1e6]);
}

/** 東向き 100m の車線 1 本 */
const EAST = network([
  lane('E', [
    [0, 0],
    [100, 0],
  ]),
]);
/** 12m から 6m おきに 48m まで */
const TO_48: Point[] = [12, 18, 24, 30, 36, 42, 48].map((x) => [x, 0]);

describe('findLaneGraphPath の通過点', () => {
  it('開始点の 2m 先から 6m おきに並び、目標の最寄り点で終わる', () => {
    expect(route(EAST, { from: [10, 0], to: [50, 0] })).toEqual([...TO_48, [50, 0]]);
  });

  it.each<[string, Point, Point[]]>([
    ['終点が直前の点から 0.5m ちょうどなら重ねない', [48.5, 0], []],
    ['終点が直前の点から 0.5m を超えるなら加える', [48.75, 0], [[48.75, 0]]],
    ['目標が車線から 1m ちょうどなら目標点を加えない', [50, 1], [[50, 0]]],
    [
      '目標が車線から 1m を超えるなら目標点を加える',
      [50, 1.5],
      [
        [50, 0],
        [50, 1.5],
      ],
    ],
    [
      '目標が車線から 18m ちょうどまでは目標点を加える',
      [50, 18],
      [
        [50, 0],
        [50, 18],
      ],
    ],
    ['目標が車線から 18m を超えるなら車道上で終わる', [50, 18.5], [[50, 0]]],
    ['目標は車線から 40m ちょうどまで吸着する', [50, 40], [[50, 0]]],
  ])('%s', (_, to, tail) => {
    expect(route(EAST, { from: [10, 0], to })).toEqual([...TO_48, ...tail]);
  });

  it('車線から離れすぎた目標・開始点は経路なし、開始点は 14m ちょうどまで吸着する', () => {
    expect(route(EAST, { from: [10, 0], to: [50, 40.5] })).toBeNull();
    expect(route(EAST, { from: [10, 14], to: [50, 0] })).toEqual([...TO_48, [50, 0]]);
    expect(route(EAST, { from: [10, 14.5], to: [50, 0] })).toBeNull();
    expect(route(network([]), { from: [10, 0], to: [50, 0] })).toBeNull();
  });

  it('目標が 2m 以内の前方なら 2m 先だけ、後方なら目標点だけを返す', () => {
    expect(route(EAST, { from: [10, 0], to: [10, 0] })).toEqual([
      [12, 0],
      [10, 0],
    ]);
    expect(route(EAST, { from: [10, 0], to: [11.5, 0] })).toEqual([[12, 0]]);
    expect(route(EAST, { from: [10, 0], to: [9.5, 0] })).toEqual([[9.5, 0]]);
  });

  it('次の車線へは始点からたどり、開始車線の残りが 2m 未満なら車線の終点から始める', () => {
    const net = network([
      lane(
        'A',
        [
          [0, 0],
          [20, 0],
        ],
        ['B'],
      ),
      lane('B', [
        [20, 0],
        [40, 0],
      ]),
    ]);
    expect(route(net, { from: [10, 0], to: [27, 0] })).toEqual([12, 18, 20, 20, 26, 27].map((x) => [x, 0]));
    expect(route(net, { from: [19, 0], to: [27, 0] })).toEqual([20, 20, 26, 27].map((x) => [x, 0]));
  });
});

describe('findLaneGraphPath の吸着候補', () => {
  it('開始点・目標点とも、接続路を含めて向きの優先順に調べる', () => {
    const calls: NearestCall[] = [];
    const net = network(
      [
        lane('E', [
          [0, 0],
          [100, 0],
        ]),
      ],
      calls,
    );
    route(net, { from: [10, 3], heading: 0.25, to: [50, 5] });
    const toGoal = Math.atan2(2, 40);
    expect(calls.slice(0, 3)).toEqual([
      [50, 5, toGoal, true],
      [50, 5, undefined, true],
      [50, 5, Math.PI, true],
    ]);
    expect(calls.slice(3, 6)).toEqual([
      [10, 3, 0.25, true],
      [10, 3, toGoal, true],
      [10, 3, undefined, true],
    ]);
    expect(calls.slice(6)).toEqual([[10, 3, 0.25, true]]);
  });

  /** 東向き車線の終端で折り返し、4m 隣の西向き車線へ入る道路 */
  const uTurnRoad = network([
    lane(
      'E',
      [
        [0, 0],
        [100, 0],
      ],
      ['U'],
    ),
    lane(
      'U',
      [
        [100, 0],
        [100, 4],
      ],
      ['W'],
    ),
    lane('W', [
      [100, 4],
      [0, 4],
    ]),
  ]);

  /** 東向き・西向きのどちらの車線からも、同じ長さの道で北の目標車線へ入れる道路 */
  const fork = network([
    lane(
      'E',
      [
        [0, 0],
        [100, 0],
      ],
      ['fromE'],
    ),
    lane(
      'W',
      [
        [100, 4],
        [0, 4],
      ],
      ['fromW'],
    ),
    lane(
      'fromE',
      [
        [100, 0],
        [50, 100],
      ],
      ['G'],
    ),
    lane(
      'fromW',
      [
        [0, 4],
        [50, 100],
      ],
      ['G'],
    ),
    lane('G', [
      [50, 100],
      [50, 150],
    ]),
  ]);

  it('遠回りの差が 40m 以内なら車体の向きの車線を進み、超えるなら反対車線から始める', () => {
    expect(route(fork, { from: [40, 3], to: [50, 140] })?.[0]).toEqual([42, 0]);
    expect(route(fork, { from: [40, 3], heading: Math.PI, to: [50, 140] })?.[0]).toEqual([38, 4]);
    expect(route(fork, { from: [20, 3], to: [50, 140] })?.[0]).toEqual([18, 4]);
  });

  it('車体が反対車線の向きなら、折り返しが近くてもその車線を進む', () => {
    expect(route(uTurnRoad, { from: [90, 4], heading: Math.PI, to: [80, 4] })).toEqual([
      [88, 4],
      [82, 4],
      [80, 4],
    ]);
  });

  it('目標の最寄り車線が逆向きでも、手前側の車線の終点で止まる', () => {
    const net = network([
      lane('E', [
        [0, 0],
        [100, 0],
      ]),
      lane('W', [
        [100, 4],
        [0, 4],
      ]),
    ]);
    expect(route(net, { from: [10, 0], to: [50, 4] })).toEqual([...TO_48, [50, 0], [50, 4]]);
  });
});

describe('findLaneGraphPath の探索', () => {
  it('合計が短い側の分岐を通る', () => {
    const lanes = [
      lane(
        'A',
        [
          [0, 0],
          [10, 0],
        ],
        ['long', 'short'],
      ),
      lane(
        'long',
        [
          [10, 0],
          [10, 60],
          [40, 0],
        ],
        ['G'],
      ),
      lane(
        'short',
        [
          [10, 0],
          [25, -9],
          [40, 0],
        ],
        ['G'],
      ),
      lane('G', [
        [40, 0],
        [60, 0],
      ]),
    ];
    const found = route(network(lanes), { from: [0, 0], to: [50, 0] });
    expect(found?.some(([, y]) => y < -5)).toBe(true);
    expect(found?.every(([, y]) => y <= 0)).toBe(true);
  });

  it('同じ車線へ後から短い経路で着いたら、そちらへ差し替える', () => {
    // X は目標に近く先に展開されるが、合流先 M までの合計は Y 経由のほうが短い
    const lanes = [
      lane(
        'A',
        [
          [0, 0],
          [10, 0],
        ],
        ['X', 'Y'],
      ),
      lane(
        'X',
        [
          [10, 0],
          [25, 26],
          [40, 0],
        ],
        ['M'],
      ),
      lane(
        'Y',
        [
          [10, 0],
          [15, -20],
          [40, 0],
        ],
        ['M'],
      ),
      lane(
        'M',
        [
          [40, 0],
          [70, 0],
        ],
        ['G'],
      ),
      lane('G', [
        [70, 0],
        [100, 0],
      ]),
    ];
    const found = route(network(lanes), { from: [0, 0], to: [90, 0] });
    expect(found?.some(([, y]) => y < -10)).toBe(true);
    expect(found?.some(([, y]) => y > 10)).toBe(false);
  });

  it('行き止まりと未登録の行き先を飛ばし、環状の道でも止まる', () => {
    const lanes = [
      lane(
        'A',
        [
          [0, 0],
          [10, 0],
        ],
        ['missing', 'loop', 'G'],
      ),
      lane(
        'loop',
        [
          [10, 0],
          [0, 0],
        ],
        ['A'],
      ),
      lane('G', [
        [10, 0],
        [30, 0],
      ]),
    ];
    expect(route(network(lanes), { from: [0, 0], to: [20, 0] })?.at(-1)).toEqual([20, 0]);
    const cut = [
      lane(
        'A',
        [
          [0, 0],
          [10, 0],
        ],
        ['loop'],
      ),
      lanes[1],
      lane('G', [
        [60, 0],
        [80, 0],
      ]),
    ];
    expect(route(network(cut), { from: [0, 0], to: [70, 0] })).toBeNull();
  });

  it('512 本までの車線を展開し、それより先は諦める', () => {
    /**
     * 1m の車線を数珠つなぎにした道を端から端まで探す
     * @param count 車線の本数
     * @returns 通過点
     */
    const search = (count: number): Point[] | null => {
      const lanes = Array.from({ length: count }, (_, i) =>
        lane(
          `L${i}`,
          [
            [i, 0],
            [i + 1, 0],
          ],
          [`L${i + 1}`],
        ),
      );
      return route(network(lanes), { from: [0.25, 0], to: [count - 0.25, 0] });
    };
    expect(search(512)?.at(-1)).toEqual([511.75, 0]);
    expect(search(513)).toBeNull();
  });
});

describe('findLaneGraphPath の境界', () => {
  /** 一辺 100m の四角を反時計回りに 1 周する道 */
  const square = network([
    lane(
      'S',
      [
        [0, 0],
        [100, 0],
      ],
      ['R'],
    ),
    lane(
      'R',
      [
        [100, 0],
        [100, 100],
      ],
      ['N'],
    ),
    lane(
      'N',
      [
        [100, 100],
        [0, 100],
      ],
      ['L'],
    ),
    lane(
      'L',
      [
        [0, 100],
        [0, 50],
      ],
      ['G'],
    ),
    lane('G', [
      [0, 50],
      [0, 20],
    ]),
  ]);
  const exact: LaneBounds = { minX: 0, maxX: 100, minY: 0, maxY: 100 };
  const trip: Trip = { from: [50, 0], to: [0, 40] };

  it('境界線上はちょうど内側として通す', () => {
    expect(route(square, { ...trip, bounds: exact })).toEqual(route(square, trip));
  });

  it.each<[keyof LaneBounds, number]>([
    ['minX', 1],
    ['maxX', 99],
    ['minY', 1],
    ['maxY', 99],
  ])('%s を 1m 内側へ寄せると経路なしになる', (side, value) => {
    expect(route(square, { ...trip, bounds: { ...exact, [side]: value } })).toBeNull();
  });

  it('途中の 1 点だけ境界を出る車線は避け、長くても内側の車線を通る', () => {
    const net = network([
      lane(
        'A',
        [
          [0, 0],
          [10, 0],
        ],
        ['out', 'in'],
      ),
      lane(
        'out',
        [
          [10, 0],
          [25, -9],
          [40, 0],
        ],
        ['G'],
      ),
      lane(
        'in',
        [
          [10, 0],
          [25, 40],
          [40, 0],
        ],
        ['G'],
      ),
      lane('G', [
        [40, 0],
        [60, 0],
      ]),
    ]);
    const found = route(net, { from: [0, 0], to: [50, 0], bounds: { minX: 0, maxX: 100, minY: -5, maxY: 100 } });
    expect(found?.some(([, y]) => y > 30)).toBe(true);
  });

  it('目標車線は、使わない先の部分が境界を出ていてもよい', () => {
    const net = network([
      lane(
        'A',
        [
          [0, 0],
          [10, 0],
        ],
        ['G'],
      ),
      lane('G', [
        [10, 0],
        [200, 0],
      ]),
    ]);
    const bounds = { minX: 0, maxX: 50, minY: -5, maxY: 5 };
    expect(route(net, { from: [0, 0], to: [30, 0], bounds })?.at(-1)).toEqual([30, 0]);
    expect(route(net, { from: [0, 0], to: [60, 0], bounds })).toBeNull();
  });
});

describe('findLaneGraphPath の freeTurns', () => {
  /** 3 車線の右端からだけ曲がれ、曲がった先は 2 車線の左端に入る交差点 */
  const net = network([
    lane(
      'a0',
      [
        [0, 0],
        [30, 0],
      ],
      [],
      { rightId: 'a1' },
    ),
    lane(
      'a1',
      [
        [0, 3],
        [30, 3],
      ],
      [],
      { leftId: 'a0', rightId: 'a2' },
    ),
    lane(
      'a2',
      [
        [0, 6],
        [30, 6],
      ],
      ['turn'],
      { leftId: 'a1', rightId: 'gone' },
    ),
    lane(
      'turn',
      [
        [30, 6],
        [36, 12],
      ],
      ['b0'],
    ),
    lane(
      'b0',
      [
        [36, 12],
        [36, 40],
      ],
      [],
      { rightId: 'b1' },
    ),
    lane(
      'b1',
      [
        [33, 12],
        [33, 60],
      ],
      [],
      { leftId: 'b0' },
    ),
  ]);

  it.each<[string, Point]>([
    ['左端', [10, 0]],
    ['中央', [10, 3]],
  ])('%sの車線からでも右端の接続路で曲がれる', (_, from) => {
    const trip: Trip = { from, to: [36, 30] };
    expect(route(net, trip)).toBeNull();
    expect(route(net, { ...trip, freeTurns: true })?.at(-1)).toEqual([36, 30]);
  });

  it('接続路が入る車線の隣が目標でも着き、短い車線の終点から目標点へ向かう', () => {
    const trip: Trip = { from: [10, 6], to: [33, 50] };
    expect(route(net, trip)).toBeNull();
    expect(route(net, { ...trip, freeTurns: true })?.slice(-3)).toEqual([
      [36, 36],
      [36, 40],
      [33, 50],
    ]);
  });
});
