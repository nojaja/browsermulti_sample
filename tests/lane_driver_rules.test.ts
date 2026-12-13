import { beforeEach, describe, expect, it } from 'vitest';
import { type LaneNetwork, type LanePath, lanePointAt } from '../src/domain/road/laneNetwork';
import { VEHICLES } from '../src/game-app/game/constants';
import { findTrafficLightAt } from '../src/game-app/game/npc/RoadNavigation';
import type { VehicleActor, WorldState } from '../src/game-app/game/WorldState';
import { CROSS_CENTER as C, crossRoads, makeRoadGraphWorld } from './helpers/roadGraphWorld';

/** 前方車両の情報（LaneDriver 内部の AheadVehicle と同じ形） */
interface Ahead {
  gap: number;
  speed: number;
  unmanned: boolean;
}

/** テストから呼ぶ LaneDriver の内部メソッド */
interface LaneDriverInternals {
  setSortedVehicles(vehicles: readonly VehicleActor[] | null): void;
  measureAheadGap(o: VehicleActor, path: LanePath, next: LanePath | undefined, s: number, myHalf: number): number;
  isVehicleBlockingLane(lane: LanePath, s: number, other: VehicleActor): boolean;
  isLaneClear(v: VehicleActor, lane: LanePath): boolean;
  findMovingVehicleAhead(v: VehicleActor, net: LaneNetwork, path: LanePath, s: number): Ahead | null;
  targetSpeed(
    v: VehicleActor,
    net: LaneNetwork,
    path: LanePath,
    s: number,
    maxSpd: number,
    ahead: Ahead | null,
    dt: number,
  ): number;
  stopLineSpeed(v: VehicleActor, net: LaneNetwork, path: LanePath, s: number, dt: number): number;
  trackBlocked(v: VehicleActor, speed: number, ahead: Ahead | null, dt: number): void;
  resolveDesiredLaneIndex(v: VehicleActor, path: LanePath, s: number, maxSpd: number, ahead: Ahead | null): number;
  selectLane(
    v: VehicleActor,
    net: LaneNetwork,
    path: LanePath,
    s: number,
    maxSpd: number,
  ): { path: LanePath; s: number; laneChanged: boolean; ahead?: Ahead | null };
}

const SEDAN_HALF = VEHICLES.sedan.lengthMeters / 2;
const DT = 1 / 60;
const NO_AI_DRIVER = 'aiDriver がありません';
const NO_STOP_LINE = '停止線がありません';

/**
 * 道路ワールドと車線・内部メソッドへの参照をまとめて作る
 * @param signal 交差点に信号を置くか
 * @returns ワールド・車線ネットワーク・東向き車線（0 番・1 番）・LaneDriver
 */
function setup(signal: boolean) {
  const { world } = makeRoadGraphWorld(crossRoads(signal));
  const net = world.laneNetwork;
  if (!net) throw new Error('車線ネットワークがありません');
  const paths = [...net.paths.values()];
  /**
   * 西の枝から交差点へ向かう東向き車線
   * @param laneIndex 車線番号
   * @returns 車線
   */
  const eastLane = (laneIndex: number): LanePath => {
    const p = paths.find(
      (q) => q.kind === 'lane' && q.edgeId === 'eW' && q.toNodeId === 'J' && q.laneIndex === laneIndex,
    );
    if (!p) throw new Error('車線がありません');
    return p;
  };
  const driver = (world.npcManager.trafficManager as unknown as { laneDriver: LaneDriverInternals }).laneDriver;
  return { world, net, lane0: eastLane(0), lane1: eastLane(1), driver };
}

/**
 * 経路上の弧長 s の位置（横へ lateral ずらす。正 = 進行方向の右）に NPC 車両を置く
 * @param world ワールド
 * @param path 経路
 * @param s 弧長
 * @param lateral 横ずれ [m]
 * @returns 車両
 */
function carAt(world: WorldState, path: LanePath, s: number, lateral = 0): VehicleActor {
  const p = lanePointAt(path, s);
  const x = p.x - Math.sin(p.heading) * lateral;
  const y = p.y + Math.cos(p.heading) * lateral;
  const v = world.npcManager.spawnNpcVehicle('sedan', x, y, p.heading);
  v.x = x;
  v.y = y;
  v.vx = 0;
  v.vy = 0;
  return v;
}

