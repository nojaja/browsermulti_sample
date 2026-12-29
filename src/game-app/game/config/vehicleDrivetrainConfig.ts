import type { VehicleDriveType, VehicleEngineSound, VehicleMission, VehicleSpec } from '../GameTypes';

/** 車両エンジンのギア段数（AT 5〜6速・固定比 1速） */
export type EngineGear = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * エンジン音・変速プロファイル仕様（docs/reference/drift-33.html 準拠）
 * スーパーチャージャー・ターボ・バックファイヤーは対象外とする。
 */
export interface EngineSoundProfileSpec {
  /** 気筒数（0 = EV・無音・電車などの非内燃機関） */
  readonly cylinders: number;
  /** アイドル回転数 [rpm] */
  readonly idleRpm: number;
  /** 基準レッドライン回転数 [rpm] */
  readonly maxRpm: number;
  /** 事前生成 WAV に焼き込んだ基準回転数 [rpm] */
  readonly refRpm: number;
  /** 排気共鳴の周波数スケール */
  readonly tone: number;
  /** シフトアップ所要時間 [s]（シフトダウンは 0.6 倍） */
  readonly shiftSec: number;
  /** 1-indexed の各段ギア比（index 0 は未使用の 0） */
  readonly ratios: readonly number[];
}

const RATIOS_KEI: readonly number[] = [0, 4.14, 2.55, 1.72, 1.26, 0.94];
const RATIOS_5SPD: readonly number[] = [0, 3.4, 2.21, 1.6, 1.22, 0.97];
const RATIOS_6SPD: readonly number[] = [0, 4.45, 2.95, 2.16, 1.65, 1.25, 0.98];
const RATIOS_FIXED: readonly number[] = [0, 1];

/** エンジン音プロファイル別パラメータ表 */
export const ENGINE_SOUND_PROFILES: Readonly<Record<VehicleEngineSound, EngineSoundProfileSpec>> = {
  kei: { cylinders: 3, idleRpm: 900, maxRpm: 7200, refRpm: 3000, tone: 1.27, shiftSec: 0.24, ratios: RATIOS_KEI },
  sedan: { cylinders: 4, idleRpm: 780, maxRpm: 6300, refRpm: 2200, tone: 0.96, shiftSec: 0.21, ratios: RATIOS_5SPD },
  sports: { cylinders: 4, idleRpm: 950, maxRpm: 8100, refRpm: 2800, tone: 1.16, shiftSec: 0.13, ratios: RATIOS_5SPD },
  supercar: {
    cylinders: 8,
    idleRpm: 990,
    maxRpm: 8800,
    refRpm: 3600,
    tone: 1.23,
    shiftSec: 0.085,
    ratios: RATIOS_6SPD,
  },
  emergency: {
    cylinders: 6,
    idleRpm: 820,
    maxRpm: 6450,
    refRpm: 2700,
    tone: 0.86,
    shiftSec: 0.17,
    ratios: RATIOS_5SPD,
  },
  truck: { cylinders: 6, idleRpm: 590, maxRpm: 3200, refRpm: 1000, tone: 0.62, shiftSec: 0.34, ratios: RATIOS_6SPD },
  bike: { cylinders: 4, idleRpm: 1450, maxRpm: 13800, refRpm: 4800, tone: 1.7, shiftSec: 0.065, ratios: RATIOS_6SPD },
  ev: { cylinders: 0, idleRpm: 0, maxRpm: 11500, refRpm: 4800, tone: 1.0, shiftSec: 0, ratios: RATIOS_FIXED },
  silent: { cylinders: 0, idleRpm: 0, maxRpm: 1, refRpm: 1, tone: 1.0, shiftSec: 0, ratios: RATIOS_FIXED },
  e231_500: { cylinders: 0, idleRpm: 0, maxRpm: 1, refRpm: 1, tone: 1.0, shiftSec: 0, ratios: RATIOS_FIXED },
};

/** AT シフトアップ判定の回転比しきい値（drift-33.html 準拠） */
export const AT_SHIFT_UP_RATIO = 0.91;
/** AT シフトダウン判定の回転比しきい値（drift-33.html 準拠。オーバーレブ防止の上限 0.99 より低いので、別に上限は調べない） */
export const AT_SHIFT_DOWN_RATIO = 0.76;
/** 街中をゆっくり走る車両の、変速の回転比しきい値（全開加速と違い、低い回転で早めに変速する） */
const CRUISE_SHIFT_UP_RATIO = 0.36;
const CRUISE_SHIFT_DOWN_RATIO = 0.26;
/** AT シフトアップ直後にトルク抜けを適用する最大窓時間 [s]（現行の加速時間バランス維持用） */
const AT_TORQUE_DIP_WINDOW_SEC = 0.11;
/** AT シフトアップ直後のトルク抜け倍率 */
const AT_TORQUE_DIP_MULT = 0.58;
/** 慣性係数の基準車重 [kg]（drift-33.html 準拠） */
const BASE_WEIGHT_KG = 1200;
/** オープン車両に乗車するライダーの標準重量 [kg]（drift-33.html 準拠） */
const RIDER_WEIGHT_KG = 75;

