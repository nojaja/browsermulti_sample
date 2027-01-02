import type { MapProject } from '../../../src/domain/schema/mapSchema';

/**
 * テスト用ベースプロジェクトを生成する
 * @param overrides 上書きプロパティ
 * @returns マッププロジェクト
 */
export function makeProject(overrides?: Partial<MapProject>): MapProject {
  return {
    version: '3.0.0',
    spec: {
      name: 'spec-alignment-test',
      description: 'test',
      chunksX: 1,
      chunksY: 1,
      seed: 101,
      hasCircularTrain: false,
      biomes: [{ id: 'downtown', name: 'Downtown' }],
    },
    nodes: [],
    edges: [],
    zoningAreas: [],
    terrainCells: Array.from({ length: 64 }, () => ({ z: 0, slopeEast: false, slopeSouth: false })),
    objects: [],
    ...overrides,
  };
}
