import { describe, expect, it } from 'vitest';
import { VEHICLES, type VehicleCategory, WANTED_LEVELS } from '../src/game/constants';
import { WorldState } from '../src/game/WorldState';
import {
  generateCityMap,
  type MapZone,
  ROAD_ARROW_DOWN,
  ROAD_ARROW_LEFT,
  ROAD_ARROW_RIGHT,
  ROAD_ARROW_UP,
  TileType,
} from '../src/map/MapData';
import { getCachedV3MapProject } from '../src/map/V3RuntimeBridge';

describe('npc_vehicle_ai_spec.md §1-§2, §4: 車両定数・MAP_ZONE・道路緑矢印・機能ゾーン', () => {
  it('特殊・公共交通・勢力・軍隊車両カテゴリがすべて定義されている', () => {
    const addedCats: VehicleCategory[] = [
      'bus',
      'taxi',
      'tv_van',
      'agent_car',
      'tank',
      'apc',
      'land_roamer',
      'armed_land_roamer',
      'hansya_car',
    ];
    for (const cat of addedCats) {
      expect(VEHICLES[cat]).toBeDefined();
      expect(VEHICLES[cat].maxSpeed).toBeGreaterThan(0);
      expect(VEHICLES[cat].maxHp).toBeGreaterThan(0);
    }
    // SWATバンはプレイヤー運転時よりAI追跡時の方が高速 (aiMaxSpeed >= police.maxSpeed)
    expect(VEHICLES.swat.aiMaxSpeed).toBeGreaterThanOrEqual(VEHICLES.police.maxSpeed);
    expect(VEHICLES.swat.aiMaxSpeed).toBeGreaterThan(VEHICLES.swat.maxSpeed);
  });

  it('手配度 Lv.1〜Lv.6 に車両編成・ロードブロック・逮捕可否が定義されている', () => {
    expect(WANTED_LEVELS).toHaveLength(6);
    expect(WANTED_LEVELS[0].hasRoadblock).toBe(false);
    expect(WANTED_LEVELS[0].arrestAllowed).toBe(true);
    expect(WANTED_LEVELS[2].hasRoadblock).toBe(true); // Lv.3 ロードブロック
    expect(WANTED_LEVELS[3].deployVehicles).toContain('swat'); // Lv.4 SWATバン
    expect(WANTED_LEVELS[4].deployVehicles).toContain('agent_car'); // Lv.5 特殊エージェント車
    expect(WANTED_LEVELS[4].arrestAllowed).toBe(false); // 視認即殺傷
    expect(WANTED_LEVELS[5].deployVehicles).toContain('tank'); // Lv.6 戦車
    expect(WANTED_LEVELS[5].deployVehicles).toContain('land_roamer');
  });

  it('道路タイルに4方向緑矢印 (roadArrows) と停止線 (stopLines) が生成される', () => {
    const map = generateCityMap('shibuya');
    expect(map.roadArrows).toBeInstanceOf(Uint8Array);
    expect(map.roadArrows).toHaveLength(map.width * map.height);
    expect(map.stopLines).toBeInstanceOf(Uint8Array);
    expect(map.tunnelBlockers).toBeInstanceOf(Uint8Array);

    let arrowCount = 0;
    let stopLineCount = 0;
    const allDirs = ROAD_ARROW_UP | ROAD_ARROW_RIGHT | ROAD_ARROW_DOWN | ROAD_ARROW_LEFT;

    for (let i = 0; i < map.tiles.length; i++) {
      if (map.tiles[i] === TileType.ROAD) {
        expect(map.roadArrows[i] & allDirs).toBeGreaterThan(0);
        arrowCount++;
      } else {
        expect(map.roadArrows[i]).toBe(0);
      }
      if (map.stopLines[i] > 0) stopLineCount++;
    }

    expect(arrowCount).toBeGreaterThan(200);
    expect(stopLineCount).toBeGreaterThan(0);
  });

  it('MAP_ZONE (11パラメータ), FacilityZone, TrafficLightZone, HansyaZone が生成される', () => {
    const map = generateCityMap('shibuya');

    expect(map.mapZones.length).toBeGreaterThanOrEqual(4);
    for (const z of map.mapZones) {
      expect(z.car_density).toBeGreaterThanOrEqual(0);
      expect(z.car_density).toBeLessThanOrEqual(1000);
      expect(typeof z.good_car_ratio).toBe('number');
      expect(typeof z.bad_car_ratio).toBe('number');
      expect(typeof z.police_car_ratio).toBe('number');
      expect(typeof z.hansya_car_ratio).toBe('number');
      expect(typeof z.carthief_ratio).toBe('number');
      expect(typeof z.ped_density).toBe('number');
      expect(typeof z.mugger_ratio).toBe('number');
      expect(typeof z.side_by_side_walker_ratio).toBe('number');
      expect(typeof z.hansya_char_ratio).toBe('number');
      expect(typeof z.police_ped_ratio).toBe('number');
    }

    const kinds = new Set(map.facilityZones.map((f) => f.kind));
    expect(kinds.has('police_station')).toBe(true);
    expect(kinds.has('fire_station')).toBe(true);
    expect(kinds.has('hospital')).toBe(true);
    expect(kinds.has('bus_stop')).toBe(true);
    expect(kinds.has('church')).toBe(true);

    expect(map.trafficLightZones.length).toBeGreaterThan(0);
    expect(map.hansyaZones.length).toBeGreaterThanOrEqual(2);
    expect(map.hansyaZones[0].weapons.basic).toBeDefined();
    expect(map.hansyaZones[0].weapons.angry).toBeDefined();
    expect(map.hansyaZones[0].weapons.hate).toBeDefined();
  });

  it('山手線全域マップには駅の4段階ゾーン (Entry/Stop/Platform/Exit) とトンネル遮断が生成される', () => {
    const map = generateCityMap('yamanote_full');
    expect(map.trainStations.length).toBeGreaterThanOrEqual(2);
    const st = map.trainStations[0];
    expect(st.entry).toBeDefined();
    expect(st.stop).toBeDefined();
    expect(st.platform).toBeDefined();
    expect(st.exit).toBeDefined();

    let blockerCount = 0;
    for (let i = 0; i < map.tunnelBlockers.length; i++) {
      if (map.tunnelBlockers[i] > 0) blockerCount++;
    }
    expect(blockerCount).toBeGreaterThan(0);
  }, 90000);

  it('MAP_ZONE の各比率パラメータは1000分率で定義され、歩行者特殊比率の合計は1000以下である', () => {
    const map = generateCityMap('shibuya');
    for (const z of map.mapZones) {
      const ratios = [
        z.good_car_ratio,
        z.bad_car_ratio,
        z.police_car_ratio,
        z.hansya_car_ratio,
        z.carthief_ratio,
        z.mugger_ratio,
        z.side_by_side_walker_ratio,
        z.hansya_char_ratio,
        z.police_ped_ratio,
      ];
      for (const r of ratios) {
        expect(r).toBeGreaterThanOrEqual(0);
        expect(r).toBeLessThanOrEqual(1000);
        expect(Number.isInteger(r)).toBe(true);
      }
      const pedSpecialSum = z.mugger_ratio + z.carthief_ratio + z.side_by_side_walker_ratio + z.hansya_char_ratio + z.police_ped_ratio;
      expect(pedSpecialSum).toBeLessThanOrEqual(1000);
      // 1000分率スケール（従来の0.xx小数のままではないこと）
      expect(z.good_car_ratio + z.bad_car_ratio).toBeGreaterThan(100);
    }
  });

  it('1サイクルあたりの生成試行回数: 0で0、1000で車両2台・NPC3人、500で車両1台・NPC約1〜2人となる', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 6,
    });
    const mgr = world.npcManager;

    // 密度 0 -> 一切生成されない
    expect(mgr.getSpawnAttemptsForCycle(0, 2, 0)).toBe(0);
    expect(mgr.getSpawnAttemptsForCycle(0, 3, 0)).toBe(0);

    // 密度 1000 -> 車両2台 / NPC3人
    expect(mgr.getSpawnAttemptsForCycle(1000, 2, 0)).toBe(2);
    expect(mgr.getSpawnAttemptsForCycle(1000, 3, 0)).toBe(3);

    // 密度 500 -> 車両1台 / NPC約1〜2人（平均1.5人）
    expect(mgr.getSpawnAttemptsForCycle(500, 2, 0)).toBe(1);
    const npcAttempts = [0, 1, 2, 3].map((c) => mgr.getSpawnAttemptsForCycle(500, 3, c));
    for (const n of npcAttempts) {
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(2);
    }
    const avg = npcAttempts.reduce((a, b) => a + b, 0) / npcAttempts.length;
    expect(avg).toBeCloseTo(1.5, 5);
  });

  it('NPC種別の内訳計算: 特殊NPC比率合計を1000から引いた残余が一般市民(civilian)に割り当てられる', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 6,
    });
    const zone: MapZone = {
      id: 'test_zone',
      name: 'test',
      rect: { x: 0, y: 0, w: 100, h: 100 },
      car_density: 500,
      good_car_ratio: 500,
      bad_car_ratio: 500,
      police_car_ratio: 0,
      hansya_car_ratio: 0,
      carthief_ratio: 50,
      ped_density: 1000,
      mugger_ratio: 100,
      side_by_side_walker_ratio: 50,
      hansya_char_ratio: 50,
      police_ped_ratio: 50,
    };
    // 合計 300、残余 700 が civilian
    expect(world.npcManager.pickPedRoleForZone(zone, 0.05)).toBe('mugger'); // 0..99
    expect(world.npcManager.pickPedRoleForZone(zone, 0.12)).toBe('car_thief'); // 100..149
    expect(world.npcManager.pickPedRoleForZone(zone, 0.17)).toBe('side_by_side_walker'); // 150..199
    expect(world.npcManager.pickPedRoleForZone(zone, 0.22)).toBe('hansya_member'); // 200..249
    expect(world.npcManager.pickPedRoleForZone(zone, 0.27)).toBe('cop'); // 250..299
    expect(world.npcManager.pickPedRoleForZone(zone, 0.35)).toBe('civilian'); // 300..999
    expect(world.npcManager.pickPedRoleForZone(zone, 0.99)).toBe('civilian');
  });

  it('密度 0 のゾーンでは車両も歩行者NPCもスポーンせず、密度 > 0 では歩行者NPCも動的スポーンする', () => {
    const worldZero = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 6,
    });
    for (const z of worldZero.map.mapZones) {
      z.car_density = 0;
      z.ped_density = 0;
    }
    worldZero.addPlayer('p1', 'Alice', false);
    const initialVehicles = Array.from(worldZero.vehicles.values()).filter(
      (v) => v.isNpc && v.category !== 'bus',
    ).length;
    for (let i = 0; i < 120; i++) worldZero.step(1 / 60);
    const afterVehicles = Array.from(worldZero.vehicles.values()).filter((v) => v.isNpc && v.category !== 'bus').length;
    expect(afterVehicles).toBe(initialVehicles);
    expect(worldZero.npcManager.pedestrians).toHaveLength(0);

    // 密度1000のゾーンでは歩行者NPCもスポーンする
    const worldFull = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 6,
    });
    for (const z of worldFull.map.mapZones) {
      z.ped_density = 1000;
    }
    worldFull.addPlayer('p1', 'Alice', false);
    for (let i = 0; i < 120; i++) worldFull.step(1 / 60);
    expect(worldFull.npcManager.pedestrians.length).toBeGreaterThan(0);
  });

  it('初期状態では道路にNPC非乗車の固定駐車車両は配置されない', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'yamanote_full',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 6,
    });
    const roadVehicles = [...world.vehicles.values()].filter((v) => !v.isRailVehicle());
    expect(roadVehicles).toHaveLength(0);
  }, 60000);

  it('MAPファイルのバイオーム別出現量設定 (biomeSpawns) に従って車両・NPCのスポーン量が制御される', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 6,
    });
    expect(world.map.biomeSpawns.shibuya_neon).toBeDefined();
    expect(world.map.biomeSpawns.marunouchi_cbd).toBeDefined();

    // 全バイオームの出現量を 0 に上書きすると、動的車両も歩行者もスポーンしない
    for (const key of Object.keys(world.map.biomeSpawns) as Array<keyof typeof world.map.biomeSpawns>) {
      world.map.biomeSpawns[key].car_density = 0;
      world.map.biomeSpawns[key].ped_density = 0;
    }
    world.addPlayer('p1', 'Alice', false);
    const initialVehicles = Array.from(world.vehicles.values()).filter((v) => v.isNpc && v.category !== 'bus').length;
    for (let i = 0; i < 120; i++) world.step(1 / 60);
    const afterVehicles = Array.from(world.vehicles.values()).filter((v) => v.isNpc && v.category !== 'bus').length;
    expect(afterVehicles).toBe(initialVehicles);
    expect(world.npcManager.pedestrians).toHaveLength(0);
  });

  it('v3 マップのアイテム出現ポイント (pickupSpawns) は自動生成されず、手動配置オブジェクトのみを反映する', () => {
    const shibuya = generateCityMap('shibuya');
    const shibuyaProj = getCachedV3MapProject('shibuya')!;
    const shibuyaPickups = (shibuyaProj.objects ?? []).filter((o) => o.kind.startsWith('pickup_')).length;
    expect(shibuya.pickupSpawns).toHaveLength(shibuyaPickups);
    expect(shibuya.pickupSpawns.length).toBeGreaterThan(0);

    const yamanote = generateCityMap('yamanote_full');
    const yamanoteProj = getCachedV3MapProject('yamanote_full')!;
    const yamanotePickups = (yamanoteProj.objects ?? []).filter((o) => o.kind.startsWith('pickup_')).length;
    expect(yamanote.pickupSpawns).toHaveLength(yamanotePickups);
    expect(yamanote.pickupSpawns.length).toBeGreaterThan(0);
  });
});
