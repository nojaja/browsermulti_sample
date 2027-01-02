import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PED_SPAWN_MAX_DIST } from '../../../../../src/game-app/game/config/npcConfig';
import type { NpcPedRole } from '../../../../../src/game-app/game/npc/NpcTypes';
import { pickRandomTileAroundAnchor } from '../../../../../src/game-app/game/npc/traffic/driving/TrafficSteering';
import { ROAD_ARROW_DOWN, TileType } from '../../../../../src/map/MapTypes';
import {
  addNpcVehicle,
  addPed,
  createSpawnerHarness,
  makeZone,
  SPAWNER_ANCHOR as ANCHOR,
  type SpawnerHarness,
  STUB_TILE,
} from '../../../../helpers/world/trafficStubWorld';

describe('TrafficSpawner: 遠くの NPC 車両のデスポーン', () => {
  let h: SpawnerHarness;

  beforeEach(() => {
    h = createSpawnerHarness();
    h.world.addPlayer('p1', 10, 10);
    h.world.map.mapZones.push(makeZone({ car_density: 0 }));
  });

  /**
   * p1 から真南へ dist [m] 離れた位置に NPC 車両を置く。
   * @param id ID
   * @param dist 距離
   * @returns 車両
   */
  function carAt(id: string, dist: number) {
    return addNpcVehicle(h.world, id, 'taxi', 10, 10 + dist);
  }

  it('最寄りの生存プレイヤーから 140m を超えた一般車は消え、140m ちょうどなら残る', () => {
    carAt('far', 140.01);
    carAt('edge', 140);
    h.spawner.manageTrafficPopulation();
    expect(h.world.vehicles.has('far')).toBe(false);
    expect(h.world.vehicles.has('edge')).toBe(true);
  });

  it('荷台を引く車が消えるときは、つないだ荷台も消える', () => {
    carAt('tractor', 200).attachedTrailerId = 'trailer';
    const trailer = carAt('trailer', 100);
    trailer.isNpc = false;
    h.spawner.manageTrafficPopulation();
    expect(h.world.vehicles.size).toBe(0);
  });

  it('距離は最も近いプレイヤーで測る（倒れたプレイヤーは数えない）', () => {
    h.world.addPlayer('p2', 210, 10);
    h.world.addPlayer('dead', 10, 150).alive = false;
    const v = addNpcVehicle(h.world, 'c', 'taxi', 60, 10);
    const w = addNpcVehicle(h.world, 'd', 'taxi', 10, 160);
    h.spawner.manageTrafficPopulation();
    expect(h.world.vehicles.has(v.id)).toBe(true);
    expect(h.world.vehicles.has(w.id)).toBe(false);
  });

  it('爆発済み・プレイヤーの車・緊急出動中・ロードブロック・撤収中の車両は距離では消さない', () => {
    carAt('ex', 200).exploded = true;
    carAt('pl', 200).isNpc = false;
    carAt('em', 200).aiDriver!.state = 'responding_emergency';
    carAt('rb', 200).isRoadblock = true;
    carAt('lv', 200).aiDriver!.state = 'leaving_scene';
    h.spawner.manageTrafficPopulation();
    expect([...h.world.vehicles.keys()].sort()).toEqual(['em', 'ex', 'lv', 'pl', 'rb']);
  });

  it('警察車両は 140m 以上離れて誰にも見えなければ消え、見えている間は残る', () => {
    const pc = carAt('pc', 140);
    pc.isPoliceNpc = true;
    h.world.outsideVisibilityAt = vi.fn(() => false);
    h.spawner.manageTrafficPopulation();
    expect(h.world.vehicles.has('pc')).toBe(true);
    h.world.outsideVisibilityAt = vi.fn(() => true);
    h.spawner.manageTrafficPopulation();
    expect(h.world.vehicles.has('pc')).toBe(false);
  });

  it('139.9m の警察車両は見えていなくても残る', () => {
    carAt('pc', 139.9).isPoliceNpc = true;
    h.spawner.manageTrafficPopulation();
    expect(h.world.vehicles.has('pc')).toBe(true);
  });

  it('警察の運転手が乗った車・警察車両はロードブロックでなくても警察の条件で判定する', () => {
    h.world.outsideVisibilityAt = vi.fn(() => false);
    const swat = carAt('swat', 141);
    swat.aiDriver!.role = 'swat';
    const pc = carAt('pc', 141);
    pc.isPoliceNpc = true;
    pc.aiDriver!.role = 'civilian';
    h.spawner.manageTrafficPopulation();
    expect(h.world.vehicles.has('swat')).toBe(true);
    expect(h.world.vehicles.has('pc')).toBe(true);
  });

  it('プレイ可能範囲の外で誰にも見えない車両は 55m 以上離れていれば消える', () => {
    h.world.map.playableBounds = { hasBorder: true, minX: 0, minY: 0, maxX: 60, maxY: 60 };
    carAt('out', 55);
    carAt('near', 54.9);
    h.spawner.manageTrafficPopulation();
    expect(h.world.vehicles.has('out')).toBe(false);
    expect(h.world.vehicles.has('near')).toBe(true);
  });

  it('プレイ可能範囲の外でも見えていれば 140m までは残る', () => {
    h.world.map.playableBounds = { hasBorder: true, minX: 0, minY: 0, maxX: 60, maxY: 60 };
    h.world.outsideVisibilityAt = vi.fn(() => false);
    carAt('out', 100);
    h.spawner.manageTrafficPopulation();
    expect(h.world.vehicles.has('out')).toBe(true);
  });
});

