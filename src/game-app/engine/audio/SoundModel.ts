/**
 * 効果音の音量・ピッチ・定位の計算（再生の状態を持たない）
 *
 * AudioContext に触れない純粋な計算だけを置き、再生の管理（AudioEngine）と分ける。
 */
import {
  computeVehicleMaxRpm,
  ENGINE_SOUND_PROFILES,
  type EngineGear,
} from '../../game/config/vehicleDrivetrainConfig';
import { VEHICLES } from '../../game/constants';
import type { VehicleCategory, VehicleEngineSound } from '../../game/GameTypes';

export type { EngineGear };

/** 車両エンジン音プロファイル（全種別：サンプリング音源 + 無音 + E231系電車） */
export type EngineProfile = VehicleEngineSound;

/** 事前生成 WAV (`assets/sfx/engine_<profile>.wav`) で再生するエンジン音プロファイル */
export type SampledEngineProfile = Exclude<EngineProfile, 'silent' | 'e231_500'>;

/**
 * 無音エンジンプロファイルかどうかを判定する。
 * 旧 silentEngine フラグを engineSound === 'silent' へ統合したため。
 * @param profile エンジン音プロファイル
 * @returns 無音プロファイルなら true
 */
export function isSilentEngineProfile(profile: EngineProfile): boolean {
  return profile === 'silent';
}

/**
 * E231系500番台電車走行音プロファイルかどうかを判定する。
 * 電車走行音も engineSound の 1 系統として共通判定するため。
 * @param profile エンジン音プロファイル
 * @returns 電車走行音プロファイルなら true
 */
export function isTrainEngineProfile(profile: EngineProfile): boolean {
  return profile === 'e231_500';
}

/**
 * サンプリング WAV (`sfx/engine_*`) を用いるエンジン音プロファイルかどうかを判定する。
 * @param profile エンジン音プロファイル
 * @returns WAV ループ再生対象であれば true
 */
export function isSampledEngineProfile(profile: EngineProfile): profile is SampledEngineProfile {
  return profile !== 'silent' && profile !== 'e231_500';
}

/**
 * エンジン音プロファイル判定
 *
 * 車両カテゴリに応じたエンジン音プロファイル（kei / sedan / sports / supercar / emergency / truck / bike / ev / silent / e231_500）を返す。
 * 車両 JSON の engineSound 定義を単一ソースとして音響処理へ連携するため。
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

/** ロケット飛行音: 最大音量と聞こえる距離 [m]（shadow_sfx_and_casual_controls.md §2.2） */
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

/** 車両エンジンの追加状態（滞空・スロットル・変速・ブレーキ・横滑り等） */
export interface EngineUpdateExtras {
  airborne?: boolean;
  throttleActive?: boolean;
  braking?: boolean;
  handbraking?: boolean;
  drifting?: boolean;
  skidding?: boolean;
  latSpeed?: number;
  maxSpeed?: number;
  /** AT 変速残り時間 [s] */
  shiftTimer?: number;
  /** 直近の変速がシフトダウンか */
  shiftDown?: boolean;
  /** スリップ強度（0..1） */
  skidIntensity?: number;
}

/**
 * 車体寸法・質量から排気共鳴の微調整係数を算出する（drift-33.html 準拠）。
 * 同一エンジン系統でも車格による音色の違いを軽く反映するため。
 * @param category 車両カテゴリ
 * @returns 共鳴スケール係数（0.88..1.15）
 */
function computeBodyResonanceFactor(category?: VehicleCategory): number {
  const spec = category ? VEHICLES[category] : undefined;
  if (!spec) return 1.0;
  const mass = Number.isFinite(spec.massRatio) && spec.massRatio > 0 ? spec.massRatio : 1;
  const length = Math.max(1, spec.lengthMeters);
  const raw = Math.pow(4.4 / length, 0.19) * Math.pow(1 / mass, 0.07);
  return Math.max(0.88, Math.min(1.15, raw));
}

/**
 * 速度・ギア・スロットル・滞空状態から目標エンジン回転数 [rpm] を算出する（drift-33.html 準拠）。
 * シフトアップ時の回転数ドロップと吹け上がりをサンプリング音源の再生速度変調へ自然に反映するため。
 * @param speedMetersPerSec 車両速度 [m/s]
 * @param gear 現在のギア段数（1..6）
 * @param category 車両カテゴリ
 * @param maxSpeedScale 基準最高速度 [m/s]
 * @param airborneBoost 滞空時の負荷抜けブースト (0..1)
 * @param throttle スロットル開度 (0..1)
 * @param skid スリップ強度 (0..1)
 * @returns 目標回転数 [rpm]
 */
