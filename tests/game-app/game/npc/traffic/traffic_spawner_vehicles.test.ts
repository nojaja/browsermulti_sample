import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SPAWN_MAX_DIST } from '../../../../../src/game-app/game/config/npcConfig';
import { VEHICLES, type VehicleCategory } from '../../../../../src/game-app/game/constants';
import { pickRandomTileAroundAnchor } from '../../../../../src/game-app/game/npc/traffic/driving/TrafficSteering';
import type { VehicleActor } from '../../../../../src/game-app/game/VehicleActor';
import type { MapZone } from '../../../../../src/map/MapData';
import { TileType } from '../../../../../src/map/MapTypes';
import {
  addNpcVehicle,
  createEverywhereLaneNetwork,
  createSpawnerHarness,
  internals,
  makeZone,
  SPAWNER_ANCHOR,
  type SpawnerHarness,
  STUB_TILE,
} from '../../../../helpers/world/trafficStubWorld';

/** プレイヤー（スポーンの基準点）の位置 */
const ANCHOR = SPAWNER_ANCHOR;
/** ゾーンを作る */
const zone = makeZone;

/**
 * 既存の NPC 車両を count 台置く。
 * @param h ハーネス
 * @param count 台数
 * @param category 車種
 * @param prefix ID 接頭辞
 * @returns 車両
 */
function populate(
  h: SpawnerHarness,
  count: number,
  category: VehicleCategory = 'taxi',
  prefix = 'pre',
): VehicleActor[] {
  return Array.from({ length: count }, (_, i) =>
    addNpcVehicle(h.world, `${prefix}_${i}`, category, ANCHOR.x, ANCHOR.y + i * 0.01),
  );
}

/**
 * スポーンされた車種の列。
 * @param h ハーネス
 * @returns 車種
 */
function spawnedCategories(h: SpawnerHarness): VehicleCategory[] {
  return h.spawnFn.mock.calls.map((c) => c[0] as VehicleCategory);
}

describe('TrafficSpawner: ゾーンと車種の抽選', () => {
  let h: SpawnerHarness;

  beforeEach(() => {
    h = createSpawnerHarness();
  });

  it('座標を含むゾーンを返し、どのゾーンにも入らなければ先頭のゾーン、ゾーンが無ければ null', () => {
    expect(h.spawner.getMapZoneAt(1, 1)).toBeNull();
    const a = zone({ id: 'a', rect: { x: 0, y: 0, w: 10, h: 10 } });
    const b = zone({ id: 'b', rect: { x: 10, y: 20, w: 10, h: 10 } });
    h.world.map.mapZones.push(a, b);
    expect(h.spawner.getMapZoneAt(10, 20)).toBe(b);
    expect(h.spawner.getMapZoneAt(19.99, 29.99)).toBe(b);
    expect(h.spawner.getMapZoneAt(20, 25)).toBe(a);
    expect(h.spawner.getMapZoneAt(15, 30)).toBe(a);
    expect(h.spawner.getMapZoneAt(9.99, 25)).toBe(a);
    expect(h.spawner.getMapZoneAt(15, 19.99)).toBe(a);
    expect(h.spawner.getMapZoneAt(100, 100)).toBe(a);
  });

  /**
   * 比率 100/200/300/400 のゾーン。
   * @returns ゾーン
   */
  function mixed(): MapZone {
    return zone({ good_car_ratio: 100, bad_car_ratio: 200, police_car_ratio: 300, hansya_car_ratio: 400 });
  }

  /**
   * バケットの車種一覧。
   * @param bucket バケット
   * @returns 車種
   */
  function pool(bucket: string): VehicleCategory[] {
    return (Object.keys(VEHICLES) as VehicleCategory[]).filter((c) => VEHICLES[c].trafficBucket === bucket);
  }

  it.each([
    [0.05, 'good_car'],
    [0.0999, 'good_car'],
    [0.1, 'bad_car'],
    [0.2999, 'bad_car'],
    [0.3, 'police'],
    [0.5999, 'police'],
    [0.6, 'hansya_car'],
    [0.99, 'hansya_car'],
    [1.05, 'good_car'],
  ])('乱数 %d ではゾーン比率に応じて %s の車種を選ぶ', (roll, bucket) => {
    const cat = h.spawner.pickCategoryForZone(mixed(), roll);
    expect(VEHICLES[cat].trafficBucket).toBe(bucket);
  });

  it('バケット内の車種は乱数の百分率で選ぶ', () => {
    const good = pool('good_car');
    expect(h.spawner.pickCategoryForZone(mixed(), 0.05)).toBe(good[Math.floor((0.05 * 100) % good.length)]);
    const bad = pool('bad_car');
    expect(h.spawner.pickCategoryForZone(mixed(), 0.27)).toBe(bad[Math.floor((0.27 * 100) % bad.length)]);
  });

  it('ゾーンが無い、または比率の合計が 0 ならセダン', () => {
    expect(h.spawner.pickCategoryForZone(null, 0.5)).toBe('taxi');
    expect(
      h.spawner.pickCategoryForZone(
        zone({ good_car_ratio: 0, bad_car_ratio: 0, police_car_ratio: 0, hansya_car_ratio: 0 }),
        0.5,
      ),
    ).toBe('taxi');
  });

  it('1 サイクルの試行回数は密度に比例して均等に配り、上限を超えない', () => {
    const counts = [0, 1, 2, 3, 4].map((c) => h.spawner.getSpawnAttemptsForCycle(200, 6, c));
    expect(counts).toEqual([1, 1, 1, 1, 2]);
    expect(h.spawner.getSpawnAttemptsForCycle(0, 6, 3)).toBe(0);
    expect(h.spawner.getSpawnAttemptsForCycle(5000, 6, 3)).toBe(6);
    expect(h.spawner.getSpawnAttemptsForCycle(-5, 6, 3)).toBe(0);
  });
});