describe('TrafficSpawner: バス停付近の路線バス', () => {
  let h: SpawnerHarness;
  /** バス停のタイル */
  const STOP = { tx: 20, ty: 20 };

  beforeEach(() => {
    h = createSpawnerHarness();
    h.world.map.tiles.fill(TileType.SIDEWALK);
    h.world.map.facilityZones.push({ kind: 'church', x: 0, y: 0, radius: 3 });
    h.world.map.facilityZones.push({
      kind: 'bus_stop',
      x: h.world.center(STOP.tx),
      y: h.world.center(STOP.ty),
      radius: 3,
    });
    h.world.addPlayer('p1', h.world.center(STOP.tx), h.world.center(STOP.ty));
  });

  /**
   * スポーンしたバスの位置（タイル）。
   * @returns タイル座標の組
   */
  function spawnedTiles(): Array<[number, number]> {
    return h.spawnFn.mock.calls.map((c) => [Math.floor(c[1] / STUB_TILE), Math.floor(c[2] / STUB_TILE)]);
  }

  it('近い順（同じ距離ならリングの走査順）で最初に見つかった視界外の道路にバスを出す', () => {
    h.world.setRoad(23, 18, ROAD_ARROW_DOWN);
    h.world.setRoad(18, 17, ROAD_ARROW_DOWN);
    h.world.setRoad(25, 25, ROAD_ARROW_DOWN);
    h.spawner.trySpawnBusNearBusStop();
    expect(spawnedTiles()).toEqual([[18, 17]]);
    const call = h.spawnFn.mock.calls[0];
    expect(call[0]).toBe('bus');
    expect(call[1]).toBe(h.world.center(18));
    expect(call[2]).toBe(h.world.center(17));
    expect(call[3]).toBeCloseTo(Math.PI / 2, 9);
    expect(call[4]).toBe('bus_driver');
    expect(call[5]).toBe(true);
  });

  it.each([
    [[23, 18], 'リング右上側'],
    [[17, 22], 'リング左下側'],
    [[21, 23], 'リング下辺'],
    [[30, 20], '半径 10'],
  ])('道路が %j（%s）だけなら そこに出す', (tile) => {
    h.world.setRoad(tile[0], tile[1], ROAD_ARROW_DOWN);
    h.spawner.trySpawnBusNearBusStop();
    expect(spawnedTiles()).toEqual([tile]);
  });

  it('ほかの車両でふさがっている道路は飛ばし、次の道路に出す', () => {
    h.world.setRoad(18, 17, ROAD_ARROW_DOWN);
    h.world.setRoad(23, 23, ROAD_ARROW_DOWN);
    addNpcVehicle(h.world, 'parked', 'taxi', h.world.center(18), h.world.center(17));
    h.spawner.trySpawnBusNearBusStop();
    expect(spawnedTiles()).toEqual([[23, 23]]);
  });

  it('車線網の無いマップにはバスを出さない', () => {
    h.world.setRoad(23, 18, ROAD_ARROW_DOWN);
    h.world.laneNetwork = null;
    h.spawner.trySpawnBusNearBusStop();
    expect(h.spawnFn).not.toHaveBeenCalled();
  });

  it('半径 10 タイルより外・リングの内側（走査済み）は探さない', () => {
    h.world.setRoad(31, 20, ROAD_ARROW_DOWN);
    h.spawner.trySpawnBusNearBusStop();
    expect(h.spawnFn).not.toHaveBeenCalled();
  });

  it('見えている道路やトンネル遮断のタイルには出さない', () => {
    h.world.setRoad(23, 18, ROAD_ARROW_DOWN);
    h.world.setRoad(18, 17, ROAD_ARROW_DOWN);
    h.world.map.tunnelBlockers[h.world.idx(18, 17)] = 1;
    h.world.outsideVisibilityAt = vi.fn((x) => x !== h.world.center(23));
    h.spawner.trySpawnBusNearBusStop();
    expect(h.spawnFn).not.toHaveBeenCalled();
  });

  it('マップ端から 2 タイル以内には出さない', () => {
    const w = createSpawnerHarness();
    w.world.map.tiles.fill(TileType.SIDEWALK);
    w.world.map.facilityZones.push({ kind: 'bus_stop', x: w.world.center(5), y: w.world.center(5), radius: 3 });
    w.world.addPlayer('p1', w.world.center(5), w.world.center(5));
    w.world.setRoad(2, 5, ROAD_ARROW_DOWN);
    w.world.setRoad(5, 2, ROAD_ARROW_DOWN);
    w.spawner.trySpawnBusNearBusStop();
    expect(w.spawnFn).not.toHaveBeenCalled();
    w.world.setRoad(3, 5, ROAD_ARROW_DOWN);
    w.spawner.trySpawnBusNearBusStop();
    expect(w.spawnFn.mock.calls.map((c) => Math.floor(c[1] / STUB_TILE))).toEqual([3]);
  });

  it('マップの東端・南端から 2 タイル以内にも出さない', () => {
    const w = createSpawnerHarness();
    w.world.map.tiles.fill(TileType.SIDEWALK);
    w.world.map.facilityZones.push({ kind: 'bus_stop', x: w.world.center(54), y: w.world.center(54), radius: 3 });
    w.world.addPlayer('p1', w.world.center(54), w.world.center(54));
    w.world.setRoad(58, 54, ROAD_ARROW_DOWN);
    w.world.setRoad(54, 58, ROAD_ARROW_DOWN);
    w.spawner.trySpawnBusNearBusStop();
    expect(w.spawnFn).not.toHaveBeenCalled();
    w.world.setRoad(54, 57, ROAD_ARROW_DOWN);
    w.spawner.trySpawnBusNearBusStop();
    expect(w.spawnFn.mock.calls.map((c) => Math.floor(c[2] / STUB_TILE))).toEqual([57]);
  });

  it('稼働中のバスが 2 台以上ならもう出さない（爆発済みは数えない）', () => {
    h.world.setRoad(23, 18, ROAD_ARROW_DOWN);
    // 1 台目を出した後も、空いている道路が残る
    h.world.setRoad(18, 23, ROAD_ARROW_DOWN);
    addNpcVehicle(h.world, 'b1', 'bus', 0, 0);
    addNpcVehicle(h.world, 's1', 'taxi', 0, 0);
    addNpcVehicle(h.world, 'b2', 'bus', 0, 0).exploded = true;
    h.spawner.trySpawnBusNearBusStop();
    expect(h.spawnFn).toHaveBeenCalledTimes(1);
    h.spawner.trySpawnBusNearBusStop();
    expect(h.spawnFn).toHaveBeenCalledTimes(1);
  });

  it('バス停から 55m 未満に生存プレイヤーがいなければ出さない', () => {
    h.world.setRoad(23, 18, ROAD_ARROW_DOWN);
    const p = h.world.players.get('p1')!;
    p.x = h.world.center(STOP.tx) + 55;
    h.spawner.trySpawnBusNearBusStop();
    expect(h.spawnFn).not.toHaveBeenCalled();
    p.x = h.world.center(STOP.tx) + 33;
    p.y = h.world.center(STOP.ty) + 44;
    h.spawner.trySpawnBusNearBusStop();
    expect(h.spawnFn).not.toHaveBeenCalled();
    p.y = h.world.center(STOP.ty) + 43.9;
    p.alive = false;
    h.spawner.trySpawnBusNearBusStop();
    expect(h.spawnFn).not.toHaveBeenCalled();
    p.alive = true;
    h.spawner.trySpawnBusNearBusStop();
    expect(h.spawnFn).toHaveBeenCalledTimes(1);
  });

  it('バス停以外の施設の周りには出さない', () => {
    h.world.map.facilityZones.splice(1, 1);
    h.world.players.get('p1')!.x = 0;
    h.world.players.get('p1')!.y = 0;
    h.world.setRoad(3, 3, ROAD_ARROW_DOWN);
    h.spawner.trySpawnBusNearBusStop();
    expect(h.spawnFn).not.toHaveBeenCalled();
  });
});

