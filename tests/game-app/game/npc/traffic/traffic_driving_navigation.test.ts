import { beforeEach, describe, expect, it } from 'vitest';
import type { NpcDriverAI } from '../../../../../src/game-app/game/npc/NpcTypes';
import { chooseNextDirectionAngle, getTrafficLightState } from '../../../../../src/game-app/game/npc/RoadNavigation';
import { getEffectiveMaxSpeed, steerTowards } from '../../../../../src/game-app/game/npc/traffic/driving/TrafficSteering';
import { createVehicleActor, type VehicleActor } from '../../../../../src/game-app/game/VehicleActor';
import { ROAD_ARROW_DOWN, ROAD_ARROW_LEFT, ROAD_ARROW_RIGHT, TileType } from '../../../../../src/map/MapTypes';
import {
  addNpcVehicle,
  createDrivingHarness,
  type DrivingHarness,
  internals,
  STUB_TILE,
} from '../../../../helpers/world/trafficStubWorld';

/** テストから呼ぶ TrafficDriving の内部メソッド */
interface NavInternals {
  canDriveOnLane(v: VehicleActor): boolean;
}

/** 道路の行（タイル Y） */
const ROW = 10;

/**
 * 同じ状態の車両を複製して steerTowards を当てた結果を返す。
 * @param v 元の車両
 * @param angle 目標角
 * @param speed 速度
 * @param dt 経過時間
 * @param turnBoost 旋回倍率
 * @param fastGain 高ゲイン追従
 * @returns 複製した車両
 */
function twin(v: VehicleActor, angle: number, speed: number, dt: number, turnBoost = 1.4, fastGain = true) {
  const t = createVehicleActor(v.category, 'twin', undefined, v.x, v.y, v.angle);
  steerTowards(t, angle, speed, dt, turnBoost, fastGain);
  return t;
}

/**
 * 車両の向き・速度が複製と一致することを確かめる。
 * @param v 車両
 * @param t 複製
 */
function expectSameMotion(v: VehicleActor, t: VehicleActor): void {
  expect(v.angle).toBeCloseTo(t.angle, 9);
  expect(v.vx).toBeCloseTo(t.vx, 9);
  expect(v.vy).toBeCloseTo(t.vy, 9);
}

/**
 * 最後の直進（向きのまま最高速度）をしたかを確かめる。
 * @param v 車両
 * @param angle 期待する向き
 */
function expectStraight(v: VehicleActor, angle: number): void {
  const spd = getEffectiveMaxSpeed(v);
  expect(v.angle).toBeCloseTo(angle, 9);
  expect(v.vx).toBeCloseTo(Math.cos(angle) * spd, 9);
  expect(v.vy).toBeCloseTo(Math.sin(angle) * spd, 9);
  expect(v.braking).toBe(false);
  expect(v.throttleActive).toBe(true);
}

describe('TrafficDriving: 歩道上・マップ外の走行', () => {
  let h: DrivingHarness;

  beforeEach(() => {
    h = createDrivingHarness();
  });

  it('前方 0.8 タイル先が歩道なら dt に応じて向きを変えてから直進する', () => {
    const v = addNpcVehicle(h.world, 'c', 'taxi', 40, 40, 0.2);
    h.driving.updateNpcVehicle(v, 0.1);
    expectStraight(v, 0.2 + Math.PI * 0.5 * 0.1 * 2);
  });

  it.each([
    ['西', -1, 40],
    ['北', 40, -1],
    ['東', 80, 40],
    ['南', 40, 80],
  ])('マップの%s外では道路案内をせずそのまま直進する', (_l, x, y) => {
    const v = addNpcVehicle(h.world, 'c', 'taxi', x, y, 0.2);
    h.driving.updateNpcVehicle(v, 0.1);
    expectStraight(v, 0.2);
  });

  it('マップ端のタイル（0 列目・0 行目）は道路案内の対象', () => {
    const a = addNpcVehicle(h.world, 'a', 'taxi', 1, 40, 0.2);
    h.driving.updateNpcVehicle(a, 0.1);
    expect(a.angle).not.toBeCloseTo(0.2, 6);
    const b = addNpcVehicle(h.world, 'b', 'taxi', 40, 1, 0.2);
    h.driving.updateNpcVehicle(b, 0.1);
    expect(b.angle).not.toBeCloseTo(0.2, 6);
  });

  it('前方に人がいれば攻撃的でない車は急制動で止まる', () => {
    h.avoidance.hasActorAhead.mockReturnValue(true);
    const v = addNpcVehicle(h.world, 'c', 'taxi', 40, 40);
    v.vx = 10;
    h.driving.updateNpcVehicle(v, 0.05);
    expect(v.braking).toBe(true);
    expect(v.vx).toBeCloseTo(5, 9);
    const agg = addNpcVehicle(h.world, 'a', 'taxi', 40, 40, 0, { aggression: true });
    h.driving.updateNpcVehicle(agg, 0.05);
    expect(agg.throttleActive).toBe(true);
    const amb = addNpcVehicle(h.world, 'm', 'ambulance', 40, 40, 0, { aggression: true });
    amb.vx = 10;
    h.driving.updateNpcVehicle(amb, 0.05);
    expect(amb.braking).toBe(true);
  });

  it('車線フォールバック時間を dt だけ減らす', () => {
    const v = addNpcVehicle(h.world, 'c', 'taxi', 40, 40, 0, { laneFallbackTimer: 1 });
    h.driving.updateNpcVehicle(v, 0.25);
    expect(v.aiDriver?.laneFallbackTimer).toBe(0.75);
    h.driving.updateNpcVehicle(v, 1);
    expect(v.aiDriver?.laneFallbackTimer).toBe(0);
  });
});

