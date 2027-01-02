import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NpcPedestrianActor } from '../../../../../src/game-app/game/CharacterActor';
import type { NpcPedRole } from '../../../../../src/game-app/game/npc/NpcTypes';
import { deployCrewMember, letPassengerOut } from '../../../../../src/game-app/game/npc/OccupantExit';
import type { BoardingWorld } from '../../../../../src/game-app/game/systems/vehicle/VehicleBoarding';
import { createVehicleActor, type VehicleActor } from '../../../../../src/game-app/game/VehicleActor';
import { seatPassenger } from '../../../../../src/game-app/game/VehicleOccupants';

/**
 * 歩行者を作る
 * @param id ID
 * @param role 役割
 * @returns 歩行者
 */
function pedestrian(id: string, role: NpcPedRole = 'civilian'): NpcPedestrianActor {
  return new NpcPedestrianActor({ id, numericId: 1, role, x: 1, y: 2 });
}

describe('車両に乗っていた人を車外へ出す', () => {
  let car: VehicleActor;
  let world: BoardingWorld;
  let isBlocked: boolean;
  let pedestrians: NpcPedestrianActor[];

  beforeEach(() => {
    // 東を向いた車（右が南、左が北）
    car = createVehicleActor('compact', 'car', undefined, 50, 40, 0);
    car.z = 3;
    isBlocked = false;
    pedestrians = [];
    world = {
      vehicles: new Map([[car.id, car]]),
      isPointBlocked: vi.fn(() => isBlocked),
      getGroundElevationAt: vi.fn((_x: number, y: number, z: number) => y / 10 + z),
    } as unknown as BoardingWorld;
  });

  describe('乗客を降ろす', () => {
    it('歩行者の一覧へ戻し、急いで降りる動作を左の扉で始める', () => {
      const ped = pedestrian('a');
      letPassengerOut(world, pedestrians, car, ped);
      expect(pedestrians).toEqual([ped]);
      expect(ped).toMatchObject({ vehicleId: null, sourceVehicleId: 'car' });
      expect(ped.boarding).toMatchObject({ kind: 'exit', side: -1, asPassenger: true, hurried: true });
    });

    it.each([
      ['指定が無ければ左', {}, 38],
      ['右の指定', { side: 1 as const }, 42],
    ])('扉が塞がれていれば、車体の 2m 横の地面に立たせる（%s）', (_label, opts, y) => {
      isBlocked = true;
      const ped = pedestrian('a');
      letPassengerOut(world, pedestrians, car, ped, opts);
      expect(ped.boarding).toBeNull();
      expect([ped.x, ped.y, ped.z]).toEqual([
        expect.closeTo(50, 6),
        expect.closeTo(y, 6),
        expect.closeTo(y / 10 + 3, 6),
      ]);
      expect(ped.angle).toBeCloseTo(Math.sign(y - 40) * (Math.PI / 2), 6);
    });

    it('斜めを向いた車でも、車体の真横 2m に立たせる', () => {
      isBlocked = true;
      car.angle = 0.5;
      const ped = pedestrian('a');
      letPassengerOut(world, pedestrians, car, ped);
      expect(ped.x).toBeCloseTo(50 + Math.sin(0.5) * 2, 9);
      expect(ped.y).toBeCloseTo(40 - Math.cos(0.5) * 2, 9);
    });

    it('降り方の指定を優先する', () => {
      const ped = pedestrian('a');
      letPassengerOut(world, pedestrians, car, ped, { side: 1, hurried: false });
      expect(ped.boarding).toMatchObject({ side: 1, hurried: false, asPassenger: true });
    });
  });

  describe('隊員を出す', () => {
    /**
     * 隊員を車外の (60, 45) に出す
     * @param weaponId 持たせる武器
     * @returns 出た隊員と、新しく作る関数
     */
    const deploy = (weaponId?: 'pistol') => {
      const spawnPedestrian = vi.fn((role: NpcPedRole) => pedestrian('new', role));
      const member = deployCrewMember(world, { pedestrians, spawnPedestrian }, car, 'cop', { x: 60, y: 45 }, weaponId);
      return { member, spawnPedestrian };
    };

    it('同じ役割の人が乗っていれば、その本人を出す', () => {
      const [civilian, cop] = [pedestrian('c'), pedestrian('p', 'cop')];
      for (const ped of [civilian, cop]) seatPassenger(car, ped);
      car.angle = 0.5;
      const before = cop.weaponId;
      const { member, spawnPedestrian } = deploy();
      expect(member).toBe(cop);
      expect(spawnPedestrian).not.toHaveBeenCalled();
      expect(pedestrians).toEqual([cop]);
      expect(car.passengers).toEqual([civilian]);
      expect(cop).toMatchObject({ x: 60, y: 45, z: 7.5, angle: 0.5, vehicleId: null, sourceVehicleId: 'car' });
      expect(cop.weaponId).toBe(before);
    });

    it('武器の指定があれば、乗っていた本人に持たせる', () => {
      const cop = pedestrian('p', 'cop');
      seatPassenger(car, cop);
      expect(deploy('pistol').member.weaponId).toBe('pistol');
    });

    it('乗っていなければ、新しい隊員を作る', () => {
      seatPassenger(car, pedestrian('c'));
      const { member, spawnPedestrian } = deploy('pistol');
      expect(member).toMatchObject({ id: 'new', role: 'cop', sourceVehicleId: 'car' });
      expect(spawnPedestrian).toHaveBeenCalledWith('cop', 60, 45, undefined, 'pistol');
      // 一覧へ加えるのは、作る側の役目
      expect(pedestrians).toEqual([]);
      expect(car.passengers).toHaveLength(1);
    });
  });
});
