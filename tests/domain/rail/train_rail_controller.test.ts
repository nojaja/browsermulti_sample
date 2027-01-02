import { describe, expect, it, vi } from 'vitest';
import type { RailPlayableBounds, RailTrack } from '../../../src/domain/rail/trainTracks';
import { VEHICLES } from '../../../src/game-app/game/constants';
import { TrainRailController } from '../../../src/game-app/game/systems/vehicle/TrainRailController';
import { RailVehicle } from '../../../src/game-app/game/VehicleActor';
import type { IWorldState } from '../../../src/game-app/game/WorldTypes';

const MAX = VEHICLES.train.maxSpeed;

/** 既定のセーフエリア（1 辺 1000m） */
const BOUNDS: RailPlayableBounds = { hasBorder: true, minX: 0, maxX: 1000, minY: 0, maxY: 1000 };

/**
 * 路線上を走る列車と運行制御を作る
 * @param track 路線
 * @param over 列車に付ける値
 * @param stations 駅
 * @returns 列車と運行制御
 */
function railway(track: Partial<RailTrack>, over: Partial<RailVehicle> = {}, stations: unknown[] = []) {
  const train = new RailVehicle('train', 't', undefined, 0, 0, 0);
  Object.assign(train, { active: true, trackId: 'line', waypointIndex: 1, speed: MAX }, over);
  const line: RailTrack = { id: 'line', closed: false, points: [], ...track };
  const world = {
    getRailVehicles: vi.fn(() => [train]),
    getRailVehicle: vi.fn((): RailVehicle | null => null),
    map: { railTracks: [line], trainLoopWaypoints: [], trainStations: stations, playableBounds: BOUNDS },
  };
  return { train, world, line, ctrl: new TrainRailController(world as unknown as IWorldState) };
}

/** 南東へ伸びる長い区間（3:4 の向き） */
const LONG = [
  { x: 100, y: 100 },
  { x: 400, y: 500 },
  { x: 900, y: 500 },
];

describe('列車の走行', () => {
  it('目標点へ向けて速さ × 時間だけ進み、標高は残り距離に応じて近づける', () => {
    const points = [
      { x: 100, y: 100, z: 2 },
      { x: 400, y: 500, z: 12 },
      { x: 900, y: 500, z: 0 },
    ];
    const { train, ctrl } = railway({ points }, { x: 100, y: 100, elevationZ: 2, speed: MAX });
    ctrl.updateTrain(0.5);
    const step = MAX * 0.5;
    expect([train.x, train.y]).toEqual([expect.closeTo(100 + 0.6 * step, 9), expect.closeTo(100 + 0.8 * step, 9)]);
    expect(train.angle).toBeCloseTo(Math.atan2(4, 3), 9);
    expect(train.elevationZ).toBeCloseTo(2 + (10 * step) / 500, 9);
    train.elevationZ = undefined;
    ctrl.updateTrain(0.1);
    expect(train.elevationZ).toBe(12);
  });

  it('標高の無い区間では標高を変えない', () => {
    const { train, ctrl } = railway({ points: LONG }, { x: 100, y: 100, elevationZ: 5 });
    ctrl.updateTrain(0.1);
    expect(train.elevationZ).toBe(5);
  });

  it('発車直後はゆっくり動き、加速が強まってから最高速で巡航する', () => {
    const { train, ctrl } = railway({ points: LONG }, { x: 100, y: 100, speed: 0, stationPhase: 'exit' });
    const speeds = Array.from({ length: 8 }, () => {
      ctrl.updateTrain(0.5);
      return train.speed;
    });
    expect(speeds).toEqual([0.75, 3, 6.75, 12, 18, 24, MAX, MAX].map((v) => expect.closeTo(v, 8)));
    const fine = railway({ points: LONG }, { x: 100, y: 100, speed: 0, stationPhase: 'exit' });
    for (let i = 0; i < 75; i++) fine.ctrl.updateTrain(1 / 30);
    expect(fine.train.speed).toBeCloseTo(speeds[4], 8);
  });

  it('停止からの加速は駅の出口と巡航で共通、進入中は毎秒 14 ずつ 4 まで落とす', () => {
    /**
     * 0.1 秒進めた後の速さ
     * @param stationPhase 段階
     * @param speed 速さ
     * @returns 進めた後の速さ
     */
    const next = (stationPhase: RailVehicle['stationPhase'], speed: number): number => {
      const { train, ctrl } = railway({ points: LONG }, { x: 100, y: 100, stationPhase, speed });
      ctrl.updateTrain(0.1);
      return train.speed;
    };
    expect(next('cruise', 2)).toBeCloseTo(3 * (Math.sqrt(2 / 3) + 0.1) ** 2, 9);
    expect(next('cruise', MAX - 0.5)).toBe(MAX);
    expect(next('cruise', 0)).toBeCloseTo(0.03, 9);
    expect(next('exit', 0)).toBeCloseTo(0.03, 9);
    expect(next('entry', 10)).toBeCloseTo(8.6, 9);
    expect(next('entry', 4.5)).toBe(4);
  });

  it('止めた列車・路線の無い列車・目標点の無い列車は動かさない', () => {
    for (const over of [{ active: false }, { waypointIndex: 9 }]) {
      const { train, ctrl } = railway({ points: LONG }, { x: 100, y: 100, ...over });
      ctrl.updateTrain(1);
      expect([train.x, train.y, train.speed]).toEqual([100, 100, MAX]);
    }
    const { train, world, ctrl } = railway({ points: LONG }, { x: 100, y: 100, speed: 0 });
    world.map.railTracks = [];
    ctrl.updateTrain(1);
    expect([train.x, train.y, train.speed]).toEqual([100, 100, 0]);
  });

  it('一覧が空なら単独の列車を動かし、それも無ければ何もしない', () => {
    const { train, world, ctrl } = railway({ points: LONG }, { x: 100, y: 100 });
    world.getRailVehicles.mockReturnValue([]);
    expect(() => ctrl.updateTrain(0.1)).not.toThrow();
    expect(train.x).toBe(100);
    world.getRailVehicle.mockReturnValue(train);
    ctrl.updateTrain(0.1);
    expect(train.x).toBeGreaterThan(100);
  });

  it('1 歩で届く距離なら目標点に合わせ、向きに沿って次の点を目指す', () => {
    const points = LONG.map((p, i) => ({ ...p, z: i }));
    const { train, ctrl } = railway({ points }, { x: 398, y: 500 });
    ctrl.updateTrain(0.1);
    expect([train.x, train.y, train.elevationZ, train.waypointIndex]).toEqual([400, 500, 1, 2]);
    Object.assign(train, { x: 401, y: 500, waypointIndex: 1, direction: -1 });
    ctrl.updateTrain(0.1);
    expect([train.x, train.waypointIndex]).toEqual([400, 0]);
  });
});

