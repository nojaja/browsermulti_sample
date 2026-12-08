import * as THREE from 'three';

/**
 * 区画線・路面標示の白の共有マテリアル（visual_update_daytime_tokyo_spec §10.9）
 *
 * 昼に真っ白に見せるため光を受けないマテリアルなので、夜も昼の明るさで光って見える。
 * 色に時間帯の明るさの係数（markingBrightness）を掛けて夜は暗くする。
 */

/** 区画線（車線・停止線など）の白 */
export const ROAD_LINE_HEX = 0xf8fafc;
/** 路面標示（横断歩道・文字・矢印など）の白 */
export const ROAD_DECAL_HEX = 0xf1f5f9;

let lineMaterial: THREE.MeshBasicMaterial | null = null;
let decalMaterial: THREE.MeshBasicMaterial | null = null;
const baseLine = new THREE.Color(ROAD_LINE_HEX);
const baseDecal = new THREE.Color(ROAD_DECAL_HEX);

/**
 * 区画線の共有マテリアル
 * @returns マテリアル
 */
export function getRoadLineMaterial(): THREE.MeshBasicMaterial {
  lineMaterial ??= new THREE.MeshBasicMaterial({ color: ROAD_LINE_HEX, side: THREE.DoubleSide });
  return lineMaterial;
}

/**
 * 路面標示の共有マテリアル
 * @returns マテリアル
 */
export function getRoadDecalMaterial(): THREE.MeshBasicMaterial {
  decalMaterial ??= new THREE.MeshBasicMaterial({ color: ROAD_DECAL_HEX, side: THREE.DoubleSide });
  return decalMaterial;
}

/**
 * 明るさの係数を色に掛ける（割り当てなし）
 * @param k 係数（昼 1）
 */
export function setRoadMarkingBrightness(k: number): void {
  getRoadLineMaterial().color.copy(baseLine).multiplyScalar(k);
  getRoadDecalMaterial().color.copy(baseDecal).multiplyScalar(k);
}
