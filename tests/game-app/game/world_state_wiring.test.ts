import { afterEach, describe, expect, it, vi } from 'vitest';
import { WorldEntities } from '../../../src/game-app/game/WorldEntities';
import type { WorldState } from '../../../src/game-app/game/WorldState';
import { createTestMapProject } from '../../helpers/world/testMapProject';
import { createEmptyFlatWorld, mapCenter, setupPlayerWorld, tickPlayer } from '../../helpers/world/worldStateTestKit';

/** 押し出し対象 1 件 */
interface Slot {
  ref: { x: number; y: number };
  radius: number;
  z: number;
  id: string;
}

/** 非公開の処理を呼ぶための型 */
interface WorldInternals {
  actorCollisions: { runCollisionPass(actors: Slot[]): boolean };
  initTrainAtBorder(): void;
  vehiclePhysics: { resolveSortedActorsVehicleBlocking(actors: Slot[]): void };
}

/**
 * 非公開の処理の呼び出し口を得る
 * @param world ワールド
 * @returns 呼び出し口
 */
function internals(world: WorldState): WorldInternals {
  return world as unknown as WorldInternals;
}

const CONFIG = {
  mode: 'points',
  mapId: 'shibuya',
  targetValue: 50000,
  timeLimitSec: 300,
  copsEnabled: false,
  maxWantedLevel: 4,
} as const;

/**
 * X の降順に並ぶ押し出し対象を作る
 * @param world ワールド
 * @param count 件数
 * @param gap 隣との間隔 [m]
 * @returns 押し出し対象
 */