describe('TrafficSpawner: ゾーン密度による車両補充', () => {
  let h: SpawnerHarness;

  beforeEach(() => {
    h = createSpawnerHarness();
    h.world.addPlayer('p1', ANCHOR.x, ANCHOR.y);
  });

  it('密度 1000 なら 1 サイクルで 6 台を、基準プレイヤー周囲の決まった道路タイルへ出す', () => {
    const z = zone();
    h.world.map.mapZones.push(z);
    h.manager.seq = 3;
    h.spawner.manageTrafficPopulation();
    expect(h.spawnFn).toHaveBeenCalledTimes(6);
    h.spawnFn.mock.calls.forEach((call, vIdx) => {
      const seed = 3 + vIdx * 17;
      const t = pickRandomTileAroundAnchor(h.world.asWorld(), ANCHOR, seed, 0, 1.618, 13, 7, SPAWN_MAX_DIST)!;
      expect(call[1]).toBe((t.tx + 0.5) * STUB_TILE);
      expect(call[2]).toBe((t.ty + 0.5) * STUB_TILE);
      expect(call[3]).toBe(0);
      expect(call[4]).toBeUndefined();
      expect(call[5]).toBe(true);
      expect(call[0]).toBe(h.spawner.pickCategoryForZone(z, ((seed + 1) * 0.37) % 1));
    });
  });

  it('次のサイクルまで 0.6 秒待つ', () => {
    h.world.map.mapZones.push(zone());
    h.spawner.manageTrafficPopulation();
    h.spawner.manageTrafficPopulation();
    expect(h.spawnFn).toHaveBeenCalledTimes(6);
    h.spawner.tickSpawnTimer(0.5);
    h.spawner.manageTrafficPopulation();
    expect(h.spawnFn).toHaveBeenCalledTimes(6);
    h.spawner.tickSpawnTimer(0.1);
    h.spawner.manageTrafficPopulation();
    expect(h.spawnFn).toHaveBeenCalledTimes(12);
  });

  it('サイクル番号は 1 ずつ進む（密度 200 で 1, 1, …）', () => {
    h.world.map.mapZones.push(zone({ car_density: 200 }));
    h.spawner.manageTrafficPopulation();
    expect(h.spawnFn).toHaveBeenCalledTimes(1);
    h.spawner.tickSpawnTimer(0.6);
    h.spawner.manageTrafficPopulation();
    expect(h.spawnFn).toHaveBeenCalledTimes(2);
  });

  it('生存プレイヤーがいなければ何もしない', () => {
    h.world.players.get('p1')!.alive = false;
    h.world.map.mapZones.push(zone());
    const far = addNpcVehicle(h.world, 'far', 'taxi', 239, 239);
    h.spawner.manageTrafficPopulation();
    expect(h.spawnFn).not.toHaveBeenCalled();
    expect(h.world.vehicles.has(far.id)).toBe(true);
  });

  it('ゾーンが無ければ密度 500（3 台）として扱う', () => {
    h.spawner.manageTrafficPopulation();
    expect(h.spawnFn).toHaveBeenCalledTimes(3);
  });

  it('ゾーン密度に応じた上限台数（密度 500 なら 27 台）まで補充する', () => {
    h.world.map.mapZones.push(zone({ car_density: 500 }));
    populate(h, 25);
    h.spawner.manageTrafficPopulation();
    expect(h.spawnFn).toHaveBeenCalledTimes(2);
  });

  it('全体の上限 54 台に達していれば補充しない', () => {
    h.world.map.mapZones.push(zone());
    populate(h, 53);
    h.spawner.manageTrafficPopulation();
    expect(h.spawnFn).toHaveBeenCalledTimes(1);
  });

  it('ロードブロック・爆発済み・プレイヤーの車・追跡中のパトカーは台数に数えない', () => {
    h.world.map.mapZones.push(zone({ car_density: 500 }));
    populate(h, 25);
    for (const v of populate(h, 2, 'police', 'rb')) v.isRoadblock = true;
    for (const v of populate(h, 2, 'taxi', 'ex')) v.exploded = true;
    for (const v of populate(h, 2, 'taxi', 'pl')) v.isNpc = false;
    for (const v of populate(h, 2, 'police', 'ch')) v.policeTargetId = 'p1';
    h.spawner.manageTrafficPopulation();
    expect(h.spawnFn).toHaveBeenCalledTimes(2);
  });

  it('密度 0 のゾーンでは出さない', () => {
    h.world.map.mapZones.push(zone({ car_density: 0 }));
    h.spawner.manageTrafficPopulation();
    expect(h.spawnFn).not.toHaveBeenCalled();
  });

  it('見えている場所・道路以外・トンネル遮断のタイルには出さない', () => {
    h.world.map.mapZones.push(zone({ car_density: 1000 }));
    h.world.outsideVisibilityAt = vi.fn(() => false);
    h.spawner.manageTrafficPopulation();
    expect(h.spawnFn).not.toHaveBeenCalled();
    h.world.outsideVisibilityAt = vi.fn(() => true);
    h.world.map.tiles.fill(TileType.SIDEWALK);
    h.spawner.tickSpawnTimer(1);
    h.spawner.manageTrafficPopulation();
    expect(h.spawnFn).not.toHaveBeenCalled();
    h.world.map.tiles.fill(TileType.ROAD);
    h.world.map.tunnelBlockers.fill(1);
    h.spawner.tickSpawnTimer(1);
    h.spawner.manageTrafficPopulation();
    expect(h.spawnFn).not.toHaveBeenCalled();
  });

  it('1 台につき最大 8 回までスポーン位置を探す', () => {
    h.world.map.mapZones.push(zone({ car_density: 1000 }));
    const seen: number[] = [];
    h.world.outsideVisibilityAt = vi.fn((x) => {
      seen.push(x);
      return seen.length === 8;
    });
    h.spawner.manageTrafficPopulation();
    expect(h.spawnFn).toHaveBeenCalledTimes(1);
    // 最初のサイクル・最初の試行のシード（サイクル番号 0 + 試行番号 0 × 17 + 7）
    const seed = 7;
    const t = pickRandomTileAroundAnchor(h.world.asWorld(), ANCHOR, seed, 7, 1.618, 13, 7, SPAWN_MAX_DIST)!;
    expect(h.spawnFn.mock.calls[0][1]).toBe((t.tx + 0.5) * STUB_TILE);
    expect(seen.length).toBe(8 + 5 * 8);
  });

  it.each([
    { label: '車線網が無い', network: null },
    { label: '近くに車線が無い', network: { nearestLane: vi.fn(() => null) } },
  ])('$label なら道路タイルの上でも一般車を出さない', ({ network }) => {
    h.world.laneNetwork = network;
    h.world.map.mapZones.push(zone());
    h.spawner.manageTrafficPopulation();
    expect(h.spawnFn).not.toHaveBeenCalled();
  });

  it('タイルの矢印ではなく車線の向きを初期の向きにする', () => {
    h.world.laneNetwork = createEverywhereLaneNetwork(Math.PI / 2);
    h.world.map.mapZones.push(zone());
    h.spawner.manageTrafficPopulation();
    expect(h.spawnFn.mock.calls[0][3]).toBeCloseTo(Math.PI / 2, 9);
  });
});

