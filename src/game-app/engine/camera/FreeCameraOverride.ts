import type * as THREE from 'three';
import { PreviewCameraRig } from '../../../shared/PreviewCameraRig';

/** 左ドラッグ 1px あたりの方位角変化量（0.3°/px。エディタ 3D 簡易プレビューと同じ） */
export const FREE_CAMERA_YAW_RAD_PER_PX = (0.3 * Math.PI) / 180;
/** 左ドラッグ 1px あたりの俯角変化量（0.25°/px。エディタ 3D 簡易プレビューと同じ） */
export const FREE_CAMERA_TILT_RAD_PER_PX = (0.25 * Math.PI) / 180;

/** 移動キー（キーコード → 画面上の方向 [右, 下]） */
const MOVE_KEYS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};

/** ドラッグの種類 */
type DragKind = 'orbit' | 'pan';

/**
 * 参照モードのフリーカメラ（replay_and_free_camera_spec §4.2）
 *
 * マップエディタ・実ゲームプレビューと同じ PreviewCameraRig の「自由俯瞰・従来（free）」を、
 * ゲームのカメラへ写して描画する。観戦・リプレイで試合全体を自由な視点から見るため。
 */
export class FreeCameraOverride {
  private readonly rig = new PreviewCameraRig(1, 'free');
  private active = false;
  private readonly pressed = new Set<string>();
  private drag: { kind: DragKind; x: number; y: number } | null = null;

  /**
   * ON か
   * @returns ON なら true
   */
  isActive(): boolean {
    return this.active;
  }

  /**
   * ON / OFF の切替（ON にした時点の注視点から、北が上・斜め約 33° で始める）
   * @param centerX 現在のゲームカメラの注視点 X
   * @param centerY 現在のゲームカメラの注視点 Y
   * @returns 切替後に ON なら true
   */
  toggle(centerX: number, centerY: number): boolean {
    this.active = !this.active;
    this.pressed.clear();
    this.drag = null;
    if (this.active) {
      this.rig.setMode('free');
      this.rig.resetFreeOrbit();
      this.rig.focusOn(centerX, centerY);
    }
    return this.active;
  }

  /**
   * OFF にして操作状態を捨てる（試合の終了・画面遷移時）
   */
  reset(): void {
    this.active = false;
    this.pressed.clear();
    this.drag = null;
  }

  /**
   * キー入力（ON の間だけ移動キーを消費する）
   * @param code KeyboardEvent.code
   * @param down 押下なら true
   * @returns 消費したら true
   */
  handleKey(code: string, down: boolean): boolean {
    if (!(code in MOVE_KEYS)) return false;
    if (down && this.active) this.pressed.add(code);
    else this.pressed.delete(code);
    return this.active;
  }

  /**
   * ホイールで高度を変える
   * @param deltaY ホイール量（正で高く）
   */
  handleWheel(deltaY: number): void {
    if (this.active) this.rig.zoom(deltaY);
  }

  /**
   * ドラッグ開始（左: 回転、右: 平行移動）
   * @param button マウスボタン（0=左, 2=右）
   * @param x クライアント X
   * @param y クライアント Y
   */
  pointerDown(button: number, x: number, y: number): void {
    if (!this.active) return;
    this.drag = { kind: button === 0 ? 'orbit' : 'pan', x, y };
  }

  /**
   * ドラッグ中の移動
   * @param x クライアント X
   * @param y クライアント Y
   */
  pointerMove(x: number, y: number): void {
    if (!this.active || !this.drag) return;
    const dx = x - this.drag.x;
    const dy = y - this.drag.y;
    this.drag.x = x;
    this.drag.y = y;
    if (this.drag.kind === 'orbit') {
      this.rig.orbitFree(dx * FREE_CAMERA_YAW_RAD_PER_PX, -dy * FREE_CAMERA_TILT_RAD_PER_PX);
      return;
    }
    const d = this.rig.getDragDeltaWorld(dx, dy);
    const c = this.rig.getCenter();
    this.rig.setCenter(c.x + d.dx, c.y + d.dy);
  }

  /**
   * ドラッグ終了
   */
  pointerUp(): void {
    this.drag = null;
  }

  /**
   * フレーム更新（押下中の移動キーを、カメラの向きに合わせたワールド方向へ直して注視点を動かす）
   * @param dt 経過時間 [秒]
   */
  update(dt: number): void {
    let sx = 0;
    let sy = 0;
    for (const code of this.pressed) {
      const [kx, ky] = MOVE_KEYS[code];
      sx += kx;
      sy += ky;
    }
    const len = Math.hypot(sx, sy);
    if (len > 1) {
      sx /= len;
      sy /= len;
    }
    const { yawRad } = this.rig.getFreeOrbit();
    const cos = Math.cos(yawRad);
    const sin = Math.sin(yawRad);
    this.rig.update(dt, sx * cos + sy * sin, -sx * sin + sy * cos);
  }

  /**
   * ゲームのカメラへ位置・向き・FOV・クリップを写す（アスペクト比はゲームのカメラのものを保つ）
   * @param camera ゲームのカメラ
   */
  applyTo(camera: THREE.PerspectiveCamera): void {
    const src = this.rig.getCamera();
    camera.position.copy(src.position);
    camera.quaternion.copy(src.quaternion);
    camera.up.copy(src.up);
    camera.fov = src.fov;
    camera.near = src.near;
    camera.far = src.far;
    camera.updateProjectionMatrix();
  }

  /**
   * 注視点
   * @returns ワールド座標
   */
  getCenter(): { x: number; y: number } {
    return this.rig.getCenter();
  }

  /**
   * 高度（カメラ〜注視点の距離）
   * @returns メートル
   */
  getHeight(): number {
    return this.rig.getHeight();
  }

  /**
   * 方位角・俯角
   * @returns ラジアン
   */
  getOrbit(): { yawRad: number; tiltRad: number } {
    return this.rig.getFreeOrbit();
  }
}
