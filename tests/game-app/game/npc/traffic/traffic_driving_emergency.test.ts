import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AMBULANCE_APPROACH_SLOW_DISTANCE,
  AMBULANCE_STOP_DISTANCE,
  EMERGENCY_OFFSCREEN_DESPAWN_DIST,
  FIREFIGHTER_SCENE_STAY_SEC,
  PARAMEDIC_REVIVE_INTERVAL_SEC,
} from '../../../../../src/game-app/game/config/npcConfig';
import type { VehicleCategory } from '../../../../../src/game-app/game/constants';
import type { NpcDriverAI } from '../../../../../src/game-app/game/npc/NpcTypes';
import { getEffectiveMaxSpeed, steerTowards } from '../../../../../src/game-app/game/npc/traffic/driving/TrafficSteering';
import { EmergencyDriving } from '../../../../../src/game-app/game/npc/traffic/emergency/EmergencyDriving';
import { createVehicleActor, type VehicleActor } from '../../../../../src/game-app/game/VehicleActor';
import { doorExitPoint, runBoarding } from '../../../../helpers/game/boarding';
import {
  addNpcVehicle,
  addPed,
  createDrivingHarness,
  type DrivingHarness,
  internals,
} from '../../../../helpers/world/trafficStubWorld';

/** テストから呼ぶ EmergencyDriving の内部メソッド */
interface EmergencyInternals {
  handleSpecialAiStates(v: VehicleActor, dt: number): boolean;
}

/** 現場（マップ中央付近） */
const SCENE = { x: 40, y: 40 };

/**
 * 同じ状態の車両を複製して steerTowards を当てた結果を返す（期待値の計算用）。
 * @param v 元の車両
 * @param angle 目標角
 * @param speed 速度
 * @param dt 経過時間
 * @returns 複製した車両
 */
function steeredTwin(v: VehicleActor, angle: number, speed: number, dt: number): VehicleActor {
  const twin = createVehicleActor(v.category, 'twin', undefined, v.x, v.y, v.angle);
  steerTowards(twin, angle, speed, dt);
  return twin;
}

