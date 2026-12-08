/**
 * 加算合成の光の板に使う減衰のテクスチャ（白・不透明度に減衰。visual_update_daytime_tokyo_spec §10.3〜§10.5）
 */

import * as THREE from 'three';

/** テクスチャの大きさ [px] */
const FALLOFF_TEXTURE_SIZE = 64;

/**
 * 減衰のテクスチャを作る
 * @param falloff (u, v) → 0〜1（u・v は 0〜1。範囲外は切り詰める）
 * @returns テクスチャ（線形補間・ミップマップなし）
 */
export function createFalloffTexture(falloff: (u: number, v: number) => number): THREE.DataTexture {
  const n = FALLOFF_TEXTURE_SIZE;
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4;
      data[i] = 255;
      data[i + 1] = 255;
      data[i + 2] = 255;
      data[i + 3] = Math.round(Math.min(1, Math.max(0, falloff((x + 0.5) / n, (y + 0.5) / n))) * 255);
    }
  }
  const tex = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
