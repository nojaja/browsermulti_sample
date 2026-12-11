import { describe, expect, it } from 'vitest';
import { MapCollisionQuery } from '../src/game/systems/MapCollisionQuery';
import { type CityMapData, TileType } from '../src/map/MapData';
import { createMinimalTestWorld } from './helpers/testMapProject';

/**
 * タイル標高と建物外形を直接検証できる衝突クエリを生成する。
 * @param map テスト用のタイルマップ
 * @returns 衝突クエリ
 */
function createTileQuery(map: CityMapData): MapCollisionQuery {
  return new MapCollisionQuery(map, () => [], { terrain: null, random: Math.random });
}

describe('建物の屋上判定', () => {
  it.each([
    { scenario: '西端の上', x: 42, y: 50, top: 12 },
    { scenario: '東端の上', x: 58, y: 50, top: 12 },
    { scenario: '北端の上', x: 50, y: 42, top: 12 },
    { scenario: '南端の上', x: 50, y: 58, top: 12 },
    { scenario: '西端の外', x: 41, y: 50, top: null },
    { scenario: '東端の外', x: 59, y: 50, top: null },
    { scenario: '北端の外', x: 50, y: 41, top: null },
    { scenario: '南端の外', x: 50, y: 59, top: null },
  ])('矩形の$scenario で屋上の有無を返す', ({ x, y, top }) => {
    const { map } = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    map.tiles.fill(TileType.BUILDING);
    map.buildingBoxes = [{ minX: 42, maxX: 58, minY: 42, maxY: 58, topZ: 12 }];
    const query = createTileQuery(map);

    expect(query.getBuildingTopAt(x, y)).toBe(top);
  });

  it('同じ地点の屋上から、外形と高度の条件を満たす最も高い面を返す', () => {
    const { map } = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    map.tiles.fill(TileType.BUILDING);
    const bounds = { minX: 42, maxX: 58, minY: 42, maxY: 58 };
    map.buildingBoxes = [
      { ...bounds, topZ: 6 },
      {
        ...bounds,
        topZ: 12,
        polygon: [
          [42, 42],
          [58, 42],
          [42, 58],
        ],
      },
      { ...bounds },
    ];
    const query = createTileQuery(map);

    expect(query.getBuildingTopAt(45, 45)).toBe(12);
    expect(query.getGroundElevationAt(45, 45, 11.5)).toBe(12);
    expect(query.getBuildingTopAt(45, 45, 11.49)).toBe(6);
    expect(query.getBuildingTopAt(45, 45, 5.49)).toBeNull();
    expect(query.getBuildingTopAt(55, 55, 12)).toBe(6);

    // 斜辺から約3cm外側は許容範囲内、約7cm外側は下の矩形の屋上になる。
    expect(query.getBuildingTopAt(50.02, 50.02, 12)).toBe(12);
    expect(query.getBuildingTopAt(50.05, 50.05, 12)).toBe(6);

    // 三角形の重心タイルを破壊すると、その屋上だけが無効になる。
    const centerTile = Math.floor(142 / 3 / map.tileSize);
    map.tiles[centerTile * map.width + centerTile] = TileType.SIDEWALK;
    expect(query.getBuildingTopAt(45, 45, 12)).toBe(6);
  });
});

describe('旧タイルマップの接地高度', () => {
  it.each([
    { slope: 0, height: 2 },
    { slope: 1, height: 2.125 },
    { slope: 2, height: 2.125 },
    { slope: 3, height: 2.375 },
    { slope: 4, height: 2.375 },
    { slope: 255, height: 2 },
  ])('基本標高2mのタイルで傾斜コード $slope の高さを補間する', ({ slope, height }) => {
    const { map } = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const tileX = 8;
    const tileY = 9;
    const tileIndex = tileY * map.width + tileX;
    map.baseElevations[tileIndex] = 4;
    map.slopeTiles[tileIndex] = slope;
    const query = createTileQuery(map);
    const x = (tileX + 0.25) * map.tileSize;
    const y = (tileY + 0.75) * map.tileSize;

    expect(query.getGroundElevationAt(x, y)).toBe(height);
    expect(query.getGroundElevationAt(-1, y)).toBe(0);
    expect(query.getGroundElevationAt(x, -1)).toBe(0);
    expect(query.getGroundElevationAt(map.width * map.tileSize, y)).toBe(0);
    expect(query.getGroundElevationAt(x, map.height * map.tileSize)).toBe(0);
  });
});
