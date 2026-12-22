import { mulberry32 } from '../../domain/math/prng';
import { pointInPolygon as scalarPointInPolygon } from '../../domain/math/scalar';
import type { BiomeId, BlockArchetype, CityMapData, WeaponId } from '../MapTypes';

export type CompileContext = Pick<
  CityMapData,
  | 'width'
  | 'height'
  | 'tileSize'
  | 'tiles'
  | 'heights'
  | 'baseElevations'
  | 'slopeTiles'
  | 'elevatedTiles'
  | 'elevatedHeights'
  | 'medianTiles'
  | 'sidewalkStyles'
  | 'biomes'
  | 'crosswalks'
  | 'roadMask'
  | 'roadArrows'
  | 'stopLines'
  | 'tunnelBlockers'
>;

export const BIOME_PREFERRED_ARCHETYPES: Record<BiomeId, BlockArchetype[]> = {
  imperial_moat: ['park_moat', 'courtyard'],
  marunouchi_cbd: ['courtyard', 'tower_deck', 'station_plaza'],
  shibuya_neon: ['dense_alley', 'station_plaza', 'parking_lot'],
  shinjuku_west: ['tower_deck', 'parking_lot', 'courtyard'],
  akiba_rail: ['dense_alley', 'rooftop_cluster', 'parking_lot'],
  bunkyo_hill: ['courtyard', 'park_moat', 'rooftop_cluster'],
  ueno_shitamachi: ['dense_alley', 'park_moat', 'rooftop_cluster'],
  bay_warehouse: ['pier_warehouse', 'parking_lot', 'courtyard'],
};

export const BIOME_HEIGHT_RANGE: Record<BiomeId, [number, number]> = {
  imperial_moat: [0, 2],
  marunouchi_cbd: [6, 8],
  shibuya_neon: [4, 7],
  shinjuku_west: [7, 8],
  akiba_rail: [3, 6],
  bunkyo_hill: [2, 5],
  ueno_shitamachi: [2, 4],
  bay_warehouse: [2, 5],
};

export const BIOME_LIST_ORDER: readonly BiomeId[] = [
  'imperial_moat',
  'marunouchi_cbd',
  'shibuya_neon',
  'shinjuku_west',
  'akiba_rail',
  'bunkyo_hill',
  'ueno_shitamachi',
  'bay_warehouse',
];

export const WEAPON_SPAWN_CYCLE: readonly WeaponId[] = [
  'pistol',
  'smg',
  'shotgun',
  'dual_pistol',
  'flamethrower',
  'rocket',
  'grenade',
  'molotov',
];

/**
 * タイル格子の範囲内判定
 *
 * タイル座標がマップの 0..width-1 / 0..height-1 に収まるかを判定する。
 * 範囲外の座標で配列インデックスが隣の行へ回り込む書き込みを防ぐ判定を、各ラスタライズ処理で共通化するため。
 * @param tx タイル X 座標
 * @param ty タイル Y 座標
 * @param width マップ幅（タイル数）
 * @param height マップ高さ（タイル数）
 * @returns 範囲内なら true
 */
export function isInsideGrid(tx: number, ty: number, width: number, height: number): boolean {
  return tx >= 0 && ty >= 0 && tx < width && ty < height;
}

/**
 * シード付き擬似乱数生成器作成
 *
 * Mulberry32 アルゴリズムによる決定論的 PRNG 関数を生成する。
 * 同一マップシードから常に同じ街区・プロップ配置を再現するため。
 * @param seed 32ビット整数シード値
 * @returns 0 以上 1 未満の乱数を返す関数
 */
export function createRng(seed: number): () => number {
  return mulberry32(seed);
}

/**
 * 点の多角形内外判定
 *
 * レイキャスティング法により点 (x, y) が多角形 poly の内部にあるかを判定する。
 * ゾーンポリゴンや不規則領域へのタイル属性適用を正確に判定するため。
 * @param x 判定点の X 座標
 * @param y 判定点の Y 座標
 * @param poly 多角形の頂点座標配列
 * @returns 内部にある場合は true
 */
export function pointInPolygon(x: number, y: number, poly: ReadonlyArray<readonly [number, number]>): boolean {
  return scalarPointInPolygon(x, y, poly);
}
