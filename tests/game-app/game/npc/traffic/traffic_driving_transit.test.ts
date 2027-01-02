import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TransitService } from '../../../../../src/game-app/game/npc/traffic/driving/TransitService';
import type { TransitVehicle, VehicleActor } from '../../../../../src/game-app/game/VehicleActor';
import type { NpcPedestrian } from '../../../../../src/game-app/game/WorldTypes';
import { seatPassengers } from '../../../../helpers/world/occupants';
import { addNpcVehicle, addPed, createDrivingHarness, type DrivingHarness } from '../../../../helpers/world/trafficStubWorld';

/** テストで使う乗降停車の入口 */
interface TransitInternals {
  updateNpcTransitServiceStop(v: VehicleActor, dt: number): boolean;
}

/** バス停の中心 */
const STOP = { x: 40, y: 40 };
/** バス停の半径 */
const STOP_R = 2;

/**
 * バス停と教会を置いた交通ハーネスを作る。
 * @returns ハーネス
 */
function harnessWithStop(): DrivingHarness {
  const h = createDrivingHarness();
  h.world.map.facilityZones.push({ kind: 'church', x: 400, y: 400, radius: 5 });
  h.world.map.facilityZones.push({ kind: 'bus_stop', x: STOP.x, y: STOP.y, radius: STOP_R });
  return h;
}

/**
 * 旅客運送車両として扱う。
 * @param v 車両
 * @returns TransitVehicle
 */
function transit(v: VehicleActor): TransitVehicle {
  return v as TransitVehicle;
}

/**
 * 乗客として車両へ乗り込んでいる最中か
 * @param p 歩行者
 * @returns 乗り込み中なら true
 */
function isBoarding(p: NpcPedestrian): boolean {
  return p.boarding?.kind === 'enter' && p.boarding.asPassenger;
}

