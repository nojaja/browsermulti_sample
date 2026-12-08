import * as THREE from 'three';
import { EXPLOSION_SPECS, type ExplosionClass } from '../game/constants';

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

/** Googleマップ航空写真相当の見下ろしチルト角（垂直からの傾き: 15度 / 俯角 75度） */
export const CAMERA_TILT_RAD = (15 * Math.PI) / 180;

/** カメラモード: aerial = 航空写真風(15°チルト), classic = 元の角度(真上) */
export type CameraMode = 'aerial' | 'classic';

/** ゲーム本体カメラの垂直視野角（度） */
export const GAME_CAMERA_FOV_DEG = 48;

/** ゲーム本体カメラの遠クリップ距離（メートル） */
export const GAME_CAMERA_FAR = 400;

/** classic モードで注視点から南（+Y）へずらすカメラ固定オフセット（メートル） */
const CLASSIC_SOUTH_OFFSET = 1.5;

/** Three.js 空間座標（X=worldX, Y=高度, Z=worldY） */
export interface CameraVec3 {
  x: number;
  y: number;
  z: number;
}

/** カメラ位置と注視点の組 */
export interface CameraPose {
  position: CameraVec3;
  lookAt: CameraVec3;
}

/**
 * カメラモード別姿勢算出
 *
 * 注視点とカメラ〜注視点距離（高度）から、カメラモードに応じたカメラ位置と注視点を算出する。
 * ゲーム本体と実ゲームプレビューで同一の視点ロジックを単一ソースとして共有するため。
 * @param mode カメラモード
 * @param centerX 注視点ワールド X 座標
 * @param centerY 注視点ワールド Y 座標
 * @param height カメラ〜注視点距離（メートル）
 * @param baseZ 注視点の高さ（自機の標高 [m]。坂道・高台でもカメラと自機の距離を保つため）
 * @returns Three.js 空間のカメラ位置と注視点
 */
export function computeCameraPose(
  mode: CameraMode,
  centerX: number,
  centerY: number,
  height: number,
  baseZ = 0,
): CameraPose {
  const lookAt = { x: centerX, y: baseZ, z: centerY };
  if (mode === 'classic') {
    return { position: { x: centerX, y: baseZ + height, z: centerY + CLASSIC_SOUTH_OFFSET }, lookAt };
  }
  // 現在のズーム具合（カメラ〜注視点の距離 = height）を維持したままチルト角を適用
  return {
    position: {
      x: centerX,
      y: baseZ + height * Math.cos(CAMERA_TILT_RAD),
      z: centerY + height * Math.sin(CAMERA_TILT_RAD),
    },
    lookAt,
  };
}

/**
 * 速度連動ダイナミックズーム & 先読み (Look-ahead) & 爆発シェイク付き 2.5D 透視投影カメラ
 */
export class CameraController {
  readonly camera: THREE.PerspectiveCamera;
  private mode: CameraMode;
  private currentX = 0;
  private currentY = 0;
  private currentHeight = 32;
  /** 注視点の高さ（自機の標高を平滑化したもの） */
  private currentZ: number | null = null;
  private shakeAmplitude = 0;
  private shakeTimer = 0;
  private shakeDuration = 0.35;
  private shakePhase = 0;

  /**
   * カメラコントローラ初期化
   *
   * 透視投影カメラを生成し、北方向を画面上（-Y）とする座標系と初期モードを設定する。
   * 2.5D 見下ろし視点の座標規約をゲーム全体で統一するため。
   * @param aspect ビューポートのアスペクト比
   * @param mode カメラモード（aerial または classic）
   */
  constructor(aspect: number, mode: CameraMode = 'aerial') {
    this.mode = mode;
    this.camera = new THREE.PerspectiveCamera(GAME_CAMERA_FOV_DEG, aspect, 1, GAME_CAMERA_FAR);
    this.camera.up.set(0, 0, -1); // 画面上が -Y（北）
  }

  /**
   * カメラモード設定
   *
   * 見下ろしチルト角のモード（航空写真風またはクラシック真上）を切り替える。
   * プレイヤーの好みや状況に応じた視点切替を可能にするため。
   * @param mode 設定するカメラモード
   */
  setMode(mode: CameraMode): void {
    this.mode = mode;
  }

  /**
   * カメラモード取得
   *
   * 現在適用されているカメラモードを返す。
   * UI 表示や設定同期で現在の視点状態を参照するため。
   * @returns 現在のカメラモード
   */
  getMode(): CameraMode {
    return this.mode;
  }

