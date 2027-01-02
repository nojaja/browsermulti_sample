import type { BiomeDefinition } from './mapSchema';

/** 新しい地域に設定する車種別の目標台数。既存マップの未指定項目には適用しない。 */
export const DEFAULT_CAR_COUNTS = {
  goodCarCount: 4,
  badCarCount: 6,
  policeCarCount: 1,
  hansyaCarCount: 0,
} as const;

/** エディタと地図取り込みで地域を新設するときの目標台数・人数。 */
export const DEFAULT_BIOME_POPULATION = { ...DEFAULT_CAR_COUNTS, civilianCount: 20 } as const;

/**
 * 車種別の目標台数を出現判定と事前確保で共通の非負整数にそろえる。
 * @param b マップ内の地域設定
 * @returns 交通 NPC の種別ごとの台数と合計
 */
export function biomeCarCounts(b: BiomeDefinition) {
  const counts = {
    good_car: Math.max(0, Math.round(b.goodCarCount ?? 0)),
    bad_car: Math.max(0, Math.round(b.badCarCount ?? 0)),
    police: Math.max(0, Math.round(b.policeCarCount ?? 0)),
    hansya_car: Math.max(0, Math.round(b.hansyaCarCount ?? 0)),
  };
  return { counts, total: Object.values(counts).reduce((sum, count) => sum + count, 0) };
}
