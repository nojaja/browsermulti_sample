/**
 * 公園・広場・水域の区画と、使用済みの区画の記録
 */
import { lerpHex } from '../../math/scalar';
import {
  CHUNK_METERS,
  type MapNode,
  type MapProject,
  PLACEMENT_BLOCKS_PER_CHUNK,
  PLACEMENT_BLOCK_METERS,
} from '../../schema/mapSchema';
import type { TerrainSurface } from '../../terrain/terrainSurface';
import { type ForestCrown, isForestTile, pushForestCrownsInBlock } from '../forestCanopy';
import { type ParkTreeBlockInput, pushParkTreeInBlock } from '../parkTrees';
import { blockCenter, isClearOfRoads } from '../placement';
import type { ChunkGridContext, EnvOutputAccumulator, SurfaceKind } from './StructureTypes';
import {
  TILE_SURFACE_OFFSET,
  pushAdaptiveSurfacePads,
  pushGrassClumpsInRect,
  smoothGreenColor,
  smoothPlazaColor,
  terrainMeshHeight,
} from './SurfacePads';

/** 木の幹と道路・歩道の外縁との最小の離れ [m]（樹冠が歩道へ少し張り出すのは許す） */
const PARK_TREE_ROAD_MARGIN = 1.5;

/** 森の地面の色（樹冠の下の日陰） */
const FOREST_FLOOR = 0x1f2a12;

/**
 * 公園の地面の色
 * @param x X
 * @param y Y
 * @param seed マップのシード値
 * @param forest 森の中か（樹冠の下なので暗くする）
 * @returns 16 進カラー
 */
export function parkGroundColor(x: number, y: number, seed: number, forest: boolean): number {
  const green = smoothGreenColor(x, y, seed);
  return forest ? lerpHex(green, FOREST_FLOOR, 0.6) : green;
}

/** 公園の 1 ブロックに植える草の株数の候補 */
const PARK_GRASS_COUNTS = [18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30] as const;

/** 水面タイル・Dual-Grid 水面の地形からの高さオフセット [m] */
export const WATER_SURFACE_OFFSET = 0.02;

/**
 * 公園ブロックと草パッチ（10倍密度・歩道除外）を隙間なく配置する。公園が並ぶ所を森にするマップでは樹冠を並べる
 * @param project マッププロジェクト
 * @param nodeMap ノード辞書
 * @param surface 地形表面
 * @param ctx チャンクグリッド文脈
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param bx ブロック X
 * @param by ブロック Y
 * @param hash ハッシュ値
 * @param out 出力先アキュムレータ
 */
export function placeParkBlock(
  project: MapProject,
  nodeMap: Map<string, MapNode>,
  surface: TerrainSurface | undefined,
  ctx: ChunkGridContext,
  cx: number,
  cy: number,
  bx: number,
  by: number,
  hash: number,
  out: EnvOutputAccumulator,
): void {
  const idx = by * PLACEMENT_BLOCKS_PER_CHUNK + bx;
  ctx.occupied[idx] = 1;
  ctx.surfaceKinds[idx] = 'park';
  if (!out.includeVisualDetails) return;
  const [wx, wy] = blockCenter(cx, cy, bx, by);
  const [gx, gy] = [cx * PLACEMENT_BLOCKS_PER_CHUNK + bx, cy * PLACEMENT_BLOCKS_PER_CHUNK + by];
  const trees: ParkTreeBlockInput = {
    cx: wx,
    cy: wy,
    size: PLACEMENT_BLOCK_METERS,
    seed: project.spec.seed,
    /**
     * 幹を置いてよい点か
     * @param x X
     * @param y Y
     * @returns 置いてよければ true
     */
    isClear: (x, y) => isClearOfRoads(project, nodeMap, x, y, PARK_TREE_ROAD_MARGIN),
    /**
     * 木は公園の地面パッド（地形 + TILE_SURFACE_OFFSET）の上に立てる（影がパッドに埋もれないように）
     * @param x X
     * @param y Y
     * @returns 根元の高さ
     */
    groundAt: (x, y) => terrainMeshHeight(surface, x, y) + TILE_SURFACE_OFFSET,
  };
  const crowns: ForestCrown[] = [];
  if (isForestTile(project, gx, gy)) pushForestCrownsInBlock(trees, crowns);
  // 道路や川に近くて樹冠を 1 つも置けないタイルは、これまでどおりの芝にする
  const forest = crowns.length > 0;
  pushAdaptiveSurfacePads(
    surface,
    out.parkPads,
    wx,
    wy,
    PLACEMENT_BLOCK_METERS,
    PLACEMENT_BLOCK_METERS,
    TILE_SURFACE_OFFSET,
    parkGroundColor(wx, wy, project.spec.seed, forest),
    out.carriagewayMask,
  );
  if (forest) {
    // 樹冠に隠れて見えないので、草は生やさない
    (out.forestCrowns ??= []).push(...crowns);
    return;
  }
  pushGrassClumpsInRect(
    project,
    nodeMap,
    out.grassClumps,
    surface,
    wx,
    wy,
    PLACEMENT_BLOCK_METERS * 0.96,
    PLACEMENT_BLOCK_METERS * 0.96,
    PARK_GRASS_COUNTS[hash % PARK_GRASS_COUNTS.length],
    project.spec.seed + bx * 17 + by * 31,
  );
  pushParkTreeInBlock(trees, out.parkTrees);
}

