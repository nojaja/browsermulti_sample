import * as THREE from 'three';

const aimRay = new THREE.Raycaster();
const aimNdc = new THREE.Vector2();
const aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const aimHit = new THREE.Vector3();

/**
 * ポインターのクライアント座標を描画キャンバス基準の正規化デバイス座標 (-1..1) へ変換する
 * スマホ縦画面で `#app` が時計回り 90 度回転している場合は、論理画面の縦横軸へ合わせて変換する。
 * @param clientX ポインターのクライアント X 座標
 * @param clientY ポインターのクライアント Y 座標
 * @param rect キャンバスの getBoundingClientRect() 矩形
 * @param rect.left 左端 X 座標
 * @param rect.top 上端 Y 座標
 * @param rect.width 幅
 * @param rect.height 高さ
 * @param isPortraitRotated 縦向き自動90度回転中なら true
 * @returns 正規化デバイス座標（矩形サイズ不正時は null）
 */
export function computePointerNdc(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  isPortraitRotated: boolean,
): { x: number; y: number } | null {
  if (rect.width <= 0 || rect.height <= 0) return null;
  const nx = (clientX - rect.left) / rect.width;
  const ny = (clientY - rect.top) / rect.height;
  if (isPortraitRotated) {
    return { x: ny * 2 - 1, y: nx * 2 - 1 };
  }
  return { x: nx * 2 - 1, y: 1 - ny * 2 };
}

/**
 * マウス照準角（カジュアル操作。shadow_sfx_and_casual_controls_spec §3.2）
 * カメラからカーソルへのレイと、自機の高さの水平面との交点の方向をワールド角（atan2(dy, dx)）で返す。
 * @param camera 描画カメラ（ワールド行列更新済み）
 * @param ndcX カーソルの正規化デバイス座標 X（-1..1、右が +）
 * @param ndcY カーソルの正規化デバイス座標 Y（-1..1、上が +）
 * @param playerX 自機のワールド X
 * @param playerY 自機のワールド Y
 * @param planeHeight 照準面の高さ [m]（自機の足元の高さ）
 * @returns 照準角 [rad]（レイが面と交わらなければ null）
 */
export function computeMouseAimAngle(
  camera: THREE.Camera,
  ndcX: number,
  ndcY: number,
  playerX: number,
  playerY: number,
  planeHeight: number,
): number | null {
  aimNdc.set(ndcX, ndcY);
  aimRay.setFromCamera(aimNdc, camera);
  aimPlane.constant = -planeHeight;
  if (!aimRay.ray.intersectPlane(aimPlane, aimHit)) return null;
  return Math.atan2(aimHit.z - playerY, aimHit.x - playerX);
}