describe('TrafficDriving: 車線走行と回避の委譲', () => {
  let h: DrivingHarness;
  let nav: NavInternals;

  beforeEach(() => {
    h = createDrivingHarness();
    nav = internals<NavInternals>(h.driving);
    h.world.laneNetwork = {};
  });

  it('車線走行できたらそこで終わり、クラクション待ちは巡回へ戻す', () => {
    h.laneDriver.drive.mockReturnValue(true);
    const v = addNpcVehicle(h.world, 'c', 'taxi', 40, 40, 0, { state: 'blocked_honking' });
    const spd = getEffectiveMaxSpeed(v);
    h.driving.updateNpcVehicle(v, 0.1);
    expect(h.laneDriver.drive).toHaveBeenCalledWith(v, spd, 0.1);
    expect(v.aiDriver?.state).toBe('patrol');
    expect(v.vx).toBe(0);
  });

  it('回避操舵をしたらそこで終わる（追跡先の車両は回避対象から除く）', () => {
    h.avoidance.tryObstacleAvoidance.mockReturnValue(true);
    const target = addNpcVehicle(h.world, 't', 'taxi', 10, 10);
    const v = addNpcVehicle(h.world, 'c', 'taxi', 40, 40, 0, { targetEntityId: target.id, aggression: true });
    h.driving.updateNpcVehicle(v, 0.1);
    expect(h.avoidance.tryObstacleAvoidance).toHaveBeenCalledWith(v, 0.1, getEffectiveMaxSpeed(v), 't', false);
    expect(v.vx).toBe(0);
  });

  it('追跡先がプレイヤーなら乗っている車両を除外し、徒歩なら除外しない', () => {
    const p = h.world.addPlayer('p1', 10, 10);
    p.vehicleId = 'pv';
    const v = addNpcVehicle(h.world, 'c', 'taxi', 40, 40, 0, { targetEntityId: 'p1', state: 'pursuing' });
    h.driving.updateNpcVehicle(v, 0.1);
    expect(h.avoidance.tryObstacleAvoidance).toHaveBeenLastCalledWith(v, 0.1, getEffectiveMaxSpeed(v), 'pv', true);
    p.vehicleId = null;
    h.driving.updateNpcVehicle(v, 0.1);
    expect(h.avoidance.tryObstacleAvoidance).toHaveBeenLastCalledWith(v, 0.1, getEffectiveMaxSpeed(v), null, true);
    v.aiDriver!.targetEntityId = 'nobody';
    h.driving.updateNpcVehicle(v, 0.1);
    expect(h.avoidance.tryObstacleAvoidance).toHaveBeenLastCalledWith(v, 0.1, getEffectiveMaxSpeed(v), null, true);
  });

  it('回避しなければクラクション待ちを巡回へ戻す', () => {
    h.world.laneNetwork = null;
    const v = addNpcVehicle(h.world, 'c', 'taxi', 40, 40, 0, { state: 'blocked_honking' });
    h.driving.updateNpcVehicle(v, 0.1);
    expect(v.aiDriver?.state).toBe('patrol');
  });

  it('回避モードが未設定の巡回車は車線走行の対象', () => {
    const v = addNpcVehicle(h.world, 'c', 'taxi', 40, 40, 0, { avoidanceMode: undefined });
    expect(nav.canDriveOnLane(v)).toBe(true);
  });

  it.each(['ambulance', 'firetruck'] as const)('現場へ向かう %s は現場の 18m より手前まで車線を走る', (category) => {
    const amb = addNpcVehicle(h.world, 'a', category, 40, 40, 0, {
      state: 'responding_emergency',
      aggression: true,
      targetX: 40 + 18.01,
      targetY: 40,
    });
    expect(nav.canDriveOnLane(amb)).toBe(true);
    amb.aiDriver!.targetX = 40;
    amb.aiDriver!.targetY = 40 + 18;
    expect(nav.canDriveOnLane(amb)).toBe(false);
  });

  it('救急車・消防車以外の緊急出動や、巡回中の救急車は通常の条件で判定する', () => {
    const fire = addNpcVehicle(h.world, 'f', 'taxi', 40, 40, 0, {
      state: 'responding_emergency',
      targetX: 100,
      targetY: 40,
    });
    expect(nav.canDriveOnLane(fire)).toBe(false);
    const amb = addNpcVehicle(h.world, 'a', 'ambulance', 40, 40);
    expect(nav.canDriveOnLane(amb)).toBe(true);
  });
});

