import { describe, expect, it, vi } from 'vitest';
import type { PathPoint } from '../../../../../src/game-app/game/systems/bot/BotPathfinder';
import type { PlayerEntity, VehicleActor } from '../../../../../src/game-app/game/WorldTypes';
import type { PlayerInputState } from '../../../../../src/game-app/input/InputManager';
import { TileType } from '../../../../../src/map/MapTypes';
import { addPlayer, addVehicle, type BotHarness, createBotHarness, setPlayableBounds } from '../../../../helpers/game/botAiHarness';

/** 経路キャッシュ（BotPathState と同形）。 */
interface PathState {
  targetId: string;
  goalX: number;
  goalY: number;
  waypoints: PathPoint[];
  waypointIndex: number;
  repathTimer: number;
  minCooldown: number;
  inVehicle: boolean;
  laneRoute?: boolean;
}

/** 境界・経路幾何の非公開メンバーへテストからアクセスするための型。 */
interface Internals {
  pathCache: Map<string, PathState>;
  botRoamGoal: Map<string, PathPoint>;
  botFinalTargetFlag: Map<string, boolean>;
  getBotBounds(): { minX: number; maxX: number; minY: number; maxY: number } | null;
  clampToBotBounds(x: number, y: number): PathPoint;
  clampRoamGoal(x: number, y: number): PathPoint;
  isInsideOptionalBounds(
    x: number,
    y: number,
    b: { minX: number; maxX: number; minY: number; maxY: number } | null,
  ): boolean;
  driveAwayFrom(bot: PlayerEntity, fromX: number, fromY: number, goalId: string, dt: number): PlayerInputState;
  resolvePathWaypoint(...args: unknown[]): PathPoint;
  driveBotTowards(...args: unknown[]): PlayerInputState;
  hasClearShotLine(...args: unknown[]): boolean;
  getOrCreateRoamGoal(bot: PlayerEntity): PathPoint;
  clampGoalForGrid(bot: PlayerEntity, x: number, y: number): PathPoint;
  isExcessiveMissionDetour(bot: PlayerEntity, goalId: string, gx: number, gy: number, path: PathPoint[]): boolean;
  isLanePathClear(bot: PlayerEntity, waypoints: PathPoint[], clearance: number): boolean;
  isSharpCorner(px: number, py: number, wp: PathPoint, next: PathPoint): boolean;
  isWaypointBehindVehicle(veh: VehicleActor, wp: PathPoint): boolean;
  isWaypointPassed(bot: PlayerEntity, veh: VehicleActor | null, cache: PathState, reach: number): boolean;
  extendKeptLaneRoute(bot: PlayerEntity, cache: PathState, goalId: string, gx: number, gy: number): void;
  computeRepathDelay(hasPath: boolean, usedLane: boolean): number;
  pickActiveWaypoint(bot: PlayerEntity, cache: PathState, inVehicle: boolean, gx: number, gy: number): PathPoint;
  pickLaneRoutePursuitPoint(
    bot: PlayerEntity,
    cache: PathState,
    speed: number,
    reach: number,
    gx: number,
    gy: number,
  ): PathPoint;
}

type H = BotHarness<Internals>;

/**
 * 境界・経路幾何用のハーネスを生成する。
 * @param random world.random.next() の固定値
 * @returns ハーネス
 */
function harness(random = 0): H {
  return createBotHarness<Internals>({ random });
}

/**
 * 経路キャッシュを作る。
 * @param waypoints ウェイポイント列
 * @param extra 上書きするプロパティ
 * @returns 経路キャッシュ
 */
function pathState(waypoints: PathPoint[], extra: Partial<PathState> = {}): PathState {
  return {
    targetId: 'g',
    goalX: 500,
    goalY: 500,
    waypoints,
    waypointIndex: 0,
    repathTimer: 0,
    minCooldown: 0,
    inVehicle: true,
    laneRoute: true,
    ...extra,
  };
}