describe('TrafficSpawner: 巡回パトカーの補充条件', () => {
  let h: SpawnerHarness;

  beforeEach(() => {
    h = createSpawnerHarness();
    h.world.map.mapZones.push(zone({ car_density: 500, good_car_ratio: 0, police_car_ratio: 1000 }));
    h.world.addPlayer('p1', ANCHOR.x, ANCHOR.y);
  });

  it('巡回パトカーは 2 台まで（既存 1 台なら 1 台だけパトカー、残りはセダン）', () => {
    const pc = addNpcVehicle(h.world, 'pc', 'police', ANCHOR.x, ANCHOR.y);
    pc.isPoliceNpc = true;
    h.spawner.manageTrafficPopulation();
    expect(spawnedCategories(h)).toEqual(['police', 'taxi', 'taxi']);
  });

  it('既存のパトカーが無ければ 2 台目まではパトカー', () => {
    h.spawner.manageTrafficPopulation();
    expect(spawnedCategories(h)).toEqual(['police', 'police', 'taxi']);
  });

  it('手配中のプレイヤーが 1 人でもいればパトカーを出さない', () => {
    const p2 = h.world.addPlayer('p2', ANCHOR.x + 1, ANCHOR.y);
    p2.wantedLevel = 1;
    h.spawner.manageTrafficPopulation();
    expect(spawnedCategories(h)).toEqual(['taxi', 'taxi', 'taxi']);
  });

  it('パトカー以外の車種は、手配中でも選ばれた車種のまま出し、パトカーの台数にも数えない', () => {
    const pick = vi.spyOn(h.spawner, 'pickCategoryForZone');
    pick.mockReturnValueOnce('sports').mockReturnValueOnce('sports').mockReturnValueOnce('police');
    h.spawner.manageTrafficPopulation();
    expect(spawnedCategories(h)).toEqual(['sports', 'sports', 'police']);
    pick.mockReturnValue('sports');
    h.world.players.get('p1')!.wantedLevel = 2;
    h.spawner.tickSpawnTimer(0.6);
    h.spawner.manageTrafficPopulation();
    expect(spawnedCategories(h).slice(3)).toEqual(['sports', 'sports', 'sports']);
  });

  it('手配度 0 ならパトカーを出す（手配度は最大値で判定する）', () => {
    const p2 = h.world.addPlayer('p2', ANCHOR.x + 1, ANCHOR.y);
    p2.wantedLevel = 0;
    h.world.players.get('p1')!.wantedLevel = 0;
    h.spawner.manageTrafficPopulation();
    expect(spawnedCategories(h)[0]).toBe('police');
  });

  it('手配度は全プレイヤーの最大値で判定する（基準プレイヤーが手配中で他が 0 でも出さない）', () => {
    h.world.players.get('p1')!.wantedLevel = 2;
    h.world.addPlayer('p2', ANCHOR.x + 1, ANCHOR.y).wantedLevel = 0;
    h.spawner.manageTrafficPopulation();
    expect(spawnedCategories(h)).toEqual(['taxi', 'taxi', 'taxi']);
  });

  it('既存の NPC 車両のうちパトカーだけを巡回パトカーの台数に数える', () => {
    populate(h, 2);
    h.spawner.manageTrafficPopulation();
    expect(spawnedCategories(h)).toEqual(['police', 'police', 'taxi']);
  });
});