describe('TrafficDriving: 道路復帰とミッション命令', () => {
  let h: DrivingHarness;

  beforeEach(() => {
    h = createDrivingHarness();
  });

  it('道路復帰中は復帰時間を減らし、復帰操舵をしたらミッションより優先する', () => {
    h.avoidance.alignVehicleToNearestRoad.mockReturnValue(true);
    const v = addNpcVehicle(h.world, 'c', 'taxi', 40, 40, 0, {
      roadAlignTimer: 1,
      missionOrder: 'goto_area',
      targetX: 60,
      targetY: 41,
    });
    h.driving.updateNpcVehicle(v, 0.25);
    expect(v.aiDriver?.roadAlignTimer).toBe(0.75);
    expect(h.avoidance.alignVehicleToNearestRoad).toHaveBeenCalledWith(v, 0.25, getEffectiveMaxSpeed(v));
    expect(v.vx).toBe(0);
  });

  it('復帰操舵が不要ならミッション命令に従う', () => {
    const v = addNpcVehicle(h.world, 'c', 'taxi', 40, 40, 0, {
      roadAlignTimer: 0.1,
      missionOrder: 'goto_area',
      targetX: 60,
      targetY: 41,
    });
    const t = twin(v, Math.atan2(1, 20), getEffectiveMaxSpeed(v), 0.25);
    h.driving.updateNpcVehicle(v, 0.25);
    expect(v.aiDriver?.roadAlignTimer).toBe(0);
    expectSameMotion(v, t);
  });

  it('目的地まで 4m 未満なら減速して止まり、4m ちょうどなら向かう', () => {
    const v = addNpcVehicle(h.world, 'c', 'taxi', 40, 40, 0, {
      missionOrder: 'goto_area',
      targetX: 43.9,
      targetY: 40,
    });
    v.vx = 6;
    v.vy = 2;
    h.driving.updateNpcVehicle(v, 0.1);
    expect([v.vx, v.vy, v.braking]).toEqual([3, 1, true]);
    v.aiDriver!.targetX = 44;
    v.vx = 0;
    h.driving.updateNpcVehicle(v, 0.1);
    expect(v.vx).toBeGreaterThan(0);
  });

  it('目的地の座標が無い goto_area は命令として扱わない', () => {
    const v = addNpcVehicle(h.world, 'c', 'taxi', 40, 40, 0.2, { missionOrder: 'goto_area', targetX: 60 });
    h.driving.updateNpcVehicle(v, 0.1);
    expectStraight(v, 0.2 + Math.PI * 0.1);
  });

  it('follow_car は目標座標ではなく追う車両へ向かう', () => {
    const car = addNpcVehicle(h.world, 't', 'taxi', 60, 42);
    const v = addNpcVehicle(h.world, 'c', 'taxi', 40, 40, 0, {
      missionOrder: 'follow_car',
      targetEntityId: car.id,
      targetX: 40,
      targetY: 80,
    });
    const t = twin(v, Math.atan2(2, 20), getEffectiveMaxSpeed(v), 0.1);
    h.driving.updateNpcVehicle(v, 0.1);
    expectSameMotion(v, t);
  });

  it('追跡中 (pursuing) はプレイヤーへ向かう', () => {
    h.world.addPlayer('p1', 60, 38);
    const v = addNpcVehicle(h.world, 'c', 'taxi', 40, 40, 0, { state: 'pursuing', targetEntityId: 'p1' });
    const t = twin(v, Math.atan2(-2, 20), getEffectiveMaxSpeed(v), 0.1);
    h.driving.updateNpcVehicle(v, 0.1);
    expectSameMotion(v, t);
  });

  it('追う相手が見つからない・巡回中なら追従しない', () => {
    const lost = addNpcVehicle(h.world, 'c', 'taxi', 40, 40, 0.2, { state: 'pursuing', targetEntityId: 'ghost' });
    h.driving.updateNpcVehicle(lost, 0.1);
    expectStraight(lost, 0.2 + Math.PI * 0.1);
    h.world.addPlayer('p1', 60, 38);
    const patrol = addNpcVehicle(h.world, 'd', 'taxi', 40, 40, 0.2, { targetEntityId: 'p1' });
    h.driving.updateNpcVehicle(patrol, 0.1);
    expectStraight(patrol, 0.2 + Math.PI * 0.1);
  });
});