export function computeEngineTargetRpm(
  speedMetersPerSec: number,
  gear: EngineGear,
  category?: VehicleCategory,
  maxSpeedScale?: number,
  airborneBoost = 0,
  throttle = 0,
  skid = 0,
): number {
  const profileKey = getEngineSoundProfile(category);
  const profile = ENGINE_SOUND_PROFILES[profileKey];
  if (!isSampledEngineProfile(profileKey)) return 0;

  const spec = category ? VEHICLES[category] : undefined;
  const top = Math.max(1, maxSpeedScale ?? spec?.maxSpeed ?? 36);
  const norm = Math.max(0, Math.min(1.15, speedMetersPerSec / top));
  const maxRpm = spec ? computeVehicleMaxRpm(spec, profile) : profile.maxRpm;

  if (profile.cylinders === 0) {
    // 電動モーター (EV): 速度比に比例した連続回転数
    return maxRpm * Math.min(1.15, norm + airborneBoost * 0.35);
  }

  const gearIdx = Math.max(1, Math.min(profile.ratios.length - 1, gear));
  const ratio = profile.ratios[gearIdx];
  const wheelRpm = maxRpm * (norm * ratio + skid * throttle * 0.21 + airborneBoost * 0.65);
  const idleTarget = profile.idleRpm + throttle * maxRpm * 0.14;
  const limiter = maxRpm * (1 + airborneBoost * 0.38);
  return Math.min(limiter, Math.max(idleTarget, wheelRpm));
}

/**
 * 自車・他車に共通の WAV 再生倍率を求める。共鳴やフィルタの計算は不要。
 * @param profileKey エンジン音プロファイル
 * @param rpm エンジン回転数
 * @param airborneBoost 滞空時の負荷抜け
 * @returns 再生倍率
 */
export function computeEnginePlaybackRate(profileKey: EngineProfile, rpm: number, airborneBoost = 0): number {
  const profile = ENGINE_SOUND_PROFILES[profileKey];
  const ratio = rpm / Math.max(1, profile.refRpm);
  if (profile.cylinders === 0) return Math.max(0.25, Math.min(2.8, ratio));
  return Math.max(0.28, Math.min(2.95, ratio * (1 + airborneBoost * 0.12)));
}

/**
 * エンジン音ピッチ・カットオフ算出
 *
 * 車両速度・ギア段数・カテゴリからエンジン音の周波数・ローパスカットオフ・WAV 再生速度倍率を算出する。
 * drift-33.html 準拠のプロファイル別回転数・ギア比モデルにより、AT シフトチェンジ感と車種固有の音色を表現するため。
 * @param speedMetersPerSec 車両速度（m/s）
 * @param gear 現在のギア段数（1..6）
 * @param category 車両カテゴリ
 * @param maxSpeedScale スケール基準最高速度（m/s、省略時は車両の maxSpeed または 36）
 * @param airborneBoost 滞空時の負荷抜け高回転ブースト (0..1)
 * @param rpmOverride 外部で平滑化済みの現在回転数 [rpm]（省略時は速度・ギアから算出）
 * @param throttle スロットル開度 (0..1)
 * @returns 発振周波数・フィルタカットオフ・再生倍率
 */
export function computeEnginePitchAndCutoff(
  speedMetersPerSec: number,
  gear: EngineGear,
  category?: VehicleCategory,
  maxSpeedScale?: number,
  airborneBoost = 0,
  rpmOverride?: number,
  throttle = 0,
): { pitchHz: number; cutoffHz: number; playbackRate: number } {
  const profileKey = getEngineSoundProfile(category);
  const profile = ENGINE_SOUND_PROFILES[profileKey];
  const spec = category ? VEHICLES[category] : undefined;
  const maxRpm = spec ? computeVehicleMaxRpm(spec, profile) : profile.maxRpm;
  const rpm =
    rpmOverride ?? computeEngineTargetRpm(speedMetersPerSec, gear, category, maxSpeedScale, airborneBoost, throttle, 0);

  const playbackRate = computeEnginePlaybackRate(profileKey, rpm, airborneBoost);
  if (profile.cylinders === 0) {
    const rev = Math.max(0, rpm / Math.max(1, maxRpm));
    const pitchHz = Math.max(30, (rpm / 60) * 5);
    const cutoffHz = (600 + rev * 3200) * (1 + airborneBoost * 0.2);
    return { pitchHz, cutoffHz, playbackRate };
  }

  const rev = Math.max(0, Math.min(1.4, rpm / Math.max(1, maxRpm)));
  const bodyFactor = computeBodyResonanceFactor(category);
  // 再生倍率は実回転数と WAV 基準回転数の比で決め、bodyFactor は排気音色（カットオフ）へ反映する
  // フォールバック鋸波発振器が甲高いブザー音にならないよう中低域へスケーリングしつつ滞空ブーストを反映
  const pitchHz = (42 + rev * 145) * (0.7 + profile.tone * 0.25) * (1 + airborneBoost * 0.22);
  // WAV 側で既にプロファイル固有の共鳴を焼き込んでいるため、過度な二重ローパスでディーゼル中域を潰さない設定とする
  const cutoffHz =
    (800 + rev * 2600 + throttle * 1100) * Math.sqrt(profile.tone * bodyFactor) * (1 + airborneBoost * 0.25);
  return { pitchHz, cutoffHz, playbackRate };
}

