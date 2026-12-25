/**
 * 効果音の音量・ピッチ・定位の計算（再生の状態を持たない）
 *
 * AudioContext に触れない純粋な計算だけを置き、再生の管理（AudioEngine）と分ける。
 */
import { VEHICLES, type VehicleCategory } from '../../game/constants';

export type EngineProfile = 'sedan' | 'sports' | 'truck' | 'emergency';

/**
 * エンジン音プロファイル判定
 *
 * 車両カテゴリに応じたエンジン音プロファイル（セダン・スポーツ・トラック・緊急車両）を返す。
 * 車両ごとに専用音源を用意せず4系統のプロファイルに集約してメモリとアセット数を抑えるため。
 * @param category 車両カテゴリ
 * @returns エンジン音プロファイル
 */
export function getEngineSoundProfile(category?: VehicleCategory): EngineProfile {
  if (!category) return 'sedan';
  return VEHICLES[category]?.engineSound ?? 'sedan';
}

/**
 * クラクション音プロファイル判定
 *
 * 車両カテゴリが大型車系であれば低音トラックホーン、それ以外は乗用車ホーンを返す。
 * 大型車と普通車で聴覚的な存在感を区別するため。
 * @param category 車両カテゴリ
 * @returns クラクション種別（'car' または 'truck'）
 */
export function getHornSoundProfile(category?: VehicleCategory): 'car' | 'truck' {
  if (!category) return 'car';
  return VEHICLES[category]?.hornSound ?? 'car';
}

/**
 * 空間音響減衰・定位算出
 *
 * 音源とリスナーの相対座標から距離減衰係数とステレオパン（-0.85..0.85）を算出する。
 * 画面外の接近車両や電車の方向・距離を直感的に音で伝えるため。
 * @param dx X 方向相対距離（メートル）
 * @param dy Y 方向相対距離（メートル）
 * @param maxDistance 最大可聴距離（メートル）
 * @returns 距離・減衰率・ステレオパン値
 */
export function computeSpatialAttenuationAndPan(
  dx: number,
  dy: number,
  maxDistance: number,
): { distance: number; attenuation: number; pan: number } {
  const distance = Math.hypot(dx, dy);
  const attenuation = maxDistance > 0 ? Math.max(0, 1 - distance / maxDistance) : 0;
  const pan = Math.max(-0.85, Math.min(0.85, dx / 25));
  return { distance, attenuation, pan };
}

/** ロケット飛行音: 最大音量と聞こえる距離 [m]（shadow_sfx_and_casual_controls_spec §2.2） */
const ROCKET_LOOP_GAIN = 0.32;
const ROCKET_LOOP_MAX_DISTANCE = 80;
/** 吹き飛び悲鳴: 最大音量と聞こえる距離 [m] */
const SCREAM_GAIN = 0.5;
const SCREAM_MAX_DISTANCE = 60;
/** ゲストで吹き飛びとみなす、ダウン中の地面からの高さ [m] */
const BLOWN_AIRBORNE_HEIGHT = 1.2;

/**
 * ロケット飛行音の音量（最も近い飛行中のロケットまでの距離で直線減衰。80m 以上は 0）
 * @param distance 距離 [m]
 * @returns 音量
 */
export function computeRocketLoopGain(distance: number): number {
  if (!Number.isFinite(distance) || distance >= ROCKET_LOOP_MAX_DISTANCE) return 0;
  return ROCKET_LOOP_GAIN * (1 - Math.max(0, distance) / ROCKET_LOOP_MAX_DISTANCE);
}

/**
 * 吹き飛び悲鳴の音量（距離で直線減衰。60m 以上は 0）
 * @param distance 距離 [m]
 * @returns 音量
 */
export function computeScreamGain(distance: number): number {
  if (!Number.isFinite(distance) || distance >= SCREAM_MAX_DISTANCE) return 0;
  return SCREAM_GAIN * (1 - Math.max(0, distance) / SCREAM_MAX_DISTANCE);
}

/** 吹き飛び判定に使うプレイヤーの状態 */
export interface BlownStateSource {
  pendingExplosionKill: unknown;
  downed: boolean;
  z: number;
}

/**
 * 爆発で吹き飛んでいる最中か（ホスト・ソロは pendingExplosionKill、ゲストは同期されないためダウン中かつ地面から 1.2m 以上）
 * @param p プレイヤーの状態
 * @param groundZ 足元の地面の高さ
 * @returns 吹き飛び中なら true
 */
export function isPlayerBlownAirborne(p: BlownStateSource, groundZ: number): boolean {
  if (p.pendingExplosionKill) return true;
  return p.downed && p.z > groundZ + BLOWN_AIRBORNE_HEIGHT;
}