describe('TrafficDriving: car_thief の暴走ルート', () => {
  let h: DrivingHarness;

  beforeEach(() => {
    h = createDrivingHarness();
  });

  /**
   * 暴走中の車泥棒を置く。
   * @param route 経路
   * @param ai aiDriver の上書き
   * @returns 車両
   */
  function thief(route: Array<{ x: number; y: number }>, ai: Partial<NpcDriverAI> = {}) {
    return addNpcVehicle(h.world, 'th', 'taxi', 40, 40, 0, {
      role: 'car_thief',
      state: 'panic_drive',
      aggression: true,
      thiefRoutePoints: route,
      ...ai,
    });
  }

  it('次の経由点へ向かい、6m 未満に近づいた経由点は飛ばす', () => {
    const v = thief([
      { x: 45.9, y: 40 },
      { x: 60, y: 40.5 },
    ]);
    const t = twin(v, Math.atan2(0.5, 20), getEffectiveMaxSpeed(v), 0.1);
    h.driving.updateNpcVehicle(v, 0.1);
    expect(v.aiDriver?.thiefRouteIndex).toBe(1);
    expectSameMotion(v, t);
    // 経路で操舵したフレームは道路案内（タイルの処理済み記録）まで進まない
    expect(v.aiDriver?.lastTileKey).toBe('');
  });

  it('暴走中でない車泥棒や、車泥棒でない車は経路を辿らない', () => {
    const calm = thief([{ x: 60, y: 60 }], { state: 'patrol' });
    h.driving.updateNpcVehicle(calm, 0.1);
    expect(calm.aiDriver?.thiefRouteIndex).toBeUndefined();
    expect(calm.angle).toBeCloseTo(0, 9);
    h.world.vehicles.clear();
    const civ = thief([{ x: 60, y: 60 }], { role: 'civilian' });
    h.driving.updateNpcVehicle(civ, 0.1);
    expect(civ.aiDriver?.thiefRouteIndex).toBeUndefined();
    expect(civ.angle).toBeCloseTo(0, 9);
  });

  it('6m ちょうどの経由点は飛ばさない', () => {
    const v = thief([
      { x: 46, y: 40 },
      { x: 60, y: 43 },
    ]);
    h.driving.updateNpcVehicle(v, 0.1);
    expect(v.aiDriver?.thiefRouteIndex).toBe(0);
  });

  it('最後の経由点に着いたら普通の巡回車に戻り、そのまま直進する', () => {
    const v = thief([{ x: 41, y: 40 }]);
    h.driving.updateNpcVehicle(v, 0.1);
    const ai = v.aiDriver!;
    expect([ai.state, ai.role, ai.aggression, ai.isAggressivePersonality]).toEqual([
      'patrol',
      'civilian',
      false,
      false,
    ]);
    expect(ai.thiefRoutePoints).toBeUndefined();
    expect(ai.thiefRouteIndex).toBeUndefined();
    expect(ai.roadAlignTimer).toBe(1.5);
    expect(h.avoidance.tryObstacleAvoidance).not.toHaveBeenCalled();
    expect(v.angle).toBe(0);
    expect(v.throttleActive).toBe(true);
  });

  it.each([
    ['役割が car_thief でない', { role: 'civilian' as const }],
    ['暴走中でない', { state: 'pursuing' as const }],
    ['経路が空', { thiefRoutePoints: [] }],
    ['経路が無い', { thiefRoutePoints: undefined }],
  ])('%s場合は経路を走らない', (_l, ai) => {
    const v = thief([{ x: 60, y: 43 }], ai as Partial<NpcDriverAI>);
    h.driving.updateNpcVehicle(v, 0.1);
    expect(v.aiDriver?.thiefRouteIndex).toBeUndefined();
    // 攻撃的な運転は歩道を避けないので、向きを変えずに直進する
    expectStraight(v, 0);
  });
});