describe('BotAiController 境界: getBotBounds / clampToBotBounds', () => {
  it('境界なしマップ・境界フラグなしでは null を返す', () => {
    const h = harness();
    expect(h.internals.getBotBounds()).toBeNull();
    h.world.map = {
      width: 10,
      height: 10,
      tileSize: 1,
      playableBounds: { hasBorder: false, minX: 0, maxX: 100, minY: 0, maxY: 100 },
    };
    expect(h.internals.getBotBounds()).toBeNull();
  });

  it.each([
    [
      { minX: 10, maxX: 100, minY: 20, maxY: 70 },
      { minX: 13, maxX: 97, minY: 23, maxY: 67 },
    ],
    [{ minX: 10, maxX: 16, minY: 20, maxY: 90 }, null],
    [{ minX: 10, maxX: 15, minY: 20, maxY: 90 }, null],
    [
      { minX: 10, maxX: 16.5, minY: 20, maxY: 90 },
      { minX: 13, maxX: 13.5, minY: 23, maxY: 87 },
    ],
    [{ minX: 10, maxX: 90, minY: 20, maxY: 26 }, null],
    [{ minX: 10, maxX: 90, minY: 20, maxY: 25 }, null],
    [
      { minX: 10, maxX: 90, minY: 20, maxY: 26.5 },
      { minX: 13, maxX: 87, minY: 23, maxY: 23.5 },
    ],
  ])('プレイ可能境界から 3m 内側の矩形を返し、幅・高さが余白 2 倍（6m）以下なら null: %o', (pb, expected) => {
    const h = harness();
    setPlayableBounds(h.world, pb);
    expect(h.internals.getBotBounds()).toEqual(expected);
  });

  it('境界の外側の座標を各辺へクランプし、内側はそのまま返す', () => {
    const h = harness();
    setPlayableBounds(h.world, { minX: 10, maxX: 100, minY: 20, maxY: 70 });
    expect(h.internals.clampToBotBounds(-50, 500)).toEqual({ x: 13, y: 67 });
    expect(h.internals.clampToBotBounds(500, -50)).toEqual({ x: 97, y: 23 });
    expect(h.internals.clampToBotBounds(40, 50)).toEqual({ x: 40, y: 50 });
  });

  it('isInsideOptionalBounds は辺上を内側、辺の外を外側とし、境界なしなら常に内側', () => {
    const h = harness();
    const b = { minX: 2, maxX: 10, minY: 4, maxY: 12 };
    const inside = [
      [2, 8],
      [10, 8],
      [6, 4],
      [6, 12],
    ];
    const outside = [
      [1.9, 8],
      [10.1, 8],
      [6, 3.9],
      [6, 12.1],
    ];
    for (const [x, y] of inside) expect(h.internals.isInsideOptionalBounds(x, y, b)).toBe(true);
    for (const [x, y] of outside) expect(h.internals.isInsideOptionalBounds(x, y, b)).toBe(false);
    expect(h.internals.isInsideOptionalBounds(-99, -99, null)).toBe(true);
  });
});

describe('BotAiController 境界: clampRoamGoal', () => {
  it('境界があれば境界でクランプする', () => {
    const h = harness();
    setPlayableBounds(h.world, { minX: 10, maxX: 100, minY: 20, maxY: 70 });
    expect(h.internals.clampRoamGoal(0, 0)).toEqual({ x: 13, y: 23 });
  });

  it('境界がなければマップ端から 10m 内側へクランプする（幅・高さは tileSize 倍）', () => {
    const h = harness();
    h.world.map = { width: 50, height: 40, tileSize: 2 };
    expect(h.internals.clampRoamGoal(-5, 200)).toEqual({ x: 10, y: 70 });
    expect(h.internals.clampRoamGoal(150, -5)).toEqual({ x: 90, y: 10 });
    expect(h.internals.clampRoamGoal(30, 40)).toEqual({ x: 30, y: 40 });
  });

  it.each([
    [10, 50],
    [50, 10],
  ])('マップの幅か高さが 20m 以下（%i x %i タイル, tileSize 2）ならクランプしない', (w, hgt) => {
    const h = harness();
    h.world.map = { width: w, height: hgt, tileSize: 2 };
    expect(h.internals.clampRoamGoal(-5, -5)).toEqual({ x: -5, y: -5 });
  });

  it('マップがなければクランプしない', () => {
    const h = harness();
    expect(h.internals.clampRoamGoal(-5, 999)).toEqual({ x: -5, y: 999 });
  });
});

