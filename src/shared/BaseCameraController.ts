import * as THREE from 'three';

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

/** すべての追従カメラで共通の基礎ズーム倍率。 */
const GLOBAL_BASE_ZOOM = 1.7;

/** スポーン時の広域表示の高さ（カメラ〜注視点の距離 [m]） */
export const SPAWN_ZOOM_WIDE_HEIGHT = 180;
/** スポーン時に寄る段数（最後の段で通常の画角になる） */
const SPAWN_ZOOM_STEPS = 2;
/** 各段で寄る前に止まる時間 [s] */
const SPAWN_ZOOM_HOLD_SEC = 0.35;
/** 各段で寄るのに掛ける時間 [s]（目で追える速さにする） */
const SPAWN_ZOOM_MOVE_SEC = 0.9;
/** スポーン時の寄りの全体の時間 [s] */
export const SPAWN_ZOOM_DURATION_SEC = SPAWN_ZOOM_STEPS * (SPAWN_ZOOM_HOLD_SEC + SPAWN_ZOOM_MOVE_SEC);

/**
 * スポーン時の寄りの残り（1 = 広域表示、0 = 通常の画角）
 * 「止まる → 寄る」を段数だけ繰り返し、1 段ごとに等しい倍率で寄る。各段はゆっくり動き出し、ゆっくり止まる。
 * @param elapsedSec 開始からの経過時間 [s]
 * @returns 残り（0〜1）
 */
export function spawnZoomRemaining(elapsedSec: number): number {
  const stepSec = SPAWN_ZOOM_HOLD_SEC + SPAWN_ZOOM_MOVE_SEC;
  const step = Math.min(SPAWN_ZOOM_STEPS, Math.floor(elapsedSec / stepSec));
  const t = Math.max(0, Math.min(1, (elapsedSec - step * stepSec - SPAWN_ZOOM_HOLD_SEC) / SPAWN_ZOOM_MOVE_SEC));
  const eased = t * t * (3 - 2 * t);
  return Math.max(0, 1 - (step + eased) / SPAWN_ZOOM_STEPS);
}

/**
 * スポーン時の寄りで残っている横移動（1 = マップの中心、0 = 自機の真上）
 * 1 段目で移り終え、残りの段は画面の中央へまっすぐ寄る。
 * @param zoomRemaining 寄りの残り（0〜1）
 * @returns 残り（0〜1）
 */
function spawnPanRemaining(zoomRemaining: number): number {
  return Math.max(0, 1 - (1 - zoomRemaining) * SPAWN_ZOOM_STEPS);
}

/**
 * スポーン時の寄りのスピード感のぼかしの強さ（寄る速さに比例する。各段の中間が 1、止まっている間は 0）
 * @param elapsedSec 開始からの経過時間 [s]
 * @returns 強さ（0〜1）
 */
function spawnZoomBlurAt(elapsedSec: number): number {
  const inStep = elapsedSec % (SPAWN_ZOOM_HOLD_SEC + SPAWN_ZOOM_MOVE_SEC);
  const t = Math.max(0, (inStep - SPAWN_ZOOM_HOLD_SEC) / SPAWN_ZOOM_MOVE_SEC);
  return 4 * t * (1 - t);
}

/** ワールド座標の点（z は標高） */
export interface WorldPoint3 {
  x: number;
  y: number;
  z: number;
}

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
 * 速度連動ダイナミックズーム & 先読み (Look-ahead) & 汎用シェイク付き 2.5D 透視投影カメラ基盤
 */
