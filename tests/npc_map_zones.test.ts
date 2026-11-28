import { describe, it, expect } from 'vitest';
import { VEHICLES, WANTED_LEVELS, VehicleCategory } from '../src/game/constants';
import {
  generateCityMap,
  TileType,
  ROAD_ARROW_UP,
  ROAD_ARROW_RIGHT,
  ROAD_ARROW_DOWN,
  ROAD_ARROW_LEFT,
} from '../src/map/MapData';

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
      'gang_car',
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
    expect(map.roadArrows.length).toBe(map.width * map.height);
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

  it('MAP_ZONE (11パラメータ), FacilityZone, TrafficLightZone, GangZone が生成される', () => {
    const map = generateCityMap('shibuya');

    expect(map.mapZones.length).toBeGreaterThanOrEqual(4);
    for (const z of map.mapZones) {
      expect(z.car_density).toBeGreaterThanOrEqual(0);
      expect(z.car_density).toBeLessThanOrEqual(1000);
      expect(typeof z.good_car_ratio).toBe('number');
      expect(typeof z.bad_car_ratio).toBe('number');
      expect(typeof z.police_car_ratio).toBe('number');
      expect(typeof z.gang_car_ratio).toBe('number');
      expect(typeof z.carthief_ratio).toBe('number');
      expect(typeof z.ped_density).toBe('number');
      expect(typeof z.mugger_ratio).toBe('number');
      expect(typeof z.elvis_ratio).toBe('number');
      expect(typeof z.gang_char_ratio).toBe('number');
      expect(typeof z.police_ped_ratio).toBe('number');
    }

    const kinds = new Set(map.facilityZones.map((f) => f.kind));
    expect(kinds.has('police_station')).toBe(true);
    expect(kinds.has('fire_station')).toBe(true);
    expect(kinds.has('hospital')).toBe(true);
    expect(kinds.has('bus_stop')).toBe(true);
    expect(kinds.has('church')).toBe(true);

    expect(map.trafficLightZones.length).toBeGreaterThan(0);
    expect(map.gangZones.length).toBeGreaterThanOrEqual(2);
    expect(map.gangZones[0].weapons.basic).toBeDefined();
    expect(map.gangZones[0].weapons.angry).toBeDefined();
    expect(map.gangZones[0].weapons.hate).toBeDefined();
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
  });
});