describe('BotAiController 乗車中の逃走: driveAwayFrom', () => {
  /**
   * 経路解決と運転入力をスタブ化して、逃走目標の引数を記録する。
   * @param h ハーネス
   * @returns 経路解決スパイ
   */
  function stubDrive(h: H): ReturnType<typeof vi.fn> {
    const resolve = vi.fn(() => ({ x: 1, y: 2 }));
    h.internals.resolvePathWaypoint = resolve;
    h.internals.driveBotTowards = vi.fn(() => ({ seq: 0, moveX: 0.5, moveY: -1, aimAngle: 0, actions: 0 }));
    return resolve;
  }

  it('境界がなければ離れる地点と反対向きへ 40m の点を目標にする', () => {
    const h = harness();
    const resolve = stubDrive(h);
    const bot = addPlayer(h, 'bot', 50, 60, { vehicleId: 'car' } as Partial<PlayerEntity>);
    const input = h.internals.driveAwayFrom(bot, 47, 56, 'flee', 0.1);
    const [, goalId, gx, gy, dist, dt, exclude] = resolve.mock.calls[0];
    expect(goalId).toBe('flee');
    expect(gx).toBeCloseTo(74, 9);
    expect(gy).toBeCloseTo(92, 9);
    expect(dist).toBeCloseTo(40, 9);
    expect(dt).toBe(0.1);
    expect(exclude).toBe('car');
    expect(h.internals.driveBotTowards).toHaveBeenCalledWith(bot, 1, 2, false, 0.1);
    expect(input.moveX).toBe(0.5);
  });

  it('離れる地点と同じ位置なら現在地を目標にする', () => {
    const h = harness();
    const resolve = stubDrive(h);
    const bot = addPlayer(h, 'bot', 50, 60);
    h.internals.driveAwayFrom(bot, 50, 60, 'flee', 0);
    const [, , gx, gy, dist] = resolve.mock.calls[0];
    expect([gx, gy, dist]).toEqual([50, 60, 0]);
  });

  it.each([
    ['西端', 20, 70, 30, 70],
    ['東端', 180, 70, 170, 70],
    ['北端', 70, 20, 70, 30],
    ['南端', 70, 180, 70, 170],
  ])('逃走先が境界の外（%s）なら境界中央の方向へ 40m 進む点にする', (_label, bx, by, fx, fy) => {
    const h = harness();
    setPlayableBounds(h.world, { minX: 0, maxX: 200, minY: 0, maxY: 200 });
    const resolve = stubDrive(h);
    const bot = addPlayer(h, 'bot', bx, by);
    h.internals.driveAwayFrom(bot, fx, fy, 'police_evade', 0);
    const cx = 100 - bx;
    const cy = 100 - by;
    const len = Math.hypot(cx, cy);
    const [, , gx, gy, dist] = resolve.mock.calls[0];
    expect(gx).toBeCloseTo(bx + (cx / len) * 40, 9);
    expect(gy).toBeCloseTo(by + (cy / len) * 40, 9);
    expect(dist).toBeCloseTo(40, 9);
  });

  it.each([
    [43, 100, 53, 100, 3, 100],
    [157, 100, 147, 100, 197, 100],
    [100, 43, 100, 53, 100, 3],
    [100, 157, 100, 147, 100, 197],
    [100, 100, 90, 100, 140, 100],
  ])('逃走先が境界の辺上・内側ならそのまま目標にする: bot(%i,%i)', (bx, by, fx, fy, ex, ey) => {
    const h = harness();
    setPlayableBounds(h.world, { minX: 0, maxX: 200, minY: 0, maxY: 200 });
    const resolve = stubDrive(h);
    const bot = addPlayer(h, 'bot', bx, by);
    h.internals.driveAwayFrom(bot, fx, fy, 'flee', 0);
    const [, , gx, gy] = resolve.mock.calls[0];
    expect(gx).toBeCloseTo(ex, 9);
    expect(gy).toBeCloseTo(ey, 9);
  });
});

