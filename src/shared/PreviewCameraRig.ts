import * as THREE from 'three';
import { BaseCameraController, type CameraMode, computeCameraPose, GAME_CAMERA_FOV_DEG } from './BaseCameraController';

/**
 * プレビューのカメラモード
 * - classic / aerial: ゲーム本体の CameraController をそのまま使用（角度・FOV・高度・速度連動ズームとも本体と同一）
 * - free-classic / free-aerial: ゲーム本体の「標準」「航空写真」と同じカメラ角度・FOV で高度のみ自由にズームできる自由俯瞰
 * - free: 従来のプレビュー独自の斜め約 33° 自由俯瞰（FOV 45°）
 */
export type PreviewCameraMode = CameraMode | 'free-classic' | 'free-aerial' | 'free';

/** プレビュー用カメラモード選択肢（表示順） */
export const PREVIEW_CAMERA_MODE_OPTIONS: ReadonlyArray<{ value: PreviewCameraMode; label: string }> = [
  { value: 'classic', label: '標準（ゲーム本体・真上）' },
  { value: 'aerial', label: '航空写真（ゲーム本体・斜め15°）' },
  { value: 'free-classic', label: '自由俯瞰・標準角度（真上・ズーム可）' },
  { value: 'free-aerial', label: '自由俯瞰・航空写真角度（斜め15°・ズーム可）' },
  { value: 'free', label: '自由俯瞰・従来（斜め約33°・ズーム可）' },
];

/**
 * 追跡カメラの状態（ゲーム準拠モードのズーム）
 * - walk: 徒歩（停止）。ゲーム本体と同じ徒歩の基準距離
 * - vehicle: 乗車（停止）。ゲーム本体と同じ乗車の基準距離
 * - vmax: 乗車して全車種の最高速度で北へ走っている状態。速度連動ズームで 64m、進行方向へ先読み
 */
export type PreviewCameraPose = 'walk' | 'vehicle' | 'vmax';

/** 追跡カメラの状態の選択肢（表示順） */
export const PREVIEW_CAMERA_POSE_OPTIONS: ReadonlyArray<{ value: PreviewCameraPose; label: string }> = [
  { value: 'walk', label: '徒歩' },
  { value: 'vehicle', label: '乗車' },
  { value: 'vmax', label: '乗車・最高速' },
];

/** 全車種の最高速度の最大値 [m/s]（vmax の既定速度） */
export const PREVIEW_VEHICLE_TOP_SPEED = 50;

/**
 * 追跡カメラの状態の解析（不正値・未指定は徒歩）
 * @param value 解析対象の文字列
 * @returns 追跡カメラの状態
 */
export function parsePreviewCameraPose(value: string | null | undefined): PreviewCameraPose {
  return PREVIEW_CAMERA_POSE_OPTIONS.some((o) => o.value === value) ? (value as PreviewCameraPose) : 'walk';
}

/** free モードでカメラを注視点の南へずらす高度比（約 33° の斜め俯瞰） */
export const PREVIEW_FREE_TILT_RATIO = 0.65;

/** free モードの最大チルト角（度） */
const FREE_MAX_TILT_RAD = (75 * Math.PI) / 180;
/** free（従来）モードの垂直視野角（度） */
const LEGACY_FREE_FOV_DEG = 45;
/** 自由俯瞰系モードの遠クリップ距離（メートル） */
const FREE_FAR = 3000;
/** 自由俯瞰系モードの既定の初期高度（メートル） */
const FREE_DEFAULT_HEIGHT = 160;
/** 自由俯瞰系モードの既定の最小高度（メートル） */
const FREE_MIN_HEIGHT = 40;
/** 自由俯瞰系モードの既定の最大高度（メートル） */
const FREE_MAX_HEIGHT = 800;
/** 自由俯瞰系モードのキーボード移動速度（メートル/秒） */
const FREE_MOVE_SPEED = 240;
/** ゲーム準拠モードのキーボード移動速度（メートル/秒）。ゲーム同様の速度連動ズームが効く */
const GAME_MODE_MOVE_SPEED = 30;
/** マウスドラッグ 1px あたりの移動量を求める高度除数 */
const DRAG_HEIGHT_DIVISOR = 400;
/** settle() で補間を収束させるための十分に大きな経過時間（秒） */
const SETTLE_DT = 10;

