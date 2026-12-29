/**
 * 用途ごとの建物の種類・屋根・色の決め方（形と階の構成は buildings/ の型クラス）
 */
import { type MapProject, PLACEMENT_BLOCKS_PER_CHUNK, type Streetscape } from '../../schema/mapSchema';
import { findTopPriorityArea } from '../placement';
import type { BuildingKind, RoofShape, StructureKind, ZoneRole } from './StructureTypes';

export interface WeightedOption<T> {
  value: T;
  weight: number;
}

export const ROLE_STRUCTURE_WEIGHTS: Record<Exclude<ZoneRole, 'water'>, WeightedOption<StructureKind>[]> = {
  office: [
    { value: 'office_building', weight: 62 },
    { value: 'commercial_building', weight: 23 },
    { value: 'plaza_pavement', weight: 8 },
    { value: 'park_greenery', weight: 7 },
  ],
  commercial: [
    { value: 'commercial_building', weight: 58 },
    { value: 'office_building', weight: 18 },
    { value: 'mansion_building', weight: 10 },
    { value: 'plaza_pavement', weight: 7 },
    { value: 'park_greenery', weight: 7 },
  ],
  residential: [
    { value: 'detached_house', weight: 50 },
    { value: 'apartment_building', weight: 25 },
    { value: 'mansion_building', weight: 15 },
    { value: 'park_greenery', weight: 10 },
  ],
  industrial: [
    { value: 'warehouse', weight: 70 },
    { value: 'office_building', weight: 20 },
    { value: 'park_greenery', weight: 10 },
  ],
  park: [{ value: 'park_greenery', weight: 100 }],
  plaza: [{ value: 'plaza_pavement', weight: 100 }],
  station: [{ value: 'station_complex', weight: 100 }],
};

export const ROOF_WEIGHTS: Record<BuildingKind, WeightedOption<RoofShape>[]> = {
  office_building: [
    { value: 'flat_parapet', weight: 75 },
    { value: 'stepped_crown', weight: 25 },
  ],
  commercial_building: [
    { value: 'flat_parapet', weight: 85 },
    { value: 'shed', weight: 15 },
  ],
  apartment_building: [
    { value: 'gable', weight: 50 },
    { value: 'hip', weight: 30 },
    { value: 'shed', weight: 20 },
  ],
  mansion_building: [
    { value: 'flat_parapet', weight: 85 },
    { value: 'stepped_crown', weight: 15 },
  ],
  warehouse: [
    { value: 'gable', weight: 55 },
    { value: 'shed', weight: 45 },
  ],
  detached_house: [
    { value: 'gable', weight: 45 },
    { value: 'hip', weight: 35 },
    { value: 'shed', weight: 20 },
  ],
  station_complex: [
    { value: 'flat_parapet', weight: 65 },
    { value: 'stepped_crown', weight: 35 },
  ],
};

export const BUILDING_PALETTES: Record<BuildingKind, number[]> = {
  office_building: [0xe6e8eb, 0xd4d8de, 0xc0c6ce, 0xa8b0ba, 0xdadce0],
  commercial_building: [0xf0f1f3, 0xe4e6e9, 0xdce0e5, 0xe7e7e7, 0xd8dde4],
  apartment_building: [0xe7e4dc, 0xdcd7cd, 0xcfcac0, 0xd4d4d8],
  mansion_building: [0xe6e2da, 0xd6cfc4, 0xc6bdb0, 0xdcdad6, 0xbeb2a4, 0xd2cac2],
  warehouse: [0x9ca3af, 0x94a3b8, 0x64748b, 0xa8a29e],
  detached_house: [0xfef9c3, 0xfde68a, 0xe7e5e4, 0xdbf4ff, 0xfecdd3],
  station_complex: [0xe2e8f0, 0xcbd5e1, 0xd4d8de, 0xe6e2da],
};

export const ROOF_COLORS: Record<RoofShape, number[]> = {
  flat_parapet: [0x64748b, 0x475569],
  stepped_crown: [0x475569, 0x334155],
  gable: [0x9a3412, 0x374151, 0x1e3a8a, 0x14532d],
  hip: [0x7c2d12, 0x334155, 0x3f6212],
  shed: [0x475569, 0x57534e, 0x1e40af],
};

export const ROOF_HEIGHTS: Record<RoofShape, number> = {
  gable: 2.4,
  hip: 2.4,
  shed: 1.8,
  stepped_crown: 2.2,
  flat_parapet: 0.4,
};