export class BaseCameraController {
  readonly camera: THREE.PerspectiveCamera;
  private mode: CameraMode;
  protected currentX = 0;
  protected currentY = 0;
  private currentHeight = 32;
  private baseZoom = 1;
  /** 注視点の高さ（自機の標高を平滑化したもの） */
  private currentZ: number | null = null;
  /** スポーン時の寄りの経過時間 [s] と始点（していなければ null） */
  private spawnZoom: { elapsed: number; origin: WorldPoint3 } | null = null;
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
   * 追従カメラの基礎ズームを設定する。徒歩・乗車の基準距離にだけ倍率を適用するため、速度と高度による補正は同じ量を加える。
   * @param zoom 共通の基礎ズーム倍率に掛ける調整値（1 が標準）
   */
  setBaseZoom(zoom: number): void {
    this.baseZoom = zoom;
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
   * スポーン時の寄りを始める
   * 始点の広域表示から 2 段で寄り、1 段目で自機の真上へ移り、2 段目で通常の画角になる（engine_rendering_and_sprite_stacking）。
   * @param origin 始点（マップの中心）
   */
  startSpawnZoom(origin: WorldPoint3): void {
    this.spawnZoom = { elapsed: 0, origin };
    this.currentX = origin.x;
    this.currentY = origin.y;
    this.currentZ = origin.z;
    this.currentHeight = SPAWN_ZOOM_WIDE_HEIGHT;
  }

  /** @returns スポーン時の寄りの最中か */
  isSpawnZooming(): boolean {
    return this.spawnZoom !== null;
  }

  /** @returns スポーン時の寄りのスピード感のぼかしの強さ（0〜1。寄っていなければ 0） */
  getSpawnZoomBlur(): number {
    return this.spawnZoom ? spawnZoomBlurAt(this.spawnZoom.elapsed) : 0;
  }

  /**
   * スポーン時の寄りを 1 フレーム進める（注視点と高さを、その段の値にする）
   * @param target 自機を映す通常の注視点
   * @param desiredHeight 通常の画角の高さ
   * @param dt 経過時間（秒）
   * @returns 寄っていれば true（通常の追従をしない）
   */
  private advanceSpawnZoom(target: WorldPoint3, desiredHeight: number, dt: number): boolean {
    if (!this.spawnZoom) return false;
    this.spawnZoom.elapsed += dt;
    const { elapsed, origin } = this.spawnZoom;
    const remaining = spawnZoomRemaining(elapsed);
    const pan = spawnPanRemaining(remaining);
    this.currentX = target.x + (origin.x - target.x) * pan;
    this.currentY = target.y + (origin.y - target.y) * pan;
    this.currentZ = target.z + (origin.z - target.z) * pan;
    this.currentHeight = desiredHeight * (SPAWN_ZOOM_WIDE_HEIGHT / desiredHeight) ** remaining;
    if (remaining <= 0) this.spawnZoom = null;
    return true;
  }

  /**
   * 注視点と高さを、目標へ滑らかに近づける
   * @param target 自機を映す通常の注視点
   * @param desiredHeight 通常の画角の高さ
   * @param kFollow 注視点が近づく速さ
   * @param kZoom 高さが近づく速さ
   * @param dt 経過時間（秒）
   */
  private followTarget(target: WorldPoint3, desiredHeight: number, kFollow: number, kZoom: number, dt: number): void {
    const smooth = 1 - Math.exp(-kFollow * dt);
    this.currentX += (target.x - this.currentX) * smooth;
    this.currentY += (target.y - this.currentY) * smooth;
    this.currentHeight += (desiredHeight - this.currentHeight) * (1 - Math.exp(-kZoom * dt));
    // 注視点の高さは基準標高へ追従させる（初回はそのまま。坂道の上り下りで画面が揺れないよう平滑化する）
    this.currentZ = this.currentZ === null ? target.z : this.currentZ + (target.z - this.currentZ) * smooth;
  }

  /**
   * 汎用シェイク発動
   *
   * 指定された振幅と持続時間でシェイクを開始する。現在より強い揺れであれば上書きする。
   * @param amplitude シェイク振幅
   * @param durationSec 持続時間（秒）
   */
  triggerShake(amplitude: number, durationSec: number): void {
    if (amplitude <= 0.001) return;
    if (amplitude >= this.shakeAmplitude * (this.shakeTimer / Math.max(0.001, this.shakeDuration))) {
      this.shakeAmplitude = amplitude;
      this.shakeDuration = durationSec;
      this.shakeTimer = durationSec;
    }
  }

  /**
   * カメラフレーム更新
   *
   * 目標座標・速度先読み・死亡時ズーム・シェイクを滑らかに補間し Three.js カメラへ反映する。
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
    // 寄っている途中で倒れたら、寄りをやめて通常の追従へ戻す
    if (isDead) this.spawnZoom = null;
    const target = { x: desiredX, y: desiredY, z: targetZ };
    if (!this.advanceSpawnZoom(target, desiredHeight, dt)) {
      this.followTarget(target, desiredHeight, kFollow, kZoom, dt);
    }

    const { shakeOffsetX, shakeOffsetY } = this.advanceShake(dt);

    // カメラモードに応じた角度とオフセットを算出
    const { position, lookAt } = computeCameraPose(
      this.mode,
      this.currentX,
      this.currentY,
      this.currentHeight,
      this.currentZ ?? targetZ,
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
    airHeight: number,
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
    const baseHeight = inVehicle ? 36 : 20.8;
    const minH = baseHeight / (GLOBAL_BASE_ZOOM * this.baseZoom);
    const maxH = 64 + Math.max(0, minH - baseHeight);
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