describe('LaneDriver: 前の車との車間 (measureAheadGap)', () => {
  const ctx = setup(false);

  beforeEach(() => ctx.world.vehicles.clear());

  it.each([
    { lateral: 0, ahead: 10, gap: 10 - 2 * SEDAN_HALF },
    { lateral: 1.7, ahead: 10, gap: 10 - 2 * SEDAN_HALF },
    { lateral: -1.7, ahead: 12, gap: 12 - 2 * SEDAN_HALF },
    { lateral: 1.9, ahead: 10, gap: Infinity },
    { lateral: 0, ahead: 0, gap: Infinity },
    { lateral: 0, ahead: -5, gap: Infinity },
  ])('同じ車線の前方 $ahead m・横 $lateral m の車の車間', ({ lateral, ahead, gap }) => {
    const s = 60;
    const other = carAt(ctx.world, ctx.lane0, s + ahead, lateral);
    const measured = ctx.driver.measureAheadGap(other, ctx.lane0, undefined, s, SEDAN_HALF);
    if (gap === Infinity) expect(measured).toBe(Infinity);
    else expect(measured).toBeCloseTo(gap, 6);
  });

  it('次の経路の上の車は「今の経路の残り + 次の経路での位置」から車間を求める', () => {
    const next = ctx.net.paths.get(ctx.lane0.next[0]);
    if (!next) throw new Error('次の経路がありません');
    const s = ctx.lane0.length - 4;
    const other = carAt(ctx.world, next, 3);
    expect(ctx.driver.measureAheadGap(other, ctx.lane0, next, s, SEDAN_HALF)).toBeCloseTo(4 + 3 - 2 * SEDAN_HALF, 6);
  });

  it('次の経路から 1.8m 以上離れた車・次の経路が無い場合は前の車としない', () => {
    const next = ctx.net.paths.get(ctx.lane0.next[0]);
    if (!next) throw new Error('次の経路がありません');
    const s = ctx.lane0.length - 4;
    const far = carAt(ctx.world, next, 3, 2.5);
    expect(ctx.driver.measureAheadGap(far, ctx.lane0, next, s, SEDAN_HALF)).toBe(Infinity);
    const onNext = carAt(ctx.world, next, 3);
    expect(ctx.driver.measureAheadGap(onNext, ctx.lane0, undefined, s, SEDAN_HALF)).toBe(Infinity);
  });
});

describe('LaneDriver: 車線変更先の空き (isVehicleBlockingLane / isLaneClear)', () => {
  const ctx = setup(false);

  beforeEach(() => {
    ctx.world.vehicles.clear();
    ctx.driver.setSortedVehicles(null);
  });

  it.each([
    { rel: 9.9, lateral: 0, blocking: true },
    { rel: 10.1, lateral: 0, blocking: false },
    { rel: -7.9, lateral: 0, blocking: true },
    { rel: -8.1, lateral: 0, blocking: false },
    { rel: 0, lateral: 1.9, blocking: true },
    { rel: 0, lateral: -1.9, blocking: true },
    { rel: 0, lateral: 2.1, blocking: false },
  ])('移る先の車線の相対位置 $rel m・横 $lateral m の車は塞いでいるか', ({ rel, lateral, blocking }) => {
    const s = 60;
    const other = carAt(ctx.world, ctx.lane1, s + rel, lateral);
    expect(ctx.driver.isVehicleBlockingLane(ctx.lane1, s, other)).toBe(blocking);
  });

  it.each([{ sorted: false }, { sorted: true }])(
    '移る先の車線に車がいれば空いていない（自車は数えない・ソート済み $sorted）',
    ({ sorted }) => {
      // 自車は 2 車線の間（1 番車線から 2m 以内）にいる
      const me = carAt(ctx.world, ctx.lane0, 60, 1.6);
      if (sorted) ctx.driver.setSortedVehicles([me]);
      expect(ctx.driver.isLaneClear(me, ctx.lane1)).toBe(true);

      const blocker = carAt(ctx.world, ctx.lane1, 65);
      const list = [me, blocker].sort((a, b) => a.x - b.x);
      if (sorted) ctx.driver.setSortedVehicles(list);
      expect(ctx.driver.isLaneClear(me, ctx.lane1)).toBe(false);

      blocker.x += 20; // 前方 25m: 安全確認の範囲外
      if (sorted) ctx.driver.setSortedVehicles([me, blocker]);
      expect(ctx.driver.isLaneClear(me, ctx.lane1)).toBe(true);
    },
  );
});

