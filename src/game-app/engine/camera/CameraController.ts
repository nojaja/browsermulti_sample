import { BaseCameraController } from '../../../shared/BaseCameraController';
import { EXPLOSION_SPECS, type ExplosionClass } from '../../game/constants';

export {
  BaseCameraController,
  CAMERA_TILT_RAD,
  type CameraMode,
  type CameraPose,
  type CameraVec3,
  computeCameraPose,
  GAME_CAMERA_FAR,
  GAME_CAMERA_FOV_DEG,
} from '../../../shared/BaseCameraController';

/**
 * 爆発カメラシェイク振幅算出
 *
 * 仕様 1.3節に基づき、距離の2乗減衰式 A = A_class * max(0, 1 - d / d_max)^2 でシェイク振幅を算出する。
 * 遠方の爆発は控えめに、至近距離の爆発は強烈にカメラを揺らすため。
 * @param explosionClass 爆発規模クラス
 * @param distanceMeters カメラ中心からの距離（メートル）
 * @param maxDistanceMeters 減衰限界距離（メートル）
 * @returns 算出されたシェイク振幅
 */
export function computeExplosionShakeAmplitude(
  explosionClass: ExplosionClass,
  distanceMeters: number,
  maxDistanceMeters = 72,
): number {
  const baseAmp = EXPLOSION_SPECS[explosionClass].shakeAmplitude;
  const falloff = Math.max(0, 1 - distanceMeters / Math.max(0.001, maxDistanceMeters));
  return baseAmp * falloff * falloff;
}

/**
 * 爆発の衝撃の強さ（0〜1）。カメラの揺れと同じ距離減衰で、大爆発の中心を 1 とする
 * @param explosionClass 爆発の種類
 * @param distanceMeters 自機から爆発までの距離（m）
 * @returns 強さ
 */
export function computeShockStrength(explosionClass: ExplosionClass, distanceMeters: number): number {
  const max = computeExplosionShakeAmplitude('EXPLODE_LARGE', 0);
  if (max <= 0) return 0;
  return Math.max(0, Math.min(1, computeExplosionShakeAmplitude(explosionClass, distanceMeters) / max));
}

/**
 * ゲーム本体用カメラコントローラ（爆発シェイク算出統合）
 */
export class CameraController extends BaseCameraController {
  /**
   * 爆発シェイク発動
   *
   * 爆発座標とクラスに応じた距離減衰振幅を計算し、現在より強い揺れであればシェイクを上書き開始する。
   * @param expX 爆発発生 X 座標
   * @param expY 爆発発生 Y 座標
   * @param explosionClass 爆発規模クラス
   * @param maxDistanceMeters シェイク到達最大距離（メートル）
   */
  triggerExplosionShake(expX: number, expY: number, explosionClass: ExplosionClass, maxDistanceMeters = 72): void {
    const dist = Math.hypot(expX - this.currentX, expY - this.currentY);
    const amp = computeExplosionShakeAmplitude(explosionClass, dist, maxDistanceMeters);
    this.triggerShake(amp, EXPLOSION_SPECS[explosionClass].shakeDurationSec);
  }
}
