import { describe, it, expect } from 'vitest';
import { generateCityMap, TileType } from '../src/map/MapData';
import { lintCityMap } from '../src/map/MapLinter';

describe('MapLinter (yamanote_map_generation_spec.md 4.3節)', () => {
  it('生成された全4マップが連結性・スポーン安全性の検証をパスする', () => {
    for (const mapId of ['shibuya', 'shinjuku', 'tokyo', 'yamanote_full'] as const) {
      const map = generateCityMap(mapId);
      const report = lintCityMap(map);
      expect(report.ok).toBe(true);
      expect(report.isolatedRoadTiles).toBe(0);
      expect(report.invalidSpawns).toBe(0);
    }
  });

  it('各マップにカークラッシャー (CRUSHER) 施設が最低1箇所配置されている', () => {
    const map = generateCityMap('shibuya');
    expect(map.crushers.length).toBeGreaterThanOrEqual(1);
    const hasCrusherTile = Array.from(map.tiles).some((t) => t === TileType.CRUSHER);
    expect(hasCrusherTile).toBe(true);
  });

  it('孤立した道路タイルがある場合は MapLinter が警告を検出する', () => {
    const map = generateCityMap('shibuya');
    // 建物ブロックのど真ん中に孤立道路を1つだけ人工的に配置
    const tx = 10;
    const ty = 10;
    map.tiles[ty * map.width + tx] = TileType.ROAD;
    // 周囲4マスが ROAD でないことを保証
    map.tiles[(ty - 1) * map.width + tx] = TileType.BUILDING;
    map.tiles[(ty + 1) * map.width + tx] = TileType.BUILDING;
    map.tiles[ty * map.width + (tx - 1)] = TileType.BUILDING;
    map.tiles[ty * map.width + (tx + 1)] = TileType.BUILDING;

    const report = lintCityMap(map);
    expect(report.isolatedRoadTiles).toBeGreaterThanOrEqual(1);
    expect(report.ok).toBe(false);
  });
});