describe('LaneDriver: 同じ車線の前方の車 (findMovingVehicleAhead)', () => {
  const ctx = setup(false);

  beforeEach(() => {
    ctx.world.vehicles.clear();
    ctx.driver.setSortedVehicles(null);
  });

  it.each([{ sorted: false }, { sorted: true }])(
    '最も近い前の車を返し、遠い車・爆発した車・自車は除く ($sorted)',
    ({ sorted }) => {
      const me = carAt(ctx.world, ctx.lane0, 40);
      const near = carAt(ctx.world, ctx.lane0, 52);
      near.vx = 3;
      near.vy = 4;
      near.driverId = null;
      const farther = carAt(ctx.world, ctx.lane0, 60);
      const exploded = carAt(ctx.world, ctx.lane0, 47);
      exploded.exploded = true;
      const list = [me, near, farther, exploded].sort((a, b) => a.x - b.x);
      if (sorted) ctx.driver.setSortedVehicles(list);

      expect(ctx.driver.findMovingVehicleAhead(me, ctx.net, ctx.lane0, 40)).toEqual({
        gap: expect.closeTo(12 - 2 * SEDAN_HALF, 6),
        speed: 5,
        unmanned: true,
      });

      ctx.world.vehicles.delete(near.id);
      if (sorted) ctx.driver.setSortedVehicles([me, farther, exploded].sort((a, b) => a.x - b.x));
      expect(ctx.driver.findMovingVehicleAhead(me, ctx.net, ctx.lane0, 40)).toEqual({
        gap: expect.closeTo(20 - 2 * SEDAN_HALF, 6),
        speed: 0,
        unmanned: false,
      });
    },
  );

  it.each([
    { ahead: 25, found: true },
    { ahead: 27, found: false },
  ])('前を見る範囲は 26m まで ($ahead m 先)', ({ ahead, found }) => {
    const me = carAt(ctx.world, ctx.lane0, 40);
    carAt(ctx.world, ctx.lane0, 40 + ahead);
    expect(ctx.driver.findMovingVehicleAhead(me, ctx.net, ctx.lane0, 40) !== null).toBe(found);
  });
});