/**
 * 車両重量に基づく慣性係数（0.71..1.90）を算出する。
 * drift-33.html の重量スケーリングを取り込み、軽量車の軽快さと大型車の重厚感をブレーキ・滑り挙動へ反映するため。
 * @param spec 車両諸元（重量・質量比・オープン車両フラグ）
 * @returns 慣性係数
 */
export function computeVehicleInertia(spec: Pick<VehicleSpec, 'weightKg' | 'massRatio' | 'openRider'>): number {
  const rawKg =
    typeof spec.weightKg === 'number' && Number.isFinite(spec.weightKg)
      ? spec.weightKg
      : (Number.isFinite(spec.massRatio) ? spec.massRatio : 1) * BASE_WEIGHT_KG;
  const mass = (rawKg + (spec.openRider ? RIDER_WEIGHT_KG : 0)) / BASE_WEIGHT_KG;
  return Math.max(0.71, Math.min(1.9, Math.pow(Math.max(0.05, mass), 0.18)));
}

/**
 * 車両の駆動方式を返す（未指定時は後輪駆動 'FR'）。
 * FF と FR のコーナリング・ブレーキ・立ち上がり挙動の差分を一貫して扱うため。
 * @param spec 車両諸元
 * @returns 駆動方式（'FF' または 'FR'）
 */
export function resolveVehicleDriveType(spec: Pick<VehicleSpec, 'driveType'>): VehicleDriveType {
  return spec.driveType === 'FF' ? 'FF' : 'FR';
}

/**
 * 車両の最高回転数（レッドライン）を算出する（drift-33.html 準拠）。
 * 同一エンジンプロファイル内でも加速性能が高い車両ほどわずかに高回転型となる表現のため。
 * @param spec 車両諸元
 * @param profile エンジン音プロファイル仕様
 * @returns 最高回転数 [rpm]
 */
export function computeVehicleMaxRpm(
  spec: Pick<VehicleSpec, 'engineSound' | 'accel'>,
  profile: EngineSoundProfileSpec,
): number {
  if (spec.engineSound === 'kei' || profile.cylinders === 0) return profile.maxRpm;
  return Math.round(profile.maxRpm * (1 + (spec.accel - 28) * 0.006));
}

/** AT 変速ステップの入力状態 */
export interface AutoTransmissionState {
  gear: EngineGear;
  shiftTimer: number;
  shiftDown: boolean;
}

/** AT 変速ステップの出力結果 */
export interface AutoTransmissionStepResult extends AutoTransmissionState {
  /** ゲーム用加速倍率（現行の加速時間バランスを保ちつつ AT シフト時のトルク抜けを反映） */
  gearMult: number;
}

/**
 * 速度域に応じた基準加速倍率を算出する。
 * ゲームの爽快な加速時間バランスを維持するため、低速域の立ち上がりと高速域の伸びを制御する。
 * @param normSpeed 最高速度に対する速度比 (0..1)
 * @param hasShiftingGear 多段変速を行う内燃機関か
 * @returns 基準加速倍率
 */
function baseAccelMultiplier(normSpeed: number, hasShiftingGear: boolean): number {
  if (!hasShiftingGear) {
    if (normSpeed < 0.35) return 1.35;
    if (normSpeed < 0.7) return 1.0;
    return 0.82;
  }
  if (normSpeed < 0.35) return 1.35;
  if (normSpeed < 0.7) return 1.07;
  return 0.87;
}

/**
 * AT ギア段数をプロファイルの段数範囲へ丸める。
 * @param gear 現在のギア段数
 * @param maxGear 最大ギア段数
 * @returns 範囲内に収めたギア段数
 */
function clampGear(gear: number, maxGear: number): EngineGear {
  return Math.max(1, Math.min(maxGear, Math.trunc(gear))) as EngineGear;
}

/**
 * AT の 1 ステップ分のシフトアップ・シフトダウン遷移を判定する。
 * stepAutoTransmission の認知的複雑度を 10 以下に保つため分離している。
 * @param gear 現在ギア
 * @param normSpeed 速度比
 * @param profile エンジン音プロファイル仕様
 * @param upRatio シフトアップする回転比
 * @param downRatio 1 段下のギアでこの回転比を下回ればシフトダウンする
 * @returns 遷移後のギア・シフトタイマー・シフト方向
 */
