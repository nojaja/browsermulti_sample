import {
  type BiomeDefinition,
  type MapEdge,
  type MapNode,
  type MapObjectPlacement,
  type MapProject,
  PLACEMENT_BLOCKS_PER_CHUNK,
  TERRAIN_CELLS_PER_CHUNK,
  type TerrainCell,
} from '../../domain/schema/mapSchema';
import { WorldState } from '../../src/game/WorldState';

export interface TestProjectOptions {
  chunksX?: number;
  chunksY?: number;
  seed?: number;
  nodes?: MapNode[];
  edges?: MapEdge[];
  objects?: MapObjectPlacement[];
  tileRoles?: Record<string, string>;
  biomes?: BiomeDefinition[];
  configureCell?: (gx: number, gy: number) => TerrainCell;
}

/**
 * assets/map/v3 に依存しない検証用 MapProject を生成する
 * @param options 生成オプション
 * @returns MapProject
 */
export function createTestMapProject(options: TestProjectOptions = {}): MapProject {
  const chunksX = options.chunksX ?? 4;
  const chunksY = options.chunksY ?? 4;
  const cellsW = chunksX * TERRAIN_CELLS_PER_CHUNK;
  const cellsH = chunksY * TERRAIN_CELLS_PER_CHUNK;

  const terrainCells: TerrainCell[] = [];
  for (let gy = 0; gy < cellsH; gy++) {
    for (let gx = 0; gx < cellsW; gx++) {
      terrainCells.push(
        options.configureCell ? options.configureCell(gx, gy) : { z: 0, slopeEast: true, slopeSouth: true },
      );
    }
  }

  const biomes: BiomeDefinition[] = options.biomes ?? [
    {
      id: 'test_biome',
      name: 'テスト街',
      color: '#38bdf8',
      goodCarCount: 0,
      badCarCount: 0,
      policeCarCount: 0,
      hansyaCarCount: 0,
      civilianCount: 0,
      policePedCount: 0,
      carthiefCount: 0,
      muggerCount: 0,
      sideBySideWalkerCount: 0,
      hansyaCharCount: 0,
    },
  ];
  const defaultBiomeId = biomes[0].id;
  const chunkBiomes: Record<string, string> = {};
  for (let cy = 0; cy < chunksY; cy++) {
    for (let cx = 0; cx < chunksX; cx++) {
      chunkBiomes[`${cx},${cy}`] = defaultBiomeId;
    }
  }

  return {
    version: '3.0',
    id: 'test_map',
    spec: {
      id: 'test_map',
      name: 'テスト用検証マップ',
      description: '自動テスト用の検証マッププロジェクト',
      chunksX,
      chunksY,
      seed: options.seed ?? 42,
      hasCircularTrain: false,
      hasBorderPadding: false,
      biomes,
    },
    terrainCells,
    chunkBiomes,
    zoningAreas: [],
    nodes: options.nodes ?? [],
    edges: options.edges ?? [],
    objects: options.objects ?? [],
    ...(options.tileRoles ? { tileRoles: options.tileRoles } : {}),
  };
}

/**
 * 全配置ブロックを公園（非建物）として埋めた tileRoles を生成する
 * @param chunksX 横チャンク数
 * @param chunksY 縦チャンク数
 * @returns tileRoles
 */
export function buildParkTileRoles(chunksX: number, chunksY: number): Record<string, string> {
  const tileRoles: Record<string, string> = {};
  for (let by = 0; by < chunksY * PLACEMENT_BLOCKS_PER_CHUNK; by++) {
    for (let bx = 0; bx < chunksX * PLACEMENT_BLOCKS_PER_CHUNK; bx++) {
      tileRoles[`${bx},${by}`] = 'park';
    }
  }
  return tileRoles;
}

/**
 * 坂道・高台（0m → 12m）を持つ検証用 MapProject を生成する（建物なし）
 * x=250..350, y=200..400 の範囲が東に向かって 0m から 12m へ上がるスロープ＆高台になる。
 * @returns MapProject
 */
export function createSlopePlateauTestProject(): MapProject {
  return createTestMapProject({
    chunksX: 4,
    chunksY: 4,
    tileRoles: buildParkTileRoles(4, 4),
    /**
     * 坂道・高台用セル生成コールバック
     * @param gx セル X
     * @param gy セル Y
     * @returns 地形セル
     */
    configureCell: (gx, gy) => {
      // x=250..325 (gx=10..12) を東上がりの坂道、gx>=13 (x>=325) かつ gy=8..15 を 12m 高台にする
      let z = 0;
      if (gy >= 6 && gy <= 18) {
        if (gx === 10) z = 3;
        else if (gx === 11) z = 7;
        else if (gx >= 12 && gx <= 16) z = 12;
      }
      return { z, slopeEast: true, slopeSouth: true };
    },
  });
}

/**
 * 軽量な検証用 WorldState を生成する（shibuya マップの読込・コンパイルや NPC 自動スポーンを省く）
 * @param options 生成オプション
 * @param options.chunksX 横チャンク数（既定 2 = 400m）
 * @param options.chunksY 縦チャンク数（既定 2 = 400m）
 * @param options.copsEnabled 警察を有効にするか（既定 false）
 * @param options.seed 乱数シード
 * @param options.flatPark 全配置ブロックを建物なし公園にするか（既定 true）
 * @returns テスト用 WorldState
 */
export function createMinimalTestWorld(
  options: { chunksX?: number; chunksY?: number; copsEnabled?: boolean; seed?: number; flatPark?: boolean } = {},
): WorldState {
  const chunksX = options.chunksX ?? 2;
  const chunksY = options.chunksY ?? 2;
  const flatPark = options.flatPark ?? true;
  const project = createTestMapProject({
    chunksX,
    chunksY,
    seed: options.seed,
    tileRoles: flatPark ? buildParkTileRoles(chunksX, chunksY) : undefined,
  });
  return new WorldState(
    {
      mode: 'points',
      mapId: 'shibuya',
      targetValue: 50000,
      timeLimitSec: 300,
      copsEnabled: options.copsEnabled ?? false,
      maxWantedLevel: 4,
    },
    { project, seed: options.seed },
  );
}
