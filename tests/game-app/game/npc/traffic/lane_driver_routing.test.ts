import { beforeEach, describe, expect, it, vi } from 'vitest';
import { findLowerBoundX } from '../../../../../src/domain/math/sortedSearch';
import { type LaneNetwork, type LanePath, lanePointAt, projectOnLane } from '../../../../../src/domain/road/laneNetwork';
import { VEHICLES } from '../../../../../src/game-app/game/constants';
import { decidePreferRightLane, LaneDriver, snapToLane } from '../../../../../src/game-app/game/npc/traffic/lane/LaneDriving';
import type { VehicleActor, WorldState } from '../../../../../src/game-app/game/WorldState';
import { carAt, type LaneDriverInternals, laneDriverOf, pathById, setupCrossLanes } from '../../../../helpers/game/laneDriverFixture';
import { CROSS_CENTER as C, gedge, gnode, makeRoadGraphWorld } from '../../../../helpers/world/roadGraphWorld';

const SEDAN_HALF = VEHICLES.taxi.lengthMeters / 2;
const DT = 1 / 60;
/** 東向き 0 番車線（eW>J#0）から交差点で直進・左折する接続路 */
const STRAIGHT_FROM_LANE0 = 'eW>J#0@J>eE>E#0';
const LEFT_FROM_LANE0 = 'eW>J#0@J>eN>N#0';

/**
 * 車両の aiDriver を取り出す（無ければ例外）
 * @param v 車両
 * @returns aiDriver
 */
function aiOf(v: VehicleActor): NonNullable<VehicleActor['aiDriver']> {
  if (!v.aiDriver) throw new Error('aiDriver がありません');
  return v.aiDriver;
}

/**
 * 操舵の呼び出しを記録する LaneDriver を作る
 * @param world ワールド
 * @returns LaneDriver（内部メソッドの型）と操舵の記録
 */
function recordingDriver(world: WorldState) {
  const calls: Array<{ angle: number; speed: number }> = [];
  const driver = new LaneDriver(world, (_v, angle, speed) => {
    calls.push({ angle, speed });
  }) as unknown as LaneDriverInternals;
  return { driver, calls };
}

/**
 * 車線を走り始める状態の車両を置く（右車線を好まない・車線 ID を設定済み）
 * @param world ワールド
 * @param path 経路
 * @param s 弧長
 * @param lateral 横ずれ [m]
 * @returns 車両
 */
function laneCar(world: WorldState, path: LanePath, s: number, lateral = 0): VehicleActor {
  const v = carAt(world, path, s, lateral);
  const ai = aiOf(v);
  ai.preferRightLane = false;
  ai.laneId = path.id;
  ai.laneNextId = null;
  ai.laneRouteEdgeId = null;
  return v;
}

describe('findLowerBoundX: X 座標昇順の配列で minX 以上の先頭', () => {
  const list = [0, 1, 1, 1, 5, 9].map((x) => ({ x }) as VehicleActor);

  it.each([
    { minX: -1, index: 0 },
    { minX: 0, index: 0 },
    { minX: 0.5, index: 1 },
    { minX: 1, index: 1 },
    { minX: 2, index: 4 },
    { minX: 5, index: 4 },
    { minX: 9, index: 5 },
    { minX: 10, index: 6 },
  ])('minX $minX → $index', ({ minX, index }) => {
    expect(findLowerBoundX(list, minX)).toBe(index);
  });

  it('空の配列は 0', () => {
    expect(findLowerBoundX([], 3)).toBe(0);
  });
});

describe('decidePreferRightLane: 乱数が 0.3 未満なら右車線を好む', () => {
  it.each([
    { r: 0.2999, prefer: true },
    { r: 0.3, prefer: false },
  ])('乱数 $r → $prefer', ({ r, prefer }) => {
    expect(decidePreferRightLane(() => r)).toBe(prefer);
  });
});

