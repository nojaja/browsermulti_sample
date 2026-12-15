/** 手配度プロファイルの段階（Lv.1〜2 / Lv.3 / Lv.4 以降） */
export type PoliceWantedTier = 'LOW' | 'HIGH' | 'SWAT';

/**
 * 警察車両の戦術強度を決める手配度プロファイル（police_wanted_ai_spec §3.4）。
 * 参照実装 docs/reference/NPC_2_lht_ai_v2_fsm.html の WantedProfile を 1m ≒ 13.5px で換算した値。
 */
export interface PoliceWantedProfile {
  /** プロファイル段階 */
  tier: PoliceWantedTier;
  /** PURSUE の速度倍率 */
  pursuitSpeedMult: number;
  /** HEAD_ON_INTERCEPT の速度倍率 */
  headOnSpeedMult: number;
  /** 幅寄せ強度（操舵ブースト・衝突質量倍率の算出元） */
  ramForceScale: number;
  /** 幅寄せの狙い前後オフセット（m。負値で後輪側面を狙う PIT） */
  ramRearOffset: number;
  /** 幅寄せの食い込み深さ（m。正値は浅い接触、負値は車体側へ食い込む） */
  ramPushDepth: number;
  /** 幅寄せを打ち切って追越カットインへ譲歩するまでの時間（秒。null は譲歩しない） */
  ramYieldSec: number | null;
  /** PIN_HOLD から降車までの遅延（秒） */
  dismountDelaySec: number;
  /** 徒歩突撃時に追跡速度倍率へ乗じる係数 */
  pedChargeSpeedMult: number;
  /** 徒歩突撃で急停車を始める距離（m） */
  pedBrakeDist: number;
  /** 徒歩突撃で歩道縁石を無視するか */
  pedIgnoreCurb: boolean;
}

const LOW_PROFILE: PoliceWantedProfile = {
  tier: 'LOW',
  pursuitSpeedMult: 0.85,
  headOnSpeedMult: 0.9,
  ramForceScale: 0.52,
  ramRearOffset: 0.3,
  ramPushDepth: 1.33,
  ramYieldSec: 2.3,
  dismountDelaySec: 0.81,
  pedChargeSpeedMult: 0.78,
  pedBrakeDist: 10.2,
  pedIgnoreCurb: false,
};

const HIGH_PROFILE: PoliceWantedProfile = {
  tier: 'HIGH',
  pursuitSpeedMult: 0.95,
  headOnSpeedMult: 0.98,
  ramForceScale: 1.25,
  ramRearOffset: -1.2,
  ramPushDepth: -0.74,
  ramYieldSec: null,
  dismountDelaySec: 0.408,
  pedChargeSpeedMult: 1.15,
  pedBrakeDist: 4.7,
  pedIgnoreCurb: true,
};

const SWAT_PROFILE: PoliceWantedProfile = {
  tier: 'SWAT',
  pursuitSpeedMult: 1.0,
  headOnSpeedMult: 1.03,
  ramForceScale: 1.55,
  ramRearOffset: -0.9,
  ramPushDepth: -1.33,
  ramYieldSec: null,
  dismountDelaySec: 0.27,
  pedChargeSpeedMult: 1.22,
  pedBrakeDist: 5.3,
  pedIgnoreCurb: true,
};

/**
 * 手配度に対応する警察車両の戦術プロファイルを返す。
 * @param wantedLevel - 対象プレイヤーの手配度
 * @returns Lv.1〜2 は LOW、Lv.3 は HIGH、Lv.4 以降は SWAT のプロファイル
 */
export function getPoliceWantedProfile(wantedLevel: number): PoliceWantedProfile {
  if (wantedLevel >= 4) return SWAT_PROFILE;
  if (wantedLevel >= 3) return HIGH_PROFILE;
  return LOW_PROFILE;
}

/**
 * 幅寄せ中の操舵ブースト倍率を返す（clamp(1 + ramForceScale × 0.42, 1, 1.85)）。
 * @param profile - 手配度プロファイル
 * @returns 操舵ゲインに乗じる倍率
 */
export function computeRamSteerBoost(profile: PoliceWantedProfile): number {
  return Math.max(1, Math.min(1.85, 1 + profile.ramForceScale * 0.42));
}

/**
 * 幅寄せ中の衝突実効質量倍率を返す（1 + ramForceScale × 0.5）。
 * @param profile - 手配度プロファイル
 * @returns 衝突解決時の質量倍率
 */
export function computeRamMassMult(profile: PoliceWantedProfile): number {
  return 1 + profile.ramForceScale * 0.5;
}
