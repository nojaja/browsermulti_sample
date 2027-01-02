import * as THREE from 'three';
import { getRoadDetailTexture } from '../shaders/RoadDetailShader';

/**
 * 区画線・路面標示の白の共有マテリアル（visual_update_daytime_tokyo.md §10.9）
 *
 * 昼に真っ白に見せるため光を受けないマテリアルなので、夜も昼の明るさで光って見える。
 * 色に時間帯の明るさの係数（markingBrightness）を掛けて夜は暗くする。
 * 路面の骨材・汚れテクスチャを参照して、ペイントのかすれ・タイヤ擦れを乗せて路面へ馴染ませる。
 */

/** 区画線（車線・停止線など）の白 */
export const ROAD_LINE_HEX = 0xf8fafc;
/** 路面標示（横断歩道・文字・矢印など）の白 */
export const ROAD_DECAL_HEX = 0xf1f5f9;

let lineMaterial: THREE.MeshBasicMaterial | null = null;
let decalMaterial: THREE.MeshBasicMaterial | null = null;
/** 勾配に依存せず路面から標示を浮かせる深度補正。 */
const markingOptions = { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 0 } as const;
const baseLine = new THREE.Color(ROAD_LINE_HEX);
const baseDecal = new THREE.Color(ROAD_DECAL_HEX);

/**
 * 路面標示マテリアルへ骨材透け・タイヤ擦れのウェザリングシェーダを差し込む
 * @param mat 対象マテリアル
 * @param wearStrength 擦れ強度（0〜1）
 * @param cacheTag シェーダキャッシュ識別子
 */
function applyMarkingWeathering(mat: THREE.MeshBasicMaterial, wearStrength: number, cacheTag: string): void {
  const tex = getRoadDetailTexture();
  /**
   * 路面標示のウェザリング断片をシェーダへ差し込む
   * @param shader コンパイル前のシェーダ
   */
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uMarkRoadDetail = { value: tex };
    shader.vertexShader = `varying vec2 vMarkUv;\n${shader.vertexShader}`.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\nvMarkUv = (modelMatrix * vec4(transformed, 1.0)).xz;',
    );
    shader.fragmentShader =
      `uniform sampler2D uMarkRoadDetail;\nvarying vec2 vMarkUv;\n${shader.fragmentShader}`.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // MARKING_WEATHERING: 骨材粒の透けとタイヤ走行による擦れ・かすれ
        float mGrain = texture2D(uMarkRoadDetail, vMarkUv * 0.25).r;
        float mMicro = texture2D(uMarkRoadDetail, vMarkUv * 0.85 + vec2(0.37, 0.19)).r;
        vec3 mMacro = texture2D(uMarkRoadDetail, vMarkUv * 0.015625).rgb;
        float mTireTrack = smoothstep(0.38, 0.80, mMacro.b * 0.65 + mMacro.g * 0.35);
        float mScuff = smoothstep(0.36, 0.74, (1.0 - mGrain) * 0.52 + (1.0 - mMicro) * 0.48) * (0.50 + 0.50 * mTireTrack);
        float mWear = clamp(mScuff * ${wearStrength.toFixed(3)}, 0.0, 0.56);
        vec3 mAsphalt = vec3(0.22, 0.23, 0.25) * (0.82 + 0.34 * mGrain);
        diffuseColor.rgb *= (0.89 + 0.08 * mGrain) * (1.0 - 0.11 * mTireTrack);
        diffuseColor.rgb = mix(diffuseColor.rgb, mAsphalt, mWear);`,
      );
  };
  /**
   * シェーダプログラムのキャッシュキーを返す
   * @returns キャッシュキー
   */
  mat.customProgramCacheKey = () => `road-marking-wear:${cacheTag}`;
}

/**
 * 区画線の共有マテリアル
 * @returns マテリアル
 */
export function getRoadLineMaterial(): THREE.MeshBasicMaterial {
  if (!lineMaterial) {
    lineMaterial = new THREE.MeshBasicMaterial({ color: ROAD_LINE_HEX, ...markingOptions, polygonOffsetUnits: -1 });
    applyMarkingWeathering(lineMaterial, 0.36, 'line');
  }
  return lineMaterial;
}

/**
 * 路面標示の共有マテリアル
 * @returns マテリアル
 */
export function getRoadDecalMaterial(): THREE.MeshBasicMaterial {
  if (!decalMaterial) {
    decalMaterial = new THREE.MeshBasicMaterial({ color: ROAD_DECAL_HEX, ...markingOptions, polygonOffsetUnits: -2 });
    applyMarkingWeathering(decalMaterial, 0.48, 'decal');
  }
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
