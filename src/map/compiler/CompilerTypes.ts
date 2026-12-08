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
 * シード付き擬似乱数生成器作成
 *
 * Mulberry32 アルゴリズムによる決定論的 PRNG 関数を生成する。
 * 同一マップシードから常に同じ街区・プロップ配置を再現するため。
 * @param seed 32ビット整数シード値
 * @returns 0 以上 1 未満の乱数を返す関数
 */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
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
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}