describe('LaneDriver: 目標速度と停止線 (targetSpeed / stopLineSpeed)', () => {
  const ctx = setup(false);

  beforeEach(() => ctx.world.vehicles.clear());

  /**
   * 停止線の一時停止を済ませた車両を置く（停止線で速度を制限しない）
   * @param path 経路
   * @param s 弧長
   * @returns 車両
   */
  const passedCar = (path: LanePath, s: number): VehicleActor => {
    const v = carAt(ctx.world, path, s);
    if (v.aiDriver) v.aiDriver.laneStopDoneId = path.id;
    return v;
  };

  it.each([
    { ahead: null, speed: 20 },
    { ahead: { gap: 5, speed: 2, unmanned: false }, speed: 4.5 },
    { ahead: { gap: 13.9, speed: 30, unmanned: false }, speed: 20 },
    { ahead: { gap: 14, speed: 0, unmanned: false }, speed: 20 },
    { ahead: { gap: 0, speed: 1, unmanned: false }, speed: 0 },
  ])('前の車に合わせて速度を落とす ($ahead)', ({ ahead, speed }) => {
    const v = passedCar(ctx.lane0, 40);
    expect(ctx.driver.targetSpeed(v, ctx.net, ctx.lane0, 40, 20, ahead, DT)).toBeCloseTo(speed, 9);
  });

  it.each([
    { maxSpd: 20, turn: 'left', remaining: 14, speed: 10 },
    { maxSpd: 8, turn: 'left', remaining: 14, speed: 5 },
    { maxSpd: 20, turn: 'left', remaining: 16, speed: 20 },
    { maxSpd: 20, turn: 'straight', remaining: 14, speed: 20 },
  ])(
    '曲がる交差点の 15m 手前から曲がる速度に落とす ($turn, 残り $remaining m)',
    ({ maxSpd, turn, remaining, speed }) => {
      const s = ctx.lane0.length - remaining;
      const v = passedCar(ctx.lane0, s);
      if (v.aiDriver) v.aiDriver.laneRouteTurn = turn as 'left' | 'straight';
      expect(ctx.driver.targetSpeed(v, ctx.net, ctx.lane0, s, maxSpd, null, DT)).toBeCloseTo(speed, 9);
    },
  );

  it('接続路では曲がる経路だけ速度を落とす', () => {
    const turns = [...ctx.net.paths.values()].filter((p) => p.kind === 'connector');
    const turning = turns.find((p) => p.turn !== 'straight');
    const straight = turns.find((p) => p.turn === 'straight');
    if (!turning || !straight) throw new Error('接続路がありません');
    const v = carAt(ctx.world, turning, 1);
    expect(ctx.driver.targetSpeed(v, ctx.net, turning, 1, 20, null, DT)).toBeCloseTo(10, 9);
    expect(ctx.driver.targetSpeed(v, ctx.net, straight, 1, 20, null, DT)).toBeCloseTo(20, 9);
    expect(ctx.driver.stopLineSpeed(v, ctx.net, turning, 1, DT)).toBe(Infinity);
  });

  it.each([{ dist: 4.5 }, { dist: 0.5 }, { dist: 0 }, { dist: -0.5 }])(
    '信号の無い停止線では手前で止まる速度に制限する (残り $dist m)',
    ({ dist }) => {
      const stopS = ctx.lane0.stopS;
      if (stopS === null) throw new Error(NO_STOP_LINE);
      const front = stopS - 0.5 - dist;
      const s = front - SEDAN_HALF;
      const v = carAt(ctx.world, ctx.lane0, s);
      v.vx = 5; // 動いているので一時停止のタイマーは進まない
      const expected = dist <= 0 ? 0 : Math.min(Math.sqrt(2 * 9 * dist), dist / DT);
      expect(ctx.driver.stopLineSpeed(v, ctx.net, ctx.lane0, s, DT)).toBeCloseTo(expected, 9);
      expect(v.aiDriver?.laneStopTimer ?? 0).toBe(0);
    },
  );

  it('停止線を 0.05m より越えた車は制限しない', () => {
    const stopS = ctx.lane0.stopS;
    if (stopS === null) throw new Error(NO_STOP_LINE);
    const v = carAt(ctx.world, ctx.lane0, stopS + 0.04 - SEDAN_HALF);
    expect(ctx.driver.stopLineSpeed(v, ctx.net, ctx.lane0, stopS + 0.04 - SEDAN_HALF, DT)).toBe(0);
    expect(ctx.driver.stopLineSpeed(v, ctx.net, ctx.lane0, stopS + 0.06 - SEDAN_HALF, DT)).toBe(Infinity);
  });

  it('停止線の手前で 0.8 秒止まったら一時停止を済ませ、以後は制限しない', () => {
    const stopS = ctx.lane0.stopS;
    if (stopS === null) throw new Error(NO_STOP_LINE);
    const s = stopS - 0.5 - 0.9 - SEDAN_HALF; // 残り 0.9m
    const v = carAt(ctx.world, ctx.lane0, s);
    const ai = v.aiDriver;
    if (!ai) throw new Error(NO_AI_DRIVER);
    ctx.driver.stopLineSpeed(v, ctx.net, ctx.lane0, s, 0.5);
    expect(ai.laneStopTimer).toBeCloseTo(0.5, 9);
    expect(ai.laneStopDoneId).toBeUndefined();
    ctx.driver.stopLineSpeed(v, ctx.net, ctx.lane0, s, 0.3);
    expect(ai.laneStopTimer).toBe(0);
    expect(ai.laneStopDoneId).toBe(ctx.lane0.id);
    expect(ctx.driver.stopLineSpeed(v, ctx.net, ctx.lane0, s, 0.3)).toBe(Infinity);
  });

  it('停止線から 1m 以上手前、または 0.3m/s 以上で動いている間は一時停止の時間を数えない', () => {
    const stopS = ctx.lane0.stopS;
    if (stopS === null) throw new Error(NO_STOP_LINE);
    const far = stopS - 0.5 - 1.1 - SEDAN_HALF;
    const v = carAt(ctx.world, ctx.lane0, far);
    ctx.driver.stopLineSpeed(v, ctx.net, ctx.lane0, far, 0.5);
    expect(v.aiDriver?.laneStopTimer ?? 0).toBe(0);
    const near = stopS - 0.5 - 0.5 - SEDAN_HALF;
    v.vx = 0.31;
    ctx.driver.stopLineSpeed(v, ctx.net, ctx.lane0, near, 0.5);
    expect(v.aiDriver?.laneStopTimer ?? 0).toBe(0);
  });
});

