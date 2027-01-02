import { describe, expect, it, vi } from 'vitest';
import { PLAYER_VISIBILITY_RADIUS } from '../../../../../src/game-app/game/constants';
import { MapCollisionQuery } from '../../../../../src/game-app/game/systems/collision/MapCollisionQuery';
import { type CityMapData, TileType } from '../../../../../src/map/MapData';
import { seededRandom } from '../../../../helpers/world/seededRandom';
import { createMinimalTestWorld } from '../../../../helpers/world/testMapProject';

/**
 * タイル標高と建物外形を直接検証できる衝突クエリを生成する。
 * @param map テスト用のタイルマップ
 * @returns 衝突クエリ
 */
function createTileQuery(map: CityMapData): MapCollisionQuery {
  return new MapCollisionQuery(map, () => [], { terrain: null, random: seededRandom() });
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

    expect(query.surface.getBuildingTopAt(x, y)).toBe(top);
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

    expect(query.surface.getBuildingTopAt(45, 45)).toBe(12);
    expect(query.surface.getGroundElevationAt(45, 45, 11.5)).toBe(12);
    expect(query.surface.getBuildingTopAt(45, 45, 11.49)).toBe(6);
    expect(query.surface.getBuildingTopAt(45, 45, 5.49)).toBeNull();
    expect(query.surface.getBuildingTopAt(55, 55, 12)).toBe(6);

    // 斜辺から約3cm外側は許容範囲内、約7cm外側は下の矩形の屋上になる。
    expect(query.surface.getBuildingTopAt(50.02, 50.02, 12)).toBe(12);
    expect(query.surface.getBuildingTopAt(50.05, 50.05, 12)).toBe(6);

    // 三角形の重心タイルを破壊すると、その屋上だけが無効になる。
    const centerTile = Math.floor(142 / 3 / map.tileSize);
    map.tiles[centerTile * map.width + centerTile] = TileType.SIDEWALK;
    expect(query.surface.getBuildingTopAt(45, 45, 12)).toBe(6);
  });

  it('建物配列を差し替えると屋上判定の空間インデックスを更新する', () => {
    const { map } = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    map.tiles.fill(TileType.BUILDING);
    map.buildingBoxes = [{ minX: 42, maxX: 58, minY: 42, maxY: 58, topZ: 12 }];
    const query = createTileQuery(map);
    expect(query.surface.getBuildingTopAt(50, 50)).toBe(12);

    map.buildingBoxes = [{ minX: 62, maxX: 78, minY: 62, maxY: 78, topZ: 9 }];
    expect(query.surface.getBuildingTopAt(50, 50)).toBeNull();
    expect(query.surface.getBuildingTopAt(70, 70)).toBe(9);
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

    expect(query.surface.getGroundElevationAt(x, y)).toBe(height);
  });

  it('境界タイルの標高を返し、マップ外の座標で配列の別の行を参照しない', () => {
    const { map } = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    map.baseElevations.fill(4);
    const query = createTileQuery(map);
    const widthMeters = map.width * map.tileSize;
    const heightMeters = map.height * map.tileSize;

    expect(query.surface.getGroundElevationAt(0, 20)).toBe(2);
    expect(query.surface.getGroundElevationAt(20, 0)).toBe(2);
    expect(query.surface.getGroundElevationAt(-1, 20)).toBe(0);
    expect(query.surface.getGroundElevationAt(20, -1)).toBe(0);
    expect(query.surface.getGroundElevationAt(widthMeters, 20)).toBe(0);
    expect(query.surface.getGroundElevationAt(20, heightMeters)).toBe(0);
    expect(query.surface.getTileAtWorld(widthMeters, 20)).toBe(TileType.BUILDING);
  });
});