describe('EmergencyDriving: 撤収中の緊急車両 (leaving_scene)', () => {
  let h: DrivingHarness;
  let d: EmergencyInternals;

  beforeEach(() => {
    h = createDrivingHarness();
    expect(internals<{ emergency: EmergencyDriving }>(h.driving).emergency).toBeInstanceOf(EmergencyDriving);
    d = internals<{ emergency: EmergencyDriving }>(h.driving).emergency;
  });

  /**
   * 撤収中の車両を置く。
   * @param x X
   * @param y Y
   * @param category 車種
   * @param ai aiDriver の上書き
   * @returns 車両
   */
  function leaving(x: number, y: number, category: VehicleCategory = 'firetruck', ai: Partial<NpcDriverAI> = {}) {
    const v = addNpcVehicle(h.world, 'em', category, x, y, 0, { state: 'leaving_scene', ...ai });
    v.sirenActive = true;
    v.braking = true;
    return v;
  }

  it('生存プレイヤーがいなければ即座に消える（倒れたプレイヤーは数えない）', () => {
    const v = leaving(SCENE.x, SCENE.y);
    h.world.addPlayer('dead', SCENE.x + 1, SCENE.y).alive = false;
    expect(d.handleSpecialAiStates(v, 0.1)).toBe(true);
    expect(h.world.vehicles.has('em')).toBe(false);
  });

  it('最寄りの生存プレイヤーから離れる向きへ走り、サイレンとブレーキを切る', () => {
    const v = leaving(SCENE.x, SCENE.y);
    h.world.addPlayer('near', SCENE.x + 6, SCENE.y + 8);
    h.world.addPlayer('far', SCENE.x, SCENE.y + 12);
    h.world.addPlayer('dead', SCENE.x - 1, SCENE.y).alive = false;
    // 離れる向きを最初から向いておき、別のプレイヤーを基準にすると向きが変わるようにする
    v.angle = Math.atan2(-8, -6);
    const dt = 0.5;
    const speed = getEffectiveMaxSpeed(v) * 0.85;
    const twin = steeredTwin(v, Math.atan2(-8, -6), speed, dt);
    expect(d.handleSpecialAiStates(v, dt)).toBe(true);
    expect(v.sirenActive).toBe(false);
    expect(v.angle).toBeCloseTo(twin.angle, 9);
    expect(v.vx).toBeCloseTo(twin.vx, 9);
    expect(v.vy).toBeCloseTo(twin.vy, 9);
    expect(h.avoidance.tryObstacleAvoidance).toHaveBeenCalledWith(v, dt, speed, null, false);
  });

  it('同じ距離のプレイヤーが 2 人いれば先に見つけた方を基準にする', () => {
    const v = leaving(SCENE.x, SCENE.y);
    h.world.addPlayer('east', SCENE.x + 10, SCENE.y);
    h.world.addPlayer('west', SCENE.x - 10, SCENE.y);
    const twin = steeredTwin(v, Math.PI, getEffectiveMaxSpeed(v) * 0.85, 0.5);
    d.handleSpecialAiStates(v, 0.5);
    expect(v.angle).toBeCloseTo(twin.angle, 9);
  });

  it('回避操舵をした場合はプレイヤーから離れる操舵をしない', () => {
    const v = leaving(SCENE.x, SCENE.y);
    h.world.addPlayer('p', SCENE.x + 10, SCENE.y);
    h.avoidance.tryObstacleAvoidance.mockReturnValue(true);
    d.handleSpecialAiStates(v, 0.5);
    expect(v.angle).toBe(0);
    expect(v.vx).toBe(0);
    expect(v.braking).toBe(false);
  });

  it('車線網があり攻撃的でなければ車線走行に任せる', () => {
    h.world.laneNetwork = {};
    h.laneDriver.drive.mockReturnValue(true);
    const v = leaving(SCENE.x, SCENE.y);
    h.world.addPlayer('p', SCENE.x + 10, SCENE.y);
    d.handleSpecialAiStates(v, 0.5);
    expect(h.laneDriver.drive).toHaveBeenCalledWith(v, getEffectiveMaxSpeed(v) * 0.85, 0.5);
    expect(h.avoidance.tryObstacleAvoidance).not.toHaveBeenCalled();
    expect(v.vx).toBe(0);
  });

  it('攻撃的な撤収車や車線網の無いマップでは車線走行を使わない', () => {
    h.laneDriver.drive.mockReturnValue(true);
    const v = leaving(SCENE.x, SCENE.y);
    h.world.addPlayer('p', SCENE.x + 10, SCENE.y);
    d.handleSpecialAiStates(v, 0.5);
    expect(h.laneDriver.drive).not.toHaveBeenCalled();
    expect(v.vx).not.toBe(0);

    h.world.laneNetwork = {};
    v.aiDriver!.aggression = true;
    v.vx = 0;
    d.handleSpecialAiStates(v, 0.5);
    expect(h.laneDriver.drive).not.toHaveBeenCalled();
    expect(v.vx).not.toBe(0);
  });

  it('撤収中の救急車は前方に人がいれば急制動で止まる（消防車は止まらない）', () => {
    h.avoidance.hasActorAhead.mockReturnValue(true);
    h.world.addPlayer('p', SCENE.x - 10, SCENE.y);
    const amb = leaving(SCENE.x, SCENE.y, 'ambulance');
    amb.vx = 10;
    d.handleSpecialAiStates(amb, 0.05);
    expect(amb.braking).toBe(true);
    expect(amb.vx).toBeCloseTo(5, 9);
    expect(h.avoidance.tryObstacleAvoidance).not.toHaveBeenCalled();

    h.world.vehicles.clear();
    const fire = leaving(SCENE.x, SCENE.y, 'firetruck');
    d.handleSpecialAiStates(fire, 0.05);
    expect(fire.braking).toBe(false);
    expect(fire.vx).toBeGreaterThan(0);
  });

  it('救急車でも前方に人がいなければ止まらない', () => {
    h.world.addPlayer('p', SCENE.x - 10, SCENE.y);
    const amb = leaving(SCENE.x, SCENE.y, 'ambulance');
    d.handleSpecialAiStates(amb, 0.05);
    expect(amb.braking).toBe(false);
    expect(amb.vx).toBeGreaterThan(0);
  });

  it(`最寄りプレイヤーから ${EMERGENCY_OFFSCREEN_DESPAWN_DIST}m を超えたら消え、ちょうどなら残る`, () => {
    h.world.addPlayer('p', SCENE.x - EMERGENCY_OFFSCREEN_DESPAWN_DIST, SCENE.y);
    h.world.outsideVisibilityAt = vi.fn(() => false);
    leaving(SCENE.x, SCENE.y);
    d.handleSpecialAiStates(h.world.vehicles.get('em')!, 0.1);
    expect(h.world.vehicles.has('em')).toBe(true);
    const v = h.world.vehicles.get('em')!;
    v.x = SCENE.x + 0.01;
    d.handleSpecialAiStates(v, 0.1);
    expect(h.world.vehicles.has('em')).toBe(false);
  });

  it.each([
    ['西端', 4, SCENE.y, 3.99, SCENE.y],
    ['北端', SCENE.x, 4, SCENE.x, 3.99],
    ['東端', 76, SCENE.y, 76.01, SCENE.y],
    ['南端', SCENE.x, 76, SCENE.x, 76.01],
  ])('マップの%sから 4m より内側では残り、外側に出たら消える', (_label, x, y, ox, oy) => {
    h.world.addPlayer('p', SCENE.x, SCENE.y);
    h.world.outsideVisibilityAt = vi.fn(() => false);
    const v = leaving(x, y);
    d.handleSpecialAiStates(v, 0.1);
    expect(h.world.vehicles.has('em')).toBe(true);
    v.x = ox;
    v.y = oy;
    d.handleSpecialAiStates(v, 0.1);
    expect(h.world.vehicles.has('em')).toBe(false);
  });

  it('撤収開始から 15 秒経って全プレイヤーの視界外にいれば消える', () => {
    h.world.addPlayer('p', SCENE.x + 10, SCENE.y);
    const v = leaving(SCENE.x, SCENE.y);
    d.handleSpecialAiStates(v, 7.5);
    expect(h.world.vehicles.has('em')).toBe(true);
    d.handleSpecialAiStates(v, 7.5);
    expect(h.world.vehicles.has('em')).toBe(false);
  });

  it('15 秒経っても誰かに見えていれば消えない', () => {
    h.world.addPlayer('p', SCENE.x + 10, SCENE.y);
    h.world.outsideVisibilityAt = vi.fn(() => false);
    const v = leaving(SCENE.x, SCENE.y);
    d.handleSpecialAiStates(v, 20);
    expect(h.world.vehicles.has('em')).toBe(true);
  });

  it('消えた車両が再び撤収するときは経過時間を 0 から数え直す', () => {
    h.world.addPlayer('p', SCENE.x, SCENE.y);
    const v = leaving(3, SCENE.y);
    d.handleSpecialAiStates(v, 7.5);
    expect(h.world.vehicles.has('em')).toBe(false);
    h.world.vehicles.set('em', v);
    v.x = SCENE.x + 5;
    d.handleSpecialAiStates(v, 7.5);
    expect(h.world.vehicles.has('em')).toBe(true);
  });
});