describe('TrafficDriving: 道路案内（停止線・信号）', () => {
  let h: DrivingHarness;

  beforeEach(() => {
    h = createDrivingHarness();
    h.world.setRoadRow(ROW, 0, 19, ROAD_ARROW_RIGHT);
  });

  /**
   * ROW 行のタイル tx 中心に東向きの車を置く。
   * @param tx タイル X
   * @param ai aiDriver の上書き
   * @returns 車両
   */
  function eastCar(tx: number, ai: Partial<NpcDriverAI> = {}) {
    const v = addNpcVehicle(h.world, `c${tx}`, 'taxi', h.world.center(tx), h.world.center(ROW), 0, ai);
    v.vx = 8;
    v.vy = 2;
    return v;
  }

  it('停止線のタイルでは止まり、そのタイルを処理済みにする', () => {
    h.world.map.stopLines[h.world.idx(7, ROW)] = 1;
    const v = eastCar(7);
    h.driving.updateNpcVehicle(v, 1 / 12);
    expect(v.braking).toBe(true);
    expect([v.vx, v.vy]).toEqual([4, 1]);
    expect(v.aiDriver?.stopLineCooldown).toBe(0.8);
    expect(v.aiDriver?.lastTileKey).toBe(`7,${ROW}`);
    expect(v.throttleActive).toBe(false);
  });

  it('処理済みの停止線（クールダウン中・同じタイル）では止まらない', () => {
    h.world.map.stopLines[h.world.idx(7, ROW)] = 1;
    const cooling = eastCar(7, { stopLineCooldown: 0.5 });
    h.driving.updateNpcVehicle(cooling, 0.1);
    expect(cooling.braking).toBe(false);
    const same = eastCar(7, { lastTileKey: `7,${ROW}` });
    h.driving.updateNpcVehicle(same, 0.1);
    expect(same.braking).toBe(false);
    const other = eastCar(7, { lastTileKey: `6,${ROW}` });
    h.driving.updateNpcVehicle(other, 0.1);
    expect(other.braking).toBe(true);
  });

  /**
   * 東向きの信号が赤になる時刻を探す。
   * @param tl 信号
   * @param state 欲しい状態
   * @returns 経過秒
   */
  function timeWhen(tl: Parameters<typeof getTrafficLightState>[0], state: 'red' | 'green'): number {
    for (let t = 0; t < 200; t += 0.5) if (getTrafficLightState(tl, t, 0) === state) return t;
    throw new Error('見つからない');
  }

  /**
   * ROW 行タイル tx に信号を置く。
   * @param tx タイル X
   * @returns 信号
   */
  function lightAt(tx: number) {
    const tl = { id: 'tl', x: h.world.center(tx), y: h.world.center(ROW), radius: 3, cycleSec: 20, phaseOffsetSec: 0 };
    h.world.map.trafficLightZones.push(tl);
    return tl;
  }

  it('赤信号で止まっても、処理済みの停止線のクールダウンは延長しない', () => {
    h.world.map.stopLines[h.world.idx(7, ROW)] = 1;
    h.world.elapsedSec = timeWhen(lightAt(7), 'red');
    const cooling = eastCar(7, { stopLineCooldown: 0.5 });
    h.driving.updateNpcVehicle(cooling, 0.1);
    expect(cooling.braking).toBe(true);
    expect(cooling.aiDriver?.stopLineCooldown).toBeCloseTo(0.4, 9);
    const same = eastCar(7, { lastTileKey: `7,${ROW}` });
    h.driving.updateNpcVehicle(same, 0.1);
    expect(same.braking).toBe(true);
    expect(same.aiDriver?.stopLineCooldown).toBe(0);
  });

  it('停止線の無いタイルの赤信号では停止線のクールダウンを設定しない', () => {
    h.world.elapsedSec = timeWhen(lightAt(7), 'red');
    const v = eastCar(7);
    h.driving.updateNpcVehicle(v, 0.1);
    expect(v.braking).toBe(true);
    expect(v.aiDriver?.stopLineCooldown).toBe(0);
    expect(v.aiDriver?.lastTileKey).toBe('');
  });

  it('交差点の信号では乱数で分岐方向を選ぶ（青信号のとき）', () => {
    h.world.setRoad(7, ROW, ROAD_ARROW_RIGHT | ROAD_ARROW_DOWN);
    for (let ty = ROW + 1; ty < 20; ty++) h.world.setRoad(7, ty, ROAD_ARROW_DOWN);
    const tl = lightAt(7);
    h.world.elapsedSec = timeWhen(tl, 'green');
    const seen = new Set<string>();
    for (let seq = 0; seq < 12; seq++) {
      h.manager.seq = seq;
      const v = eastCar(7);
      v.vx = 0;
      v.vy = 0;
      h.driving.updateNpcVehicle(v, 0.05);
      const rand = ((seq * 37 + 7 * 13 + ROW * 7) % 100) / 100;
      const expected = chooseNextDirectionAngle(ROAD_ARROW_RIGHT | ROAD_ARROW_DOWN, 0, true, rand);
      const turned = v.angle > 1e-9;
      expect(turned).toBe(expected > 0.5);
      seen.add(String(turned));
      h.world.vehicles.clear();
    }
    expect(seen.size).toBe(2);
  });
});