describe('TrafficSpawner: バイオーム設定による補充', () => {
  let h: SpawnerHarness;

  beforeEach(() => {
    h = createSpawnerHarness();
    h.world.biome = 'shibuya_neon';
    h.world.addPlayer('p1', ANCHOR.x, ANCHOR.y);
  });

  /**
   * バイオーム設定を置く。
   * @param cfg 設定
   */
  function biome(cfg: Record<string, unknown>): void {
    h.world.map.biomeSpawns = { shibuya_neon: { car_density: 500, ped_density: 500, ...cfg } };
  }

  /**
   * スポーンした車種のバケット列。
   * @returns バケット
   */
  function buckets(): string[] {
    return spawnedCategories(h).map((c) => VEHICLES[c].trafficBucket ?? 'none');
  }

  it('車種別の目標台数まで順に補充する', () => {
    biome({ car_counts: { good_car: 2, bad_car: 1, police: 0, hansya_car: 1 } });
    h.spawner.manageTrafficPopulation();
    expect(buckets()).toEqual(['good_car', 'good_car', 'bad_car', 'hansya_car']);
  });

  it('パトカーも補充し、1 回の補充は 6 台まで', () => {
    biome({ car_counts: { good_car: 2, bad_car: 1, police: 1, hansya_car: 5 } });
    h.spawner.manageTrafficPopulation();
    expect(buckets()).toEqual(['good_car', 'good_car', 'bad_car', 'police', 'hansya_car', 'hansya_car']);
  });

  it('既にいる台数を差し引き、全体の上限 54 台を超えない', () => {
    biome({ car_counts: { good_car: 3, bad_car: 5, police: 0, hansya_car: 0 } });
    populate(h, 1, 'sports', 'good');
    populate(h, 50, 'bus', 'bus');
    h.spawner.manageTrafficPopulation();
    expect(buckets()).toEqual(['good_car', 'good_car', 'bad_car']);
  });

  it('ロードブロック・爆発済み・プレイヤーの車・追跡中の車両は台数に数えない', () => {
    biome({ car_counts: { good_car: 2, bad_car: 0, police: 0, hansya_car: 0 } });
    for (const v of populate(h, 1, 'sports', 'rb')) v.isRoadblock = true;
    for (const v of populate(h, 1, 'sports', 'ex')) v.exploded = true;
    for (const v of populate(h, 1, 'sports', 'pl')) v.isNpc = false;
    populate(h, 53, 'bus', 'bus');
    for (const v of populate(h, 1, 'bus', 'ch')) v.policeTargetId = 'p1';
    h.spawner.manageTrafficPopulation();
    expect(buckets()).toEqual(['good_car']);
  });

  it('反社勢の組員を出さないバイオームでは反社勢の車も出さない', () => {
    biome({ car_counts: { good_car: 0, bad_car: 0, police: 0, hansya_car: 2 }, ped_counts: { hansya_member: 0 } });
    h.spawner.manageTrafficPopulation();
    expect(h.spawnFn).not.toHaveBeenCalled();
  });

  it('組員数の指定が 0 でなければ反社勢の車を出す', () => {
    biome({ car_counts: { good_car: 0, bad_car: 0, police: 0, hansya_car: 1 }, ped_counts: { hansya_member: 1 } });
    h.spawner.manageTrafficPopulation();
    expect(buckets()).toEqual(['hansya_car']);
  });

  it('バイオーム・ゾーンの密度が 0 なら出さない', () => {
    biome({ car_density: 0, car_counts: { good_car: 2, bad_car: 0, police: 0, hansya_car: 0 } });
    h.spawner.manageTrafficPopulation();
    expect(h.spawnFn).not.toHaveBeenCalled();
    biome({ car_counts: { good_car: 2, bad_car: 0, police: 0, hansya_car: 0 } });
    h.world.map.mapZones.push(zone({ car_density: 0 }));
    h.spawner.tickSpawnTimer(1);
    h.spawner.manageTrafficPopulation();
    expect(h.spawnFn).not.toHaveBeenCalled();
  });

  it('台数指定のバケット車種は乱数で選ぶ', () => {
    biome({ car_counts: { good_car: 1, bad_car: 0, police: 0, hansya_car: 0 } });
    h.manager.seq = 4;
    h.spawner.manageTrafficPopulation();
    const good = (Object.keys(VEHICLES) as VehicleCategory[]).filter((c) => VEHICLES[c].trafficBucket === 'good_car');
    const roll = ((4 + 1) * 0.37) % 1;
    expect(spawnedCategories(h)).toEqual([good[Math.floor((roll * 100) % good.length)]]);
  });

  it('位置が見つからなければそのバケットの補充をやめる（8 回探す）', () => {
    biome({ car_counts: { good_car: 2, bad_car: 1, police: 0, hansya_car: 0 } });
    let probes = 0;
    h.world.outsideVisibilityAt = vi.fn(() => {
      probes += 1;
      return probes > 8;
    });
    h.spawner.manageTrafficPopulation();
    expect(buckets()).toEqual(['bad_car']);
  });

  it('ゾーン密度方式でもバイオームの密度と倍率を使う', () => {
    h.world.map.mapZones.push(zone({ car_density: 1000 }));
    biome({ car_density: 250, car_multiplier: 2 });
    h.spawner.manageTrafficPopulation();
    expect(h.spawnFn).toHaveBeenCalledTimes(3);
  });

  it('倍率は 0 未満にならず、0.5 なら密度が半分になる', () => {
    biome({ car_density: 1000, car_multiplier: 0.5 });
    h.spawner.manageTrafficPopulation();
    expect(h.spawnFn).toHaveBeenCalledTimes(3);
  });

  it('密度方式の上限台数も倍率をかけた密度で決まる（250 → 14 台）', () => {
    biome({ car_density: 250, car_multiplier: 1 });
    populate(h, 13);
    h.spawner.manageTrafficPopulation();
    expect(h.spawnFn).toHaveBeenCalledTimes(1);
  });

  it('ゾーンが無いバイオームでは既定の比率（良 350・悪 400・警 100）を使う', () => {
    biome({ car_density: 1000 });
    h.manager.seq = 0;
    h.spawner.manageTrafficPopulation();
    const expectedZone = zone({
      good_car_ratio: 350,
      bad_car_ratio: 400,
      police_car_ratio: 100,
      hansya_car_ratio: 0,
    });
    h.spawnFn.mock.calls.forEach((call, vIdx) => {
      const seed = vIdx * 17;
      let cat = h.spawner.pickCategoryForZone(expectedZone, ((seed + 1) * 0.37) % 1);
      if (cat === 'police' || cat === 'adtruck') cat = call[0] as VehicleCategory;
      expect(call[0]).toBe(cat);
    });
  });

  it('バイオームの比率はゾーンの比率より優先する', () => {
    h.world.map.mapZones.push(zone({ car_density: 1000, good_car_ratio: 0, bad_car_ratio: 0, hansya_car_ratio: 1000 }));
    biome({ car_density: 1000, good_car_ratio: 1000, hansya_car_ratio: 0 });
    h.spawner.manageTrafficPopulation();
    expect(new Set(spawnedCategories(h).map((c) => VEHICLES[c].trafficBucket))).toEqual(new Set(['good_car']));
  });
});

