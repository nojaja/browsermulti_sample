import { vi } from 'vitest';
import type { TerrainSurface } from '../../../src/domain/terrain/terrainSurface';
import type { PlayerActor } from '../../../src/game-app/game/CharacterActor';
import {
  MapCollisionQuery,
  type MapCollisionQueryOptions,
} from '../../../src/game-app/game/systems/collision/MapCollisionQuery';
import { type CityMapData, TileType } from '../../../src/map/MapData';

/** タイルサイズ [m]（1 以外にして乗除の取り違えを区別する） */
export const TS = 4;

/** マップ幅 [タイル] */
export const W = 12;

/** マップ高さ [タイル] */
export const H = 10;

/**
 * 全面が道路の合成マップを作る
 * @param overrides 上書きするフィールド
 * @returns 合成マップ
 */
export function makeMap(overrides: Record<string, unknown> = {}): CityMapData {
  const n = W * H;
  const map: Record<string, unknown> = {
    id: 'mcq_static_test',
    width: W,
    height: H,
    chunkSize: 8,
    tileSize: TS,
    tiles: new Uint8Array(n).fill(TileType.ROAD),
    baseElevations: new Uint8Array(n),
    slopeTiles: new Uint8Array(n),
    medianTiles: new Uint8Array(n),
    biomes: new Uint8Array(n),
    spawnPoints: [],
    ...overrides,
  };
  return map as unknown as CityMapData;
}

/**
 * タイル座標から配列インデックスを求める
 * @param tx タイル X
 * @param ty タイル Y
 * @returns インデックス
 */
export function idx(tx: number, ty: number): number {
  return ty * W + tx;
}

/**
 * 衝突クエリを作る
 * @param map 合成マップ
 * @param options 追加オプション
 * @param players プレイヤー一覧
 * @returns 衝突クエリ
 */
export function makeQuery(
  map: CityMapData,
  options: Partial<MapCollisionQueryOptions> = {},
  players: PlayerActor[] = [],
): MapCollisionQuery {
  return new MapCollisionQuery(map, () => players, { terrain: null, random: vi.fn().mockReturnValue(0), ...options });
}

/**
 * 地形面のテスト用スタブを作る
 * @param meshHeightAt メッシュ高さ関数
 * @param evaluate 地形評価関数
 * @returns 地形面
 */
export function stubTerrain(
  meshHeightAt: (x: number, y: number) => number,
  evaluate: (x: number, y: number) => { z: number; isCliffEdge: boolean },
): TerrainSurface {
  return {
    meshHeightAt,
    evaluate: vi.fn((x: number, y: number) => ({ slopeRadians: 0, ...evaluate(x, y) })),
  } as unknown as TerrainSurface;
}