describe('駅での停車', () => {
  /**
   * 横に並んだ進入・停止・発車の区域を持つ駅
   * @param x0 左端
   * @returns 駅
   */
  const station = (x0: number) => ({
    id: 'st',
    entry: { x: x0, y: 90, w: 10, h: 20 },
    stop: { x: x0 + 20, y: 90, w: 10, h: 20 },
    exit: { x: x0 + 40, y: 90, w: 10, h: 20 },
  });

  /**
   * 指定の位置と段階で 1 回だけ更新する
   * @param x X
   * @param y Y
   * @param stationPhase 段階
   * @returns 列車
   */
  const visit = (x: number, y: number, stationPhase: RailVehicle['stationPhase']): RailVehicle => {
    const over = { x, y, stationPhase, currentStationId: 'before', speed: 8, waypointIndex: 1 };
    const { train, ctrl } = railway(
      {
        points: [
          { x: 0, y: 100 },
          { x: 900, y: 100 },
        ],
      },
      over,
      [station(300)],
    );
    ctrl.updateTrain(0);
    return train;
  };

  it('進入区域で減速とチャイム、停止区域で 3 秒停車、発車区域で巡航に戻る', () => {
    expect(visit(305, 100, 'cruise')).toMatchObject({
      stationPhase: 'entry',
      currentStationId: 'st',
      approachChimeSeq: 1,
    });
    expect(visit(325, 100, 'entry')).toMatchObject({
      stationPhase: 'platform',
      currentStationId: 'st',
      stationTimer: 3,
      speed: 0,
    });
    for (const phase of ['exit', 'entry'] as const) {
      expect(visit(345, 100, phase)).toMatchObject({ stationPhase: 'cruise', currentStationId: null });
    }
  });

  it('区域と段階が合わなければ何も変えない', () => {
    for (const [x, phase] of [
      [305, 'exit'],
      [325, 'cruise'],
      [325, 'exit'],
      [345, 'cruise'],
    ] as const) {
      expect(visit(x, 100, phase)).toMatchObject({
        stationPhase: phase,
        currentStationId: 'before',
        approachChimeSeq: 0,
      });
    }
  });

  it('区画の並びと逆向きに走る列車は、出口側から進入して停車し、入口側で巡航に戻る', () => {
    const points = [
      { x: 700, y: 100 },
      { x: 0, y: 100 },
    ];
    const start = { x: 380, y: 100, angle: Math.PI, speed: 8 };
    const { train, ctrl } = railway({ points }, start, [station(300)]);
    const seen: string[] = [];
    for (let i = 0; i < 200 && train.x > 200; i++) {
      ctrl.updateTrain(0.1);
      if (seen.at(-1) !== train.stationPhase) seen.push(train.stationPhase);
    }
    expect(seen).toEqual(['cruise', 'entry', 'platform', 'exit', 'cruise']);
    expect(train.approachChimeSeq).toBe(1);
  });

  it('区域は縁を含む', () => {
    for (const [x, y, inside] of [
      [300, 100, true],
      [310, 100, true],
      [305, 90, true],
      [305, 110, true],
      [299.9, 100, false],
      [310.1, 100, false],
      [305, 89.9, false],
      [305, 110.1, false],
    ] as const) {
      expect(visit(x, y, 'cruise').stationPhase).toBe(inside ? 'entry' : 'cruise');
    }
  });

  it('停車時間が 0 になったら発車メロディを鳴らして発車する', () => {
    const { train, ctrl } = railway(
      { points: LONG },
      { x: 100, y: 100, stationPhase: 'platform', stationTimer: 1, speed: 5 },
    );
    ctrl.updateTrain(0.5);
    expect(train).toMatchObject({
      stationPhase: 'platform',
      stationTimer: 0.5,
      speed: 0,
      departureMelodySeq: 0,
      x: 100,
    });
    ctrl.updateTrain(0.5);
    expect(train).toMatchObject({ stationPhase: 'exit', stationTimer: 0, departureMelodySeq: 1 });
  });
});