describe('snapToLane: 候補位置を車線の中心線上へ寄せる', () => {
  const { net } = setupCrossLanes(false);

  it('望ましい向きの車線を優先する（対向車線の方が近くても選ばない）', () => {
    // 西向き 1 番車線（中心 y = C + 1.625）の上で東向きを望む → 東向きの車線に寄せる
    const east = snapToLane(net, C - 60, C + 1.625, 0);
    expect(Math.cos(east?.angle ?? Math.PI)).toBeGreaterThan(0.99);
    // 東向き 1 番車線の上で西向きを望む → 西向きの車線に寄せる
    const west = snapToLane(net, C - 60, C - 1.625, Math.PI);
    expect(Math.cos(west?.angle ?? 0)).toBeLessThan(-0.99);
  });

  it('寄せた弧長は経路の両端から 0.5m 以上内側', () => {
    const lane0 = pathById(net, 'eW>J#0');
    const near = snapToLane(net, C - 60, C - 4.7, 0);
    expect(near?.path).toBe(lane0);
    expect(near?.s).toBeCloseTo(projectOnLane(lane0, C - 60, C - 4.7).s, 6);
    for (const [x, y, heading] of [
      [C - 160, C - 4.7, 0],
      [C + 160, C - 4.7, 0],
      [C - 160, C + 4.7, Math.PI],
    ]) {
      const r = snapToLane(net, x, y, heading);
      if (!r) throw new Error('車線がありません');
      expect(r.s).toBeGreaterThanOrEqual(0.5);
      expect(r.s).toBeLessThanOrEqual(r.path.length - 0.5);
      const p = lanePointAt(r.path, r.s);
      expect(r.x).toBeCloseTo(p.x, 9);
      expect(r.y).toBeCloseTo(p.y, 9);
    }
  });
});

