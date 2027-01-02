import type { MapProject } from '../../../src/domain/schema/mapSchema';

/**
 * X方向に連続スロープと歩道付き道路を持つテスト用 MapProject を生成する
 * @param cellElevationsX X列 (0..7) ごとの標高 [m]
 * @param extraEdges 追加エッジ（高架テスト用など）
 * @returns MapProject
 */
export function makeSlopeProject(cellElevationsX: readonly number[], extraEdges: MapProject['edges'] = []): MapProject {
  const terrainCells = Array.from({ length: 64 }, (_, idx) => {
    const rx = idx % 8;
    const z = cellElevationsX[Math.min(rx, cellElevationsX.length - 1)] ?? 0;
    return { z, slopeEast: true, slopeSouth: true };
  });
  return {
    version: '3.0.0',
    spec: {
      name: 'slope-test',
      description: 'slope verification map',
      chunksX: 1,
      chunksY: 1,
      seed: 42,
      hasCircularTrain: false,
      biomes: [{ id: 'downtown', name: 'Downtown' }],
    },
    nodes: [
      { id: 'n1', x: 10, y: 100, z: 0 },
      { id: 'n2', x: 190, y: 100, z: 0 },
      ...extraEdges.flatMap((e) => [
        { id: `${e.id}_a`, x: 10, y: 140, z: 0 },
        { id: `${e.id}_b`, x: 190, y: 140, z: 0 },
      ]),
    ],
    edges: [
      {
        id: 'road_main',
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
      ...extraEdges,
    ],
    zoningAreas: [],
    terrainCells,
    objects: [],
  };
}
