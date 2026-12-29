import {
  CHUNK_METERS,
  type MapEdge,
  type MapNode,
  type MapObjectPlacement,
  type MapPrecomputedData,
  type MapProject,
  type MapSpecMeta,
  type TerrainCell,
  type TutorialConfig,
  type ZoningArea,
} from '../schema/mapSchema';
import type { TarEntry } from './tar';

/** 1チャンクあたりの地形セル数（縦横） */
const TERRAIN_CELLS_PER_CHUNK = 8;
/** 1チャンクあたりの配置ブロック数（縦横） */
const BLOCKS_PER_CHUNK = 20;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

/** v4 マップのメタデータ（`meta.json`） */
export interface V4MapMeta {
  version: '4.0';
  id: string;
  spec: MapSpecMeta;
  nodes: MapNode[];
  edges: MapEdge[];
  zoningAreas: ZoningArea[];
  chunkBiomes?: Record<string, string>;
  precomputed?: MapPrecomputedData;
  tutorial?: TutorialConfig;
  updatedAt?: number;
  /** 配布パッケージ内容から算出された決定論的コンテンツハッシュ */
  hash?: string;
}

/** v4 マップのチャンクデータ（`chunks/<cx>_<cy>.json`） */
export interface V4MapChunkData {
  cx: number;
  cy: number;
  biome?: string;
  terrainCells: TerrainCell[];
  tileRoles: Record<string, string>;
  objects: MapObjectPlacement[];
}

/**
 * チャンク座標を範囲内へクランプする
 * @param val 座標値
 * @param maxChunks 最大チャンク数
 * @returns クランプ後の座標値
 */
function clampChunkCoord(val: number, maxChunks: number): number {
  if (val < 0) return 0;
  if (val >= maxChunks) return Math.max(0, maxChunks - 1);
  return val;
}

/**
 * チャンク配列キーを生成する
 * @param cx チャンク X 座標
 * @param cy チャンク Y 座標
 * @returns `"cx_cy"` 形式のキー
 */
export function formatV4ChunkKey(cx: number, cy: number): string {
  return `${cx}_${cy}`;
}

/**
 * 初期チャンクマップを構築する
 * @param chunksX X 方向チャンク数
 * @param chunksY Y 方向チャンク数
 * @param chunkBiomes チャンク別バイオーム辞書
 * @returns チャンク辞書
 */
function createEmptyChunkMap(
  chunksX: number,
  chunksY: number,
  chunkBiomes?: Record<string, string>,
): Map<string, V4MapChunkData> {
  const chunkMap = new Map<string, V4MapChunkData>();
  for (let cy = 0; cy < chunksY; cy++) {
    for (let cx = 0; cx < chunksX; cx++) {
      chunkMap.set(formatV4ChunkKey(cx, cy), {
        cx,
        cy,
        biome: chunkBiomes?.[`${cx},${cy}`],
        terrainCells: [],
        tileRoles: {},
        objects: [],
      });
    }
  }
  return chunkMap;
}

/**
 * 単一の MapProject を v4 形式（`meta.json` ＋ チャンク配列）へ分割する
 * @param project 分割元のマッププロジェクト
 * @param updatedAt 更新タイムスタンプ（省略時は現在時刻）
 * @returns メタデータと全チャンクデータ
 */
export function splitMapProjectToV4(
  project: MapProject,
  updatedAt = Date.now(),
): { meta: V4MapMeta; chunks: V4MapChunkData[] } {
  const chunksX = Math.max(1, project.spec.chunksX);
  const chunksY = Math.max(1, project.spec.chunksY);
  const id = project.spec.id || project.id || 'untitled';
  const chunkMap = createEmptyChunkMap(chunksX, chunksY, project.chunkBiomes);

  const gridW = chunksX * TERRAIN_CELLS_PER_CHUNK;
  for (let i = 0; i < project.terrainCells.length; i++) {
    const cx = clampChunkCoord(Math.floor((i % gridW) / TERRAIN_CELLS_PER_CHUNK), chunksX);
    const cy = clampChunkCoord(Math.floor(Math.floor(i / gridW) / TERRAIN_CELLS_PER_CHUNK), chunksY);
    chunkMap.get(formatV4ChunkKey(cx, cy))?.terrainCells.push(project.terrainCells[i]);
  }

  for (const [key, role] of Object.entries(project.tileRoles ?? {})) {
    const [bxStr, byStr] = key.split(',');
    const cx = clampChunkCoord(Math.floor(Number(bxStr) / BLOCKS_PER_CHUNK), chunksX);
    const cy = clampChunkCoord(Math.floor(Number(byStr) / BLOCKS_PER_CHUNK), chunksY);
    const chunk = chunkMap.get(formatV4ChunkKey(cx, cy));
    if (chunk) chunk.tileRoles[key] = role;
  }

  for (const obj of project.objects ?? []) {
    const cx = clampChunkCoord(Math.floor(obj.x / CHUNK_METERS), chunksX);
    const cy = clampChunkCoord(Math.floor(obj.y / CHUNK_METERS), chunksY);
    chunkMap.get(formatV4ChunkKey(cx, cy))?.objects.push(obj);
  }

  const meta: V4MapMeta = {
    version: '4.0',
    id,
    spec: { ...project.spec, id },
    nodes: project.nodes,
    edges: project.edges,
    zoningAreas: project.zoningAreas,
    chunkBiomes: project.chunkBiomes,
    precomputed: project.precomputed,
    ...(project.tutorial ? { tutorial: project.tutorial } : {}),
    updatedAt,
  };

  return {
    meta,
    chunks: Array.from(chunkMap.values()),
  };
}