describe('EmergencyDriving: 緊急出動 (responding_emergency)', () => {
  let h: DrivingHarness;
  let d: EmergencyInternals;

  beforeEach(() => {
    h = createDrivingHarness();
    d = internals<{ emergency: EmergencyDriving }>(h.driving).emergency;
    h.world.addPlayer('p', 70, 70);
  });

  /**
   * 現場へ向かう緊急車両を現場から dist [m] 西に置く。
   * @param category 車種
   * @param dist 現場までの距離
   * @param ai aiDriver の上書き
   * @returns 車両
   */
  function responding(category: VehicleCategory, dist: number, ai: Partial<NpcDriverAI> = {}) {
    const v = addNpcVehicle(h.world, 'em', category, SCENE.x - dist, SCENE.y, 0, {
      state: 'responding_emergency',
      aggression: true,
      targetX: SCENE.x,
      targetY: SCENE.y,
      missionOrder: 'goto_area',
      ...ai,
    });
    v.sirenActive = true;
    return v;
  }

  /**
   * 指定車両から出た隊員を返す。
   * @param id 車両 ID
   * @returns 隊員
   */
  function crewOf(id: string) {
    return h.manager.pedestrians.filter((p) => p.sourceVehicleId === id);
  }

  it('目標座標が片方でも無ければ緊急出動として扱わない', () => {
    const a = responding('firetruck', 1, { targetY: undefined });
    expect(d.handleSpecialAiStates(a, 0.1)).toBe(false);
    a.aiDriver!.targetY = SCENE.y;
    a.aiDriver!.targetX = undefined;
    expect(d.handleSpecialAiStates(a, 0.1)).toBe(false);
    expect(crewOf('em')).toHaveLength(0);
  });

  it('消防車は現場 5.5m 未満で止まって消防士 2 名を降ろす', () => {
    const v = responding('firetruck', 5.4);
    v.vx = 10;
    v.vy = -5;
    expect(d.handleSpecialAiStates(v, 0.05)).toBe(true);
    expect(v.braking).toBe(true);
    expect(v.vx).toBeCloseTo(4, 9);
    expect(v.vy).toBeCloseTo(-2, 9);
    const crew = crewOf('em');
    expect(crew.map((p) => [p.role, p.state, p.timer])).toEqual([
      ['firefighter', 'firefighting', FIREFIGHTER_SCENE_STAY_SEC],
      ['firefighter', 'firefighting', FIREFIGHTER_SCENE_STAY_SEC],
    ]);
    expect(crew[0].targetX).toBeUndefined();
    expect(v.doorTimer).toBeGreaterThanOrEqual(0.4);
  });

  it.each([
    { label: '消防車は現場 5.5m ちょうどでは止まらない', category: 'firetruck', dist: 5.5, handled: false },
    { label: '救急車・消防車以外は現場に着いても隊員を降ろさない', category: 'police', dist: 1, handled: true },
  ] as const)('$label', ({ category, dist, handled }) => {
    const v = responding(category, dist);
    expect(d.handleSpecialAiStates(v, 0.05)).toBe(handled);
    expect(crewOf('em')).toHaveLength(0);
  });

  it(`救急車は ${AMBULANCE_STOP_DISTANCE}m 未満で救命士 2 名を現場へ向けて降ろす`, () => {
    const v = responding('ambulance', AMBULANCE_STOP_DISTANCE - 0.1);
    expect(d.handleSpecialAiStates(v, 0.05)).toBe(true);
    const crew = crewOf('em');
    expect(crew.map((p) => [p.role, p.state, p.timer, p.targetX, p.targetY])).toEqual([
      ['paramedic', 'reviving', PARAMEDIC_REVIVE_INTERVAL_SEC, SCENE.x, SCENE.y],
      ['paramedic', 'reviving', PARAMEDIC_REVIVE_INTERVAL_SEC, SCENE.x, SCENE.y],
    ]);
    expect(v.aiDriver?.crewDeployed).toBe(true);
  });

  it('展開後は隊員が残っている間は留まり、全員いなくなったら撤収へ移る', () => {
    const v = responding('firetruck', 1);
    d.handleSpecialAiStates(v, 0.05);
    const crew = crewOf('em');
    expect(d.handleSpecialAiStates(v, 0.05)).toBe(true);
    expect(crewOf('em')).toHaveLength(2);
    expect(v.aiDriver?.state).toBe('responding_emergency');
    crew[0].alive = false;
    d.handleSpecialAiStates(v, 0.05);
    expect(v.aiDriver?.state).toBe('responding_emergency');
    crew[1].alive = false;
    d.handleSpecialAiStates(v, 0.05);
    expect(v.aiDriver?.state).toBe('leaving_scene');
    expect(v.aiDriver?.aggression).toBe(false);
    expect(v.aiDriver?.missionOrder).toBeNull();
    expect(v.sirenActive).toBe(false);
    expect(v.braking).toBe(false);
  });

  it('他の車両の隊員や隊員以外の歩行者は自分の隊員として数えない', () => {
    const v = responding('ambulance', 1, { crewDeployed: true });
    addPed(h.manager, 'other', SCENE.x, SCENE.y, 'paramedic').sourceVehicleId = 'someone_else';
    addPed(h.manager, 'civ', SCENE.x, SCENE.y, 'civilian').sourceVehicleId = 'em';
    d.handleSpecialAiStates(v, 0.05);
    expect(v.aiDriver?.state).toBe('leaving_scene');
  });

  it.each(['paramedic', 'firefighter'] as const)('自分の車両の %s を隊員として数える', (role) => {
    const v = responding('ambulance', 1, { crewDeployed: true });
    addPed(h.manager, 'crew', SCENE.x, SCENE.y, role).sourceVehicleId = 'em';
    d.handleSpecialAiStates(v, 0.05);
    expect(v.aiDriver?.state).toBe('responding_emergency');
  });

  it('撤収へ移ると撤収の経過時間を 0 から数える', () => {
    const v = responding('firetruck', 1, { crewDeployed: true });
    v.aiDriver!.state = 'leaving_scene';
    d.handleSpecialAiStates(v, 7.5);
    v.aiDriver!.state = 'responding_emergency';
    d.handleSpecialAiStates(v, 0.01);
    expect(v.aiDriver?.state).toBe('leaving_scene');
    d.handleSpecialAiStates(v, 7.5);
    expect(h.world.vehicles.has('em')).toBe(true);
  });

  it.each(['ambulance', 'firetruck'] as const)('%s は 25 秒経っても着けなければ、24m 以内なら展開する', (category) => {
    const v = responding(category, 24);
    expect(d.handleSpecialAiStates(v, 12.5)).toBe(false);
    expect(crewOf('em')).toHaveLength(0);
    expect(d.handleSpecialAiStates(v, 12.5)).toBe(true);
    expect(crewOf('em')).toHaveLength(2);
  });

  it.each(['ambulance', 'firetruck'] as const)('%s は 25 秒経っても 24m より遠ければ撤収する', (category) => {
    const v = responding(category, 24.1);
    v.aiDriver!.missionOrder = 'goto_area';
    expect(d.handleSpecialAiStates(v, 25)).toBe(true);
    expect(crewOf('em')).toHaveLength(0);
    expect(v.aiDriver).toMatchObject({ state: 'leaving_scene', aggression: false, missionOrder: null });
    expect(v.sirenActive).toBe(false);
  });

  it('展開した救急車が再出動するときは出動時間を 0 から数える', () => {
    const amb = responding('ambulance', 30);
    d.handleSpecialAiStates(amb, 20);
    amb.x = SCENE.x;
    d.handleSpecialAiStates(amb, 0.01);
    expect(crewOf('em')).toHaveLength(2);
    h.manager.pedestrians.length = 0;
    amb.aiDriver!.crewDeployed = false;
    amb.x = SCENE.x - 30;
    d.handleSpecialAiStates(amb, 10);
    expect(crewOf('em')).toHaveLength(0);
    expect(amb.aiDriver?.state).toBe('responding_emergency');
  });

  it('撤収へ移った救急車が再出動するときも出動時間を 0 から数える', () => {
    const amb = responding('ambulance', 30);
    d.handleSpecialAiStates(amb, 20);
    amb.aiDriver!.crewDeployed = true;
    d.handleSpecialAiStates(amb, 0.01);
    expect(amb.aiDriver?.state).toBe('leaving_scene');
    amb.aiDriver!.state = 'responding_emergency';
    amb.aiDriver!.crewDeployed = false;
    d.handleSpecialAiStates(amb, 10);
    expect(crewOf('em')).toHaveLength(0);
    expect(amb.aiDriver?.state).toBe('responding_emergency');
  });
});

