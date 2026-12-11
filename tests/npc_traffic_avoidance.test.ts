import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { TrafficAvoidance } from '../src/game/npc/traffic/TrafficAvoidance';
import type { TrafficFrameCaches } from '../src/game/npc/traffic/TrafficSteering';
import { createMinimalTestWorld } from './helpers/testMapProject';

describe('交通 NPC の進路上の障害物判定', () => {
  let world: ReturnType<typeof createMinimalTestWorld>;
  let caches: TrafficFrameCaches;
  let avoidance: TrafficAvoidance;

  beforeAll(() => {
    world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
  });

  beforeEach(() => {
    world.players.clear();
    world.vehicles.clear();
    world.npcManager.pedestrians.length = 0;
    caches = { sirenVehiclesBuf: [], sortedVehiclesBuf: [], sortedPedsBuf: [], frameCachesReady: false };
    avoidance = new TrafficAvoidance(world, caches);
  });

  it.each([
    { forward: 4, lateral: 0, height: 1.5, alive: true, inVehicle: false, detected: true },
    { forward: 4, lateral: 0, height: 1.51, alive: true, inVehicle: false, detected: false },
    { forward: 4, lateral: 0, height: 0, alive: false, inVehicle: false, detected: false },
    { forward: 4, lateral: 0, height: 0, alive: true, inVehicle: true, detected: false },
    { forward: 0.5, lateral: 0, height: 0, alive: true, inVehicle: false, detected: false },
    { forward: 6, lateral: 0, height: 0, alive: true, inVehicle: false, detected: false },
    { forward: 4, lateral: 1.5, height: 0, alive: true, inVehicle: false, detected: false },
  ])('前方 $forward m、横 $lateral m、高さ $height m のプレイヤーを判定する ($alive, $inVehicle)', (scenario) => {
    const vehicle = world.spawnVehicle('sedan', 80, 80, 0);
    const player = world.addPlayer('player', 'Player', false);
    Object.assign(player, {
      x: vehicle.x + scenario.forward,
      y: vehicle.y + scenario.lateral,
      z: vehicle.z + scenario.height,
      alive: scenario.alive,
      vehicleId: scenario.inVehicle ? vehicle.id : null,
    });
    expect(avoidance.hasActorAhead(vehicle)).toBe(scenario.detected);
  });

  it.each([
    { heading: 0, x: 84, y: 80, detected: true },
    { heading: 0, x: 84, y: 82, detected: false },
    { heading: Math.PI / 4, x: 83, y: 83, detected: true },
    { heading: Math.PI / 4, x: 83, y: 77, detected: false },
  ])('ソート済みの歩行者を車両の向き $heading に沿って検知する ($x, $y)', ({ heading, x, y, detected }) => {
    const vehicle = world.spawnVehicle('sedan', 80, 80, heading);
    caches.sortedPedsBuf.push(
      world.npcManager.spawnPedestrian('civilian', 60, 80),
      world.npcManager.spawnPedestrian('civilian', x, y),
      world.npcManager.spawnPedestrian('civilian', 100, 80),
    );
    expect(avoidance.hasActorAhead(vehicle)).toBe(detected);
  });

  it.each([
    { cached: false, offsetX: 1, offsetY: 1, detected: true },
    { cached: true, offsetX: 1, offsetY: 1, detected: true },
    { cached: false, offsetX: 1.5, offsetY: 1.5, detected: false },
    { cached: true, offsetX: 1.5, offsetY: 1.5, detected: false },
    { cached: false, offsetX: 0, offsetY: 2, detected: false },
    { cached: true, offsetX: 0, offsetY: 2, detected: false },
  ])('自車と除外車両を除いた半径内の車両を探す ($cached, $offsetX, $offsetY)', (scenario) => {
    const vehicle = world.spawnVehicle('sedan', 80, 80, 0);
    const excluded = world.spawnVehicle('sedan', 80, 80, Math.PI);
    const other = world.spawnVehicle('sedan', 80 + scenario.offsetX, 80 + scenario.offsetY, 0);
    caches.frameCachesReady = scenario.cached;
    if (scenario.cached) caches.sortedVehiclesBuf.push(vehicle, excluded, other);

    expect(avoidance.findBlockingVehicleNear(vehicle, 80, 80, 2, excluded.id)).toBe(scenario.detected ? other : null);
  });

  it.each([
    { blockX: 80, blockY: 80, clear: false },
    { blockX: 80, blockY: 82.5, clear: false },
    { blockX: 80, blockY: 85.5, clear: false },
    { blockX: 80, blockY: 75, clear: true },
  ])('北から南へ向かう合流先で障害物を判定する ($blockX, $blockY)', ({ blockX, blockY, clear }) => {
    const vehicle = world.spawnVehicle('sedan', 75, 80, Math.PI / 2);
    const collision = vi
      .spyOn(world, 'isPointBlocked')
      .mockImplementation((x, y) => Math.hypot(x - blockX, y - blockY) < 0.5);
    try {
      expect(avoidance.isLaneClearForMerge(vehicle, { x: 80, y: 80 }, Math.PI / 2)).toBe(clear);
    } finally {
      collision.mockRestore();
    }
  });

  it('短い経路の終点を検査し、探索距離を越えた障害物は無視する', () => {
    const vehicle = world.spawnVehicle('sedan', 80, 80, 0);
    const collision = vi.spyOn(world, 'isPointBlocked');
    try {
      collision.mockImplementation((x) => Math.abs(x - 84) < 0.1);
      expect(avoidance.isPathBlocked(vehicle, 0, 3).blocked).toBe(false);
      collision.mockImplementation((x) => Math.abs(x - 83) < 0.1);
      expect(avoidance.isPathBlocked(vehicle, 0, 3)).toMatchObject({ blocked: true, staticOnly: true });
    } finally {
      collision.mockRestore();
    }
  });

  it.each([
    { heading: 0, occupied: true, opposite: false },
    { heading: Math.PI * 0.6 - 0.01, occupied: true, opposite: false },
    { heading: Math.PI * 0.6 + 0.01, occupied: true, opposite: true },
    { heading: Math.PI, occupied: true, opposite: true },
    { heading: Math.PI, occupied: false, opposite: false },
  ])('進路を塞ぐ車両の向きと乗員を判定する ($heading, $occupied)', ({ heading, occupied, opposite }) => {
    const vehicle = world.spawnVehicle('sedan', 80, 80, 0);
    const blocker = world.spawnVehicle('sedan', 83, 80, heading);
    blocker.driverId = occupied ? 'driver' : null;

    expect(avoidance.isPathBlocked(vehicle, 0, 3)).toEqual({
      blocked: true,
      staticOnly: false,
      occupiedVehicleAhead: occupied,
      oppositeOccupiedVehicleAhead: opposite,
      oppositeVehicle: opposite ? blocker : null,
    });
    expect(avoidance.isPathBlocked(vehicle, 0, 3, blocker.id).blocked).toBe(false);
  });
});