describe('TrafficDriving: 交差点での旋回 (tryTurnAtRoadArrowTile)', () => {
  let h: DrivingHarness;
  const TX = 7;

  beforeEach(() => {
    h = createDrivingHarness();
    h.world.setRoadRow(ROW, 0, 19, ROAD_ARROW_RIGHT);
    for (let ty = ROW + 1; ty < 20; ty++) h.world.setRoad(TX, ty, ROAD_ARROW_DOWN);
    h.world.setRoad(TX, ROW, ROAD_ARROW_DOWN);
  });

  /**
   * 交差点タイルの中心から forward [m] 進んだ位置に東向きの車を置く。
   * @param forward タイル中心からの前方距離
   * @param ai aiDriver の上書き
   * @returns 車両
   */
  function carAt(forward: number, ai: Partial<NpcDriverAI> = {}) {
    return addNpcVehicle(h.world, 'c', 'taxi', h.world.center(TX) + forward, h.world.center(ROW), 0, ai);
  }

  it('曲がる矢印のタイルに入ったら矢印の向きへ操舵する', () => {
    const v = carAt(0.1);
    const t = twin(v, Math.PI / 2, getEffectiveMaxSpeed(v), 0.05);
    h.driving.updateNpcVehicle(v, 0.05);
    expect(v.aiDriver?.lastTileKey).toBe(`${TX},${ROW}`);
    expectSameMotion(v, t);
  });

  it('タイル中心の 0.15m より手前では曲がり始めない（ちょうどなら曲がる）', () => {
    const before = carAt(-0.16);
    h.driving.updateNpcVehicle(before, 0.05);
    expect(before.aiDriver?.lastTileKey).toBe('');
    expect(before.angle).toBe(0);
    h.world.vehicles.clear();
    const at = carAt(-0.15);
    h.driving.updateNpcVehicle(at, 0.05);
    expect(at.aiDriver?.lastTileKey).toBe(`${TX},${ROW}`);
    expect(at.angle).toBeGreaterThan(0);
  });

  it('処理済みのタイルでは曲がらない', () => {
    const v = carAt(0.1, { lastTileKey: `${TX},${ROW}` });
    h.driving.updateNpcVehicle(v, 0.05);
    expect(v.angle).toBe(0);
  });

  it('瞬時には向きを変えず、前輪を切り続けて矢印の向きまで曲がり切る', () => {
    const v = carAt(0.1);
    let maxStep = 0;
    for (let i = 0; i < 90; i++) {
      const before = v.angle;
      h.driving.updateNpcVehicle(v, 1 / 60);
      maxStep = Math.max(maxStep, Math.abs(v.angle - before));
      v.x += v.vx / 60;
      v.y += v.vy / 60;
      h.world.elapsedSec += 1 / 60;
    }
    expect(maxStep).toBeLessThan(0.15);
    expect(v.angle).toBeCloseTo(Math.PI / 2, 1);
    expect(v.aiDriver?.tileTurn).toBeUndefined();
  });

  it('旋回は始めてから 2 秒まで続け、期限を過ぎたら打ち切る', () => {
    const turning = { lastTileKey: `${TX},${ROW}`, tileTurn: { angle: Math.PI / 2, until: 2 } };
    h.world.elapsedSec = 2;
    const v = carAt(0.1, { ...turning });
    h.driving.updateNpcVehicle(v, 0.05);
    expect(v.angle).toBeGreaterThan(0);
    h.world.vehicles.clear();
    h.world.elapsedSec = 2.01;
    const late = carAt(0.1, { ...turning });
    h.driving.updateNpcVehicle(late, 0.05);
    expect(late.angle).toBe(0);
    expect(late.aiDriver?.tileTurn).toBeUndefined();
  });

  it('直進の矢印なら曲がらずにタイルを処理済みにする', () => {
    h.world.setRoad(TX, ROW, ROAD_ARROW_RIGHT);
    const v = carAt(0.1);
    h.driving.updateNpcVehicle(v, 0.05);
    expect(v.aiDriver?.lastTileKey).toBe(`${TX},${ROW}`);
    expectStraight(v, 0);
  });

  it('矢印の無い道路タイルは処理済みにするだけ', () => {
    h.world.setRoad(TX, ROW, 0);
    const v = carAt(0.1);
    h.driving.updateNpcVehicle(v, 0.05);
    expect(v.aiDriver?.lastTileKey).toBe(`${TX},${ROW}`);
    expectStraight(v, 0);
  });

  it('向きの差が 0.25rad 以下なら曲がらず、車線の向きへの補正だけを行う', () => {
    const v = addNpcVehicle(h.world, 'c', 'taxi', h.world.center(TX), h.world.center(ROW), Math.PI / 2 - 0.24);
    const t = twin(v, Math.PI / 2, getEffectiveMaxSpeed(v), 0.05, 1.5, false);
    h.driving.updateNpcVehicle(v, 0.05);
    expect(v.aiDriver?.lastTileKey).toBe(`${TX},${ROW}`);
    expectSameMotion(v, t);
  });

  it('南行きで曲がる矢印のタイル中心より手前なら、曲がらずにそのまま直進する', () => {
    h.world.setRoad(TX, ROW, ROAD_ARROW_RIGHT);
    const v = addNpcVehicle(h.world, 'c', 'taxi', h.world.center(TX) + 0.01, h.world.center(ROW) - 1, Math.PI / 2);
    h.driving.updateNpcVehicle(v, 0.05);
    expect(v.aiDriver?.lastTileKey).toBe('');
    expectStraight(v, Math.PI / 2);
  });
});

