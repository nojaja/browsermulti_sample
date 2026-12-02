import { describe, it, expect } from 'vitest';
import { generateCityMap, TileType } from '../src/map/MapData';

describe('MapData (山手線・アリーナプロシージャル都市生成)', () => {
  it('指定したマップIDのサイズ通りに決定論的マップを生成する', () => {
    const m1 = generateCityMap('shibuya');
    const m2 = generateCityMap('shibuya');
    expect(m1.width).toBe(100);
    expect(m1.height).toBe(100);
    expect(m1.tiles).toEqual(m2.tiles);
    expect(m1.heights).toEqual(m2.heights);
  });

  it('道路・歩道・建物・水面の各タイルが生成され、リスポーン地点とアイテム湧きが確保される', () => {
    const map = generateCityMap('shibuya');
    let roadCount = 0;
    let buildingCount = 0;
    for (let i = 0; i < map.tiles.length; i++) {
      if (map.tiles[i] === TileType.ROAD) roadCount++;
      if (map.tiles[i] === TileType.BUILDING) buildingCount++;
    }
    expect(roadCount).toBeGreaterThan(200);
    expect(buildingCount).toBeGreaterThan(200);
    expect(map.spawnPoints.length).toBeGreaterThanOrEqual(6);
    expect(map.pickupSpawns.length).toBeGreaterThanOrEqual(8);
    expect(map.paintShops.length).toBeGreaterThanOrEqual(1);
  });

  it('東京マップには皇居お濠（WATERタイル）が含まれる', () => {
    const tokyo = generateCityMap('tokyo');
    let waterCount = 0;
    for (let i = 0; i < tokyo.tiles.length; i++) {
      if (tokyo.tiles[i] === TileType.WATER) waterCount++;
    }
    expect(waterCount).toBeGreaterThan(0);
  });

  it('山手線全域マップ (v3: 350x600) には環状軌道パスが生成される', () => {
    const full = generateCityMap('yamanote_full');
    expect(full.width).toBe(350);
    expect(full.height).toBe(600);
    expect(full.trainLoopWaypoints.length).toBeGreaterThanOrEqual(4);
  }, 60000);
});
