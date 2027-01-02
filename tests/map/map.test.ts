import { describe, expect, it } from 'vitest';
import { generateCityMap, TileType } from '../../src/map/MapData';
import { compileV3ProjectToCityMap } from '../../src/map/V3RuntimeBridge';
import { RAIL_TEST_MAP, readTestMapProject, TERRAIN_TEST_MAP } from '../helpers/map/testMaps';

describe('MapData (山手線・アリーナプロシージャル都市生成)', () => {
  it('指定したマップIDのサイズ通りに決定論的マップを生成する', () => {
    const m1 = generateCityMap('shibuya');
    const m2 = generateCityMap('shibuya');
    expect(m1.width).toBe(200);
    expect(m1.height).toBe(200);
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

  it('環状鉄道のあるマップには環状軌道パスが生成される', () => {
    const map = generateCityMap(RAIL_TEST_MAP);
    expect(map.trainLoopWaypoints.length).toBeGreaterThanOrEqual(4);
  });
});

describe('v3 マップの spec をマップファイルから読む（組み込みのマップ一覧に依存しない）', () => {
  it('乱数の種はマップファイルの spec.seed で決まる（同じ種なら同じ、違う種なら建物の高さが変わる）', () => {
    const project = readTestMapProject(TERRAIN_TEST_MAP);
    const a = compileV3ProjectToCityMap(project, TERRAIN_TEST_MAP);
    const b = compileV3ProjectToCityMap(
      { ...project, spec: { ...project.spec, seed: project.spec.seed + 1 } },
      TERRAIN_TEST_MAP,
    );
    expect(compileV3ProjectToCityMap(project, TERRAIN_TEST_MAP).heights).toEqual(a.heights);
    expect(Array.from(b.heights)).not.toEqual(Array.from(a.heights));
  });
});
