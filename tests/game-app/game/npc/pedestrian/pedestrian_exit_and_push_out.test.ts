import { describe, expect, it, vi } from 'vitest';
import { resolveVehicleDoors } from '../../../../../src/domain/vfx/vehicleDoors';
import { VEHICLES } from '../../../../../src/game-app/game/constants';
import type { NpcDriverRole, NpcPedRole } from '../../../../../src/game-app/game/npc/NpcTypes';
import { NpcPedestrianManager } from '../../../../../src/game-app/game/npc/pedestrian/NpcPedestrianManager';
import { PedestrianRecovery } from '../../../../../src/game-app/game/npc/pedestrian/PedestrianRecovery';
import type { INpcVehicleManager, NpcPedestrian, VehicleActor } from '../../../../../src/game-app/game/WorldTypes';
import { TileType } from '../../../../../src/map/MapData';
import { addNpcVehicle, internals, STUB_TILE, TrafficStubWorld } from '../../../../helpers/world/trafficStubWorld';

/** 直接確かめる内部の処理 */
interface Internals {
  returnIntoVehicle: (ped: NpcPedestrian, veh: VehicleActor, dt: number) => boolean;
  walkAndCarTheft: { updateWalkingPedestrian: (ped: NpcPedestrian, dt: number) => void };
}

/**
 * 平らな歩道だけのワールドと、歩行者マネージャーを作る
 * @returns ワールド・マネージャー・内部の処理
 */
function createScene() {
  const world = Object.assign(new TrafficStubWorld(40, 40), {
    getVehicleTopAtPoint: vi.fn(() => null),
    moveActorOnFoot: vi.fn(),
    recentShots: [],
    recentExplosions: [],
    playerCorpses: [],
    guards: [],
    random: { next: vi.fn(() => 0) },
    addCrimeScore: vi.fn(),
  });
  let seq = 0;
  const manager = { allocateSeq: vi.fn(() => ++seq), emergencyManager: {} } as unknown as INpcVehicleManager;
  const peds = new NpcPedestrianManager(world.asWorld(), manager);
  return { world, peds, inner: internals<Internals>(peds) };
}

describe('車両から降りる位置と役割', () => {
  it('爆発した車からは、車の右 2m に外を向いて立ち、その場所の地面の高さに合わせる', () => {
    const { world, peds } = createScene();
    world.getGroundElevationAt.mockImplementation((x, y, z) => (z === undefined ? 0 : x + y * 10));
    const wreck = addNpcVehicle(world, 'w', 'compact', 10, 20, 0.5);
    wreck.exploded = true;
    const ped = peds.ejectDriverAsPedestrian(wreck, 'knockdown', null) as NpcPedestrian;
    const [x, y] = [10 - Math.sin(0.5) * 2, 20 + Math.cos(0.5) * 2];
    expect(ped.x).toBeCloseTo(x, 9);
    expect(ped.y).toBeCloseTo(y, 9);
    expect(ped.z).toBeCloseTo(x + y * 10, 9);
    expect(ped.angle).toBeCloseTo(0.5 + Math.PI / 2, 9);
    expect(ped.boarding).toBeNull();
  });

  it.each<[NpcDriverRole | undefined, NpcPedRole, NpcPedRole, string, string | undefined]>([
    ['hansya', 'civilian', 'hansya_member', 'pistol', 'gang'],
    ['hansya', 'hansya_member', 'hansya_member', 'fist', 'gang'],
    ['police', 'civilian', 'cop', 'fist', undefined],
    [undefined, 'mugger', 'mugger', 'fist', undefined],
  ])('運転の役割が %s の %s は、%s（武器 %s・組 %s）として降りる', (driverRole, before, after, weaponId, hansyaId) => {
    const { world, peds } = createScene();
    const v = addNpcVehicle(world, 'v', 'compact', 10, 20, 0, driverRole ? { role: driverRole } : null);
    v.hansyaId = 'gang';
    const driver = peds.spawnPedestrian(before, 0, 0);
    peds.pedestrians.length = 0;
    v.npcDriver = driver;
    expect(peds.ejectDriverAsPedestrian(v, 'walk', null)).toBe(driver);
    expect([driver.role, driver.weaponId, driver.hansyaId]).toEqual([after, weaponId, hansyaId]);
  });

  it('組が決まっている反社は、車の組に変えない', () => {
    const { world, peds } = createScene();
    const v = addNpcVehicle(world, 'v', 'compact', 10, 20, 0, { role: 'hansya' });
    v.hansyaId = 'gang';
    v.npcDriver = peds.spawnPedestrian('hansya_member', 0, 0, 'own');
    expect(peds.ejectDriverAsPedestrian(v, 'walk', null)?.hansyaId).toBe('own');
  });

  it('降りる途中で車が消えたら、そのフレームから普段の行動に戻る', () => {
    const { world, peds, inner } = createScene();
    world.addPlayer('hero', 10, 20);
    const walk = vi.spyOn(inner.walkAndCarTheft, 'updateWalkingPedestrian').mockReturnValue();
    const v = addNpcVehicle(world, 'v', 'compact', 10, 20);
    const ped = peds.ejectDriverAsPedestrian(v, 'walk', null) as NpcPedestrian;
    peds.updatePedestrians(0.01);
    expect(walk).not.toHaveBeenCalled();
    world.vehicles.delete('v');
    peds.updatePedestrians(0.01);
    expect(ped.boarding).toBeNull();
    expect(walk).toHaveBeenCalledOnce();
  });
});