/**
 * 決定論的整数ハッシュを計算する
 * @param a 入力値 A
 * @param b 入力値 B
 * @param c 入力値 C
 * @param seed シード値
 * @returns 符号なし 32bit ハッシュ
 */
export function hashInt(a: number, b: number, c: number, seed: number): number {
  let h = (a * 374761393 + b * 668265263 + c * 1442695041 + seed * 2147483647) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return (h ^ (h >> 16)) >>> 0;
}

/**
 * 重み付きオプション配列から決定論的に 1 つ選ぶ
 * @param options 重み付き候補配列
 * @param hash ハッシュ値
 * @returns 選ばれた値
 */
export function pickWeighted<T>(options: WeightedOption<T>[], hash: number): T {
  const total = options.reduce((s, o) => s + o.weight, 0);
  let r = hash % total;
  for (const o of options) {
    if (r < o.weight) return o.value;
    r -= o.weight;
  }
  return options[0].value;
}

/**
 * 文字列のアーキタイプ/ロールを正規化ロールへ変換する
 * @param raw 生ロール文字列
 * @returns 正規化ロール
 */
function normalizeArchetype(raw: string): ZoneRole {
  const lower = raw.toLowerCase();
  if (lower.includes('station')) return 'station';
  if (lower.includes('plaza') || lower.includes('square')) return 'plaza';
  if (lower.includes('park') || lower.includes('green')) return 'park';
  if (lower.includes('water') || lower.includes('river')) return 'water';
  if (lower.includes('res') || lower.includes('house') || lower.includes('suburb')) return 'residential';
  if (lower.includes('ind') || lower.includes('ware') || lower.includes('factory')) return 'industrial';
  // com で始まる語（commercial・community など）は、cbd などを含んでいても商業地とみなす
  if (['com', 'shop', 'retail'].some((word) => lower.includes(word))) return 'commercial';
  if (lower.includes('off') || lower.includes('down') || lower.includes('cbd')) return 'office';
  return 'commercial';
}

/** 求めたロール（ブロックごとに同じ文字列を調べ直さない。種類はマップに書かれた数十個まで） */
const roleByArchetype = new Map<string, ZoneRole>();

/**
 * 文字列のアーキタイプ/ロールに対応する正規化ロール（一度求めたものは使い回す）
 * @param raw 生ロール文字列
 * @returns 正規化ロール
 */
function roleOf(raw: string): ZoneRole {
  let role = roleByArchetype.get(raw);
  if (role === undefined) {
    role = normalizeArchetype(raw);
    roleByArchetype.set(raw, role);
  }
  return role;
}

/**
 * 指定ブロックの街区役割・ゾーニングID・高さ倍率を解決する
 * @param project マッププロジェクト
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param bx ブロック X
 * @param by ブロック Y
 * @param wx ワールド X
 * @param wy ワールド Y
 * @param areas 調べるゾーニング領域（省略時は全領域。その点を含み得る領域だけに絞って渡せる）
 * @returns ロール、ゾーニングID、高さ倍率、街並み、結合の密度
 */
export function resolveZoneRole(
  project: MapProject,
  cx: number,
  cy: number,
  bx: number,
  by: number,
  wx: number,
  wy: number,
  areas = project.zoningAreas,
): { role: ZoneRole; zoneId: string; heightMultiplier: number; streetscape?: Streetscape; mergeDensity?: number } {
  const N = PLACEMENT_BLOCKS_PER_CHUNK;
  const gx = cx * N + bx;
  const gy = cy * N + by;
  const area = findTopPriorityArea(areas, wx, wy);
  const heightMultiplier = Math.max(0.4, area?.heightMultiplier ?? 1.0);
  const zoneId = area?.id ?? '';
  const zone = { zoneId, heightMultiplier, streetscape: area?.streetscape, mergeDensity: area?.mergeDensity };

  const explicitTile = project.tileRoles?.[`${gx},${gy}`];
  if (explicitTile !== undefined) {
    return { role: roleOf(explicitTile), ...zone };
  }
  if (area) {
    return { role: roleOf(area.archetype), ...zone };
  }
  return { role: project.tileRoles === undefined ? 'commercial' : 'plaza', ...zone };
}

/** 建物の最高高さ（地面から屋上面まで）[m]（visual_update_daytime_tokyo_spec §5.3） */
export const MAX_BUILDING_HEIGHT = 650;

/** 中層階 1 階の高さ・最上層（パラペット）の高さ [m] */
export const MID_FLOOR_HEIGHT = 3.2;
export const CROWN_HEIGHT = 1.2;