function makeSlots(world: WorldState, count: number, gap: number): Slot[] {
  const c = mapCenter(world);
  return Array.from({ length: count }, (_, i) => ({
    ref: { x: c.x + (count - i) * gap, y: c.y },
    radius: 0.4,
    z: world.getGroundElevationAt(c.x, c.y),
    id: `s${i}`,
  }));
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('WorldState の生成直後', () => {
  it('手配の通知は空で、群衆の波は止まっている', () => {
    const world = createEmptyFlatWorld();
    expect(world.recentWantedIncreases).toEqual([]);
    expect(world.crowdWaveEnabled).toBe(false);
  });

  it('地形セルの無いマップでは道路面を持たない', () => {
    const project = createTestMapProject({ chunksX: 2, chunksY: 2 });
    expect(new WorldEntities(CONFIG, { project }).roadSurfaces).not.toBeNull();
    expect(new WorldEntities(CONFIG, { project: { ...project, terrainCells: [] } }).roadSurfaces).toBeNull();
  });
});

describe('WorldState の車両生成', () => {
  it('トラクタヘッドは省略時だけセミトレーラを連結して出す', () => {
    const world = createEmptyFlatWorld();
    const c = mapCenter(world);
    const tractor = world.spawnVehicle('truck', c.x, c.y, 0);
    const trailer = world.vehicles.get(tractor.attachedTrailerId ?? '');
    expect(trailer?.category).toBe('truck_trailer');
    expect(trailer?.towingTractorId).toBe(tractor.id);
    const before = world.vehicles.size;
    expect(world.spawnVehicle('truck', c.x, c.y + 20, 0, false, false).attachedTrailerId).toBeNull();
    expect(world.vehicles.size).toBe(before + 1);
  });

  it('トラクタを破棄するとトレーラの連結が外れる', () => {
    const world = createEmptyFlatWorld();
    const c = mapCenter(world);
    const tractor = world.spawnVehicle('truck', c.x, c.y, 0);
    const trailer = world.vehicles.get(tractor.attachedTrailerId ?? '');
    world.despawnVehicle(tractor.id);
    expect(trailer?.towingTractorId).toBeNull();
  });
});

describe('WorldState の周回ウェイポイントから作る路線', () => {
  /**
   * ウェイポイントから列車を置く
   * @param offsets マップ中央からのずれ
   * @returns ワールド
   */
  function withWaypoints(offsets: Array<[number, number]>): WorldState {
    const world = createEmptyFlatWorld();
    const c = mapCenter(world);
    world.map.railTracks = [];
    world.map.trainLoopWaypoints = offsets.map(([x, y]) => ({ x: c.x + x, y: c.y + y }));
    internals(world).initTrainAtBorder();
    return world;
  }

  it('次の点の向きに列車を置き、一覧にも入れる', () => {
    const world = withWaypoints([
      [0, 0],
      [3, 4],
      [9, 4],
    ]);
    const rail = world.getRailVehicle();
    expect(rail?.trackId).toBe('loop_main');
    expect(rail?.angle).toBeCloseTo(Math.atan2(4, 3), 8);
    expect(world.getRailVehicles()).toEqual([rail]);
  });
});

describe('WorldState.step の委譲', () => {
  it('毎フレーム車両ミッションのイベントを消してから進める', () => {
    const world = createEmptyFlatWorld();
    const clear = vi.spyOn(world.vehicleMissions, 'clearTickEvents');
    const step = vi.spyOn(world.vehicleMissions, 'step');
    world.step(0.05);
    expect(clear).toHaveBeenCalledTimes(1);
    expect(step).toHaveBeenCalledExactlyOnceWith(0.05);
    expect(clear.mock.invocationCallOrder[0]).toBeLessThan(step.mock.invocationCallOrder[0]);
  });

  it('塗装ショップは煙と炎を消す', () => {
    const { world, p } = setupPlayerWorld();
    const car = world.spawnVehicle('taxi', p.x, p.y, 0);
    Object.assign(car, { driverId: p.id, isSmoking: true, isBurning: true, hp: car.maxHp - 1 });
    p.vehicleId = car.id;
    p.score = 1000;
    world.map.paintShops = [{ id: 'shop', x: p.x, y: p.y }] as unknown as typeof world.map.paintShops;
    tickPlayer(world);
    expect(car.hp).toBe(car.maxHp);
    expect([car.isSmoking, car.isBurning]).toEqual([false, false]);
  });
});

describe('WorldState のアクター押し出しの進め方', () => {
  it.each([
    [16, false],
    [17, true],
  ])('%i 体では並べ替え %s で重なりを調べ、重なりの有無を返す', (count, sorted) => {
    const world = createEmptyFlatWorld();
    const apart = makeSlots(world, count, 1);
    const first = apart[0];
    expect(internals(world).actorCollisions.runCollisionPass(apart)).toBe(false);
    expect(apart.indexOf(first)).toBe(sorted ? count - 1 : 0);
    expect(internals(world).actorCollisions.runCollisionPass(makeSlots(world, count, 0.5))).toBe(true);
  });

  it('重なりが無くなれば 1 回、残り続ければ 8 回で打ち切る', () => {
    const world = createEmptyFlatWorld();
    const c = mapCenter(world);
    for (let i = 0; i < 2; i++) world.npcManager.spawnPedestrian('civilian', c.x + i * 3, c.y);
    const pass = vi.spyOn(internals(world).actorCollisions, 'runCollisionPass');
    world.resolveActorCollisions();
    expect(pass).toHaveBeenCalledTimes(1);
    pass.mockClear().mockReturnValue(true);
    world.resolveActorCollisions();
    expect(pass).toHaveBeenCalledTimes(8);
  });

  it.each([
    [16, 0],
    [17, 1],
  ])('%i 体のとき、並べ替え済みの車両補正を %i 回使う', (count, calls) => {
    const world = createEmptyFlatWorld();
    const c = mapCenter(world);
    for (let i = 0; i < count; i++) world.npcManager.spawnPedestrian('civilian', c.x - i * 1.5, c.y);
    const sorted = vi.spyOn(internals(world).vehiclePhysics, 'resolveSortedActorsVehicleBlocking');
    world.resolveActorCollisions();
    expect(sorted).toHaveBeenCalledTimes(calls);
    const xs = sorted.mock.calls.flatMap(([actors]) => actors.map((a) => a.ref.x));
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
  });

  it('対象が 1 体だけなら車両の補正もしない', () => {
    const { world, p } = setupPlayerWorld();
    world.spawnVehicle('taxi', p.x, p.y, 0);
    const before = { x: p.x, y: p.y };
    world.resolveActorCollisions();
    expect({ x: p.x, y: p.y }).toEqual(before);
  });
});