describe('LaneDriver: 信号のある停止線', () => {
  const ctx = setup(true);

  it('赤信号の間は停止線の手前で止まる速度に制限し、青なら制限しない', () => {
    const tl = findTrafficLightAt(ctx.world.map, C, C);
    const stopS = ctx.lane0.stopS;
    if (!tl || stopS === null) throw new Error('信号または停止線がありません');
    const s = stopS - 0.5 - 4.5 - SEDAN_HALF;
    const v = carAt(ctx.world, ctx.lane0, s);
    let red = 0;
    let green = 0;
    for (let t = 0; t < tl.cycleSec; t += 0.5) {
      ctx.world.elapsedSec = t;
      const limit = ctx.driver.stopLineSpeed(v, ctx.net, ctx.lane0, s, DT);
      if (limit === Infinity) green++;
      else {
        expect(limit).toBeCloseTo(9, 9);
        red++;
      }
    }
    expect(red).toBeGreaterThan(0);
    expect(green).toBeGreaterThan(0);
    // 信号では一時停止のタイマーを使わない
    expect(v.aiDriver?.laneStopTimer ?? 0).toBe(0);
  });
});

describe('LaneDriver: 塞がれて止まっている時間 (trackBlocked)', () => {
  const ctx = setup(false);

  beforeEach(() => {
    ctx.world.vehicles.clear();
    ctx.driver.setSortedVehicles(null);
  });

  /**
   * 0 番車線に車両を置き、車線 ID を設定する
   * @returns 車両と aiDriver
   */
  const blockedCar = () => {
    const v = carAt(ctx.world, ctx.lane0, 40);
    const ai = v.aiDriver;
    if (!ai) throw new Error(NO_AI_DRIVER);
    ai.laneId = ctx.lane0.id;
    return { v, ai };
  };

  it.each([
    { speed: 0.1, gap: 3.4, aheadSpeed: 0.1, blocked: true },
    { speed: 0.2, gap: 3.4, aheadSpeed: 0.1, blocked: false },
    { speed: 0.1, gap: 3.5, aheadSpeed: 0.1, blocked: false },
    { speed: 0.1, gap: 3.4, aheadSpeed: 0.2, blocked: false },
  ])(
    '運転者のいる車に塞がれて止まっている間だけ時間を数える ($speed, $gap, $aheadSpeed)',
    ({ speed, gap, aheadSpeed, blocked }) => {
      const { v, ai } = blockedCar();
      ai.laneBlockedTimer = 1;
      ctx.driver.trackBlocked(v, speed, { gap, speed: aheadSpeed, unmanned: false }, 0.5);
      expect(ai.laneBlockedTimer).toBeCloseTo(blocked ? 1.5 : 0, 9);
      expect(ai.laneFallbackTimer ?? 0).toBe(0);
    },
  );

  it('前の車がいなければ数えない', () => {
    const { v, ai } = blockedCar();
    ai.laneBlockedTimer = 1;
    ctx.driver.trackBlocked(v, 0, null, 0.5);
    expect(ai.laneBlockedTimer).toBe(0);
  });

  it('8 秒を超えて塞がれたら従来の回避へ 4 秒切り替える', () => {
    const { v, ai } = blockedCar();
    const ahead = { gap: 1, speed: 0, unmanned: false };
    ai.laneBlockedTimer = 7.5;
    ctx.driver.trackBlocked(v, 0, ahead, 0.5);
    expect(ai.laneBlockedTimer).toBeCloseTo(8, 9);
    expect(ai.laneFallbackTimer ?? 0).toBe(0);
    ctx.driver.trackBlocked(v, 0, ahead, 0.1);
    expect(ai.laneBlockedTimer).toBe(0);
    expect(ai.laneFallbackTimer).toBe(4);
  });

  it('無人の車に塞がれ、隣の車線も塞がっていればすぐに切り返す。隣が空いていれば待つ', () => {
    const { v, ai } = blockedCar();
    const ahead = { gap: 1, speed: 0, unmanned: true };
    ctx.driver.trackBlocked(v, 0, ahead, DT);
    expect(ai.laneFallbackTimer ?? 0).toBe(0); // 1 番車線が空いている
    carAt(ctx.world, ctx.lane1, 42);
    ctx.driver.trackBlocked(v, 0, ahead, DT);
    expect(ai.laneFallbackTimer).toBe(4);
    expect(ai.laneBlockedTimer).toBe(0);
  });
});