describe('TrafficDriving: NPC バス・タクシーの乗降停車', () => {
  let h: DrivingHarness;
  let stop: TransitInternals;

  beforeEach(() => {
    h = harnessWithStop();
    stop = new TransitService(h.world.asWorld(), h.manager.asManager());
  });

  it('バスは初回 2 秒のクールダウン後、バス停の上で停車を始める', () => {
    const bus = addNpcVehicle(h.world, 'b1', 'bus', STOP.x, STOP.y);
    expect(stop.updateNpcTransitServiceStop(bus, 0.1)).toBe(false);
    expect(stop.updateNpcTransitServiceStop(bus, 1.5)).toBe(false);
    expect(stop.updateNpcTransitServiceStop(bus, 0.5)).toBe(true);
    expect(bus.aiDriver?.boardingDoorTimer).toBe(3.0);
    expect(bus.braking).toBe(true);
    expect(bus.throttleActive).toBe(false);
  });

  it('バス停車後は 14 秒間再停車しない', () => {
    const bus = addNpcVehicle(h.world, 'b1', 'bus', STOP.x, STOP.y);
    stop.updateNpcTransitServiceStop(bus, 0);
    expect(stop.updateNpcTransitServiceStop(bus, 2)).toBe(true);
    expect(stop.updateNpcTransitServiceStop(bus, 13.5)).toBe(false);
    expect(stop.updateNpcTransitServiceStop(bus, 0.5)).toBe(true);
  });

  it('タクシーは 16 秒ごとに停車する', () => {
    const taxi = addNpcVehicle(h.world, 't1', 'taxi', 0, 0);
    expect(stop.updateNpcTransitServiceStop(taxi, 0)).toBe(false);
    expect(stop.updateNpcTransitServiceStop(taxi, 15.5)).toBe(false);
    expect(stop.updateNpcTransitServiceStop(taxi, 0.5)).toBe(true);
    expect(taxi.aiDriver?.boardingDoorTimer).toBe(2.2);
    expect(stop.updateNpcTransitServiceStop(taxi, 15.5)).toBe(false);
    expect(stop.updateNpcTransitServiceStop(taxi, 0.5)).toBe(true);
  });

  it('バス・タクシー以外の車両はバス停にいても停車しない', () => {
    const sedan = addNpcVehicle(h.world, 's1', 'taxi', STOP.x, STOP.y);
    for (let i = 0; i < 3; i++) {
      expect(stop.updateNpcTransitServiceStop(sedan, 5)).toBe(false);
    }
  });

  it('バス停から半径 + 4m ちょうどなら停車し、それより外では停車しない', () => {
    const bus = addNpcVehicle(h.world, 'b1', 'bus', STOP.x + STOP_R + 4, STOP.y);
    stop.updateNpcTransitServiceStop(bus, 0);
    expect(stop.updateNpcTransitServiceStop(bus, 2)).toBe(true);
    const far = addNpcVehicle(h.world, 'b2', 'bus', STOP.x, STOP.y - (STOP_R + 4.01));
    stop.updateNpcTransitServiceStop(far, 0);
    expect(stop.updateNpcTransitServiceStop(far, 2)).toBe(false);
    // バス停以外の施設（教会）の上では停車しない
    const atChurch = addNpcVehicle(h.world, 'b3', 'bus', 400, 400);
    stop.updateNpcTransitServiceStop(atChurch, 0);
    expect(stop.updateNpcTransitServiceStop(atChurch, 2)).toBe(false);
    // 塞がれていても、停車できなかったクールダウンは 0 のまま次のフレームで再判定する
    far.y = STOP.y;
    expect(stop.updateNpcTransitServiceStop(far, 0.01)).toBe(true);
  });

  it('バス停では乗客の半数（切り上げ）が降り、近くの市民が最大 3 人乗る', () => {
    const bus = transit(addNpcVehicle(h.world, 'b1', 'bus', STOP.x, STOP.y));
    const riders = seatPassengers(bus, 5);
    const near = [0, 1, 2, 3].map((i) => addPed(h.manager, `c${i}`, STOP.x + 1 + i * 0.5, STOP.y));
    stop.updateNpcTransitServiceStop(bus, 0);
    stop.updateNpcTransitServiceStop(bus, 2);
    // 降りるのは先に乗った本人。乗る市民は、席に着くまで人数に数えない
    expect(bus.passengers).toEqual(riders.slice(3));
    expect(h.manager.pedestrians.slice(4)).toEqual(riders.slice(0, 3));
    for (const p of riders.slice(0, 3)) expect(p).toMatchObject({ vehicleId: null, noTaxiBoarding: true });
    expect(near.map(isBoarding)).toEqual([true, true, true, false]);
    // 0.3 秒ずつ間をあけて順に乗り込み始める
    for (const [i, p] of near.slice(0, 3).entries()) expect(p.boarding?.time).toBeCloseTo(-0.3 * i, 9);
  });

  it('扉の前に立てない場所では、動作を付けずにその場で乗せる', () => {
    const bus = transit(addNpcVehicle(h.world, 'b1', 'bus', STOP.x, STOP.y));
    const ped = addPed(h.manager, 'p', STOP.x + 1, STOP.y);
    h.world.blockedAt = vi.fn(() => true);
    h.driving.updateSpecialVehicleFeatures();
    expect(bus.passengers).toEqual([ped]);
    expect(ped).toMatchObject({ alive: true, vehicleId: bus.id });
    expect(h.manager.pedestrians).not.toContain(ped);
  });

  it('乗る市民がいなければ乗客を 2 人補充する（定員 12 まで）', () => {
    const bus = transit(addNpcVehicle(h.world, 'b1', 'bus', STOP.x, STOP.y));
    seatPassengers(bus, 5);
    stop.updateNpcTransitServiceStop(bus, 0);
    stop.updateNpcTransitServiceStop(bus, 2);
    expect(bus.passengersCount).toBe(4);

    const empty = transit(addNpcVehicle(h.world, 'b2', 'bus', STOP.x, STOP.y));
    stop.updateNpcTransitServiceStop(empty, 0);
    stop.updateNpcTransitServiceStop(empty, 2);
    expect(empty.passengersCount).toBe(2);

    const one = transit(addNpcVehicle(h.world, 'b3', 'bus', STOP.x, STOP.y));
    seatPassengers(one, 1);
    stop.updateNpcTransitServiceStop(one, 0);
    stop.updateNpcTransitServiceStop(one, 2);
    expect(one.passengersCount).toBe(2);
  });

  it('乗車できるのは 6.5m 未満の生存・非ダウンの一般市民だけ', () => {
    const bus = transit(addNpcVehicle(h.world, 'b1', 'bus', STOP.x, STOP.y));
    const edge = addPed(h.manager, 'edge', STOP.x + 6.5, STOP.y);
    const cop = addPed(h.manager, 'cop', STOP.x + 1, STOP.y, 'cop');
    const downed = addPed(h.manager, 'downed', STOP.x + 1, STOP.y);
    downed.downed = true;
    const dead = addPed(h.manager, 'dead', STOP.x + 1, STOP.y);
    dead.alive = false;
    const ok = addPed(h.manager, 'ok', STOP.x, STOP.y - 6.4);
    stop.updateNpcTransitServiceStop(bus, 0);
    stop.updateNpcTransitServiceStop(bus, 2);
    expect(bus.passengersCount).toBe(0);
    expect(isBoarding(ok)).toBe(true);
    expect([edge, cop, downed, dead].map(isBoarding)).toEqual([false, false, false, false]);
  });

  it('空車のタクシーは近くの市民を 1 人乗せ、乗車中なら降ろす', () => {
    const taxi = transit(addNpcVehicle(h.world, 't1', 'taxi', 0, 0));
    const a = addPed(h.manager, 'a', 1, 0);
    const b = addPed(h.manager, 'b', 2, 0);
    stop.updateNpcTransitServiceStop(taxi, 0);
    stop.updateNpcTransitServiceStop(taxi, 16);
    expect([a, b].map(isBoarding)).toEqual([true, false]);
    // 乗り込んでいる途中の人も席を取っているので、2 人目は乗らない
    stop.updateNpcTransitServiceStop(taxi, 16);
    expect(taxi.passengersCount).toBe(0);
    expect(isBoarding(b)).toBe(false);

    a.boarding = null;
    const [rider] = seatPassengers(taxi, 1);
    stop.updateNpcTransitServiceStop(taxi, 16);
    expect(taxi.passengersCount).toBe(0);
    expect(h.manager.pedestrians).toContain(rider);
    expect(isBoarding(b)).toBe(false);
  });

  it('近くに市民がいなくても空車タクシーは乗客 1 人で走り出す', () => {
    const taxi = transit(addNpcVehicle(h.world, 't1', 'taxi', 0, 0));
    stop.updateNpcTransitServiceStop(taxi, 0);
    stop.updateNpcTransitServiceStop(taxi, 16);
    expect(taxi.passengersCount).toBe(1);
  });

  it('停車は速度を急制動で落とす', () => {
    const taxi = addNpcVehicle(h.world, 't1', 'taxi', 0, 0);
    stop.updateNpcTransitServiceStop(taxi, 0);
    taxi.vx = 10;
    taxi.vy = -10;
    stop.updateNpcTransitServiceStop(taxi, 16);
    // applyBrakingStop は 1 - 10 * dt 倍（dt=16 なら 0）
    expect(taxi.vx).toBe(0);
    expect(taxi.vy).toBe(0);
  });
});