describe('TrafficDriving: 左車線への合流', () => {
  let h: DrivingHarness;

  beforeEach(() => {
    h = createDrivingHarness();
    // 東行き 2 車線（北側 ROW-1 が左車線）
    h.world.setRoadRow(ROW - 1, 0, 19, ROAD_ARROW_RIGHT);
    h.world.setRoadRow(ROW, 0, 19, ROAD_ARROW_RIGHT);
  });

  /**
   * 右車線の中心に東向きの車を置く。
   * @param ai aiDriver の上書き
   * @returns 車両
   */
  function rightLaneCar(ai: Partial<NpcDriverAI> = {}) {
    return addNpcVehicle(h.world, 'c', 'taxi', h.world.center(5), h.world.center(ROW), 0, ai);
  }

  it('右車線の通常車は空いた左車線の先へ向けて合流する', () => {
    const v = rightLaneCar();
    const target = { x: h.world.center(5) + STUB_TILE * 1.2, y: h.world.center(ROW - 1) };
    const t = twin(v, Math.atan2(target.y - v.y, target.x - v.x), getEffectiveMaxSpeed(v), 1, 1.5, false);
    h.driving.updateNpcVehicle(v, 1);
    expect(h.avoidance.isLaneClearForMerge).toHaveBeenCalledWith(
      v,
      { x: h.world.center(5), y: h.world.center(ROW - 1) },
      0,
    );
    expectSameMotion(v, t);
  });

  it('南行きの右車線からは西側の左車線へ合流する', () => {
    const w = createDrivingHarness();
    w.world.setRoad(5, 3, ROAD_ARROW_DOWN);
    for (let ty = 0; ty < 20; ty++) {
      w.world.setRoad(5, ty, ROAD_ARROW_DOWN);
      w.world.setRoad(6, ty, ROAD_ARROW_DOWN);
    }
    const v = addNpcVehicle(w.world, 'c', 'taxi', w.world.center(5), w.world.center(8), Math.PI / 2);
    const target = { x: w.world.center(6), y: w.world.center(8) + STUB_TILE * 1.2 };
    const t = twin(v, Math.atan2(target.y - v.y, target.x - v.x), getEffectiveMaxSpeed(v), 1, 1.5, false);
    w.driving.updateNpcVehicle(v, 1);
    expectSameMotion(v, t);
  });

  it.each([
    ['攻撃的な運転', { aggression: true }],
    ['回避中', { avoidanceMode: 'detour' as const }],
  ])('%sなら合流しない', (_l, ai) => {
    const v = rightLaneCar(ai as Partial<NpcDriverAI>);
    h.driving.updateNpcVehicle(v, 1);
    expect(h.avoidance.isLaneClearForMerge).not.toHaveBeenCalled();
    expect(v.angle).toBeCloseTo(0, 9);
  });

  it('左車線が空いていない・横断歩道の上・左端の車線にいるなら合流しない', () => {
    h.avoidance.isLaneClearForMerge.mockReturnValue(false);
    const v = rightLaneCar();
    h.driving.updateNpcVehicle(v, 1);
    expect(v.angle).toBeCloseTo(0, 9);
    h.avoidance.isLaneClearForMerge.mockReturnValue(true);
    h.world.map.crosswalks[h.world.idx(5, ROW)] = 1;
    h.driving.updateNpcVehicle(v, 1);
    expect(v.angle).toBeCloseTo(0, 9);
    const left = addNpcVehicle(h.world, 'l', 'taxi', h.world.center(5), h.world.center(ROW - 1), 0);
    h.driving.updateNpcVehicle(left, 1);
    expect(left.angle).toBeCloseTo(0, 9);
  });

  it('分岐矢印（複数方向）のタイルでは合流しない', () => {
    h.world.setRoad(5, ROW, ROAD_ARROW_RIGHT | ROAD_ARROW_DOWN);
    h.world.setRoad(5, ROW - 1, ROAD_ARROW_RIGHT | ROAD_ARROW_DOWN);
    const v = rightLaneCar({ lastTileKey: `5,${ROW}` });
    h.driving.updateNpcVehicle(v, 1);
    expect(v.angle).toBeCloseTo(0, 9);
  });

  it('同じ向きの車線から外れていれば攻撃的でも左車線へ戻る', () => {
    h.world.setTile(5, ROW + 1, TileType.ROAD);
    const v = addNpcVehicle(h.world, 'c', 'taxi', h.world.center(5), h.world.center(ROW + 1), 0, { aggression: true });
    const target = { x: h.world.center(5) + STUB_TILE * 1.2, y: h.world.center(ROW) };
    const t = twin(v, Math.atan2(target.y - v.y, target.x - v.x), getEffectiveMaxSpeed(v), 1, 1.5, false);
    h.driving.updateNpcVehicle(v, 1);
    expectSameMotion(v, t);
  });
});

