import { describe, expect, it } from 'vitest';
import { buildProceduralEnvironment } from '../../src/domain/index';
import type { MapProject } from '../../src/domain/schema/mapSchema';
import { MapCollisionQuery } from '../../src/game-app/game/systems/collision/MapCollisionQuery';
import { compileV3ProjectToCityMap } from '../../src/map/V3RuntimeBridge';
import { seededRandom } from '../helpers/world/seededRandom';

/**
 * テスト用の駅ビル検証マッププロジェクトを生成する
 * @param elevationMode 鉄道の高度モード
 * @param customHeightMeters custom 時の高さ [m]
 * @returns MapProject
 */
function makeStationTestProject(elevationMode: 'viaduct' | 'custom', customHeightMeters?: number): MapProject {
  return {
    version: '3.0.0',
    spec: {
      name: `station-${elevationMode}`,
      description: 'test',
      chunksX: 1,
      chunksY: 1,
      seed: 11,
      hasCircularTrain: false,
      biomes: [{ id: 'downtown', name: 'Downtown' }],
    },
    nodes: [
      { id: 'r0', x: 10, y: 105, z: 0 },
      { id: 'r1', x: 190, y: 105, z: 0 },
    ],
    edges: [
      {
        id: 'rail0',
        kind: 'rail',
        from: 'r0',
        to: 'r1',
        geometryType: 'line',
        controlPoints: [],
        elevationMode,
        ...(customHeightMeters !== undefined ? { customHeightMeters } : {}),
        roadProfile: 'R1_2L',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
    ],
    zoningAreas: [],
    terrainCells: Array.from({ length: 64 }, () => ({ z: 0, slopeEast: false, slopeSouth: false })),
    objects: [],
    tileRoles: {
      '9,9': 'station',
      '10,9': 'station',
      '9,10': 'station',
      '10,10': 'station',
      '9,11': 'station',
      '10,11': 'station',
    },
  };
}

describe('駅ビルの当たり判定', () => {
  it('高架鉄道・地上鉄道を跨ぐ駅ビルにも当たり判定 (collisionParts) が生成され通行をブロックする', () => {
    // 1. 高架駅ビルは地上階全体がブロックされる
    const viaductProj = makeStationTestProject('viaduct');
    const viaductEnv = buildProceduralEnvironment(viaductProj);
    const viaductStation = viaductEnv.buildings.find((b) => b.kind === 'station_complex');
    expect(viaductStation).toBeDefined();
    expect(viaductStation!.collisionParts.length).toBeGreaterThan(0);

    const viaductMap = compileV3ProjectToCityMap(viaductProj, 'shibuya');
    const viaductQuery = new MapCollisionQuery(viaductMap, () => [], { terrain: null, random: seededRandom() });
    expect(viaductQuery.isPointBlocked(viaductStation!.x, viaductStation!.y, 0.3)).toBe(true);

    // 2. 低層/地上通過鉄道駅ビルは線路中心は空けつつ、両脇の駅舎壁がブロックされる
    const groundProj = makeStationTestProject('custom', 1.0);
    const groundEnv = buildProceduralEnvironment(groundProj);
    const groundStation = groundEnv.buildings.find((b) => b.kind === 'station_complex');
    expect(groundStation).toBeDefined();
    expect(groundStation!.collisionParts.length).toBeGreaterThanOrEqual(2);

    const groundMap = compileV3ProjectToCityMap(groundProj, 'shibuya');
    const groundQuery = new MapCollisionQuery(groundMap, () => [], { terrain: null, random: seededRandom() });
    const wallPart = groundStation!.collisionParts[0];
    expect(groundQuery.isPointBlocked(wallPart.x, wallPart.y, 0.3)).toBe(true);
  });
});