describe('TrafficDriving: 特殊車両ギミック (updateSpecialVehicleFeatures)', () => {
  let h: DrivingHarness;

  beforeEach(() => {
    h = harnessWithStop();
  });

  it('TV バンのアンテナは教会の方向を向き、他の車種は向けない', () => {
    const van = addNpcVehicle(h.world, 'tv', 'tv_van', 100, 300);
    const sedan = addNpcVehicle(h.world, 's', 'taxi', 100, 300);
    h.driving.updateSpecialVehicleFeatures();
    expect(van.antennaAngle).toBeCloseTo(Math.atan2(400 - 300, 400 - 100), 9);
    expect(sedan.antennaAngle).toBeUndefined();
  });

  it('教会の無いマップでは TV バンのアンテナを変えない', () => {
    h.world.map.facilityZones.splice(0, 1);
    const van = addNpcVehicle(h.world, 'tv', 'tv_van', 100, 300);
    h.driving.updateSpecialVehicleFeatures();
    expect(van.antennaAngle).toBeUndefined();
  });

  it('バス停の半径内で 2.5m/s 未満のバスは 6m 未満の市民を乗せる', () => {
    const bus = transit(addNpcVehicle(h.world, 'b1', 'bus', STOP.x + STOP_R, STOP.y));
    bus.vx = 2.4;
    const ped = addPed(h.manager, 'p', STOP.x + STOP_R + 5.9, STOP.y);
    h.driving.updateSpecialVehicleFeatures();
    expect(isBoarding(ped)).toBe(true);
  });

  it('満員のバスには乗せない（運転者を除いて 12 人まで。乗り込み中の人も数える）', () => {
    const bus = transit(addNpcVehicle(h.world, 'b1', 'bus', STOP.x, STOP.y));
    seatPassengers(bus, 11);
    const peds = ['a', 'b'].map((id) => addPed(h.manager, id, STOP.x + 1, STOP.y));
    h.driving.updateSpecialVehicleFeatures();
    h.driving.updateSpecialVehicleFeatures();
    expect(peds.map(isBoarding)).toEqual([true, false]);
  });

  it('プレイヤーが運転するバスは、ミッション側が扱うので乗せない', () => {
    const bus = transit(addNpcVehicle(h.world, 'b1', 'bus', STOP.x, STOP.y));
    bus.isNpc = false;
    const ped = addPed(h.manager, 'p', STOP.x + 1, STOP.y);
    h.driving.updateSpecialVehicleFeatures();
    expect(isBoarding(ped)).toBe(false);
  });

  it('速度 2.5m/s ちょうど・バス停の外・爆発済みのバスは乗せない', () => {
    const fast = transit(addNpcVehicle(h.world, 'b1', 'bus', STOP.x, STOP.y));
    fast.vx = 2.5;
    const outside = transit(addNpcVehicle(h.world, 'b2', 'bus', STOP.x, STOP.y + STOP_R + 0.01));
    const exploded = transit(addNpcVehicle(h.world, 'b3', 'bus', STOP.x, STOP.y));
    exploded.exploded = true;
    const ped = addPed(h.manager, 'p', STOP.x + 1, STOP.y + 1);
    h.driving.updateSpecialVehicleFeatures();
    expect([fast.passengersCount, outside.passengersCount, exploded.passengersCount]).toEqual([0, 0, 0]);
    expect(ped.alive).toBe(true);
  });

  it('バス停ではない施設の上ではバスは乗せない', () => {
    const bus = transit(addNpcVehicle(h.world, 'b1', 'bus', 400, 400));
    addPed(h.manager, 'p', 401, 400);
    h.driving.updateSpecialVehicleFeatures();
    expect(bus.passengersCount).toBe(0);
  });

  it.each([
    { label: '6m ちょうど離れた市民はバスに乗らない', category: 'bus', dx: 6 },
    { label: 'バス停で止まっている NPC タクシーはバス停の市民を乗せない', category: 'taxi', dx: 1 },
  ] as const)('$label', ({ category, dx }) => {
    const v = transit(addNpcVehicle(h.world, 'b1', category, STOP.x, STOP.y));
    const ped = addPed(h.manager, 'p', STOP.x + dx, STOP.y);
    h.driving.updateSpecialVehicleFeatures();
    expect(v.passengersCount).toBe(0);
    expect(ped.alive).toBe(true);
  });

  it('プレイヤーのタクシーは、ミッション以外では市民を乗せない（game_rules_and_master_data §4.5）', () => {
    const taxi = transit(addNpcVehicle(h.world, 'pt', 'taxi', 10, 10, 0, null));
    taxi.isNpc = false;
    taxi.driverId = 'p1';
    const ped = addPed(h.manager, 'p', 11, 10);
    h.driving.updateSpecialVehicleFeatures();
    expect(isBoarding(ped)).toBe(false);
    expect(h.world.rules.addActionPoints).not.toHaveBeenCalled();
  });
});