describe('LaneDriver: 交差点の進路 (decideRoute / pickNext)', () => {
  /**
   * 乱数を固定して 0 番車線から進路を決める
   * @param signal 信号付きの交差点か
   * @param r 乱数の値
   * @param fromLane1 1 番車線から決めるか
   * @returns 決めた進路
   */
  const decide = (signal: boolean, r: number, fromLane1 = false) => {
    const ctx = setupCrossLanes(signal);
    vi.spyOn(ctx.world.trafficRandom, 'next').mockReturnValue(r);
    const path = fromLane1 ? ctx.lane1 : ctx.lane0;
    const v = laneCar(ctx.world, path, 100);
    ctx.driver.decideRoute(v, ctx.net, path);
    const ai = aiOf(v);
    return { edge: ai.laneRouteEdgeId, turn: ai.laneRouteTurn, index: ai.laneRouteIndex };
  };

  /** 信号付き交差点の進路選択ケース名 */
  const SIGNALED = '信号付きは同方向の全車線の進路から乱数で選ぶ';
  /** 信号の無い交差点の進路選択ケース名 */
  const UNSIGNALED = '信号の無い交差点は直進を選ぶ';

  it.each([
    { label: SIGNALED, signal: true, r: 0, edge: 'eE', turn: 'straight', index: null },
    { label: SIGNALED, signal: true, r: 0.4, edge: 'eN', turn: 'left', index: 0 },
    { label: SIGNALED, signal: true, r: 0.9, edge: 'eS', turn: 'right', index: 1 },
    { label: SIGNALED, signal: true, r: 1, edge: 'eS', turn: 'right', index: 1 },
    { label: UNSIGNALED, signal: false, r: 0, edge: 'eE', turn: 'straight', index: null },
    { label: UNSIGNALED, signal: false, r: 0.9, edge: 'eE', turn: 'straight', index: null },
  ])('$label (乱数 $r → $turn)', ({ signal, r, edge, turn, index }) => {
    expect(decide(signal, r)).toEqual({ edge, turn, index });
  });

  it('同じ枝へ右折できる車線が複数あれば、最も右の車線へ寄せる', () => {
    const { world } = makeRoadGraphWorld({
      nodes: [gnode('J', 200, 200, { hasTrafficLight: false }), gnode('W', 50, 200), gnode('S', 200, 350)].concat(
        gnode('N', 200, 50),
      ),
      edges: ['W', 'S', 'N'].map((id) => gedge(`e${id}`, 'J', id, { roadProfile: 'R4_6L_MED' })),
      objects: [],
    });
    const net = world.laneNetwork as LaneNetwork;
    const lane = pathById(net, 'eW>J#0');
    vi.spyOn(world.trafficRandom, 'next').mockReturnValue(0.99);
    const v = laneCar(world, lane, 100);
    laneDriverOf(world).decideRoute(v, net, lane);
    expect(aiOf(v)).toMatchObject({ laneRouteEdgeId: 'eS', laneRouteTurn: 'right', laneRouteIndex: 2 });
  });

  it.each([
    { scene: '北', x: C, y: C - 100, edge: 'eN', index: 0 },
    { scene: '南', x: C, y: C + 100, edge: 'eS', index: 1 },
    { scene: '東', x: C + 100, y: C, edge: 'eE', index: null },
  ])('緊急出動中は乱数によらず現場（$scene）へ近づく枝へ進む', ({ x, y, edge, index }) => {
    for (const r of [0, 0.4, 0.9]) {
      const ctx = setupCrossLanes(true);
      vi.spyOn(ctx.world.trafficRandom, 'next').mockReturnValue(r);
      const v = laneCar(ctx.world, ctx.lane0, 100);
      Object.assign(aiOf(v), { state: 'responding_emergency', targetX: x, targetY: y });
      ctx.driver.decideRoute(v, ctx.net, ctx.lane0);
      expect(aiOf(v)).toMatchObject({ laneRouteEdgeId: edge, laneRouteIndex: index });
      // 現場が変われば経路も引き直す
      Object.assign(aiOf(v), { targetX: C + 100, targetY: C });
      ctx.driver.decideRoute(v, ctx.net, ctx.lane0);
      expect(aiOf(v).laneRouteEdgeId).toBe('eE');
    }
  });

  it.each([
    { moved: '東西', from: [C, C - 60], to: [C + 100, C - 60], edges: ['eN', 'eE'] },
    { moved: '南北', from: [C + 60, C], to: [C + 60, C - 100], edges: ['eE', 'eN'] },
  ])('緊急出動中に現場が$movedだけに動いても、進路を引き直す', ({ from, to, edges }) => {
    const ctx = setupCrossLanes(true);
    const v = laneCar(ctx.world, ctx.lane0, 100);
    const chosen = [from, to].map(([targetX, targetY]) => {
      Object.assign(aiOf(v), { state: 'responding_emergency', targetX, targetY });
      ctx.driver.decideRoute(v, ctx.net, ctx.lane0);
      return aiOf(v).laneRouteEdgeId;
    });
    expect(chosen).toEqual(edges);
  });

  it('現場までの道のりは、同じ車線網と現場なら使い回し、車線網が変われば作り直す', () => {
    const ctx = setupCrossLanes(true);
    const v = laneCar(ctx.world, ctx.lane0, 100);
    const first = ctx.driver.sceneDistances(v, ctx.net, C, C - 100);
    expect(ctx.driver.sceneDistances(v, ctx.net, C, C - 100)).toBe(first);
    expect(ctx.driver.sceneDistances(v, setupCrossLanes(true).net, C, C - 100)).not.toBe(first);
  });

  it.each([
    { label: '一部の車線からだけ入れる分岐では、その車線へ寄る', next: [STRAIGHT_FROM_LANE0], index: 0 },
    { label: '全車線から進めるときは、車線を選ばない', next: null, index: null },
  ])('高速道路で$label', ({ next, index }) => {
    const ctx = setupCrossLanes(false);
    vi.spyOn(ctx.world.trafficRandom, 'next').mockReturnValue(0);
    if (next) {
      ctx.net.paths.set(ctx.lane1.id, { ...ctx.lane1, next: [] });
      ctx.net.paths.set(ctx.lane0.id, { ...ctx.lane0, next });
    }
    const lane: LanePath = { ...ctx.lane0, lifts: [0, 0] };
    const v = laneCar(ctx.world, ctx.lane0, 100);
    ctx.driver.decideRoute(v, ctx.net, lane);
    expect(aiOf(v)).toMatchObject({ laneRouteEdgeId: 'eE', laneRouteTurn: 'straight', laneRouteIndex: index });
  });

  it('1 番車線からも 0 番車線の進路（左折）を選べる', () => {
    expect(decide(true, 0.4, true)).toEqual({ edge: 'eN', turn: 'left', index: 0 });
  });

  it('決めた進路の枝 → 直進 → 先頭の順に次の経路を選ぶ', () => {
    const ctx = setupCrossLanes(false);
    const v = laneCar(ctx.world, ctx.lane0, 100);
    expect(ctx.driver.pickNext(v, ctx.lane0)).toBe(STRAIGHT_FROM_LANE0);
    aiOf(v).laneRouteEdgeId = 'eN';
    expect(ctx.driver.pickNext(v, ctx.lane0)).toBe(LEFT_FROM_LANE0);
    aiOf(v).laneRouteEdgeId = 'eS'; // 0 番車線からは行けない
    expect(ctx.driver.pickNext(v, ctx.lane0)).toBe(STRAIGHT_FROM_LANE0);
    // 直進の無い行き止まりの車線は先頭（U ターン）
    const deadEnd = pathById(ctx.net, 'eE>E#1');
    aiOf(v).laneRouteEdgeId = null;
    expect(ctx.driver.pickNext(v, deadEnd)).toBe(deadEnd.next[0]);
    expect(ctx.driver.pickNext(v, pathById(ctx.net, LEFT_FROM_LANE0))).toBe('eN>N#0');
    expect(ctx.driver.pickNext(v, { ...ctx.lane0, next: [] })).toBeNull();
  });
});

