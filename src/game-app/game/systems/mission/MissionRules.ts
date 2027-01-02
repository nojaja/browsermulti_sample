import { VEHICLES } from '../../constants';
import type { VehicleCategory, VehicleSpec } from '../../GameTypes';
import type { VehicleMissionMode } from './MissionTypes';

/** ミッション対象外とする車両カテゴリ（列車・緊急車両・軍用・戦闘車両） */
const EXCLUDED_MISSION_VEHICLE_CATEGORIES: ReadonlySet<VehicleCategory> = new Set<VehicleCategory>([
  'train',
  'police',
  'swat',
  'agent_car',
  'apc',
  'tank',
  'firetruck',
  'ambulance',
]);

/** 車種カテゴリ別の報酬倍率 */
const VEHICLE_CATEGORY_REWARD_MULTIPLIER: Partial<Record<VehicleCategory, number>> = {
  sports: 1.5,
  proto_bike: 1.4,
  ae86: 1.35,
  retro_coupe: 1.35,
  taxi: 1.3,
  bus: 1.35,
  truck: 1.25,
  adtruck: 1.0,
  postvan: 1.15,
  crossover_suv: 1.15,
  van: 1.1,
  compact: 1.0,
  hatchback: 1.0,
  kei_truck: 1.0,
};

/** 報酬計算入力 */
export interface MissionRewardInput {
  category: VehicleCategory;
  vehicleHpRatio: number;
  distanceMeters: number;
}

/**
 * 車両カテゴリに対応するミッションモードを返す。
 * @param category 車両カテゴリ
 * @returns ミッションモード（対象外車両は null）
 */
export function resolveMissionModeForVehicle(category: VehicleCategory): VehicleMissionMode | null {
  if (!isVehicleEligibleForMission(category)) return null;
  if (category === 'taxi') return 'taxi';
  if (category === 'bus') return 'bus';
  if (category === 'adtruck') return 'adtruck';
  return 'delivery';
}

/**
 * 指定の車両カテゴリが車両ミッション対象かどうかを返す。
 * 列車・緊急車両・軍用/武装車両などの一部車両はミッション発生対象外とする。
 * @param category 車両カテゴリ
 * @returns ミッション対象なら true
 */
export function isVehicleEligibleForMission(category: VehicleCategory): boolean {
  if (EXCLUDED_MISSION_VEHICLE_CATEGORIES.has(category)) return false;
  const spec = VEHICLES[category];
  if (!spec) return false;
  return isVehicleSpecEligibleForMission(spec);
}

/**
 * 車両スペックがミッション対象かどうかを返す（法執行車両と、線路走行・砲撃・銃座を持つ車両は対象外）。
 * @param spec 車両スペック
 * @param spec.isLawEnforcement 法執行車両か
 * @param spec.specialAction 特殊アクション
 * @returns ミッション対象なら true
 */
export function isVehicleSpecEligibleForMission(
  spec: Pick<VehicleSpec, 'isLawEnforcement' | 'specialAction'>,
): boolean {
  if (spec.isLawEnforcement) return false;
  return spec.specialAction !== 'rail' && spec.specialAction !== 'cannon' && spec.specialAction !== 'turret';
}

/**
 * 車両の種類・耐久度・乗車時点から目的地までの距離からミッション報酬を計算する。
 * @param input 報酬計算入力
 * @returns 10ドル単位に丸めた報酬金額
 */
export function computeVehicleMissionReward(input: MissionRewardInput): number {
  const dist = Math.max(0, Number.isFinite(input.distanceMeters) ? input.distanceMeters : 0);
  const hpRatio = Math.max(0, Math.min(1, Number.isFinite(input.vehicleHpRatio) ? input.vehicleHpRatio : 0));
  const spec = VEHICLES[input.category];
  const categoryMul = VEHICLE_CATEGORY_REWARD_MULTIPLIER[input.category] ?? (spec?.maxSpeed >= 40 ? 1.35 : 1.0);
  const distanceBase = Math.max(250, dist * 2.5);
  const baseBonus = spec ? Math.round(spec.maxHp * 0.6) : 150;
  const durabilityMul = 0.25 + 0.75 * hpRatio;
  const raw = (distanceBase + baseBonus) * categoryMul * durabilityMul;
  return Math.max(100, Math.round(raw / 10) * 10);
}
