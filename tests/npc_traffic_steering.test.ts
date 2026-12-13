import { assert, beforeAll, describe, expect, it, vi } from 'vitest';
import { VEHICLES } from '../src/game-app/game/constants';
import {
  applyBrakingStop,
  canCarThiefUseSidewalk,
  getEffectiveMaxSpeed,
  isStaticRoadBlockedAt,
  pickRandomTileAroundAnchor,
  steerTowards,
} from '../src/game-app/game/npc/traffic/TrafficSteering';
import { TileType } from '../src/map/MapData';
import { createMinimalTestWorld } from './helpers/testMapProject';

describe('交通 NPC の操舵とスポーン位置', () => {
  let world: ReturnType<typeof createMinimalTestWorld>;

  beforeAll(() => {
    world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
  });

  it('NPC 専用の最高速度と個別上限を適用する', () => {
    const vehicle = world.npcManager.spawnNpcVehicle('swat', 80, 80, 0);
    const driver = vehicle.aiDriver;
    assert(driver);
    driver.state = 'patrol';
    driver.aggression = true;
    driver.maxDriveSpeed = null;
    expect(getEffectiveMaxSpeed(vehicle)).toBe(VEHICLES.swat.aiMaxSpeed);

    driver.maxDriveSpeed = 30;
    expect(getEffectiveMaxSpeed(vehicle)).toBe(30);
    driver.maxDriveSpeed = 50;
    expect(getEffectiveMaxSpeed(vehicle)).toBe(VEHICLES.swat.aiMaxSpeed);

    driver.aggression = false;
    expect(getEffectiveMaxSpeed(vehicle)).toBe(14);
    driver.state = 'pursuing';
    expect(getEffectiveMaxSpeed(vehicle)).toBe(VEHICLES.swat.aiMaxSpeed);
    expect(getEffectiveMaxSpeed(world.spawnVehicle('swat', 90, 80, 0))).toBe(VEHICLES.swat.maxSpeed);
  });

  it('治安維持車両と治安維持ロールの NPC を物理制御でスポーンする', () => {
    const policeVehicle = world.npcManager.spawnNpcVehicle('swat', 80, 80, 0);
    const militaryDriver = world.npcManager.spawnNpcVehicle('sedan', 90, 80, 0, 'military');
    const civilian = world.npcManager.spawnNpcVehicle('sedan', 100, 80, 0);
    expect(policeVehicle.aiControlMode).toBe('physics');
    expect(militaryDriver.aiControlMode).toBe('physics');
    expect(civilian.aiControlMode).toBe('dummy');
  });

  it.each([
    { vx: 4, vy: -3, dt: 0.05, nextVx: 2, nextVy: -1.5 },
    { vx: 0.3, vy: 0.2, dt: 0.05, nextVx: 0, nextVy: 0 },
    { vx: 0.5, vy: 0, dt: 0.05, nextVx: 0.25, nextVy: 0 },
    { vx: 4, vy: -3, dt: 0.2, nextVx: 0, nextVy: 0 },
  ])('ブレーキで速度 ($vx, $vy) を ($nextVx, $nextVy) に減速する', ({ vx, vy, dt, nextVx, nextVy }) => {
    const vehicle = world.spawnVehicle('sedan', 80, 80, 0);
    Object.assign(vehicle, { vx, vy, braking: false, throttleActive: true });
    applyBrakingStop(vehicle, dt);
    expect(vehicle).toMatchObject({ vx: nextVx, vy: nextVy, braking: true, throttleActive: false });
  });

  it.each([
    { fastGain: false, angle: 0.1 },
    { fastGain: true, angle: 0.3 },
  ])('操舵ゲインに応じて角度 $angle へ旋回し走行する', ({ fastGain, angle }) => {
    const vehicle = world.spawnVehicle('sedan', 80, 80, 0);
    vehicle.braking = true;
    steerTowards(vehicle, 0.1, 8, 0.5, 1, fastGain);
    expect(vehicle).toMatchObject({ braking: false, throttleActive: true });
    expect(vehicle.angle).toBeCloseTo(angle);
    expect(vehicle.vx).toBeCloseTo(Math.cos(angle) * 8);
    expect(vehicle.vy).toBeCloseTo(Math.sin(angle) * 8);
  });

  it('車泥棒による歩道走行の許可は暴走中に限る', () => {
    const vehicle = world.npcManager.spawnNpcVehicle('sedan', 80, 80, 0);
    const driver = vehicle.aiDriver;
    assert(driver);
    driver.role = 'car_thief';
    driver.state = 'patrol';
    expect(canCarThiefUseSidewalk(vehicle)).toBe(false);
    driver.state = 'panic_drive';
    expect(canCarThiefUseSidewalk(vehicle)).toBe(true);
    driver.role = 'civilian';
    expect(canCarThiefUseSidewalk(vehicle)).toBe(false);
  });

  it('静的障害物とトンネル遮断は暴走中の歩道走行より優先する', () => {
    const { map } = world;
    const x = 20.5 * map.tileSize;
    const y = 20.5 * map.tileSize;
    const idx = 20 * map.width + 20;
    const vehicle = world.npcManager.spawnNpcVehicle('sedan', x, y, 0);
    const driver = vehicle.aiDriver;
    assert(driver);
    driver.role = 'car_thief';
    driver.state = 'panic_drive';

    const originalTile = map.tiles[idx];
    const originalBlocker = map.tunnelBlockers[idx];
    const pointBlocked = vi.spyOn(world, 'isPointBlocked').mockReturnValue(false);
    try {
      map.tiles[idx] = TileType.RAIL;
      expect(isStaticRoadBlockedAt(world, vehicle, x, y)).toBe(true);
      map.tiles[idx] = TileType.SIDEWALK;
      expect(isStaticRoadBlockedAt(world, vehicle, x, y)).toBe(false);
      map.tunnelBlockers[idx] = 1;
      expect(isStaticRoadBlockedAt(world, vehicle, x, y)).toBe(true);
      map.tunnelBlockers[idx] = 0;
      pointBlocked.mockReturnValue(true);
      expect(isStaticRoadBlockedAt(world, vehicle, x, y)).toBe(true);
    } finally {
      pointBlocked.mockRestore();
      map.tiles[idx] = originalTile;
      map.tunnelBlockers[idx] = originalBlocker;
    }
  });

  it('アンカーからシードと試行回数に応じた距離を取り、タイル座標とインデックスを返す', () => {
    const { tileSize, width } = world.map;
    const tx = Math.floor(70 / tileSize);
    const ty = Math.floor(118 / tileSize);
    expect(pickRandomTileAroundAnchor(world, { x: 70, y: 85 }, 3, 2, Math.PI / 6, 7, 11, 70)).toEqual({
      tx,
      ty,
      idx: ty * width + tx,
    });
  });

  it.each([
    { x: 'first', y: 'inside', valid: true },
    { x: 'inside', y: 'first', valid: true },
    { x: 'last', y: 'inside', valid: true },
    { x: 'inside', y: 'last', valid: true },
    { x: 'before', y: 'inside', valid: false },
    { x: 'inside', y: 'before', valid: false },
    { x: 'after', y: 'inside', valid: false },
    { x: 'inside', y: 'after', valid: false },
  ] as const)('スポーン候補の境界を判定する ($x, $y)', ({ x, y, valid }) => {
    const { tileSize, width, height } = world.map;
    const tx = { before: 2, first: 3, inside: 10, last: width - 4, after: width - 3 }[x];
    const ty = { before: 2, first: 3, inside: 10, last: height - 4, after: height - 3 }[y];
    const anchor = { x: (tx + 0.5) * tileSize - 30, y: (ty + 0.5) * tileSize };
    expect(pickRandomTileAroundAnchor(world, anchor, 0, 0, 1, 1, 1, 60)).toEqual(
      valid ? { tx, ty, idx: ty * width + tx } : null,
    );
  });
});
