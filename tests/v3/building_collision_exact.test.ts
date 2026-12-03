import { describe, expect, it } from 'vitest';
import { buildProceduralEnvironment } from '../../domain/index';
import type { MapProject } from '../../domain/schema/mapSchema';
import { MapCollisionQuery } from '../../src/game/systems/MapCollisionQuery';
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
});