describe('BotAiController 巡回目標: getOrCreateRoamGoal', () => {
  it('乱数から角度・距離（24〜56m）を決めて目標を作る', () => {
    const h = harness(0.1);
    const bot = addPlayer(h, 'bot', 100, 120);
    const goal = h.internals.getOrCreateRoamGoal(bot);
    const angle = 0.1 * Math.PI * 2;
    const dist = 24 + 0.1 * 32;
    expect(goal.x).toBeCloseTo(100 + Math.cos(angle) * dist, 9);
    expect(goal.y).toBeCloseTo(120 + Math.sin(angle) * dist, 9);
    expect(h.internals.botRoamGoal.get('bot')).toBe(goal);
  });

  it('既存目標まで 4m より遠ければ再利用し、4m 以内なら作り直す', () => {
    const h = harness(0.1);
    const bot = addPlayer(h, 'bot', 100, 120);
    const far = { x: 105, y: 120 };
    h.internals.botRoamGoal.set('bot', far);
    expect(h.internals.getOrCreateRoamGoal(bot)).toBe(far);
    const reached = { x: 104, y: 120 };
    h.internals.botRoamGoal.set('bot', reached);
    expect(h.internals.getOrCreateRoamGoal(bot)).not.toBe(reached);
  });

  it('塞がれた候補は飛ばして次の候補を採用し、作った目標は次回も再利用する', () => {
    const h = harness();
    const seq = [0.1, 0.1, 0.6, 0.6];
    const next = vi.fn(() => seq.shift() ?? 0);
    h.world.random = { next };
    const bot = addPlayer(h, 'bot', 100, 120);
    const a1 = 0.1 * Math.PI * 2;
    const d1 = 24 + 0.1 * 32;
    h.world.blocked.push({ x: 100 + Math.cos(a1) * d1, y: 120 + Math.sin(a1) * d1, r: 0.6 });
    const goal = h.internals.getOrCreateRoamGoal(bot);
    const a2 = 0.6 * Math.PI * 2;
    const d2 = 24 + 0.6 * 32;
    expect(goal.x).toBeCloseTo(100 + Math.cos(a2) * d2, 9);
    expect(goal.y).toBeCloseTo(120 + Math.sin(a2) * d2, 9);
    expect(h.internals.getOrCreateRoamGoal(bot)).toBe(goal);
    expect(next).toHaveBeenCalledTimes(4);
  });

  it('6 回とも塞がれたら最寄りの道路点を目標にし、次回も再利用する', () => {
    const h = harness(0.1);
    const next = vi.fn(() => 0.1);
    h.world.random = { next };
    /**
     * 巡回目標判定（半径 0.6）だけを塞ぐ。
     * @param _x 判定X座標
     * @param _y 判定Y座標
     * @param r 判定半径
     * @returns 半径 0.6 なら true
     */
    h.world.isPointBlocked = (_x: number, _y: number, r: number) => r === 0.6;
    /**
     * 全域を道路タイルとして返す。
     * @returns 道路タイル
     */
    h.world.getTileAtWorld = () => TileType.ROAD;
    const bot = addPlayer(h, 'bot', 100, 120);
    const goal = h.internals.getOrCreateRoamGoal(bot);
    expect(next).toHaveBeenCalledTimes(12);
    expect(goal.x).toBeCloseTo(106, 9);
    expect(goal.y).toBeCloseTo(120, 9);
    expect(h.internals.getOrCreateRoamGoal(bot)).toBe(goal);
    expect(next).toHaveBeenCalledTimes(12);
  });
});