describe('上り・下りの組になる線路', () => {
  /**
   * 東西の複線の終点の手前に列車を置く
   * @param from 上りの始点 X
   * @param to 上りの終点 X
   * @param trackId 走っている線路
   * @returns 列車と運行制御
   */
  function doubleTrack(from: number, to: number, trackId: 'line' | 'back') {
    const up = [
      { x: from, y: 98, z: 3 },
      { x: to, y: 98, z: 5 },
    ];
    const down = [
      { x: to, y: 102, z: 5 },
      { x: from, y: 102, z: 3 },
    ];
    const last = trackId === 'line' ? up[1] : down[1];
    const over = {
      trackId,
      x: last.x,
      y: last.y,
      angle: trackId === 'line' ? 0 : Math.PI,
      terminalApproachNotified: true,
    };
    const { train, world, ctrl } = railway({ points: up, pairedTrackId: 'back' }, over);
    world.map.railTracks.push({ id: 'back', closed: false, points: down, pairedTrackId: 'line' });
    return { train, ctrl };
  }

  it('エリア内の終点では、相手の線路へ移って停車し、折り返す', () => {
    const { train, ctrl } = doubleTrack(100, 900, 'line');
    ctrl.updateTrain(0.1);
    expect(train).toMatchObject({
      trackId: 'back',
      x: 900,
      y: 102,
      elevationZ: 5,
      waypointIndex: 1,
      direction: 1,
      stationPhase: 'platform',
      stationTimer: 3,
      speed: 0,
      currentStationId: 'back_terminal_1',
      terminalApproachNotified: false,
    });
    expect(Math.cos(train.angle)).toBeCloseTo(-1, 9);
    for (let i = 0; i < 40; i++) ctrl.updateTrain(0.1);
    expect(train.x).toBeLessThan(900);
    expect(train.y).toBe(102);
  });

  it('エリア外の終点では、始点も外なら同じ線路を、始点が中なら相手の線路を走り直す', () => {
    const through = doubleTrack(-50, 1050, 'line');
    through.ctrl.updateTrain(0.1);
    expect(through.train).toMatchObject({ trackId: 'line', x: -50, y: 98, stationPhase: 'cruise', speed: MAX });

    const stub = doubleTrack(100, 1050, 'line');
    stub.ctrl.updateTrain(0.1);
    expect(stub.train).toMatchObject({ trackId: 'back', x: 1050, y: 102, stationPhase: 'cruise', speed: MAX });
  });
});

