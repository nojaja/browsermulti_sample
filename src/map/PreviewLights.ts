/**
 * プレビュー共通のライト（visual_update_daytime_tokyo_spec §3.2）
 *
 * 実ゲームプレビュー（?preview=1）とマップエディタの 3D 簡易プレビューで同じ見え方にするため、
 * 半球光と、投影影と同じ北西向きの太陽光をまとめて加える。
 */
import * as THREE from 'three';
import { computeSunLightPosition } from '../../domain/placement/projectedShadow';

/** 太陽光を置く距離（m） */
export const PREVIEW_SUN_DISTANCE = 400;

/**
 * シーンにプレビュー共通のライトを加える
 * @param scene 対象シーン
 * @returns 加えた半球光と太陽光
 */
export function addPreviewLights(scene: THREE.Scene): { hemi: THREE.HemisphereLight; sun: THREE.DirectionalLight } {
  const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 1.1);
  const sun = new THREE.DirectionalLight(0xfffbeb, 1.1);
  // 光と投影影の向きを一致させる
  const sunPos = computeSunLightPosition(PREVIEW_SUN_DISTANCE);
  sun.position.set(sunPos.x, sunPos.y, sunPos.z);
  scene.add(hemi, sun);
  return { hemi, sun };
}