describe('LaneDriver: 1 フレームの走行 (drive)', () => {
  const ctx = setupCrossLanes(false);
  const { driver, calls } = recordingDriver(ctx.world);

  beforeEach(() => {
    ctx.world.vehicles.clear();
    calls.length = 0;
  });

  it('車線から 6m より離れていれば走らず、車線を外す', () => {
    const v = laneCar(ctx.world, ctx.lane0, 40, -7);
    expect(driver.drive(v, 15, DT)).toBe(false);
    expect(aiOf(v).laneId).toBeNull();
    expect(calls).toHaveLength(0);
  });

  it('aiDriver の無い車両は走らない', () => {
    const v = laneCar(ctx.world, ctx.lane0, 40);
    v.aiDriver = undefined;
    expect(driver.drive(v, 15, DT)).toBe(false);
  });

  it('車線を探し直したら決めていた進路を取り消す', () => {
    const v = laneCar(ctx.world, ctx.lane0, 40);
    const ai = aiOf(v);
    ai.laneId = null;
    ai.laneRouteEdgeId = 'eN';
    ai.laneRouteTurn = 'left';
    ai.laneRouteIndex = 0;
    expect(driver.drive(v, 15, DT)).toBe(true);
    expect(ai.laneId).toBe(ctx.lane0.id);
    expect({ e: ai.laneRouteEdgeId, t: ai.laneRouteTurn, i: ai.laneRouteIndex }).toEqual({ e: null, t: null, i: null });
  });

  it.each([
    { remaining: 39, decided: true },
    { remaining: 41, decided: false },
  ])('交差点の 40m 手前から進路と次の経路を決める (残り $remaining m)', ({ remaining, decided }) => {
    const v = laneCar(ctx.world, ctx.lane0, ctx.lane0.length - remaining);
    driver.drive(v, 15, DT);
    const ai = aiOf(v);
    expect(ai.laneRouteEdgeId).toBe(decided ? 'eE' : null);
    expect(ai.laneNextId).toBe(decided ? STRAIGHT_FROM_LANE0 : null);
  });

  it('決めてある進路は変えず、その枝を次の経路にする', () => {
    const v = laneCar(ctx.world, ctx.lane0, ctx.lane0.length - 39);
    const ai = aiOf(v);
    ai.laneRouteEdgeId = 'eN';
    driver.drive(v, 15, DT);
    expect(ai.laneRouteEdgeId).toBe('eN');
    expect(ai.laneNextId).toBe(LEFT_FROM_LANE0);
  });

  it('接続路の上では進路も次の経路も決めない', () => {
    const connector = pathById(ctx.net, STRAIGHT_FROM_LANE0);
    const v = laneCar(ctx.world, connector, 5);
    driver.drive(v, 15, DT);
    const ai = aiOf(v);
    expect(ai.laneId).toBe(connector.id);
    expect(ai.laneRouteEdgeId).toBeNull();
    expect(ai.laneNextId).toBeNull();
  });

  it('車線の終端で接続路へ進んでも進路は保ち、接続路から車線へ出たら取り消す', () => {
    const v = laneCar(ctx.world, ctx.lane0, ctx.lane0.length - 0.1);
    const ai = aiOf(v);
    ai.laneRouteEdgeId = 'eE';
    ai.laneRouteTurn = 'straight';
    driver.drive(v, 15, DT);
    expect(ai.laneId).toBe(STRAIGHT_FROM_LANE0);
    expect(ai.laneRouteEdgeId).toBe('eE');

    const connector = pathById(ctx.net, STRAIGHT_FROM_LANE0);
    const p = lanePointAt(connector, connector.length - 0.1);
    v.x = p.x;
    v.y = p.y;
    driver.drive(v, 15, DT);
    expect(ai.laneId).toBe('eE>E#0');
    expect(ai.laneRouteEdgeId).toBeNull();
    expect(ai.laneRouteTurn).toBeNull();
  });

  it('追い越し中の時間を経過時間だけ減らす（0 未満にしない）', () => {
    const v = laneCar(ctx.world, ctx.lane0, 40);
    const ai = aiOf(v);
    ai.laneOvertakeTimer = 1;
    driver.drive(v, 15, 0.25);
    expect(ai.laneOvertakeTimer).toBeCloseTo(0.75, 9);
    driver.drive(v, 15, 2);
    expect(ai.laneOvertakeTimer).toBe(0);
  });

  it.each([
    { cur: 20, dt: DT, speed: 20, lookahead: 9 },
    { cur: 10, dt: 0.1, speed: 10.6, lookahead: 0.45 * 10.6 },
    { cur: 2, dt: 0.1, speed: 2.6, lookahead: 4 },
  ])('速度に比例した先読み点へ操舵し、加速度で速度を上げる (現在 $cur m/s)', ({ cur, dt, speed, lookahead }) => {
    const v = laneCar(ctx.world, ctx.lane0, 40, 1);
    v.vx = cur;
    driver.drive(v, 20, dt);
    const s = projectOnLane(ctx.lane0, v.x, v.y).s;
    const target = lanePointAt(ctx.lane0, s + lookahead);
    expect(calls).toHaveLength(1);
    expect(calls[0].speed).toBeCloseTo(speed, 9);
    expect(calls[0].angle).toBeCloseTo(Math.atan2(target.y - v.y, target.x - v.x), 9);
  });

  it('止まるときは速度を 0 にしてブレーキを掛け、走っている間は触らない', () => {
    const stopS = ctx.lane0.stopS;
    if (stopS === null) throw new Error('停止線がありません');
    const stopped = laneCar(ctx.world, ctx.lane0, stopS - 0.5 - SEDAN_HALF);
    stopped.braking = false;
    stopped.throttleActive = true;
    driver.drive(stopped, 15, DT);
    expect(calls[0].speed).toBe(0);
    expect({ vx: stopped.vx, vy: stopped.vy }).toEqual({ vx: 0, vy: 0 });
    expect(stopped.braking).toBe(true);
    expect(stopped.throttleActive).toBe(false);

    const moving = laneCar(ctx.world, ctx.lane0, 40);
    moving.vx = 10;
    moving.braking = false;
    moving.throttleActive = true;
    driver.drive(moving, 15, DT);
    expect(moving.vx).toBe(10);
    expect(moving.braking).toBe(false);
    expect(moving.throttleActive).toBe(true);
  });
});

