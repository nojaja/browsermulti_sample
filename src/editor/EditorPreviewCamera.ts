import * as THREE from 'three';
import { type PreviewCameraMode, PreviewCameraRig } from '../shared/PreviewCameraRig';

/** エディタ 3D 簡易プレビューの自由俯瞰初期高度（メートル） */
const EDITOR_FREE_HEIGHT = 260;
/** エディタ 3D 簡易プレビューの自由俯瞰最小高度（メートル） */
const EDITOR_MIN_FREE_HEIGHT = 60;
/** エディタ 3D 簡易プレビューの自由俯瞰最大高度（メートル） */
const EDITOR_MAX_FREE_HEIGHT = 800;
/** 右ドラッグ 1px あたりの方位角変化量（0.3°/px） */
export const EDITOR_ORBIT_YAW_RAD_PER_PX = (0.3 * Math.PI) / 180;
/** 右ドラッグ 1px あたりの俯角変化量（0.25°/px） */
export const EDITOR_ORBIT_TILT_RAD_PER_PX = (0.25 * Math.PI) / 180;

const raycasterBuf = new THREE.Raycaster();
const ndcBuf = new THREE.Vector2();

/**
 * エディタ 3D 簡易プレビュー用カメラリグ生成
 *
 * 実ゲームプレビューと共通の PreviewCameraRig を、従来の簡易プレビューの高度設定（初期 260m・60〜800m）で生成する。
 * 実ゲームプレビューと同じカメラモード切替をエディタ内でも提供するため。
 * @param aspect ビューポートのアスペクト比
 * @param mode 初期カメラモード
 * @returns カメラリグ
 */
/**
 * エディタ 3D 簡易プレビュー用のカメラリグを生成する
 * @param aspect 画面アスペクト比
 * @param mode カメラモード
 * @param freeHeight 初期高度 [m]（省略時は既定高度）
 * @returns PreviewCameraRig
 */
export function createEditorPreviewCameraRig(
  aspect: number,
  mode: PreviewCameraMode = 'free',
  freeHeight = EDITOR_FREE_HEIGHT,
): PreviewCameraRig {
  return new PreviewCameraRig(aspect, mode, {
    freeHeight,
    minFreeHeight: EDITOR_MIN_FREE_HEIGHT,
    maxFreeHeight: EDITOR_MAX_FREE_HEIGHT,
  });
}

/**
 * エディタ 3D 簡易プレビューのマウスボタンとカメラモードからドラッグ種別を判定する
 * @param button マウスボタン番号（0=左, 2=右）
 * @param mode 現在のプレビューカメラモード
 * @returns 'orbit'（回転・チルト）または 'pan'（平行移動）
 */
export function resolveEditor3dDragMode(button: number, mode: PreviewCameraMode): 'orbit' | 'pan' {
  return button === 0 && mode === 'free' ? 'orbit' : 'pan';
}

/**
 * エディタ 3D 簡易プレビューのマウスドラッグ量から方位角・俯角の変化量を算出する
 * 上半分と下半分で水平ドラッグの回転方向符号を反転し、マウス移動方向と直感的に一致させる。
 * @param dxPx 水平ドラッグ量（px）
 * @param dyPx 垂直ドラッグ量（px）
 * @param pointerClientY ポインタのクライアント Y 座標
 * @param viewportTop ビューポート上端 Y 座標
 * @param viewportHeight ビューポート高さ（px）
 * @returns 方位角・俯角の変化量（ラジアン）
 */
export function computeEditorOrbitDelta(
  dxPx: number,
  dyPx: number,
  pointerClientY: number,
  viewportTop: number,
  viewportHeight: number,
): { deltaYawRad: number; deltaTiltRad: number } {
  const isTopHalf = pointerClientY < viewportTop + viewportHeight * 0.5;
  const yawSign = isTopHalf ? 1 : -1;
  return {
    deltaYawRad: dxPx * EDITOR_ORBIT_YAW_RAD_PER_PX * yawSign,
    deltaTiltRad: -dyPx * EDITOR_ORBIT_TILT_RAD_PER_PX,
  };
}

/**
 * エディタ 3D 簡易プレビューのカメラ姿勢即時反映
 *
 * 2D 編集と共有するエディタの注視点とビューポートサイズをリグへ反映し、補間を即時収束させたカメラを返す。
 * エディタは常時描画ループを持たずオンデマンド描画のため。
 * @param rig エディタ用カメラリグ
 * @param camX 注視点ワールド X 座標
 * @param camY 注視点ワールド Y 座標
 * @param width ビューポート幅（ピクセル）
 * @param height ビューポート高さ（ピクセル）
 * @returns 描画に使用するカメラ
 */
export function renderEditorPreviewCamera(
  rig: PreviewCameraRig,
  camX: number,
  camY: number,
  width: number,
  height: number,
): THREE.PerspectiveCamera {
  rig.resize(width, height);
  rig.focusOn(camX, camY);
  rig.settle();
  return rig.getCamera();
}

/**
 * 処理名: 3D プレビュー画面座標から地上ワールド座標への変換
 *
 * 処理概要:
 * ビューポート上のマウス座標からカメラレイを飛ばし、地形表面（指定なし時は y=0）との交点を算出する。
 *
 * 実装理由:
 * エディタの 3D 簡易プレビューでも画面左下の xy 座標表示をマウス位置に合わせてリアルタイム更新するため。
 * @param camera 使用中の Three.js カメラ
 * @param clientX マウスクライアント X 座標
 * @param clientY マウスクライアント Y 座標
 * @param rect ビューポート矩形
 * @param rect.left 左端ピクセル
 * @param rect.top 上端ピクセル
 * @param rect.width 幅ピクセル
 * @param rect.height 高さピクセル
 * @param heightAt ワールド (x, y) の地形高さ取得関数（任意）
 * @returns 地上ワールド座標 (x, y)。空を指す等交差しない場合は null
 */
export function pickPreviewGroundPoint(
  camera: THREE.Camera,
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  heightAt?: (wx: number, wy: number) => number,
): { x: number; y: number } | null {
  if (rect.width <= 0 || rect.height <= 0) return null;
  ndcBuf.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
  raycasterBuf.setFromCamera(ndcBuf, camera);
  const { origin, direction } = raycasterBuf.ray;
  if (direction.y >= -1e-4) return null;
  let targetY = 0;
  let wx = 0;
  let wy = 0;
  const iterations = heightAt ? 3 : 1;
  for (let i = 0; i < iterations; i++) {
    const t = (targetY - origin.y) / direction.y;
    if (t <= 0) return null;
    wx = origin.x + direction.x * t;
    wy = origin.z + direction.z * t;
    if (heightAt) targetY = heightAt(wx, wy);
  }
  return { x: wx, y: wy };
}