describe('LaneDriver: 走る車線の選び方 (resolveDesiredLaneIndex / selectLane)', () => {
  const ctx = setup(false);

  beforeEach(() => {
    ctx.world.vehicles.clear();
    ctx.driver.setSortedVehicles(null);
  });

  /**
   * 0 番車線の弧長 s に、右車線を好むかを指定した車両を置く
   * @param s 弧長
   * @param preferRight 右車線を好むか
   * @returns 車両と aiDriver
   */
  const carOnLane0 = (s: number, preferRight = false) => {
    const v = carAt(ctx.world, ctx.lane0, s);
    const ai = v.aiDriver;
    if (!ai) throw new Error(NO_AI_DRIVER);
    ai.preferRightLane = preferRight;
    ai.laneId = ctx.lane0.id;
    return { v, ai };
  };

  it.each([
    { preferRight: false, desired: 0 },
    { preferRight: true, desired: 1 },
  ])('通常は 0 番、右車線を好む車両は右端の車線 ($preferRight)', ({ preferRight, desired }) => {
    const { v } = carOnLane0(40, preferRight);
    expect(ctx.driver.resolveDesiredLaneIndex(v, ctx.lane0, 40, 15, null)).toBe(desired);
  });

  it('右車線を好むかが未定なら最初に決める', () => {
    const { v, ai } = carOnLane0(40);
    ai.preferRightLane = undefined;
    const desired = ctx.driver.resolveDesiredLaneIndex(v, ctx.lane0, 40, 15, null);
    expect(typeof ai.preferRightLane).toBe('boolean');
    expect(desired).toBe(ai.preferRightLane ? 1 : 0);
  });

  it.each([
    { remaining: 39, desired: 1 },
    { remaining: 40, desired: 0 },
  ])('曲がる交差点の 40m 手前からは曲がる方向の車線 (残り $remaining m)', ({ remaining, desired }) => {
    const s = ctx.lane0.length - remaining;
    const { v, ai } = carOnLane0(s);
    ai.laneRouteIndex = 1;
    expect(ctx.driver.resolveDesiredLaneIndex(v, ctx.lane0, s, 15, null)).toBe(desired);
  });

  it('追い越し中は今の車線に留まる', () => {
    const { v, ai } = carOnLane0(40, true);
    ai.laneOvertakeTimer = 1;
    expect(ctx.driver.resolveDesiredLaneIndex(v, ctx.lane0, 40, 15, null)).toBe(0);
    expect(ctx.driver.resolveDesiredLaneIndex(v, ctx.lane1, 40, 15, null)).toBe(1);
  });

  it.each([
    { gap: 13, speed: 8.9, s: 40, desired: 1 },
    { gap: 14, speed: 0, s: 40, desired: 0 },
    { gap: 13, speed: 9, s: 40, desired: 0 },
  ])('前の遅い車は右車線へ移って追い越す (車間 $gap, 速度 $speed)', ({ gap, speed, s, desired }) => {
    const { v } = carOnLane0(s);
    expect(ctx.driver.resolveDesiredLaneIndex(v, ctx.lane0, s, 15, { gap, speed, unmanned: false })).toBe(desired);
  });

  it('停止線の 25m 手前からは追い越さない。右の車線が無ければ追い越さない', () => {
    const stopS = ctx.lane0.stopS;
    if (stopS === null) throw new Error(NO_STOP_LINE);
    const slow = { gap: 5, speed: 0, unmanned: false };
    const { v } = carOnLane0(stopS - 26);
    expect(ctx.driver.resolveDesiredLaneIndex(v, ctx.lane0, stopS - 26, 15, slow)).toBe(1);
    expect(ctx.driver.resolveDesiredLaneIndex(v, ctx.lane0, stopS - 25, 15, slow)).toBe(0);
    expect(ctx.driver.resolveDesiredLaneIndex(v, ctx.lane1, 40, 15, slow)).toBe(0);
  });

  it('右の空いた車線へ移り、前の車を追い越すなら追い越し中の時間を設定する', () => {
    const { v, ai } = carOnLane0(40);
    carAt(ctx.world, ctx.lane0, 50); // 止まっている前の車
    ai.laneNextId = 'stale';
    const r = ctx.driver.selectLane(v, ctx.net, ctx.lane0, 40, 15);
    expect(r.laneChanged).toBe(true);
    expect(r.path).toBe(ctx.lane1);
    expect(r.s).toBeCloseTo(40, 6);
    expect(ai.laneId).toBe(ctx.lane1.id);
    expect(ai.laneNextId).toBeNull();
    expect(ai.laneOvertakeTimer).toBe(2.5);
  });

  it('右車線を好むだけ（前に車がいない）なら追い越し中の時間は設定しない', () => {
    const { v, ai } = carOnLane0(40, true);
    const r = ctx.driver.selectLane(v, ctx.net, ctx.lane0, 40, 15);
    expect(r.laneChanged).toBe(true);
    expect(ai.laneOvertakeTimer ?? 0).toBe(0);
  });

  it('左の車線へ戻るときは左の車線を選ぶ', () => {
    const v = carAt(ctx.world, ctx.lane1, 40);
    const ai = v.aiDriver;
    if (!ai) throw new Error(NO_AI_DRIVER);
    ai.preferRightLane = false;
    const r = ctx.driver.selectLane(v, ctx.net, ctx.lane1, 40, 15);
    expect(r.laneChanged).toBe(true);
    expect(r.path).toBe(ctx.lane0);
  });

  it('移る先が塞がっていれば移らず、前の車の情報だけ返す', () => {
    const { v, ai } = carOnLane0(40, true);
    carAt(ctx.world, ctx.lane1, 42);
    const r = ctx.driver.selectLane(v, ctx.net, ctx.lane0, 40, 15);
    expect(r).toMatchObject({ path: ctx.lane0, s: 40, laneChanged: false, ahead: null });
    expect(ai.laneId).toBe(ctx.lane0.id);
  });

  it('今の車線のままでよければ移らない', () => {
    const { v } = carOnLane0(40);
    expect(ctx.driver.selectLane(v, ctx.net, ctx.lane0, 40, 15)).toMatchObject({
      path: ctx.lane0,
      s: 40,
      laneChanged: false,
      ahead: null,
    });
  });

  it.each([
    { remaining: 5.9, changed: false },
    { remaining: 6.1, changed: true },
  ])('車線の終わり 6m 手前からは車線を変えない (残り $remaining m)', ({ remaining, changed }) => {
    const s = ctx.lane0.length - remaining;
    const { v } = carOnLane0(s, true);
    const r = ctx.driver.selectLane(v, ctx.net, ctx.lane0, s, 15);
    expect(r.laneChanged).toBe(changed);
  });
});