describe('LaneDriver: 経路の先の点 (pointAhead)', () => {
  const ctx = setupCrossLanes(false);

  beforeEach(() => ctx.world.vehicles.clear());

  it('車線の終点を越えたら次の経路の上の点を返し、車線なら次の経路を覚える', () => {
    const v = laneCar(ctx.world, ctx.lane0, 100);
    const straight = pathById(ctx.net, STRAIGHT_FROM_LANE0);
    expect(ctx.driver.pointAhead(v, ctx.net, ctx.lane0, ctx.lane0.length + 2)).toEqual(lanePointAt(straight, 2));
    expect(aiOf(v).laneNextId).toBe(STRAIGHT_FROM_LANE0);
  });

  it('次の経路が決まっていればその経路を使う', () => {
    const v = laneCar(ctx.world, ctx.lane0, 100);
    aiOf(v).laneNextId = LEFT_FROM_LANE0;
    const left = pathById(ctx.net, LEFT_FROM_LANE0);
    expect(ctx.driver.pointAhead(v, ctx.net, ctx.lane0, ctx.lane0.length + 2)).toEqual(lanePointAt(left, 2));
  });

  it('接続路の終点を越えても次の経路は覚えない。次が無ければ終点', () => {
    const connector = pathById(ctx.net, STRAIGHT_FROM_LANE0);
    const v = laneCar(ctx.world, connector, 5);
    const out = pathById(ctx.net, 'eE>E#0');
    expect(ctx.driver.pointAhead(v, ctx.net, connector, connector.length + 3)).toEqual(lanePointAt(out, 3));
    expect(aiOf(v).laneNextId).toBeNull();
    const dead = { ...ctx.lane0, next: [] };
    expect(ctx.driver.pointAhead(v, ctx.net, dead, dead.length + 3)).toEqual(lanePointAt(dead, dead.length));
  });
});

