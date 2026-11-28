import * as THREE from 'three';
import { EXPLOSION_SPECS, ExplosionClass } from '../game/constants';

/**
 * 仕様 1.3節: 距離減衰カメラシェイク振幅算出
 * A = A_class * max(0, 1 - d / d_max)^2
 */
export function computeExplosionShakeAmplitude(
  explosionClass: ExplosionClass,
  distanceMeters: number,
  maxDistanceMeters = 72
): number {
  const baseAmp = EXPLOSION_SPECS[explosionClass].shakeAmplitude;
  const falloff = Math.max(0, 1 - distanceMeters / Math.max(0.001, maxDistanceMeters));
  return baseAmp * falloff * falloff;
}

/** Googleマップ航空写真相当の見下ろしチルト角（垂直からの傾き: 15度 / 俯角 75度） */
export const CAMERA_TILT_RAD = (15 * Math.PI) / 180;

/** カメラモード: aerial = 航空写真風(15°チルト), classic = 元の角度(真上) */
export type CameraMode = 'aerial' | 'classic';

/**
 * 速度連動ダイナミックズーム & 先読み (Look-ahead) & 爆発シェイク付き 2.5D 透視投影カメラ
 */
export class CameraController {
  readonly camera: THREE.PerspectiveCamera;
  private mode: CameraMode;
  private currentX = 0;
  private currentY = 0;
  private currentHeight = 32;
  private shakeAmplitude = 0;
  private shakeTimer = 0;
  private shakeDuration = 0.35;
  private shakePhase = 0;

  constructor(aspect: number, mode: CameraMode = 'aerial') {
    this.mode = mode;
    this.camera = new THREE.PerspectiveCamera(48, aspect, 1, 400);
    this.camera.up.set(0, 0, -1); // 画面上が -Y（北）
  }

  setMode(mode: CameraMode): void {
    this.mode = mode;
  }

  getMode(): CameraMode {
    return this.mode;
  }

  resize(width: number, height: number): void {
    this.camera.aspect = Math.max(0.5, width / Math.max(1, height));
    this.camera.updateProjectionMatrix();
  }

  snapTo(x: number, y: number): void {
    this.currentX = x;
    this.currentY = y;
  }

  triggerExplosionShake(
    expX: number,
    expY: number,
    explosionClass: ExplosionClass,
    maxDistanceMeters = 72
  ): void {
    const dist = Math.hypot(expX - this.currentX, expY - this.currentY);
    const amp = computeExplosionShakeAmplitude(explosionClass, dist, maxDistanceMeters);
    if (amp <= 0.001) return;
    const dur = EXPLOSION_SPECS[explosionClass].shakeDurationSec;
    if (amp >= this.shakeAmplitude * (this.shakeTimer / Math.max(0.001, this.shakeDuration))) {
      this.shakeAmplitude = amp;
      this.shakeDuration = dur;
      this.shakeTimer = dur;
    }
  }

  update(
    targetX: number,
    targetY: number,
    vx: number,
    vy: number,
    inVehicle: boolean,
    dt: number,
    panX = 0,
    panY = 0,
    isDead = false
  ): void {
    const speed = Math.hypot(vx, vy);
    const lookAheadFactor = isDead ? 0 : inVehicle ? 0.45 : 0.15;
    const desiredX = targetX + vx * lookAheadFactor + (isDead ? 0 : panX);
    const desiredY = targetY + vy * lookAheadFactor + (isDead ? 0 : panY);

    const minH = isDead ? 14 : inVehicle ? 36 : 26;
    const maxH = 64;
    const desiredHeight = isDead ? 14 : Math.min(maxH, minH + speed * 0.9);

    const smooth = 1 - Math.exp(-8 * dt);
    this.currentX += (desiredX - this.currentX) * smooth;
    this.currentY += (desiredY - this.currentY) * smooth;
    this.currentHeight += (desiredHeight - this.currentHeight) * (1 - Math.exp(-4 * dt));

    let shakeOffsetX = 0;
    let shakeOffsetY = 0;
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      this.shakePhase += dt * 55;
      const decay = this.shakeTimer / Math.max(0.001, this.shakeDuration);
      const curAmp = this.shakeAmplitude * decay;
      shakeOffsetX = Math.sin(this.shakePhase * 1.7) * curAmp;
      shakeOffsetY = Math.cos(this.shakePhase * 2.3) * curAmp;
    }

    // カメラモードに応じた角度とオフセットを算出
    let camY: number;
    let camZOffset: number;
    if (this.mode === 'classic') {
      camY = this.currentHeight;
      camZOffset = 1.5;
    } else {
      // 現在のズーム具合（カメラ〜注視点の距離 = currentHeight）を維持したままチルト角を適用
      camY = this.currentHeight * Math.cos(CAMERA_TILT_RAD);
      camZOffset = this.currentHeight * Math.sin(CAMERA_TILT_RAD);
    }

    // Three.js 空間: X=worldX, Y=高度(Z), Z=worldY
    this.camera.position.set(
      this.currentX + shakeOffsetX,
      camY,
      this.currentY + camZOffset + shakeOffsetY
    );
    this.camera.lookAt(this.currentX + shakeOffsetX * 0.5, 0, this.currentY + shakeOffsetY * 0.5);
  }
}
