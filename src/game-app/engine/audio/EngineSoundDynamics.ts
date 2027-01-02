import { ENGINE_SOUND_PROFILES } from '../../game/config/vehicleDrivetrainConfig';
import { VEHICLES } from '../../game/constants';
import type { VehicleCategory } from '../../game/GameTypes';
import {
  computeEngineTargetRpm,
  type EngineGear,
  type EngineUpdateExtras,
  type SampledEngineProfile,
} from './SoundModel';

/** 自車のエンジン音に必要な回転数と負荷の変化をフレーム間で追跡する。 */
export class EngineSoundDynamics {
  private engineRpm = 0;
  private engineThrottle = 0;
  private engineRpmInitialized = false;
  private engineRevOffset = 0;
  private launchRevTimer = 0;
  private prevThrottleActive = false;

  /** 音源の停止や車種変更に合わせて、前の音源の応答履歴を消去する。 */
  reset(): void {
    this.engineRpm = 0;
    this.engineThrottle = 0;
    this.engineRpmInitialized = false;
    this.engineRevOffset = 0;
    this.launchRevTimer = 0;
    this.prevThrottleActive = false;
  }

  /**
   * 発進吹かし（ブリッピング）対象の高性能車両か判定する。
   * @param profile エンジン音プロファイル
   * @param maxSpeed 最高速度 [m/s]
   * @returns 高性能車両なら true
   */
  private isHighPerfEngine(profile: SampledEngineProfile, maxSpeed?: number): boolean {
    return profile === 'sports' || profile === 'supercar' || profile === 'bike' || (maxSpeed ?? 0) >= 40;
  }

  /**
   * 滞空・変速・スロットル入力に応じた目標スロットル開度を算出する（drift-33.html 準拠）。
   * 滞空時は路面負荷抜けによる空吹かしを維持し、AT 変速時は一瞬スロットルを抜いて変速感を出すため。
   * @param airborne 滞空状態か
   * @param throttleOn アクセル入力有無
   * @param shifting AT 変速中か
   * @param shiftDown シフトダウンか
   * @returns 目標スロットル開度 (0..1)
   */
  private resolveTargetThrottle(airborne: boolean, throttleOn: boolean, shifting: boolean, shiftDown: boolean): number {
    if (airborne) return throttleOn ? 1.0 : 0.92;
    if (shifting) return shiftDown ? 0.45 : 0.035;
    return throttleOn ? 1 : 0;
  }

  /**
   * 滞空時の負荷抜け高回転化・AT シフトチェンジの回転数追従・スポーツ車の発進吹かしを算出する（drift-33.html 準拠）
   * @param speedMetersPerSec 実車速（m/s）
   * @param gear 現在ギア
   * @param dt 経過秒
   * @param profile エンジン音プロファイル
   * @param category 車両カテゴリ
   * @param extras 追加車両状態
   * @returns 平滑化後回転数・音量倍率・滞空ブースト・スロットル開度
   */
  step(
    speedMetersPerSec: number,
    gear: EngineGear,
    dt: number,
    profile: SampledEngineProfile,
    category?: VehicleCategory,
    extras?: EngineUpdateExtras,
  ): { rpm: number; gainScale: number; airborneBoost: number; throttle: number } {
    const safeDt = Math.max(0.001, Math.min(0.1, dt));
    const airborne = Boolean(extras?.airborne);
    const throttleOn = Boolean(extras?.throttleActive);
    const shifting = (extras?.shiftTimer ?? 0) > 0;
    const launchBoost = this.stepLaunchRevTimer(
      this.isHighPerfEngine(profile, extras?.maxSpeed) && !airborne,
      throttleOn,
      speedMetersPerSec,
      safeDt,
    );

    const targetAirRev = airborne ? (throttleOn ? 1.0 : 0.85) : 0;
    this.engineRevOffset += (targetAirRev - this.engineRevOffset) * Math.min(1, (airborne ? 14.0 : 4.5) * safeDt);
    const airborneBoost = airborne ? this.engineRevOffset : 0;

    const targetThrottle = this.resolveTargetThrottle(airborne, throttleOn, shifting, Boolean(extras?.shiftDown));
    this.engineThrottle += (targetThrottle - this.engineThrottle) * (1 - Math.exp(-safeDt * 19));

    const targetRpm = computeEngineTargetRpm(
      speedMetersPerSec,
      gear,
      category,
      extras?.maxSpeed,
      airborneBoost,
      Math.min(1, this.engineThrottle + launchBoost),
      extras?.skidIntensity ?? 0,
    );
    this.stepEngineRpm(targetRpm, profile, category, shifting || airborne, safeDt);

    const revBoost = Math.min(1.0, this.engineRevOffset + launchBoost);
    const loadGain =
      profile === 'ev'
        ? Math.min(1, Math.max(0, speedMetersPerSec) * 0.4) * (0.35 + 0.65 * this.engineThrottle)
        : 0.48 + 0.52 * this.engineThrottle;
    const gainScale = loadGain * (1.0 + revBoost * (airborne ? 0.45 : 0.18));
    return { rpm: this.engineRpm, gainScale, airborneBoost, throttle: this.engineThrottle };
  }

  /**
   * エンジン回転数を目標値へ指数補間で追従させる（drift-33.html 準拠）。
   * 変速時は素早く次段の回転数へ落とし、通常時は質量比に応じたレスポンスで吹け上がる。
   * @param targetRpm 目標回転数 [rpm]
   * @param profile エンジン音プロファイル
   * @param category 車両カテゴリ
   * @param shifting 変速中か
   * @param safeDt 経過秒
   */
  private stepEngineRpm(
    targetRpm: number,
    profile: SampledEngineProfile,
    category: VehicleCategory | undefined,
    shifting: boolean,
    safeDt: number,
  ): void {
    const profileSpec = ENGINE_SOUND_PROFILES[profile];
    if (!this.engineRpmInitialized || profileSpec.cylinders === 0) {
      this.engineRpm = targetRpm;
      this.engineRpmInitialized = true;
      return;
    }
    const rawMass = category ? VEHICLES[category]?.massRatio : 1;
    const mass = Number.isFinite(rawMass) && rawMass > 0 ? rawMass : 1;
    const rate = shifting ? 20 : 11 / Math.pow(mass, 0.27);
    this.engineRpm += (targetRpm - this.engineRpm) * (1 - Math.exp(-safeDt * rate));
  }

  /**
   * 発進時ブリッピングタイマーを更新しブースト係数を返す
   * @param eligible 発進ブリッピング対象か
   * @param throttleOn アクセル入力有無
   * @param speedMetersPerSec 車速 (m/s)
   * @param safeDt 経過秒
   * @returns ブースト係数 (0..0.16)
   */
  private stepLaunchRevTimer(
    eligible: boolean,
    throttleOn: boolean,
    speedMetersPerSec: number,
    safeDt: number,
  ): number {
    if (eligible && !this.prevThrottleActive && throttleOn && speedMetersPerSec < 12) {
      this.launchRevTimer = 0.26;
    }
    this.prevThrottleActive = throttleOn;
    // タイマーは 0 未満にならず、0 のときは sin(0) = 0 でブーストも 0 になる
    this.launchRevTimer = Math.max(0, this.launchRevTimer - safeDt);
    return Math.sin((this.launchRevTimer / 0.26) * Math.PI) * 0.16;
  }
}