/** ブレーキ・スキッド音の音量・フィルタ周波数・Q 値・LFO 周波数 */
export interface BrakeSkidParams {
  targetGain: number;
  squealGain: number;
  filterHz: number;
  squealHz: number;
  formantBHz: number;
  formantAQ: number;
  formantBQ: number;
  lfoHz: number;
}

const SKID_SIZE_PITCH = {
  small: 1.19,
  medium: 1.0,
  big: 0.84,
  huge: 0.68,
} as const;

/**
 * 車種ごとのタイヤ音ピッチ倍率・音量倍率・戦車判定を算出する（drift-33.html 準拠）。
 * タイヤサイズや車重・オープン車両・戦車履帯の違いをブレーキ・スキール音へ反映するため。
 * @param category 車両カテゴリ
 * @returns タイヤピッチ倍率・音量倍率・戦車フラグ
 */
export function computeVehicleTireAudioScale(category?: VehicleCategory): {
  pitch: number;
  level: number;
  isTank: boolean;
} {
  const spec = category ? VEHICLES[category] : undefined;
  if (!spec) return { pitch: 1, level: 1, isTank: false };
  const isTank = category === 'tank';
  const mass = Number.isFinite(spec.massRatio) && spec.massRatio > 0 ? spec.massRatio : 1;
  const sz = SKID_SIZE_PITCH[spec.skidSize] ?? 1.0;
  const width = Math.max(0.4, spec.widthMeters);
  const pitch = isTank ? 0.42 : sz * Math.pow(mass, -0.085) * Math.pow(2 / width, 0.14);
  const level = spec.openRider ? 0.66 : Math.min(1.45, 0.8 + 0.25 * mass);
  return { pitch, level, isTank };
}

/**
 * ブレーキ・スキッド音に用いる実効スリップ強度（0..1）を求める。
 * @param speedMetersPerSec 車速 [m/s]
 * @param extras 追加車両状態
 * @param skidThreshold 車種の滑りしきい値
 * @returns スリップ強度（0..1）
 */
function resolveBrakeSkidSlip(speedMetersPerSec: number, extras?: EngineUpdateExtras, skidThreshold = 0.5): number {
  if (typeof extras?.skidIntensity === 'number' && Number.isFinite(extras.skidIntensity)) {
    return Math.max(0, Math.min(1, extras.skidIntensity));
  }
  const lat = extras?.latSpeed ?? 0;
  const stress =
    Math.min(1.5, lat / Math.max(4, speedMetersPerSec)) * speedMetersPerSec * 0.105 +
    (extras?.handbraking ? 1.1 : 0) +
    (extras?.drifting && !extras?.handbraking ? 0.65 : 0) +
    (extras?.braking && !extras?.handbraking ? 0.42 : 0);
  return Math.max(0, Math.min(1, (stress - skidThreshold * 0.42) * 0.92));
}

/**
 * ブレーキ・スキッド音のゲイン・フィルタ周波数・LFO 周波数を算出する（drift-33.html 準拠）。
 * 車種別タイヤピッチ/音量・スリップ強度・スティックスリップ変調を Web Audio のデュアルフォルマント構成へ落とし込むため。
 * @param speedMetersPerSec 車速（m/s）
 * @param extras 追加車両状態
 * @param category 車両カテゴリ
 * @returns ノイズゲイン・スキールゲイン・各フィルタ周波数・Q値・LFO 周波数
 */
export function computeBrakeSkidParams(
  speedMetersPerSec: number,
  extras?: EngineUpdateExtras,
  category?: VehicleCategory,
): BrakeSkidParams {
  const spec = category ? VEHICLES[category] : undefined;
  const { pitch, level, isTank } = computeVehicleTireAudioScale(category);
  const lat = extras?.latSpeed ?? 0;
  const slip = resolveBrakeSkidSlip(speedMetersPerSec, extras, spec?.skidThreshold ?? 0.5);
  const spdFactor = Math.min(1, Math.max(0, speedMetersPerSec) / 5);
  const slipCurve = Math.pow(slip, 0.25) * slip;

  const targetGain = Math.min(0.45, (0.14 + slip * 0.28) * spdFactor * level);
  const allowSqueal = Boolean(
    extras?.drifting || extras?.handbraking || (extras?.braking && speedMetersPerSec > 8.0) || lat >= 5.5,
  );
  const rawSquealGain = allowSqueal ? Math.min(0.28, (0.07 + slipCurve * 0.19) * spdFactor * level) : 0;
  const squealGain = isTank ? rawSquealGain * 0.3 : rawSquealGain;

  const pitchShift = 0.74 + 0.24 * slip + 0.003 * Math.max(0, speedMetersPerSec);
  const squealHz = 1010 * pitch * pitchShift;
  const formantBHz = 1140 * pitch * pitchShift;
  const filterHz = 470 * pitch + Math.min(180, Math.max(0, speedMetersPerSec) * 4.5 + lat * 10);
  return {
    targetGain,
    squealGain,
    filterHz,
    squealHz,
    formantBHz,
    formantAQ: 5.5 + slip * 4.5,
    formantBQ: 6.5 + slip * 5.0,
    lfoHz: 15 + Math.max(0, speedMetersPerSec) * 0.31,
  };
}
