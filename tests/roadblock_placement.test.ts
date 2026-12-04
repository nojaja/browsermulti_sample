import { describe, expect, it } from 'vitest';
import { WorldState } from '../src/game/WorldState';
import { TileType } from '../src/map/MapData';

/**
 * テスト用ワールド生成
 *
 * 警察有効・指定マップのテスト用 WorldState を生成する。
 * ロードブロック展開ロジックの検証で共通の初期環境を用意するために定義。
 * @param mapId - 使用するマップ ID（省略時は 'shibuya'）
 * @returns テスト用に初期化された WorldState インスタンス
 */
function makeWorld(mapId: 'shibuya' | 'shinjuku' | 'tokyo' = 'shibuya') {
  return new WorldState({
    mode: 'points',
    mapId,
    targetValue: 50000,
    timeLimitSec: 300,
    copsEnabled: true,
    maxWantedLevel: 6,
  });
}

describe('ロードブロックの道路限定・車線数対応配置', () => {
  it('プレイヤーが公園・歩道・斜め向きにいてもロードブロック車両は道路タイル上のみに展開される', () => {
    const world = makeWorld('shibuya');
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = world.map.spawnPoints[0].x;
    p1.y = world.map.spawnPoints[0].y;
    // ビルや歩道に向くような斜め角度・位置に設定
    p1.angle = Math.PI / 4;
    p1.vx = 0;
    p1.vy = 0;
    world.addCrimeScore(p1.id, 650); // Lv.3

    for (let i = 0; i < 60; i++) world.step(1 / 60);

    const roadblocks = Array.from(world.vehicles.values()).filter(
      (v) => v.isPoliceNpc && v.isRoadblock && v.policeTargetId === p1.id,
    );
    expect(roadblocks.length).toBeGreaterThanOrEqual(1);

    for (const rb of roadblocks) {
      const tx = Math.floor(rb.x / world.map.tileSize);
      const ty = Math.floor(rb.y / world.map.tileSize);
      const idx = ty * world.map.width + tx;
      expect(world.map.tiles[idx]).toBe(TileType.ROAD);
      expect(world.map.medianTiles?.[idx] ?? 0).toBe(0);
      expect(world.map.tunnelBlockers?.[idx] ?? 0).toBe(0);
    }

    const rbPeds = world.npcManager.pedestrians.filter((ped) => ped.role === 'cop' && ped.targetId === p1.id);
    for (const ped of rbPeds) {
      const tx = Math.floor(ped.x / world.map.tileSize);
      const ty = Math.floor(ped.y / world.map.tileSize);
      const tile = world.map.tiles[ty * world.map.width + tx];
      // 徒歩の警官は道路・歩道・公園など歩行可能な地面に立ち、建物や水面には入らない
      expect(tile).not.toBe(TileType.BUILDING);
      expect(tile).not.toBe(TileType.WATER);
    }
  });

  /**
   * 2車線幅東西道路の検索
   *
   * 南北幅が2タイルのみの東西道路で、西側8タイル先も道路となっている箇所を探索する。
   * テストケース内の二重ループと条件分岐を分離して認知的複雑度を抑えるために定義。
   * @param map - 検索対象の CityMap
   * @returns 見つかった道路タイル座標と進行方向角度。存在しない場合は null
   */
  function findTwoLaneEastRoadForRoadblock(map: WorldState['map']): { tx: number; ty: number; angle: number } | null {
    for (let ty = 12; ty < map.height - 12; ty++) {
      for (let tx = 12; tx < map.width - 12; tx++) {
        if (map.tiles[ty * map.width + tx] !== TileType.ROAD) continue;
        const upRoad = map.tiles[(ty - 1) * map.width + tx] === TileType.ROAD;
        const downRoad = map.tiles[(ty + 1) * map.width + tx] === TileType.ROAD;
        const down2Road = map.tiles[(ty + 2) * map.width + tx] === TileType.ROAD;
        if (!upRoad && downRoad && !down2Road && map.tiles[ty * map.width + (tx - 8)] === TileType.ROAD) {
          return { tx, ty, angle: 0 };
        }
      }
    }
    return null;
  }

  it('2車線道路（幅2タイル）の前方ではロードブロック台数が車線数（2台）に収まり歩道にはみ出さない', () => {
    const world = makeWorld('shibuya');
    const p1 = world.addPlayer('p1', 'Alice', false);
    const { map } = world;

    const found2Lane = findTwoLaneEastRoadForRoadblock(map);
    expect(found2Lane).not.toBeNull();
    if (!found2Lane) return;

    // 32m 手前にプレイヤーを配置して東向きに進める
    p1.x = (found2Lane.tx - 8 + 0.5) * map.tileSize;
    p1.y = (found2Lane.ty + 0.5) * map.tileSize;
    p1.angle = 0;
    p1.vx = 5;
    p1.vy = 0;
    world.addCrimeScore(p1.id, 650); // Lv.3

    for (let i = 0; i < 60; i++) world.step(1 / 60);

    const roadblocks = Array.from(world.vehicles.values()).filter(
      (v) => v.isPoliceNpc && v.isRoadblock && v.policeTargetId === p1.id,
    );
    expect(roadblocks).toHaveLength(2);
    for (const rb of roadblocks) {
      const tx = Math.floor(rb.x / map.tileSize);
      const ty = Math.floor(rb.y / map.tileSize);
      expect(map.tiles[ty * map.width + tx]).toBe(TileType.ROAD);
    }
  });
});