describe('TrafficSpawner: 歩行者の補充（バイオームの人数指定）', () => {
  let h: SpawnerHarness;

  /**
   * 全面歩道の地図と、人数指定のバイオームを用意する。
   * @param counts ロール別の目標人数
   * @param prepare スポーナー生成前の処理
   */
  function setup(counts: Record<string, number>, prepare?: Parameters<typeof createSpawnerHarness>[0]): void {
    h = createSpawnerHarness((w) => {
      w.map.tiles.fill(TileType.SIDEWALK);
      prepare?.(w);
    });
    h.world.biome = 'b';
    h.world.map.biomeSpawns = {
      b: {
        car_density: 0,
        ped_density: 500,
        ped_counts: {
          civilian: 0,
          cop: 0,
          car_thief: 0,
          mugger: 0,
          side_by_side_walker: 0,
          hansya_member: 0,
          ...counts,
        },
      },
    };
    h.world.addPlayer('p1', ANCHOR.x, ANCHOR.y);
  }

  /**
   * スポーンした歩行者のロール。
   * @returns ロール
   */
  function spawnedRoles(): NpcPedRole[] {
    return h.manager.spawnPedestrian.mock.calls.map((c) => c[0] as NpcPedRole);
  }

  /**
   * pIdx 番目・attempt 回目の候補タイル。
   * @param pIdx スポーン番号
   * @param attempt 試行
   * @returns タイル
   */
  function tileFor(pIdx: number, attempt = 0) {
    const seed = h.manager.seq + pIdx * 23 + attempt + 5;
    return {
      seed,
      ...pickRandomTileAroundAnchor(h.world.asWorld(), ANCHOR, seed, attempt, 2.399, 11, 5, PED_SPAWN_MAX_DIST)!,
    };
  }

  it('ロールの順に目標人数まで出し、警官と組員は拳銃を持つ', () => {
    setup({ civilian: 2, cop: 1, hansya_member: 1 });
    h.manager.getHansyaZoneAt.mockReturnValue({ id: 'g7' });
    h.manager.seq = 2;
    h.spawner.manageTrafficPopulation();
    expect(spawnedRoles()).toEqual(['civilian', 'civilian', 'cop', 'hansya_member']);
    const calls = h.manager.spawnPedestrian.mock.calls;
    expect(calls.map((c) => c[4])).toEqual(['fist', 'fist', 'pistol', 'pistol']);
    expect(calls[3][3]).toBe('g7');
    calls.forEach((c, pIdx) => {
      const t = tileFor(pIdx);
      expect(c[1]).toBe((t.tx + 0.5) * STUB_TILE);
      expect(c[2]).toBe((t.ty + 0.5) * STUB_TILE);
    });
    const t0 = tileFor(0);
    expect(h.manager.pedManager.pickSidewalkWalkAngle).toHaveBeenNthCalledWith(1, t0.tx, t0.ty, t0.seed);
    expect(h.manager.pedestrians[0].angle).toBe(1.25);
  });

  it('組員以外は勢力ゾーンを調べず、ゾーンの勢力 ID を付ける', () => {
    setup({ civilian: 1, hansya_member: 1 });
    h.world.map.mapZones.push(makeZone({ ped_density: 500, hansyaId: 'hz' }));
    h.manager.getHansyaZoneAt.mockReturnValue({ id: 'g7' });
    h.spawner.manageTrafficPopulation();
    const calls = h.manager.spawnPedestrian.mock.calls;
    expect(calls.map((c) => c[3])).toEqual(['hz', 'g7']);
    expect(h.manager.getHansyaZoneAt).toHaveBeenCalledTimes(1);
  });

  it('組員の勢力ゾーンが見つからなければゾーンの勢力 ID を使う', () => {
    setup({ hansya_member: 1 });
    h.world.map.mapZones.push(makeZone({ ped_density: 500, hansyaId: 'hz' }));
    h.spawner.manageTrafficPopulation();
    expect(h.manager.spawnPedestrian.mock.calls[0][3]).toBe('hz');
  });

  it('生存中の同じロールの人数を差し引く（倒れた人・対象外のロールは数えない）', () => {
    setup({ civilian: 3, cop: 1 });
    addPed(h.manager, 'c1', 0, 0, 'civilian');
    addPed(h.manager, 'c2', 0, 0, 'civilian').alive = false;
    addPed(h.manager, 'f1', 0, 0, 'firefighter');
    addPed(h.manager, 'k1', 0, 0, 'cop');
    h.spawner.manageTrafficPopulation();
    expect(spawnedRoles()).toEqual(['civilian', 'civilian']);
  });

  it('全体の上限（スクランブル交差点の取り置きを除く）を超えない', () => {
    setup({ civilian: 10 });
    h.manager.reserve = 597;
    addPed(h.manager, 'f1', 0, 0, 'firefighter');
    addPed(h.manager, 'd', 0, 0, 'civilian').alive = false;
    h.spawner.manageTrafficPopulation();
    expect(spawnedRoles()).toEqual(['civilian', 'civilian']);
  });

  it('1 回の補充は 12 人まで', () => {
    setup({ civilian: 20 });
    h.spawner.manageTrafficPopulation();
    expect(spawnedRoles()).toHaveLength(12);
  });

  it('歩行者密度 0 のゾーンでは出さない', () => {
    setup({ civilian: 2 });
    h.world.map.mapZones.push(makeZone({ ped_density: 0 }));
    h.spawner.manageTrafficPopulation();
    expect(h.manager.spawnPedestrian).not.toHaveBeenCalled();
  });

  it('人数指定の無いバイオームでは出さない', () => {
    setup({ civilian: 2 });
    h.world.map.biomeSpawns = { b: { car_density: 0, ped_density: 500 } };
    h.spawner.manageTrafficPopulation();
    expect(h.manager.spawnPedestrian).not.toHaveBeenCalled();
  });

  it('公園にも出せるが、建物・塞がれた点・車道の上の歩道には出さない', () => {
    setup({ civilian: 1 });
    h.world.map.tiles.fill(TileType.PARK);
    h.world.roadSurfaces = { isRoad: vi.fn(() => true) };
    h.spawner.manageTrafficPopulation();
    expect(h.manager.spawnPedestrian).toHaveBeenCalledTimes(1);

    setup({ civilian: 1 });
    h.world.roadSurfaces = { isRoad: vi.fn(() => true) };
    h.spawner.manageTrafficPopulation();
    expect(h.manager.spawnPedestrian).not.toHaveBeenCalled();

    setup({ civilian: 1 });
    h.world.roadSurfaces = { isRoad: vi.fn(() => false) };
    h.world.blockedAt = vi.fn(() => true);
    h.spawner.manageTrafficPopulation();
    expect(h.manager.spawnPedestrian).not.toHaveBeenCalled();

    setup({ civilian: 1 });
    h.world.map.tiles.fill(TileType.BUILDING);
    h.spawner.manageTrafficPopulation();
    expect(h.manager.spawnPedestrian).not.toHaveBeenCalled();
  });

  it('1 人につき最大 16 回まで位置を探し、見えている位置には出さない', () => {
    setup({ civilian: 2 });
    let probes = 0;
    h.world.outsideVisibilityAt = vi.fn(() => {
      probes += 1;
      return probes === 16;
    });
    h.spawner.manageTrafficPopulation();
    expect(spawnedRoles()).toEqual(['civilian']);
    const t = tileFor(0, 15);
    expect(h.manager.spawnPedestrian.mock.calls[0][1]).toBe((t.tx + 0.5) * STUB_TILE);
    expect(probes).toBe(32);
  });

  /** 基準点から 20m の入口 */
  const ENTRANCE = { spawnX: ANCHOR.x + 20, spawnY: ANCHOR.y, angle: 0.7 };

  it('一般の歩行者は店の入口から外向きに出すことがある（警官は出さない）', () => {
    setup({ civilian: 1, cop: 1 }, (w) => w.streetEntrances.push(ENTRANCE));
    h.world.trafficRandom.next.mockReturnValue(0.1);
    h.spawner.manageTrafficPopulation();
    const calls = h.manager.spawnPedestrian.mock.calls;
    expect(calls[0]).toEqual(['civilian', ENTRANCE.spawnX, ENTRANCE.spawnY, undefined, 'fist']);
    expect(h.manager.pedestrians[0].angle).toBe(0.7);
    expect(calls[1][0]).toBe('cop');
    expect(calls[1][1]).not.toBe(ENTRANCE.spawnX);
  });

  it('入口から出した市民も 1 人と数え、続けて目標人数まで補充する', () => {
    setup({ civilian: 2 }, (w) => w.streetEntrances.push(ENTRANCE));
    h.world.trafficRandom.next.mockReturnValue(0.1);
    h.spawner.manageTrafficPopulation();
    expect(spawnedRoles()).toEqual(['civilian', 'civilian']);
    expect(h.manager.spawnPedestrian.mock.calls[0][1]).toBe(ENTRANCE.spawnX);
  });

  it('警官だけを補充するときは入口を使わない', () => {
    setup({ cop: 1 }, (w) => w.streetEntrances.push(ENTRANCE));
    h.world.trafficRandom.next.mockReturnValue(0.1);
    h.spawner.manageTrafficPopulation();
    expect(spawnedRoles()).toEqual(['cop']);
    expect(h.manager.spawnPedestrian.mock.calls[0][1]).not.toBe(ENTRANCE.spawnX);
  });

  it('入口から出さない乱数なら通常の位置に出す', () => {
    setup({ civilian: 1 }, (w) => w.streetEntrances.push(ENTRANCE));
    h.spawner.manageTrafficPopulation();
    const t = tileFor(0);
    expect(h.manager.spawnPedestrian.mock.calls[0][1]).toBe((t.tx + 0.5) * STUB_TILE);
  });

  it('入口の前が塞がれていれば通常の位置に出す', () => {
    setup({ civilian: 1 }, (w) => w.streetEntrances.push(ENTRANCE));
    h.world.trafficRandom.next.mockReturnValue(0.1);
    h.world.blockedAt = vi.fn((x) => x === ENTRANCE.spawnX);
    h.spawner.manageTrafficPopulation();
    expect(h.world.isPointBlocked).toHaveBeenCalledWith(ENTRANCE.spawnX, ENTRANCE.spawnY, 0.35);
    expect(h.manager.spawnPedestrian.mock.calls[0][1]).not.toBe(ENTRANCE.spawnX);
  });
});
