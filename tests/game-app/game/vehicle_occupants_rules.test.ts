import { describe, expect, it } from 'vitest';
import { NpcPedestrianActor } from '../../../src/game-app/game/CharacterActor';
import { createVehicleActor } from '../../../src/game-app/game/VehicleActor';
import {
  createOccupant,
  passengerCapacityOf,
  passengerRoomOf,
  pedRoleOfDriver,
  placeOutside,
  removePedestrian,
  seatNpcDriver,
  seatPassenger,
  takePassengers,
} from '../../../src/game-app/game/VehicleOccupants';
import { seatPassengers } from '../../helpers/world/occupants';

/**
 * 歩行者を作る
 * @param id ID
 * @returns 歩行者
 */
function pedestrian(id: string): NpcPedestrianActor {
  return new NpcPedestrianActor({ id, numericId: 1, role: 'civilian', x: 1, y: 2 });
}

/** 車外での行動の途中にある状態 */
const BUSY_OUTSIDE = {
  boarding: { kind: 'enter', asPassenger: true, vehicleId: 'b' } as NpcPedestrianActor['boarding'],
  state: 'flee',
  downed: true,
  timer: 3,
  vx: 1,
  vy: 2,
  vz: 3,
  targetId: 'p1',
  sourceVehicleId: 'old',
  missionOwnerId: 'p1',
  crossingAngle: 1,
  crowdSignalId: 's',
  crowdCrossing: {},
  crowdRetired: true,
};

/** 席に着いた後の状態 */
const SETTLED = {
  vehicleId: 'b',
  boarding: null,
  state: 'walk',
  downed: false,
  timer: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  targetId: null,
  sourceVehicleId: null,
  missionOwnerId: null,
  crossingAngle: null,
  crowdSignalId: null,
  crowdCrossing: null,
  crowdRetired: undefined,
};

describe('運転者の役割と車外での役割', () => {
  it.each([
    ['hansya', 'hansya_member'],
    ['police', 'cop'],
    ['swat', 'swat_trooper'],
    ['agent', 'agent'],
    ['military', 'soldier'],
    ['paramedic', 'paramedic'],
    ['firefighter', 'firefighter'],
    ['civilian', 'civilian'],
    ['car_thief', 'car_thief'],
    [undefined, 'civilian'],
    ['unknown' as never, 'civilian'],
  ] as const)('%s の運転者は、車外では %s になる', (driver, ped) => {
    expect(pedRoleOfDriver(driver)).toBe(ped);
  });
});

describe('席の数え方', () => {
  it('運転席の無いトレーラーの定員は 0 人', () => {
    expect(passengerCapacityOf(createVehicleActor('truck_trailer', 't', undefined, 0, 0, 0))).toBe(0);
  });

  it('席を取っているのは、この車両へ乗客として乗り込んでいる人だけ', () => {
    const bus = createVehicleActor('bus', 'b', undefined, 0, 0, 0);
    const states = [
      { kind: 'exit', asPassenger: true, vehicleId: 'b' },
      { kind: 'enter', asPassenger: false, vehicleId: 'b' },
      { kind: 'enter', asPassenger: true, vehicleId: 'other' },
      null,
    ];
    const peds = states.map((boarding, i) => {
      const ped = pedestrian(`ped_${i}`);
      ped.boarding = boarding as NpcPedestrianActor['boarding'];
      return ped;
    });
    expect(passengerRoomOf(bus, peds)).toBe(12);
  });

  it('上限より多く乗っていても、空席は 0 を下回らない', () => {
    const bus = createVehicleActor('bus', 'b', undefined, 0, 0, 0);
    seatPassengers(bus, 5);
    expect(passengerRoomOf(bus, [], 3)).toBe(0);
  });
});

describe('席に着く・席から外す', () => {
  it('運転者も乗客も、席に着くと車外での行動の状態を片付ける', () => {
    const bus = createVehicleActor('bus', 'b', undefined, 0, 0, 0);
    const driver = Object.assign(pedestrian('d'), BUSY_OUTSIDE);
    const rider = Object.assign(pedestrian('r'), BUSY_OUTSIDE);
    seatNpcDriver(bus, driver);
    expect(bus.npcDriver).toBe(driver);
    expect(seatPassenger(bus, rider)).toBe(true);
    expect(bus.passengers).toEqual([rider]);
    for (const ped of [driver, rider]) expect(ped).toMatchObject(SETTLED);
  });

  it('条件に合う乗客だけを、先に乗った順に指定の人数まで外す', () => {
    const bus = createVehicleActor('bus', 'b', undefined, 0, 0, 0);
    const [a, b, c, d] = seatPassengers(bus, 4);
    expect(takePassengers(bus, 2, (ped) => ped !== a)).toEqual([b, c]);
    expect(bus.passengers).toEqual([a, d]);
    expect(takePassengers(bus, 0)).toEqual([]);
    expect(takePassengers(bus)).toEqual([a, d]);
    expect(bus.passengers).toEqual([]);
  });

  it('一覧から本人だけを外し、一覧にいない人では何も変えない', () => {
    const [a, b, c] = ['a', 'b', 'c'].map(pedestrian);
    const list = [a, b];
    removePedestrian(list, c);
    expect(list).toEqual([a, b]);
    removePedestrian(list, a);
    expect(list).toEqual([b]);
  });

  it('車外に立たせると、車両から離れて指定の位置と向きになる', () => {
    const ped = pedestrian('a');
    ped.vehicleId = 'b';
    placeOutside(ped, { x: 3, y: 4, z: 5, angle: 6 });
    expect(ped).toMatchObject({ vehicleId: null, x: 3, y: 4, z: 5, angle: 6 });
  });
});

describe('初めから乗っている人', () => {
  it('車両の位置・向き・組織を引き継ぎ、連番から ID と番号を決める', () => {
    const car = createVehicleActor('compact', 'c', undefined, 10, 20, 0.5);
    car.z = 3;
    car.hansyaId = 'red' as typeof car.hansyaId;
    const driver = createOccupant(car, 29001, 'driver', 'hansya_member');
    expect(driver).toMatchObject({
      id: 'driver_c_29001',
      numericId: 30001,
      role: 'hansya_member',
      x: 10,
      y: 20,
      z: 3,
      angle: 0.5,
      weaponId: 'pistol',
      hansyaId: 'red',
    });
    expect(createOccupant(car, 2, 'passenger')).toMatchObject({
      id: 'passenger_c_2',
      numericId: 30002,
      role: 'civilian',
      weaponId: 'fist',
    });
  });
});