/** 自由俯瞰の高度設定オプション */
export interface PreviewCameraRigOptions {
  /** 初期高度（メートル） */
  freeHeight?: number;
  /** ホイールズームの最小高度（メートル） */
  minFreeHeight?: number;
  /** ホイールズームの最大高度（メートル） */
  maxFreeHeight?: number;
  /** ゲーム準拠モードの追跡カメラの状態（既定は徒歩） */
  pose?: PreviewCameraPose;
  /** 乗車・最高速ポーズ時の車両最高速度 [m/s]（未指定時は PREVIEW_VEHICLE_TOP_SPEED） */
  vehicleTopSpeed?: number;
}

/**
 * プレビューカメラモード文字列の解析
 *
 * URL パラメータ等から受け取った値を検証し、不正値・未指定は従来互換の free へフォールバックする。
 * @param value 解析対象の文字列
 * @returns 有効なプレビューカメラモード
 */
export function parsePreviewCameraMode(value: string | null | undefined): PreviewCameraMode {
  return PREVIEW_CAMERA_MODE_OPTIONS.some((o) => o.value === value) ? (value as PreviewCameraMode) : 'free';
}

/**
 * ゲーム準拠モード判定
 * @param mode 判定対象モード
 * @returns ゲーム本体の CameraController を使うモードなら true
 */
function isGameMode(mode: PreviewCameraMode): mode is CameraMode {
  return mode === 'classic' || mode === 'aerial';
}

/**
 * 自由俯瞰モードが借用するゲーム本体のカメラ角度
 * @param mode 自由俯瞰系モード
 * @returns 借用するゲームカメラモード（従来 free は null）
 */
function freeAngleOf(mode: PreviewCameraMode): CameraMode | null {
  if (mode === 'free-classic') return 'classic';
  if (mode === 'free-aerial') return 'aerial';
  return null;
}

/**
 * プレビュー用カメラリグ（実ゲームプレビュー・エディタ 3D 簡易プレビュー共用）
 *
 * ゲーム本体と同一ロジックの「標準」「航空写真」と、高度を自由に変えられる自由俯瞰 3 種を切り替えて提供する。
 * エディタで編集したマップを実プレイ時と同じ見え方・同じ角度の広域視点で確認できるようにするため。
 */
export class PreviewCameraRig {
  private mode: PreviewCameraMode;
  private readonly gameCtrl: BaseCameraController;
  private readonly freeCamera: THREE.PerspectiveCamera;
  private centerX = 0;
  private centerY = 0;
  private freeHeight: number;
  private freeYawRad = 0;
  private freeTiltRad = Math.atan(PREVIEW_FREE_TILT_RATIO);
  private readonly minFreeHeight: number;
  private readonly maxFreeHeight: number;
  private readonly pose: PreviewCameraPose;
  private readonly vehicleTopSpeed: number;

  /**
   * カメラリグ初期化
   * @param aspect ビューポートのアスペクト比
   * @param mode 初期カメラモード
   * @param options 自由俯瞰の高度設定
   */
  constructor(aspect: number, mode: PreviewCameraMode = 'free', options: PreviewCameraRigOptions = {}) {
    this.mode = mode;
    this.freeHeight = options.freeHeight ?? FREE_DEFAULT_HEIGHT;
    this.minFreeHeight = options.minFreeHeight ?? FREE_MIN_HEIGHT;
    this.maxFreeHeight = options.maxFreeHeight ?? FREE_MAX_HEIGHT;
    this.pose = options.pose ?? 'walk';
    this.vehicleTopSpeed = options.vehicleTopSpeed ?? PREVIEW_VEHICLE_TOP_SPEED;
    this.gameCtrl = new BaseCameraController(aspect, isGameMode(mode) ? mode : 'aerial');
    this.freeCamera = new THREE.PerspectiveCamera(LEGACY_FREE_FOV_DEG, aspect, 1, FREE_FAR);
    this.freeCamera.up.set(0, 0, -1); // ゲーム本体と同じく画面上が -Y（北）
    this.applyFreeFov();
  }

  /**
   * 追跡カメラの状態取得
   * @returns 追跡カメラの状態
   */
  getPose(): PreviewCameraPose {
    return this.pose;
  }

  /**
   * カメラモード取得
   * @returns 現在のプレビューカメラモード
   */
  getMode(): PreviewCameraMode {
    return this.mode;
  }

  /**
   * 自由俯瞰系のモードか（自機を追わないため、X-Ray を使わない）
   * @returns 自由俯瞰系なら true
   */
  isFreeView(): boolean {
    return !isGameMode(this.mode);
  }