  /**
   * ワールドHUD用ズーム補正倍率取得
   *
   * 現在のカメラ高度と基準高度（32m）の比率を返し、ズーム状態に関わらずワールド上のネームタグ・方向矢印を一定の見かけサイズに保つ。
   * @returns HUD スケール補正倍率
   */
  getHudZoomScale(): number {
    return Math.max(0.4, this.currentHeight / 32);
  }

  /**
   * ビューポートリサイズ反映
   *
   * 画面サイズ変更に合わせてカメラのアスペクト比と投影行列を更新する。
   * ウィンドウリサイズ時の画面歪みを防ぐため。
   * @param width ビューポート幅（ピクセル）
   * @param height ビューポート高さ（ピクセル）
   */
  resize(width: number, height: number): void {
    this.camera.aspect = Math.max(0.5, width / Math.max(1, height));
    this.camera.updateProjectionMatrix();
  }

  /**
   * ゲームの投影（FOV・クリップ・画面上方向）へ戻す
   * 参照モードのフリーカメラ（replay_and_free_camera_spec §4.2）が書き換えた投影を、OFF にしたときに戻すため。
   */
  restoreProjection(): void {
    this.camera.fov = GAME_CAMERA_FOV_DEG;
    this.camera.near = 1;
    this.camera.far = GAME_CAMERA_FAR;
    this.camera.up.set(0, 0, -1);
    this.camera.updateProjectionMatrix();
  }

  /**
   * カメラ位置即時スナップ
   *
   * 補間を行わず、指定ワールド座標へカメラ追従位置を即座に移動する。
   * リスポーンやマップ切替直後にカメラが遠方からパンするのを防ぐため。
   * @param x 目標ワールド X 座標
   * @param y 目標ワールド Y 座標
   */
  snapTo(x: number, y: number): void {
    this.currentX = x;
    this.currentY = y;
  }

