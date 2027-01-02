import * as THREE from 'three';
import { chainShaderInjection } from '../shaders/ShaderChain';

/** GPU 風揺れ用経過時間 uniform */
export interface WindUniform {
  value: number;
}

/** シェル（水平な層の重なり）の風揺れの設定 */
export interface ShellSway {
  /** 位置による位相のずれ（X・Z 方向）[1/m] */
  phaseX: number;
  phaseZ: number;
  /** 揺れの速さ [rad/s] */
  speed: number;
  /** 最上層の揺れ幅（ジオメトリの単位） */
  amp: number;
  /** Z 方向の揺れの周期の比（X と揃わないようにする） */
  zRatio: number;
  /** プログラムキャッシュキー */
  cacheKey: string;
}

/**
 * シェルのマテリアルへ GPU 頂点シェーダの風揺れを組み込む（揺れ幅は層の高さ比 aShellT の 2 乗。草・公園の木・のぼりで共有）
 * @param mat 対象マテリアル
 * @param windUniform 共有経過時間 uniform
 * @param sway 揺れの設定
 */
export function attachShellWindShader(mat: THREE.MeshLambertMaterial, windUniform: WindUniform, sway: ShellSway): void {
  if (mat.userData.shellWind) return;
  mat.userData.gpuWindUniform = windUniform;
  /**
   * GLSL の浮動小数リテラル
   * @param v 値
   * @returns 文字列
   */
  const f = (v: number): string => v.toFixed(3);
  /**
   * 頂点シェーダへ風揺れ変位を注入する
   * @param shader Three.js シェーダパラメータ
   */
  const inject = (shader: THREE.WebGLProgramParametersWithUniforms): void => {
    shader.uniforms.uWindTime = windUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWindTime;\nattribute float aShellT;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float wPhase = instanceMatrix[3][0] * ${f(sway.phaseX)} + instanceMatrix[3][2] * ${f(sway.phaseZ)} + uWindTime * ${f(sway.speed)};
          float wAmp = aShellT * aShellT * ${f(sway.amp)};
          transformed.x += cos(wPhase) * wAmp;
          transformed.z += sin(wPhase * ${f(sway.zRatio)}) * wAmp;
        #endif`,
      );
  };
  const pristine =
    mat.onBeforeCompile === THREE.Material.prototype.onBeforeCompile &&
    mat.customProgramCacheKey === THREE.Material.prototype.customProgramCacheKey;
  chainShaderInjection(mat, 'shellWind', sway.cacheKey, inject);
  if (pristine) {
    /**
     * 最初に風だけを設定する材質では既存の短いキーを維持する。
     * @returns 風揺れ用のキャッシュキー
     */
    mat.customProgramCacheKey = () => sway.cacheKey;
  }
}