/**
 * 1チャンク分の地形セルをグローバル配列へ書き戻す
 * @param chunk チャンクデータ
 * @param terrainCells 出力先の地形セル配列
 * @param gridW グローバルグリッド幅
 */
function copyChunkTerrainCells(chunk: V4MapChunkData, terrainCells: TerrainCell[], gridW: number): void {
  for (const [i, cell] of chunk.terrainCells.entries()) {
    const lx = i % TERRAIN_CELLS_PER_CHUNK;
    const ly = Math.floor(i / TERRAIN_CELLS_PER_CHUNK);
    const gx = chunk.cx * TERRAIN_CELLS_PER_CHUNK + lx;
    const gy = chunk.cy * TERRAIN_CELLS_PER_CHUNK + ly;
    const globalIdx = gy * gridW + gx;
    if (globalIdx >= 0 && globalIdx < terrainCells.length) {
      terrainCells[globalIdx] = cell;
    }
  }
}

/**
 * v4 メタデータとロード済みチャンク群から MapProject を組み立てる（部分チャンクのみでも構築可能）
 * @param meta v4 メタデータ
 * @param chunks ロード済みのチャンク配列
 * @returns 組み立てられた MapProject
 */
export function assembleMapProjectFromV4(meta: V4MapMeta, chunks: readonly V4MapChunkData[]): MapProject {
  const chunksX = Math.max(1, meta.spec.chunksX);
  const chunksY = Math.max(1, meta.spec.chunksY);
  const gridW = chunksX * TERRAIN_CELLS_PER_CHUNK;
  const totalCells = gridW * chunksY * TERRAIN_CELLS_PER_CHUNK;
  const hasAnyTerrain = chunks.some((c) => c.terrainCells.length > 0);
  const terrainCells: TerrainCell[] = hasAnyTerrain
    ? Array.from({ length: totalCells }, () => ({
        z: 0,
        slopeNorth: true,
        slopeEast: true,
        slopeSouth: true,
        slopeWest: true,
      }))
    : [];
  const tileRoles: Record<string, string> = {};
  const objects: MapObjectPlacement[] = [];
  const chunkBiomes: Record<string, string> = { ...(meta.chunkBiomes ?? {}) };

  for (const chunk of chunks) {
    if (hasAnyTerrain) {
      copyChunkTerrainCells(chunk, terrainCells, gridW);
    }
    Object.assign(tileRoles, chunk.tileRoles);
    objects.push(...chunk.objects);
    if (chunk.biome) {
      chunkBiomes[`${chunk.cx},${chunk.cy}`] = chunk.biome;
    }
  }

  return {
    version: '3.0',
    id: meta.id,
    spec: meta.spec,
    nodes: meta.nodes,
    edges: meta.edges,
    zoningAreas: meta.zoningAreas,
    terrainCells,
    objects,
    chunkBiomes: Object.keys(chunkBiomes).length > 0 ? chunkBiomes : undefined,
    tileRoles: Object.keys(tileRoles).length > 0 ? tileRoles : undefined,
    precomputed: meta.precomputed,
    ...(meta.tutorial ? { tutorial: meta.tutorial } : {}),
  };
}

/**
 * v4 メタデータとチャンク配列を tar エントリ配列へ変換する
 * @param meta v4 メタデータ
 * @param chunks チャンク配列
 * @returns tar エントリ一覧
 */
export function v4PartsToTarEntries(meta: V4MapMeta, chunks: readonly V4MapChunkData[]): TarEntry[] {
  const entries: TarEntry[] = [
    {
      name: 'meta.json',
      data: textEncoder.encode(JSON.stringify(meta)),
    },
  ];
  for (const chunk of chunks) {
    entries.push({
      name: `chunks/${formatV4ChunkKey(chunk.cx, chunk.cy)}.json`,
      data: textEncoder.encode(JSON.stringify(chunk)),
    });
  }
  return entries;
}

/**
 * tar エントリ配列から v4 メタデータとチャンク配列を復元する
 * @param entries tar エントリ一覧
 * @returns メタデータとチャンク配列
 */
export function tarEntriesToV4Parts(entries: readonly TarEntry[]): {
  meta: V4MapMeta;
  chunks: V4MapChunkData[];
} {
  let meta: V4MapMeta | null = null;
  const chunks: V4MapChunkData[] = [];

  for (const entry of entries) {
    const normalized = entry.name.replace(/^\.\//, '');
    if (normalized === 'meta.json') {
      meta = JSON.parse(textDecoder.decode(entry.data)) as V4MapMeta;
    } else if (normalized.startsWith('chunks/') && normalized.endsWith('.json')) {
      chunks.push(JSON.parse(textDecoder.decode(entry.data)) as V4MapChunkData);
    }
  }

  if (!meta) {
    throw new Error('Invalid v4 tar archive: meta.json is missing');
  }
  return { meta, chunks };
}