  /**
   * 爆発シェイク発動
   *
   * 爆発座標とクラスに応じた距離減衰振幅を計算し、現在より強い揺れであればシェイクを上書き開始する。
   * 連続爆発時に弱い揺れで強い揺れが打ち消されないようにするため。
   * @param expX 爆発発生 X 座標
   * @param expY 爆発発生 Y 座標
   * @param explosionClass 爆発規模クラス
   * @param maxDistanceMeters シェイク到達最大距離（メートル）
   */
  triggerExplosionShake(expX: number, expY: number, explosionClass: ExplosionClass, maxDistanceMeters = 72): void {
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

  /**
   * カメラフレーム更新
   *
   * 目標座標・速度先読み・死亡時ズーム・爆発シェイクを滑らかに補間し Three.js カメラへ反映する。
   * 車両高速移動時の視界確保と滑らかなカメラワークを実現するため。
   * @param targetX 追従対象 X 座標
   * @param targetY 追従対象 Y 座標
   * @param vx 追従対象 X 速度
   * @param vy 追従対象 Y 速度
   * @param inVehicle 車両搭乗中フラグ
   * @param dt 経過時間（秒）
   * @param panX 手動パン X オフセット
   * @param panY 手動パン Y オフセット
   * @param isDead プレイヤー死亡状態フラグ
   * @param targetZ 追従対象の基準標高 [m]（地面標高・搭乗車両の z）
   * @param airHeight 地面からの空中高度 [m]（吹っ飛び・跳躍時）
   */
  update(
    targetX: number,
    targetY: number,
    vx: number,
    vy: number,
    inVehicle: boolean,
    dt: number,
    panX = 0,
    panY = 0,
    isDead = false,
    targetZ = 0,
    airHeight = 0,
  ): void {
    const speed = Math.hypot(vx, vy);
    const isAirborneOrMovingFast = airHeight > 0.1 || speed > 0.5;
    const { desiredX, desiredY, desiredHeight } = this.computeDesiredTarget(
      targetX,
      targetY,
      vx,
      vy,
      inVehicle,
      panX,
      panY,
      isDead,
      airHeight,
    );

    const kFollow = isDead && isAirborneOrMovingFast ? 5.5 : 8;
    const kZoom = isDead && isAirborneOrMovingFast ? 3.2 : 4;
    const smooth = 1 - Math.exp(-kFollow * dt);
    this.currentX += (desiredX - this.currentX) * smooth;
    this.currentY += (desiredY - this.currentY) * smooth;
    this.currentHeight += (desiredHeight - this.currentHeight) * (1 - Math.exp(-kZoom * dt));
    // 注視点の高さは基準標高へ追従させる（初回はそのまま。坂道の上り下りで画面が揺れないよう平滑化する）
    this.currentZ = this.currentZ === null ? targetZ : this.currentZ + (targetZ - this.currentZ) * smooth;

    const { shakeOffsetX, shakeOffsetY } = this.advanceShake(dt);

    // カメラモードに応じた角度とオフセットを算出
    const { position, lookAt } = computeCameraPose(
      this.mode,
      this.currentX,
      this.currentY,
      this.currentHeight,
      this.currentZ,
    );

    // Three.js 空間: X=worldX, Y=高度(Z), Z=worldY
    this.camera.position.set(position.x + shakeOffsetX, position.y, position.z + shakeOffsetY);
    this.camera.lookAt(lookAt.x + shakeOffsetX * 0.5, lookAt.y, lookAt.z + shakeOffsetY * 0.5);
  }

  /**
   * 現在のカメラ高度取得
   *
   * 補間中のカメラ〜注視点距離（メートル）を返す。
   * プレビュー HUD 等でゲーム本体と同一のズーム状態を表示するため。
   * @returns 現在のカメラ高度（メートル）
   */
  getHeight(): number {
    return this.currentHeight;
  }

  /**
   * 補間中の注視点 X（ワールド。割り当てなし）
   * @returns X [m]
   */
  getCenterX(): number {
    return this.currentX;
  }

  /**
   * 補間中の注視点 Y（ワールド。割り当てなし）
   * @returns Y [m]
   */
  getCenterY(): number {
    return this.currentY;
  }

  /**
   * 目標カメラ位置・高度算出
   * @param targetX 注視対象X座標
   * @param targetY 注視対象Y座標
   * @param vx 対象X速度
   * @param vy 対象Y速度
   * @param inVehicle 車両搭乗中フラグ
   * @param panX 手動パンXオフセット
   * @param panY 手動パンYオフセット
   * @param isDead 死亡状態フラグ
   * @param airHeight 地面からの空中高度 [m]
   * @returns 目標X・Y座標および高度
   * @description 死亡状態・搭乗状態・速度・空中高度に応じた先読みオフセットとズーム高度を算出する。
   */
  private computeDesiredTarget(
    targetX: number,
    targetY: number,
    vx: number,
    vy: number,
    inVehicle: boolean,
    panX: number,
    panY: number,
    isDead: boolean,
    airHeight = 0,
  ): { desiredX: number; desiredY: number; desiredHeight: number } {
    const speed = Math.hypot(vx, vy);
    const isAirborneOrMovingFast = airHeight > 0.1 || speed > 0.5;
    if (isDead && !isAirborneOrMovingFast) {
      return { desiredX: targetX, desiredY: targetY, desiredHeight: 14 };
    }
    let lookAheadFactor = inVehicle ? 0.45 : 0.15;
    if (isDead) {
      lookAheadFactor = 0.05;
    }
    const minH = inVehicle ? 36 : 20.8;
    const maxH = 64;
    const speedZoom = inVehicle ? 0.9 : 0.72;
    const heightZoom = Math.max(0, airHeight) * 0.45;
    return {
      desiredX: targetX + vx * lookAheadFactor + panX,
      desiredY: targetY + vy * lookAheadFactor + panY,
      desiredHeight: Math.min(maxH, minH + speed * speedZoom + heightZoom),
    };
  }

  /**
   * カメラシェイクオフセット更新
   * @param dt 経過時間（秒）
   * @returns X・Y方向のシェイクオフセット
   * @description 減衰タイマーに基づきカメラ振動の現在オフセットを算出する。
   */
  private advanceShake(dt: number): { shakeOffsetX: number; shakeOffsetY: number } {
    if (this.shakeTimer <= 0) {
      return { shakeOffsetX: 0, shakeOffsetY: 0 };
    }
    this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    this.shakePhase += dt * 55;
    const decay = this.shakeTimer / Math.max(0.001, this.shakeDuration);
    const curAmp = this.shakeAmplitude * decay;
    return {
      shakeOffsetX: Math.sin(this.shakePhase * 1.7) * curAmp,
      shakeOffsetY: Math.cos(this.shakePhase * 2.3) * curAmp,
    };
  }
}