  /**
   * カメラモード切替
   *
   * 注視点を維持したままモードを切り替え、ゲーム準拠モードでは補間による遠方からのパンを防ぐため即時スナップする。
   * 自由俯瞰系モード間の切替では高度を維持する。
   * @param mode 切替先モード
   */
  setMode(mode: PreviewCameraMode): void {
    this.mode = mode;
    if (isGameMode(mode)) {
      this.gameCtrl.setMode(mode);
      this.gameCtrl.snapTo(this.centerX, this.centerY);
    } else {
      this.applyFreeFov();
    }
  }

  /**
   * 描画に使用するアクティブカメラ取得
   * @returns 現在のモードで使用する Three.js カメラ
   */
  getCamera(): THREE.PerspectiveCamera {
    return isGameMode(this.mode) ? this.gameCtrl.camera : this.freeCamera;
  }

  /**
   * 注視点取得
   * @returns 注視点ワールド座標
   */
  getCenter(): { x: number; y: number } {
    return { x: this.centerX, y: this.centerY };
  }

  /**
   * 注視点設定（ドラッグ移動用）
   *
   * ゲーム準拠モードではゲーム本体同様に補間追従させる。
   * @param x 注視点ワールド X 座標
   * @param y 注視点ワールド Y 座標
   */
  setCenter(x: number, y: number): void {
    this.centerX = x;
    this.centerY = y;
  }

  /**
   * 注視点への即時移動
   *
   * エディタからの注目チャンク同期時に、補間なしで対象座標へ視点を移す。
   * @param x 注視点ワールド X 座標
   * @param y 注視点ワールド Y 座標
   */
  focusOn(x: number, y: number): void {
    this.setCenter(x, y);
    this.gameCtrl.snapTo(x, y);
  }

  /**
   * 現在のカメラ高度取得
   * @returns カメラ〜注視点距離（メートル）
   */
  getHeight(): number {
    return isGameMode(this.mode) ? this.gameCtrl.getHeight() : this.freeHeight;
  }

  /**
   * 自由俯瞰（free モード）の方位角・俯角を相対変更する
   * @param deltaYawRad 方位角の変化量（ラジアン、制限なし）
   * @param deltaTiltRad 俯角の変化量（ラジアン、0〜75°へクランプ）
   */
  orbitFree(deltaYawRad: number, deltaTiltRad: number): void {
    if (this.mode !== 'free') return;
    this.freeYawRad += deltaYawRad;
    this.freeTiltRad = Math.max(0, Math.min(FREE_MAX_TILT_RAD, this.freeTiltRad + deltaTiltRad));
  }

  /**
   * 自由俯瞰（free モード）の方位角・俯角をホームポジション（他のカメラモードと同じ北上・初期斜め33°）へ戻す
   */
  resetFreeOrbit(): void {
    this.freeYawRad = 0;
    this.freeTiltRad = Math.atan(PREVIEW_FREE_TILT_RATIO);
  }

  /**
   * 自由俯瞰（free モード）の方位角・俯角を直接設定する
   * @param yawRad 方位角（ラジアン）
   * @param tiltRad 俯角（ラジアン、0〜75°へクランプ）
   */
  setFreeOrbit(yawRad: number, tiltRad: number): void {
    this.freeYawRad = yawRad;
    this.freeTiltRad = Math.max(0, Math.min(FREE_MAX_TILT_RAD, tiltRad));
  }

  /**
   * 自由俯瞰（free モード）の現在の方位角・俯角を取得する
   * @returns 方位角と俯角（ラジアン）
   */
  getFreeOrbit(): { yawRad: number; tiltRad: number } {
    return { yawRad: this.freeYawRad, tiltRad: this.freeTiltRad };
  }

  /**
   * 自由俯瞰系モードの高度を直接設定する（最小〜最大高度へクランプ）
   * @param height 高度（メートル）
   */
  setFreeHeight(height: number): void {
    if (!Number.isFinite(height)) return;
    this.freeHeight = Math.max(this.minFreeHeight, Math.min(this.maxFreeHeight, height));
  }

  /**
   * マウスドラッグ 1px あたりの移動量取得
   * @returns 1px あたりのワールド移動量（メートル）
   */
  getDragScale(): number {
    return this.getHeight() / DRAG_HEIGHT_DIVISOR;
  }

