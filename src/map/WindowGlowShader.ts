/**
 * ビル窓の発光（visual_update_daytime_tokyo_spec §10.2）
 *
 * 建物のアトラスのマテリアルへ、窓マスク（アトラスと同じ並び。白 = 窓）の位置に暖色の自己発光を足す。
 * 点灯・消灯は 3.4m の階・2.5m の柱間ごとの決定論的ハッシュ（WINDOW_LIT_GLSL）で決める。
 * 強さは全マテリアル共有の uniform で、昼（0）はシェーダの一様な分岐で何もしない（追加のフェッチなし）。
 */

import type * as THREE from 'three';
import { WINDOW_GLOW_INTENSITY, WINDOW_GLOW_RGB, WINDOW_LIT_GLSL } from '../../domain/vfx/nightLights';

/** 窓の発光の共有 uniform */
export interface WindowGlowUniforms {
  uWindowGlow: { value: number };
  tWindowMask: { value: THREE.Texture | null };
}

const uniforms: WindowGlowUniforms = { uWindowGlow: { value: 0 }, tWindowMask: { value: null } };

/**
 * 共有 uniform
 * @returns uniform
 */
export function getWindowGlowUniforms(): WindowGlowUniforms {
  return uniforms;
}

/**
 * 窓の発光の強さ（灯りの強さ。昼 0）
 * @param strength 0〜1
 */
export function setWindowGlowStrength(strength: number): void {
  uniforms.uWindowGlow.value = strength;
}

/**
 * 窓マスクのテクスチャ（アトラスの読み込みと一緒に設定する）
 * @param tex テクスチャ（無ければ null = 光らない）
 */
export function setWindowMaskTexture(tex: THREE.Texture | null): void {
  uniforms.tWindowMask.value = tex;
}

const rgb = WINDOW_GLOW_RGB.map((c) => (c * WINDOW_GLOW_INTENSITY).toFixed(3)).join(', ');

const FRAGMENT_GLOW = `#include <emissivemap_fragment>
#ifdef USE_MAP
if (uWindowGlow > 0.001) {
  vec3 wp = vWinPos;
${WINDOW_LIT_GLSL}
  float winMask = texture2D(tWindowMask, vMapUv).r;
  totalEmissiveRadiance += vec3(${rgb}) * (uWindowGlow * winMask * windowLit);
}
#endif`;

/**
 * マテリアルへ窓の発光を差し込む（共有マテリアルへは 1 回だけ。既存の onBeforeCompile の後に続ける）
 * @param material 建物のアトラスのマテリアル
 */
export function applyWindowGlow(material: THREE.Material): void {
  if (material.userData.windowGlow) return;
  material.userData.windowGlow = true;
  const prevOnBeforeCompile = material.onBeforeCompile.bind(material);
  const prevCacheKey = material.customProgramCacheKey.bind(material);
  /**
   * 窓の発光の uniform・式を差し込む
   * @param shader シェーダ
   * @param renderer 描画器
   */
  material.onBeforeCompile = (shader, renderer) => {
    prevOnBeforeCompile(shader, renderer);
    shader.uniforms.uWindowGlow = uniforms.uWindowGlow;
    shader.uniforms.tWindowMask = uniforms.tWindowMask;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWinPos;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvWinPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vWinPos;\nuniform float uWindowGlow;\nuniform sampler2D tWindowMask;',
      )
      .replace('#include <emissivemap_fragment>', FRAGMENT_GLOW);
  };
  /**
   * プログラムのキャッシュキー
   * @returns キー
   */
  material.customProgramCacheKey = () => `${prevCacheKey()}|windowGlow`;
}
