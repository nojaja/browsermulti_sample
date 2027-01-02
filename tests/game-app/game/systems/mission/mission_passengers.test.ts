import { expect, it } from 'vitest';
import { MissionPassengers } from '../../../../../src/game-app/game/systems/mission/MissionPassengers';
import { createVehicleActor } from '../../../../../src/game-app/game/VehicleActor';
import { makeCivilian, makeMissionPort } from '../../../../helpers/game/missionPortFixture';

it('乗車待ちが4.5秒に達するまでは車に向かって歩き、時間切れでは位置を変えずに乗車完了を返す', () => {
  const { port } = makeMissionPort();
  const passengers = new MissionPassengers(port);
  const car = createVehicleActor('taxi', 'car', undefined, 30, 10, 0);
  const npc = makeCivilian('guest', 10, 10);
  port.pedestrians.push(npc);
  expect(passengers.boardNpc(npc, car, { phaseElapsedSec: 4.499 }, 0.1, true)).toBe(false);
  expect(npc.x).toBeCloseTo(10.42);
  expect(passengers.boardNpc(npc, car, { phaseElapsedSec: 4.5 }, 0.1, true)).toBe(true);
  expect(npc.x).toBeCloseTo(10.42);
  expect(npc.boarding).toBeNull();
});

it('扉からの乗り込みが始まっていれば、時間切れを迎えても着席まで動作を継続する', () => {
  const { port } = makeMissionPort();
  const passengers = new MissionPassengers(port);
  const car = createVehicleActor('bus', 'bus1', undefined, 30, 30, 0);
  port.vehicles.set(car.id, car);
  const npc = makeCivilian('guest', car.x, car.y - 1.8);
  port.pedestrians.push(npc);
  expect(passengers.boardNpc(npc, car, { phaseElapsedSec: 4.49 }, 0.01, true)).toBe(false);
  expect(npc.boarding?.vehicleId).toBe(car.id);
  expect(passengers.boardNpc(npc, car, { phaseElapsedSec: 4.5 }, 0.01, true)).toBe(false);
});

it('降車後は同じ人物を歩行者に戻し、ミッションの所有を解いても再乗車禁止を保つ', () => {
  const { port } = makeMissionPort();
  const passengers = new MissionPassengers(port);
  const car = createVehicleActor('taxi', 'taxi1', undefined, 30, 30, 0);
  const npc = makeCivilian('guest', 30, 30);
  passengers.letPassengerAlight(car, npc, 2.6);
  expect(port.pedestrians[0]).toBe(npc);
  expect(npc.missionOwnerId).toBe(car.id);
  passengers.releaseAlightedNpc(npc);
  expect(npc.missionOwnerId).toBeNull();
  expect(npc.noTaxiBoarding).toBe(true);
  expect(passengers.alightedIds.has(npc.id)).toBe(true);
  expect(passengers.isEligibleBusPassenger(npc, car, 18 ** 2)).toBe(false);
});

it.each(['cancelled', 'npc_dead'] as const)('終了理由 %s に応じて対象の歩行者だけを削除または解放する', (reason) => {
  const { port } = makeMissionPort();
  const passengers = new MissionPassengers(port);
  const unrelated = makeCivilian('other', 1, 1, { missionOwnerId: 'taxi2' });
  const guest = makeCivilian('guest', 2, 2, { missionOwnerId: 'bus1' });
  port.pedestrians.push(unrelated, guest);
  passengers.cleanupMissionNpcs({ npcId: guest.id, passengerNpcIds: [guest.id, 'missing'] }, reason);
  expect(unrelated.missionOwnerId).toBe('taxi2');
  expect(port.pedestrians[0]).toBe(unrelated);
  if (reason === 'cancelled') {
    expect(port.pedestrians).toHaveLength(1);
  } else {
    expect(port.pedestrians[1]).toBe(guest);
    expect(guest.missionOwnerId).toBeNull();
  }
});
