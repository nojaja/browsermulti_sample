/**
 * 用途ごとの建物の種類・屋根・色・階の構成の決め方
 */
import { type MapProject, PLACEMENT_BLOCKS_PER_CHUNK } from '../../schema/mapSchema';
import { findTopPriorityArea } from '../placement';
import type { BuildingKind, ProceduralBuildingLayer, RoofShape, StructureKind, ZoneRole } from './StructureTypes';

interface WeightedOption<T> {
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

/**
 * 指定ブロックの街区役割・ゾーニングID・高さ倍率を解決する
 * @param project マッププロジェクト
 * @param cx チャンク X
 * @param cy チャンク Y
 * @param bx ブロック X
 * @param by ブロック Y
 * @param wx ワールド X
 * @param wy ワールド Y
 * @returns ロール、ゾーニングID、高さ倍率
 */
export function resolveZoneRole(
  project: MapProject,
  cx: number,
  cy: number,
  bx: number,
  by: number,
  wx: number,
  wy: number,
): { role: ZoneRole; zoneId: string; heightMultiplier: number } {
  const N = PLACEMENT_BLOCKS_PER_CHUNK;
  const gx = cx * N + bx;
  const gy = cy * N + by;
  const area = findTopPriorityArea(project.zoningAreas, wx, wy);
  const heightMultiplier = Math.max(0.4, area?.heightMultiplier ?? 1.0);
  const zoneId = area?.id ?? '';

  const explicitTile = project.tileRoles?.[`${gx},${gy}`];
  if (explicitTile !== undefined) {
    return { role: normalizeArchetype(explicitTile), zoneId, heightMultiplier };
  }
  if (area) {
    return { role: normalizeArchetype(area.archetype), zoneId, heightMultiplier };
  }
  return { role: project.tileRoles === undefined ? 'commercial' : 'plaza', zoneId, heightMultiplier };
}

/**
 * 1階部分のモジュールIDを解決する
 * @param kind 建物種別
 * @returns モジュール ID
 */
function resolveGroundModuleId(kind: BuildingKind): string {
  if (kind === 'detached_house' || kind === 'apartment_building') return 'ground_house';
  if (kind === 'office_building') return 'ground_lobby';
  return 'ground_shop';
}

/** 建物の最高高さ（地面から屋上面まで）[m]（visual_update_daytime_tokyo_spec §5.3） */
export const MAX_BUILDING_HEIGHT = 60;

/** 中層階 1 階の高さ・最上層（パラペット）の高さ [m] */
const MID_FLOOR_HEIGHT = 3.2;

const CROWN_HEIGHT = 1.2;

/** 事務所ビルのうち高層棟にする割合（ハッシュの剰余）と、足す中層階の階数 */
const OFFICE_TOWER_MOD = 5;

const OFFICE_TOWER_EXTRA_FLOORS = 4;

/**
 * 建物の種別とハッシュから中層階のモジュールIDを決める
 * @param kind 建物種別
 * @param hash ハッシュ値
 * @returns モジュール ID
 */
function resolveMidModuleId(kind: BuildingKind, hash: number): string {
  if (kind === 'office_building') return (hash >> 3) % 3 === 0 ? 'mid_office_ribbon' : 'mid_office';
  if (kind === 'commercial_building') return (hash >> 3) % 2 === 0 ? 'mid_commercial_glass' : 'mid_office';
  if (kind === 'station_complex') return 'mid_office';
  if (kind === 'mansion_building' || kind === 'apartment_building') return 'mid_apartment';
  if (kind === 'warehouse') return 'mid_warehouse';
  return 'mid_house';
}

/**
 * 建物の種別と高さ倍率から中層階の階数・モジュールIDを決める
 * @param kind 建物種別
 * @param heightMultiplier 高さ倍率
 * @param hash ハッシュ値
 * @returns 階数とモジュール ID
 */
function resolveMidSpec(
  kind: BuildingKind,
  heightMultiplier: number,
  hash: number,
): { floors: number; moduleId: string } {
  const mult = Math.max(0.5, Math.min(2.5, heightMultiplier));
  const moduleId = resolveMidModuleId(kind, hash);
  if (kind === 'office_building') {
    const tower = Math.floor(hash / 7) % OFFICE_TOWER_MOD === 0 ? OFFICE_TOWER_EXTRA_FLOORS : 0;
    return { floors: Math.max(2, Math.round((3 + (hash % 7)) * mult)) + tower, moduleId };
  }
  if (kind === 'commercial_building' || kind === 'station_complex' || kind === 'mansion_building') {
    return { floors: Math.max(2, Math.round((2 + (hash % 4)) * mult)), moduleId };
  }
  if (kind === 'apartment_building' || kind === 'warehouse') {
    return { floors: 1, moduleId };
  }
  return { floors: hash % 2 === 0 ? 1 : 0, moduleId };
}

/**
 * 建物の 5 層（基礎・1F・低層・中層・屋上）を構築する
 * @param kind 建物種別
 * @param roofShape 屋根形状
 * @param minZ 敷地最低標高
 * @param baseZ 接地標高
 * @param heightMultiplier 高さ倍率
 * @param hash ハッシュ値
 * @returns 層記述子配列
 */
export function buildBuildingLayers(
  kind: BuildingKind,
  roofShape: RoofShape,
  minZ: number,
  baseZ: number,
  heightMultiplier: number,
  hash: number,
): ProceduralBuildingLayer[] {
  const layers: ProceduralBuildingLayer[] = [];
  const isRes = kind === 'detached_house' || kind === 'apartment_building' || kind === 'mansion_building';
  const baseModule = isRes ? 'base_stone' : 'base_concrete';
  const zSkirtBottom = Math.min(minZ - 2.0, baseZ - 1.2);
  layers.push({
    role: 'base',
    moduleId: baseModule,
    zBottom: zSkirtBottom,
    height: baseZ - zSkirtBottom,
    repeatY: 1,
    insetMeters: 0,
  });

  const groundH = kind === 'detached_house' || kind === 'apartment_building' ? 3.2 : 4.0;
  let cursorZ = baseZ;
  layers.push({
    role: 'ground',
    moduleId: resolveGroundModuleId(kind),
    zBottom: cursorZ,
    height: groundH,
    repeatY: 1,
    insetMeters: 0,
  });
  cursorZ += groundH;

  if (kind === 'office_building' || kind === 'commercial_building' || kind === 'station_complex') {
    const lowerFloors = hash % 3 === 0 ? 2 : 1;
    const lowerH = lowerFloors * 3.4;
    layers.push({
      role: 'lower',
      moduleId: 'lower_sign',
      zBottom: cursorZ,
      height: lowerH,
      repeatY: lowerFloors,
      insetMeters: 0.12,
    });
    cursorZ += lowerH;
  }

  const midSpec = resolveMidSpec(kind, heightMultiplier, hash);
  const crownH = roofShape === 'flat_parapet' || roofShape === 'stepped_crown' ? CROWN_HEIGHT : 0;
  const maxMidFloors = Math.floor((MAX_BUILDING_HEIGHT - (cursorZ - baseZ) - crownH + 1e-6) / MID_FLOOR_HEIGHT);
  const midFloors = Math.min(midSpec.floors, maxMidFloors);
  const midH = midFloors * MID_FLOOR_HEIGHT;
  layers.push({
    role: 'mid',
    moduleId: midSpec.moduleId,
    zBottom: cursorZ,
    height: midH,
    repeatY: midFloors,
    insetMeters: kind === 'office_building' ? 0.2 : 0.1,
  });
  cursorZ += midH;

  if (crownH > 0) {
    layers.push({
      role: 'crown',
      moduleId: 'crown_parapet',
      zBottom: cursorZ,
      height: crownH,
      repeatY: 1,
      insetMeters: roofShape === 'stepped_crown' ? 0.65 : 0.15,
    });
  }
  return layers;
}
