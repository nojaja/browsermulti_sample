// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import type { MapProject } from '../src/domain/schema/mapSchema';
import { WorldState } from '../src/game-app/game/WorldState';
import { TileType } from '../src/map/MapData';

describe('car_thief 乗車車両のグラフ経路暴走とゴール到達時の解除', () => {
  it('car_thief が車両を奪うと最寄りグラフ起点からランダムなグラフゴールへ進行し、到達後に通常走行へ戻る', () => {
    const proj: MapProject = {
      version: '3.0.0',
      spec: {
        name: 'thief-route-test',
        description: 'test',
        chunksX: 1,
        chunksY: 1,
        seed: 77,
        hasCircularTrain: false,
        biomes: [{ id: 'downtown', name: 'Downtown' }],
      },
      nodes: [
        { id: 'n0', x: 20, y: 100, z: 0 },
        { id: 'n1', x: 100, y: 100, z: 0 },
        { id: 'n2', x: 180, y: 100, z: 0 },
        { id: 'n3', x: 100, y: 180, z: 0 },
      ],
      edges: [
        {
          id: 'e0',
          kind: 'road',
          from: 'n0',
          to: 'n1',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
        {
          id: 'e1',
          kind: 'road',
          from: 'n1',
          to: 'n2',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
        {
          id: 'e2',
          kind: 'road',
          from: 'n1',
          to: 'n3',
          geometryType: 'line',
          controlPoints: [],
          elevationMode: 'ground',
          roadProfile: 'R1_2L',
          medianStyle: 'none',
          sidewalkLeft: 'S1_STANDARD',
          sidewalkRight: 'S1_STANDARD',
        },
      ],
      zoningAreas: [],
      terrainCells: Array.from({ length: 64 }, () => ({ z: 0, slopeEast: false, slopeSouth: false })),
      objects: [],
      tileRoles: {},
    };
    const world = new WorldState(
      {
        mode: 'points',
        mapId: 'shibuya',
        targetValue: 50000,
        timeLimitSec: 300,
        copsEnabled: false,
        maxWantedLevel: 6,
      },
      { project: proj },
    );
    const p1 = world.addPlayer('p1', 'Alice', false);
    p1.x = 24;
    p1.y = 85;

    const car = world.spawnVehicle('taxi', 24, 100, 0);
    const thief = world.npcManager.spawnPedestrian('car_thief', 24, 98.2);
    thief.state = 'steal_car';
    thief.targetId = car.id;

    // ドア位置へ歩いて乗車してグラフ経路が設定されること
    for (let i = 0; i < 180 && car.driverId !== thief.id; i++) {
      world.step(1 / 60);
    }
    expect(car.driverId).toBe(thief.id);
    expect(car.aiDriver?.role).toBe('car_thief');
    expect(car.aiDriver?.state).toBe('panic_drive');
    expect(car.aiDriver?.thiefRoutePoints?.length).toBeGreaterThanOrEqual(2);

    // 暴走中は歩道タイル上も静的障害物としてブロックされないこと
    const swTx = Math.floor(100 / world.map.tileSize);
    const swTy = Math.floor(92 / world.map.tileSize);
    world.map.tiles[swTy * world.map.width + swTx] = TileType.SIDEWALK;
    expect(world.npcManager.trafficManager.canCarThiefUseSidewalk(car)).toBe(true);

    // ゴール付近へ移動させてステップを進めると暴走状態が解除され通常走行に戻ること
    const route = car.aiDriver!.thiefRoutePoints!;
    const goal = route[route.length - 1];
    car.aiDriver!.boardingDoorTimer = 0;
    car.aiDriver!.thiefRouteIndex = route.length - 1;
    car.x = goal.x - 1.5;
    car.y = goal.y;
    p1.x = goal.x;
    p1.y = goal.y - 10;
    world.step(1 / 60);

    expect(car.aiDriver?.state).toBe('patrol');
    expect(car.aiDriver?.aggression).toBe(false);
    expect(car.aiDriver?.role).toBe('civilian');
  });
});