function resolveAtGearTransition(
  gear: EngineGear,
  normSpeed: number,
  profile: EngineSoundProfileSpec,
  upRatio = AT_SHIFT_UP_RATIO,
  downRatio = AT_SHIFT_DOWN_RATIO,
): AutoTransmissionState {
  const maxGear = profile.ratios.length - 1;
  if (gear < maxGear && normSpeed * profile.ratios[gear] > upRatio) {
    return { gear: (gear + 1) as EngineGear, shiftTimer: profile.shiftSec, shiftDown: false };
  }
  if (gear > 1) {
    const lowerRatio = normSpeed * profile.ratios[gear - 1];
    if (lowerRatio < downRatio) {
      return { gear: (gear - 1) as EngineGear, shiftTimer: profile.shiftSec * 0.6, shiftDown: true };
    }
  }
  return { gear, shiftTimer: 0, shiftDown: false };
}

/**
 * 街中をゆっくり走る車両のギアを速さから求める
 * 変速を計算しない車両（NPC、通信でギアが届かない車両）の音が、1 速のまま回転の上限まで上がらないようにするため。
 * @param gear 前回のギア（変速の境目で行き来しないために使う）
 * @param speedMetersPerSec 速さ [m/s]
 * @param maxSpeedMetersPerSec 最高速度 [m/s]
 * @param engineSound エンジン音プロファイル
 * @returns ギア
 */
export function resolveCruiseGear(
  gear: EngineGear,
  speedMetersPerSec: number,
  maxSpeedMetersPerSec: number,
  engineSound: VehicleEngineSound,
): EngineGear {
  const profile = ENGINE_SOUND_PROFILES[engineSound];
  const normSpeed = speedMetersPerSec / Math.max(1, maxSpeedMetersPerSec);
  let current = gear;
  for (let i = 1; i < profile.ratios.length; i++) {
    const next = resolveAtGearTransition(current, normSpeed, profile, CRUISE_SHIFT_UP_RATIO, CRUISE_SHIFT_DOWN_RATIO);
    if (next.gear === current) break;
    current = next.gear;
  }
  return current;
}

/**
 * AT 自動変速の 1 ステップ更新（drift-33.html 準拠の多段ギア比・ヒステリシス・変速時間）
 *
 * 速度比とプロファイル固有のギア比からシフトアップ・シフトダウンを判定し、AT 変速時の短いトルク抜けを反映した加速倍率を返す。
 * 現行の加速時間バランスを維持したまま、多段 AT のシフトチェンジ感を車両挙動とエンジン音の両方へ取り込むため。
 * @param state 現在のギア・シフトタイマー状態
 * @param speedMetersPerSec 現在速度 [m/s]
 * @param maxSpeedMetersPerSec 現在の最高速度上限 [m/s]
 * @param engineSound エンジン音プロファイル
 * @param dt 経過時間 [s]
 * @param mission ミッション方式（省略時は 'AT'）
 * @returns 更新後のギア・シフトタイマー・シフト方向・加速倍率
 */
export function stepAutoTransmission(
  state: AutoTransmissionState,
  speedMetersPerSec: number,
  maxSpeedMetersPerSec: number,
  engineSound: VehicleEngineSound,
  dt: number,
  mission: VehicleMission = 'AT',
): AutoTransmissionStepResult {
  const profile = ENGINE_SOUND_PROFILES[engineSound] ?? ENGINE_SOUND_PROFILES.sedan;
  const normSpeed = Math.max(0, speedMetersPerSec) / Math.max(1, maxSpeedMetersPerSec);
  const maxGear = Math.max(1, profile.ratios.length - 1);
  if (profile.cylinders === 0 || mission === 'CVT' || maxGear <= 1) {
    return { gear: 1, shiftTimer: 0, shiftDown: false, gearMult: baseAccelMultiplier(normSpeed, false) };
  }

  const clampedGear = clampGear(state.gear, maxGear);
  const remaining = Math.max(0, state.shiftTimer - Math.max(0, dt));
  const next =
    remaining > 0
      ? { gear: clampedGear, shiftTimer: remaining, shiftDown: state.shiftDown }
      : resolveAtGearTransition(clampedGear, normSpeed, profile);

  const dipThreshold = Math.max(0, profile.shiftSec - AT_TORQUE_DIP_WINDOW_SEC);
  const torqueDip = !next.shiftDown && next.shiftTimer > dipThreshold ? AT_TORQUE_DIP_MULT : 1.0;
  return { ...next, gearMult: baseAccelMultiplier(normSpeed, true) * torqueDip };
}