  /**
   * 画面ドラッグ量（px）を現在のカメラ回転に応じたワールド注視点移動量（m）へ変換する
   * @param dxPx 画面 X ドラッグ量（右が正）
   * @param dyPx 画面 Y ドラッグ量（下が正）
   * @returns 注視点のワールド座標増分
   */
  getDragDeltaWorld(dxPx: number, dyPx: number): { dx: number; dy: number } {
    const scale = this.getDragScale();
    const yaw = this.mode === 'free' ? this.freeYawRad : 0;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    return {
      dx: (-dxPx * cosY - dyPx * sinY) * scale,
      dy: (dxPx * sinY - dyPx * cosY) * scale,
    };
  }

  /**
   * ホイールズーム
   *
   * 自由俯瞰系モードのみ高度を変更する。ゲーム準拠モードはゲーム本体の速度連動ズームに従うため無視する。
   * @param deltaY ホイール移動量（正で縮小＝高度上昇）
   */
  zoom(deltaY: number): void {
    if (isGameMode(this.mode) || deltaY === 0) return;
    const next = this.freeHeight * (deltaY > 0 ? 1.12 : 0.89);
    this.freeHeight = Math.max(this.minFreeHeight, Math.min(this.maxFreeHeight, next));
  }

  /**
   * ビューポートリサイズ反映
   * @param width ビューポート幅（ピクセル）
   * @param height ビューポート高さ（ピクセル）
   */
  resize(width: number, height: number): void {
    this.gameCtrl.resize(width, height);
    this.freeCamera.aspect = this.gameCtrl.camera.aspect;
    this.freeCamera.updateProjectionMatrix();
  }

  /**
   * フレーム更新
   *
   * キーボード方向入力で注視点を移動し、アクティブカメラの姿勢を更新する。
   * ゲーム準拠モードでは移動速度を CameraController へ渡し、先読み・速度連動ズームもゲーム本体と同一に再現する。
   * @param dt 経過時間（秒）
   * @param moveX 東西方向入力（-1〜1）
   * @param moveY 南北方向入力（-1〜1、負で北）
   */
  update(dt: number, moveX: number, moveY: number): void {
    const speed = isGameMode(this.mode) ? GAME_MODE_MOVE_SPEED : FREE_MOVE_SPEED;
    const vx = moveX * speed;
    const vy = moveY * speed;
    this.centerX += vx * dt;
    this.centerY += vy * dt;

    if (isGameMode(this.mode)) {
      // 最高速は注視点（自機）を動かさずに、北へ最高速度で走っている速度だけをカメラへ渡す
      const still = vx === 0 && vy === 0 && this.pose === 'vmax';
      this.gameCtrl.update(
        this.centerX,
        this.centerY,
        vx,
        still ? -this.vehicleTopSpeed : vy,
        this.pose !== 'walk',
        dt,
      );
      return;
    }
    const angle = freeAngleOf(this.mode);
    if (angle) {
      const { position, lookAt } = computeCameraPose(angle, this.centerX, this.centerY, this.freeHeight);
      this.freeCamera.up.set(0, 0, -1);
      this.freeCamera.position.set(position.x, position.y, position.z);
      this.freeCamera.lookAt(lookAt.x, lookAt.y, lookAt.z);
      return;
    }
    const camY = this.freeHeight * Math.cos(this.freeTiltRad);
    const horiz = this.freeHeight * Math.sin(this.freeTiltRad);
    const sinY = Math.sin(this.freeYawRad);
    const cosY = Math.cos(this.freeYawRad);
    this.freeCamera.up.set(-sinY, 0, -cosY);
    this.freeCamera.position.set(this.centerX + sinY * horiz, camY, this.centerY + cosY * horiz);
    this.freeCamera.lookAt(this.centerX, 0, this.centerY);
  }

  /**
   * 補間の即時収束
   *
   * 静止状態で十分な経過時間を与えて更新し、ゲーム準拠モードの追従・ズーム補間を目標値へ収束させる。
   * 常時描画ループを持たないエディタ 3D 簡易プレビューのオンデマンド描画で使うため。
   */
  settle(): void {
    this.update(SETTLE_DT, 0, 0);
  }

  /**
   * 自由俯瞰カメラの視野角適用
   *
   * 角度借用モードはゲーム本体と同じ FOV、従来 free は 45° を用いる。
   */
  private applyFreeFov(): void {
    this.freeCamera.fov = freeAngleOf(this.mode) ? GAME_CAMERA_FOV_DEG : LEGACY_FREE_FOV_DEG;
    this.freeCamera.updateProjectionMatrix();
  }
}
