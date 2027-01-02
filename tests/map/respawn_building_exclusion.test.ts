import { describe, expect, it } from 'vitest';
import { TileType } from '../../src/map/MapData';
import { createShibuyaTestWorld } from '../helpers/world/testMapProject';

describe('リスポーン時の建物内部除外', () => {
  it('spawnPoints や歩道/公園タイル上に建物ボックスが重なっていてもリスポーン地点は建物外になる', () => {
    const world = createShibuyaTestWorld({ maxWantedLevel: 6 });
    const ts = world.map.tileSize;
    // テスト用に全タイルを PARK にし、左上の小さな1点 (50, 50) 以外はすべて buildingBoxes で覆う
    for (let i = 0; i < world.map.tiles.length; i++) {
      world.map.tiles[i] = TileType.PARK;
    }
    // buildingBoxes の有効チェック用に中心タイルを BUILDING にする
    const boxCenterTx = Math.floor(150 / ts);
    const boxCenterTy = Math.floor(150 / ts);
    world.map.tiles[boxCenterTy * world.map.width + boxCenterTx] = TileType.BUILDING;
    world.map.buildingBoxes = [
      {
        minX: 20,
        maxX: 300,
        minY: 20,
        maxY: 300,
      },
    ];
    // 固定スポーンが建物ボックス内部 (150, 150) だけを指す状態でも、ソロ時・マルチ時ともに建物外を選ぶこと
    world.map.spawnPoints = [{ x: 150, y: 150 }];
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 150;
    p1.y = 150;

    const soloSp = world.mapQuery.selectSafeSpawnPoint('p1');
    expect(world.mapQuery.isPointBlocked(soloSp.x, soloSp.y, 0.5, world.getGroundElevationAt(soloSp.x, soloSp.y))).toBe(
      false,
    );

    const multiSp = world.mapQuery.selectSafeSpawnPoint('p2');
    expect(
      world.mapQuery.isPointBlocked(multiSp.x, multiSp.y, 0.5, world.getGroundElevationAt(multiSp.x, multiSp.y)),
    ).toBe(false);
  });
});
