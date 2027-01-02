import { describe, expect, it } from 'vitest';
import { SpriteStackRenderer } from '../../../src/game-app/engine/sprite/SpriteStackRenderer';
import { NpcPedestrianActor } from '../../../src/game-app/game/CharacterActor';
import { VEHICLES } from '../../../src/game-app/game/constants';
import { createVehicleActor, type VehicleActor } from '../../../src/game-app/game/VehicleActor';
import {
  createOccupant,
  passengerCapacityOf,
  passengerRoomOf,
  seatPassenger,
  takePassengers,
} from '../../../src/game-app/game/VehicleOccupants';
import type { WorldState } from '../../../src/game-app/game/WorldState';
import { applyWorldSyncPayload, buildWorldSyncPayload } from '../../../src/game-app/net/PeerSync';
import { stepUntil } from '../../helpers/game/boarding';
import { seatPassengers } from '../../helpers/world/occupants';
import { createMinimalTestWorld } from '../../helpers/world/testMapProject';

/**
 * 乗り降りだけを見る小さなワールドを作る。
 * @returns ワールド
 */
function smallWorld(): WorldState {
  return createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
}

describe('乗車可能人数（actor_and_vehicle_architecture）', () => {
  it('全車種に、運転者を含む乗車可能人数が決めてある', () => {
    for (const [id, spec] of Object.entries(VEHICLES)) {
      expect(Number.isInteger(spec.seats), id).toBe(true);
    }
    expect([VEHICLES.kickboard.seats, VEHICLES.taxi.seats, VEHICLES.bus.seats]).toEqual([1, 5, 13]);
    // 運転席の無いトレーラーだけが 0 人
    expect(Object.entries(VEHICLES).flatMap(([id, s]) => (s.seats < 1 ? [id] : []))).toEqual(['truck_trailer']);
  });

  it('定員を超える乗客は乗せない', () => {
    const taxi = createVehicleActor('taxi', 't', undefined, 0, 0, 0);
    seatPassengers(taxi, 4);
    const extra = createOccupant(taxi, 9, 'passenger');
    expect(seatPassenger(taxi, extra)).toBe(false);
    expect(extra.vehicleId).toBeNull();
    expect(taxi.passengersCount).toBe(4);
    const kickboard = createVehicleActor('kickboard', 'k', undefined, 0, 0, 0);
    expect(passengerCapacityOf(kickboard)).toBe(0);
    expect(seatPassenger(kickboard, extra)).toBe(false);
  });

  it('空席は、乗り込んでいる途中の人の分も引いて数える', () => {
    const bus = createVehicleActor('bus', 'b', undefined, 0, 0, 0);
    seatPassengers(bus, 3);
    const boarder = createOccupant(bus, 9, 'passenger');
    boarder.boarding = { kind: 'enter', asPassenger: true, vehicleId: 'b' } as NpcPedestrianActor['boarding'];
    expect(passengerRoomOf(bus, [boarder])).toBe(8);
    expect(passengerRoomOf(bus, [boarder], 4)).toBe(0);
    expect(passengerRoomOf(bus, [])).toBe(9);
  });

  it('乗って降りても、体力・武器・役割・ID は同じ人のまま', () => {
    const bus = createVehicleActor('bus', 'b', undefined, 0, 0, 0);
    const ped = new NpcPedestrianActor({ id: 'ped_7', numericId: 7, role: 'civilian', x: 1, y: 2, hp: 33, maxHp: 80 });
    ped.weaponId = 'pistol';
    seatPassenger(bus, ped);
    expect(ped.vehicleId).toBe('b');
    const [out] = takePassengers(bus, 1);
    expect(out).toBe(ped);
    expect(out).toMatchObject({ id: 'ped_7', numericId: 7, role: 'civilian', hp: 33, maxHp: 80, weaponId: 'pistol' });
  });
});