/**
 * 歩行可能な舗装広場パッドをスパン範囲に敷き詰める
 * @param project マッププロジェクト
 * @param surface 地形表面
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param bx ブロック X
 * @param by ブロック Y
 * @param span [sw, sh]
 * @param out 出力先アキュムレータ
 */
export function placePlazaSpan(
  project: MapProject,
  surface: TerrainSurface | undefined,
  cx: number,
  cy: number,
  bx: number,
  by: number,
  span: [number, number],
  out: EnvOutputAccumulator,
): void {
  if (!out.includeVisualDetails) return;
  const [sw, sh] = span;
  const w = sw * PLACEMENT_BLOCK_METERS;
  const d = sh * PLACEMENT_BLOCK_METERS;
  const wx = cx * CHUNK_METERS + (bx + sw * 0.5) * PLACEMENT_BLOCK_METERS;
  const wy = cy * CHUNK_METERS + (by + sh * 0.5) * PLACEMENT_BLOCK_METERS;
  pushAdaptiveSurfacePads(
    surface,
    out.plazaPads,
    wx,
    wy,
    w,
    d,
    TILE_SURFACE_OFFSET,
    smoothPlazaColor(wx, wy, project.spec.seed),
    out.carriagewayMask,
  );
}

/**
 * 水域パッドを隙間なく配置する
 * @param surface 地形表面
 * @param ctx チャンクグリッド文脈
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param bx ブロック X
 * @param by ブロック Y
 * @param out 出力先アキュムレータ
 */
export function placeWaterBlock(
  surface: TerrainSurface | undefined,
  ctx: ChunkGridContext,
  cx: number,
  cy: number,
  bx: number,
  by: number,
  out: EnvOutputAccumulator,
): void {
  const idx = by * PLACEMENT_BLOCKS_PER_CHUNK + bx;
  ctx.occupied[idx] = 1;
  ctx.surfaceKinds[idx] = 'water';
  const [wx, wy] = blockCenter(cx, cy, bx, by);
  pushAdaptiveSurfacePads(
    surface,
    out.waterPads,
    wx,
    wy,
    PLACEMENT_BLOCK_METERS,
    PLACEMENT_BLOCK_METERS,
    WATER_SURFACE_OFFSET,
    0x0284c7,
  );
}

/**
 * ブロックを使用済みの広場にして、舗装を敷く
 * @param project マッププロジェクト
 * @param surface 地形表面
 * @param ctx チャンクグリッド文脈
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param cells ブロック（チャンク内の座標）
 * @param out 出力先アキュムレータ
 */
export function placePlazaCells(
  project: MapProject,
  surface: TerrainSurface | undefined,
  ctx: ChunkGridContext,
  cx: number,
  cy: number,
  cells: ReadonlyArray<readonly [number, number]>,
  out: EnvOutputAccumulator,
): void {
  for (const [bx, by] of cells) {
    markSpanOccupied(ctx, bx, by, [1, 1], 'plaza');
    placePlazaSpan(project, surface, cx, cy, bx, by, [1, 1], out);
  }
}

/**
 * 指定スパンを占有済みとしてマークし、地表種別を記録する
 * @param ctx チャンクグリッド文脈
 * @param bx 左上ブロック X
 * @param by 左上ブロック Y
 * @param span [sw, sh]
 * @param surfaceKind 地表種別
 */
export function markSpanOccupied(
  ctx: ChunkGridContext,
  bx: number,
  by: number,
  span: [number, number],
  surfaceKind: SurfaceKind,
): void {
  const N = PLACEMENT_BLOCKS_PER_CHUNK;
  for (let dy = 0; dy < span[1]; dy++) {
    const rowOff = (by + dy) * N + bx;
    for (let dx = 0; dx < span[0]; dx++) {
      ctx.occupied[rowOff + dx] = 1;
      ctx.surfaceKinds[rowOff + dx] = surfaceKind;
    }
  }
}