const PROFILE_PITCH_MULT: Record<EngineProfile, number> = {
  sports: 1.25,
  truck: 0.72,
  emergency: 1.08,
  sedan: 1.0,
};

/** 車両エンジンのギア段数 */
export type EngineGear = 1 | 2 | 3;

const GEAR_BASE_PITCH: Record<EngineGear, number> = {
  1: 46,
  2: 60,
  3: 76,
};

/** 車両エンジンの追加状態（滞空・スロットル・ブレーキ・横滑り等） */
export interface EngineUpdateExtras {
  airborne?: boolean;
  throttleActive?: boolean;
  braking?: boolean;
  handbraking?: boolean;
  drifting?: boolean;
  skidding?: boolean;
  latSpeed?: number;
  maxSpeed?: number;
}

/**
 * エンジン音ピッチ・カットオフ算出
 *
 * 車両速度・ギア段数・カテゴリからエンジン音の周波数・ローパスカットオフ・再生速度を算出する。
 * 加速やシフトチェンジに連動した自然なエンジン音のうねりを表現するため。
 * @param speedMetersPerSec 車両速度（m/s）
 * @param gear 現在のギア段数（1..3）
 * @param category 車両カテゴリ
 * @param maxSpeedScale スケール基準最高速度（m/s、省略時は 36）
 * @param airborneBoost 滞空時の負荷抜け高回転ブースト (0..1)
 * @returns 発振周波数・フィルタカットオフ・再生倍率
 */
export function computeEnginePitchAndCutoff(
  speedMetersPerSec: number,
  gear: EngineGear,
  category?: VehicleCategory,
  maxSpeedScale = 36,
  airborneBoost = 0,
): { pitchHz: number; cutoffHz: number; playbackRate: number } {
  const cap = Math.max(36, maxSpeedScale) * (1 + airborneBoost * 0.45);
  const spd = Math.max(0, Math.min(cap, speedMetersPerSec));
  const profile = getEngineSoundProfile(category);
  const profileMult = PROFILE_PITCH_MULT[profile];
  const gearBase = GEAR_BASE_PITCH[gear];
  const pitchHz = (gearBase + spd * 2.6) * profileMult * (1 + airborneBoost * 0.2);
  const cutoffHz = (280 + spd * 45 + gear * 90) * (profile === 'truck' ? 0.78 : 1.0) * (1 + airborneBoost * 0.25);
  const baseRate = 0.75 + (gear - 1) * 0.22 + (spd / 36) * 0.95 + airborneBoost * 0.45;
  const profileRateMult = profile === 'truck' ? 0.78 : 1.0;
  const playbackRate = Math.max(0.55, Math.min(2.95, baseRate * profileRateMult));
  return { pitchHz, cutoffHz, playbackRate };
}

/**
 * ブレーキ・スキッド音のゲインおよびフィルタ周波数を算出する
 * @param speedMetersPerSec 車速（m/s）
 * @param extras 追加車両状態
 * @returns ノイズゲイン・スキールゲイン・フィルタ周波数・スキール周波数
 */
export function computeBrakeSkidParams(
  speedMetersPerSec: number,
  extras?: EngineUpdateExtras,
): {
  targetGain: number;
  squealGain: number;
  filterHz: number;
  squealHz: number;
  formantBHz: number;
  formantAQ: number;
  formantBQ: number;
} {
  const lat = extras?.latSpeed ?? 0;
  const slip = Math.min(
    1,
    lat / 8 + (extras?.drifting || extras?.handbraking ? 0.55 : 0) + (extras?.braking ? 0.4 : 0),
  );
  const spdFactor = Math.min(1, speedMetersPerSec / 10);
  const targetGain = Math.min(0.42, (0.2 + slip * 0.28) * spdFactor);
  const allowSqueal = Boolean(
    extras?.drifting || extras?.handbraking || (extras?.braking && speedMetersPerSec > 8.0) || lat >= 5.5,
  );
  const squealGain = allowSqueal ? Math.min(0.24, (0.09 + slip * 0.16) * spdFactor) : 0;
  const squealHz = 780 + Math.min(500, slip * 280 + speedMetersPerSec * 7 + lat * 16);
  return {
    targetGain,
    squealGain,
    filterHz: 380 + Math.min(300, speedMetersPerSec * 8 + lat * 14),
    squealHz,
    formantBHz: squealHz * 1.92,
    formantAQ: 4.2 + slip * 4.8,
    formantBQ: 5.5 + slip * 5.5,
  };
}