describe('車へ戻って乗り込む側', () => {
  it.each([
    ['左にいれば左の扉', -1, null, -1],
    ['右にいれば右の扉', 1, null, 1],
    ['右にいても、左の扉から降りていれば左の扉', 1, 'v', -1],
    ['別の車の扉は関係なく、近い側の扉', 1, 'other', 1],
  ])('%s', (_name, at, usedVehicle, expected) => {
    const { world, peds, inner } = createScene();
    const v = addNpcVehicle(world, 'v', 'compact', 20, 30);
    const door = resolveVehicleDoors(VEHICLES.compact).findIndex((d) => d.side === -1);
    const ped = peds.spawnPedestrian('civilian', 20, 30 + at * 2.4);
    if (usedVehicle) ped.usedDoor = { vehicleId: usedVehicle, door };
    expect(inner.returnIntoVehicle(ped, v, 0.1)).toBe(false);
    expect(ped.boarding?.side).toBe(expected);
  });
});

describe('壁にめり込んだ歩行者の押し出し', () => {
  const STEP = Math.PI / 8;

  /**
   * 指定した点だけが空いている壁の中から押し出す
   * @param free 空いている点（向きの番号と距離 [m]）
   * @param water 水にする点の番号
   * @returns 押し出された先の、向きの番号と距離
   */
  function pushOut(free: ReadonlyArray<readonly [number, number]>, water?: number): readonly number[] {
    const { world, peds } = createScene();
    const at = STUB_TILE * 10;
    const ped = Object.assign(peds.spawnPedestrian('civilian', at, at), { angle: 0.1 });
    const spots = free.map(([i, d]) => [at + Math.cos(0.1 + i * STEP) * d, at + Math.sin(0.1 + i * STEP) * d]);
    /**
     * 空いている点のほかは壁とする
     * @param x X
     * @param y Y
     * @returns 塞がれていれば true
     */
    world.blockedAt = (x, y) => !spots.some(([sx, sy]) => Math.hypot(sx - x, sy - y) < 1e-6);
    if (water !== undefined) {
      const [wx, wy] = spots[water];
      world.setTile(Math.floor(wx / STUB_TILE), Math.floor(wy / STUB_TILE), TileType.WATER);
    }
    new PedestrianRecovery(world.asWorld(), peds.pedestrians).pushPedestrianOutOfWall(ped);
    const index = free.findIndex((_, i) => Math.hypot(spots[i][0] - ped.x, spots[i][1] - ped.y) < 1e-6);
    return free[index] ?? [];
  }

  it('近い距離から順に、体の向きから左回りで最初に空いた点へ出す', () => {
    expect(pushOut([[3, 0.5]])).toEqual([3, 0.5]);
    expect(
      pushOut([
        [13, 0.5],
        [3, 0.5],
        [1, 0.75],
      ]),
    ).toEqual([3, 0.5]);
  });

  it('水の上には出さない', () => {
    const free = [
      [2, 0.5],
      [10, 0.5],
    ] as const;
    expect(pushOut(free)).toEqual([2, 0.5]);
    expect(pushOut(free, 0)).toEqual([10, 0.5]);
  });
});

describe('爆発で飛ばされた歩行者の着水', () => {
  it.each([
    [TileType.WATER, 'dead'],
    [TileType.SIDEWALK, 'walk'],
  ])('水面すれすれを上昇中でも、水（%s）なら %s になる', (tile, state) => {
    const { world, peds } = createScene();
    world.addPlayer('hero', 10, 10);
    world.map.tiles.fill(tile);
    const ped = peds.spawnPedestrian('civilian', 10, 10);
    Object.assign(ped, { pendingExplosionKill: { attackerId: null }, z: 0.02, vz: 1 });
    peds.updatePedestrians(0.001);
    expect(ped.vz).toBeGreaterThan(0);
    expect(ped.state).toBe(state);
  });
});
