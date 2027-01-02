import type { CompileContext } from '../../../src/map/compiler/CompilerTypes';
import { TileType } from '../../../src/map/MapTypes';

/** コンパイルコンテキストの初期値 */
export interface CompileContextFill {
  /** 全タイルの種別 */
  tile?: TileType;
  /** 全タイルの高さ */
  height?: number;
  /** 全タイルのバイオーム番号 */
  biome?: number;
  /** 1 タイルの大きさ [m] */
  tileSize?: number;
}

/**
 * マップコンパイラの単体テスト用に、全タイルを同じ値で埋めたコンパイルコンテキストを作る。
 * @param width マップの幅（タイル）
 * @param height マップの高さ（タイル）
 * @param fill 初期値（既定: 公園・高さ 0・バイオーム 0・タイル 4m）
 * @returns コンパイルコンテキスト
 */
export function makeCompileContext(width: number, height: number, fill: CompileContextFill = {}): CompileContext {
  const size = width * height;
  return {
    width,
    height,
    tileSize: fill.tileSize ?? 4,
    tiles: new Uint8Array(size).fill(fill.tile ?? TileType.PARK),
    heights: new Uint8Array(size).fill(fill.height ?? 0),
    baseElevations: new Uint8Array(size),
    slopeTiles: new Uint8Array(size),
    elevatedTiles: new Uint8Array(size),
    elevatedHeights: new Uint8Array(size),
    medianTiles: new Uint8Array(size),
    sidewalkStyles: new Uint8Array(size),
    biomes: new Uint8Array(size).fill(fill.biome ?? 0),
    crosswalks: new Uint8Array(size),
    roadMask: new Uint8Array(size),
    roadArrows: new Uint8Array(size),
    stopLines: new Uint8Array(size),
    tunnelBlockers: new Uint8Array(size),
  };
}
