import * as THREE from 'three';
import { CameraController, type CameraMode, computeCameraPose, GAME_CAMERA_FOV_DEG } from './CameraController';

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

/** free モードでカメラを注視点の南へずらす高度比（約 33° の斜め俯瞰） */
export const PREVIEW_FREE_TILT_RATIO = 0.65;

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
  private readonly gameCtrl: CameraController;
  private readonly freeCamera: THREE.PerspectiveCamera;
  private centerX = 0;
  private centerY = 0;
  private freeHeight: number;
  private readonly minFreeHeight: number;
  private readonly maxFreeHeight: number;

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
    this.gameCtrl = new CameraController(aspect, isGameMode(mode) ? mode : 'aerial');
    this.freeCamera = new THREE.PerspectiveCamera(LEGACY_FREE_FOV_DEG, aspect, 1, FREE_FAR);
    this.freeCamera.up.set(0, 0, -1); // ゲーム本体と同じく画面上が -Y（北）
    this.applyFreeFov();
  }

  /**
   * カメラモード取得
   * @returns 現在のプレビューカメラモード
   */
  getMode(): PreviewCameraMode {
    return this.mode;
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
   * マウスドラッグ 1px あたりの移動量取得
   * @returns 1px あたりのワールド移動量（メートル）
   */
  getDragScale(): number {
    return this.getHeight() / DRAG_HEIGHT_DIVISOR;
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
      this.gameCtrl.update(this.centerX, this.centerY, vx, vy, false, dt);
      return;
    }
    const angle = freeAngleOf(this.mode);
    if (angle) {
      const { position, lookAt } = computeCameraPose(angle, this.centerX, this.centerY, this.freeHeight);
      this.freeCamera.position.set(position.x, position.y, position.z);
      this.freeCamera.lookAt(lookAt.x, lookAt.y, lookAt.z);
      return;
    }
    this.freeCamera.position.set(
      this.centerX,
      this.freeHeight,
      this.centerY + this.freeHeight * PREVIEW_FREE_TILT_RATIO,
    );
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
