import type { MapProject } from '../../src/domain/schema/mapSchema';
import { WorldState } from '../../src/game-app/game/WorldState';

/**
 * テスト用の最小 v3 プロジェクトを生成する
 * @returns MapProject
 */
export function makeMinimalProject(): MapProject {
  return {
    version: '3.0.0',
    spec: {
      name: 'phase3-test',
      description: 'test',
      chunksX: 1,
      chunksY: 1,
      seed: 101,
      hasCircularTrain: false,
      biomes: [{ id: 'downtown', name: 'Downtown' }],
    },
    nodes: [
      { id: 'n0', x: 20, y: 100, z: 0 },
      { id: 'n1', x: 220, y: 100, z: 0 },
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
    ],
    zoningAreas: [],
    terrainCells: Array.from({ length: 64 }, () => ({ z: 0, slopeEast: false, slopeSouth: false })),
    objects: [],
    tileRoles: {},
  };
}

/**
 * テスト用ワールドを生成する
 * @param seed 乱数シード
 * @returns WorldState
 */
export function makeTestWorld(seed = 42): WorldState {
  return new WorldState(
    {
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: true,
      maxWantedLevel: 6,
    },
    { project: makeMinimalProject(), seed },
  );
}
