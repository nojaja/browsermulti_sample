import { describe, expect, it } from 'vitest';
import {
  buildRoadNetworkGeometry,
  evaluateTerrainElevation,
  mulberry32,
  placeChunkBlocks,
  selectBlueprintRendezvous,
} from '../../src/domain/index';
import {
  type BlueprintSlot,
  CHUNK_METERS,
  DEFAULT_WORLD_CHUNKS_X,
  DEFAULT_WORLD_CHUNKS_Y,
  type MapEdge,
  type MapNode,
  type MapProject,
  PLACEMENT_BLOCK_METERS,
  PLACEMENT_BLOCKS_PER_CHUNK,
  REGION_CHUNKS,
  REGION_METERS,
  TERRAIN_CELL_METERS,
  TERRAIN_CELLS_PER_CHUNK,
  type TerrainCell,
} from '../../src/domain/schema/mapSchema';

/**
 * 1 チャンク・全面スロープの最小テストプロジェクト生成
 * @returns テスト用 MapProject
 */
function createMinimalProject(): MapProject {
  const cells: TerrainCell[] = Array.from({ length: TERRAIN_CELLS_PER_CHUNK * TERRAIN_CELLS_PER_CHUNK }, () => ({
    z: 0,
    slopeEast: true,
    slopeSouth: true,
  }));
  return {
    version: '3.0',
    spec: {
      id: 'domain_arch',
      name: 'domain_arch',
      description: '',
      chunksX: 1,
      chunksY: 1,
      seed: 12345,
      hasCircularTrain: false,
      biomes: [{ id: 'shibuya_neon', name: 'shibuya_neon' }],
    },
    nodes: [
      { id: 'n1', x: 0, y: 100, z: 0, hasTrafficLight: true },
      { id: 'n2', x: 200, y: 100, z: 0, hasTrafficLight: true },
    ],
    edges: [
      {
        id: 'e1',
        kind: 'road',
        from: 'n1',
        to: 'n2',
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
        id: 'z_low',
        priority: 1,
        biome: 'residential',
        archetype: 'suburban',
        heightMultiplier: 1.0,
        density: 0.8,
        seed: 10,
        polygon: [
          [0, 0],
          [200, 0],
          [200, 200],
          [0, 200],
        ],
      },
      {
        id: 'z_high',
        priority: 10,
        biome: 'shibuya_neon',
        archetype: 'commercial',
        heightMultiplier: 2.0,
        density: 1.0,
        seed: 20,
        polygon: [
          [20, 20],
          [120, 20],
          [120, 80],
          [20, 80],
        ],
        fixedBlueprintId: 'bp_fixed_tower',
      },
    ],
    terrainCells: cells,
  };
}