describe('BotAiController 経路幾何: clampGoalForGrid / isExcessiveMissionDetour', () => {
  it('60m 以内の目標はそのまま、遠い目標は 58m 地点へ切り詰める', () => {
    const h = harness();
    const bot = addPlayer(h, 'bot', 10, 20);
    expect(h.internals.clampGoalForGrid(bot, 46, 68)).toEqual({ x: 46, y: 68 });
    const far = h.internals.clampGoalForGrid(bot, 310, 420);
    expect(far.x).toBeCloseTo(10 + 300 * (58 / 500), 9);
    expect(far.y).toBeCloseTo(20 + 400 * (58 / 500), 9);
  });

  /**
   * 指定点列を経由する経路長を持つ経路を返す（bot(10,20) → 目標(22,36)、直線距離 20m）。
   * @param via 経由点
   * @returns 経路
   */
  function detourPath(...via: PathPoint[]): PathPoint[] {
    return [...via, { x: 22, y: 36 }];
  }

  it('至近のミッション目的地で総延長が直線距離の 2.5 倍を超える経路だけ大回りとみなす', () => {
    const h = harness();
    const bot = addPlayer(h, 'bot', 10, 20);
    expect(h.internals.isExcessiveMissionDetour(bot, 'mission_v', 22, 36, detourPath())).toBe(false);
    // 15 + 15 + 20 = 50（ちょうど 2.5 倍）は大回りではない
    expect(
      h.internals.isExcessiveMissionDetour(bot, 'mission_v', 22, 36, detourPath({ x: 10, y: 35 }, { x: 10, y: 20 })),
    ).toBe(false);
    // 16 + 16 + 20 = 52
    expect(
      h.internals.isExcessiveMissionDetour(bot, 'mission_v', 22, 36, detourPath({ x: 10, y: 36 }, { x: 10, y: 20 })),
    ).toBe(true);
  });

  it('ミッション以外の目標・直線距離 25m 超では大回り判定しない（25m ちょうどは判定する）', () => {
    const h = harness();
    const bot = addPlayer(h, 'bot', 10, 20);
    const loop = [
      { x: 10, y: 80 },
      { x: 10, y: 20 },
    ];
    expect(h.internals.isExcessiveMissionDetour(bot, 'roam_veh', 22, 36, detourPath(...loop))).toBe(false);
    expect(h.internals.isExcessiveMissionDetour(bot, 'x_mission_', 22, 36, detourPath(...loop))).toBe(false);
    expect(h.internals.isExcessiveMissionDetour(bot, 'mission_v', 25, 40, [...loop, { x: 25, y: 40 }])).toBe(true);
    expect(h.internals.isExcessiveMissionDetour(bot, 'mission_v', 28, 44, [...loop, { x: 28, y: 44 }])).toBe(false);
    expect(h.internals.isExcessiveMissionDetour(bot, 'mission_v', 10, 20, loop)).toBe(false);
  });
});

describe('BotAiController 経路幾何: isLanePathClear / computeRepathDelay', () => {
  it('空の経路は通行不可', () => {
    const h = harness();
    const bot = addPlayer(h, 'bot', 1, 2);
    expect(h.internals.isLanePathClear(bot, [], 1.6)).toBe(false);
  });

  it('末尾区間を除く各区間を半径 = 余裕半径 × 0.6 で射線判定する', () => {
    const h = harness();
    const bot = addPlayer(h, 'bot', 1, 2, { z: 3 } as Partial<PlayerEntity>);
    const shot = vi.fn(() => true);
    h.internals.hasClearShotLine = shot;
    const wps = [
      { x: 5, y: 2 },
      { x: 9, y: 2 },
      { x: 13, y: 2 },
    ];
    expect(h.internals.isLanePathClear(bot, wps, 2)).toBe(true);
    expect(shot.mock.calls).toEqual([
      [1, 2, 5, 2, 3, 1.2],
      [5, 2, 9, 2, 3, 1.2],
    ]);
  });

  it('途中区間が塞がれていれば通行不可', () => {
    const h = harness();
    const bot = addPlayer(h, 'bot', 1, 2);
    h.internals.hasClearShotLine = vi.fn((...args: unknown[]) => args[2] !== 9);
    const wps = [
      { x: 5, y: 2 },
      { x: 9, y: 2 },
      { x: 13, y: 2 },
    ];
    expect(h.internals.isLanePathClear(bot, wps, 2)).toBe(false);
  });

  it('再探索間隔は経路の有無と車線経路かで基準値と揺らぎ幅が変わる', () => {
    const h = harness(0.5);
    expect(h.internals.computeRepathDelay(false, false)).toBeCloseTo(0.675, 9);
    expect(h.internals.computeRepathDelay(true, true)).toBeCloseTo(1.15, 9);
    expect(h.internals.computeRepathDelay(true, false)).toBeCloseTo(0.425, 9);
  });
});

