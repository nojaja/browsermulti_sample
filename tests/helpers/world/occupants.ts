import { expect } from 'vitest';
import type { NpcPedestrianActor } from '../../../src/game-app/game/CharacterActor';
import type { VehicleActor } from '../../../src/game-app/game/VehicleActor';
import { createOccupant, seatPassenger } from '../../../src/game-app/game/VehicleOccupants';

/**
 * 車両に乗客を座らせる（定員を超える人数は失敗にする）。
 * @param v 車両
 * @param count 人数
 * @returns 座らせた乗客
 */
export function seatPassengers(v: VehicleActor, count: number): NpcPedestrianActor[] {
  return Array.from({ length: count }, () => {
    const ped = createOccupant(v, 500 + v.passengers.length, 'passenger');
    expect(seatPassenger(v, ped)).toBe(true);
    return ped;
  });
}