describe('LaneDriver: 速度・車線選びの補足', () => {
  const ctx = setupCrossLanes(false);

  beforeEach(() => {
    ctx.world.vehicles.clear();
    ctx.world.laneClosures.clear();
    ctx.driver.setSortedVehicles(null);
  });

  it('直進の接続路では、決めた進路が曲がりでも速度を落とさない', () => {
    const straight = pathById(ctx.net, STRAIGHT_FROM_LANE0);
    const v = laneCar(ctx.world, straight, 1);
    aiOf(v).laneRouteTurn = 'left';
    expect(ctx.driver.targetSpeed(v, ctx.net, straight, 1, 20, null, DT)).toBeCloseTo(20, 9);
  });

  it('停止線の手前の速度は 1 フレームで停止線を越えない速度にも抑える', () => {
    const stopS = ctx.lane0.stopS;
    if (stopS === null) throw new Error('停止線がありません');
    const s = stopS - 0.5 - 4.5 - SEDAN_HALF;
    const v = laneCar(ctx.world, ctx.lane0, s);
    v.vx = 5;
    expect(ctx.driver.stopLineSpeed(v, ctx.net, ctx.lane0, s, 1)).toBeCloseTo(4.5, 9);
  });

  it('接続路の上では車線を選ばず、前の車も調べない', () => {
    const straight = pathById(ctx.net, STRAIGHT_FROM_LANE0);
    const v = laneCar(ctx.world, straight, 1);
    aiOf(v).preferRightLane = true;
    const r = ctx.driver.selectLane(v, ctx.net, straight, 1, 15);
    expect(r).toStrictEqual({ path: straight, s: 1, laneChanged: false });
  });

  it('左の車線へ戻るとき・前の車が遠いときは追い越し中の時間を設定しない', () => {
    const back = laneCar(ctx.world, ctx.lane1, 40);
    carAt(ctx.world, ctx.lane1, 50);
    expect(ctx.driver.selectLane(back, ctx.net, ctx.lane1, 40, 15).path).toBe(ctx.lane0);
    expect(aiOf(back).laneOvertakeTimer ?? 0).toBe(0);

    ctx.world.vehicles.clear();
    const right = laneCar(ctx.world, ctx.lane0, 40);
    aiOf(right).preferRightLane = true;
    carAt(ctx.world, ctx.lane0, 62);
    expect(ctx.driver.selectLane(right, ctx.net, ctx.lane0, 40, 15).path).toBe(ctx.lane1);
    expect(aiOf(right).laneOvertakeTimer ?? 0).toBe(0);
  });

  it('前を見るときは決めてある次の経路、無ければ先頭の次の経路の上の車も見る', () => {
    const me = laneCar(ctx.world, ctx.lane0, ctx.lane0.length - 4);
    carAt(ctx.world, pathById(ctx.net, STRAIGHT_FROM_LANE0), 10);
    const found = ctx.driver.findMovingVehicleAhead(me, ctx.net, ctx.lane0, ctx.lane0.length - 4);
    expect(found?.gap).toBeCloseTo(4 + 10 - 2 * SEDAN_HALF, 6);
    aiOf(me).laneNextId = LEFT_FROM_LANE0;
    expect(ctx.driver.findMovingVehicleAhead(me, ctx.net, ctx.lane0, ctx.lane0.length - 4)).toBeNull();
  });
});