describe('BotAiController 経路幾何: 急カーブ・後方・通過判定', () => {
  it('現在地→経由点→次点の折れ角が 0.35rad を超えると急カーブ', () => {
    const h = harness();
    const wp = { x: 13, y: 15 };
    const base = Math.PI / 4;
    /**
     * 経由点から基準角 + d の方向へ 10m 先の点を返す。
     * @param d 基準角からの折れ角
     * @returns 次点
     */
    const next = (d: number) => ({ x: wp.x + Math.cos(base + d) * 10, y: wp.y + Math.sin(base + d) * 10 });
    expect(h.internals.isSharpCorner(3, 5, wp, next(0.3))).toBe(false);
    expect(h.internals.isSharpCorner(3, 5, wp, next(-0.3))).toBe(false);
    expect(h.internals.isSharpCorner(3, 5, wp, next(0.4))).toBe(true);
    expect(h.internals.isSharpCorner(3, 5, wp, next(-0.4))).toBe(true);
  });

  it('車体後方 8m 以内のウェイポイントだけを後方とみなす', () => {
    const h = harness();
    const veh = { x: 5, y: 5, angle: 0 } as VehicleActor;
    expect(h.internals.isWaypointBehindVehicle(veh, { x: 1, y: 5 })).toBe(true);
    expect(h.internals.isWaypointBehindVehicle(veh, { x: -3, y: 5 })).toBe(true);
    expect(h.internals.isWaypointBehindVehicle(veh, { x: -4, y: 5 })).toBe(false);
    expect(h.internals.isWaypointBehindVehicle(veh, { x: 9, y: 5 })).toBe(false);
    expect(h.internals.isWaypointBehindVehicle(veh, { x: 5, y: 9 })).toBe(false);
  });

  it('車体の向きに沿った前後で判定する（北向き車両）', () => {
    const h = harness();
    const veh = { x: 5, y: 5, angle: Math.PI / 2 } as VehicleActor;
    expect(h.internals.isWaypointBehindVehicle(veh, { x: 6, y: 1 })).toBe(true);
    expect(h.internals.isWaypointBehindVehicle(veh, { x: 6, y: 9 })).toBe(false);
  });

  it('最終ウェイポイントは到達距離以内（ちょうどを含む）で通過済み', () => {
    const h = harness();
    const bot = addPlayer(h, 'bot', 8, 20);
    const cache = pathState([{ x: 9.25, y: 20 }]);
    expect(h.internals.isWaypointPassed(bot, null, cache, 1.25)).toBe(true);
    expect(h.internals.isWaypointPassed(bot, null, cache, 1.2)).toBe(false);
  });
});

describe('BotAiController 経路追従: extendKeptLaneRoute（distToSegment）', () => {
  const route = [
    { x: 20, y: 30 },
    { x: 120, y: 30 },
    { x: 120, y: 130 },
  ];

  /**
   * 乗車中 BOT で経路維持判定を行い、再探索タイマーが延長されたかを返す。
   * @param bx BOT X
   * @param by BOT Y
   * @param wps ウェイポイント列
   * @param extra キャッシュの上書き
   * @param goal 判定に渡す目標座標
   * @returns 延長されたら true
   */
  function kept(
    bx: number,
    by: number,
    wps: PathPoint[] = route,
    extra: Partial<PathState> = {},
    goal = { x: 500, y: 500 },
  ): boolean {
    const h = harness();
    const bot = addPlayer(h, 'bot', bx, by, { vehicleId: 'car' } as Partial<PlayerEntity>);
    const cache = pathState(wps, extra);
    h.internals.extendKeptLaneRoute(bot, cache, 'g', goal.x, goal.y);
    return cache.repathTimer === 1;
  }

  it('線分まで 12m 以内なら再探索を先送りし、12m を超えれば先送りしない', () => {
    expect(kept(70, 41.9)).toBe(true);
    expect(kept(70, 42)).toBe(true);
    expect(kept(70, 42.1)).toBe(false);
    expect(kept(70, 18.1)).toBe(true);
    expect(kept(131.9, 80)).toBe(true);
    expect(kept(132.1, 80)).toBe(false);
  });

  it('線分の端より外側では端点までの距離で判定する', () => {
    expect(kept(5, 30)).toBe(false);
    expect(kept(9, 30)).toBe(true);
    expect(kept(120, 145)).toBe(false);
  });

  it('長さ 0 の線分は始点までの距離で判定する', () => {
    const degenerate = [
      { x: 20, y: 30 },
      { x: 20, y: 30 },
    ];
    expect(kept(25, 35, degenerate)).toBe(true);
    expect(kept(32, 30, degenerate)).toBe(true);
    expect(kept(32.5, 30, degenerate)).toBe(false);
  });

  it('車線経路でない・再探索時期前・目標違い・徒歩・目標移動 2.5m 以上では先送りしない', () => {
    expect(kept(70, 30, route, { laneRoute: false })).toBe(false);
    expect(kept(70, 30, route, { repathTimer: 0.2 })).toBe(false);
    expect(kept(70, 30, route, { targetId: 'other' })).toBe(false);
    expect(kept(70, 30, route, {}, { x: 501.5, y: 502 })).toBe(false);
    expect(kept(70, 30, route, {}, { x: 501.4, y: 502 })).toBe(true);
    const h = harness();
    const walker = addPlayer(h, 'bot', 70, 30);
    const cache = pathState(route);
    h.internals.extendKeptLaneRoute(walker, cache, 'g', 500, 500);
    expect(cache.repathTimer).toBe(0);
  });

  /**
   * x 軸上を 40m 間隔で並ぶ 10 点の経路のうち、指定区間だけを BOT の近くへ寄せる。
   * @param nearSegment BOT 近くへ寄せる区間の終点インデックス
   * @returns ウェイポイント列
   */
  function lineWithNearSegment(nearSegment: number): PathPoint[] {
    return Array.from({ length: 10 }, (_, i) => ({
      x: i * 40,
      y: i === nearSegment - 1 || i === nearSegment ? 0 : 100,
    }));
  }

  it('現在ウェイポイントの 1 つ前から 3 区間先までだけを判定する', () => {
    const idx = { waypointIndex: 5 };
    expect(kept(260, 0, lineWithNearSegment(7), idx)).toBe(true);
    expect(kept(180, 0, lineWithNearSegment(5), idx)).toBe(true);
    expect(kept(300, 0, lineWithNearSegment(8), idx)).toBe(false);
    expect(kept(100, 0, lineWithNearSegment(3), idx)).toBe(false);
  });
});

