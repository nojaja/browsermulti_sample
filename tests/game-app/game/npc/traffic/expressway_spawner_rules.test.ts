import { describe, expect, it, vi } from 'vitest';
import type { LanePath } from '../../../../../src/domain/road/laneNetwork';
import { DESPAWN_DISTANCE, MAX_EXPRESSWAY_NPCS, SPAWN_MIN_DIST } from '../../../../../src/game-app/game/config/npcConfig';
import { VEHICLES, type VehicleCategory } from '../../../../../src/game-app/game/constants';
import { canUseExpressway } from '../../../../../src/game-app/game/npc/traffic/lane/ExpresswayDriving';
import {
  type ExpresswaySpawnPoint,
  ExpresswaySpawner,
} from '../../../../../src/game-app/game/npc/traffic/spawning/ExpresswaySpawner';
import type { VehicleActor } from '../../../../../src/game-app/game/WorldTypes';
import { addNpcVehicle, TrafficStubWorld } from '../../../../helpers/world/trafficStubWorld';

/** 床版の高さ [m] */
const DECK = 10;
/** 出現位置の間隔 [m] */
const STEP = 12;

/**
 * X 軸に沿って東へ進む高架の車線を作る
 * @param id ID
 * @param length 長さ [m]
 * @param extra 追加項目
 * @returns 車線
 */
function deckLane(id: string, length: number, extra: Partial<LanePath> = {}): LanePath {
  const points = [
    [0, 100],
    [length, 100],
  ];
  const base = { id, kind: 'lane', points, cum: [0, length], length, next: [], lifts: [DECK, DECK] };
  return { ...base, ...extra } as unknown as LanePath;
}

/**
 * 高架の車線だけのワールドと、出した車を記録する補充係を作る
 * @param paths 高架の車線
 * @param decks 床版の高さの一覧 [m]
 * @returns ワールドと補充係
 */
function createScene(paths: LanePath[], decks: readonly number[] = [DECK]) {
  const world = Object.assign(new TrafficStubWorld(400, 60), {
    expresswayLanes: { deck: { paths: new Map(paths.map((path) => [path.id, path])) } },
  });
  world.getGroundElevationAt.mockImplementation((_x, _y, z) => Math.max(0, ...decks.filter((h) => h <= (z ?? 0))));
  const spawned: Array<ExpresswaySpawnPoint & { category: VehicleCategory }> = [];
  const spawn = vi.fn((category: VehicleCategory, at: ExpresswaySpawnPoint) => {
    spawned.push({ category, ...at });
    return {} as VehicleActor;
  });
  const spawner = new ExpresswaySpawner(world.asWorld(), spawn);
  return { world, spawner, spawned };
}

/**
 * 乱数の端から端までで選ばれる、出現位置の X をすべて求める
 * @param paths 高架の車線
 * @param anchorX 基準の位置の X
 * @param decks 床版の高さの一覧 [m]
 * @returns 出現位置の X（小さい順）
 */
function spawnXs(paths: LanePath[], anchorX: number, decks?: readonly number[]): number[] {
  const { world, spawner, spawned } = createScene(paths, decks);
  for (let i = 0; i <= 400; i++) {
    world.trafficRandom.next.mockReturnValue(i / 400);
    spawner.replenish({ x: anchorX, y: 100 });
  }
  return [...new Set(spawned.map((at) => at.x))].sort((a, b) => a - b);
}

/** 基準の位置から見て、車線のすべての点が出現できる距離に入る X */
const BESIDE = -SPAWN_MIN_DIST;

describe('高架の一般車を出す位置', () => {
  it('車線の端から 6m を空けて、12m おきに並べる', () => {
    expect(spawnXs([deckLane('a', 66)], BESIDE)).toEqual([6, 18, 30, 42, 54]);
    expect(spawnXs([deckLane('a', 60)], BESIDE)).toEqual([6, 18, 30, 42, 54]);
    // 4 か所しか無いので、1 台分の長さに足りない
    expect(spawnXs([deckLane('a', 59.9)], BESIDE)).toEqual([]);
    expect(spawnXs([deckLane('a', 72)], BESIDE)).toEqual([6, 18, 30, 42, 54, 66]);
  });

  it('プレイヤーに近すぎる所と、すぐに消える距離には出さない', () => {
    const outer = DESPAWN_DISTANCE - 10;
    const lanes = [deckLane('a', 3 * DESPAWN_DISTANCE)];
    const at = 6 + STEP * 15;
    for (const [distance, isSpawned] of [
      [SPAWN_MIN_DIST - 0.1, false],
      [SPAWN_MIN_DIST, true],
      [outer, true],
      [outer + 0.1, false],
    ] as const) {
      expect(spawnXs(lanes, at - distance).includes(at)).toBe(isSpawned);
    }
  });

  it('接続路・低い所のある車線・高さの分からない車線には出さない', () => {
    for (const extra of [{ kind: 'connector' as const }, { lifts: [DECK, 5.9] }, { lifts: undefined }]) {
      expect(spawnXs([deckLane('a', 120, extra)], BESIDE)).toEqual([]);
    }
    expect(spawnXs([deckLane('a', 66, { lifts: [6, 6] })], BESIDE, [6])).toHaveLength(5);
  });

  it('床版の無い所と、すぐ上に別の床版がある所には出さない', () => {
    expect(spawnXs([deckLane('a', 120)], BESIDE, [])).toEqual([]);
    expect(spawnXs([deckLane('a', 120)], BESIDE, [DECK, DECK + 5])).toEqual([]);
    expect(spawnXs([deckLane('a', 66)], BESIDE, [DECK, DECK + 6])).toHaveLength(5);
  });

  it('その位置の高さの目安で床版を探し、車線の向きと床版の高さで出す', () => {
    const points = [
      [0, 100],
      [60, 100],
      [120, 100],
    ];
    const lane = deckLane('a', 120, { points, cum: [0, 60, 120], lifts: [40, DECK, 40] } as never);
    const { world, spawner, spawned } = createScene([lane]);
    world.getGroundElevationAt.mockImplementation((x, _y, z) => {
      if (z === undefined) return 0;
      return x <= 60 === z < 20 ? DECK : 0;
    });
    world.trafficRandom.next.mockReturnValue(0);
    spawner.replenish({ x: BESIDE, y: 100 });
    expect(spawned).toEqual([{ category: expect.any(String), x: 6, y: 100, z: DECK, angle: 0, laneId: 'a' }]);
  });
});