describe('終点での折り返しと再出発', () => {
  const inside = [
    { x: 100, y: 100 },
    { x: 500, y: 100 },
    { x: 900, y: 100 },
  ];

  it('セーフエリア内の終点の 45m 手前で 1 回だけチャイムを鳴らして減速する', () => {
    for (const [x, waypointIndex, chimes] of [
      [855, 2, 1],
      [854, 2, 0],
      [490, 1, 0],
      [145, 0, 1],
    ]) {
      const { train, ctrl } = railway({ points: inside }, { x, y: 100, waypointIndex, speed: 4 });
      ctrl.updateTrain(0);
      ctrl.updateTrain(0);
      expect([train.approachChimeSeq, train.terminalApproachNotified]).toEqual([chimes, chimes === 1]);
      expect(train.stationPhase).toBe(chimes ? 'entry' : 'cruise');
    }
  });

  it('環状線やセーフエリア外の終点では手前で減速しない', () => {
    const ring = railway({ points: inside, closed: true }, { x: 880, y: 100, waypointIndex: 2 });
    ring.ctrl.updateTrain(0);
    const points = [...inside.slice(0, 2), { x: 1100, y: 100 }];
    const outside = railway({ points }, { x: 1090, y: 100, waypointIndex: 2 });
    outside.ctrl.updateTrain(0);
    expect([ring.train.stationPhase, outside.train.stationPhase]).toEqual(['cruise', 'cruise']);
  });

  it('終点に着いたら 3 秒停車し、向きを変えて手前の点を目指す', () => {
    for (const [x, waypointIndex, direction, next] of [
      [900, 2, 1, 1],
      [100, 0, -1, 1],
    ] as const) {
      const over = { x, y: 100, waypointIndex, direction, angle: 0.5, terminalApproachNotified: true };
      const { train, ctrl } = railway({ points: inside }, over);
      ctrl.updateTrain(0);
      expect(train).toMatchObject({
        direction: -direction,
        waypointIndex: next,
        angle: expect.closeTo(0.5 + Math.PI, 9),
        stationPhase: 'platform',
        stationTimer: 3,
        speed: 0,
        currentStationId: 'line_terminal_1',
        terminalApproachNotified: false,
      });
    }
  });

  it('エリア外の端に着いたら、両端とも外なら反対の端、片端だけなら外側の端から走り直す', () => {
    const middle = { x: 500, y: 100, z: 5 };
    const [west, east] = [
      { x: -100, y: 100, z: 1 },
      { x: 1100, y: 100, z: 9 },
    ];
    const [w, e] = [
      { x: 100, y: 100, z: 2 },
      { x: 900, y: 100, z: 8 },
    ];
    for (const [points, waypointIndex, direction, expected] of [
      [[west, middle, east], 2, 1, { x: -100, elevationZ: 1, waypointIndex: 1, direction: 1 }],
      [[west, middle, east], 0, -1, { x: 1100, elevationZ: 9, waypointIndex: 1, direction: -1 }],
      [[w, middle, east], 2, 1, { x: 1100, elevationZ: 9, waypointIndex: 1, direction: -1 }],
      [[west, middle, e], 0, -1, { x: -100, elevationZ: 1, waypointIndex: 1, direction: 1 }],
    ] as const) {
      const at = points[waypointIndex];
      const over = {
        x: at.x,
        y: at.y,
        waypointIndex,
        direction,
        speed: 5,
        stationPhase: 'exit',
        terminalApproachNotified: true,
      };
      const { train, ctrl } = railway({ points: [...points] }, over as Partial<RailVehicle>);
      ctrl.updateTrain(0);
      expect(train).toMatchObject({
        ...expected,
        y: 100,
        stationPhase: 'cruise',
        terminalApproachNotified: false,
        speed: MAX,
      });
    }
  });

  it('環状線は最後の点の次に最初の点を目指し、エリア外に出たら次の外の点から入り直す', () => {
    const loop = [
      { x: 100, y: 100, z: 1 },
      { x: 900, y: 100, z: 2 },
      { x: 900, y: 900, z: 3 },
    ];
    const { train, ctrl } = railway({ points: loop, closed: true }, { x: 900, y: 900, waypointIndex: 2 });
    ctrl.updateTrain(0);
    expect(train).toMatchObject({ x: 900, y: 900, elevationZ: 3, waypointIndex: 0 });

    const points = [
      { x: 500, y: 100, z: 0 },
      { x: 1100, y: 100, z: 1 },
      { x: 1200, y: 500, z: 2 },
      { x: 500, y: 900, z: 3 },
      { x: -50, y: 500, z: 4 },
    ];
    for (const [from, to] of [
      [1, 2],
      [2, 4],
      [4, 1],
    ]) {
      const r = railway({ points, closed: true }, { x: points[from].x, y: points[from].y, waypointIndex: from });
      r.ctrl.updateTrain(0);
      expect(r.train).toMatchObject({
        x: points[to].x,
        y: points[to].y,
        elevationZ: to,
        waypointIndex: (to + 1) % 5,
      });
    }
    // 外の点が 1 つだけなら、そのまま次の点へ進む
    const single = railway({ points: points.slice(0, 2), closed: true }, { x: 1100, y: 100, waypointIndex: 1 });
    single.ctrl.updateTrain(0);
    expect(single.train).toMatchObject({ x: 1100, y: 100, elevationZ: 1, waypointIndex: 0 });
  });
});