describe('EmergencyDriving: 救急車の現場接近 (減速・展開)', () => {
  let h: DrivingHarness;
  let d: EmergencyInternals;
  const SLOW = AMBULANCE_APPROACH_SLOW_DISTANCE;

  beforeEach(() => {
    h = createDrivingHarness();
    d = internals<{ emergency: EmergencyDriving }>(h.driving).emergency;
    h.world.addPlayer('p', 70, 70);
  });

  /**
   * 現場の真北 dist [m] に救急車を置く（現場は南）。
   * @param dist 現場までの距離
   * @param ai aiDriver の上書き
   * @returns 救急車
   */
  function ambulance(dist: number, ai: Partial<NpcDriverAI> = {}) {
    return addNpcVehicle(h.world, 'amb', 'ambulance', SCENE.x, SCENE.y - dist, 0, {
      state: 'responding_emergency',
      aggression: true,
      targetX: SCENE.x,
      targetY: SCENE.y,
      ...ai,
    });
  }

  it('減速範囲 + 3.5m ちょうど以遠では接近処理をしない', () => {
    const v = ambulance(SLOW + 3.5);
    expect(d.handleSpecialAiStates(v, 0.1)).toBe(false);
    expect(v.aiDriver?.emergencyApproachTimer).toBeUndefined();
  });

  it('減速範囲 + 3.5m 未満では接近時間を数えるが、減速範囲外なら徐行しない', () => {
    const v = ambulance(SLOW + 3.4);
    expect(d.handleSpecialAiStates(v, 0.1)).toBe(false);
    expect(v.aiDriver?.emergencyApproachTimer).toBeCloseTo(0.1, 9);
    expect(h.avoidance.isPathBlocked).toHaveBeenCalledWith(v, Math.PI / 2, 3.6, null);
    expect(v.vx).toBe(0);
  });

  it('接近を始めた救急車は範囲外へ出ても接近時間を数え、1.8 秒で展開する', () => {
    const v = ambulance(SLOW + 10, { emergencyApproachTimer: 1.7 });
    expect(d.handleSpecialAiStates(v, 0.1)).toBe(true);
    expect(h.manager.pedestrians).toHaveLength(2);
  });

  it('減速範囲内では残り距離に応じて徐行する', () => {
    const v = ambulance(SLOW - 1);
    const slow = Math.max(2, Math.min(8, (SLOW - 1 - AMBULANCE_STOP_DISTANCE) * 1.5 + 2));
    const twin = steeredTwin(v, Math.PI / 2, slow, 0.05);
    expect(d.handleSpecialAiStates(v, 0.05)).toBe(true);
    expect(Math.hypot(v.vx, v.vy)).toBeCloseTo(slow, 9);
    expect(v.angle).toBeCloseTo(twin.angle, 9);
    expect(v.braking).toBe(true);
    expect(h.manager.pedestrians).toHaveLength(0);
  });

  it('停止距離の直前では 2m/s 強まで落とす', () => {
    const near = ambulance(AMBULANCE_STOP_DISTANCE + 0.1);
    d.handleSpecialAiStates(near, 0.05);
    expect(Math.hypot(near.vx, near.vy)).toBeCloseTo(Math.max(2, 0.1 * 1.5 + 2), 9);
  });

  it('減速範囲ちょうどの距離では徐行せず、塞がれていても展開しない', () => {
    h.avoidance.isPathBlocked.mockReturnValue({ blocked: true });
    const v = ambulance(SLOW);
    expect(d.handleSpecialAiStates(v, 0.05)).toBe(false);
    expect(v.braking).toBe(false);
    expect(h.manager.pedestrians).toHaveLength(0);
  });

  it('減速範囲内で現場への進路が塞がれていればその場で展開する', () => {
    h.avoidance.isPathBlocked.mockReturnValue({ blocked: true });
    const v = ambulance(SLOW - 0.1);
    expect(d.handleSpecialAiStates(v, 0.05)).toBe(true);
    expect(h.manager.pedestrians).toHaveLength(2);
  });
});

