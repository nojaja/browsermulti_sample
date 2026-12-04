import { describe, expect, it } from 'vitest';
import { buildProceduralEnvironment } from '../../domain/index';
import type { MapProject } from '../../domain/schema/mapSchema';
import { MapCollisionQuery } from '../../src/game/systems/MapCollisionQuery';
import { WorldState } from '../../src/game/WorldState';
import { compileV3ProjectToCityMap } from '../../src/map/V3RuntimeBridge';

describe('ビル当たり判定の連続矩形化 (めり込み・余白ブロック解消)', () => {
  it('建物の実フットプリント境界 (1cm単位) で正確に進入不可/進入可能が切り替わる', () => {
    const tileRoles: Record<string, string> = {};
    for (let by = 0; by < 20; by++) {
      for (let bx = 0; bx < 20; bx++) {
        tileRoles[`${bx},${by}`] = bx === 0 && by === 0 ? 'office' : 'plaza';
      }
    }
    const project: MapProject = {
      version: '3.0.0',
      spec: {
        name: 'exact-col',
        description: 'test',
        chunksX: 1,
        chunksY: 1,
        seed: 7,
        hasCircularTrain: false,
        biomes: [{ id: 'downtown', name: 'Downtown' }],
      },
      nodes: [],
      edges: [],
      zoningAreas: [],
      terrainCells: [],
      objects: [],
      tileRoles,
    };

    const env = buildProceduralEnvironment(project);
    expect(env.buildings).toHaveLength(1);
    const b = env.buildings[0];
    const cityMap = compileV3ProjectToCityMap(project, 'shibuya');
    expect(cityMap.buildingBoxes).toBeDefined();
    expect(cityMap.buildingBoxes).toHaveLength(1);

    const query = new MapCollisionQuery(cityMap, () => [], { terrain: null, random: Math.random });
    const rightEdge = b.x + b.w * 0.5;
    // ビルの右端から 0.4m 内側（4m タイル量子化では抜け落ちやすかった端の領域）は確実にブロックされる
    expect(query.isPointBlocked(rightEdge - 0.4, b.y, 0.3)).toBe(true);
    // ビルの右端から 0.6m 外側（半径 0.3m なので壁に届かない）はブロックされず通行可能
    expect(query.isPointBlocked(rightEdge + 0.6, b.y, 0.3)).toBe(false);
  });

  it('車両が buildingBoxes のオーバーハング領域に衝突しても建物内にめり込まない', () => {
    const world = new WorldState({
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: false,
      maxWantedLevel: 4,
    });
    const box = world.map.buildingBoxes?.[0];
    expect(box).toBeDefined();
    // 建物矩形の右端の外から高速で突入させても建物内にめり込まないこと
    const car = world.spawnVehicle('sedan', box!.maxX + 3.0, (box!.minY + box!.maxY) * 0.5, Math.PI);
    for (let i = 0; i < 20; i++) {
      car.vx = -25;
      car.vy = 0;
      world.step(1 / 60);
    }
    expect(car.x).toBeGreaterThanOrEqual(box!.maxX + 1.0);
  });
});