describe('BotAiController 経路追従: pickActiveWaypoint / pickLaneRoutePursuitPoint', () => {
  it('徒歩の到達判定距離は 1.2m、乗車中は車速 0 で 2.6m', () => {
    const h = harness();
    const walker = addPlayer(h, 'walker', 0, 0);
    const foot = pathState([{ x: 1.25, y: 0 }], { laneRoute: false, inVehicle: false });
    expect(h.internals.pickActiveWaypoint(walker, foot, false, 50, 60)).toEqual({ x: 1.25, y: 0 });
    addVehicle(h, 'car', 0, 0);
    const driver = addPlayer(h, 'driver', 0, 0, { vehicleId: 'car' } as Partial<PlayerEntity>);
    const near = pathState([{ x: 2.5, y: 0 }], { laneRoute: false });
    expect(h.internals.pickActiveWaypoint(driver, near, true, 50, 60)).toEqual({ x: 50, y: 60 });
    const far = pathState([{ x: 5, y: 0 }], { laneRoute: false });
    expect(h.internals.pickActiveWaypoint(driver, far, true, 50, 60)).toEqual({ x: 5, y: 0 });
  });

  it('乗車中は返す点が最終目標かを記録する', () => {
    const h = harness();
    addVehicle(h, 'car', 0, 0);
    const driver = addPlayer(h, 'driver', 0, 0, { vehicleId: 'car' } as Partial<PlayerEntity>);
    const wps = [
      { x: 40, y: 0 },
      { x: 80, y: 0 },
    ];
    expect(h.internals.pickActiveWaypoint(driver, pathState(wps, { laneRoute: false }), true, 90, 0)).toEqual(wps[0]);
    expect(h.internals.botFinalTargetFlag.get('driver')).toBe(false);
    const done = pathState(wps, { laneRoute: false, waypointIndex: 2 });
    expect(h.internals.pickActiveWaypoint(driver, done, true, 90, 0)).toEqual({ x: 90, y: 0 });
    expect(h.internals.botFinalTargetFlag.get('driver')).toBe(true);
  });

  it('最後の点へ向かっている間も最終目標として記録し、到達距離は車速 × 0.45 秒とする', () => {
    const h = harness();
    Object.assign(addVehicle(h, 'car', 0, 0), { vx: 12, vy: 16 });
    const driver = addPlayer(h, 'driver', 0, 0, { vehicleId: 'car' } as Partial<PlayerEntity>);
    const outside = pathState([{ x: 9.1, y: 0 }], { laneRoute: false });
    expect(h.internals.pickActiveWaypoint(driver, outside, true, 90, 0)).toEqual({ x: 9.1, y: 0 });
    expect(h.internals.botFinalTargetFlag.get('driver')).toBe(true);
    const inside = pathState([{ x: 8.9, y: 0 }], { laneRoute: false });
    expect(h.internals.pickActiveWaypoint(driver, inside, true, 90, 0)).toEqual({ x: 90, y: 0 });
  });

  it('車線経路の最終点に到達距離以内まで近づくと目標座標へ切り替える', () => {
    const h = harness();
    const bot = addPlayer(h, 'bot', 29, 20);
    const cache = pathState([
      { x: 10, y: 20 },
      { x: 30, y: 20 },
    ]);
    cache.waypointIndex = 1;
    expect(h.internals.pickLaneRoutePursuitPoint(bot, cache, 0, 2.6, 77, 88)).toEqual({ x: 77, y: 88 });
    expect(cache.waypointIndex).toBe(2);
    expect(h.internals.botFinalTargetFlag.get('bot')).toBe(true);
  });

  it('最終点が到達距離より遠ければ追従点を返し、最終区間なら最終目標として記録する', () => {
    const h = harness();
    const bot = addPlayer(h, 'bot', 25, 20);
    const cache = pathState([
      { x: 10, y: 20 },
      { x: 30, y: 20 },
    ]);
    cache.waypointIndex = 1;
    const pt = h.internals.pickLaneRoutePursuitPoint(bot, cache, 0, 2.6, 77, 88);
    expect(pt).not.toEqual({ x: 77, y: 88 });
    expect(cache.waypointIndex).toBe(1);
    expect(h.internals.botFinalTargetFlag.get('bot')).toBe(true);
  });

  it('最終区間より手前なら最終目標ではないと記録する', () => {
    const h = harness();
    const bot = addPlayer(h, 'bot', 12, 40);
    const cache = pathState([
      { x: 10, y: 20 },
      { x: 30, y: 20 },
      { x: 50, y: 20 },
    ]);
    cache.waypointIndex = 1;
    h.internals.pickLaneRoutePursuitPoint(bot, cache, 0, 2.6, 77, 88);
    expect(cache.waypointIndex).toBe(1);
    expect(h.internals.botFinalTargetFlag.get('bot')).toBe(false);
  });

  it('全ウェイポイント通過済みなら目標座標を返し、最終目標フラグは変更しない', () => {
    const h = harness();
    const bot = addPlayer(h, 'bot', 12, 40);
    const cache = pathState([{ x: 10, y: 20 }], { waypointIndex: 1 });
    expect(h.internals.pickLaneRoutePursuitPoint(bot, cache, 0, 2.6, 77, 88)).toEqual({ x: 77, y: 88 });
    expect(h.internals.botFinalTargetFlag.has('bot')).toBe(false);
  });
});

