import { DEFAULT_CAR_COUNTS } from '../domain/schema/biomePopulation';
import { type MapProject, TERRAIN_CELLS_PER_CHUNK } from '../domain/schema/mapSchema';

/**
 * エディタ起動時のサンプルプロジェクト（渋谷周辺の十字路と建物 3 棟）を生成する
 * @returns サンプル MapProject
 */
export function createInitialSampleProject(): MapProject {
  const chunksX = 6;
  const chunksY = 6;
  const cols = chunksX * TERRAIN_CELLS_PER_CHUNK;
  const rows = chunksY * TERRAIN_CELLS_PER_CHUNK;
  return {
    version: '3.0',
    id: 'shibuya_sample',
    spec: {
      id: 'shibuya_sample',
      name: '渋谷サンプル',
      description: 'エディタ初期サンプルプロジェクト',
      chunksX,
      chunksY,
      seed: 2026,
      hasCircularTrain: false,
      hasBorderPadding: true,
      biomes: [
        {
          id: 'shibuya_neon',
          name: '渋谷・原宿繁華街',
          color: '#ec4899',
          ...DEFAULT_CAR_COUNTS,
          civilianCount: 22,
          policePedCount: 2,
          carthiefCount: 2,
          muggerCount: 2,
          sideBySideWalkerCount: 1,
          hansyaCharCount: 3,
        },
        {
          id: 'marunouchi_cbd',
          name: '丸の内ビジネス街',
          color: '#38bdf8',
          ...DEFAULT_CAR_COUNTS,
          civilianCount: 20,
          policePedCount: 3,
          carthiefCount: 1,
          muggerCount: 1,
          sideBySideWalkerCount: 0,
          hansyaCharCount: 0,
        },
        {
          id: 'bunkyo_hill',
          name: '本郷・文京台地',
          color: '#22c55e',
          ...DEFAULT_CAR_COUNTS,
          civilianCount: 14,
          policePedCount: 1,
          carthiefCount: 0,
          muggerCount: 1,
          sideBySideWalkerCount: 0,
          hansyaCharCount: 0,
        },
      ],
    },
    chunkBiomes: {},
    nodes: [
      { id: 'shibuya_c', x: 500, y: 500, z: 0 },
      { id: 'aoyama_e', x: 750, y: 500, z: 0 },
      { id: 'harajuku_n', x: 500, y: 260, z: 0 },
      { id: 'ebisu_s', x: 500, y: 740, z: 0 },
    ],
    edges: [
      {
        id: 'r246_1',
        kind: 'road',
        from: 'shibuya_c',
        to: 'aoyama_e',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: 'R4_6L_MED',
        medianStyle: 'planted_trees',
        sidewalkLeft: 'S3_COMMERCIAL',
        sidewalkRight: 'S3_COMMERCIAL',
      },
      {
        id: 'meiji_n',
        kind: 'road',
        from: 'shibuya_c',
        to: 'harajuku_n',
        geometryType: 'spline',
        controlPoints: [[530, 380]],
        elevationMode: 'ground',
        roadProfile: 'R2_4L',
        medianStyle: 'none',
        sidewalkLeft: 'S2_BOULEVARD',
        sidewalkRight: 'S2_BOULEVARD',
      },
      {
        id: 'meiji_s',
        kind: 'road',
        from: 'shibuya_c',
        to: 'ebisu_s',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: 'R2_4L',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
    ],
    zoningAreas: [
      {
        id: 'zone_shibuya',
        priority: 10,
        biome: 'shibuya_neon',
        archetype: 'dense_alley',
        heightMultiplier: 1.5,
        density: 0.9,
        seed: 101,
        polygon: [
          [320, 320],
          [820, 320],
          [820, 820],
          [320, 820],
        ],
      },
    ],
    terrainCells: Array.from({ length: cols * rows }, () => ({
      z: 0,
      slopeEast: true,
      slopeSouth: true,
    })),
    objects: [],
  };
}