describe('高架の一般車の台数と車種', () => {
  /**
   * すでに走っている車がいるときに、もう 1 台出すか
   * @param lanes 周りの長さ 60m の車線の数
   * @param cars 走っている車（上書きする項目）
   * @returns 出せば true
   */
  function adds(lanes: number, cars: Array<Partial<VehicleActor>>): boolean {
    const { world, spawner, spawned } = createScene(Array.from({ length: lanes }, (_, i) => deckLane('abc'[i], 60)));
    for (const [i, extra] of cars.entries()) {
      Object.assign(addNpcVehicle(world, `c${i}`, 'compact', 900, 100, 0, { laneId: 'a' }), extra);
    }
    spawner.replenish({ x: BESIDE, y: 100 });
    return spawned.length > 0;
  }

  it('車線 60m につき 1 台まで出す', () => {
    expect(adds(2, [{}])).toBe(true);
    expect(adds(2, [{}, {}])).toBe(false);
  });

  it('上限の台数を超えて出さない', () => {
    const cars = Array.from({ length: MAX_EXPRESSWAY_NPCS }, () => ({}));
    const { world, spawner, spawned } = createScene([deckLane('a', 600), deckLane('b', 600), deckLane('c', 600)]);
    for (const i of cars.keys()) addNpcVehicle(world, `c${i}`, 'compact', 1500, 100, 0, { laneId: 'a' });
    spawner.replenish({ x: BESIDE, y: 100 });
    expect(spawned).toEqual([]);
  });

  it('プレイヤーの車・残骸・街の車は台数に数えない', () => {
    expect(adds(1, [{}])).toBe(false);
    expect(adds(1, [{ isNpc: false }])).toBe(true);
    expect(adds(1, [{ exploded: true }])).toBe(true);
    expect(adds(1, [{ aiDriver: undefined }])).toBe(true);
  });

  it('見えている所と、走れる範囲の外には出さない', () => {
    const { world, spawner, spawned } = createScene([deckLane('a', 120)]);
    world.isOutsideAllPlayersVisibility.mockReturnValue(false);
    spawner.replenish({ x: BESIDE, y: 100 });
    expect(spawned).toEqual([]);
    world.isOutsideAllPlayersVisibility.mockReturnValue(true);
    world.map.playableBounds = { hasBorder: true, minX: 500, minY: 0, maxX: 900, maxY: 200 };
    spawner.replenish({ x: BESIDE, y: 100 });
    expect(spawned).toEqual([]);
  });

  it('広告トラックを除く、高速道路に入れる一般車から選ぶ', () => {
    const { world, spawner, spawned } = createScene([deckLane('a', 120)]);
    for (let i = 0; i < 400; i++) {
      world.trafficRandom.next.mockReturnValue(i / 400);
      spawner.replenish({ x: BESIDE, y: 100 });
    }
    const usable = (Object.keys(VEHICLES) as VehicleCategory[]).filter((c) => canUseExpressway(c));
    expect(usable).toContain('adtruck');
    expect(new Set(spawned.map((at) => at.category))).toEqual(new Set(usable.filter((c) => c !== 'adtruck')));
  });

  it('高速道路の無いマップでは何もしない', () => {
    const { world, spawner, spawned } = createScene([]);
    Object.assign(world, { expresswayLanes: null });
    spawner.replenish({ x: BESIDE, y: 100 });
    expect(spawned).toEqual([]);
  });
});

describe('マップの端まで走り切った車', () => {
  it.each([
    ['終わりから 8m 未満', 112.1, {}, true],
    ['終わりから 8m ちょうど', 112, {}, false],
    ['先の車線がある', 119, { next: ['b'] }, false],
  ])('%s（X=%f）', (_name, x, extra, expected) => {
    const { world, spawner } = createScene([deckLane('a', 120, extra)]);
    expect(spawner.hasReachedEnd(addNpcVehicle(world, 'v', 'compact', x, 100, 0, { laneId: 'a' }))).toBe(expected);
  });
});