describe('TrafficDriving: 車線中心への補正と路肩回避', () => {
  let h: DrivingHarness;

  beforeEach(() => {
    h = createDrivingHarness();
    h.world.setRoadRow(ROW, 0, 19, ROAD_ARROW_RIGHT);
  });

  /**
   * ROW 行タイル 5 の中心からずらして東向き（または指定角）の車を置く。
   * @param dy 横ずれ
   * @param angle 向き
   * @param ai aiDriver の上書き
   * @returns 車両
   */
  function car(dy: number, angle = 0, ai: Partial<NpcDriverAI> = {}) {
    return addNpcVehicle(h.world, 'c', 'taxi', h.world.center(5), h.world.center(ROW) + dy, angle, {
      lastTileKey: `5,${ROW}`,
      ...ai,
    });
  }

  it('車線中心から 0.03m を超えてずれていれば車線中心の先を狙って戻る', () => {
    const v = car(0.5);
    const aim = { x: h.world.center(5) + STUB_TILE * 1.6, y: h.world.center(ROW) };
    const t = twin(v, Math.atan2(aim.y - v.y, aim.x - v.x), getEffectiveMaxSpeed(v), 1, 1.5, false);
    h.driving.updateNpcVehicle(v, 1);
    expectSameMotion(v, t);
  });

  it('南行きの車線でも横ずれ（東西）を補正する', () => {
    const w = createDrivingHarness();
    for (let ty = 0; ty < 20; ty++) w.world.setRoad(5, ty, ROAD_ARROW_DOWN);
    const v = addNpcVehicle(w.world, 'c', 'taxi', w.world.center(5) - 0.4, w.world.center(8), Math.PI / 2, {
      lastTileKey: '5,8',
    });
    const aim = { x: w.world.center(5), y: w.world.center(8) + STUB_TILE * 1.6 };
    const t = twin(v, Math.atan2(aim.y - v.y, aim.x - v.x), getEffectiveMaxSpeed(v), 1, 1.5, false);
    w.driving.updateNpcVehicle(v, 1);
    expectSameMotion(v, t);
  });

  it('南行きの車線の中心にいて向きも合っていればそのまま直進する', () => {
    const w = createDrivingHarness();
    for (let ty = 0; ty < 20; ty++) w.world.setRoad(5, ty, ROAD_ARROW_DOWN);
    const v = addNpcVehicle(w.world, 'c', 'taxi', w.world.center(5), w.world.center(8) + 0.7, Math.PI / 2, {
      lastTileKey: '5,8',
    });
    w.driving.updateNpcVehicle(v, 1);
    expectStraight(v, Math.PI / 2);
  });

  it('ずれが 0.03m 以下なら向きだけを車線の向きへ合わせる', () => {
    const v = car(0.02, 0.01);
    const t = twin(v, 0, getEffectiveMaxSpeed(v), 1, 1.5, false);
    h.driving.updateNpcVehicle(v, 1);
    expectSameMotion(v, t);
  });

  it('向きの差が 0.005rad 以下なら補正せず直進する', () => {
    const v = car(0, 0.004);
    v.x += 0.7;
    h.driving.updateNpcVehicle(v, 1);
    expectStraight(v, 0.004);
  });

  it('車線の向きと 0.35rad 以上ずれていれば補正しない', () => {
    const v = car(0.5, 0.35);
    h.driving.updateNpcVehicle(v, 1);
    expectStraight(v, 0.35);
    const w = car(0.5, 0.34);
    h.driving.updateNpcVehicle(w, 1);
    expect(w.angle).not.toBeCloseTo(0.34, 3);
  });

  it('回避中や同じ向きの車線にいないときは補正しない', () => {
    const v = car(0.5, 0, { avoidanceMode: 'detour' });
    h.driving.updateNpcVehicle(v, 1);
    expectStraight(v, 0);
    h.world.setRoad(5, ROW, ROAD_ARROW_LEFT);
    const w = car(0.5);
    h.driving.updateNpcVehicle(w, 1);
    expectStraight(w, 0);
  });

  it('0.8 タイル先が歩道・トンネル遮断なら回頭し、手前や 1.25 タイル先では判定しない', () => {
    // x = 中心+1 から 3.2m 先はタイル 7（歩道）、5m 先はタイル 7、0.2m 先はタイル 6
    h.world.setTile(7, ROW, TileType.SIDEWALK);
    const v = addNpcVehicle(h.world, 'c', 'taxi', h.world.center(6) - 1, h.world.center(ROW), 0, {
      lastTileKey: `6,${ROW}`,
    });
    h.driving.updateNpcVehicle(v, 0.1);
    expectStraight(v, Math.PI * 0.1);

    h.world.setTile(7, ROW, TileType.ROAD);
    h.world.map.roadArrows[h.world.idx(7, ROW)] = ROAD_ARROW_RIGHT;
    h.world.map.tunnelBlockers[h.world.idx(7, ROW)] = 1;
    const w = addNpcVehicle(h.world, 'd', 'taxi', h.world.center(6) - 1, h.world.center(ROW), 0, {
      lastTileKey: `6,${ROW}`,
    });
    h.driving.updateNpcVehicle(w, 0.1);
    expectStraight(w, Math.PI * 0.1);
  });

  it('南向きでも 0.8 タイル先の歩道を見る', () => {
    const w = createDrivingHarness();
    for (let ty = 0; ty < 20; ty++) w.world.setRoad(5, ty, ROAD_ARROW_DOWN);
    w.world.setTile(5, 7, TileType.SIDEWALK);
    const v = addNpcVehicle(w.world, 'c', 'taxi', w.world.center(5), w.world.center(6) - 1, Math.PI / 2, {
      lastTileKey: '5,6',
    });
    w.driving.updateNpcVehicle(v, 0.1);
    expectStraight(v, Math.PI / 2 + Math.PI * 0.1);
  });
});
