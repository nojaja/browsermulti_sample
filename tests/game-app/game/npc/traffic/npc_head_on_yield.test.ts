import { describe, expect, it } from 'vitest';
import { TileType } from '../../../../../src/map/MapData';
import { createShibuyaTestWorld } from '../../../../helpers/world/testMapProject';

describe('正面対向時の片側バックによる譲り合い', () => {
  it('狭い道で2台のNPC車両が正面同士で向き合って進めないとき、片方がバックして道を譲りもう片方が待機する', () => {
    const world = createShibuyaTestWorld({ maxWantedLevel: 6 });
    world.vehicles.clear();
    // テスト用に周囲を建物で挟んだ幅 6m の狭い1本道を作る（左右迂回不可）
    for (let i = 0; i < world.map.tiles.length; i++) {
      world.map.tiles[i] = TileType.BUILDING;
    }
    const ts = world.map.tileSize;
    const roadTy = 60;
    for (let tx = 50; tx <= 75; tx++) {
      world.map.tiles[roadTy * world.map.width + tx] = TileType.ROAD;
    }
    world.map.buildingBoxes = [];
    (world as { laneNetwork: typeof world.laneNetwork }).laneNetwork = null;

    const roadY = (roadTy + 0.5) * ts;
    const carA = world.spawnVehicle('taxi', 58 * ts, roadY, 0); // 東向き
    const carB = world.spawnVehicle('taxi', 59.5 * ts, roadY, Math.PI); // 西向き（正面対向）
    for (const c of [carA, carB]) {
      c.isNpc = true;
      c.driverId = `npc_${c.id}`;
      c.aiDriver = {
        role: 'civilian',
        state: 'patrol',
        aggression: false,
        maxDriveSpeed: 12,
        stayInCar: false,
        useCarWeapon: false,
        isAggressivePersonality: false,
        stateTimer: 0,
        stopLineCooldown: 0,
        lastTileKey: '',
        threatSearch: 'none',
        threatReaction: 'none',
        crewDeployed: false,
      };
    }

    let sawReverseA = false;
    let sawReverseB = false;
    for (let i = 0; i < 120; i++) {
      world.step(1 / 60);
      if (carA.aiDriver?.avoidanceMode === 'reverse') sawReverseA = true;
      if (carB.aiDriver?.avoidanceMode === 'reverse') sawReverseB = true;
    }

    // 片方だけがバックで譲り、両方が同時にバックして膠着しないこと
    expect(sawReverseA).not.toBe(sawReverseB);
  });
});