describe('BotAiController 経路解決: resolvePathWaypoint', () => {
  it('徒歩では車線ネットワークがあっても遠い目標を 58m 地点へ切り詰める', () => {
    const h = harness();
    h.world.laneNetwork = {};
    const bot = addPlayer(h, 'bot', 10, 20);
    const wp = h.internals.resolvePathWaypoint(bot, 'roam', 310, 420, 500, 0);
    expect(wp.x).toBeCloseTo(10 + 300 * (58 / 500), 9);
    expect(wp.y).toBeCloseTo(20 + 400 * (58 / 500), 9);
  });

  it('有効なキャッシュでは再探索タイマーと最小クールダウンを経過時間だけ減らす', () => {
    const h = harness();
    const bot = addPlayer(h, 'bot', 10, 20);
    const cache = pathState([{ x: 30, y: 20 }], {
      targetId: 'roam',
      goalX: 40,
      goalY: 20,
      repathTimer: 1,
      minCooldown: 0.3,
      inVehicle: false,
      laneRoute: false,
    });
    h.internals.pathCache.set('bot', cache);
    h.internals.resolvePathWaypoint(bot, 'roam', 40, 20, 30, 0.1);
    expect(h.internals.pathCache.get('bot')).toBe(cache);
    expect(cache.repathTimer).toBeCloseTo(0.9, 9);
    expect(cache.minCooldown).toBeCloseTo(0.2, 9);
  });
});
