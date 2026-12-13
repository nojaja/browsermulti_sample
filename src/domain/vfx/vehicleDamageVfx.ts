/**
 * 車両の耐久度に応じた演出と炎上の決まり（visual_update_daytime_tokyo_spec §8.4）
 *
 * - 耐久度が 1/3 を切ると、タイヤ付近から常に火花が散る
 * - 耐久度が 1/4 を切ると、車両から常に煙が上がる
 * - 耐久度が 0 になるか火が付くと炎上し、操作できなくなる。炎上から 5 秒で大爆発する
 * - 壁・建物・他の車両にぶつかると、衝突の強さに応じた数の火花を衝突箇所に散らす
 */

/** タイヤ付近の火花が出始める耐久度の割合（これ未満） */
export const VEHICLE_SPARK_HP_RATIO = 1 / 3;
/** 車両から煙が上がり始める耐久度の割合（これ未満） */
export const VEHICLE_SMOKE_HP_RATIO = 1 / 4;
/** 煙が黒くなる耐久度の割合（これ以下） */
export const VEHICLE_DARK_SMOKE_HP_RATIO = 1 / 8;
/** 炎上から大爆発までの秒数 */
export const VEHICLE_BURN_FUSE_SEC = 5;

/** タイヤ付近の火花の、止まっている時の毎秒の数 */
export const TIRE_SPARK_BASE_RATE = 5;
/** タイヤ付近の火花の、速さ 1m/秒あたりに増える毎秒の数 */
export const TIRE_SPARK_RATE_PER_SPEED = 0.6;
/** タイヤ付近の火花の毎秒の数の上限 */
export const TIRE_SPARK_MAX_RATE = 22;

/** 衝突の火花が出る最小の衝突速度 [m/秒] */
export const CRASH_SPARK_MIN_IMPACT = 3;
/** 衝突の火花の最小の数 */
export const CRASH_SPARK_MIN_COUNT = 3;
/** 衝突の火花の、衝突速度 1m/秒あたりに増える数 */
export const CRASH_SPARK_PER_IMPACT = 0.7;
/** 衝突の火花の数の上限 */
export const CRASH_SPARK_MAX_COUNT = 24;
/** 衝突の火花の散る角度の幅（片側、ラジアン） */
export const CRASH_SPARK_SPREAD = (75 * Math.PI) / 180;

/** 耐久度に応じた演出の有無 */
export interface VehicleDamageEffects {
  /** タイヤ付近の火花 */
  tireSparks: boolean;
  /** 車両からの煙 */
  smoke: boolean;
  /** 黒い煙 */
  darkSmoke: boolean;
  /** 炎上 */
  fire: boolean;
}

/** 演出を決めるのに使う車両の状態 */
export interface VehicleDamageState {
  /** 耐久度 */
  hp: number;
  /** 最大耐久度 */
  maxHp: number;
  /** 火が付いているか */
  onFire: boolean;
  /** 爆発済みか */
  exploded: boolean;
}

/**
 * 耐久度の割合（0〜1）を返す
 * @param hp 耐久度
 * @param maxHp 最大耐久度
 * @returns 割合。最大耐久度が不正なら 1
 */
export function vehicleHpRatio(hp: number, maxHp: number): number {
  if (!Number.isFinite(maxHp) || maxHp <= 0) return 1;
  return Math.min(1, Math.max(0, hp / maxHp));
}

/**
 * 耐久度 0 で炎上し、操作できない状態か（武器で火が付いただけなら操作できる）
 * @param v 車両の状態
 * @returns 爆発前で、耐久度が 0 なら true
 */
export function isVehicleBurningOut(v: VehicleDamageState): boolean {
  return !v.exploded && v.hp <= 0;
}

/**
 * 耐久度に応じた演出の有無を求める
 * @param v 車両の状態
 * @param out 書き込み先（毎フレームの割り当てを避ける）
 * @returns out
 */
export function vehicleDamageEffects(v: VehicleDamageState, out: VehicleDamageEffects): VehicleDamageEffects {
  if (v.exploded) {
    out.tireSparks = false;
    out.smoke = false;
    out.darkSmoke = false;
    out.fire = false;
    return out;
  }
  const ratio = vehicleHpRatio(v.hp, v.maxHp);
  out.fire = v.onFire || isVehicleBurningOut(v);
  out.tireSparks = ratio < VEHICLE_SPARK_HP_RATIO;
  out.smoke = !out.fire && ratio < VEHICLE_SMOKE_HP_RATIO;
  out.darkSmoke = out.smoke && ratio <= VEHICLE_DARK_SMOKE_HP_RATIO;
  return out;
}

/**
 * タイヤ付近の火花の毎秒の数
 * @param speed 車両の速さ [m/秒]
 * @returns 毎秒の数
 */
export function tireSparkRate(speed: number): number {
  const s = Number.isFinite(speed) ? Math.max(0, speed) : 0;
  return Math.min(TIRE_SPARK_MAX_RATE, TIRE_SPARK_BASE_RATE + s * TIRE_SPARK_RATE_PER_SPEED);
}

/**
 * 衝突の火花の数
 * @param impact 衝突速度 [m/秒]
 * @returns 火花の数（弱い衝突は 0）
 */
export function crashSparkCount(impact: number): number {
  if (Number.isNaN(impact) || impact < CRASH_SPARK_MIN_IMPACT) return 0;
  const n = CRASH_SPARK_MIN_COUNT + (impact - CRASH_SPARK_MIN_IMPACT) * CRASH_SPARK_PER_IMPACT;
  return Math.min(CRASH_SPARK_MAX_COUNT, Math.round(n));
}

/**
 * 衝突の火花の初速 [m/秒]
 * @param impact 衝突速度 [m/秒]
 * @param r 0〜1 の乱数
 * @returns 初速
 */
export function crashSparkSpeed(impact: number, r: number): number {
  const base = Math.min(14, 3 + Math.max(0, impact) * 0.35);
  return base * (0.5 + 0.5 * r);
}