describe('擁壁の衝突形状', () => {
  it('斜めの擁壁を15cmずつ両側に広げ、高さと検索範囲が重なる場合だけ返す', () => {
    const { map } = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const wall = {
      x0: 40,
      y0: 40,
      x1: 43,
      y1: 44,
      zBottom: 2,
      zTop: 9,
      zBottom1: 4,
      zTop1: 11,
      batterX: 0,
      batterY: 0,
    };
    /**
     * 空間の区切りをまたぐ擁壁として、同じ擁壁を 2 回書き出す
     * @param _rect 矩形と出力先
     * @returns 書き出した数
     */
    function writeTwice(..._rect: [number, number, number, number, object[]]): number {
      _rect[4].splice(0, 2, wall, wall);
      return 2;
    }
    const query = new MapCollisionQuery(map, () => [], {
      terrain: null,
      random: seededRandom(),
      walkSurface: { heightAt: vi.fn().mockReturnValue(null), writeRetainingWallsNear: vi.fn(writeTwice) },
    });

    expect(query.getActiveBuildingBoxesNear(39.9, 43.1, 39.9, 44.1, 3)).toEqual([
      {
        minX: 39.85,
        maxX: 43.15,
        minY: 39.85,
        maxY: 44.15,
        polygon: [
          [40.12, 39.91],
          [43.12, 43.91],
          [42.88, 44.09],
          [39.88, 40.09],
        ],
      },
    ]);
    expect(query.getActiveBuildingBoxesNear(39.9, 43.1, 39.9, 44.1, 2.49)).toEqual([]);
    expect(query.getActiveBuildingBoxesNear(39.9, 43.1, 39.9, 44.1, 9.35)).toEqual([]);
    expect(query.getActiveBuildingBoxesNear(39, 39.85, 40, 44, 3)).toEqual([]);
    expect(query.getActiveBuildingBoxesNear(43.15, 44, 40, 44, 3)).toEqual([]);
    expect(query.getActiveBuildingBoxesNear(40, 43, 39, 39.85, 3)).toEqual([]);
    expect(query.getActiveBuildingBoxesNear(40, 43, 44.15, 45, 3)).toEqual([]);
  });
});

describe('安全なスポーン地点の選択', () => {
  it.each([TileType.SIDEWALK, TileType.PARK])('固定地点が見えているときは遠くの通行可能タイル %s を選ぶ', (tile) => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 2 });
    const player = world.addPlayer('other', 'Other', false);
    const { map } = world;
    const { width, height, tileSize } = map;
    player.x = 22;
    player.y = 26;
    map.spawnPoints = [{ x: 22, y: 26 }];
    map.tiles.fill(TileType.ROAD);
    const tx = width - 3;
    const ty = height - 3;
    map.tiles[ty * width + tx] = tile;
    // より外側の歩道は探索範囲に含まれない。
    map.tiles[(ty + 1) * width + tx] = TileType.SIDEWALK;
    map.tiles[ty * width + tx + 1] = TileType.SIDEWALK;
    const query = new MapCollisionQuery(map, () => [player], { terrain: null, random: vi.fn().mockReturnValue(0.99) });

    expect(query.selectSafeSpawnPoint()).toEqual({ x: (tx + 0.5) * tileSize, y: (ty + 0.5) * tileSize });
  });

  it('全候補が可視半径内なら、他のプレイヤーから最も遠い候補を返す', () => {
    const world = createMinimalTestWorld({ chunksX: 1, chunksY: 1 });
    const player = world.addPlayer('other', 'Other', false);
    const { map } = world;
    player.x = 50;
    player.y = 50;
    const near = { x: 51, y: 50 };
    const far = { x: player.x + PLAYER_VISIBILITY_RADIUS, y: player.y };
    map.spawnPoints = [near, far];
    map.tiles.fill(TileType.ROAD);
    const query = new MapCollisionQuery(map, () => [player], { terrain: null, random: vi.fn().mockReturnValue(0) });

    expect(query.selectSafeSpawnPoint()).toEqual(far);
    expect(query.selectSafeSpawnPoint(player.id)).toEqual(near);
  });
});
