import { describe, it, expect } from 'vitest';
import { WorldState } from '../src/game/WorldState';
import { TileType } from '../src/map/MapData';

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
    // ビルや歩道に向くような斜め角度・位置に設定
    p1.angle = Math.PI / 4;
    p1.vx = 0;
    p1.vy = 0;
    world.addCrimeScore(p1.id, 650); // Lv.3

    for (let i = 0; i < 60; i++) world.step(1 / 60);

    const roadblocks = Array.from(world.vehicles.values()).filter(
      (v) => v.isPoliceNpc && v.isRoadblock && v.policeTargetId === p1.id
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

    const rbPeds = world.npcManager.pedestrians.filter(
      (ped) => ped.role === 'cop' && ped.targetId === p1.id
    );
    for (const ped of rbPeds) {
      const tx = Math.floor(ped.x / world.map.tileSize);
      const ty = Math.floor(ped.y / world.map.tileSize);
      const tile = world.map.tiles[ty * world.map.width + tx];
      expect(tile === TileType.ROAD || tile === TileType.SIDEWALK).toBe(true);
    }
  });

  it('2車線道路（幅2タイル）の前方ではロードブロック台数が車線数（2台）に収まり歩道にはみ出さない', () => {
    const world = makeWorld('shibuya');
    const p1 = world.addPlayer('p1', 'Alice', false);
    const { map } = world;

    // マップ内から幅2タイルのみの道路（左右が歩道・分離帯等）を探す
    let found2Lane: { tx: number; ty: number; angle: number } | null = null;
    for (let ty = 12; ty < map.height - 12 && !found2Lane; ty++) {
      for (let tx = 12; tx < map.width - 12 && !found2Lane; tx++) {
        const idx = ty * map.width + tx;
        if (map.tiles[idx] !== TileType.ROAD) continue;
        // 横断が南北（東西道路）で幅2タイルの箇所を探す
        const upRoad = map.tiles[(ty - 1) * map.width + tx] === TileType.ROAD;
        const downRoad = map.tiles[(ty + 1) * map.width + tx] === TileType.ROAD;
        const down2Road = map.tiles[(ty + 2) * map.width + tx] === TileType.ROAD;
        if (!upRoad && downRoad && !down2Road) {
          // 少し手前（西側）も道路であることを確認
          if (map.tiles[ty * map.width + (tx - 8)] === TileType.ROAD) {
            found2Lane = { tx, ty, angle: 0 };
          }
        }
      }
    }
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
      (v) => v.isPoliceNpc && v.isRoadblock && v.policeTargetId === p1.id
    );
    expect(roadblocks.length).toBe(2);
    for (const rb of roadblocks) {
      const tx = Math.floor(rb.x / map.tileSize);
      const ty = Math.floor(rb.y / map.tileSize);
      expect(map.tiles[ty * map.width + tx]).toBe(TileType.ROAD);
    }
  });
});
