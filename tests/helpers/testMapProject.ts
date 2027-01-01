import {
  type BiomeDefinition,
  CHUNK_METERS,
  type MapEdge,
  type MapNode,
  type MapObjectPlacement,
  type MapProject,
  PLACEMENT_BLOCKS_PER_CHUNK,
  TERRAIN_CELLS_PER_CHUNK,
  type TerrainCell,
} from '../../src/domain/schema/mapSchema';
import { WorldState } from '../../src/game-app/game/WorldState';
import { TileType } from '../../src/map/MapTypes';
import type { applyBlockCollisions } from '../../src/map/runtime/BuildingTileRaster';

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
  return buildUniformTileRoles(chunksX, chunksY, 'park');
}

/**
 * 全配置ブロックを広場として埋めた tileRoles を生成する。
 * 建物も草も生えずシーン構築が最も速いので、地面の中身を検証しないテストで使う。
 * @param chunksX 横チャンク数
 * @param chunksY 縦チャンク数
 * @returns tileRoles
 */
export function buildPlazaTileRoles(chunksX: number, chunksY: number): Record<string, string> {
  return buildUniformTileRoles(chunksX, chunksY, 'plaza');
}

/**
 * 全配置ブロックを同じ用途で埋めた tileRoles を生成する
 * @param chunksX 横チャンク数
 * @param chunksY 縦チャンク数
 * @param role 用途
 * @returns tileRoles
 */
