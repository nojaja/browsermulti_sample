/**
 * 扇状のグレア（visual_update_daytime_tokyo_spec §10.4・env_water_grass_and_emergency_vfx_spec §5.3）
 *
 * 灯火の位置を要に水平に開く扇形。要の明るさ 1 から弧で 0 へ頂点の色で減らす（加算合成で使う）。
 * 丸い円板は上から見ると球体に見えるため、前照灯・回転灯の光源の発光はこの扇形で描く。
 */

import * as THREE from 'three';

/** 前照灯の扇の半径 [m]・開きの半分 [rad] */
export const HEADLIGHT_FAN_RADIUS = 1.4;
export const HEADLIGHT_FAN_HALF_ANGLE = Math.PI / 6;
/** 回転灯の扇の半径 [m]（開きは前照灯と同じ） */
export const SIREN_FAN_RADIUS = 1.2;
/** 扇の分割数 */
const FAN_SEGMENTS = 6;

/**
 * 扇状のグレアのジオメトリ（XZ 平面。要が原点、ローカル +X の向きへ開く）
 * @param radius 半径 [m]
 * @param halfAngle 開きの半分 [rad]
 * @param segments 分割数
 * @returns ジオメトリ（位置と頂点の色）
 */
export function createFanGlareGeometry(
  radius: number,
  halfAngle: number,
  segments = FAN_SEGMENTS,
): THREE.BufferGeometry {
  const pos = new Float32Array(segments * 9);
  const col = new Float32Array(segments * 9);
  for (let k = 0; k < segments; k++) {
    const a0 = -halfAngle + (2 * halfAngle * k) / segments;
    const a1 = -halfAngle + (2 * halfAngle * (k + 1)) / segments;
    const o = k * 9;
    // 要（明るさ 1）・弧の 2 点（0）。Three.js の座標: ワールドの向き (cos, sin) → (x, z)
    pos.set(
      [0, 0, 0, Math.cos(a0) * radius, 0, Math.sin(a0) * radius, Math.cos(a1) * radius, 0, Math.sin(a1) * radius],
      o,
    );
    col.set([1, 1, 1, 0, 0, 0, 0, 0, 0], o);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

let headlightFan: THREE.BufferGeometry | null = null;
let sirenFan: THREE.BufferGeometry | null = null;

/**
 * 前照灯の扇（全車両で共有）
 * @returns ジオメトリ
 */
export function getHeadlightFanGeometry(): THREE.BufferGeometry {
  headlightFan ??= createFanGlareGeometry(HEADLIGHT_FAN_RADIUS, HEADLIGHT_FAN_HALF_ANGLE);
  return headlightFan;
}

/**
 * 回転灯の扇（全車両で共有）
 * @returns ジオメトリ
 */
export function getSirenFanGeometry(): THREE.BufferGeometry {
  sirenFan ??= createFanGlareGeometry(SIREN_FAN_RADIUS, HEADLIGHT_FAN_HALF_ANGLE);
  return sirenFan;
}

/**
 * 扇状のグレアのメッシュ（加算合成・深度を書かない・両面。ジオメトリは共有なので破棄しない印を付ける）
 * @param geo 扇のジオメトリ
 * @param colorHex 色
 * @param opacity 不透明度
 * @returns メッシュ
 */
export function createFanGlareMesh(geo: THREE.BufferGeometry, colorHex: number, opacity: number): THREE.Mesh {
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      color: colorHex,
      vertexColors: true,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  mesh.userData.sharedGeo = true;
  return mesh;
}
