import * as THREE from 'three';

const aimRay = new THREE.Raycaster();
const aimNdc = new THREE.Vector2();
const aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const aimHit = new THREE.Vector3();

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