function buildUniformTileRoles(chunksX: number, chunksY: number, role: string): Record<string, string> {
  const tileRoles: Record<string, string> = {};
  for (let by = 0; by < chunksY * PLACEMENT_BLOCKS_PER_CHUNK; by++) {
    for (let bx = 0; bx < chunksX * PLACEMENT_BLOCKS_PER_CHUNK; bx++) {
      tileRoles[`${bx},${by}`] = role;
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

/**
 * 渋谷テストマップ（shibuya_test.json）を用いた検証用 WorldState を生成する
 * @param copsEnabled 警察を有効にするか（既定 false）
 * @param maxWantedLevel 最大手配度（既定 6）
 * @returns テスト用 WorldState
 */
export function createShibuyaTestWorld(copsEnabled = false, maxWantedLevel = 6): WorldState {
  return new WorldState({
    mode: 'points',
    mapId: 'shibuya',
    targetValue: 50000,
    timeLimitSec: 300,
    copsEnabled,
    maxWantedLevel,
  });
}

/**
 * 指定チャンク範囲の地形セル列を切り出す
 * @param base 元の MapProject
 * @param startCx 開始チャンク X
 * @param startCy 開始チャンク Y
 * @param chunksX 横チャンク数
 * @param chunksY 縦チャンク数
 * @returns 切り出した地形セル列
 */
function sliceTerrainCells(
  base: MapProject,
  startCx: number,
  startCy: number,
  chunksX: number,
  chunksY: number,
): TerrainCell[] {
  const baseCols = base.spec.chunksX * TERRAIN_CELLS_PER_CHUNK;
  const cellsW = chunksX * TERRAIN_CELLS_PER_CHUNK;
  const cellsH = chunksY * TERRAIN_CELLS_PER_CHUNK;
  const cellOx = startCx * TERRAIN_CELLS_PER_CHUNK;
  const cellOy = startCy * TERRAIN_CELLS_PER_CHUNK;
  const terrainCells: TerrainCell[] = [];
  for (let gy = 0; gy < cellsH; gy++) {
    for (let gx = 0; gx < cellsW; gx++) {
      terrainCells.push(
        base.terrainCells[(cellOy + gy) * baseCols + (cellOx + gx)] ?? { z: 0, slopeEast: false, slopeSouth: false },
      );
    }
  }
  return terrainCells;
}

/**
 * 指定チャンク範囲の tileRoles を (0, 0) 原点へ平行移動して切り出す
 * @param base 元の MapProject
 * @param startCx 開始チャンク X
 * @param startCy 開始チャンク Y
 * @param chunksX 横チャンク数
 * @param chunksY 縦チャンク数
 * @returns 切り出した tileRoles
 */
function sliceTileRoles(
  base: MapProject,
  startCx: number,
  startCy: number,
  chunksX: number,
  chunksY: number,
): Record<string, string> {
  const blockOx = startCx * PLACEMENT_BLOCKS_PER_CHUNK;
  const blockOy = startCy * PLACEMENT_BLOCKS_PER_CHUNK;
  const blocksW = chunksX * PLACEMENT_BLOCKS_PER_CHUNK;
  const blocksH = chunksY * PLACEMENT_BLOCKS_PER_CHUNK;
  const tileRoles: Record<string, string> = {};
  for (const [key, role] of Object.entries(base.tileRoles ?? {})) {
    const [bxStr, byStr] = key.split(',');
    const bx = Number(bxStr) - blockOx;
    const by = Number(byStr) - blockOy;
    if (bx >= 0 && bx < blocksW && by >= 0 && by < blocksH) {
      tileRoles[`${bx},${by}`] = role;
    }
  }
  return tileRoles;
}

/**
 * 既存の MapProject から指定チャンク範囲だけを切り出し、(0, 0) 原点へ平行移動した軽量プロジェクトを返す
 * 3D シーン構築テストで実マップの建物・道路構造を保ったまま処理面積を縮小するために使用する。
 * @param base 元の MapProject
 * @param startCx 切り出し開始チャンク X
 * @param startCy 切り出し開始チャンク Y
 * @param chunksX 切り出す横チャンク数
 * @param chunksY 切り出す縦チャンク数
 * @returns 切り出した MapProject
 */
export function sliceProjectToChunks(
  base: MapProject,
  startCx: number,
  startCy: number,
  chunksX: number,
  chunksY: number,
): MapProject {
  const chunkBiomes: Record<string, string> = {};
  for (let cy = 0; cy < chunksY; cy++) {
    for (let cx = 0; cx < chunksX; cx++) {
      const b = base.chunkBiomes?.[`${startCx + cx},${startCy + cy}`];
      if (b) chunkBiomes[`${cx},${cy}`] = b;
    }
  }

  const ox = startCx * CHUNK_METERS;
  const oy = startCy * CHUNK_METERS;
  const maxX = chunksX * CHUNK_METERS;
  const maxY = chunksY * CHUNK_METERS;
  const nodes = base.nodes
    .filter((n) => n.x >= ox && n.x <= ox + maxX && n.y >= oy && n.y <= oy + maxY)
    .map((n) => ({ ...n, x: n.x - ox, y: n.y - oy }));
  const nodeIds = new Set(nodes.map((n) => n.id));
  const edges = base.edges
    .filter((e) => nodeIds.has(e.from) && nodeIds.has(e.to))
    .map((e) => ({
      ...e,
      controlPoints: e.controlPoints.map(([px, py]): [number, number] => [px - ox, py - oy]),
    }));
  const objects = (base.objects ?? [])
    .filter((o) => o.x >= ox && o.x <= ox + maxX && o.y >= oy && o.y <= oy + maxY)
    .map((o) => ({ ...o, x: o.x - ox, y: o.y - oy }));
  const zoningAreas = base.zoningAreas.map((z) => ({
    ...z,
    polygon: z.polygon.map(([px, py]): [number, number] => [px - ox, py - oy]),
  }));

  return {
    ...base,
    spec: { ...base.spec, chunksX, chunksY, hasBorderPadding: false, hasCircularTrain: false },
    terrainCells: sliceTerrainCells(base, startCx, startCy, chunksX, chunksY),
    chunkBiomes,
    tileRoles: sliceTileRoles(base, startCx, startCy, chunksX, chunksY),
    nodes,
    edges,
    objects,
    zoningAreas,
  };
}

/**
 * 全面を公園のタイルにした、建物の当たり判定を書き込む前のマップ
 * @param size 一辺のタイル数
 * @returns コンパイル済みマップの、当たり判定に使う部分
 */
export function createBlankCityMap(size: number): Parameters<typeof applyBlockCollisions>[0] {
  const cells = size * size;
  return {
    width: size,
    height: size,
    tiles: new Uint8Array(cells).fill(TileType.PARK),
    heights: new Uint8Array(cells),
    baseElevations: new Uint8Array(cells),
    roadArrows: new Uint8Array(cells),
    stopLines: new Uint8Array(cells),
    crosswalks: new Uint8Array(cells),
    roadMask: new Uint8Array(cells),
  } as unknown as Parameters<typeof applyBlockCollisions>[0];
}