describe('TrafficSpawner: バイオームとゾーンの合成 (resolveEffectiveZone)', () => {
  /** テストから呼ぶ内部メソッド */
  interface ZoneInternals {
    resolveEffectiveZone(zone: MapZone | null, biomeSpawn?: Record<string, unknown>): MapZone | null;
  }

  it.each([
    { label: '組員 0 人', pedCounts: { hansya_member: 0 }, hansya: 0 },
    { label: '組員 2 人', pedCounts: { hansya_member: 2 }, hansya: 500 },
    { label: '人数指定なし', pedCounts: undefined, hansya: 500 },
  ])('ゾーンの無いバイオームは既定ゾーンを基にし、$label なら反社勢の車の比率は $hansya', ({ pedCounts, hansya }) => {
    const z = internals<ZoneInternals>(createSpawnerHarness().spawner).resolveEffectiveZone(null, {
      car_density: 300,
      ped_density: 200,
      hansya_car_ratio: 500,
      ped_counts: pedCounts,
    });
    expect(z).toMatchObject({
      id: 'biome_default',
      name: 'biome_default',
      car_density: 300,
      ped_density: 200,
      hansya_car_ratio: hansya,
    });
  });
});

describe('TrafficSpawner: 宣伝トラックの制限', () => {
  let h: SpawnerHarness;

  beforeEach(() => {
    h = createSpawnerHarness();
  });

  /**
   * 宣伝トラックを出せるか。
   * @param x X
   * @param y Y
   * @returns 出せれば true
   */
  function canSpawn(x: number, y: number): boolean {
    return internals<{ canSpawnAdtruckAt(x: number, y: number): boolean }>(h.spawner).canSpawnAdtruckAt(x, y);
  }

  it('既存のトラックから 200m 以上離れていれば出せ、200m 未満なら出せない', () => {
    addNpcVehicle(h.world, 'a1', 'adtruck', 0, 0);
    addNpcVehicle(h.world, 's', 'taxi', 10, 0);
    expect(canSpawn(200, 0)).toBe(true);
    expect(canSpawn(0, 199.9)).toBe(false);
  });

  it('マップ全体で 2 台までで、爆発済みのトラックは数えない', () => {
    addNpcVehicle(h.world, 'a1', 'adtruck', 0, 0);
    expect(canSpawn(500, 500)).toBe(true);
    addNpcVehicle(h.world, 'a2', 'adtruck', 1000, 0);
    expect(canSpawn(500, 500)).toBe(false);
    h.world.vehicles.get('a2')!.exploded = true;
    expect(canSpawn(500, 500)).toBe(true);
  });

  it('トラックが無ければ出せる', () => {
    expect(canSpawn(0, 0)).toBe(true);
  });

  /**
   * 最初のスポーンが宣伝トラックになる seq を探す。
   * @param rollOf seq から乱数を得る関数
   * @returns seq
   */
  function seqForAdtruck(rollOf: (seq: number) => number): number {
    return seqForBadCar(rollOf, (c) => c === 'adtruck');
  }

  /**
   * 最初のスポーンの悪い車バケットの抽選結果が条件を満たす seq を探す。
   * @param rollOf seq から乱数を得る関数
   * @param accept 抽選された車種の条件
   * @returns seq
   */
  function seqForBadCar(rollOf: (seq: number) => number, accept: (c: VehicleCategory) => boolean): number {
    const bad = (Object.keys(VEHICLES) as VehicleCategory[]).filter((c) => VEHICLES[c].trafficBucket === 'bad_car');
    for (let seq = 0; seq < 500; seq++) {
      if (accept(bad[Math.floor((rollOf(seq) * 100) % bad.length)])) return seq;
    }
    throw new Error('見つからない');
  }

  it('近くにトラックがいても、悪い車バケットの宣伝トラック以外の車種はそのまま出す（台数方式）', () => {
    h.world.addPlayer('p1', ANCHOR.x, ANCHOR.y);
    addNpcVehicle(h.world, 'a1', 'adtruck', ANCHOR.x, ANCHOR.y);
    h.world.biome = 'b';
    h.world.map.biomeSpawns = {
      b: { car_density: 500, ped_density: 0, car_counts: { good_car: 0, bad_car: 2, police: 0, hansya_car: 0 } },
    };
    h.manager.seq = seqForBadCar(
      (seq) => ((seq + 1) * 0.37) % 1,
      (c) => c !== 'adtruck' && c !== 'taxi',
    );
    h.spawner.manageTrafficPopulation();
    const first = spawnedCategories(h)[0];
    expect(first).not.toBe('taxi');
    expect(VEHICLES[first].trafficBucket).toBe('bad_car');
  });

  it('近くにトラックがいれば宣伝トラックの代わりにセダンを出す（密度方式）', () => {
    h.world.addPlayer('p1', ANCHOR.x, ANCHOR.y);
    h.world.map.mapZones.push(zone({ car_density: 1000 / 6, good_car_ratio: 0, bad_car_ratio: 1000 }));
    h.manager.seq = seqForAdtruck((seq) => ((seq + 1) * 0.37) % 1);
    h.spawner.manageTrafficPopulation();
    expect(spawnedCategories(h)).toEqual(['adtruck']);
    h.world.vehicles.clear();
    addNpcVehicle(h.world, 'a1', 'adtruck', ANCHOR.x, ANCHOR.y);
    h.spawnFn.mockClear();
    h.spawner.tickSpawnTimer(1);
    h.spawner.manageTrafficPopulation();
    expect(spawnedCategories(h)).toEqual(['taxi']);
  });

  it('近くにトラックがいても宣伝トラック以外の車種はそのまま出す（密度方式・台数方式）', () => {
    h.world.addPlayer('p1', ANCHOR.x, ANCHOR.y);
    addNpcVehicle(h.world, 'a1', 'adtruck', ANCHOR.x, ANCHOR.y);
    h.world.map.mapZones.push(zone({ car_density: 1000 / 6, good_car_ratio: 0, hansya_car_ratio: 1000 }));
    h.spawner.manageTrafficPopulation();
    expect(spawnedCategories(h)).toEqual(['hansya_car']);
    h.spawnFn.mockClear();
    h.world.biome = 'b';
    h.world.map.biomeSpawns = {
      b: { car_density: 500, ped_density: 0, car_counts: { good_car: 0, bad_car: 0, police: 0, hansya_car: 2 } },
    };
    h.spawner.tickSpawnTimer(1);
    h.spawner.manageTrafficPopulation();
    expect(spawnedCategories(h)).toEqual(['hansya_car']);
  });

  it('近くにトラックがいれば宣伝トラックの代わりにセダンを出す（台数方式）', () => {
    h.world.addPlayer('p1', ANCHOR.x, ANCHOR.y);
    h.world.biome = 'b';
    h.world.map.biomeSpawns = {
      b: { car_density: 500, ped_density: 0, car_counts: { good_car: 0, bad_car: 2, police: 0, hansya_car: 0 } },
    };
    h.manager.seq = seqForAdtruck((seq) => ((seq + 1) * 0.37) % 1);
    h.spawner.manageTrafficPopulation();
    expect(spawnedCategories(h)[0]).toBe('adtruck');
    h.world.vehicles.clear();
    addNpcVehicle(h.world, 'a1', 'adtruck', ANCHOR.x, ANCHOR.y);
    h.spawnFn.mockClear();
    h.spawner.tickSpawnTimer(1);
    h.spawner.manageTrafficPopulation();
    expect(spawnedCategories(h)).toEqual(['taxi']);
  });
});