describe('EmergencyDriving: 隊員の展開位置', () => {
  let h: DrivingHarness;
  let d: EmergencyInternals;

  beforeEach(() => {
    h = createDrivingHarness();
    d = internals<{ emergency: EmergencyDriving }>(h.driving).emergency;
    h.world.addPlayer('p', 70, 70);
  });

  /**
   * 現場の上に、向き 0.3rad の消防車を置く。
   * @returns 消防車
   */
  function truck(): VehicleActor {
    const v = addNpcVehicle(h.world, 'ft', 'firetruck', SCENE.x, SCENE.y, 0.3, {
      state: 'responding_emergency',
      targetX: SCENE.x,
      targetY: SCENE.y,
    });
    v.z = 2;
    return v;
  }

  /**
   * 候補点（角度オフセット順・半径 2m → 3m）を返す。
   * @param v 車両
   * @param p 優先する角度オフセット
   * @returns 候補点の列
   */
  function candidates(v: VehicleActor, p: number): Array<[number, number]> {
    const offsets = [p, -p, Math.PI, 0, p * 0.5, -p * 0.5, Math.PI - p * 0.5, Math.PI + p * 0.5];
    const out: Array<[number, number]> = [];
    for (const r of [2, 3]) {
      for (const off of offsets) out.push([v.x + Math.cos(v.angle + off) * r, v.y + Math.sin(v.angle + off) * r]);
    }
    return out;
  }

  it('空いていれば左右 2m の位置を調べ、左右の扉から 1 名ずつ降ろす', () => {
    const v = truck();
    d.handleSpecialAiStates(v, 0.05);
    const crew = h.manager.pedestrians;
    const a = candidates(v, Math.PI / 2)[0];
    const b = candidates(v, -Math.PI / 2)[0];
    expect(h.world.isPointBlocked).toHaveBeenCalledWith(a[0], a[1], 0.45, 2);
    expect(h.world.isPointBlocked).toHaveBeenCalledWith(b[0], b[1], 0.45, 2);
    for (const [i, side] of ([1, -1] as const).entries()) {
      runBoarding(h.world.asWorld(), crew[i]);
      const stand = doorExitPoint(v, side);
      expect(crew[i].x).toBeCloseTo(stand.x, 9);
      expect(crew[i].y).toBeCloseTo(stand.y, 9);
    }
  });

  it('周囲が全て塞がれていれば 16 候補を順に調べ、最後は優先側 2m に降ろす', () => {
    h.world.blockedAt = vi.fn(() => true);
    const v = truck();
    d.handleSpecialAiStates(v, 0.05);
    const probes = h.world.isPointBlocked.mock.calls.filter((c) => c[2] === 0.45).map((c) => [c[0], c[1]]);
    const expected = [...candidates(v, Math.PI / 2), ...candidates(v, -Math.PI / 2)];
    expect(probes).toHaveLength(expected.length);
    probes.forEach((p, i) => {
      expect(p[0]).toBeCloseTo(expected[i][0], 9);
      expect(p[1]).toBeCloseTo(expected[i][1], 9);
    });
    const crew = h.manager.pedestrians;
    expect(crew[0].x).toBeCloseTo(expected[0][0], 9);
    expect(crew[0].y).toBeCloseTo(expected[0][1], 9);
    expect(crew[1].x).toBeCloseTo(expected[16][0], 9);
    expect(crew[1].y).toBeCloseTo(expected[16][1], 9);
  });

  it('最初の空き候補へ降ろす（半径 3m の候補まで探す）', () => {
    const v = truck();
    const all = candidates(v, Math.PI / 2);
    const free = all[13];
    h.world.blockedAt = vi.fn((x, y) => Math.hypot(x - free[0], y - free[1]) > 1e-6);
    d.handleSpecialAiStates(v, 0.05);
    expect(h.manager.pedestrians[0].x).toBeCloseTo(free[0], 9);
    expect(h.manager.pedestrians[0].y).toBeCloseTo(free[1], 9);
  });
});