describe('共通ドメインロジック (map_architecture_and_editor_spec)', () => {
  it('空間階層定数が仕様通り（200mチャンク, 4x4リージョン, 25m地形, 10mブロック, 20x30ワールド）である', () => {
    expect(CHUNK_METERS).toBe(200);
    expect(REGION_CHUNKS).toBe(4);
    expect(REGION_METERS).toBe(800);
    expect(TERRAIN_CELL_METERS).toBe(25);
    expect(TERRAIN_CELLS_PER_CHUNK).toBe(8);
    expect(PLACEMENT_BLOCK_METERS).toBe(10);
    expect(PLACEMENT_BLOCKS_PER_CHUNK).toBe(20);
    expect(DEFAULT_WORLD_CHUNKS_X).toBe(20);
    expect(DEFAULT_WORLD_CHUNKS_Y).toBe(30);
  });

  it('Mulberry32 決定論的 PRNG が同一シードで同一乱数列を返す', () => {
    const rngA = mulberry32(9999);
    const rngB = mulberry32(9999);
    const seqA = [rngA(), rngA(), rngA()];
    const seqB = [rngB(), rngB(), rngB()];
    expect(seqA).toEqual(seqB);
    expect(seqA[0]).toBeGreaterThanOrEqual(0);
    expect(seqA[0]).toBeLessThan(1);
  });

  it('Rendezvous Hashing により新規ブループリント追加時も既存座標の選定安定性が保たれる', () => {
    const basePool: BlueprintSlot[] = [
      { assetId: 'bldg_a', weight: 1, span: [1, 1], alignToRoad: true },
      { assetId: 'bldg_b', weight: 1, span: [1, 1], alignToRoad: true },
      { assetId: 'bldg_c', weight: 1, span: [1, 1], alignToRoad: true },
    ];
    const extendedPool: BlueprintSlot[] = [
      ...basePool,
      { assetId: 'bldg_new', weight: 1, span: [1, 1], alignToRoad: true },
    ];

    let unchanged = 0;
    for (let i = 0; i < 40; i++) {
      const a = selectBlueprintRendezvous(basePool, i * 10, 50, 42);
      const b = selectBlueprintRendezvous(extendedPool, i * 10, 50, 42);
      if (a.assetId === b.assetId) unchanged++;
    }
    // Rendezvous Hashing の理論値 (3/4 = 75%) に近い高い安定性があること
    expect(unchanged).toBeGreaterThanOrEqual(24);
  });

  it('25m地形グリッドでスロープ補間と非補間（崖）フラグを正しく評価できる', () => {
    const cells: TerrainCell[] = Array.from({ length: 64 }, () => ({
      z: 0,
      slopeEast: true,
      slopeSouth: true,
    }));
    cells[0] = { z: 0, slopeEast: true, slopeSouth: true };
    cells[1] = { z: 10, slopeEast: false, slopeSouth: true };

    const midSlope = evaluateTerrainElevation(cells, 1, 12.5, 0);
    expect(midSlope.z).toBeCloseTo(5.0, 2);
    expect(midSlope.isCliffEdge).toBe(false);

    const cliffSample = evaluateTerrainElevation(cells, 1, 25, 0);
    expect(cliffSample.isCliffEdge).toBe(true);
  });

  it('優先度付き多角形ゾーニングと10mマルチブロック衝突除外＋1x1フォールバック補完を行う', () => {
    const project = createMinimalProject();
    const pool: BlueprintSlot[] = [
      { assetId: 'bp_fixed_tower', weight: 1, span: [2, 2], alignToRoad: true },
      { assetId: 'park_1x1', weight: 1, span: [1, 1], alignToRoad: false, isFallback: true },
    ];
    const placed = placeChunkBlocks(project, 0, 0, pool);
    expect(placed.length).toBeGreaterThan(0);

    // 道路中心 (y=100) 付近のブロックは占有除外されていること
    const onRoad = placed.filter((b) => b.by === 10 || b.by === 9);
    expect(onRoad).toHaveLength(0);

    // 優先度高の多角形エリア内部では bp_fixed_tower が選定され、端の余白にはフォールバックが入ること
    expect(placed.some((b) => b.assetId === 'bp_fixed_tower')).toBe(true);
    expect(placed.some((b) => b.isFallback)).toBe(true);
  });

  it('4レイヤープロシージャル道路生成・交差点トリム・分離帯セットバック・鋭角警告を行う', () => {
    const nodes: MapNode[] = [
      { id: 'center', x: 100, y: 100, z: 0, hasTrafficLight: true },
      { id: 'east', x: 200, y: 100, z: 0 },
      { id: 'north', x: 100, y: 0, z: 0 },
      { id: 'acute', x: 190, y: 80, z: 0 }, // east と 30度未満の鋭角
    ];
    const edges: MapEdge[] = [
      {
        id: 'e_east',
        kind: 'road',
        from: 'center',
        to: 'east',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: 'R3_4L_MED',
        medianStyle: 'planted_trees',
        sidewalkLeft: 'S2_BOULEVARD',
        sidewalkRight: 'S2_BOULEVARD',
      },
      {
        id: 'e_north',
        kind: 'road',
        from: 'center',
        to: 'north',
        geometryType: 'spline',
        controlPoints: [[110, 50]],
        elevationMode: 'ground',
        roadProfile: 'R2_4L',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
      {
        id: 'e_acute',
        kind: 'road',
        from: 'center',
        to: 'acute',
        geometryType: 'line',
        controlPoints: [],
        elevationMode: 'ground',
        roadProfile: 'R1_2L',
        medianStyle: 'none',
        sidewalkLeft: 'S1_STANDARD',
        sidewalkRight: 'S1_STANDARD',
      },
    ];

    const mesh = buildRoadNetworkGeometry(nodes, edges);
    expect(mesh.layer1RoadVertices.length).toBeGreaterThan(0);
    expect(mesh.layer2LineVertices.length).toBeGreaterThan(0);
    expect(mesh.layer3DecalPlacements.length).toBeGreaterThan(0);
    expect(mesh.intersectionCores.some((c) => c.nodeId === 'center')).toBe(true);
    expect(mesh.warnings.some((w) => w.code === 'ACUTE_INTERSECTION')).toBe(true);
  });
});