describe('LaneDriver: 工事で塞いだ区間 (findClosureAhead / findVehicleAhead)', () => {
  const ctx = setupCrossLanes(false);
  const s = 40;

  beforeEach(() => {
    ctx.world.vehicles.clear();
    ctx.world.laneClosures.clear();
    ctx.driver.setSortedVehicles(null);
  });

  /**
   * 0 番車線の自車の前端から gap [m] 先に塞いだ区間を置く
   * @param gap 車間
   */
  const closeAt = (gap: number) => {
    const start = s + SEDAN_HALF + gap;
    ctx.world.laneClosures.set(ctx.lane0.id, [{ start, end: start + 20 }]);
  };

  it.each([
    { gap: 10, found: 10 },
    { gap: 25.9, found: 25.9 },
    { gap: 26.1, found: null },
    { gap: -SEDAN_HALF, found: 0 },
    { gap: -2 * SEDAN_HALF + 0.5, found: 0 },
    { gap: -2 * SEDAN_HALF - 0.5, found: null },
  ])('前端から $gap m 先の区間 → 車間 $found', ({ gap, found }) => {
    const me = laneCar(ctx.world, ctx.lane0, s);
    closeAt(gap);
    const r = ctx.driver.findClosureAhead(me, ctx.lane0, s);
    if (found === null) expect(r).toBeNull();
    else expect(r).toEqual({ gap: expect.closeTo(found, 9), speed: 0, unmanned: true });
  });

  it.each(['taxi', 'proto_bike'] as const)('停止線の手前でも、%s は塞いだ区間を避けて隣の車線へ移る', (category) => {
    const near = (ctx.lane0.stopS ?? 0) - 15;
    const me = carAt(ctx.world, ctx.lane0, near, 0, category);
    aiOf(me).preferRightLane = false;
    ctx.world.laneClosures.set(ctx.lane0.id, [{ start: near + 5, end: near + 25 }]);
    expect(ctx.driver.selectLane(me, ctx.net, ctx.lane0, near, 14).path).toBe(ctx.lane1);
  });

  it('右端の車線が塞がれていれば左の車線へ避け、隣も塞がれていれば移らない', () => {
    const me = laneCar(ctx.world, ctx.lane1, s);
    aiOf(me).preferRightLane = true;
    const block = [{ start: s + 5, end: s + 25 }];
    ctx.world.laneClosures.set(ctx.lane1.id, block);
    expect(ctx.driver.selectLane(me, ctx.net, ctx.lane1, s, 14).path).toBe(ctx.lane0);
    ctx.world.laneClosures.set(ctx.lane0.id, block);
    aiOf(me).laneId = ctx.lane1.id;
    expect(ctx.driver.selectLane(me, ctx.net, ctx.lane1, s, 14).path).toBe(ctx.lane1);
  });

  it('前の車と塞いだ区間の近い方を前の障害物とする', () => {
    const me = laneCar(ctx.world, ctx.lane0, s);
    const car = carAt(ctx.world, ctx.lane0, s + 2 * SEDAN_HALF + 5);
    car.vx = 3;
    closeAt(10);
    expect(ctx.driver.findVehicleAhead(me, ctx.net, ctx.lane0, s)).toMatchObject({ speed: 3 });
    closeAt(3);
    expect(ctx.driver.findVehicleAhead(me, ctx.net, ctx.lane0, s)).toEqual({
      gap: expect.closeTo(3, 9),
      speed: 0,
      unmanned: true,
    });
  });
});

describe('LaneDriver: 斜めの道路で前を見る範囲（半径 26m）', () => {
  const { world } = makeRoadGraphWorld({
    nodes: [gnode('A', 40, 40), gnode('B', 320, 320)],
    edges: [gedge('eAB', 'A', 'B')],
  });
  const net = world.laneNetwork;
  if (!net) throw new Error('車線ネットワークがありません');
  const lane = [...net.paths.values()].find((p) => p.kind === 'lane' && p.toNodeId === 'B' && p.laneIndex === 0);
  if (!lane) throw new Error('車線がありません');
  const { driver } = recordingDriver(world);

  it.each([
    { ahead: 25, sorted: false, found: true },
    { ahead: 27, sorted: false, found: false },
    { ahead: 25, sorted: true, found: true },
    { ahead: 27, sorted: true, found: false },
  ])('$ahead m 先の車 (ソート済み $sorted)', ({ ahead, sorted, found }) => {
    world.vehicles.clear();
    const me = laneCar(world, lane, 40);
    const other = carAt(world, lane, 40 + ahead);
    driver.setSortedVehicles(sorted ? [me, other].sort((a, b) => a.x - b.x) : null);
    expect(driver.findMovingVehicleAhead(me, net, lane, 40) !== null).toBe(found);
  });
});