describe('電動キックボードの乗員', () => {
  /**
   * NPC が乗ったキックボードを置く
   * @param world ワールド
   * @returns キックボードと乗っている NPC
   */
  function kickboardWithNpc(world: WorldState): { kb: VehicleActor; rider: NpcPedestrianActor } {
    const kb = world.npcManager.spawnNpcVehicle('kickboard', 120, 140, 0);
    if (!kb.npcDriver) throw new Error('運転者がいません');
    return { kb, rider: kb.npcDriver };
  }

  it('乗車中と降車後で、同じ人・同じ服・同じ色で描く', () => {
    const world = smallWorld();
    world.addPlayer('p1', 'Observer', false);
    const renderer = new SpriteStackRenderer();
    for (let i = 0; i < 4; i++) {
      const { kb, rider } = kickboardWithNpc(world);
      renderer.sync(world, 1 / 60, 'p1');
      const riding = renderer.characterVisuals.openRiderMeshes.get(kb.id);
      const looks = [riding?.userData.paletteUnit, riding?.userData.baseKey];
      expect(riding?.userData.paletteUnit).toBeTypeOf('number');

      expect(world.npcManager.pedManager.ejectDriverAsPedestrian(kb, 'walk', null)).toBe(rider);
      renderer.sync(world, 1 / 60, 'p1');
      const walking = renderer.characterVisuals.pedestrianMeshes.get(rider.id);
      expect([walking?.userData.paletteUnit, walking?.userData.baseKey]).toEqual(looks);
      world.vehicles.delete(kb.id);
      world.npcManager.pedestrians.length = 0;
    }
    renderer.dispose();
  });

  it('別の NPC に乗り換わったら、見た目も替える', () => {
    const world = smallWorld();
    world.addPlayer('p1', 'Observer', false);
    const { kb } = kickboardWithNpc(world);
    const renderer = new SpriteStackRenderer();
    renderer.sync(world, 1 / 60, 'p1');
    const before = renderer.characterVisuals.openRiderMeshes.get(kb.id);
    renderer.sync(world, 1 / 60, 'p1');
    expect(renderer.characterVisuals.openRiderMeshes.get(kb.id)).toBe(before);
    kb.npcDriver = createOccupant(kb, 77, 'driver');
    renderer.sync(world, 1 / 60, 'p1');
    const after = renderer.characterVisuals.openRiderMeshes.get(kb.id);
    expect(after).not.toBe(before);
    expect(before?.parent).toBeNull();
    renderer.dispose();
  });

  it('ゲストにも、降りた後の歩行者と同じ ID の乗員を伝える', () => {
    const host = smallWorld();
    const guest = smallWorld();
    const { kb, rider } = kickboardWithNpc(host);
    const guestKb = guest.spawnVehicle('kickboard', 120, 140, 0);
    guest.vehicles.delete(guestKb.id);
    guestKb.id = kb.id;
    guest.vehicles.set(kb.id, guestKb);

    applyWorldSyncPayload(guest, JSON.parse(JSON.stringify(buildWorldSyncPayload(host))));
    const synced = guestKb.npcDriver;
    expect(synced).toMatchObject({ id: `ped_${rider.numericId}`, numericId: rider.numericId, role: rider.role });
    applyWorldSyncPayload(guest, buildWorldSyncPayload(host));
    expect(guestKb.npcDriver).toBe(synced);

    kb.npcDriver = null;
    const empty = buildWorldSyncPayload(host);
    expect(empty.openRiders).toBeUndefined();
    applyWorldSyncPayload(guest, empty);
    expect(guestKb.npcDriver).toBeNull();
  });

  /**
   * キックボードの横から車をぶつける
   * @param world ワールド
   * @param kb キックボード
   * @param speed ぶつける速さ [m/s]
   */
  function ram(world: WorldState, kb: VehicleActor, speed: number): void {
    const car = world.spawnVehicle('compact', kb.x, kb.y - 1.0, Math.PI / 2);
    car.vy = speed;
    world.vehiclePhysics.resolveVehicleCollisions();
  }

  it('車両に衝突されると、乗っていた NPC 本人が引きずり降ろされる', () => {
    const world = smallWorld();
    const { kb, rider } = kickboardWithNpc(world);
    ram(world, kb, 8);
    expect(kb).toMatchObject({ driverId: null, isNpc: false, npcDriver: null });
    expect(world.npcManager.pedestrians).toContain(rider);
    expect(rider).toMatchObject({ vehicleId: null, state: 'knockdown', downed: true });
  });

  it('車両に衝突されると、乗っていたプレイヤーも引きずり降ろされる', () => {
    const world = smallWorld();
    const player = world.addPlayer('p1', 'Rider', false);
    const kb = world.spawnVehicle('kickboard', 120, 140, 0);
    kb.driverId = player.id;
    Object.assign(player, { vehicleId: kb.id, x: kb.x, y: kb.y });
    ram(world, kb, 8);
    expect(kb.driverId).toBeNull();
    expect(player.stunTimer).toBeGreaterThan(0);
    stepUntil(world, () => player.vehicleId === null);
  });

  it('相手がほとんど動いていなければ降ろさない', () => {
    const world = smallWorld();
    const { kb, rider } = kickboardWithNpc(world);
    ram(world, kb, 1.9);
    expect(kb.npcDriver).toBe(rider);
  });
});
