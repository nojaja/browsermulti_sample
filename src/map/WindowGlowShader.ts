/**
 * ビル窓の発光（visual_update_daytime_tokyo_spec §10.2）
 *
 * 外装指定のある壁は柱間からガラスと枠を描き分け、それ以外はアトラスの窓マスクを使う。
 * 点灯・消灯は 3.4m の階・2.5m の柱間ごとの決定論的ハッシュ（WINDOW_LIT_GLSL）で決める。
 * 夜間の発光は共有 uniform で制御し、昼（0）は店舗の照明だけを残す。
 */

import type * as THREE from 'three';
import { WINDOW_GLOW_INTENSITY, WINDOW_LIT_GLSL } from '../domain/vfx/nightLights';
import { FACADE_FRAGMENT } from './Facade';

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

const FRAGMENT_GLOW = `#include <emissivemap_fragment>
#ifdef USE_MAP
${FACADE_FRAGMENT}
if (uWindowGlow > 0.001) {
  vec3 wp = vWinPos;
${WINDOW_LIT_GLSL}
  float winMask = facadeMask < 0.0 ? texture2D(tWindowMask, vMapUv).r : facadeMask;
  float winVar = fract(winHash * 17.31 + winCell.z * 0.37);
  vec3 winTemp = winVar < 0.56
    ? vec3(1.0, 0.74, 0.42)
    : (winVar < 0.86 ? vec3(0.92, 0.88, 0.78) : vec3(0.68, 0.84, 1.0));
  float winDim = mix(0.22, 0.68, fract(winHash * 9.73));
  totalEmissiveRadiance += winTemp * (${(WINDOW_GLOW_INTENSITY * 0.56).toFixed(3)} * uWindowGlow * winMask * windowLit * winDim);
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
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec4 facade;\nvarying vec4 vFacade;\nvarying vec3 vWinPos;',
      )
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvFacade = facade;\nvWinPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec4 vFacade;\nvarying vec3 vWinPos;\nuniform float uWindowGlow;\nuniform sampler2D tWindowMask;',
      )
      .replace('#include <emissivemap_fragment>', FRAGMENT_GLOW);
  };
  /**
   * プログラムのキャッシュキー
   * @returns キー
   */
  material.customProgramCacheKey = () => `${prevCacheKey()}|windowGlow`;
}
